/** Reanalyse frozen logs. Never modifies stimuli, run logs, or archived summaries. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {scoreRun,rewardCounts} from '../src/core/metrics';
import {fitJointMeta,simulateJointCounts,JOINT_ANALYSIS_VERSION} from '../src/core/joint-metad';
import type {Run} from '../src/core/types';
import audit from '../evidence/metric-eligibility-audit.json';
const runs=audit.runs.map(reference=>{
 const raw=readFileSync('public/results/'+reference.file,'utf8'),run=JSON.parse(raw) as Run,scores=scoreRun(run);
 if(!('fit' in scores.summary)||!scores.summary.joint)throw Error('Expected joint fit');
 const joint=scores.summary.joint,oracle=reference.numerical_joint_fit_without_reporting_gates;
 if(!joint.numerical_fit||Math.abs(joint.numerical_fit.meta_d-oracle.meta_d)>.001)throw Error('Independent SciPy disagreement');
 const currentRaw=readFileSync('public/results/'+reference.file,'utf8');if(currentRaw!==raw)throw Error('Raw log changed');
 return {file:reference.file,model:run.model,bank_version:run.bank_version,raw_sha256:createHash('sha256').update(raw).digest('hex'),analysis_version:JOINT_ANALYSIS_VERSION,counts:rewardCounts(run.logs,run.reward_schedule),joint,qualified:{meta_d:scores.summary.fit.meta_d,m_ratio:scores.summary.fit.m_ratio},exploratory_uncertainty:scores.exploratory_uncertainty,benchmark_eligible:scores.benchmark_eligible,oracle_absolute_error:{meta_d:Math.abs(joint.numerical_fit.meta_d-oracle.meta_d),m_ratio:Math.abs(joint.numerical_fit.m_ratio!-oracle.m_ratio),log_likelihood:Math.abs(joint.log_likelihood!-oracle.log_likelihood)}};
});
const recovery=[];
for(const n of [100,300,600])for(const constantCondition of [false,true]){
 const samples=[];
 for(let seed=0;seed<12;seed++){
  const counts=simulateJointCounts({dprime:1.5,criterion:.2,meta_d:1.2,seed:`reporting-recovery-${n}-${seed}`,conditions:[.2,.5,.8,1.2,1.7].map((g,i)=>({id:`P${i+1}`,trials:n/5,leftGap:g,rightGap:g+.15}))});
  if(constantCondition){const c=counts[0];for(const a of [c.a,c.b]){a[0]+=a[1];a[1]=0;a[3]+=a[2];a[2]=0;}}
  const fit=fitJointMeta(counts,{comparison:'none'});
  samples.push({seed,fit_status:fit.fit_status,meta_d:fit.meta_d,m_ratio:fit.m_ratio,informative_conditions:fit.readiness.informative_conditions});
 }
 const meta=samples.flatMap(s=>s.meta_d===null?[]:[s.meta_d]);
 recovery.push({n,constant_condition:constantCondition,known_meta_d:1.2,known_dprime:1.5,replications:samples.length,successful:meta.length,bias:meta.reduce((v,x)=>v+x-1.2,0)/meta.length,rmse:Math.sqrt(meta.reduce((v,x)=>v+(x-1.2)**2,0)/meta.length),samples});
}
const report={executed_at:new Date().toISOString(),analysis_version:JOINT_ANALYSIS_VERSION,purpose:'Versioned reanalysis of existing frozen v3 pilot logs, not new API experiments. Same 0.25-padded conditional joint likelihood; reporting gates are separated from numerical solvability.',limitations:['Exploratory candidates are not qualified benchmark scores.','The independent SciPy audit does not validate the shared-sensitivity assumption.','Bootstrap intervals condition on an unverified model and exclude non-estimable replicates; report fitting coverage.','Recovery below skips model assessment and tests numerical behaviour only. Twelve seeds per scenario are not a calibration or power study.','The forced constant first condition is a diagnostic boundary-policy intervention; other conditions follow known SDT sensitivity.','Neither numerical recovery nor unique pairs establishes psychological validity or semantic independence.'],runs,recovery};
mkdirSync('evidence',{recursive:true});
writeFileSync('evidence/metric-reporting-validation.json',JSON.stringify(report,null,2)+'\n');
writeFileSync('public/results/metric-reanalysis-v2.1.json',JSON.stringify({...report,recovery:recovery.map(({samples,...summary})=>summary)},null,2)+'\n');
console.log(JSON.stringify({runs:runs.map(r=>({file:r.file,candidate:r.joint.numerical_fit,reporting:r.joint.reporting.status,intervals:r.exploratory_uncertainty,oracle:r.oracle_absolute_error})),recovery:recovery.map(({samples,...summary})=>summary)},null,2));
