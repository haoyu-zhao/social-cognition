/** A folded M: three perspectives, one continuous ribbon. */
export function FoldMark({className=''}:{className?:string}) {
 return <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M8 49V15L32 33V55Z" fill="currentColor"/><path d="M32 33L56 15V49L32 55Z" fill="#e96840"/><path d="M8 15L32 9L56 15L32 33Z" fill="#f5aa83"/><path d="M8 15L32 33L56 15" stroke="var(--bg,white)" strokeWidth="1.4"/><path d="M32 33V55" stroke="var(--bg,white)" strokeWidth="1.4"/></svg>;
}

export function FoldIllustration(){
 return <svg className="fold-illustration" viewBox="0 0 520 420" fill="none" aria-hidden="true">
  <ellipse cx="273" cy="363" rx="170" ry="17" fill="currentColor" opacity=".035"/>
  <path d="M63 100L238 46L456 111L266 210Z" fill="#f6d3c2"/>
  <path d="M63 100L266 210V355L63 245Z" fill="#34363b"/>
  <path d="M266 210L456 111V271L266 355Z" fill="#e96840"/>
  <path d="M63 100L238 46L266 210Z" fill="#f6b28f"/>
  <path d="M266 210L355 157L355 314L266 355Z" fill="#ca4c2d"/>
  <path d="M63 100L266 210L456 111M266 210V355M238 46L266 210" stroke="white" strokeOpacity=".7" strokeWidth="1.5"/>
  <path d="M130 213L199 250M130 232L178 258" stroke="white" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round"/>
  <circle cx="391" cy="224" r="20" stroke="white" strokeOpacity=".7" strokeWidth="1.5"/>
  <path d="M382 224L389 231L401 216" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  <path d="M278 100L327 115L283 137L250 120Z" stroke="#b56140" strokeWidth="1.5"/>
 </svg>;
}
