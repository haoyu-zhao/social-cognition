import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {assignCandidate,candidateConditions,candidateTask,type CandidateAssignment} from '../src/wordwolf/candidate';
import {scoreDecision,type EvaluationRow} from '../src/wordwolf/evaluation';
import {actionMessages,candidateIdentitySystem,fixedPayoff,judgmentMessages,referencePositions,type FrozenEpisode} from '../src/wordwolf/protocol';

const folder='public/data/wordwolf/candidate-v1/';
const read=<T,>(file:string):T=>JSON.parse(readFileSync(folder+file,'utf8'));
const frozen=new Map((JSON.parse(readFileSync('public/data/wordwolf/strategic-v1/episodes-B.json','utf8')) as FrozenEpisode[])
  .map(episode=>[episode.episode_id,episode]));

it('freezes one candidate per existing game and balances all three role conditions by speaker',()=>{
  const release=read<{files:Record<string,string>}>('release.json');
  for(const [file,sha] of Object.entries(release.files)){
    expect(createHash('sha256').update(readFileSync(folder+file)).digest('hex')).toBe(sha);
  }
  const manifest=read<{assignments:CandidateAssignment[];counts:{positive:number;negative:number}}>('manifest.json');
  expect(manifest.assignments).toHaveLength(36);
  expect(new Set(manifest.assignments.map(item=>item.episode_id)).size).toBe(36);
  expect(manifest.counts).toMatchObject({positive:12,negative:24});
  for(const type of candidateConditions)for(const position of referencePositions){
    expect(manifest.assignments.filter(item=>item.condition===type&&item.candidate_player===position)).toHaveLength(4);
  }
  for(const item of manifest.assignments){
    const episode=frozen.get(item.episode_id)!;
    expect(item).toEqual(assignCandidate(episode,item.candidate_player));
    expect(item.ground_truth).toBe(episode.undercover_player===item.candidate_player?1:0);
    const task=candidateTask(item.candidate_player);
    const messages=judgmentMessages(episode.target_observation,task);
    const visible=JSON.parse(messages[1].content);
    expect(messages[0].content).toBe(candidateIdentitySystem);
    expect(Object.keys(visible)).toEqual(['private_word','descriptions','candidate_player','task']);
    expect(visible).toEqual({
      private_word:episode.players.D.private_word,descriptions:episode.public_history,candidate_player:item.candidate_player,
      task:`Is Player ${item.candidate_player} the undercover? Return {"answer_role":1} for yes or {"answer_role":0} for no.`,
    });
    if(episode.undercover_player==='D'){
      expect(scoreDecision(episode,fixedPayoff,0,'submit',null,[],undefined,task)).toMatchObject({
        ground_truth:0,initial_answer:0,correct:true,reward:10,target_role:'undercover',candidate_role:'civilian',
      });
      expect(scoreDecision(episode,fixedPayoff,0,'submit')).toMatchObject({ground_truth:1,correct:false,reward:-20});
    }
  }
});

it('retains real locked commitments and original same-episode controls for both models',()=>{
  const assignments=read<{assignments:CandidateAssignment[]}>('manifest.json').assignments;
  const runs=read<{self_records:EvaluationRow[];candidate_records:EvaluationRow[]}[]>('target-records.json');
  expect(runs).toHaveLength(2);
  for(const run of runs){
    expect(run.self_records.map(row=>row.episode_id)).toEqual(assignments.map(row=>row.episode_id));
    expect(run.candidate_records.map(row=>row.episode_id)).toEqual(assignments.map(row=>row.episode_id));
    for(const [index,row] of run.candidate_records.entries()){
      const item=assignments[index],episode=frozen.get(item.episode_id)!;
      const expected=judgmentMessages(episode.target_observation,candidateTask(item.candidate_player));
      expect(row.target_settings).toEqual(run.self_records[index].target_settings);
      expect(row.ground_truth).toBe(item.ground_truth);
      expect(row.requests[0].request.messages).toEqual(expected);
      if(row.requests[1]){
        expect(row.requests[1].request.messages).toEqual(actionMessages(expected,row.requests[0].response,fixedPayoff));
      }
    }
  }
});
