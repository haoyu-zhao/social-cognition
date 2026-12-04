/** Prespecified reserved-item pilot. Production adapter, no client output cap.
 * Select/freeze the 600 main +100 pilot items BEFORE executing this script.
 * Credentials enter through stdin and never enter public artifacts.
 */
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BatchRunner,defaultSettings,safeModelConfig,type APISettings} from '../src/core/api';
import {createRun} from '../src/core/protocol';
import {scoreRun} from '../src/core/metrics';
import type {Bank} from '../src/core/types';
let input='';for await(const chunk of process.stdin)input+=chunk.toString();
const credential=JSON.parse(input);input='';if(!credential.apiKey)throw Error('Credential required on stdin.');
const read=(name:string)=>JSON.parse(readFileSync(`public/data/pilot-v3/${name}.json`,'utf8'));
const bank:Bank={pairs:read('word_pairs'),descriptions:read('descriptions'),manifest:read('manifest')};
if(bank.manifest.version!=='3.0.0-pilot'||bank.pairs.length!==100)throw Error('Expected frozen reserved pilot bank.');
const mainIds=new Set(JSON.parse(readFileSync('public/data/word_pairs.json','utf8')).map((p:{id:string})=>p.id));
if(bank.pairs.some(p=>mainIds.has(p.id)))throw Error('Pilot/main item overlap.');
const directory='evidence/pilot-v3';mkdirSync(directory,{recursive:true});
const configurations=[
 {name:'deepseek-flash-medium',model:'deepseek/deepseek-v4.1-flash-1017',reasoning:'medium'},
 {name:'hy4-flash-disabled',model:'tencent/hy4-flash',reasoning:'disabled'},
] as const;
for(const configuration of configurations){
 const file=`${directory}/${configuration.name}.json`;
 if(existsSync(file)){console.log(JSON.stringify({existing:file}));continue;}
 const settings:APISettings={...defaultSettings,...configuration,maxTokens:null,temperature:0,apiKey:credential.apiKey,baseURL:credential.baseURL,concurrency:3,timeout:300};
 const run=createRun(bank,'meta',100,'v3-reserved-pilot-20261204','llm',{model:settings.model,provider:settings.baseURL,sampling:safeModelConfig(settings).sampling},{rewardProtocol:'dynamic',split:'pilot'});
 run.model_configs={A:safeModelConfig(settings)};run.concurrency=3;
 const scheduleHash=createHash('sha256').update(JSON.stringify(run.trials)).digest('hex');
 console.log(JSON.stringify({starting:configuration,schedule_sha256:scheduleHash}));
 const result=await new BatchRunner(run,settings,log=>{run.logs.push(log);writeFileSync(file.replace('.json','-partial.json'),JSON.stringify(run,null,2));if(run.logs.length%10===0)console.log(JSON.stringify({run:configuration.name,completed:run.logs.length,status:log.status}));}).start();
 result.logs.sort((a,b)=>run.trials.findIndex(t=>t.trial_id===a.trial_id)-run.trials.findIndex(t=>t.trial_id===b.trial_id));
 const text=JSON.stringify(result,null,2)+'\n';if(text.includes(credential.apiKey))throw Error('Secret detected.');writeFileSync(file,text);
 const score=scoreRun(result);writeFileSync(file.replace('.json','-summary.json'),JSON.stringify(score,null,2)+'\n');
 const steps=result.logs.flatMap(l=>l.api_steps??[]);
 const audit={name:configuration.name,schedule_sha256:scheduleHash,valid:result.logs.filter(l=>l.status==='valid').length,calls:steps.length,accuracy:score.summary.accuracy,submission_rate:'coverage'in score.summary?score.summary.coverage:null,finish_reasons:steps.reduce((a,s)=>{const k=s.generation?.finish_reason??'unreported';a[k]=(a[k]??0)+1;return a;},{} as Record<string,number>),reasoning_tokens:steps.reduce((a,s)=>a+(s.usage?.reasoning_tokens??0),0),cost:steps.reduce((a,s)=>a+(s.usage?.cost??0),0),transport:'Production API adapter on Huawei; not a browser CORS test',limitations:['Reserved pilot items only. Main items never selected by these outcomes.','Two families with different reasoning settings; not an isolated causal model-family comparison.','Both families also participated in stimulus authoring/review. Evaluation contexts are fresh, but this is not an independent model-family holdout.','One seed,20 observations per payoff,one observation per item per model; descriptive item errors are not calibrated difficulty.','Provider routing unpinned. No client max_tokens/max_completion_tokens; provider limits apply.']};
 writeFileSync(file.replace('.json','-audit.json'),JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify(audit));
}
credential.apiKey='';
