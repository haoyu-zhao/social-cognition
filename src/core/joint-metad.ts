import {fitMeta,logNormalCDF,normalCDF,normalQuantile,type MetaFit} from './metad';

export type JointConditionCounts={id:string;a:number[];b:number[]};
export type JointMetaOptions={seed?:string;comparison?:'auto'|'none';bootstrapReplicates?:number;alpha?:number;minimumTrialsPerCondition?:number};
export type JointThresholds={left:number;criterion:number;right:number};
export const JOINT_ANALYSIS_VERSION='joint-metad-reporting-2.1.0';
export type JointCandidate={meta_d:number;m_ratio:number|null;padding:number;meta_d_se:number|null};
export type ConditionReadiness={id:string;n:number;correct:number;incorrect:number;submit:number;withhold:number;truth_answer_groups:number[];constant_action:boolean;comparison_reasons:string[]};
export interface JointMetaFit {
 analysis_version:string;
 numerical_fit:JointCandidate|null;
 reporting:{status:'unavailable'|'exploratory'|'eligible'|'rejected';reasons:string[]};
 readiness:{minimum_trials_per_condition:number;conditions:ConditionReadiness[];informative_conditions:number;total_conditions:number};
 padding_sensitivity:{padding:number;meta_d:number;m_ratio:number;criterion_boundary:boolean;sensitivity_boundary:boolean;profile_information:number|null}[];
 dprime:number|null;criterion:number|null;meta_d:number|null;m_ratio:number|null;
 status:string;fit_status:string;log_likelihood:number|null;
 thresholds:Record<string,JointThresholds>|null;
 pooled_nR_S1:number[];pooled_nR_S2:number[];
 condition_fits:Record<string,MetaFit>;
 comparison:{method:string;status:string;statistic:number|null;p_value:number|null;free_log_likelihood:number|null;free_meta:Record<string,number>;shared_deviance:number|null;goodness_of_fit_p_value:number|null;alpha:number;per_test_alpha:number;replicates:number;successful_replicates:number;fitting_coverage:number|null;monte_carlo_se:number|null;goodness_of_fit_monte_carlo_se:number|null;reason:string};
 diagnostics:{converged:boolean;boundary:boolean;identifiable:boolean;profile_information:number|null;meta_d_se:number|null;type1_se:number|null;type1_interval:[number,number]|null;starts:number;condition_reasons:Record<string,string>;warnings:string[]};
}

const sum=(a:number[])=>a.reduce((n,x)=>n+x,0);
const LOG_SQRT_2PI=Math.log(2*Math.PI)/2;
const MIN_GAP=1e-8,MAX_GAP=20,MAX_META=10;
const lp=(z:number,g:number)=>Math.min(-Number.EPSILON,logNormalCDF(z-g)-logNormalCDF(z));
type Optimized={meta:number;loss:number;gaps:[number,number][];converged:boolean;boundary:boolean;sensitivityBoundary:boolean;criterionBoundary:boolean;information:number|null;starts:number};

/** Maximize each threshold's concave likelihood at fixed m, in the raw gap. */
function bestGap(counts:JointConditionCounts,answer:0|1,m:number,cm:number,padding=.25){
 const terms=[counts.a,counts.b].map((a,s)=>{
  const mu=s?m/2:-m/2,z=answer?mu-cm:cm-mu;
  return {z,base:logNormalCDF(z),submit:a[answer?3:0]+padding,withhold:a[answer?2:1]+padding};
 }).filter(t=>t.submit+t.withhold>0);
 // An empty raw response group contributes no likelihood, for any criterion.
 if(!terms.length)return {gap:1,loss:0};
 const derivative=(gap:number)=>terms.reduce((total,t)=>{
  const v=t.z-gap,logCdf=logNormalCDF(v),logP=Math.min(-Number.EPSILON,logCdf-t.base);
  const inverseMills=Math.exp(-v*v/2-LOG_SQRT_2PI-logCdf);
  return total+inverseMills*(t.withhold*Math.exp(logP)/(-Math.expm1(logP))-t.submit);
 },0);
 let low=MIN_GAP,high=MAX_GAP;
 if(derivative(low)<=0)high=low;
 else if(derivative(high)>=0)low=high;
 else for(let step=0;step<32;step++){const mid=(low+high)/2;if(derivative(mid)>0)low=mid;else high=mid;}
 const gap=(low+high)/2;
 const loss=-terms.reduce((total,t)=>{const logP=Math.min(-Number.EPSILON,logNormalCDF(t.z-gap)-t.base);return total+t.submit*logP+t.withhold*Math.log(-Math.expm1(logP));},0);
 return {gap,loss};
}

