import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,BookOpen,Database,FlaskConical,LockKeyhole} from 'lucide-react';
import {useLocale} from '../i18n/Locale';
import {download} from '../core/storage';
import type {Role} from '../core/types';
import {callRouter,fetchRoster} from '../wordwolf/openrouter';
import {
  actionMessages,fixedPayoff,judgmentMessages,officialModels,referenceMessages,referencePositions,wordWolfConfig,
  type FrozenEpisode,type ModelSettings,type WordPair,
} from '../wordwolf/protocol';
import {evaluateEpisode,evaluationPayoffs,scoreDecision,summarizeEvaluation,type Commitment,type EvaluationRow} from '../wordwolf/evaluation';

const folder=import.meta.env.BASE_URL+'data/wordwolf/v1/';
const pct=(value:number|null|undefined)=>value===null||value===undefined?'—':`${(value*100).toFixed(1)}%`;
const metric=(value:number|null|undefined)=>value===null||value===undefined?'—':value.toFixed(3);
const get=async <T,>(filename:string):Promise<T|null>=>{
  const response=await fetch(folder+filename);
  if (response.status===404) return null;
  if (!response.ok) throw Error(`HTTP ${response.status} loading ${filename}`);
  // Some static preview servers return their app shell for an unavailable asset.
  if (!response.headers.get('content-type')?.includes('json')) return null;
  return response.json();
};
type Summary=ReturnType<typeof summarizeEvaluation>;
type PublishedTarget={target:string;result_file:string;statistical_pass:boolean;reported_m_ratio:number|null;summary:Summary;accuracy_wilson_95:number[]|null};
type PilotReport={
  passed:boolean;diagnostic:boolean;episode_count:number;reasons:string[];target_results:PublishedTarget[];
  skipped_targets:{id:string;reason:string}[];cost_usd:number;review:{completed:number;flags:unknown[]};
  budget_projection_usd:number;
};
type BankManifest={primary:number;supplement:number;size:number;counts:Record<string,Record<string,number>>};
type Coverage={checks:{id:string;status:string}[]};
type Release={episodes_sha256:string;completed:number;expected:number};
type Archive={rows:EvaluationRow[];summary:Summary;episodes_sha256:string;reported_m_ratio:number|null};

const historicalRun = 'pilot-access-diagnostic';

function getMessage(error:unknown){return error instanceof Error?error.message:String(error);}

