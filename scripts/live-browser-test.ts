/** Explicitly invoked live test. Credentials arrive on stdin, never argv or disk.
 * Example: pipe JSON {apiKey,baseURL,model} from your own secret manager.
 * Chromium runs on the development server; requests use the actual browser UI.
 */
import {chromium} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {scoreRun} from '../src/core/metrics';
import type {Mode,Run} from '../src/core/types';
let input='';for await(const chunk of process.stdin)input+=chunk.toString();
const credential=JSON.parse(input);input='';
if(typeof credential.apiKey!=='string'||!credential.apiKey)throw Error('A key must be supplied on stdin.');
const model=credential.model||'deepseek/deepseek-v4.1-flash-1017';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
// No trace, HAR, screenshots of settings, or request-header logging in this test.
const base=process.env.LIVE_TEST_URL||'http://127.0.0.1:4174';
let calls=0;const statuses:number[]=[];
page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/chat/completions'))calls++;});
page.on('response',r=>{if(r.request().method()==='POST'&&r.url().endsWith('/chat/completions'))statuses.push(r.status());});
const report:{model:string;mode:Mode;valid:number;excluded:number;reward:number;accuracy:number|null;calls:number;result_file:string}[]=[];
try{
 await page.goto(base+'/#/settings');
 await page.getByLabel('Adapter',{exact:true}).selectOption('api');
 await page.getByLabel('Provider label',{exact:true}).fill('OpenRouter');
 await page.getByLabel('Base URL',{exact:false}).fill(credential.baseURL||'https://openrouter.ai/api/v1');
 await page.getByLabel('Model ID',{exact:true}).fill(model);
 await page.getByLabel('API key',{exact:true}).fill(credential.apiKey);
 await page.getByLabel('Maximum output tokens',{exact:true}).fill('256');
 await page.getByLabel('Provider reasoning control',{exact:false}).selectOption('disabled');
 await page.getByLabel('Concurrent trials',{exact:true}).selectOption('2');
 await page.getByLabel('Timeout per request (seconds)',{exact:true}).fill('90');
 for(const mode of ['meta','tom1','tom2'] as Mode[]){
  const before=calls;await page.getByRole('link',{name:'The game',exact:true}).click();await page.locator(`a[href="#/llm/${mode}"]`).click();
  await page.getByRole('button',{name:'Start API batch',exact:true}).click();
  await page.getByRole('heading',{name:'Actions, made visible.'}).waitFor({timeout:900000});
  await page.getByText('Fitting and calculating metrics in a browser worker…').waitFor({state:'hidden',timeout:60000});
  const stored=await page.evaluate(()=>localStorage.getItem('undercover-arena:runs:v1')||'[]');
  if(stored.includes(credential.apiKey))throw Error('Secret-persistence check failed.');
  const run=(JSON.parse(stored) as Run[]).find(r=>r.mode===mode)!;const score=scoreRun(run);const file=`deepseek-flash-${mode}.json`;
  mkdirSync('evidence/live',{recursive:true});writeFileSync('evidence/live/'+file,JSON.stringify(run,null,2)+'\n');writeFileSync('evidence/live/'+file.replace('.json','-summary.json'),JSON.stringify(score,null,2)+'\n');
  await page.screenshot({path:`evidence/live/${mode}-browser-result.png`,fullPage:true});
  const entry={model,mode,valid:score.summary.n,excluded:score.summary.excluded,reward:score.summary.reward,accuracy:score.summary.accuracy,calls:calls-before,result_file:file};report.push(entry);console.log(JSON.stringify(entry));
 }
 const audit={tested_at:new Date().toISOString(),transport:'Real Chromium browser fetch from server-hosted static app; direct OpenRouter CORS; no proxy',model,seed:'arena-2026',sampling:{temperature:0,max_tokens:256,reasoning:'disabled'},credential_persisted:false,total_calls:calls,http_statuses:statuses,runs:report,caution:'12-trial pipeline smoke tests only, not a valid model ranking or stable psychological inference.'};
 writeFileSync('evidence/live/report.json',JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify({complete:true,total_calls:calls,http_statuses:[...new Set(statuses)],all_valid:report.every(r=>r.valid===12)}));
}catch(error){console.error('Live browser test failed:',error instanceof Error?error.message.split(credential.apiKey).join('[REDACTED]'):'unknown error');process.exitCode=1;}
finally{credential.apiKey='';await browser.close();}
