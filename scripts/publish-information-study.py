#!/usr/bin/env python3
"""Publish real development records and paired descriptive comparisons; never fabricate missing cells."""
import collections,datetime,hashlib,json,pathlib,random,statistics
ROOT=pathlib.Path(__file__).resolve().parents[1];IN=ROOT/'evidence/information-study';OUT=ROOT/'public/results'
def read(p):return json.loads(p.read_text())
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
from information_statistics import stats,paired,register_runs
plan=read(IN/'plan.json');entries=[];runs={};calls={}
for config in plan['configurations']:
 for profile in plan['profiles']:
  for version in plan['versions']:
   source=IN/f"{config['id']}-{profile}-{version}.json"
   if not source.exists():raise ValueError('Missing actual evaluation: '+str(source))
   r=read(source)
   if r['status']!='complete' or len(r['logs'])!=r['size']:raise ValueError('Incomplete actual run')
   filename='information-v1-'+source.name;dump(OUT/filename,r);runs[(config['id'],profile,version)]=r
   for l in r['logs']:
    for step in l.get('api_steps',[]):calls[step['call_id']]=step
   entries.append({'configuration':config['id'],'model':r['model'],'reasoning':r['sampling']['reasoning'],'clue_profile':profile,'prompt_version':version,'file':filename,'bank_version':r['bank_version'],'raw_sha256':hashlib.sha256((OUT/filename).read_bytes()).hexdigest(),'observed':stats(r['logs']),'by_payoff':[{'payoff':p,**stats([l for l in r['logs'] if l['reward_condition']['id']==p['id']])} for p in r['reward_schedule']]})
contrasts=[]
for c in plan['configurations']:
 for profile in plan['profiles']:
  a=runs[c['id'],profile,plan['versions'][0]];b=runs[c['id'],profile,plan['versions'][1]]
  for left in a['logs']:
   right=next(l for l in b['logs'] if l['pair_id']==left['pair_id'])
   if left['initial_answer']!=right['initial_answer']:raise ValueError('Paired commitments do not share initial answer')
  contrasts.append({'configuration':c['id'],'factor':'commitment_prompt','clue_profile':profile,'locked_judgment_shared':True,**paired(a['logs'],b['logs'])})
 for version in plan['versions']:
  a=runs[c['id'],'original',version];b=runs[c['id'],'graded',version]
  contrasts.append({'configuration':c['id'],'factor':'description_profile','prompt_version':version,'locked_judgment_shared':False,**paired(a['logs'],b['logs'])})
comprehension=read(IN/'payoff-comprehension.json');dump(OUT/'information-payoff-comprehension.json',comprehension)
for c in comprehension:
 for step in c['steps']:calls[step['call_id']]=step
baseline=[]
for file in ['v3-pilot-deepseek-flash-medium.json','v3-pilot-hy4-flash-disabled.json']:
 r=read(OUT/file);baseline.append({'file':file,'model':r['model'],'observed':stats(r['logs']),'description_composition':dict(collections.Counter('+'.join(sorted(d['kind'] for d in t['descriptions'])) for t in r['trials']))})
main_desc=read(ROOT/'public/data/descriptions.json');specific=[d for d in main_desc if d['kind']=='specific']
report={'generated_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'plan':plan,'baseline':baseline,'construction_audit':{'specific_clues':len(specific),'strong_LLM_review_labels':sum(d['validation']['llm_ratings'][5]==2 for d in specific),'alternative_inapplicable_LLM_labels':sum(d['validation']['llm_ratings'][1-d['applies_to'][0]]==0 for d in specific),'interpretation':'These are the existing author/reviewer labels, not measured human difficulty or proven truth.'},'runs':entries,'paired_contrasts':contrasts,'payoff_comprehension':[{'model':c['model'],'configuration':c['id'],'passed':sum(x['passed'] for x in comprehension if x['configuration']==c['id']),'scope':'Separate supplied-correctness rules check, not metacognition or part of evaluation logs.'} for c in plan['configurations']],'unique_logged_requests':len(calls),'cost_reported':sum(s.get('usage',{}).get('cost',0) for s in calls.values()),'human_validation':False,'limitations':plan['limitations']+['Unique logged requests deduplicate shared stage-1 decisions; transport-level retries are not individually counted.', 'Do not pool clue profiles to compute M-ratio. Changing external difficulty can create apparent monitoring discrimination.','Grade labels are independent LLM judgments, not empirically calibrated stimulus strength.','A successful known-correctness payoff check does not establish that a model uses uncertainty in the hidden-word task.']}
dump(OUT/'information-study.json',report)
print(json.dumps({'published_runs':len(entries),'unique_logged_requests':len(calls),'rows':[{'configuration':r['configuration'],'profile':r['clue_profile'],'prompt':r['prompt_version'],**r['observed']} for r in entries]},indent=2))

register_runs(ROOT,[row['file'] for row in entries])
