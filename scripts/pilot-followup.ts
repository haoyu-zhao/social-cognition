/** Matched real-API follow-up. Run on Huawei; credentials arrive on stdin only.
 * Copies the published trial schedule exactly. Never replaces historical logs.
 * Same prompt, rewards, temperature and trial context across runs. */
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {BatchRunner,defaultSettings,safeModelConfig,type APISettings} from '../src/core/api';
import {scoreRun} from '../src/core/metrics';
import type {Run} from '../src/core/types';
let input='';for await(const chunk of process.stdin)input+=chunk.toString();
const credential=JSON.parse(input);input='';
if(!credential.apiKey)throw Error('Credential required through stdin.');
const sourceFile='public/results/deepseek-flash-v2-meta-variable.json';
const source=JSON.parse(readFileSync(sourceFile,'utf8')) as Run;
const scheduleHash=createHash('sha256').update(JSON.stringify(source.trials)).digest('hex');
const directory='evidence/pilot-followup';mkdirSync(directory,{recursive:true});
const configurations=[
 {name:'hy4-flash-disabled-uncapped',model:'tencent/hy4-flash',reasoning:'disabled',maxTokens:null},
 {name:'deepseek-flash-disabled-uncapped',model:'deepseek/deepseek-v4.1-flash-1017',reasoning:'disabled',maxTokens:null},
 {name:'deepseek-flash-medium-uncapped',model:'deepseek/deepseek-v4.1-flash-1017',reasoning:'medium',maxTokens:null},
] as const;
for(const configuration of configurations){
 const file=`${directory}/${configuration.name}.json`;
 if(existsSync(file)){console.log(JSON.stringify({existing:file}));continue;}
 const settings:APISettings={...defaultSettings,...configuration,apiKey:credential.apiKey,baseURL:credential.baseURL||defaultSettings.baseURL,concurrency:3,timeout:180};
 const run:Run={...structuredClone(source),id:randomUUID(),source:'local',model:settings.model,provider:settings.baseURL,sampling:safeModelConfig(settings).sampling,model_configs:{A:safeModelConfig(settings)},started_at:new Date().toISOString(),completed_at:undefined,status:'running',logs:[],concurrency:3};
 let count=0;console.log(JSON.stringify({starting:configuration,schedule_sha256:scheduleHash}));
 const result=await new BatchRunner(run,settings,log=>{count++;writeFileSync(file.replace('.json','-partial.json'),JSON.stringify({...run,logs:[...(run.logs??[]),log]},null,2));run.logs.push(log);if(count%10===0)console.log(JSON.stringify({run:configuration.name,completed:count,latest_status:log.status}));}).start();
 result.logs.sort((a,b)=>source.trials.findIndex(t=>t.trial_id===a.trial_id)-source.trials.findIndex(t=>t.trial_id===b.trial_id));
 const text=JSON.stringify(result,null,2)+'\n';if(text.includes(credential.apiKey))throw Error('Secret detected in export.');writeFileSync(file,text);
 const score=scoreRun(result);writeFileSync(file.replace('.json','-summary.json'),JSON.stringify(score,null,2)+'\n');
 const steps=result.logs.flatMap(l=>l.api_steps??[]);
 const audit={name:configuration.name,schedule_sha256:scheduleHash,valid:result.logs.filter(l=>l.status==='valid').length,calls:steps.length,accuracy:score.summary.accuracy,submission_rate:'coverage'in score.summary?score.summary.coverage:null,finish_reasons:steps.reduce((a,s)=>{const k=s.generation?.finish_reason??'unreported';a[k]=(a[k]??0)+1;return a;},{} as Record<string,number>),reasoning_tokens:steps.reduce((a,s)=>a+(s.usage?.reasoning_tokens??0),0),reasoning_usage_reported_calls:steps.filter(s=>s.usage?.reasoning_tokens!==undefined).length,cost:steps.reduce((a,s)=>a+(s.usage?.cost??0),0),transport:'Node fetch through the production API adapter; no browser CORS test in this follow-up',prompt_version:'commitment-2.0.0',caution:'Exploratory matched pilot, one seed. Medium reasoning and disabled reasoning use the same omitted max_tokens setting (provider defaults apply); actual compute differs. Provider routing is recorded but not pinned. No latent-ability inference.'};
 writeFileSync(file.replace('.json','-audit.json'),JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify(audit));
}
credential.apiKey='';
