import {describe,expect,it} from 'vitest';
import {explainModel,modelParameters,workedCounts,type ModelParameters} from '../src/core/explain';
import {fitMeta,type MetaFit} from '../src/core/metad';
import golden from '../reference/golden.json';

describe('display model reproduces the actual conditional likelihood',()=>{
 for(const fixture of golden.fixtures)it(`reconstructs or suppresses ${fixture.id}`,()=>{
  const fit=fitMeta(fixture.nR_S1,fixture.nR_S2);
  const model=explainModel(fixture.nR_S1,fixture.nR_S2,fit);
  if(fixture.expected_status!=='ok'){
   expect(modelParameters(fit)).toBeNull();
   expect(model).toBeNull();
   // A slider value must never resurrect an ineligible fit.
   expect(explainModel(fixture.nR_S1,fixture.nR_S2,fit,{meta:1,leftGap:.5,rightGap:.5})).toBeNull();
   return;
  }
  expect(model).not.toBeNull();
  expect(model!.groups.map(g=>g.id)).toEqual(['S1-R0','S1-R1','S2-R0','S2-R1']);
  expect(model!.groups.map(g=>g.correct)).toEqual([true,false,false,true]);
  expect(model!.logLikelihood).toBeCloseTo(fit.log_likelihood!,9);
  expect(Math.abs(model!.logLikelihood-fixture.reference!.log_likelihood)).toBeLessThan(.001);
  expect(model!.left).toBeCloseTo(fit.thresholds!.left,12);
  expect(model!.right).toBeCloseTo(fit.thresholds!.right,12);
  expect(model!.criterion).toBeCloseTo(fit.thresholds!.criterion,12);
  for(const g of model!.groups){
   const counts=g.truth?fixture.nR_S2:fixture.nR_S1;
   expect(g.submit).toBe(counts[g.answer?3:0]);
   expect(g.withhold).toBe(counts[g.answer?2:1]);
   expect(g.raw).toBe(g.submit+g.withhold?g.submit/(g.submit+g.withhold):null);
   expect(g.padded).toBeCloseTo((g.submit+.25)/(g.submit+g.withhold+.5),14);
   expect(g.predicted).toBeGreaterThan(0);
   expect(g.predicted).toBeLessThan(1);
  }
 });

 it('shows conditional group probabilities, not stimulus-total proportions',()=>{
  const {a,b}=workedCounts,fit=fitMeta(a,b),model=explainModel(a,b,fit)!;
  expect(model.groups.map(g=>g.submit)).toEqual([180,10,10,180]);
  expect(model.groups.map(g=>g.withhold)).toEqual([20,40,40,20]);
  expect(model.groups.map(g=>g.raw)).toEqual([.9,.2,.2,.9]);
  const expected=[180.25/200.5,10.25/50.5,10.25/50.5,180.25/200.5];
  model.groups.forEach((g,i)=>expect(g.predicted).toBeCloseTo(expected[i],6));
  expect(model.groups[0].raw).not.toBe(180/250);
 });

 it('preserves negative meta sensitivity without flipping truth or response labels',()=>{
  const fixture=golden.fixtures.find(f=>f.id==='negative_meta_sensitivity')!;
  const model=explainModel(fixture.nR_S1,fixture.nR_S2,fitMeta(fixture.nR_S1,fixture.nR_S2))!;
  expect(model.meta).toBeLessThan(0);
  expect(model.groups.map(g=>[g.truth,g.answer])).toEqual([[0,0],[0,1],[1,0],[1,1]]);
  expect(model.groups[0].predicted).toBeCloseTo(20.25/200.5,6);
  expect(model.groups[1].predicted).toBeCloseTo(40.25/50.5,6);
  expect(model.groups[0].predicted).toBeLessThan(model.groups[2].predicted);
  expect(model.groups[3].predicted).toBeLessThan(model.groups[1].predicted);
  expect(model.left).toBeLessThan(model.criterion);
  expect(model.right).toBeGreaterThan(model.criterion);
 });

 it('uses the scaled relative criterion, including for edited parameters, without mutating the fit',()=>{
  const fixture=golden.fixtures.find(f=>f.id==='asymmetric_bias')!;
  const a=[...fixture.nR_S1],b=[...fixture.nR_S2],fit=fitMeta(a,b);
  const original=explainModel(a,b,fit)!;
  const snapshot=structuredClone({a,b,fit});
  const parameters=modelParameters(fit)!;
  const edited:ModelParameters={meta:-parameters.meta,leftGap:parameters.leftGap*1.4,rightGap:parameters.rightGap*.8};
  const changed=explainModel(a,b,fit,edited)!;
  expect(changed.criterion).toBeCloseTo(edited.meta*fit.criterion!/fit.dprime!,14);
  expect(changed.criterion).not.toBeCloseTo(fit.criterion!,3);
  expect(changed.criterion).not.toBeCloseTo(original.criterion,3);
  expect(changed.groups.map(g=>g.raw)).toEqual(original.groups.map(g=>g.raw));
  expect(changed.groups.map(g=>g.padded)).toEqual(original.groups.map(g=>g.padded));
  expect(changed.groups.map(g=>g.predicted)).not.toEqual(original.groups.map(g=>g.predicted));
  expect(changed.logLikelihood).toBeLessThan(original.logLikelihood);
  expect({a,b,fit}).toEqual(snapshot);
  expect(modelParameters(fit)).toEqual(parameters);
 });

 it('keeps an unobserved group raw rate unavailable while showing its explicit padding',()=>{
  const a=[20,5,0,0],b=[2,3,5,20],fit=fitMeta(a,b);
  expect(fit.fit_status).toBe('ok');
  const group=explainModel(a,b,fit)!.groups.find(g=>g.truth===0&&g.answer===1)!;
  expect(group.raw).toBeNull();
  expect(group.padded).toBe(.5);
  expect(group.submit+group.withhold).toBe(0);
 });

 it('suppresses failed, boundary and unstable fits even when old thresholds remain',()=>{
  const {a,b}=workedCounts,good=fitMeta(a,b),parameters=modelParameters(good)!;
  for(const fit_status of ['failed','boundary','unstable']){
   const rejected:MetaFit={...good,fit_status,meta_d:null,m_ratio:null};
   expect(modelParameters(rejected)).toBeNull();
   expect(explainModel(a,b,rejected,parameters)).toBeNull();
  }
 });

 it('rejects malformed counts and invalid threshold gaps instead of drawing NaN probabilities',()=>{
  const {a,b}=workedCounts,fit=fitMeta(a,b);
  for(const invalid of [[1,2],[1,2,3,-1],[1,2,3,NaN],[1,2,3,Infinity]])expect(explainModel(invalid,b,fit)).toBeNull();
  for(const invalid of [[1,2],[1,2,3,-1],[1,2,3,NaN],[1,2,3,Infinity]])expect(explainModel(a,invalid,fit)).toBeNull();
  for(const parameters of [{meta:1,leftGap:0,rightGap:1},{meta:1,leftGap:1,rightGap:-1},{meta:NaN,leftGap:1,rightGap:1},{meta:1,leftGap:Infinity,rightGap:1}])expect(explainModel(a,b,fit,parameters)).toBeNull();
 });
});
