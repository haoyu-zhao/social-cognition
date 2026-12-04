/** Explicit post-hoc follow-up: distinguish unclear rules from commitment wording. */
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BatchRunner,defaultSettings,safeModelConfig,type APISettings} from '../src/core/api';
import {createRun} from '../src/core/protocol';
import {CLARIFIED_META_PROMPT,EXAMPLE_META_PROMPT,OVERLAPPING_EXAMPLE_META_PROMPT,NEUTRAL_META_PROMPT,type Bank,type Run} from '../src/core/types';
let input='';for await(const chunk of process.stdin)input+=chunk;const credentials=JSON.parse(input);input='';
if(!credentials.apiKey)throw Error('API credentials required via stdin');
const disjoint=process.argv.includes('--disjoint');
const dir=disjoint?'evidence/identity-examples-disjoint':'evidence/identity-rules';mkdirSync(dir,{recursive:true});
const read=(name:string)=>JSON.parse(readFileSync(`public/data/information-pilot/${name}.json`,'utf8'));
const bank:Bank={pairs:read('word_pairs'),descriptions:read('descriptions'),manifest:read('manifest'),graded_descriptions:read('graded_descriptions')};
const previous=JSON.parse(readFileSync('evidence/information-study/plan.json','utf8'));
const configs=previous.configurations.filter((c:{reasoning:string})=>c.reasoning==='disabled') as {id:string;model:string;reasoning:'disabled'}[];
const plan={study:disjoint?'identity-examples-disjoint-1':'identity-rules-development-1',status:'Post-hoc follow-up motivated by preceding identity bias and user question, frozen before these new API calls',seed:previous.seed,n:40,clue_profile:'original',configurations:configs,versions:disjoint?[EXAMPLE_META_PROMPT]:[CLARIFIED_META_PROMPT,OVERLAPPING_EXAMPLE_META_PROMPT],control_version:NEUTRAL_META_PROMPT,design:'Use exactly the preceding 40 original-clue assignments, payoffs and inference settings. v4 clarifies information semantics; v5 adds one civilian and one spy illustration. Stage-2 wording remains v3. Prior v3 records are the control, not contemporaneously rerun. Fresh contexts; no confidence or strategy instruction.',...(disjoint?{correction:'v5 used PENCIL/CRAYON, which also occurs once in the development bank. Preserve v5 as a contaminated development arm; v6 uses SOAP/SHAMPOO, absent from both active and pilot banks. No new item selection or payoff change. Exclude v5 from clean rule-example comparisons.'}:{}),frozen_bank_sha256:createHash('sha256').update(readFileSync('public/data/information-pilot/manifest.json')).digest('hex'),output_cap:null,limitations:['Sequential provider calls with unpinned routing; prompt effect cannot be fully separated from provider/time changes.','Post-hoc development, not an independent confirmatory experiment.','Worked examples reveal their reference words only; the actual trial reference remains hidden.','A role example is instruction, not a confidence or commitment demonstration.']};
const planPath=dir+'/plan.json';if(existsSync(planPath)&&JSON.stringify(JSON.parse(readFileSync(planPath,'utf8')))!==JSON.stringify(plan))throw Error('Frozen follow-up plan changed');writeFileSync(planPath,JSON.stringify(plan,null,2)+'\n');
for(const config of configs)for(const version of plan.versions){
 const settings:APISettings={...defaultSettings,baseURL:credentials.baseURL,apiKey:credentials.apiKey,model:config.model,reasoning:config.reasoning,maxTokens:null,temperature:0,concurrency:3,timeout:300};
 const path=`${dir}/${config.id}-${version}.json`;
 const run:Run=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):createRun(bank,'meta',40,plan.seed,'llm',{model:settings.model,provider:settings.baseURL,sampling:safeModelConfig(settings).sampling},{clueProfile:'original',metaPromptVersion:version,rewardProtocol:'dynamic'});
 const control=JSON.parse(readFileSync(`evidence/information-study/${config.id}-original-${NEUTRAL_META_PROMPT}.json`,'utf8')) as Run;
 for(let i=0;i<40;i++){run.trials[i].matched_group_id=control.trials[i].matched_group_id;if(JSON.stringify(run.trials[i])!==JSON.stringify(control.trials[i]))throw Error('Unmatched trial assignments');}
 run.study={id:plan.study,design:plan.design,factor_cell:version,development_only:true};run.model_configs={A:safeModelConfig(settings)};run.concurrency=3;
 const save=()=>{const text=JSON.stringify(run,null,2)+'\n';if(text.includes(credentials.apiKey))throw Error('Secret in export');writeFileSync(path,text);};
 const pending=run.trials.filter(t=>!run.logs.some(l=>l.trial_id===t.trial_id));
 if(pending.length){run.status='running';save();await new BatchRunner({...run,trials:pending,logs:[]},settings,l=>{l.api_steps?.forEach((s,i)=>s.call_id=`identity-rules/${config.id}/${version}/${l.trial_id}/${i}`);run.logs.push(l);save();if(run.logs.length%10===0)console.log(JSON.stringify({model:config.id,version,completed:run.logs.length}));}).start();}
 run.logs.sort((a,b)=>run.trials.findIndex(t=>t.trial_id===a.trial_id)-run.trials.findIndex(t=>t.trial_id===b.trial_id));run.status='complete';run.completed_at=new Date().toISOString();save();
}
credentials.apiKey='';console.log(JSON.stringify({complete:true}));
