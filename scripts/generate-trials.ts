import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {generateTrials,states} from '../src/core/protocol';
import {PROTOCOL,SAMPLING_DESIGN_VERSION,type Bank,type Mode,type SamplingDesign} from '../src/core/types';

const read=(f:string)=>JSON.parse(readFileSync(`public/data/${f}.json`,'utf8'));
const bank:Bank={pairs:read('word_pairs'),descriptions:read('descriptions'),manifest:read('manifest')};
const sizes=[['demo',24],['quick',100],['pilot',240],['full',600]] as const;
const seed='arena-2026';
for(const design of ['unique-pairs','counterfactual-matched'] as SamplingDesign[]){
 const directory=design==='unique-pairs'?'public/data/trials':'public/data/trials/counterfactual-matched';
 mkdirSync(directory,{recursive:true});
 const index=[];
 for(const mode of ['meta','tom1','tom2'] as Mode[])for(const [name,n] of sizes){
  const trials=generateTrials(bank,mode,n,seed,'evaluation',design);
  const distinct_pairs=new Set(trials.map(t=>t.pair_id)).size;
  const note=design==='unique-pairs'
   ?'Each word pair appears once in this run. Shared words or concepts can still induce dependence. The experimenter manifest contains answers.'
   :'Separate counterfactual study: repeated matched pairs compare controlled information histories. Do not pool with unique-pair main runs.';
  const balance={
   civilian:trials.filter(t=>t.truth_role===0).length,
   undercover:trials.filter(t=>t.truth_role===1).length,
   reference_0:trials.filter(t=>t.reference_index===0).length,
   reference_1:trials.filter(t=>t.reference_index===1).length,
   ...(mode!=='meta'?{positive_label:trials.filter(t=>states(t).label===1).length,negative_label:trials.filter(t=>states(t).label===0).length}:{}),
   ...(mode==='tom2'?{crossed_cells:Object.fromEntries([false,true].flatMap(receiverCorrect=>[false,true].map(estimateCorrect=>[
    `C-${receiverCorrect?'correct':'wrong'}/B-estimate-${estimateCorrect?'correct':'wrong'}`,
    trials.filter(t=>(states(t).receiver===t.truth_role)===receiverCorrect&&(states(t).estimate===t.truth_role)===estimateCorrect).length,
   ])))}:{}),
  };
  const text=JSON.stringify({protocol_version:PROTOCOL,bank_version:bank.manifest.version,sampling_design:design,sampling_design_version:SAMPLING_DESIGN_VERSION,seed,mode,n,split:'evaluation',distinct_pairs,balance,note,trials},null,2)+'\n';
  const filename=`${mode}-${name}.json`;
  writeFileSync(`${directory}/${filename}`,text);
  index.push({filename,n,mode,sampling_design:design,sampling_design_version:SAMPLING_DESIGN_VERSION,sha256:createHash('sha256').update(text).digest('hex'),distinct_pairs});
 }
 writeFileSync(`${directory}/index.json`,JSON.stringify(index,null,2)+'\n');
 console.log(JSON.stringify({directory,manifests:index.length,sampling_design:design,sizes:sizes.map(([name,n])=>({name,n})),distinct_pairs:index.map(x=>x.distinct_pairs)},null,2));
}
// Variable payoffs are assigned offline, independently of responses, and archived separately.
const {assignRewardSchedule,DEFAULT_RISKS,REWARD_SCHEDULE_VERSION}=await import('../src/core/rewards');
for(const design of ['unique-pairs','counterfactual-matched'] as SamplingDesign[]){
 const directory=`public/data/trials/variable-payoff/${design}`;mkdirSync(directory,{recursive:true});const index=[];
 for(const [name,n] of sizes){const trials=generateTrials(bank,'meta',n,seed,'evaluation',design),schedule=assignRewardSchedule(trials,bank,seed,DEFAULT_RISKS);for(const row of schedule)trials.find(t=>t.trial_id===row.trial_id)!.reward_condition=row.condition;
  const text=JSON.stringify({experiment_version:'mindfold-2.0.0',protocol_version:PROTOCOL,bank_version:bank.manifest.version,sampling_design:design,sampling_design_version:SAMPLING_DESIGN_VERSION,reward_protocol:'dynamic',reward_schedule_version:REWARD_SCHEDULE_VERSION,reward_configurations:DEFAULT_RISKS,seed,mode:'meta',n,note:'Numerical payoff is hidden from the participant until its initial identity judgment is locked. This experimenter manifest contains ground truth and all assignments.',trials},null,2)+'\n',filename=`meta-${name}.json`;writeFileSync(`${directory}/${filename}`,text);index.push({filename,n,sha256:createHash('sha256').update(text).digest('hex')});}
 writeFileSync(`${directory}/index.json`,JSON.stringify(index,null,2)+'\n');console.log(JSON.stringify({directory,manifests:index.length}));
}