function optimize(conditions:JointConditionCounts[],dprime:number,criterion:number,padding=.25):Optimized{
 const cache=new Map<number,{loss:number;gaps:[number,number][]}>();
 const evaluate=(m:number)=>{
  const cached=cache.get(m);if(cached)return cached;
  let loss=0;const gaps:[number,number][]=[];const cm=m*criterion/dprime;
  for(const c of conditions){const left=bestGap(c,0,m,cm,padding),right=bestGap(c,1,m,cm,padding);loss+=left.loss+right.loss;gaps.push([left.gap,right.gap]);}
  const value={loss,gaps};cache.set(m,value);return value;
 };
 const grid=Array.from({length:11},(_,i)=>-MAX_META+2*i);
 const ranked=grid.map((meta,i)=>({meta,i,...evaluate(meta)})).sort((a,b)=>a.loss-b.loss);
 const candidates=ranked.slice(0,3).map(start=>{
  let low=grid[Math.max(0,start.i-1)],high=grid[Math.min(grid.length-1,start.i+1)];
  const ratio=(Math.sqrt(5)-1)/2;
  let x1=high-ratio*(high-low),x2=low+ratio*(high-low),f1=evaluate(x1).loss,f2=evaluate(x2).loss;
  for(let i=0;i<38;i++)if(f1<f2){high=x2;x2=x1;f2=f1;x1=high-ratio*(high-low);f1=evaluate(x1).loss;}else{low=x1;x1=x2;f1=f2;x2=low+ratio*(high-low);f2=evaluate(x2).loss;}
  const meta=(low+high)/2;return {meta,...evaluate(meta)};
 });
 const best=[...candidates,...ranked].sort((a,b)=>a.loss-b.loss)[0];
 const sensitivityBoundary=Math.abs(best.meta)>9.99,criterionBoundary=best.gaps.some(g=>g.some(v=>v<1e-5||v>19.99));
 const boundary=sensitivityBoundary||criterionBoundary;
 const h=.002;
 // A nuisance criterion at its boundary does not itself imply a flat m profile.
 // This curvature is descriptive, not a regular-theory confidence interval.
 const information=sensitivityBoundary?null:(evaluate(best.meta+h).loss+evaluate(best.meta-h).loss-2*best.loss)/(h*h);
 const disagree=candidates.some(c=>Math.abs(c.loss-best.loss)<1e-5&&Math.abs(c.meta-best.meta)>.01);
 return {...best,converged:Number.isFinite(best.loss)&&!disagree,boundary,sensitivityBoundary,criterionBoundary,information,starts:candidates.length};
}

function saturatedLoss(conditions:JointConditionCounts[]){return -conditions.reduce((total,c)=>total+[c.a,c.b].reduce((subtotal,a)=>subtotal+[0,1].reduce((v,answer)=>{const ns=a[answer?3:0]+.25,nw=a[answer?2:1]+.25;return v+ns*Math.log(ns/(ns+nw))+nw*Math.log(nw/(ns+nw));},0),0),0);}

function randomStream(seed:string){let state=2166136261;for(const ch of seed)state=Math.imul(state^ch.charCodeAt(0),16777619);return ()=>{state=(state+0x6D2B79F5)>>>0;let x=Math.imul(state^(state>>>15),1|state);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};}

