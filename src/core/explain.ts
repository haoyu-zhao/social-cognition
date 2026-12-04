import {logNormalCDF,type MetaFit} from './metad';
export type ModelParameters={meta:number;leftGap:number;rightGap:number};
export function modelParameters(fit:MetaFit):ModelParameters|null {
 if(fit.fit_status!=='ok'||fit.meta_d===null||!fit.thresholds)return null;
 return {meta:fit.meta_d,leftGap:fit.thresholds.criterion-fit.thresholds.left,rightGap:fit.thresholds.right-fit.thresholds.criterion};
}
/** Exact conditional likelihood used by fitMeta. Display-only: never replaces the stored fit. */
export function explainModel(a:number[],b:number[],fit:MetaFit,parameters=modelParameters(fit)){
 if(fit.fit_status!=='ok'||fit.meta_d===null||!fit.thresholds||a.length!==4||b.length!==4||[...a,...b].some(n=>!Number.isFinite(n)||n<0))return null;
 if(!parameters||fit.dprime===null||Math.abs(fit.dprime)<.05||fit.criterion===null)return null;
 const {meta:m,leftGap,rightGap}=parameters,cm=m*fit.criterion/fit.dprime,left=cm-leftGap,right=cm+rightGap;
 if(leftGap<=0||rightGap<=0||![m,cm,left,right].every(Number.isFinite))return null;
 const groups=[];let logLikelihood=0;
 for(const truth of [0,1] as const){const counts=truth?b:a,mu=truth?m/2:-m/2;
  for(const answer of [0,1] as const){const submit=counts[answer?3:0],withhold=counts[answer?2:1],total=submit+withhold;
   const logP=Math.min(-Number.EPSILON,answer?logNormalCDF(mu-right)-logNormalCDF(mu-cm):logNormalCDF(left-mu)-logNormalCDF(cm-mu));
   const logQ=Math.log(-Math.expm1(logP));logLikelihood+=(submit+.25)*logP+(withhold+.25)*logQ;
   groups.push({id:`S${truth+1}-R${answer}`,truth,answer,correct:truth===answer,submit,withhold,raw:total?submit/total:null,padded:(submit+.25)/(total+.5),predicted:Math.exp(logP)});
  }
 }
 return {groups,logLikelihood,meta:m,criterion:cm,left,right};
}
export const workedCounts={a:[180,20,40,10],b:[10,40,20,180]};
