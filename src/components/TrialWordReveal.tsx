import {useEffect,useState} from 'react';
import type {Trial} from '../core/types';
import {useLocale} from '../i18n/Locale';

type ReviewNote={pair_id:string;description_id:string;assessment:{en:string;zh:string}};

/** Results-only disclosure. Always use the saved trial, including for historical banks. */
export function TrialWordReveal({trial}:{trial:Trial}){
 const {language}=useLocale(),t=(en:string,zh:string)=>language==='zh'?zh:en;
 const privateWord=trial.words[trial.private_indices.focal],referenceWord=trial.words[trial.reference_index];
 const same=trial.private_indices.focal===trial.reference_index;
 const [notes,setNotes]=useState<ReviewNote[]>([]);
 useEffect(()=>{let active=true;fetch(import.meta.env.BASE_URL+'results/stimulus-review-followups.json').then(r=>r.ok?r.json():null).then(r=>{if(active)setNotes(r?.findings??[]);}).catch(()=>{});return()=>{active=false;};},[]);
 const note=notes.find(n=>n.pair_id===trial.pair_id&&trial.descriptions.some(d=>d.id===n.description_id));
 return <section className="replay-word-reveal" data-testid="replay-word-reveal" aria-label={t('Word assignments revealed after the session','实验结束后公开的词语分配')}>
  <div className="replay-pair-heading"><h3>{t('The two words in this trial','本题词对')}</h3><p translate="no" lang="en">{trial.words.join(' / ')}</p></div>
  <div className="replay-word-assignments">
   <div><span>{trial.mode==='meta'?t('Player A’s private word · visible while answering','玩家 A 的私有词 · 作答时可见'):t(`${trial.mode==='tom1'?'B':'C'}’s private word`,`${trial.mode==='tom1'?'B':'C'} 的私有词`)}</span><strong translate="no" lang="en" data-testid="replay-private-word">{privateWord}</strong></div>
   <div><span>{trial.mode==='meta'?t('Reference players’ shared word · hidden while answering','其他玩家共同持有的词 · 作答时隐藏'):t('Actual reference word','实际参照词')}</span><strong translate="no" lang="en" data-testid="replay-reference-word">{referenceWord}</strong></div>
  </div>
  <p className="replay-word-relation"><b translate="no">{privateWord} {same?'=':'≠'} {referenceWord}</b><span>{same?t('Same assigned word → civilian (NO).','实际拿到的词相同 → 平民（不是卧底）。'):t('Different assigned words → spy (YES).','实际拿到的词不同 → 卧底。')}</span></p>
  {trial.mode==='meta'&&<p className="small muted">{t('Your private word did not change. The reference word is revealed here after the session; it was not sent to the participant. The pair lists both possible words, even when the actual assignments match.','你的私有词没有改变。参照词是在实验结束后才在这里公开，作答时不会提供给参与者。上方词对列出两个候选词；平民试次中，双方实际拿到的词相同。')}</p>}
  {note&&<aside className="replay-item-review" data-testid="replay-item-review"><b>{t('Item concern · awaiting independent review','材料疑点 · 待独立复核')}</b><p>{note.assessment[language]}</p><p className="small">{t('This follow-up does not change the frozen clues or recorded scores, and is not human validation.','此补充记录不改写冻结线索和原始分数，也不代表已经完成人类验证。')} <a href={import.meta.env.BASE_URL+'results/stimulus-review-followups.json'}>{t('Review record','查看复核记录')}</a></p></aside>}
 </section>;
}

export function ReplayClues({trial}:{trial:Trial}){
 const {language}=useLocale(),t=(en:string,zh:string)=>language==='zh'?zh:en;
 return <div className="replay-clues"><h3>{t('Clues shown in this trial','本题实际呈现的线索')}</h3><ol>{trial.descriptions.map(d=><li key={d.id}><p translate="no" lang="en">{d.text}</p><span>{d.kind==='shared'?t('Bank annotation: shared by both words','题库标注：两词共有'):t('Bank annotation: intended to favour ','题库标注：意在偏向 ')}{d.kind==='specific'&&<b translate="no">{d.applies_to.map(i=>trial.words[i]).join(' / ')}</b>}</span></li>)}</ol><p className="small muted">{t('These annotations explain stimulus construction. They were hidden during the task and do not prove that a clue uniquely identifies a word.','这些标注用于解释材料构造，作答时不可见；标为特有线索，也不代表它足以唯一确定某个词。')}</p></div>;
}
