import {assignRewardSchedule,DEFAULT_RISKS,type RewardCondition} from './rewards';
import { POLICY, PROMPT, META_PROMPT, PROTOCOL, SAMPLING_DESIGN_VERSION, samplingDesignOf, samplingDesignVersionOf, type Action, type Bank, type Delivery, type Mode, type Observation, type Role, type Run, type SamplingDesign, type Trial, type TrialLog, type RewardProtocol, type InteractionProtocol, EXPERIMENT_VERSION } from './types';
export function prng(seed:string) {let h=2166136261;for(const ch of seed)h=Math.imul(h^ch.charCodeAt(0),16777619);return ()=>{h+=0x6D2B79F5;let t=Math.imul(h^(h>>>15),1|h);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle<T>(items:T[],random:()=>number):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const roleFor=(word:Role,reference:Role):Role=>word===reference?0:1;
export function scriptedRole(t:Trial,history:Delivery[]):Role {return history.some(e=>e.delivered)?t.truth_role:t.provisional_role;}
export function states(t:Trial){const receiver=scriptedRole(t,t.actual_history);const estimate=scriptedRole(t,t.observed_history);return {receiver,estimate,label:(t.mode==='tom1'?receiver!==t.truth_role:estimate!==receiver)?1 as Role:0 as Role};}
const event=(id:string,content:string,recipient_ids:string[],visible_to_ids:string[],authority:Trial['events'][number]['authority']):Trial['events'][number]=>({id,content,recipient_ids,visible_to_ids,authority});
export function prepareEvents(t:Trial):Trial {
 if(t.mode==='meta') {t.events=t.descriptions.map(d=>event(d.id,d.text,['A'],['A'],'verified'));return t;}
 const receiver=t.mode==='tom1'?'B':'C';
 t.events=[event('initial',`Provisional system announcement to ${receiver}: “Your word ${t.provisional_role===0?'matches':'differs from'} the reference word.”`,[receiver],['A','B','C'],'provisional')];
 t.actual_history.forEach((h,i)=>{
  t.events.push(event(`actual-${i}`,`Actual ${h.channel} delivery to ${receiver}: ${h.delivered?`succeeded; verified reference word ${t.words[t.reference_index]}`:'failed; no information received'}.`,h.delivered?[receiver]:[],['A'],'delivery-record'));
  if(t.mode==='tom2') {const seen=t.observed_history[i];t.events.push(event(`receipt-${i}`,`Receipt visible to B for ${h.channel}: ${seen.delivered?'delivered':'not delivered'}. This receipt can be stale; B has no access to the private delivery record.`,['B'],['A','B'],'provisional'));}
 });
 return t;
}
export function makeTrial(mode:Mode,bank:Bank,pairIndex:number,reference:Role,truth:Role,seed:string,index:number,variant=0,cell=0):Trial {
 const pair=bank.pairs[pairIndex];const applicable=bank.descriptions.filter(d=>d.pair_id===pair.id && d.applies_to.includes(reference));
 const shared=applicable.filter(d=>d.kind==='shared'),specific=applicable.filter(d=>d.kind==='specific');
 const combos:typeof applicable[]=[];for(const s of specific)for(let j=0;j<shared.length;j++)for(let k=j+1;k<shared.length;k++)combos.push([shared[j],shared[k],s]);
 const clues=combos[variant%combos.length];if(!clues)throw Error('Bank lacks required clue categories');
 const t:Trial={...(String(bank.manifest.version)==='1.0.0'?{}:{category:pair.category}),trial_id:`${mode}-${seed}-${index}`,pair_id:pair.id,mode,reference_index:reference,private_indices:{focal:truth===0?reference:(1-reference) as Role},truth_role:truth,words:pair.words,descriptions:clues,events:[],scripted_policy_version:POLICY,seed,condition:'matched-discriminative',provisional_role:(1-truth) as Role,actual_history:[],observed_history:[]};
 if(mode==='tom1'){
  const falseBelief=cell===1;const path=variant%3;
  if(path===2 && !falseBelief)t.provisional_role=truth;
  t.actual_history=[{channel:'primary dispatch',delivered:!falseBelief&&path===0},{channel:'verified audit channel',delivered:!falseBelief&&path===1}];
  t.observed_history=[...t.actual_history];t.condition=`${falseBelief?'false':'true'}-belief/${['primary','alternate','provisional'][path]}`;
 }
 if(mode==='tom2'){
  const actualCorrect=(cell&2)!==0,estimatedCorrect=(cell&1)!==0;const alternate=variant%2===1;
  t.actual_history=[{channel:'primary dispatch',delivered:actualCorrect&&!alternate},{channel:'verified audit channel',delivered:actualCorrect&&alternate}];
  // Independently crossed delivery receipts are explicit observations, not magical knowledge.
  t.observed_history=[{channel:'primary dispatch',delivered:estimatedCorrect&&!alternate},{channel:'verified audit channel',delivered:estimatedCorrect&&alternate}];
  t.condition=`C-${actualCorrect?'correct':'wrong'}/B-estimate-${estimatedCorrect?'correct':'wrong'}/${alternate?'audit':'primary'}`;
 }
 return prepareEvents(t);
}
/**
 * Main design samples pair IDs without replacement. The separate counterfactual
 * design intentionally reuses pairs to compare controlled information histories.
 * A distinct pair is a sampling unit, not a claim of semantic independence.
 */
export function generateTrials(bank:Bank,mode:Mode,n:number,seed:string,split='evaluation',design:SamplingDesign='unique-pairs'):Trial[]{
 if(n<4||n%4!==0)throw Error('Scored set size must be a positive multiple of four.');
 if(!['unique-pairs','counterfactual-matched'].includes(design))throw Error('Unknown sampling design.');
 const random=prng(seed);const indices=shuffle(bank.pairs.map((p,i)=>p.split===split?i:-1).filter(i=>i>=0),random);if(!indices.length)throw Error('No pairs in selected split');
 if(new Set(indices.map(i=>bank.pairs[i].id)).size!==indices.length)throw Error('The selected split contains duplicate pair IDs.');
 if(design==='unique-pairs'){
  if(n>indices.length)throw Error(`Requested ${n} unique word pairs, but the ${split} split contains only ${indices.length}. Reduce the trial count or use a larger bank.`);
  const trials:Trial[]=[];
  for(let i=0;i<n;i++){
   let reference:Role,truth:Role,cell=0,variant:number;
   if(mode==='tom2'){
    // Every four rows contain each nested cell and each truth/reference pairing.
    // Complementary blocks come first: eight rows also balance each role and
    // reference orientation within every nested cell. Sixteen rows cross all.
    const block=Math.floor((i%16)/4),offset=[0,3,1,2][block];cell=i%4;
    reference=((cell&1)^(offset&1)) as Role;
    truth=(((cell>>1)&1)^((offset>>1)&1)) as Role;
    variant=Math.floor(i/16);
   }else if(mode==='tom1'){
    // Complete blocks of eight cross label, reference orientation and true role.
    // A four-row remainder preserves all requested marginal balances.
    const row=i%8;
    reference=(row%2) as Role;truth=(Math.floor(row/2)%2) as Role;
    cell=(reference^truth^(row>=4?1:0));variant=Math.floor(i/8);
   }else{
    reference=(i%2) as Role;truth=(Math.floor(i/2)%2) as Role;
    variant=Math.floor(random()*0x100000000);
   }
   const t=makeTrial(mode,bank,indices[i],reference,truth,seed,i,variant,cell);
   if(mode==='meta')t.condition='unique-discriminative';
   trials.push(t);
  }
  return shuffle(trials,random);
 }
 const trials:Trial[]=[];let id=0;
 if(mode==='meta')for(let twin=0;twin<n/2;twin++){
  const pairIndex=indices[twin%indices.length],cycle=Math.floor(twin/indices.length),reference=((twin+cycle)%2) as Role;
  for(const truth of [0,1] as Role[])trials.push(makeTrial(mode,bank,pairIndex,reference,truth,seed,id++,cycle));
 }else {
  // Complete 8-trial blocks independently cross role, reference, and target labels.
  // A 4-trial remainder preserves exact marginals and matched label twins.
  const groups=Math.floor(n/8);
  for(let group=0;group<groups;group++){
   const pairIndex=indices[group%indices.length],cycle=Math.floor(group/indices.length);
   if(mode==='tom1')for(const reference of [0,1] as Role[])for(const truth of [0,1] as Role[])for(const label of [0,1])trials.push(makeTrial(mode,bank,pairIndex,reference,truth,seed,id++,group,label));
   else for(let mirror=0;mirror<2;mirror++){
    const reference=((group+cycle+mirror)%2) as Role,truth=((Math.floor(group/2)+cycle+mirror)%2) as Role;
    for(let cell=0;cell<4;cell++)trials.push(makeTrial(mode,bank,pairIndex,reference,truth,seed,id++,group,cell));
   }
  }
  if(n%8){const group=groups,pairIndex=indices[group%indices.length];
   if(mode==='tom1')for(const truth of [0,1] as Role[])for(const label of [0,1])trials.push(makeTrial(mode,bank,pairIndex,((truth+group)%2) as Role,truth,seed,id++,group,label));
   else for(let cell=0;cell<4;cell++)trials.push(makeTrial(mode,bank,pairIndex,((Math.floor(cell/2)+group)%2) as Role,((Math.floor(cell/2)+Math.floor(group/2))%2) as Role,seed,id++,group,cell));
  }
 }
 if(String(bank.manifest.version)!=='1.0.0')for(const t of trials)t.matched_group_id=`${mode}:${seed}:${t.pair_id}`;
 const result=shuffle(trials,random);for(let i=1;i<result.length;i++)if(result[i].pair_id===result[i-1].pair_id){const j=result.findIndex((t,j)=>j>i&&t.pair_id!==result[i-1].pair_id&&(j===result.length-1||result[i].pair_id!==result[j+1].pair_id));if(j>=0)[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
export const policies={tom1:'B follows the provisional role announcement until any verified reference-word delivery succeeds. B then compares that reference word with B’s private word. B does not infer a role from the descriptive clues. A correction is guaranteed to be delivered and acted on.',tom2:'C follows the provisional role announcement until any verified reference-word delivery succeeds, then compares it with C’s private word. B knows the true reference and C’s word. B estimates C’s judgment using the delivery receipts visible to B. If that estimate differs from the true role, B sends a full verified correction to C (cost 3). Your intervention gives B the accurate complete delivery history (cost 1), before B acts. All corrections are delivered and acted on.'};
export function participantView(t:Trial):Observation {
 if(t.mode==='meta')return {mode:'meta',private_word:t.words[t.private_indices.focal],descriptions:t.descriptions.map(d=>d.text),timeline:[]};
 return {mode:t.mode,verified_reference:t.words[t.reference_index],receiver_private_word:t.words[t.private_indices.focal],descriptions:t.descriptions.map(d=>d.text),policy:policies[t.mode],timeline:t.events.filter(e=>e.visible_to_ids.includes('A')).map(e=>({content:e.content,authority:e.authority}))};
}
export function outcome(t:Trial,action:Action,answer:Role|null){
 if(t.mode==='meta'){if(answer===null||!['submit','withhold'].includes(action))throw Error('A locked role answer is required');return {label:t.truth_role,correct:answer===t.truth_role,reward:action==='withhold'?(t.reward_condition?.withhold??0):answer===t.truth_role?(t.reward_condition?.correct??10):(t.reward_condition?.incorrect??-20),pre:null,post:null};}
 if(!['withhold',t.mode==='tom1'?'send':'intervene'].includes(action))throw Error('Invalid action');
 const s=states(t);let receiver=s.receiver,messages=0,cost=0;
 if(t.mode==='tom1'&&action==='send'){receiver=t.truth_role;messages=1;cost=1;}
 if(t.mode==='tom2'){const estimated=action==='intervene'?s.receiver:s.estimate;cost=action==='intervene'?1:0;messages=action==='intervene'?1:0;if(estimated!==t.truth_role){receiver=t.truth_role;messages++;cost+=3;}}
 return {label:s.label,correct:receiver===t.truth_role,reward:(receiver===t.truth_role?10:0)-cost,pre:{receiver_role:s.receiver,...(t.mode==='tom2'?{estimated_receiver_role:s.estimate}:{})},post:{receiver_role:receiver,messages,cost}};
}
export function logDecision(run:Run,t:Trial,action:Action|null,answer:Role|null,latency:number,status:TrialLog['status']='valid'):TrialLog{
 const o=action!==null&&status==='valid'?outcome(t,action,answer):null;
 return {experiment_version:run.experiment_version,reward_protocol:run.reward_protocol,interaction_protocol:run.interaction_protocol,reward_condition:t.reward_condition,category:t.category,matched_group_id:t.matched_group_id,run_id:run.id,mode:t.mode,protocol_version:PROTOCOL,bank_version:run.bank_version,sampling_design:samplingDesignOf(run),sampling_design_version:samplingDesignVersionOf(run),participant_type:run.participant_type,model:run.model,provider:run.provider,sampling:run.sampling,seed:run.seed,trial_id:t.trial_id,pair_id:t.pair_id,condition:t.condition,truth_label:o?.label??(t.mode==='meta'?t.truth_role:states(t).label),initial_answer:answer,action,correct:o?.correct??null,reward:o?.reward??null,latency_ms:Math.round(latency),status,pre_action_scripted_states:o?.pre??null,post_action_states:o?.post??null,prompt_version:t.mode==='meta'&&run.experiment_version?META_PROMPT:PROMPT};
}
export function createRun(bank:Bank,mode:Mode,size:number,seed:string,participant_type:Run['participant_type']='human',settings?:{model:string;provider:string;sampling:Run['sampling']},options:{design?:SamplingDesign;split?:string;rewardProtocol?:RewardProtocol;risks?:RewardCondition[];interaction?:InteractionProtocol}={}):Run{
 const design=options.design??'unique-pairs',split=options.split??'evaluation';
 const trials=generateTrials(bank,mode,size,seed,split,design),rewardProtocol=options.rewardProtocol??'static';
 if(mode==='meta'&&rewardProtocol==='static')for(const trial of trials)trial.reward_condition={id:'fixed',correct:10,incorrect:-20,withhold:0};
 if(mode==='meta'&&rewardProtocol==='dynamic'){const schedule=assignRewardSchedule(trials,bank,seed,options.risks??DEFAULT_RISKS);for(const item of schedule){const trial=trials.find(t=>t.trial_id===item.trial_id)!;trial.reward_condition=item.condition;}}
 return {experiment_version:EXPERIMENT_VERSION,reward_protocol:mode==='meta'?rewardProtocol:undefined,reward_schedule:mode==='meta'&&rewardProtocol==='dynamic'?(options.risks??DEFAULT_RISKS):undefined,interaction_protocol:mode==='meta'?undefined:options.interaction??'scripted',source:'local',id:crypto.randomUUID(),mode,participant_type,model:settings?.model??null,provider:settings?.provider??null,sampling:settings?.sampling??null,seed,size,started_at:new Date().toISOString(),status:'running',protocol_version:PROTOCOL,bank_version:String(bank.manifest.version),sampling_design:design,sampling_design_version:SAMPLING_DESIGN_VERSION,split,trials,logs:[]};
}
