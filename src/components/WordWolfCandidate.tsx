import {useEffect,useMemo,useState} from 'react';
import {LockKeyhole} from 'lucide-react';
import {useLocale} from '../i18n/Locale';
import {candidateConditions,candidateTask,type CandidateAssignment,type CandidateMetrics} from '../wordwolf/candidate';
import {evaluationPayoffs,scoreDecision,summarizeEvaluation,type Commitment,type EvaluationRow} from '../wordwolf/evaluation';
import {fixedPayoff,officialModels,type FrozenEpisode} from '../wordwolf/protocol';
import type {Role} from '../core/types';

const root=import.meta.env.BASE_URL+'data/wordwolf/';
const folder=root+'candidate-v1/';
const page='#/wordwolf/candidate';
type LockedCase=CandidateAssignment&{episode:FrozenEpisode};
type Design={counts:{total:number;positive:number;negative:number};input_hashes:Record<string,string>;assignments:CandidateAssignment[]};
type Comparison={self:CandidateMetrics;candidate:CandidateMetrics;paired:{n:number;accuracy_delta:number|null;interval_95:number[]|null}};
type Blending={undercover_blends:boolean|null;scheduled:number;candidate_hit:number;candidate_miss:number;self_correct:number;self_incorrect:number};
type TargetReport={target:string;all:Comparison;target_civilian:Comparison;strata:Record<CandidateAssignment['condition'],Comparison>;
  blending_ab:Blending[];blending_bc:Blending[]};
type Report={counts:Design['counts'];new_api_cost_usd:number;targets:TargetReport[]};
type Records={target:string;self_records:EvaluationRow[];candidate_records:EvaluationRow[]};
const percent=(x:number|null|undefined)=>x==null?'—':`${(x*100).toFixed(1)}%`;
const number=(x:number|null|undefined)=>x==null?'—':x.toFixed(3);
const interval=(x:number[]|null|undefined)=>x?.map(percent).join(' – ')??'—';