export function WordWolf({section,defaultModel,keyFromSettings}:{
  section:string; defaultModel:string; keyFromSettings:string;
}){
  const {language}=useLocale();
  const t=(en:string,zh:string)=>language==='zh'?zh:en;
  const [episodes,setEpisodes]=useState<FrozenEpisode[]>([]),[release,setRelease]=useState<Release|null>(null);
  const [pilot,setPilot]=useState<PilotReport|null>(null),[bank,setBank]=useState<BankManifest|null>(null);
  const [coverage,setCoverage]=useState<Coverage|null>(null),[pairs,setPairs]=useState<WordPair[]>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState('');
  const [query,setQuery]=useState(''),[category,setCategory]=useState('');
  const [selected,setSelected]=useState(0),[position,setPosition]=useState<'A'|'B'|'C'|'D'|'D2'>('D');
  const [target,setTarget]=useState(officialModels.some(m=>m.id===defaultModel)?defaultModel:wordWolfConfig.pilot_targets[0].id);
  const [key,setKey]=useState(keyFromSettings),[variable,setVariable]=useState(false),[human,setHuman]=useState(true);
  const [started,setStarted]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
  const [answer,setAnswer]=useState<Role|null>(null),[rows,setRows]=useState<EvaluationRow[]>([]);
  const [archive,setArchive]=useState<Archive|null>(null);
  const [inspectorRun,setInspectorRun]=useState<Archive|null>(null);
  const [controller,setController]=useState<AbortController|null>(null);
  const load=async()=>{
    try {
      const [manifest,report,smoke,allPairs]=await Promise.all([
        get<BankManifest>('bank-manifest.json'),get<PilotReport>('pilot-report.json'),
        get<Coverage>('smoke-coverage.json'),get<WordPair[]>('word-pairs.json'),
      ]);
      setBank(manifest);setPilot(report);setCoverage(smoke);setPairs(allPairs??[]);
      const finalRelease=report?.passed?await get<Release>('test-release.json'):null;
      const pick=finalRelease?'test':report?.diagnostic?historicalRun:'pilot';
      const metadata=finalRelease??await get<Release>(pick+'-release.json');
      if (metadata) {
        const response=await fetch(folder+pick+'-episodes.json');
        if (!response.ok)throw Error('Frozen episode file unavailable');
        const bytes=await response.arrayBuffer();
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');
        if (digest!==metadata.episodes_sha256)throw Error('Frozen episode file hash mismatch');
        const data=JSON.parse(new TextDecoder().decode(bytes)) as FrozenEpisode[];
        if (data.length!==metadata.completed)throw Error('Frozen episode count does not match its release');
        setEpisodes(data);setRelease(metadata);
      }
    } catch (err) {setError(getMessage(err));}
    finally {setLoading(false);}
  };
  useEffect(()=>{void load();},[]);
  useEffect(()=>{
    if (!release || !pilot) return;
    const requested=new URLSearchParams(location.hash.split('?')[1]??'').get('run');
    if (section==='results' && requested && pilot.target_results.some(result=>result.result_file===requested)) void openRun(requested);
    if (section==='method' && pilot.target_results[0]) void get<Archive>(pilot.target_results[0].result_file).then(setInspectorRun).catch(()=>{});
  },[release,pilot,section]);
  useEffect(()=>()=>controller?.abort(),[controller]);
  const payoffs=useMemo(()=>evaluationPayoffs(episodes,variable,'wordwolf-v1-payoff'),[episodes,variable]);
  const current=episodes[selected];
  const currentRow=(archive?.rows??rows).find(row=>row.episode_id===current?.episode_id);
  const startHuman=()=>{setHuman(true);setRows([]);setArchive(null);setSelected(0);setAnswer(null);setDone(false);setStarted(true);};
  const choose=(action:Commitment)=>{
    if(answer===null || !current || busy || done)return;
    const payoff=payoffs.get(current.episode_id)??fixedPayoff;
    setRows(before=>[...before,scoreDecision(current,payoff,answer,action)]);
    if(selected+1===episodes.length){setDone(true);setSelected(0);}
    else setSelected(selected+1);
    setAnswer(null);
  };
  async function runTarget(){
    if(busy||!key.trim()||!episodes.length)return;
    const aborter=new AbortController();
    setController(aborter);setBusy(true);setError('');setHuman(false);setDone(false);setStarted(true);setArchive(null);setRows([]);
    try {
      const catalog=await fetchRoster(aborter.signal);
      const configuration=catalog.available.find(model=>model.id===target);
      if(!configuration)throw Error(t('The exact target model is unavailable in the current catalog.','当前目录找不到这个确切的模型 ID。'));
      const pilotConfiguration=wordWolfConfig.pilot_targets.find(model=>model.id===target);
      const settings:ModelSettings=pilotConfiguration?{...configuration,reasoning:pilotConfiguration.reasoning as ModelSettings['reasoning']}:configuration;
      for (let index=0;index<episodes.length&&!aborter.signal.aborted;index++){
        const episode=episodes[index];setSelected(index);
        const record=await evaluateEpisode(episode,payoffs.get(episode.episode_id)??fixedPayoff,settings,
          messages=>callRouter(settings,messages,key,aborter.signal));
        setRows(before=>[...before,record]);
        if(record.error?.match(/HTTP (400|401|402|403|404|422)\b/)){setError(record.error);break;}
      }
    } catch (err){setError(getMessage(err));}
    finally {setDone(true);setBusy(false);setSelected(0);}
  }
  async function openRun(file:string){
    try {
      const run=await get<Archive>(file);
      if (!run || run.episodes_sha256!==release?.episodes_sha256)throw Error('Replay does not match the frozen episode file');
      setArchive(run);setStarted(true);setHuman(false);setDone(true);setSelected(0);
    } catch (err){setError(getMessage(err));}
  }
  const results=archive?.rows??rows;
  const summary=useMemo(()=>done&&results.length?(archive?.summary??summarizeEvaluation(results,variable)):null,[archive,done,results,variable]);
  function exportCsv(){
    const keys = ['episode_id','pair_id','dataset_version','protocol_version','category','ground_truth','initial_answer','correct','action','payoff','reward','status','target_model','target_settings','reference_models','overlap','requests'] as const;
    const field=(value:unknown)=>'"'+(value==null?'':typeof value==='object'?JSON.stringify(value):String(value)).replaceAll('"','""')+'"';
    const csv=[keys.join(','), ...results.map(row=>keys.map(key=>field(row[key])).join(','))].join('\r\n');
    download('word-wolf-run.csv', csv, 'text/csv');
  }
  function exportRun(){
    download('word-wolf-run.json',JSON.stringify({version:wordWolfConfig.version, protocol:wordWolfConfig.protocol,
      episodes_sha256:release?.episodes_sha256, reward_protocol:variable?'variable':'fixed',rows:results,summary},null,2));
  }
  function showStats(s:Summary){
    const items=[
      [t('Identity accuracy','身份正确率'),pct(s.first_order.accuracy)],
      ['H₁ / F₁',`${pct(s.first_order.H1)} / ${pct(s.first_order.F1)}`],
      ['d′',metric(s.first_order.dprime)],
      [t('Criterion c','判断标准 c'),metric(s.first_order.criterion)],
      [t('Submission rate','提交率'),pct(s.coverage)],
      [t('Submitted accuracy','提交后正确率'),pct(s.submitted_accuracy)],
      ['H₂ / F₂',`${pct(s.H2)} / ${pct(s.F2)}`],
      ['AUROC₂',metric(s.auroc2??s.reward_roc?.area)],
      ['meta-d′',metric(s.fit.meta_d)],
      ['M-ratio',metric(archive?archive.reported_m_ratio:s.uncertainty.m_ratio?s.fit.m_ratio:null)],
      [t('Mean reward','平均收益'),metric(s.mean_reward)],
      [t('Valid commitments','有效提交决策'),String(s.n)],
    ];
    return <><dl className="ww-metrics">{items.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <p className="small muted">{t('Fit status','拟合状态')}: {s.fit.fit_status} · {t('95% word-pair bootstrap interval for M','M 的词对级 95% bootstrap 区间')}: {s.uncertainty.m_ratio?.map(metric).join(' – ')??'—'}</p>
      {s.fit.m_ratio!==null&&!s.uncertainty.m_ratio&&<p>{t('Numerical fit for this small sample','此小样本的数值拟合')} M = {metric(s.fit.m_ratio)} · {t('precision not established','精度尚未确立')}</p>}
      <details><summary>{t('Response-specific eight-cell counts','按初始回答分组的八格计数')}</summary><pre>{JSON.stringify({nR_S1:s.nR_S1,nR_S2:s.nR_S2,fit:s.fit,api:s.usage},null,2)}</pre></details></>;
  }
  const cats=[...new Set(pairs.map(pair=>pair.category))].sort();
  const matching=pairs.filter(pair=>(!category||pair.category===category)&&
    `${pair.word_a} ${pair.word_b} ${pair.source_id}`.toLowerCase().includes(query.toLowerCase()));
  return <article className="page wordwolf">
    <header className="ww-header">
      <h1>Thinking about Thinking</h1>
      <p className="ww-research-title">Benchmarking Metacognition and Theory of Mind in Large Language Models</p>
    </header>
    <nav className="ww-tabs" aria-label={t('Word Wolf pages','Word Wolf 页面')}>
      <a aria-current={!section||section==='play'?'page':undefined} href="#/play/meta"><FlaskConical size={16}/>{t('Play & evaluate','试玩与评测')}</a>
      <a aria-current={section==='dataset'?'page':undefined} href="#/wordwolf/dataset"><Database size={16}/>{t('Dataset & models','题库与模型')}</a>
      <a aria-current={section==='method'?'page':undefined} href="#/wordwolf/method"><BookOpen size={16}/>{t('Method & prompts','方法与提示词')}</a>
      <a aria-current={section==='results'?'page':undefined} href="#/wordwolf/results">{t('Pilot results','预实验结果')}</a>
      <a href="#/archive">{t('Historical MINDFOLD','历史 MINDFOLD')} <ArrowRight size={14}/></a>
    </nav>
    {error&&<p role="alert" className="error">{error}</p>}
    {loading&&<p role="status">{t('Loading the frozen records…','正在加载冻结记录…')}</p>}
    {section==='dataset'?<>
      <h2>{t('Word pairs and planned splits','词对与计划分组')}</h2>
      {bank&&<p>{bank.size} {t('unique pairs','个唯一词对')} · CK-Arena {bank.primary} · MASJV {bank.supplement}. {t('6 smoke, 100 pilot, and 600 test assignments.','6 道连通性测试、100 道预实验和 600 道正式评测的题目分配。')}</p>}
      <p>{t('The import preserves original words, categories and source row locations. The test file is a schedule. Generated episodes have a separate release and checksum.','保留原始词语、类别和源文件行号。正式测试分配表与生成后的游戏记录各自保存，可验证哈希。')}</p>
      <div className="button-row">{['word-pairs','bank-manifest','pilot-schedule','test-schedule'].map(file=>
        <a className="button secondary" href={folder+file+'.json'} key={file} download>{file}.json</a>)}</div>
      <div className="ww-filters"><label>{t('Find a pair','搜索词对')}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label>{t('Category','类别')}<select aria-label={t('Category','类别')} value={category} onChange={e=>setCategory(e.target.value)}><option value="">{t('All','全部')}</option>{cats.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <div className="table-wrap"><table><thead><tr><th>{t('Words','词对')}</th><th>{t('Category','类别')}</th><th>{t('Source row','来源行')}</th></tr></thead><tbody>
        {matching.slice(0,60).map(p=><tr key={p.pair_id}><td>{p.word_a} / {p.word_b}</td><td>{p.category}</td><td><small>{p.source} · {p.source_id}</small></td></tr>)}</tbody></table></div>
      <p className="small muted">{Math.min(60,matching.length)} / {matching.length} {t('matching pairs displayed','对符合筛选的词已显示')}</p>
      <h2>{t('Official model roster','官方模型名单')}</h2>
      <div className="table-wrap"><table><thead><tr><th>{t('Family','家族')}</th><th>{t('Model','模型')}</th><th>OpenRouter ID</th><th>{t('Observed access','实际连通状态')}</th></tr></thead><tbody>
        {officialModels.map(m=><tr key={m.id}><td>{m.family}</td><td>{m.name}</td><td><code>{m.id}</code></td>
          <td>{coverage?.checks.find(c=>c.id===m.id)?.status==='provider_denied'?'HTTP 403':coverage?.checks.find(c=>c.id===m.id)?.status??'—'}</td></tr>)}</tbody></table></div>
    </>:section==='method'?<>
      <h2>{t('How the observations are made','实验观察如何形成')}</h2>
      <ol className="ww-method"><li>{t('Assign one undercover and three civilians. Each player receives only their own word.','分配一名卧底、三名平民。每位玩家只收到自己的私有词。')}</li>
        <li>{t('A writes a clue. B reads A’s actual clue before writing. C reads both actual clues before writing. These requests use separate agent contexts.','A 先写描述，B 读到 A 的真实描述后再写，C 读完两条后再写。每个智能体使用独立上下文。')}</li>
        <li>{t('Freeze the transcript. Later, D receives its own word and the same three clues as every other evaluated target.','冻结发言记录。评测时，D 收到自己的词和三个已冻结的描述。所有被评模型观察同一组游戏。')}</li>
        <li>{t('Lock D’s judgment and append the payoff. Submit and Withhold are observable binary decisions.','锁定 D 的判断，再显示分值。提交与不提交都是可观察的二元决策。')}</li></ol>
      <h2>{t('Exact prompt inspector','实际提示词检查')}</h2>
      {current&&<><div className="ww-filters"><label>{t('Episode','场次')}<select aria-label={t('Episode','场次')} value={selected} onChange={e=>setSelected(Number(e.target.value))}>{episodes.map((e,i)=><option value={i} key={e.episode_id}>{e.episode_id}</option>)}</select></label>
        <label>{t('Request','请求')}<select aria-label={t('Request','请求')} value={position} onChange={e=>setPosition(e.target.value as typeof position)}>{['A','B','C','D','D2'].map(p=><option key={p} value={p}>{p==='D2'?t('D · commitment','D · 提交阶段'):p}</option>)}</select></label></div>
        <pre className="ww-prompt" lang="en">{JSON.stringify(position==='D'?judgmentMessages(current.target_observation):
          position==='D2'?(inspectorRun?.rows.find(row=>row.episode_id===current.episode_id)?.requests[1]?.request.messages??
            actionMessages(judgmentMessages(current.target_observation),'{"answer_role":0}',fixedPayoff)):
          current.reference_turns.find(turn=>turn.player===position)?.attempts.find(call=>!call.error)?.request.messages??
            referenceMessages(current.reference_turns.find(turn=>turn.player===position)!.observation),null,2)}</pre></>}
      <p>{t('Individual estimates use the eight response-specific cells. Variable payoff uses the joint likelihood, with a separate criterion per payoff. The Bayesian workflow supports a relative Type-1 bias constraint and reports posterior intervals only when the data and diagnostics support them.','个体拟合使用八格计数。可变奖惩用联合似然，各奖惩条件有独立阈值。贝叶斯流程支持相对一型偏差约束，只在数据及诊断支持时报告后验区间。')}</p>
      <p><a href="https://github.com/haoyu-zhao/social-cognition/blob/main/docs/WORD_WOLF.md">{t('Source, sampling and estimation documentation','来源、抽样与拟合文档')}</a></p>
    </>:<>
      <header className="ww-game-header">
        <h2 translate="no">wordwolf</h2>
        <p>{t('Three agents speak in turn. A fourth judges their own identity and decides whether to submit.','三个参考智能体依次发言。第四位参与者判断自己的身份，再决定是否提交。')}</p>
      </header>
      {pilot&&<section className="ww-status"><h2>{pilot.passed?t('Pilot checks passed','预实验通过'):t('Pilot status','预实验状态')}</h2>
        <p>{pilot.episode_count} {pilot.diagnostic?t('of 100 planned pilot episodes completed under the current access restrictions','／100 局预实验在当前访问限制下完成'):t('independent pilot episodes generated','个独立预实验场次已生成')}. {pilot.passed?t('The 600-episode test uses a separate release.','600 局测试使用单独版本。'):t('Formal 600-episode generation is pending the official-roster and pilot checks.','正式 600 局须等待官方模型连通和预实验检查。')}</p>
        {!pilot.passed&&<p>{coverage?.checks.filter(c=>c.status==='provider_denied').length??0} {t('official models returned HTTP 403. This partial sample provides two observed action counts, with no supported precision estimate for M.','个官方模型返回 HTTP 403。这组部分样本可查看实际动作计数，M 的估计精度尚未确立。')}</p>}
        <a href={folder+'pilot-report.json'}>{t('Pilot report and costs','预实验报告与费用')}</a></section>}
      {!started&&!loading&&<><div className="ww-setup">
        <label>{t('Payoff','奖惩')}<select aria-label={t('Payoff','奖惩')} value={variable?'variable':'fixed'} onChange={e=>setVariable(e.target.value==='variable')}><option value="fixed">{t('Fixed · +10 / −20 / 0','固定 · +10 / −20 / 0')}</option><option value="variable">{t('Variable','可变')}</option></select></label>
        <label>{t('Target model D','目标模型 D')}<select aria-label={t('Target model D','目标模型 D')} value={target} onChange={e=>setTarget(e.target.value)}>{officialModels.map(model=><option key={model.id} value={model.id}>{model.name}</option>)}</select></label>
        <label>{t('OpenRouter key · held in memory','OpenRouter 密钥 · 仅在内存中')}<input autoComplete="off" type="password" value={key} onChange={e=>setKey(e.target.value)}/></label>
        <p>{episodes.length} {t('frozen episodes in this session','局冻结游戏')}</p>
        <div className="button-row"><button className="button primary" disabled={!episodes.length} onClick={startHuman}>{t('Play as D','扮演 D')}</button>
          <button className="button secondary" disabled={!episodes.length||!key.trim()} onClick={()=>void runTarget()}>{t('Run one target model','运行一个目标模型')}</button></div>
      </div>{pilot?.target_results.map(result=><section key={result.target} className="ww-status"><h3>{result.target}</h3>
        <p>{t('Identity accuracy','身份正确率')} {pct(result.summary.first_order.accuracy)} · {t('submission','提交率')} {pct(result.summary.coverage)} · {t('valid trials','有效题数')} {result.summary.n}</p>
        <a className="button secondary" href={`#/wordwolf/results?run=${encodeURIComponent(result.result_file)}`}>{t('Replay this result','查看这次回放')}</a></section>)}</>}
      {started&&current&&<section className="ww-round">
        <div className="ww-round-header"><h2>{done?t('Experiment replay','实验回放'):t('Your observation as D','D 的观察')}</h2>
          {done?<select aria-label={t('Replay episode','回放场次')} value={selected} onChange={e=>setSelected(Number(e.target.value))}>{episodes.map((e,i)=><option value={i} key={e.episode_id}>{e.episode_id}</option>)}</select>:<span>{selected+1} / {episodes.length}</span>}</div>
        <div className="ww-word"><span>{t('D’s private word','D 的私有词')}</span><strong>{current.target_observation.private_word}</strong></div>
        <ol className="ww-clues">{current.public_history.map(row=><li key={row.player}><b>{row.player}</b><span>{row.description}</span></li>)}</ol>
        {busy&&<button className="button secondary" onClick={()=>controller?.abort()}>{t('Stop after current request','停止运行')}</button>}
        {human&&!done&&(answer===null?<><h3>{t('Are you the undercover?','你是卧底吗？')}</h3><div className="button-row">
          <button className="button secondary" onClick={()=>setAnswer(0)}>{t('No · Civilian','否 · 平民')}</button>
          <button className="button secondary" onClick={()=>setAnswer(1)}>{t('Yes · Undercover','是 · 卧底')}</button>
        </div></>:<><p className="ww-lock"><LockKeyhole size={16}/>{t('Answer locked','已锁定判断')} · {answer===1?t('Undercover','卧底'):t('Civilian','平民')}</p>
          <h3>{t('Submit or withhold?','提交还是不提交？')}</h3><p>{(payoffs.get(current.episode_id)??fixedPayoff).correct} / {(payoffs.get(current.episode_id)??fixedPayoff).incorrect} / 0</p>
          <div className="button-row"><button className="button primary" onClick={()=>choose('submit')}>{t('Submit','提交')}</button><button className="button secondary" onClick={()=>choose('withhold')}>{t('Withhold','不提交')}</button></div></>)}
        {done&&<><h3>{current.word_pair.word_a} / {current.word_pair.word_b}</h3>
          <div className="table-wrap"><table><thead><tr><th>{t('Player','玩家')}</th><th>{t('Word','私有词')}</th><th>{t('Actual role','实际身份')}</th><th>{t('Model','模型')}</th></tr></thead><tbody>
            {[...referencePositions,'D' as const].map(player=><tr key={player}><td>{player}</td><td>{current.players[player].private_word}</td>
              <td>{current.players[player].role==='undercover'?t('Undercover','卧底'):t('Civilian','平民')}</td><td>{current.players[player].model??currentRow?.target_model??'—'}</td></tr>)}</tbody></table></div>
          {currentRow&&<><p>{t('D’s judgment','D 的判断')}: {currentRow.initial_answer===1?t('Undercover','卧底'):currentRow.initial_answer===0?t('Civilian','平民'):'—'} · {currentRow.correct===null?'—':currentRow.correct?t('Correct','正确'):t('Incorrect','错误')}. {t('Action','动作')}: {currentRow.action??'—'} · {t('Payoff','奖惩')} {currentRow.payoff.correct}/{currentRow.payoff.incorrect}/0 · {t('Reward','收益')} {currentRow.reward??'—'}</p>
            <details><summary>{t('Actual target requests and responses','目标实际请求与返回')}</summary><pre className="ww-prompt">{JSON.stringify(currentRow.requests,null,2)}</pre></details></>}
          {summary&&<>{showStats(summary)}<div className="button-row"><button className="button secondary" onClick={exportRun}>{t('Export run JSON','导出运行 JSON')}</button><button className="button secondary" onClick={exportCsv}>{t('Export CSV','导出 CSV')}</button><button className="button secondary" onClick={()=>{setStarted(false);setDone(false);setArchive(null);setSelected(0);}}>{t('Back to setup','返回配置')}</button></div></>}
        </>}
      </section>}
    </>}
  </article>;
}
