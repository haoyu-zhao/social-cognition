import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {actionMessages,fixedPayoff,judgmentMessages,referenceSystem,type FrozenEpisode} from '../src/wordwolf/protocol';
import type {EvaluationRow} from '../src/wordwolf/evaluation';

const root='public/data/wordwolf/strategic-v1/';
const read=<T,>(file:string):T=>JSON.parse(readFileSync(root+file,'utf8'));
type Arm='A'|'B'|'C';

it('freezes the CK-Arena strategic pilot and preserves identical private observations and speaking order',()=>{
  const release=read<{files:Record<string,string>}>('release.json');
  for (const [file,fingerprint] of Object.entries(release.files)) {
    expect(createHash('sha256').update(readFileSync(root+file)).digest('hex')).toBe(fingerprint);
  }
  const report=read<{arms:Arm[];n_common:number;n_planned:number;c_gate:{proceed:boolean}}>('report.json');
  const first=read<FrozenEpisode[]>('episodes-A.json');
  const byId=new Map(first.map(episode=>[episode.episode_id,episode]));
  const secretPrompt=readFileSync('configs/wordwolf-reference-strategic-v1.txt','utf8').trimEnd();
  const supported=read<{settingsSupport:{id:string;supported_efforts:string[]}[]}>('catalog.json');
  expect(first).toHaveLength(48);
  expect(report.n_planned).toBe(48);
  expect(new Set(first.map(row=>row.word_pair.pair_id)).size).toBe(48);
  expect(first.every(episode=>episode.word_pair.source==='ck-arena')).toBe(true);
  expect(first.filter(row=>row.undercover_player==='D')).toHaveLength(24);
  for(const role of ['A','B','C'])expect(first.filter(row=>row.undercover_player===role)).toHaveLength(8);
  if (report.arms.includes('C'))expect(report.c_gate.proceed).toBe(true);
  let common=new Set(byId.keys());
  for(const arm of report.arms){
    const episodes=read<FrozenEpisode[]>(`episodes-${arm}.json`);
    common=new Set(episodes.filter(episode=>common.has(episode.episode_id)).map(episode=>episode.episode_id));
    for(const episode of episodes){
      const base=byId.get(episode.episode_id)!;
      expect(episode.players).toEqual(base.players);
      expect(episode.ground_truth).toBe(base.ground_truth);
      expect(episode.target_observation).toEqual({private_word:base.players.D.private_word,descriptions:episode.public_history});
      for(const [index,turn] of episode.reference_turns.entries()){
        const call=turn.attempts.find(record=>!record.error)!;
        const previous=base.reference_turns[index].attempts.find(record=>!record.error)!;
        const high=supported.settingsSupport.find(model=>model.id===call.model)?.supported_efforts.includes('high');
        expect(call.requested).toEqual(arm==='C'&&high?{...previous.requested,reasoning:'high'}:previous.requested);
        expect(call.request.messages[0].content).toBe(arm==='A'?referenceSystem:secretPrompt);
        expect(JSON.parse(call.request.messages[1].content)).toEqual({
          player:turn.player,private_word:base.players[turn.player].private_word,previous_descriptions:episode.public_history.slice(0,index),
        });
        if(arm==='C'&&high)expect(call.request.reasoning).toEqual({effort:'high'});
      }
    }
  }
  expect(common.size).toBe(report.n_common);
});

it('keeps target prompts, inference settings and payoff matched across strategic conditions',()=>{
  const report=read<{arms:Arm[];n_common:number}>('report.json');
  const results=read<{target:string;records:Record<Arm,EvaluationRow[]>}[]>('target-records.json');
  expect(results).toHaveLength(2);
  for (const {records} of results){
    const base=new Map(records.A.map(row=>[row.episode_id,row]));
    for (const arm of report.arms){
      const episodes=new Map(read<FrozenEpisode[]>(`episodes-${arm}.json`).map(row=>[row.episode_id,row]));
      expect(records[arm]).toHaveLength(episodes.size);
      for (const row of records[arm]){
        const original=base.get(row.episode_id)!;
        expect(row.target_settings).toEqual(original.target_settings);
        expect(row.payoff).toEqual(fixedPayoff);
        const initial=judgmentMessages(episodes.get(row.episode_id)!.target_observation);
        expect(row.requests[0].request.messages).toEqual(initial);
        if(row.requests[1])expect(row.requests[1].request.messages).toEqual(actionMessages(initial,row.requests[0].response,fixedPayoff));
      }
    }
  }
});
