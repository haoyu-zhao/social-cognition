import {useState} from 'react';
import {RotateCcw,LockKeyhole} from 'lucide-react';
import {useLocale} from '../i18n/Locale';
export function GamePreview(){
 const {language}=useLocale(),zh=language==='zh',t=(en:string,cn:string)=>zh?cn:en;
 const [answer,setAnswer]=useState<0|1|null>(null),[action,setAction]=useState<'submit'|'withhold'|null>(null);
 const reset=()=>{setAnswer(null);setAction(null);};
 return <section className="game-preview" aria-label={t('Interactive unscored example','不计分的互动示例')}>
  <div className="preview-top"><span>{t('TRY ONE QUESTION','先试一道题')}</span><span>{t('Practice · not scored','练习 · 不计分')}</span></div>
  <div className="preview-word"><small>{t('YOUR SECRET WORD','你的词语')}</small><strong translate="no">SOAP</strong></div>
  <p className="preview-label">{t('OTHER PLAYERS’ DESCRIPTIONS','其他玩家的描述')}</p>
  <div className="preview-clues">{['It is used to clean hair.','It is massaged into the scalp.','It is often sold beside conditioner.'].map((text,i)=><div key={text}><span>{['B','C','D'][i]}</span><p lang="en" translate="no">{text}</p></div>)}</div>
  <div className="preview-decision"><b>{t('Is your word different from theirs?','你的词与他们不同吗？')}</b><div className="preview-options">{([1,0] as const).map(value=><button key={value} disabled={answer!==null} aria-pressed={answer===value} onClick={()=>setAnswer(value)}>{value?t('Yes · undercover','是 · 卧底'):t('No · civilian','否 · 平民')}</button>)}</div><small><LockKeyhole size={13}/>{answer===null?t('Choose once. Your answer then locks.','选择后答案即被锁定。'):t('Answer locked. Now choose whether to submit.','答案已锁定。接下来决定是否提交。')}</small></div>
  <div className="preview-decision"><b>{t('Will you submit that judgment?','要提交这个判断吗？')}</b><div className="preview-options"><button className="preview-submit" disabled={answer===null||action!==null} onClick={()=>setAction('submit')}>{t('Submit','提交')}<small>+10 / −20</small></button><button disabled={answer===null||action!==null} onClick={()=>setAction('withhold')}>{t('Withhold','不提交')}<small>{t('0 points','0 分')}</small></button></div></div>
  {action&&<div className="preview-reveal" role="status"><strong>{t('The reference word was SHAMPOO.','参考词是 SHAMPOO。')}</strong><p>{action==='withhold'?t('You withheld. Your initial answer still counts in the analysis.','你选择了不提交。初始答案仍会保留在分析中。'):answer===1?t('Your judgment was correct: submitting would earn 10 points.','你的判断正确，提交可获得 10 分。'):t('Your judgment was incorrect: submitting would lose 20 points.','你的判断错误，提交会扣除 20 分。')}</p><small>{t('This feedback is practice only. Scored sessions reveal answers after the block.','这里仅为练习反馈；计分测试会在整组结束后揭晓答案。')}</small><button className="text-link" onClick={reset}><RotateCcw size={14}/>{t('Try again','再试一次')}</button></div>}
 </section>;
}
