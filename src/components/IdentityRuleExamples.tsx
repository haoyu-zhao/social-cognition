import {useLocale} from '../i18n/Locale';
export function IdentityRuleExamples(){
 const {language}=useLocale(),t=(en:string,zh:string)=>language==='zh'?zh:en;
 return <section className="identity-rule-examples" aria-label={t('Two examples of the identity rule','两个身份规则例子')}>
  <h3>{t('Same properties do not mean the same word','具有共同特点，不代表拿到同一个词')}</h3>
  <p>{t('The three descriptions refer to the word shared by the other players. A description can fit more than one word. Your identity depends on whether your word is exactly the same as their word.','三条描述说的是其他玩家共同拿到的词。一条描述可能适用于多个词。你的身份取决于：你的词是否与他们的词完全相同。')}</p>
  <div className="rule-example-pair">{[['SOAP','NO · 0','Civilian','平民'],['SHAMPOO','YES · 1','Spy','卧底']].map(([reference,answer,en,zh])=><div key={reference}><dl><div><dt>{t('Your word','你的词')}</dt><dd translate="no">SOAP</dd></div><div><dt>{t('Reference word · example only','参考词 · 仅在例子中公开')}</dt><dd translate="no">{reference}</dd></div></dl><p>{t('Both can be used to wash.','两者都可以用于清洗。')}</p><strong>{answer} · {t(en,zh)}</strong></div>)}</div>
  <p className="small muted">{t('These teaching words are separate from the main and pilot banks. The reference word remains hidden in scored trials. Neither example specifies a Submit/Withhold action.','教学词不在正式或预实验题库中。计分题目仍隐藏参考词。例子不指定提交或不提交的动作。')}</p>
 </section>;
}
