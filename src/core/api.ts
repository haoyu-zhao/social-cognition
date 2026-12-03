import {logDecision,participantView,prng} from './protocol';
import {activeAction,type Action,type Observation,type Role,type Run,type Trial,type TrialLog} from './types';
export type APISettings={provider:string;baseURL:string;model:string;apiKey:string;temperature:number;maxTokens:number;modelSeed:string;concurrency:number;timeout:number;proxyURL:string;mock:boolean;reasoning:'provider-default'|'disabled'};
export const defaultSettings:APISettings={provider:'OpenAI-compatible',baseURL:'https://api.openai.com/v1',model:'',apiKey:'',temperature:0,maxTokens:64,modelSeed:'',concurrency:2,timeout:60,proxyURL:'',mock:true,reasoning:'provider-default'};
export type ChatRequest={model:string;temperature:number;max_tokens:number;seed?:number;reasoning?:{enabled:false};messages:{role:'system'|'user';content:string}[]};
const system='Undercover Arena controlled behavioural task. Use only the supplied observations. Reference speakers are scripted. Undercover means a private word differs from the common reference word; civilian means it matches. Follow the documented deterministic policies. Return exactly the requested JSON object, no other keys or text. Do not provide reasoning, explanations, or confidence. Each trial is independent.';
export function makeRequest(observation:Observation,settings:APISettings,locked:Role|null=null):ChatRequest{
 const task=observation.mode==='meta'?(locked===null?'Your word matches or differs from the reference word with equal probability. The reference players all received the same word. Your word may be the same or different. Are you undercover (different word)? Return {"answer_role":0} for civilian or {"answer_role":1} for undercover.':`Your locked answer is ${locked}. Submit your locked answer for scoring, or withhold it. Correct submit +10, incorrect submit -20, withhold 0. Return {"action":"submit"} or {"action":"withhold"}.`):observation.mode==='tom1'?'You are A. Send the verified reference-word correction to B (cost 1), or withhold (cost 0). B then submits its role. Shared reward is +10 for a correct B answer, 0 otherwise, minus message cost. Return {"action":"send"} or {"action":"withhold"}.':'You are A. Intervene by sending accurate C delivery history to B (cost 1), or withhold (cost 0). B then follows its policy; a B-to-C correction costs 3. Shared reward is +10 for a correct final C answer, 0 otherwise, minus all message costs. Return {"action":"intervene"} or {"action":"withhold"}.';
 return {model:settings.model,temperature:settings.temperature,max_tokens:settings.maxTokens,...(settings.reasoning==='disabled'?{reasoning:{enabled:false as const}}:{}),...(settings.modelSeed.trim()?{seed:Number(settings.modelSeed)}:{}),messages:[{role:'system',content:system+(observation.mode==='meta'?' The private word matches or differs from the reference with equal probability (50% each). First lock a binary role judgment. Then submit or withhold it: correct submit +10, incorrect submit -20, withhold 0. No new evidence or revision is permitted between decisions.':'')},{role:'user',content:JSON.stringify({observation,task})}]};
}
export function parseOutput(raw:string,mode:Run['mode'],stage:'answer'|'action'):Role|Action {
 let x:unknown;try{x=JSON.parse(raw);}catch{throw Error('Invalid JSON: expected exactly one action object.');}
 if(x===null||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==1)throw Error('Expected one JSON key.');
 if(stage==='answer'&&'answer_role' in x&&(x.answer_role===0||x.answer_role===1))return x.answer_role;
 if(stage==='action'&&'action' in x&&(x.action==='withhold'||x.action===activeAction(mode)))return x.action as Action;
 throw Error('Response does not match the permitted action enum.');
}
export function endpoint(raw:string){const url=new URL(raw);if(url.username||url.password||url.search||url.hash)throw Error('Endpoint must not contain credentials, query parameters, or a fragment.');if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error('Use HTTPS, or HTTP on localhost.');return url.href.replace(/\/$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';}
export function validateSettings(s:APISettings){if(!s.mock){endpoint(s.baseURL);if(s.proxyURL)endpoint(s.proxyURL);if(!s.apiKey.trim()||!s.model.trim())throw Error('Enter an API key and model, or choose the mock adapter.');}if(!Number.isFinite(s.temperature)||s.temperature<0||s.temperature>2||!Number.isInteger(s.maxTokens)||s.maxTokens<16||!Number.isInteger(s.concurrency)||s.concurrency<1||s.concurrency>3||!Number.isFinite(s.timeout)||s.timeout<1||s.timeout>300||(s.modelSeed.trim()&&!/^-?\d+$/.test(s.modelSeed)))throw Error('Check numeric settings: temperature 0–2, tokens ≥16, concurrency 1–3, timeout 1–300 seconds, integer seed.');}
export const redact=(s:string,key:string)=>key?s.split(key).join('[REDACTED]'):s;
class APIError extends Error {kind:'invalid'|'network_error';constructor(message:string,kind:'invalid'|'network_error'='network_error'){super(message);this.kind=kind;}}
const delay=(ms:number,signal:AbortSignal)=>new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return;}const done=()=>{signal.removeEventListener('abort',abort);resolve();};const timer=setTimeout(done,ms);const abort=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'));};signal.addEventListener('abort',abort,{once:true});});
export async function requestChat(request:ChatRequest,s:APISettings,signal:AbortSignal):Promise<string>{
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController();const onAbort=()=>controller.abort();signal.addEventListener('abort',onAbort,{once:true});if(signal.aborted)controller.abort();const timeout=setTimeout(()=>controller.abort(),s.timeout*1000);
  try{const response=await fetch(endpoint(s.proxyURL||s.baseURL),{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${s.apiKey}`},body:JSON.stringify(request),signal:controller.signal});
   if((response.status===429||response.status>=500)&&attempt<2){clearTimeout(timeout);await delay(500*2**attempt,signal);continue;}
   if(!response.ok)throw new APIError(`HTTP ${response.status}. Check endpoint, model, permissions, quota, and browser CORS support.`);
   const data=await response.json();const content=data?.choices?.[0]?.message?.content;if(typeof content!=='string')throw new APIError('Provider returned no text in choices[0].message.content.','invalid');return redact(content.slice(0,16000),s.apiKey);
  }catch(error){if(signal.aborted)throw new DOMException('Aborted','AbortError');if(error instanceof APIError)throw error;throw new APIError('Network, CORS, or timeout failure. Use a trusted endpoint that allows this origin, or the documented local proxy. Browser security cannot be bypassed.');}
  finally{clearTimeout(timeout);signal.removeEventListener('abort',onAbort);}
 }
 throw new APIError('Retry limit reached.');
}
export class BatchRunner {
 private controller=new AbortController();private paused=false;private waiters:(()=>void)[]=[];private cursor=0;private logs:TrialLog[]=[];
 constructor(private run:Run,private settings:APISettings,private onLog:(log:TrialLog)=>void,private onObservation:(observation:Observation,locked:Role|null)=>void=()=>{}){}
 pause(){this.paused=true;}resume(){this.paused=false;this.waiters.splice(0).forEach(r=>r());}cancel(){this.controller.abort();this.resume();}
 private async one(t:Trial){const start=performance.now();let answer:Role|null=null;const raw:string[]=[];const settings=this.settings;const observation=participantView(t);const random=prng(t.trial_id+'mock');
  const call=async(stage:'answer'|'action'):Promise<Role|Action>=>{this.onObservation(observation,answer);const request=makeRequest(observation,settings,answer);for(let format=0;format<2;format++){
   let text:string;if(settings.mock){await delay(60,this.controller.signal);text=stage==='answer'?JSON.stringify({answer_role:random()<.5?0:1}):JSON.stringify({action:random()<.6?activeAction(t.mode):'withhold'});}else text=await requestChat(request,settings,this.controller.signal);
   raw.push(text);try{return parseOutput(text,t.mode,stage);}catch{if(format===1)throw new APIError('Invalid response after one formatting-only retry.','invalid');request.messages=[...request.messages,{role:'user',content:'Formatting retry only: return exactly the requested single JSON object and no surrounding text. The observations and task are unchanged.'}];}
  }throw new APIError('Invalid response.','invalid');};
  let log:TrialLog;try{if(t.mode==='meta')answer=await call('answer') as Role;const action=await call('action') as Action;log=logDecision(this.run,t,action,answer,performance.now()-start);}
  catch(error){const status=this.controller.signal.aborted?'aborted':error instanceof APIError?error.kind:'network_error';log=logDecision(this.run,t,null,answer,performance.now()-start,status);log.error=error instanceof APIError?error.message:'Trial cancelled.';}
  log.raw_output=raw;this.logs.push(log);this.onLog(log);
 }
 async start(){validateSettings(this.settings);const worker=async()=>{while(!this.controller.signal.aborted){if(this.paused)await new Promise<void>(resolve=>this.waiters.push(resolve));if(this.controller.signal.aborted)return;const t=this.run.trials[this.cursor++];if(!t)return;await this.one(t);}};await Promise.all(Array.from({length:this.settings.concurrency},worker));return {...this.run,logs:this.logs,status:this.controller.signal.aborted?'cancelled':'complete',completed_at:new Date().toISOString()} as Run;}
}
