import {describe,it,expect} from 'vitest';
import {fitJointMeta,JOINT_ANALYSIS_VERSION,simulateJointCounts} from '../src/core/joint-metad';
import audit from '../evidence/metric-eligibility-audit.json';
import {scoreRun} from '../src/core/metrics';
import {readFileSync} from 'node:fs';
import type {Run} from '../src/core/types';
describe('separate numerical estimation from benchmark qualification',()=>{
 for(const r of audit.runs)it(`reanalyses preserved real counts against independent SciPy: ${r.file}`,()=>{
  const snapshot=structuredClone(r.conditions),j=fitJointMeta(r.conditions),ref=r.numerical_joint_fit_without_reporting_gates;
  expect(r.conditions).toEqual(snapshot);expect(j.analysis_version).toBe(JOINT_ANALYSIS_VERSION);
  expect(j.reporting.status).toBe('exploratory');expect(j.fit_status).toBe('insufficient_data_for_model_comparison');
  expect(j.meta_d).toBeNull();expect(j.m_ratio).toBeNull();
  expect(j.numerical_fit!.meta_d).toBeCloseTo(ref.meta_d,5);expect(j.numerical_fit!.m_ratio).toBeCloseTo(ref.m_ratio,5);
  expect(j.log_likelihood).toBeCloseTo(ref.log_likelihood,5);
  expect(j.readiness.conditions).toHaveLength(5);expect(j.readiness.conditions.every(c=>c.n===20)).toBe(true);
  expect(j.readiness.conditions.some(c=>c.constant_action)).toBe(true);
  expect(j.padding_sensitivity).toHaveLength(3);
  for(const row of r.type2_padding_sensitivity_audit){const current=j.padding_sensitivity.find(p=>p.padding===row.padding)!;expect(current.meta_d).toBeCloseTo(row.fit.meta_d,4);}
  expect(j.padding_sensitivity[0].criterion_boundary).toBe(true);
 });
 it('retains information from other conditions when one condition always submits',()=>{
  const counts=simulateJointCounts({dprime:1.5,criterion:.2,meta_d:1.2,seed:'one-constant-recovery',conditions:[.2,.5,.8,1.2,1.7].map((g,i)=>({id:`P${i}`,trials:2000,leftGap:g,rightGap:g+.15}))});
  for(const a of [counts[0].a,counts[0].b]){a[0]+=a[1];a[1]=0;a[3]+=a[2];a[2]=0;}
  const j=fitJointMeta(counts);expect(j.numerical_fit!.meta_d).toBeCloseTo(1.2,0);expect(j.reporting.status).toBe('exploratory');expect(j.readiness.informative_conditions).toBe(4);
  expect(j.pooled_nR_S1.reduce((a,b)=>a+b)).toBe(5000);
 });
 it('does not mistake payoff-only action changes for within-payoff information',()=>{
  const j=fitJointMeta([{id:'a',a:[40,0,0,10],b:[10,0,0,40]},{id:'b',a:[0,40,10,0],b:[0,10,40,0]}]);
  expect(j.fit_status).toBe('no_informative_conditions');expect(j.numerical_fit).toBeNull();expect(j.reporting.status).toBe('unavailable');
 });
 it('keeps exploratory intervals distinct and does not rank the real pilot',()=>{
  const run=JSON.parse(readFileSync('public/results/v3-pilot-hy4-flash-disabled.json','utf8')) as Run;
  run.uncertainty_repetitions=10;
  const scores=scoreRun(run);
  expect(scores.benchmark_eligible).toBe(false);expect(scores.uncertainty.m_ratio).toBeNull();
  expect(scores.exploratory_uncertainty).not.toBeNull();expect(scores.exploratory_uncertainty!.repetitions).toBe(10);
  expect(scores.analysis_version).toBe(JOINT_ANALYSIS_VERSION);
 },30000);
});
