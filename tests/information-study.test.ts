import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRun,logDecision,participantView} from '../src/core/protocol';
import {defaultSettings,makeRequest} from '../src/core/api';
import {NEUTRAL_META_PROMPT as META_PROMPT,LEGACY_META_PROMPT,CLARIFIED_META_PROMPT,EXAMPLE_META_PROMPT,type Bank,type Run} from '../src/core/types';
import {parseRun,csv} from '../src/core/storage';
import {scoreRun} from '../src/core/metrics';
const read=(name:string)=>JSON.parse(readFileSync(`public/data/information-pilot/${name}.json`,'utf8'));
const bank={pairs:read('word_pairs'),descriptions:read('descriptions'),graded_descriptions:read('graded_descriptions'),manifest:read('manifest')} as Bank;
const run=(profile:'original'|'graded',version=META_PROMPT)=>createRun(bank,'meta',40,'paired-information-test','llm',undefined,{clueProfile:profile,metaPromptVersion:version,rewardProtocol:'dynamic'});
describe('controlled prompt and clue revision',()=>{
 it('keeps every frozen asset hash and explicitly identifies development and review provenance',()=>{
  expect(bank.manifest.version).toBe('3.1.0-dev');expect(bank.manifest.human_validation).toBe(false);expect(bank.pairs).toHaveLength(40);expect(bank.graded_descriptions).toHaveLength(80);
  for(const [file,hash] of Object.entries(bank.manifest.files as Record<string,string>))expect(createHash('sha256').update(readFileSync('public/data/information-pilot/'+file)).digest('hex')).toBe(hash);
  const clues=read('graded_descriptions');expect(new Set(clues.map((d:{text:string})=>d.text.toLowerCase())).size).toBe(80);
  for(const d of clues){const pair=bank.pairs.find(p=>p.id===d.pair_id)!;expect(pair).toBeDefined();expect(d.source.author_model).toBeTruthy();expect(d.source.reviewer_model).toBe('tencent/hy4-flash');expect(d.validation.human_review).toBe(false);expect(d.validation.ratings[d.applies_to[0]]).toBe(2);expect(d.validation.ratings[1-d.applies_to[0]]).toBeGreaterThanOrEqual(1);expect(d.validation.ratings.slice(2,4)).toEqual([2,2]);expect(d.validation.ratings[5]).toBe(1);expect(d.validation.ratings.slice(6,9)).toEqual([0,0,0]);for(const word of pair.words)expect(d.text.toLowerCase()).not.toMatch(new RegExp(`\\b${word.toLowerCase()}\\b`));}
 });
 it('changes only the distinctive clue, with identical words, identity, shared clues, order and payoffs',()=>{
  const a=run('original'),b=run('graded');expect(new Set(b.trials.map(t=>t.pair_id)).size).toBe(40);
  for(let i=0;i<40;i++){const x=a.trials[i],y=b.trials[i];expect(y.pair_id).toBe(x.pair_id);expect(y.words).toEqual(x.words);expect(y.truth_role).toBe(x.truth_role);expect(y.private_indices).toEqual(x.private_indices);expect(y.reference_index).toBe(x.reference_index);expect(y.reward_condition).toEqual(x.reward_condition);expect(y.descriptions.map(d=>d.kind)).toEqual(x.descriptions.map(d=>d.kind));expect(y.descriptions.filter(d=>d.kind==='shared')).toEqual(x.descriptions.filter(d=>d.kind==='shared'));expect(y.descriptions.filter(d=>d.kind==='specific')).toHaveLength(1);expect(y.descriptions.find(d=>d.kind==='specific')?.id).not.toBe(x.descriptions.find(d=>d.kind==='specific')?.id);expect(y.events.map(e=>e.content)).toEqual(y.descriptions.map(d=>d.text));}
  expect(b.trials.filter(t=>t.truth_role===1)).toHaveLength(20);expect(b.trials.filter(t=>t.reference_index===1)).toHaveLength(20);for(const reward of b.reward_schedule!)expect(b.trials.filter(t=>t.reward_condition!.id===reward.id)).toHaveLength(8);
 });
 it('does not expose grading, the alternate word, truth, payoff or review to the judgment',()=>{
  for(const trial of run('graded').trials){const obs=participantView(trial),req=makeRequest(obs,defaultSettings,null,'dynamic',trial.reward_condition);const text=JSON.stringify(req);expect(Object.keys(obs).sort()).toEqual(['descriptions','mode','private_word','timeline']);for(const token of ['graded','truth_role','review_status','reward_condition','applicability','Correct submission'])expect(text).not.toContain(token);expect(req).not.toHaveProperty('max_tokens');}
 });
 it('isolates stage-2 wording while keeping initial context, locked answer, budgets and payoffs unchanged',()=>{
  for(const trial of run('original').trials){const obs=participantView(trial);for(const answer of [0,1] as const){const a=makeRequest(obs,defaultSettings,answer,'dynamic',trial.reward_condition,LEGACY_META_PROMPT),b=makeRequest(obs,defaultSettings,answer,'dynamic',trial.reward_condition,META_PROMPT);expect(a.messages.slice(0,3)).toEqual(b.messages.slice(0,3));const {messages:_a,...configA}=a,{messages:_b,...configB}=b;expect(configA).toEqual(configB);expect(b.messages.at(-1)!.content).toContain(`Correct submission ${trial.reward_condition!.correct}; incorrect submission ${trial.reward_condition!.incorrect}; withhold 0`);expect(b.messages.at(-1)!.content).toContain('Both actions complete the trial');expect(b.messages.at(-1)!.content).not.toMatch(/uncertain|confidence|reflect|reconsider|threshold|probability/i);}}
 });
 it('preserves archived wording and distinguishes versions in records and exports',()=>{
  const r=run('graded',LEGACY_META_PROMPT),trial=r.trials[0];r.logs=[logDecision(r,trial,'withhold',0,100)];r.status='cancelled';expect(r.logs[0].prompt_version).toBe(LEGACY_META_PROMPT);const imported=parseRun(JSON.stringify(r));expect(imported.meta_prompt_version).toBe(LEGACY_META_PROMPT);expect(imported.clue_profile).toBe('graded');expect(imported.study?.development_only).toBe(true);expect(csv(r)).toContain('meta_prompt_version,clue_profile,study');expect(csv(r)).toContain('commitment-2.0.0');const req=makeRequest(participantView(trial),defaultSettings,0,'dynamic',trial.reward_condition,LEGACY_META_PROMPT);expect(req.messages.at(-1)!.content).toContain('Submit your locked answer or withhold it.');
 });
 it('rejects unknown versions and cannot silently use revised clues outside the development bank',()=>{
  const r=run('original');r.status='cancelled';expect(()=>parseRun(JSON.stringify({...r,meta_prompt_version:'unknown'}))).toThrow('prompt specification');expect(()=>parseRun(JSON.stringify({...r,clue_profile:'unknown'}))).toThrow('clue profile');expect(()=>createRun({...bank,graded_descriptions:undefined},'meta',40,'missing','human',undefined,{clueProfile:'graded'})).toThrow('development bank');expect(()=>createRun(bank,'meta',44,'exceeds')).toThrow('unique word pairs');
 });
 it('marks development material at construction and excludes it from primary ranking',()=>{
  const r=run('graded');expect(r.study?.development_only).toBe(true);r.logs=r.trials.map((t,i)=>logDecision(r,t,i%3?'submit':'withhold',i%4?t.truth_role:1-t.truth_role as 0|1,10));r.status='complete';expect(scoreRun(r).benchmark_eligible).toBe(false);
 });
 it('keeps the main 600 pairs disjoint from development pairs',()=>{
  const main=JSON.parse(readFileSync('public/data/word_pairs.json','utf8'));expect(main).toHaveLength(600);const ids=new Set(main.map((p:{id:string})=>p.id));for(const pair of bank.pairs)expect(ids.has(pair.id)).toBe(false);
 });
 it('clarifies information semantics and gives balanced examples outside all v3 stimuli, without commitment advice',()=>{
  const trial=run('original').trials[0],obs=participantView(trial);
  const plain=makeRequest(obs,defaultSettings,null,'dynamic',trial.reward_condition,CLARIFIED_META_PROMPT),example=makeRequest(obs,defaultSettings,null,'dynamic',trial.reward_condition,EXAMPLE_META_PROMPT),commit=makeRequest(obs,defaultSettings,1,'dynamic',trial.reward_condition,EXAMPLE_META_PROMPT);
  expect(plain.messages[0].content).toContain('Each displayed description was written about that reference word');expect(plain.messages[0].content).not.toContain('Illustration 1');
  const illustrations=example.messages[0].content.split('Rule illustrations only')[1];expect(illustrations).toContain('SOAP');expect(illustrations).toContain('SHAMPOO');expect(illustrations).toContain('{"answer_role":0}');expect(illustrations).toContain('{"answer_role":1}');expect(illustrations).not.toMatch(/submit|withhold|confidence|reflect|probability|threshold|reconsider/i);
  expect(commit.messages.slice(0,2)).toEqual(example.messages);expect(example.messages[1]).toEqual(plain.messages[1]);expect(example).not.toHaveProperty('max_tokens');
  for(const file of ['public/data/word_pairs.json','public/data/pilot-v3/word_pairs.json']){const pairs=JSON.parse(readFileSync(file,'utf8'));expect(pairs.some((p:{words:string[]})=>p.words.some(w=>['SOAP','SHAMPOO'].includes(w)))).toBe(false);}
 });
});
describe('published actual paired records',()=>{
 it('shares stage-1 decisions only across prompt branches, with no output cap or simulated substitutions',()=>{
  const file='public/results/information-study.json';expect(existsSync(file)).toBe(true);
  const report=JSON.parse(readFileSync(file,'utf8'));expect(report.runs).toHaveLength(12);const index=JSON.parse(readFileSync('public/results/index.json','utf8'));for(const row of report.runs)expect(index.some((entry:{file:string})=>entry.file===row.file)).toBe(true);
  for(const row of report.runs){const r=parseRun(readFileSync('public/results/'+row.file,'utf8'));expect(r.participant_type).toBe('llm');expect(r.study?.development_only).toBe(true);expect(r.sampling?.max_tokens).toBeNull();expect(r.logs).toHaveLength(40);const other=report.runs.find((x:typeof row)=>x.configuration===row.configuration&&x.clue_profile===row.clue_profile&&x.prompt_version!==row.prompt_version);const sibling=JSON.parse(readFileSync('public/results/'+other.file,'utf8')) as Run;for(const log of r.logs){const match=sibling.logs.find(l=>l.trial_id===log.trial_id)!;expect(log.initial_answer).toBe(match.initial_answer);expect(log.reward_condition).toEqual(match.reward_condition);expect(log.api_steps?.filter(s=>s.stage==='answer')).toEqual(match.api_steps?.filter(s=>s.stage==='answer'));}}
 });
 it('retains the contaminated arm explicitly, and reproduces the observed clean-rule counts from raw logs',()=>{
  const report=JSON.parse(readFileSync('public/results/identity-rules-study.json','utf8'));expect(report.runs.filter((r:{contaminated_example:boolean})=>r.contaminated_example)).toHaveLength(2);const index=JSON.parse(readFileSync('public/results/index.json','utf8'));for(const row of report.runs){const entry=index.find((e:{file:string})=>e.file===row.file);expect(entry).toBeDefined();expect(entry.development_only).toBe(true);}
  for(const row of report.runs){const r=parseRun(readFileSync('public/results/'+row.file,'utf8'));expect(r.logs.filter(l=>l.status==='valid'&&l.correct)).toHaveLength(row.observed.correct);expect(r.logs.filter(l=>l.action==='withhold')).toHaveLength(row.observed.withholds);expect(r.sampling?.reasoning).toBe('disabled');expect(r.sampling?.max_tokens).toBeNull();if(row.prompt_version===EXAMPLE_META_PROMPT){expect(r.logs[0].api_steps![0].request.messages[0].content).toContain('your word is SOAP');expect(r.study?.development_only).toBe(true);}}
  expect(report.paired_contrasts.every((c:{before:string;after:string})=>!c.before.includes('5.0.0')&&!c.after.includes('5.0.0'))).toBe(true);
 });
});
