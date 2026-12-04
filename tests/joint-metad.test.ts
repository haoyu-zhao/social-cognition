import {describe,expect,it} from 'vitest';
import {fitJointMeta,simulateJointCounts,type JointConditionCounts} from '../src/core/joint-metad';
import {fitMeta,logNormalCDF,normalQuantile} from '../src/core/metad';
import golden from '../reference/joint-golden.json';
import staticGolden from '../reference/golden.json';

const unchecked={comparison:'none' as const};
const fixture=(id:string)=>golden.fixtures.find(f=>f.id===id)!;
const two=(a:number[],b:number[]):JointConditionCounts[]=>[{id:'R1',a,b},{id:'R2',a:[...a],b:[...b]}];

describe('joint reward-condition conditional SDT extension',()=>{
 for(const f of staticGolden.fixtures)it(`one risk preserves static estimator exactly: ${f.id}`,()=>{
  const staticFit=fitMeta(f.nR_S1,f.nR_S2),joint=fitJointMeta([{id:'R1',a:f.nR_S1,b:f.nR_S2}]);
  for(const key of ['dprime','criterion','meta_d','m_ratio','fit_status','log_likelihood'] as const)expect(joint[key]).toBe(staticFit[key]);
  expect(joint.thresholds).toEqual(staticFit.thresholds?{R1:staticFit.thresholds}:null);
  expect(joint.comparison.status).toBe('not_applicable');
 });

 for(const f of golden.fixtures)it(`matches independent full-dimensional scipy optimization: ${f.id}`,()=>{
  const fit=fitJointMeta(f.conditions,unchecked),ref=f.reference;
  expect(fit.fit_status).toBe('ok');
  expect(fit.dprime).toBeCloseTo(ref.dprime,6);
  expect(fit.criterion).toBeCloseTo(ref.criterion,6);
  expect(Math.abs(fit.meta_d!-ref.meta_d)).toBeLessThan(.001);
  expect(Math.abs(fit.m_ratio!-ref.m_ratio)).toBeLessThan(.001);
  expect(Math.abs(fit.log_likelihood!-ref.log_likelihood)).toBeLessThan(.001);
  for(const c of f.conditions){
   const threshold=fit.thresholds![c.id],r=ref.thresholds[c.id as keyof typeof ref.thresholds];
   expect(Math.abs(threshold.left-r.left)).toBeLessThan(.001);
   expect(Math.abs(threshold.right-r.right)).toBeLessThan(.001);
  }
 });

 it('pads the pooled initial-choice table once and retains each risk likelihood separately',()=>{
  const conditions=fixture('shared_positive').conditions,fit=fitJointMeta(conditions,unchecked);
  const a=conditions.reduce((v,c)=>v.map((x,i)=>x+c.a[i]),[0,0,0,0]),b=conditions.reduce((v,c)=>v.map((x,i)=>x+c.b[i]),[0,0,0,0]);
  const H=(b[2]+b[3]+.5)/(b.reduce((s,x)=>s+x,0)+1),F=(a[2]+a[3]+.5)/(a.reduce((s,x)=>s+x,0)+1);
  expect(fit.dprime).toBe(normalQuantile(H)-normalQuantile(F));
  expect(fit.pooled_nR_S1).toEqual(a);expect(fit.pooled_nR_S2).toEqual(b);
  let ll=0;
  for(const condition of conditions)for(const [s,counts] of [condition.a,condition.b].entries())for(const answer of [0,1]){
   const t=fit.thresholds![condition.id],mu=s?fit.meta_d!/2:-fit.meta_d!/2;
   const z=answer?mu-t.criterion:t.criterion-mu,gap=answer?t.right-t.criterion:t.criterion-t.left;
   const lp=logNormalCDF(z-gap)-logNormalCDF(z),ns=counts[answer?3:0]+.25,nw=counts[answer?2:1]+.25;
   ll+=ns*lp+nw*Math.log(-Math.expm1(lp));
  }
  expect(ll).toBeCloseTo(fit.log_likelihood!,7);
  // Pooling heterogeneous thresholds is a different model and must not be used.
  expect(Math.abs(fit.meta_d!-fitMeta(a,b).meta_d!)).toBeGreaterThan(.1);
  expect(new Set(Object.values(fit.thresholds!).map(t=>t.left.toFixed(2))).size).toBe(5);
 });

 it('recovers positive and negative sensitivity with a reproducible seeded simulator',()=>{
  for(const meta_d of [1.2,-1.]){
   const config={dprime:1.5,criterion:.2,meta_d,seed:`recovery-${meta_d}`,conditions:[.2,.5,.8,1.2,1.7].map((leftGap,i)=>({id:`R${i+1}`,trials:10000,leftGap,rightGap:leftGap+.15}))};
   const counts=simulateJointCounts(config),snapshot=structuredClone(counts),fit=fitJointMeta(counts,unchecked);
   expect(counts).toEqual(simulateJointCounts(config));expect(counts).toEqual(snapshot);
   expect(fit.fit_status).toBe('ok');
   expect(Math.abs(fit.meta_d!-meta_d)).toBeLessThan(.12);
   expect(Math.abs(fit.dprime!-config.dprime)).toBeLessThan(.06);
   expect(Math.abs(fit.criterion!-config.criterion)).toBeLessThan(.04);
   for(const c of config.conditions){const t=fit.thresholds![c.id];expect(Math.abs(t.criterion-t.left-c.leftGap)).toBeLessThan(.12);expect(Math.abs(t.right-t.criterion-c.rightGap)).toBeLessThan(.12);}
  }
 });

 it('reports missing classes, absent errors, constant actions and sparse cells distinctly',()=>{
  const cases:[JointConditionCounts[],string][]=[
   [two([0,0,0,0],[5,5,20,20]),'missing_class'],
   [two([10,10,0,0],[0,0,10,10]),'no_errors'],
   [two([0,0,10,10],[10,10,0,0]),'no_correct'],
   [two([20,0,0,5],[5,0,0,20]),'constant_actions'],
   [two([5,5,5,5],[5,5,5,5]),'near_zero_dprime'],
   [two([10,10,1,0],[0,1,10,10]),'unidentifiable'],
   [[{id:'R1',a:[20,0,0,5],b:[5,0,0,20]},{id:'R2',a:[15,5,2,3],b:[2,3,5,15]}],'insufficient_data_for_model_comparison'],
   [[{id:'R1',a:[0,0,0,0],b:[0,0,0,0]},{id:'R2',a:[15,5,2,3],b:[2,3,5,15]}],'missing_condition'],
   [two([4,1,1,1],[1,1,1,4]),'insufficient_data_for_model_comparison'],
  ];
  for(const [conditions,status] of cases){const fit=fitJointMeta(conditions);expect(fit.fit_status).toBe(status);expect(fit.m_ratio).toBeNull();expect(fit.meta_d).toBeNull();}
 });

 it('rejects invalid inputs and preserves caller counts',()=>{
  expect(fitJointMeta([]).fit_status).toBe('invalid_input');
  expect(fitJointMeta([{id:'x',a:[1,2],b:[1,2]}]).fit_status).toBe('invalid_input');
  expect(fitJointMeta(two([1,-1,2,3],[1,2,3,4])).fit_status).toBe('invalid_input');
  expect(fitJointMeta([{id:'x',a:[1,2,3,4],b:[1,2,3,4]},{id:'x',a:[1,2,3,4],b:[1,2,3,4]}]).fit_status).toBe('invalid_input');
  const conditions=fixture('shared_positive').conditions,snapshot=structuredClone(conditions);
  fitJointMeta(conditions,unchecked);expect(conditions).toEqual(snapshot);
  expect(()=>simulateJointCounts({dprime:1,criterion:0,meta_d:1,seed:'a',conditions:[{id:'a',trials:10,leftGap:Infinity,rightGap:1}]})).toThrow();
 });

 it('does not turn an explicitly unchecked shared model into a passed comparison',()=>{
  const fit=fitJointMeta(fixture('heterogeneous').conditions,unchecked);
  expect(fit.reporting.status).toBe('exploratory');
  expect(fit.comparison.status).toBe('not_evaluated');
  expect(fit.comparison.p_value).toBeNull();
  expect(fit.comparison.reason).toContain('unchecked');
 });

 it('suppresses an unstable ratio separately from an estimable sensitivity',()=>{
  const fit=fitJointMeta(two([35,17,18,30],[30,18,17,35]),unchecked);
  expect(fit.fit_status).toBe('unstable_ratio');expect(fit.meta_d).not.toBeNull();expect(fit.m_ratio).toBeNull();
  expect(fit.diagnostics.type1_interval![0]).toBeLessThan(0);expect(fit.diagnostics.type1_interval![1]).toBeGreaterThan(0);
 });

 it('suppresses optimization-bound solutions',()=>{
  const fit=fitJointMeta(two([999999,1,1000,0],[0,1000,1,999999]),unchecked);
  expect(fit.fit_status).toBe('boundary');expect(fit.diagnostics.boundary).toBe(true);
  expect(fit.meta_d).toBeNull();expect(fit.m_ratio).toBeNull();
 });

 it('rejects incompatible reward-specific sensitivities and suppresses combined metrics',()=>{
  const fit=fitJointMeta(fixture('heterogeneous').conditions,{seed:'heterogeneous-test',bootstrapReplicates:39});
  expect(fit.fit_status).toBe('poor_model_fit');
  expect(fit.reporting.status).toBe('rejected');
  expect(fit.numerical_fit).not.toBeNull();
  expect(fit.comparison.status).toBe('rejected');
  expect(fit.meta_d).toBeNull();expect(fit.m_ratio).toBeNull();
  expect(fit.comparison.p_value).toBeLessThanOrEqual(.025);
  expect(fit.comparison.statistic).toBeCloseTo(fixture('heterogeneous').lr_statistic,2);
  expect(fit.comparison.fitting_coverage).toBeGreaterThanOrEqual(.9);
  expect(Object.values(fit.condition_fits).every(f=>f.fit_status==='ok')).toBe(true);
 },60000);

 it('retains an adequate shared fit with deterministic bootstrap diagnostics',()=>{
  const options={seed:'shared-test',bootstrapReplicates:39},a=fitJointMeta(fixture('shared_positive').conditions,options),b=fitJointMeta(fixture('shared_positive').conditions,options);
  expect(a).toEqual(b);
  expect(a.fit_status).toBe('ok');expect(a.comparison.status).toBe('not_rejected');
  expect(a.comparison.statistic).toBeCloseTo(fixture('shared_positive').lr_statistic,2);
  expect(a.comparison.shared_deviance).toBeGreaterThanOrEqual(a.comparison.statistic!);
  expect(a.comparison.p_value).toBeGreaterThan(.025);
  expect(a.comparison.goodness_of_fit_p_value).toBeGreaterThan(.025);
  expect(a.diagnostics.meta_d_se).toBeGreaterThan(0);
 },120000);

 it('detects conditional SDT misfit even when equal sensitivities are not rejected',()=>{
  // One response side shows positive action sensitivity and the other negative.
  // All conditions are identical, so a heterogeneity-only test cannot detect it.
  const conditions=two([180,20,5,45],[5,45,180,20]);
  const fit=fitJointMeta(conditions,{seed:'shape-misfit',bootstrapReplicates:39});
  expect(fit.fit_status).toBe('poor_model_fit');
  expect(fit.comparison.p_value).toBeGreaterThan(.025);
  expect(fit.comparison.goodness_of_fit_p_value).toBeLessThanOrEqual(.025);
  expect(fit.meta_d).toBeNull();expect(fit.m_ratio).toBeNull();
 },60000);
});