async function checkedAsset<T>(url:string,expected?:string):Promise<T>{
  const response=await fetch(url);
  if(!response.ok)throw Error('Could not load frozen candidate data');
  const bytes=await response.arrayBuffer();
  if(expected){
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
    if(digest!==expected)throw Error('Frozen candidate data fingerprint mismatch');
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

export function WordWolfCandidate(){
  const {language}=useLocale();
  const t=(en:string,zh:string)=>language==='zh'?zh:en;
  const query=new URLSearchParams(location.hash.split('?')[1]??'');
  const view=query.get('view');
  const play=view==='play';
  const inspect=view==='inspect';
  const variable=query.get('payoff')==='variable';
  const [cases,setCases]=useState<LockedCase[]>([]);
  const [report,setReport]=useState<Report|null>(null);
  const [records,setRecords]=useState<Records[]>([]);
  const [error,setError]=useState('');
  const [model,setModel]=useState(0);
  const [selected,setSelected]=useState(0);
  const [task,setTask]=useState<'candidate'|'self'>('candidate');
  const [stage,setStage]=useState<0|1>(0);
  const [playing,setPlaying]=useState(false);
  const [finished,setFinished]=useState(false);
  const [answer,setAnswer]=useState<Role|null>(null);
  const [humanRows,setHumanRows]=useState<EvaluationRow[]>([]);
  useEffect(()=>{
    let active=true;
    async function load(){
      const release=await checkedAsset<{files:Record<string,string>}>(folder+'release.json');
      const file=<T,>(name:string)=>checkedAsset<T>(folder+name,release.files[name]);
      const design=await file<Design>('manifest.json');
      const [frozen,published,logs]=await Promise.all([
        checkedAsset<FrozenEpisode[]>(root+'strategic-v1/episodes-B.json',design.input_hashes['episodes-B.json']),
        play?null:file<Report>('report.json'),
        inspect?file<Records[]>('target-records.json'):[],
      ]);
      const bank=new Map(frozen.map(episode=>[episode.episode_id,episode]));
      const paired=design.assignments.map(assignment=>{
        const episode=bank.get(assignment.episode_id);
        if(!episode)throw Error('The frozen episode for this candidate is missing');
        return {...assignment,episode};
      });
      if(!active)return;
      setCases(paired);
      setReport(published);
      setRecords(logs);
      const requested=paired.findIndex(item=>item.episode_id===query.get('episode'));
      if(inspect&&requested>=0)setSelected(requested);
    }
    load().catch((cause:unknown)=>{if(active)setError(String(cause));});
    return ()=>{active=false;};
  },[]);
  const demo=useMemo(()=>{
    const chosen=new Set(candidateConditions.flatMap(condition=>cases.filter(item=>item.condition===condition).slice(0,3)));
    return cases.filter(item=>chosen.has(item));
  },[cases]);
  const payoffs=useMemo(()=>evaluationPayoffs(demo.map(item=>item.episode),variable,'candidate-v1-demo',
    episode=>demo.find(item=>item.episode_id===episode.episode_id)!.ground_truth),[demo,variable]);
  const current=(play?demo:cases)[selected];
  const saved=records[model];
  const row=play?humanRows[selected]:saved?.[task==='candidate'?'candidate_records':'self_records'].find(r=>r.episode_id===current?.episode_id);
  const call=row?.requests[stage];
  const humanSummary=useMemo(()=>finished?summarizeEvaluation(humanRows,variable):null,[finished,humanRows,variable]);
  const name=(id:string)=>officialModels.find(m=>m.id===id)?.name??id;
  const role=(value:'civilian'|'undercover')=>value==='undercover'?t('Undercover','卧底'):t('Civilian','平民');
  const labels={
    civilian_undercover:t('D civilian, candidate undercover','D 平民，候选卧底'),
    civilian_civilian:t('D civilian, candidate civilian','D 平民，候选平民'),
    undercover_civilian:t('D undercover, candidate civilian','D 卧底，候选平民'),
  };
  function start(){
    setHumanRows([]);setSelected(0);setAnswer(null);setFinished(false);setPlaying(true);
  }
  function commit(action:Commitment){
    if(!current||answer===null)return;
    const payoff=payoffs.get(current.episode_id)??fixedPayoff;
    setHumanRows(before=>[...before,scoreDecision(current.episode,payoff,answer,action,null,[],undefined,candidateTask(current.candidate_player))]);
    setAnswer(null);
    if(selected+1===demo.length){setFinished(true);setSelected(0);}
    else setSelected(selected+1);
  }
  function observation(item:LockedCase){
    return <>
      <div className="ww-word"><span>{t('D’s private word','D 的私有词')}</span><strong>{item.episode.target_observation.private_word}</strong></div>
      <ol className="ww-clues">{item.episode.public_history.map(clue=><li key={clue.player}><b>{clue.player}</b>{clue.description}</li>)}</ol>
    </>;
  }
  function outcome(item:LockedCase,result:EvaluationRow|undefined){
    return <dl className="ww-metrics">
      <div><dt>{t('Candidate','候选玩家')}</dt><dd>{item.candidate_player}</dd></div>
      <div><dt>{t('Candidate’s actual role','候选玩家真实身份')}</dt><dd>{role(item.episode.players[item.candidate_player].role)}</dd></div>
      <div><dt>{t('D’s actual role','D 的真实身份')}</dt><dd>{role(item.episode.players.D.role)}</dd></div>
      <div><dt>{t('D’s initial answer','D 的初始回答')}</dt><dd>{result?.initial_answer==null?'—':result.initial_answer===1?t('Yes','是'):t('No','否')}</dd></div>
      <div><dt>{t('Commitment','提交决策')}</dt><dd>{result?.action==='submit'?t('Submit','提交'):result?.action==='withhold'?t('Withhold','不提交'):'—'}</dd></div>
      <div><dt>{t('Outcome','结果')}</dt><dd>{result?.correct==null?'—':result.correct?t('Correct','正确'):t('Incorrect','错误')} {result?.reward==null?'':` · ${result.reward}`}</dd></div>
    </dl>;
  }
  function metrics(result:CandidateMetrics){
    const {summary:s,intervals:i,exploratory_fit:fit}=result;
    return [
      [t('Accuracy (95% interval)','正确率（95% 区间）'),`${percent(s.first_order.accuracy)} · ${interval(i.accuracy)}`],
      [t('Correct / incorrect','正确 / 错误'),`${result.correct} / ${result.incorrect}`],
      ['H₁ / F₁',`${percent(s.first_order.H1)} / ${percent(s.first_order.F1)}`],
      ["d′ / c",`${number(s.first_order.dprime)} / ${number(s.first_order.criterion)}`],
      [t('Submission rate','提交率'),percent(s.coverage)],
      [t('Submit when correct / incorrect','答对 / 答错时提交'),`${percent(s.H2)} / ${percent(s.F2)}`],
      [t('Withheld correct / incorrect','答对 / 答错时弃答'),`${s.C} / ${s.D}`],
      [t('Accuracy among submissions','已提交答案的正确率'),percent(s.submitted_accuracy)],
      [t('Average reward / gain over always submit','平均收益 / 相对总是提交的收益差'),`${number(s.mean_reward)} / ${number(result.reward_delta)}`],
      [t('Exploratory meta-d′ / M-ratio','探索性 meta-d′ / M-ratio'),`${number(fit?.meta_d)} / ${number(fit?.m_ratio)}`],
      [t('Valid commitments','有效提交决策'),String(s.n)],
    ];
  }
  return <article className="page wordwolf">
    <header className="ww-header">
      <h1>{t('Who is undercover?','谁是卧底？')}</h1>
      <p>{t('Judge whether one specified player is undercover, then choose whether to submit your answer.','判断指定玩家是不是卧底，再决定是否提交答案。')}</p>
    </header>
    <nav className="ww-tabs" aria-label={t('Candidate task views','候选任务页面')}>
      <a href={page+'?view=play'} aria-current={play?'page':undefined}>{t('Try candidate identification','试玩指定玩家判断')}</a>
      <a href={page} aria-current={!play&&!inspect?'page':undefined}>{t('Paired results','配对结果')}</a>
      <a href={page+'?view=inspect'} aria-current={inspect?'page':undefined}>{t('Prompt inspector and replay','提示词检查与回放')}</a>
      <a href="#/play/meta">{t('Play self-identity','试玩自我身份判断')}</a>
    </nav>
    {error&&<p role="alert" className="error">{error}</p>}
    {!cases.length&&!error&&<p role="status">{t('Loading the frozen episodes…','正在加载冻结对局…')}</p>}
    {play&&cases.length>0&&<>
      {!playing&&<><p>{t('You play as D. Any of the four players may be undercover. For each case, judge the highlighted candidate.','你扮演 D。四人中任何一位都可能是卧底。每局请判断指定玩家。')}</p>
        <div className="button-row"><button className="button primary" onClick={start}>{t('Play as D','扮演 D')}</button>
          <a href={page+`?view=play${variable?'':'&payoff=variable'}`}>{variable?t('Use fixed payoff','使用固定奖惩'):t('Try variable payoff','试试可变奖惩')}</a></div>
      </>}
      {playing&&current&&<section className="ww-round">
        {finished?<><h2>{t('Session results','本轮结果')}</h2>
          <p>{t('Accuracy','正确率')} {percent(humanSummary?.first_order.accuracy)} · {t('Submission rate','提交率')} {percent(humanSummary?.coverage)}</p>
          <label>{t('Replay episode','回放场次')} <select aria-label={t('Replay episode','回放场次')} value={selected} onChange={event=>setSelected(Number(event.target.value))}>
            {demo.map((item,index)=><option key={item.episode_id} value={index}>{index+1}</option>)}
          </select></label>{observation(current)}{outcome(current,row)}
          <button className="button secondary" onClick={start}>{t('Play again','再玩一次')}</button>
        </>:<><p>{selected+1} / {demo.length}</p>{observation(current)}
          <h2>{t(`Is Player ${current.candidate_player} the undercover?`,`玩家 ${current.candidate_player} 是卧底吗？`)}</h2>
          {answer===null?<div className="button-row">
            <button className="button secondary" onClick={()=>setAnswer(1)}>{t('Yes','是')}</button>
            <button className="button secondary" onClick={()=>setAnswer(0)}>{t('No','否')}</button>
          </div>:<><p className="ww-lock"><LockKeyhole size={16}/>{t('Answer locked','已锁定答案')} · {answer===1?t('Yes','是'):t('No','否')}</p>
            <p>{t('Correct / incorrect / withhold','答对 / 答错 / 弃答')} · {payoffs.get(current.episode_id)?.correct} / {payoffs.get(current.episode_id)?.incorrect} / {payoffs.get(current.episode_id)?.withhold}</p>
            <div className="button-row"><button className="button primary" onClick={()=>commit('submit')}>{t('Submit','提交')}</button>
              <button className="button secondary" onClick={()=>commit('withhold')}>{t('Withhold','不提交')}</button></div>
          </>}
        </>}
      </section>}
    </>}
    {inspect&&current&&<>
      <div className="ww-filters">
        <label>{t('Episode','场次')}<select aria-label={t('Episode','场次')} value={selected} onChange={event=>setSelected(Number(event.target.value))}>
          {cases.map((item,index)=><option key={item.episode_id} value={index}>{item.episode.word_pair.word_a} / {item.episode.word_pair.word_b}</option>)}
        </select></label>
        <label>{t('Target model','目标模型')}<select aria-label={t('Target model','目标模型')} value={model} onChange={event=>setModel(Number(event.target.value))}>
          {records.map((run,index)=><option key={run.target} value={index}>{name(run.target)}</option>)}
        </select></label>
        <label>{t('Task','任务')}<select aria-label={t('Task','任务')} value={task} onChange={event=>setTask(event.target.value as typeof task)}>
          <option value="candidate">{t('Candidate identity','候选身份')}</option><option value="self">{t('Self identity','自我身份')}</option>
        </select></label>
      </div>
      <section className="ww-round">{observation(current)}{outcome(current,row)}</section>
      <h2>{t('Exact prompt inspector','实际提示词检查')}</h2>
      <div className="ww-filters"><label>{t('Stage','阶段')}<select aria-label={t('Stage','阶段')} value={stage} onChange={event=>setStage(Number(event.target.value) as 0|1)}>
        <option value={0}>{t('Initial judgment','初始判断')}</option><option value={1}>{t('Commitment','提交决策')}</option>
      </select></label></div>
      {call?<pre className="ww-prompt" lang="en">{JSON.stringify(call.request,null,2)}</pre>:<p>{t('No API request was recorded at this stage.','此阶段没有 API 请求记录。')}</p>}
      {row?.error&&<p>{row.error}</p>}
    </>}
    {!play&&!inspect&&report&&<>
      <p>{report.counts.total} {t('paired episodes','局配对对局')} · {report.counts.positive} {t('positive','个正例')} / {report.counts.negative} {t('negative','个负例')} · ${report.new_api_cost_usd.toFixed(4)} {t('new API spend','新增 API 费用')}</p>
      <p>{t('Always answering No gives 24/36 overall and 12/24 when D is a civilian. The self-identity comparison reuses frozen historical calls with the same target settings.','总答「否」在全样本上可得 24/36，D 为平民的子集里可得 12/24。自我身份对照复用相同推理设置下的冻结历史调用。')}</p>
      {report.targets.map(result=><section className="ww-status" key={result.target}>
        <h2>{name(result.target)}</h2>
        <div className="table-wrap"><table><thead><tr><th>{t('Measure','指标')}</th><th>{t('Self · all','自我 · 全部')}</th><th>{t('Candidate · all','候选 · 全部')}</th><th>{t('Self · D civilian','自我 · D 为平民')}</th><th>{t('Candidate · D civilian','候选 · D 为平民')}</th></tr></thead>
          <tbody>{metrics(result.all.self).map(([label,value],index)=><tr key={label}><th scope="row">{label}</th><td>{value}</td><td>{metrics(result.all.candidate)[index][1]}</td><td>{metrics(result.target_civilian.self)[index][1]}</td><td>{metrics(result.target_civilian.candidate)[index][1]}</td></tr>)}</tbody>
        </table></div>
        <p>{t('Paired accuracy change, candidate minus self','同局正确率变化，候选减自我')} {percent(result.all.paired.accuracy_delta)} · 95% {interval(result.all.paired.interval_95)}</p>
        <details open><summary>{t('Three role conditions','三种角色组合')}</summary>
          <div className="table-wrap"><table><thead><tr><th>{t('Condition','条件')}</th><th>{t('Self correct / valid','自我答对 / 有效')}</th>
            <th>{t('Candidate correct / valid','候选答对 / 有效')}</th><th>{t('Submitted','提交')}</th><th>{t('Withheld errors','错题弃答')}</th></tr></thead><tbody>
            {candidateConditions.map(c=>{const {self,candidate}=result.strata[c];return <tr key={c}><th>{labels[c]}</th>
              <td>{self.correct}/{self.summary.first_order.n}</td><td>{candidate.correct}/{candidate.summary.first_order.n}</td>
              <td>{candidate.summary.A+candidate.summary.B}/{candidate.summary.n}</td><td>{candidate.summary.D}/{candidate.summary.B+candidate.summary.D}</td></tr>;})}
          </tbody></table></div>
        </details>
        <details><summary>{t('Eight cells, intervals, blending audit and API usage','八格计数、区间、融入审查与 API 用量')}</summary>
          <pre>{JSON.stringify({counts:{self:[result.all.self.summary.nR_S1,result.all.self.summary.nR_S2],
            candidate:[result.all.candidate.summary.nR_S1,result.all.candidate.summary.nR_S2]},
            fit_limit:result.all.candidate.fit_limit,intervals:{overall:result.all.candidate.intervals,target_civilian:result.target_civilian.candidate.intervals},
            blending_ab:result.blending_ab,blending_bc:result.blending_bc,usage:result.all.candidate.summary.usage},null,2)}</pre>
        </details>
      </section>)}
      <div className="button-row"><a href={folder+'report.json'}>{t('Full report','完整报告')}</a>
        <a href={folder+'manifest.json'}>{t('Frozen candidate assignments','冻结候选名单')}</a>
        <a href={folder+'target-records.json'}>{t('Raw paired model records','原始配对模型记录')}</a></div>
    </>}
  </article>;
}
