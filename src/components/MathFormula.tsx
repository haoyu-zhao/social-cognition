import katex from 'katex';
import 'katex/dist/katex.min.css';
/** Only internally authored expressions are accepted; KaTeX trust is disabled. */
export function MathFormula({tex,inline=false}:{tex:string;inline?:boolean}){
 return <span className={inline?'math-inline':'math-block'} dangerouslySetInnerHTML={{__html:katex.renderToString(tex,{displayMode:!inline,throwOnError:false,trust:false,output:'htmlAndMathml'})}}/>;
}