/** Conditional parametric resampling keeps the observed stimulus/answer totals. */
function bootstrapCounts(conditions:JointConditionCounts[],fit:Optimized,dprime:number,criterion:number,random:()=>number):JointConditionCounts[]{
 const cm=fit.meta*criterion/dprime;
 return conditions.map((c,i)=>{
  const vectors=[c.a,c.b].map((counts,s)=>{
   const a=[0,0,0,0],mu=s?fit.meta/2:-fit.meta/2;
   for(const answer of [0,1] as const){const si=answer?3:0,wi=answer?2:1,total=counts[si]+counts[wi],z=answer?mu-cm:cm-mu,p=Math.exp(lp(z,fit.gaps[i][answer]));let submit=0;for(let j=0;j<total;j++)if(random()<p)submit++;a[si]=submit;a[wi]=total-submit;}
   return a;
  });return {id:c.id,a:vectors[0],b:vectors[1]};
 });
}

/**
 * Proposed extension: common m, risk-specific submission thresholds, pooled
 * initial-response bias. Static fitMeta remains unchanged and independently usable.
 */
export function fitJointMeta(conditions:JointConditionCounts[],options:JointMetaOptions={}):JointMetaFit{
 const alpha=options.alpha??.05;
 const result:JointMetaFit={analysis_version:JOINT_ANALYSIS_VERSION,numerical_fit:null,reporting:{status:'unavailable',reasons:[]},readiness:{minimum_trials_per_condition:options.minimumTrialsPerCondition??40,conditions:[],informative_conditions:0,total_conditions:conditions.length},padding_sensitivity:[],dprime:null,criterion:null,meta_d:null,m_ratio:null,status:'invalid_input',fit_status:'invalid_input',log_likelihood:null,thresholds:null,pooled_nR_S1:[0,0,0,0],pooled_nR_S2:[0,0,0,0],condition_fits:{},comparison:{method:'conditional parametric-bootstrap likelihood-ratio and saturated-model goodness-of-fit',status:'not_evaluated',statistic:null,p_value:null,free_log_likelihood:null,free_meta:{},shared_deviance:null,goodness_of_fit_p_value:null,alpha,per_test_alpha:alpha/2,replicates:0,successful_replicates:0,fitting_coverage:null,monte_carlo_se:null,goodness_of_fit_monte_carlo_se:null,reason:''},diagnostics:{converged:false,boundary:false,identifiable:false,profile_information:null,meta_d_se:null,type1_se:null,type1_interval:null,starts:0,condition_reasons:{},warnings:[]}};
 const finish=(status:string)=>{
  result.status=result.fit_status=status;
  result.reporting.status=status==='poor_model_fit'?'rejected':status==='ok'&&(result.comparison.status==='not_rejected'||result.comparison.status==='not_applicable')?'eligible':result.numerical_fit&& !['boundary','unidentifiable','numerical_failure','no_informative_conditions'].includes(status)?'exploratory':'unavailable';
  result.reporting.reasons=[...new Set([...(status==='ok'?[]:[status]),...Object.values(result.diagnostics.condition_reasons),...(result.comparison.status==='not_evaluated'?['shared_model_not_assessed']:[])])];
  return result;
 };
 if(!conditions.length||new Set(conditions.map(c=>c.id)).size!==conditions.length||conditions.some(c=>!c.id||c.a.length!==4||c.b.length!==4||[...c.a,...c.b].some(v=>!Number.isFinite(v)||v<0))||!Number.isFinite(alpha)||alpha<=0||alpha>=1||(options.minimumTrialsPerCondition!==undefined&&(!Number.isFinite(options.minimumTrialsPerCondition)||options.minimumTrialsPerCondition<1)))return finish('invalid_input');
 for(const c of conditions){result.condition_fits[c.id]=fitMeta(c.a,c.b);for(let i=0;i<4;i++){result.pooled_nR_S1[i]+=c.a[i];result.pooled_nR_S2[i]+=c.b[i];}}
 const a=result.pooled_nR_S1,b=result.pooled_nR_S2,N0=sum(a),N1=sum(b),N=N0+N1;
 result.readiness.conditions=conditions.map(c=>{
  const n=sum(c.a)+sum(c.b),correct=c.a[0]+c.a[1]+c.b[2]+c.b[3],submit=c.a[0]+c.a[3]+c.b[0]+c.b[3];
  const groups=[c.a[0]+c.a[1],c.a[2]+c.a[3],c.b[0]+c.b[1],c.b[2]+c.b[3]];
  const reasons=[...(n<result.readiness.minimum_trials_per_condition?['below_comparison_sample_heuristic']:[]),...(Math.min(correct,n-correct)<5?['sparse_correct_or_error_class']:[]),...(groups.some(g=>g<3)?['sparse_truth_answer_groups']:[]),...(!submit||submit===n?['constant_actions']:[])];
  return {id:c.id,n,correct,incorrect:n-correct,submit,withhold:n-submit,truth_answer_groups:groups,constant_action:!submit||submit===n,comparison_reasons:reasons};
 });
 result.readiness.informative_conditions=result.readiness.conditions.filter(c=>c.correct>0&&c.incorrect>0&&!c.constant_action).length;

 if(conditions.length===1){
  const c=conditions[0],fit=result.condition_fits[c.id];
  result.dprime=fit.dprime;result.criterion=fit.criterion;result.meta_d=fit.meta_d;result.m_ratio=fit.m_ratio;result.log_likelihood=fit.log_likelihood;result.thresholds=fit.thresholds?{[c.id]:fit.thresholds}:null;
  result.diagnostics={...result.diagnostics,converged:fit.fit_status==='ok',boundary:fit.diagnostics.boundary,identifiable:fit.fit_status==='ok',starts:fit.diagnostics.starts,warnings:[...fit.diagnostics.warnings]};
  result.numerical_fit=fit.meta_d===null?null:{meta_d:fit.meta_d,m_ratio:fit.m_ratio,padding:fit.padding,meta_d_se:null};
  result.comparison.status='not_applicable';result.comparison.reason='A single condition is exactly the existing static fit; there is no between-condition equality restriction to test.';
  return finish(fit.fit_status);
 }
 if(!N0||!N1)return finish('missing_class');
 const H=(b[2]+b[3]+.5)/(N1+1),F=(a[2]+a[3]+.5)/(N0+1),zH=normalQuantile(H),zF=normalQuantile(F),dprime=zH-zF,criterion=-(zH+zF)/2;
 result.dprime=dprime;result.criterion=criterion;
 const correct=a[0]+a[1]+b[2]+b[3],submit=a[0]+a[3]+b[0]+b[3];
 if(!correct||correct===N)return finish(correct?'no_errors':'no_correct');
 if(!submit||submit===N)return finish('constant_actions');
 if(Math.abs(dprime)<.05)return finish('near_zero_dprime');
 if(Math.min(correct,N-correct)<5)result.diagnostics.warnings.push('Fewer than five correct or incorrect responses overall. Any numerical fit is exploratory; pseudocounts may dominate sparse observations.');
 for(const c of conditions){const total=sum(c.a)+sum(c.b),s=c.a[0]+c.a[3]+c.b[0]+c.b[3];if(!total)result.diagnostics.condition_reasons[c.id]='missing_condition';else if(!s||s===total)result.diagnostics.condition_reasons[c.id]='constant_actions';}
 if(Object.values(result.diagnostics.condition_reasons).includes('missing_condition'))return finish('missing_condition');
 if(!result.readiness.informative_conditions)return finish('no_informative_conditions');
 if(Object.keys(result.diagnostics.condition_reasons).length)result.diagnostics.warnings.push('Constant-action conditions are retained. Other conditions can identify shared sensitivity; a constant condition cannot independently test the shared-sensitivity assumption.');
 if(N<100)result.diagnostics.warnings.push('Fewer than 100 total trials; the small-sample threshold is a heuristic, not a validated precision guarantee.');
 const fit=optimize(conditions,dprime,criterion),cm=fit.meta*criterion/dprime;
 result.log_likelihood=-fit.loss;
 result.thresholds=Object.fromEntries(conditions.map((c,i)=>[c.id,{left:cm-fit.gaps[i][0],criterion:cm,right:cm+fit.gaps[i][1]}]));
 result.diagnostics.converged=fit.converged;result.diagnostics.boundary=fit.boundary;result.diagnostics.starts=fit.starts;result.diagnostics.profile_information=fit.information;
 if(!fit.converged)return finish('numerical_failure');
 if(fit.boundary)return finish('boundary');
 const se=fit.information!==null&&fit.information>0?1/Math.sqrt(fit.information):null;
 result.diagnostics.meta_d_se=se;result.diagnostics.identifiable=se!==null&&se<5;
 if(!result.diagnostics.identifiable)return finish('unidentifiable');
 const phi=(z:number)=>Math.exp(-z*z/2-LOG_SQRT_2PI);
 const type1se=Math.sqrt(H*(1-H)/(N1+1)/phi(zH)**2+F*(1-F)/(N0+1)/phi(zF)**2);
 result.diagnostics.type1_se=type1se;result.diagnostics.type1_interval=[dprime-1.96*type1se,dprime+1.96*type1se];
 const ratioStable=Math.abs(dprime)>1.96*type1se;
 result.numerical_fit={meta_d:fit.meta,m_ratio:ratioStable?fit.meta/dprime:null,padding:.25,meta_d_se:se};
 if(options.comparison!=='none'){
  for(const padding of [0,.25,.5]){
   const sensitivity=padding===.25?fit:optimize(conditions,dprime,criterion,padding);
   if(sensitivity.converged)result.padding_sensitivity.push({padding,meta_d:sensitivity.meta,m_ratio:sensitivity.meta/dprime,criterion_boundary:sensitivity.criterionBoundary,sensitivity_boundary:sensitivity.sensitivityBoundary,profile_information:sensitivity.information});
  }
  const raw=result.padding_sensitivity.find(p=>p.padding===0);
  if(!raw||raw.sensitivity_boundary||raw.profile_information===null||raw.profile_information<=1e-6){
   result.diagnostics.identifiable=false;
   result.diagnostics.warnings.push('The unpadded sensitivity profile is flat, at its bound, or numerically unresolved. A padded point is not sufficient evidence of identification.');
   return finish('unidentifiable');
  }
 }

 result.diagnostics.warnings.push('Profile curvature and the Type-1 delta-method interval are local approximations; they do not account for repeated items or semantic dependence. Use the separate word-pair bootstrap and report fitting coverage.');
 if(options.comparison!=='none'){
  const minimum=options.minimumTrialsPerCondition??40;
  for(const c of result.readiness.conditions)if(c.comparison_reasons.length)result.diagnostics.condition_reasons[c.id]=c.constant_action?'constant_actions':'insufficient_data_for_model_comparison';
  if(Object.keys(result.diagnostics.condition_reasons).length){result.comparison.status='insufficient_data';result.comparison.reason=`The numerical joint fit was computed. Confirmatory model comparison is deferred by the current conservative readiness policy: ${minimum} trials, 5 correct and 5 errors, 3 observations in each truth/answer group, and action variation per condition. This is not a mathematical requirement for fitting shared sensitivity, nor a metadpy rule. See each condition's actual counts.`;return finish('insufficient_data_for_model_comparison');}
  const free=conditions.map(c=>optimize([c],dprime,criterion));
  if(free.some(f=>!f.converged||f.boundary)){result.comparison.status='unavailable';result.comparison.reason='At least one reward-specific sensitivity fit failed or reached a bound.';return finish('model_comparison_unavailable');}
  const freeLoss=free.reduce((total,f)=>total+f.loss,0),statistic=Math.max(0,2*(fit.loss-freeLoss)),deviance=Math.max(0,2*(fit.loss-saturatedLoss(conditions)));
  result.comparison.statistic=statistic;result.comparison.free_log_likelihood=-freeLoss;result.comparison.free_meta=Object.fromEntries(conditions.map((c,i)=>[c.id,free[i].meta]));result.comparison.shared_deviance=deviance;
  const repetitions=options.bootstrapReplicates??199;result.comparison.replicates=repetitions;
  if(!Number.isInteger(repetitions)||repetitions<39||conditions.some(c=>[...c.a,...c.b].some(v=>!Number.isInteger(v)))){result.comparison.status='unavailable';result.comparison.reason='At least 39 bootstrap replicates and integer raw counts are required; 199 replicates is the default.';return finish('model_comparison_unavailable');}
  const random=randomStream(options.seed??'joint-metad-bootstrap-v1');let successful=0,exceedLR=0,exceedDeviance=0;
  for(let i=0;i<repetitions;i++){
   const sample=bootstrapCounts(conditions,fit,dprime,criterion,random),shared=optimize(sample,dprime,criterion),unconstrained=sample.map(c=>optimize([c],dprime,criterion));
   if(!shared.converged||shared.boundary||unconstrained.some(f=>!f.converged||f.boundary))continue;
   successful++;
   if(Math.max(0,2*(shared.loss-unconstrained.reduce((v,f)=>v+f.loss,0)))>=statistic-1e-8)exceedLR++;
   if(Math.max(0,2*(shared.loss-saturatedLoss(sample)))>=deviance-1e-8)exceedDeviance++;
  }
  result.comparison.successful_replicates=successful;result.comparison.fitting_coverage=successful/repetitions;
  if(successful<Math.max(39,Math.ceil(.9*repetitions))){result.comparison.status='unavailable';result.comparison.reason='Fewer than 90% of bootstrap replicates yielded interior converged fits; report fitting coverage and avoid a combined estimate.';return finish('model_comparison_unavailable');}
  const p=(exceedLR+1)/(successful+1),pgof=(exceedDeviance+1)/(successful+1);
  result.comparison.p_value=p;result.comparison.goodness_of_fit_p_value=pgof;result.comparison.monte_carlo_se=Math.sqrt(p*(1-p)/(successful+1));result.comparison.goodness_of_fit_monte_carlo_se=Math.sqrt(pgof*(1-pgof)/(successful+1));
  if(p<=alpha/2||pgof<=alpha/2){result.comparison.status='rejected';result.comparison.reason=p<=alpha/2?'Reward-specific sensitivities improve fit beyond the shared-sensitivity null.':'The shared conditional SDT model fits worse than expected relative to saturated group probabilities.';return finish('poor_model_fit');}
  result.comparison.status='not_rejected';result.comparison.reason='Neither conditional bootstrap test rejected at alpha/2 (Bonferroni). This is absence of detected misfit, not proof that sensitivities are identical or that the construct is valid.';
 }else{
  result.comparison.reason='Model comparison deliberately skipped, for example inside an outer pair bootstrap. Estimates remain conditional on an unchecked shared-sensitivity assumption.';
 }
 result.meta_d=fit.meta;
 if(Math.abs(dprime)<=1.96*type1se){result.diagnostics.warnings.push('The approximate Type-1 interval contains zero; the ratio is suppressed although sensitivity can be reported.');return finish('unstable_ratio');}
 result.m_ratio=fit.meta/dprime;
 return finish('ok');
}

