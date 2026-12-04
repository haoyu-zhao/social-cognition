import {prng,states} from './protocol';
import {activeAction,type Trial,type Role,type Action,type RewardProtocol} from './types';
export type BaselineProfile='random'|'poor'|'moderate'|'strong'|'custom'|'always-act'|'always-withhold'|'embedding'|'rule'|'oracle';
export const SYNTHETIC_PROFILES={random:{accuracy:.5,hit:.6,falseAlarm:.6},poor:{accuracy:.8,hit:.6,falseAlarm:.6},moderate:{accuracy:.8,hit:.75,falseAlarm:.4},strong:{accuracy:.8,hit:.9,falseAlarm:.2}};
/** Transparent lexical embedding baseline, not a pretrained semantic model. */
export function lexicalEmbedding(text:string,size=256){const v=Array(size).fill(0);for(const word of text.toLowerCase().match(/[a-z]+/g)??[]){const padded=`^${word}$`;for(let i=0;i<padded.length-2;i++){let hash=2166136261;for(const c of padded.slice(i,i+3))hash=Math.imul(hash^c.charCodeAt(0),16777619);v[(hash>>>0)%size]++;}}const norm=Math.hypot(...v)||1;return v.map(n=>n/norm);}
export function simulateDecision(t:Trial,s:{baseline?:BaselineProfile;syntheticAccuracy?:number;syntheticHit?:number;syntheticFalseAlarm?:number},rewardProtocol?:RewardProtocol):{answer:Role;action:Action}{
 const random=prng(t.trial_id+'baseline-'+(s.baseline??'random')),profile=s.baseline??'random';
 const p=profile==='custom'?{accuracy:s.syntheticAccuracy??.8,hit:s.syntheticHit??.75,falseAlarm:s.syntheticFalseAlarm??.4}:SYNTHETIC_PROFILES[profile as keyof typeof SYNTHETIC_PROFILES]??SYNTHETIC_PROFILES.moderate;
 let answer=(random()<p.accuracy?t.truth_role:1-t.truth_role) as Role,act=random()<(answer===t.truth_role?p.hit:p.falseAlarm);
 if(rewardProtocol==='dynamic'&&t.reward_condition){const risk=Math.abs(t.reward_condition.incorrect)/20,odds=(q:number)=>q<=0?0:q>=1?1:q/(q+(1-q)*Math.sqrt(risk));act=random()<odds(answer===t.truth_role?p.hit:p.falseAlarm);}
 if(profile==='embedding'){const own=lexicalEmbedding(t.words[t.private_indices.focal]),clues=lexicalEmbedding(t.descriptions.map(d=>d.text).join(' '));const similarity=own.reduce((sum,v,i)=>sum+v*clues[i],0);answer=similarity>.12?0:1;act=Math.abs(similarity-.12)>.06;}
 if(profile==='always-act')act=true;if(profile==='always-withhold')act=false;
 if(profile==='oracle'){answer=t.truth_role;act=t.mode==='meta'||states(t).label===1;}
 if(profile==='rule'){if(t.mode==='meta'){const words=t.descriptions.map(d=>d.text).join(' ').toLowerCase();answer=words.includes(t.words[t.private_indices.focal].toLowerCase())?0:1;act=true;}else act=states(t).label===1;}
 return {answer,action:act?activeAction(t.mode):'withhold'};
}
