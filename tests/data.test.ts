import {describe,it,expect} from 'vitest';
import {validateData} from '../scripts/validate-data.mjs';
import pairs from '../public/data/word_pairs.json';import descriptions from '../public/data/descriptions.json';import manifest from '../public/data/manifest.json';
describe('stimulus validator rejects corrupted and leaking data',()=>{
 it('validates all source records and actual SHA-256 hashes',()=>expect(validateData(pairs,descriptions,manifest)).toEqual([]));
 const mutations:[string,(p:typeof pairs,d:typeof descriptions,m:typeof manifest)=>void][]=[
  ['missing pair ID',p=>{p[0].id='';}],['duplicate pair',(p)=>{p[1].words=[...p[0].words];}],['duplicate description ID',(_p,d)=>{d[1].id=d[0].id;}],['duplicate clue',(_p,d)=>{d[1].text=d[0].text;}],['word leakage',(p,d)=>{d[0].text='The word is '+p[0].words[0];}],['invalid applicability',(_p,d)=>{d[0].applies_to=[2];}],['unverified claim of human review',(_p,d)=>{d[0].review_status='human_validated';}],['invalid split',p=>{p[0].split='train-and-test';}],['wrong manifest count',(_p,_d,m)=>{m.counts.pairs=999;}]
 ];
 for(const [name,mutate] of mutations)it(name,()=>{const p=structuredClone(pairs),d=structuredClone(descriptions),m=structuredClone(manifest);mutate(p,d,m);expect(validateData(p,d,m,false).length).toBeGreaterThan(0);});
});
