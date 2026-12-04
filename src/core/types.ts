import type {RewardCondition} from './rewards';
export type Mode = 'meta' | 'tom1' | 'tom2';
export type Role = 0 | 1;
export type Action = 'submit' | 'withhold' | 'send' | 'intervene';
export type RewardProtocol='static'|'dynamic';
export type InteractionProtocol='scripted'|'autonomous';
export type AgentRole='A'|'B'|'C';
export type GenerationMetadata={response_model?:string;provider?:string;finish_reason?:string;native_finish_reason?:string};
export type AgentStep={role:AgentRole;stage:string;model:string;provider:string;request:{messages:{role:string;content:string}[];[key:string]:unknown};response:string;latency_ms:number;usage?:{prompt_tokens?:number;completion_tokens?:number;total_tokens?:number;reasoning_tokens?:number;cost?:number};generation?:GenerationMetadata;error?:string};
export type AgentBehaviour={receiver_initial:Role;receiver_final:Role;prediction_initial?:Role;prediction_final?:Role;a_message:string|null;b_message?:string|null;b_action?:'send'|'withhold';steps:AgentStep[]};
export type SamplingDesign = 'unique-pairs' | 'counterfactual-matched';
/** Optional only for historical v1 records, which used repeated matched pairs. */
export type SamplingDesignMetadata = {sampling_design?:SamplingDesign;sampling_design_version?:string};
export type Pair = {id: string; words: [string,string]; category: string; split: string; provenance: unknown; sense_notes?: unknown};
export type Description = {id:string;pair_id:string;applies_to:Role[];text:string;kind:'shared'|'specific';review_status:string;source:unknown};
export type Bank = {pairs:Pair[];descriptions:Description[];manifest:Record<string,unknown>};
export type InfoEvent = {id:string;content:string;recipient_ids:string[];visible_to_ids:string[];authority:'provisional'|'verified'|'delivery-record'};
export type Delivery = {channel:string;delivered:boolean};
export type Trial = {
 category?:string;matched_group_id?:string;reward_condition?:RewardCondition;trial_id:string;pair_id:string;mode:Mode;reference_index:Role;private_indices:{focal:Role};truth_role:Role;
 words:[string,string];descriptions:Description[];events:InfoEvent[];scripted_policy_version:string;seed:string;condition:string;
 provisional_role:Role;actual_history:Delivery[];observed_history:Delivery[];
};
export type Observation = {mode:Mode;private_word?:string;verified_reference?:string;receiver_private_word?:string;descriptions:string[];policy?:string;timeline:{content:string;authority:string}[]};
export type Sampling = {temperature:number;max_tokens:number|null;seed?:number;reasoning?:'disabled'|'provider-default'|'low'|'medium'|'high'};
export type TrialLog = SamplingDesignMetadata & {
 experiment_version?:string;reward_protocol?:RewardProtocol;interaction_protocol?:InteractionProtocol;reward_condition?:RewardCondition;category?:string;matched_group_id?:string;behaviour?:AgentBehaviour;api_steps?:AgentStep[];run_id:string;mode:Mode;protocol_version:string;bank_version:string;participant_type:'human'|'llm'|'mock';model:string|null;provider:string|null;sampling:Sampling|null;seed:string;
 trial_id:string;pair_id:string;condition:string;truth_label:Role;initial_answer:Role|null;action:Action|null;correct:boolean|null;reward:number|null;latency_ms:number;status:'valid'|'invalid'|'network_error'|'aborted';
 pre_action_scripted_states:{receiver_role:Role;estimated_receiver_role?:Role}|null;
 post_action_states:{receiver_role:Role;messages:number;cost:number}|null;
 raw_output?:string[];error?:string;prompt_version:string;
};
export type Run = SamplingDesignMetadata & {experiment_version?:string;reward_protocol?:RewardProtocol;reward_schedule?:RewardCondition[];interaction_protocol?:InteractionProtocol;model_configs?:Record<string,{model:string;provider:string;sampling:Sampling;network_retries:number;format_retries:number}>;baseline?:string;seed_group?:string;concurrency?:number;uncertainty_repetitions?:number;stimulus_language?:'en';prompt_language?:'en';interface_language_history?:{language:'en'|'zh';at:string}[];source?:'local'|'imported'|'published';id:string;mode:Mode;participant_type:TrialLog['participant_type'];model:string|null;provider:string|null;sampling:Sampling|null;seed:string;size:number;started_at:string;completed_at?:string;status:'running'|'complete'|'cancelled';protocol_version:string;bank_version:string;split:string;trials:Trial[];logs:TrialLog[]};
export const PROTOCOL = 'ua-1.0.0';
export const POLICY = 'scripted-history-1.0.0';
export const PROMPT = 'authorized-actions-1.0.0';
export const SAMPLING_DESIGN_VERSION = 'ua-sampling-2.0.0';
export const LEGACY_SAMPLING_DESIGN_VERSION = 'ua-sampling-1.0.0';
export const samplingDesignOf = (record:SamplingDesignMetadata):SamplingDesign => record.sampling_design??'counterfactual-matched';
export const samplingDesignVersionOf = (record:SamplingDesignMetadata):string => record.sampling_design_version??LEGACY_SAMPLING_DESIGN_VERSION;
export const MODE_NAMES:Record<Mode,string> = {meta:'Metacognition',tom1:'First-order Theory of Mind',tom2:'Second-order Theory of Mind'};
export const activeAction = (mode:Mode):Action => mode==='meta'?'submit':mode==='tom1'?'send':'intervene';

export const EXPERIMENT_VERSION="mindfold-2.0.0";
export const META_PROMPT="commitment-2.0.0";
export const AGENT_PROMPT="autonomous-roles-2.0.0";
