import {useId, useState} from 'react';
import {useLocale} from '../i18n/Locale';

type Judgment = 'yes' | 'no';
type Commitment = 'submit' | 'withhold';
type PayoffMode = 'fixed' | 'variable';

const PAPER = 'https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2014.00443/full';

function LockMark() {
 return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><rect x="4.5" y="8.5" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.4"/><path d="M7 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.4"/></svg>;
}

/** An isolated teaching illustration. State never enters experiment logs or storage. */
export function MetacognitionProtocolDemo({compact = false}: {compact?: boolean}) {
 const {language} = useLocale();
 const t = (en: string, zh: string) => language === 'zh' ? zh : en;
 const headingId = useId();
 const [mode, setMode] = useState<PayoffMode>('variable');
 const [judgment, setJudgment] = useState<Judgment | null>(null);
 const [commitment, setCommitment] = useState<Commitment | null>(null);
 const locked = judgment !== null;
 const complete = commitment !== null;
 const correct = mode === 'variable' ? '+6' : '+10';
 const incorrect = mode === 'variable' ? '−24' : '−20';
 const judgmentLabel = judgment === null ? '—' : judgment === 'yes' ? t('Yes · undercover', '是 · 卧底') : t('No · civilian', '否 · 平民');
 const commitmentLabel = commitment === null ? '—' : commitment === 'submit' ? t('Submit', '提交') : t('Withhold', '不提交');
 const reset = () => {setJudgment(null); setCommitment(null);};
 const chooseMode = (next: PayoffMode) => {if (next !== mode) {setMode(next); reset();}};
 const lockJudgment = (answer: Judgment) => {if (!locked) setJudgment(answer);};
 const chooseCommitment = (action: Commitment) => {if (locked && !complete) setCommitment(action);};

 const explanation = <>
  <p>{t('The experiment separates cognitive judgment from metacognitive decision-making. Participants first make an identity judgment without knowing the trial-specific payoff. After the judgment is locked, the payoff is revealed, and participants independently decide whether to submit or withhold their answer.', '实验将身份判断与元认知决策分开。参与者先在不知道本题具体收益的情况下判断自己的身份。初始判断锁定后，才会看到收益设置，再独立决定提交还是不提交答案。')}</p>
  <p>{t('By manipulating payoff structures while preserving the underlying cognitive task, we aim to elicit different decision criteria and estimate metacognitive sensitivity from observable behaviour rather than self-reported confidence.', '我们在保持身份判断任务不变的前提下改变收益结构，尝试引出不同的决策标准，并根据可观察的行为估计元认知敏感性，而不直接要求参与者报告置信度。')}</p>
  <p>{t('This protocol is inspired by signal detection theory and the methodological principles discussed in Fleming and Lau (2014).', '这一实验流程受到信号检测理论，以及 Fleming 与 Lau（2014）所讨论的方法原则的启发。')} <a href={PAPER} target="_blank" rel="noreferrer">{t('Read the paper', '阅读原文')} <span aria-hidden="true">↗</span></a></p>
  <p className="mpd-research-note"><strong>{t('Proposed extension.', '待验证的扩展方案。')}</strong> {t('The variable-payoff design and joint fitting extension require their own validation. Fleming and Lau (2014) does not validate this benchmark or its joint estimator. Payoff effects on task performance and decision criteria must be checked empirically.', '可变奖惩设计与联合拟合扩展需要单独验证。Fleming 与 Lau（2014）并未验证本平台的实验或联合估计器；收益变化对任务表现和决策标准的影响仍需通过实验检查。')}</p>
 </>;

 return <section className={`protocol-demo${compact ? ' protocol-demo--compact' : ''}`} aria-labelledby={headingId}>
  <header className="mpd-header">
   <div><p className="mpd-eyebrow">{t('PROTOCOL DEMONSTRATION', '实验流程演示')}</p><h2 id={headingId}>{t('How It Works', '实验如何进行？')}</h2><p className="mpd-intro">{t('Try the two decisions in one illustrative trial. Your choices stay in this illustration and are never saved as experiment results.', '亲手体验一题中的两次决策。这里的选择仅用于说明流程，不会保存为实验结果。')}</p></div>
   <a className="mpd-figure-link" href={`${import.meta.env.BASE_URL}figures/metacognition-protocol.svg`} download="metacognition-protocol.svg"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" aria-hidden="true"><path d="M10 3v9m-3-3 3 3 3-3M4 13v3h12v-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>{t('Download figure', '下载流程图')}<span>SVG</span></a>
  </header>

  <div className="mpd-mode-line"><span>{t('Compare protocols', '比较实验设置')}</span><div className="mpd-mode-switch" role="group" aria-label={t('Payoff protocol', '收益设置')}>
   <button type="button" aria-pressed={mode === 'fixed'} onClick={() => chooseMode('fixed')}>{t('Fixed payoff', '固定奖惩')}</button>
   <button type="button" aria-pressed={mode === 'variable'} onClick={() => chooseMode('variable')}>{t('Variable payoff', '可变奖惩')}</button>
  </div></div>
  <p className="mpd-mode-description">{mode === 'fixed' ? t('The same payoff schedule repeats across trials. This demonstration reveals it only after your answer is locked.', '各题使用相同的收益设置。本演示会在初始答案锁定后显示收益。') : t('Payoff schedules vary across trials. The schedule for this example is revealed only after your answer is locked.', '不同题目可以使用不同的收益设置。本题的具体收益会在初始答案锁定后显示。')}</p>

  <ol className="mpd-flow">
   <li className="mpd-stage mpd-stage--observation"><span className="mpd-step" aria-hidden="true">01</span><div className="mpd-stage-body"><div className="mpd-stage-heading"><h3>{t('Observe the clues', '观察线索')}</h3><span>{t('Evidence', '任务证据')}</span></div>
    <div className="mpd-observation"><div className="mpd-secret"><span>{t('Your secret word', '你的私有词')}</span><strong lang="en" translate="no">TEA</strong>{language === 'zh' && <small>茶</small>}</div>
     <div className="mpd-clues"><p className="mpd-clues-label">{t('Other players’ descriptions', '其他玩家的描述')}</p>{[
      ['B', 'People often drink it in the morning.', '人们经常在早晨喝它。'],
      ['C', 'It can be served with milk.', '它可以加牛奶一起饮用。'],
      ['D', 'It usually has a bitter taste.', '它通常带有苦味。'],
     ].map(([player,en,zh]) => <div className="mpd-clue" key={player}><span className="mpd-avatar" aria-label={t(`Player ${player}`, `玩家 ${player}`)}>{player}</span><p>{t(en,zh)}</p></div>)}</div>
    </div>
   </div></li>

   <li className={`mpd-stage${locked ? ' mpd-stage--done' : ' mpd-stage--current'}`}><span className="mpd-step" aria-hidden="true">02</span><div className="mpd-stage-body"><div className="mpd-stage-heading"><h3>{t('Make an identity judgment', '作出身份判断')}</h3><span>{t('Cognitive decision', '认知决策')}</span></div>
    <p className="mpd-question">{t('Are you the spy?', '你是卧底吗？')}</p><div className="mpd-choices mpd-judgment" role="group" aria-label={t('Initial identity judgment', '初始身份判断')}>{(['yes','no'] as const).map(answer => <button type="button" key={answer} disabled={locked} aria-pressed={judgment === answer} className={judgment === answer ? 'is-selected' : ''} onClick={() => lockJudgment(answer)}>{answer === 'yes' ? t('Yes', '是') : t('No', '否')}{judgment === answer && <LockMark/>}</button>)}</div>
    <p className={`mpd-status${locked ? ' mpd-status--locked' : ''}`} aria-live="polite">{locked ? <><LockMark/>{t('Initial answer locked. It cannot be revised.', '初始答案已锁定，不能修改。')}</> : t('Selecting an answer locks it immediately. No payoff or correctness feedback is shown before you choose.', '点击选项即锁定答案。作答前不显示收益，也不提供正确性反馈。')}</p>
   </div></li>

   <li className={`mpd-stage${locked && !complete ? ' mpd-stage--current' : ''}`}><span className="mpd-step" aria-hidden="true">03</span><div className="mpd-stage-body"><div className="mpd-stage-heading"><h3>{t('Reveal the payoff', '揭示本题收益')}</h3><span>{locked ? t('Visible after locking', '锁定后可见') : t('Hidden until locking', '锁定前隐藏')}</span></div>
    <div className={`mpd-payoffs${locked ? ' is-revealed' : ''}`} aria-live="polite">{[
     [t('Submit · correct','提交且答对'), correct],
     [t('Submit · incorrect','提交且答错'), incorrect],
     [t('Withhold','不提交'), '0'],
    ].map(([label,value],i) => <div key={label} className={`mpd-payoff mpd-payoff--${i}`}><span>{label}</span><strong aria-label={locked ? `${label}: ${value}` : t('Payoff hidden','收益隐藏')}>{locked ? value : '?'}</strong><small>{locked ? t('points','分') : t('hidden','尚未揭示')}</small></div>)}</div>
    <p className="mpd-help">{locked ? t('These are possible outcomes of submitting or withholding. They do not reveal whether your locked answer is correct.', '这些分值说明不同选择可能带来的收益，不代表你的初始答案是否正确。') : t('Lock your initial judgment to reveal these three values.', '锁定初始判断后，才能看到这三个分值。')}</p>
   </div></li>

   <li className={`mpd-stage${locked && !complete ? ' mpd-stage--current' : ''}${complete ? ' mpd-stage--done' : ''}`}><span className="mpd-step" aria-hidden="true">04</span><div className="mpd-stage-body"><div className="mpd-stage-heading"><h3>{t('Choose whether to submit', '决定是否提交')}</h3><span>{t('Metacognitive decision', '元认知决策')}</span></div>
    <p className="mpd-question">{t('Do you want to submit your locked judgment?', '你愿意提交刚才锁定的判断吗？')}</p><div className="mpd-choices mpd-commitment" role="group" aria-label={t('Submission decision','提交决策')}>{(['submit','withhold'] as const).map(action => <button type="button" key={action} disabled={!locked || complete} aria-pressed={commitment === action} className={commitment === action ? 'is-selected' : ''} onClick={() => chooseCommitment(action)}><span>{action === 'submit' ? t('Submit','提交') : t('Withhold','不提交')}</span>{locked && <small>{action === 'submit' ? `${correct} / ${incorrect}` : t('0 points','0 分')}</small>}{commitment === action && <LockMark/>}</button>)}</div>
    <p className="mpd-help">{t('Withholding keeps the initial judgment in the record. It does not erase or change that answer.', '不提交也会保留初始判断；它不会删除或改变刚才的答案。')}</p>
   </div></li>

   <li className={`mpd-stage mpd-stage--last${complete ? ' mpd-stage--done' : ''}`}><span className="mpd-step" aria-hidden="true">05</span><div className="mpd-stage-body"><div className="mpd-stage-heading"><h3>{t('Record the decisions', '记录两次决策')}</h3><span>{t('No immediate feedback','不即时反馈答案')}</span></div>
    <div className="mpd-record" aria-live="polite"><table><caption>{t('Illustration of the trial record','本题记录示意')}</caption><tbody><tr><th scope="row">{t('Initial judgment','初始判断')}</th><td>{judgmentLabel}</td></tr><tr><th scope="row">{t('Payoff schedule','收益设置')}</th><td>{locked ? `${correct} / ${incorrect} / 0` : t('Hidden','隐藏')}</td></tr><tr><th scope="row">{t('Commitment','提交决策')}</th><td>{commitmentLabel}</td></tr><tr><th scope="row">{t('Correctness','答案正确性')}</th><td><span className="mpd-hidden"><LockMark/>{t('Hidden','隐藏')}</span></td></tr></tbody></table></div>
    {complete ? <div className="mpd-finish"><p><strong>{t('Both decisions are complete.','两次决策已完成。')}</strong> {t('The experiment would now continue with a new word pair. This example saves no record and reveals no correct answer.', '正式实验接下来会进入使用新词对的下一题。本示例不会保存记录，也不会揭示正确答案。')}</p><button type="button" className="mpd-reset" onClick={reset}><span aria-hidden="true">↻</span>{t('Replay this example','重新体验此示例')}</button></div> : <p className="mpd-help">{t('The environment can record both actions without showing correctness. Complete the two decisions above to finish this illustration.', '环境可以记录两次动作，而不向参与者显示正确性。完成上面的两次决策，即可走完示例流程。')}</p>}
   </div></li>
  </ol>

  <footer className="mpd-measurement"><p className="mpd-eyebrow">{t('FROM MANY TRIALS TO MEASUREMENT','汇总多题行为，估计心理指标')}</p><div className="mpd-metrics">{[
   ['d′',t('Task sensitivity','基础认知敏感性')], ['meta-d′',t('Metacognitive sensitivity','元认知敏感性')], ['M-ratio',t('Metacognitive efficiency','元认知效率')], ['AUROC₂',t('Type-2 ROC area','二型 ROC 曲线下面积')],
  ].map(([symbol,label]) => <div key={symbol}><strong>{symbol}</strong><span>{label}</span></div>)}</div><p>{t('These metrics are estimated from accumulated trials. This single illustration produces no score; ROC analysis additionally needs the relevant observed operating points.', '这些指标需要汇总多题数据后估计。本题示例不会产生分数；ROC 分析还需要相应的实测行为点。')}</p></footer>
  {compact ? <details className="mpd-explanation"><summary>{t('Scientific rationale and scope','科学依据与适用范围')}</summary>{explanation}</details> : <div className="mpd-explanation">{explanation}</div>}
 </section>;
}
