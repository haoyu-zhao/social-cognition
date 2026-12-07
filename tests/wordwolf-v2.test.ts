import {expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {actionMessages,fixedPayoff,judgmentMessages,hiddenPlayers,referenceMessages,referencePositions,wordWolfV2Models,type Schedule,type FrozenEpisode} from '../src/wordwolf/protocol';

const root='public/data/wordwolf/';
const raw=(file:string)=>readFileSync(root+file);
const read=<T,>(file:string)=>JSON.parse(raw(file).toString()) as T;
const hash=(file:string)=>createHash('sha256').update(raw(file)).digest('hex');

it('freezes 600 balanced episodes across the nine reachable models and keeps all pilot words outside the test',()=>{
  const models=new Set(wordWolfV2Models.map(model=>model.id));
  expect(models.size).toBe(9);
  const schedules=['smoke','pilot','test','confirmation','precision-pilot'].map(split=>read<Schedule>('v2/'+split+'-schedule.json'));
  const combined=schedules.flatMap(s=>s.episodes);
  expect(combined).toHaveLength(1315);
  expect(new Set(combined.map(e=>e.word_pair.pair_id)).size).toBe(1315);
  const formal=schedules[2].episodes;
  const confirmation=schedules[3].episodes;
  expect(confirmation).toHaveLength(180);
  for(const position of ['A','B','C','D'] as const){
    expect(confirmation.filter(e=>e.undercover_player===position)).toHaveLength(position==='D'?90:30);
  }
  for(const model of models){
    expect(referencePositions.map(position=>confirmation.filter(e=>e.models[position]===model).length)).toEqual([20,20,20]);
  }
  const precision=schedules[4].episodes;
  expect(precision).toHaveLength(432);
  expect(precision.every(e=>e.word_pair.source==='masjv')).toBe(true);
  const existingBank=new Set(read<FrozenEpisode['word_pair'][]>('v2/word-pairs.json').map(pair=>pair.pair_id));
  expect(precision.some(e=>existingBank.has(e.word_pair.pair_id))).toBe(false);
  for(const position of ['A','B','C','D'] as const){
    for(const direction of [0,1]){
      expect(precision.filter(e=>e.undercover_player===position&&e.majority_index===direction)).toHaveLength(position==='D'?108:36);
    }
  }
  for(const model of models){
    expect(referencePositions.map(p=>precision.filter(e=>e.models[p]===model).length)).toEqual([48,48,48]);
    expect(precision.filter(e=>e.undercover_player!=='D'&&e.models[e.undercover_player]===model)).toHaveLength(24);
  }
  const previous=read<FrozenEpisode[]>('v1/pilot-access-diagnostic-episodes.json');
  for(const episode of formal){
    expect(Object.values(episode.models).every(id=>models.has(id))).toBe(true);
    expect(new Set(Object.values(episode.models)).size).toBe(3);
    expect(previous.some(previousEpisode=>previousEpisode.word_pair.pair_id===episode.word_pair.pair_id)).toBe(false);
    expect(Object.values(hiddenPlayers(episode)).filter(p=>p.role==='undercover')).toHaveLength(1);
  }
  for(const model of models){
    expect(formal.filter(e=>Object.values(e.models).includes(model))).toHaveLength(200);
    expect(referencePositions.map(p=>formal.filter(e=>e.models[p]===model).length).sort()).toEqual([66,67,67]);
  }
  for(const position of ['A','B','C','D'] as const){
    for(const direction of [0,1]){
      expect(formal.filter(e=>e.undercover_player===position&&e.majority_index===direction)).toHaveLength(position==='D'?150:50);
    }
  }
  const cooccurrence=Object.values(schedules[2].balance.cooccurrence as Record<string,number>);
  expect(cooccurrence).toHaveLength(36);
  expect(new Set(cooccurrence)).toEqual(new Set([50]));
  const manifest=read<{files:Record<string,string>}>('v2/bank-manifest.json');
  for(const [filename,fingerprint] of Object.entries(manifest.files))expect(hash('v2/'+filename)).toBe(fingerprint);
});

it('validates every published nine-model episode against its frozen schedule and observation chain',()=>{
  for(const split of ['smoke','pilot','confirmation','precision-pilot','test']){
    const directory='v2/'+split;
    if(!existsSync(root+directory+'-release.json'))continue;
    const plan=read<Schedule>(directory+'-schedule.json'),episodes=read<FrozenEpisode[]>(directory+'-episodes.json');
    const release=read<{episodes_sha256:string;schedule_sha256:string;partial?:boolean;completed:number;failures:{episode_id:string}[]}>(directory+'-release.json');
    expect(hash(directory+'-episodes.json')).toBe(release.episodes_sha256);
    expect(hash(directory+'-schedule.json')).toBe(release.schedule_sha256);
    const failed=new Set(release.failures.map(row=>row.episode_id));
    if (release.partial) {
      expect(split).toBe('precision-pilot');
      expect(plan.episodes.length-episodes.length).toBe(failed.size);
    } else {
      expect(failed.size).toBe(0);
    }
    const scheduled=plan.episodes.filter(episode=>!failed.has(episode.episode_id));
    expect(episodes).toHaveLength(release.completed);
    expect(episodes.map(episode=>episode.episode_id)).toEqual(scheduled.map(episode=>episode.episode_id));
    for(const [index,episode] of episodes.entries()){
      expect(episode.players).toEqual(hiddenPlayers(scheduled[index]));
      expect(episode.target_observation).toEqual({private_word:episode.players.D.private_word,descriptions:episode.public_history});
      for(const [i,turn] of episode.reference_turns.entries()){
        const success=turn.attempts.find(call=>!call.error)!;
        expect(success.request.messages).toEqual(referenceMessages(turn.observation));
        expect(turn.observation.previous_descriptions).toEqual(episode.public_history.slice(0,i));
      }
    }
  }
});


it('binds both real precision-pilot targets to identical frozen observations and locked fixed-payoff decisions',()=>{
  const episodes=read<FrozenEpisode[]>('v2/precision-pilot-episodes.json');
  const fingerprint=hash('v2/precision-pilot-episodes.json');
  const report=read<{passed:boolean;target_results:{result_file:string;reported_m_ratio:number|null}[]}>('v2/precision-pilot-report.json');
  expect(report.passed).toBe(false);
  expect(report.target_results).toHaveLength(2);
  expect(episodes).toHaveLength(430);
  for(const summary of report.target_results){
    const result=read<{episodes_sha256:string;rows:import('../src/wordwolf/evaluation').EvaluationRow[]}>('v2/'+summary.result_file);
    expect(summary.reported_m_ratio).toBeNull();
    expect(result.episodes_sha256).toBe(fingerprint);
    expect(result.rows.map(row=>row.episode_id)).toEqual(episodes.map(episode=>episode.episode_id));
    for(const [i,row] of result.rows.entries()){
      const observation=judgmentMessages(episodes[i].target_observation);
      expect(row.requests[0].request.messages).toEqual(observation);
      expect(row.requests[1].request.messages).toEqual(actionMessages(observation,row.requests[0].response,fixedPayoff));
      expect(row.ground_truth).toBe(episodes[i].ground_truth);
    }
  }
});