export type JointSimulation={dprime:number;criterion:number;meta_d:number;seed:string;conditions:{id:string;trials:number;leftGap:number;rightGap:number;meta_d?:number}[]};
/** Seeded generative SDT simulation for validation only, never empirical results. */
export function simulateJointCounts(config:JointSimulation):JointConditionCounts[]{
 if(!Number.isFinite(config.dprime)||Math.abs(config.dprime)<.05||!Number.isFinite(config.criterion)||!Number.isFinite(config.meta_d))throw Error('Simulation requires finite parameters and nonzero Type-1 sensitivity.');
 const random=randomStream(config.seed);
 return config.conditions.map(c=>{
  if(!Number.isInteger(c.trials)||c.trials<2||c.trials%2||![c.leftGap,c.rightGap,c.meta_d??config.meta_d].every(Number.isFinite)||c.leftGap<=0||c.rightGap<=0)throw Error('Simulation needs finite parameters, positive threshold gaps and a positive even trial count.');
  const a=[0,0,0,0],b=[0,0,0,0],m=c.meta_d??config.meta_d,cm=m*config.criterion/config.dprime;
  for(const truth of [0,1])for(let i=0;i<c.trials/2;i++){
   const actualMu=truth?config.dprime/2:-config.dprime/2,answer=random()<normalCDF(actualMu-config.criterion)?1:0,mu=truth?m/2:-m/2,z=answer?mu-cm:cm-mu;
   const submit=random()<Math.exp(lp(z,answer?c.rightGap:c.leftGap));(truth?b:a)[answer?(submit?3:2):(submit?0:1)]++;
  }
  return {id:c.id,a,b};
 });
}
