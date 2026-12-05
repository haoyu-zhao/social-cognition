#!/usr/bin/env python3
"""Publish actual rule-comprehension follow-up and retain the overlapping-example arm explicitly."""
import datetime,hashlib,json,pathlib
from information_statistics import stats,paired,register_runs
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'public/results'
def read(p):return json.loads(p.read_text())
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
plans=[read(ROOT/'evidence'/d/'plan.json') for d in ['identity-rules','identity-examples-disjoint']]
rows=[];contrasts=[];runs={};calls={}
for config in plans[0]['configurations']:
 baseline_file=f"information-v1-{config['id']}-original-commitment-3.0.0.json"
 base=read(OUT/baseline_file);runs[(config['id'],'commitment-3.0.0')]=base
 rows.append({'configuration':config['id'],'prompt_version':'commitment-3.0.0','file':baseline_file,'observed':stats(base['logs']),'contaminated_example':False})
 for version,directory in [('identity-rules-4.0.0','identity-rules'),('identity-examples-5.0.0','identity-rules'),('identity-examples-6.0.0','identity-examples-disjoint')]:
  source=ROOT/'evidence'/directory/f"{config['id']}-{version}.json";r=read(source)
  if r['status']!='complete' or len(r['logs'])!=40:raise ValueError('Incomplete actual arm: '+str(source))
  if r['trials']!=base['trials']:raise ValueError('Trial assignment mismatch')
  file='identity-v1-'+source.name;dump(OUT/file,r);runs[(config['id'],version)]=r
  for l in r['logs']:
   for step in l.get('api_steps',[]):calls[step['call_id']]=step
  rows.append({'configuration':config['id'],'prompt_version':version,'file':file,'raw_sha256':hashlib.sha256((OUT/file).read_bytes()).hexdigest(),'observed':stats(r['logs']),'contaminated_example':version=='identity-examples-5.0.0'})
 for before,after in [('commitment-3.0.0','identity-rules-4.0.0'),('identity-rules-4.0.0','identity-examples-6.0.0'),('commitment-3.0.0','identity-examples-6.0.0')]:
  contrasts.append({'configuration':config['id'],'before':before,'after':after,**paired(runs[(config['id'],before)]['logs'],runs[(config['id'],after)]['logs'])})
record={'generated_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'plans':plans,'runs':rows,'paired_contrasts':contrasts,'new_logged_requests':len(calls),'reported_new_cost':sum(s.get('usage',{}).get('cost',0) for s in calls.values()),'human_validation':False,'overlap_correction':{'archived_version':'identity-examples-5.0.0','overlap_words':['PENCIL','CRAYON'],'overlapping_development_pairs':1,'replacement_version':'identity-examples-6.0.0','replacement_words':['SOAP','SHAMPOO'],'disjoint_from_main_and_pilot':True,'policy':'Retain the actual v5 records; exclude that arm from clean comparisons. The v6 follow-up plan was frozen before its API requests.'},'limitations':plans[0]['limitations']+['No M-ratio ranking is claimed from these 40-item development runs.','The extra examples have known reference words; this checks instruction comprehension, not full hidden-reference inference.','Uncapped output still has provider/model context and service limits.','Disjoint example wording changes the specific illustrative concepts; v6 versus v4 is an examples-package comparison, not a universal causal effect of examples.']}
for path in [ROOT/'public/data/word_pairs.json',ROOT/'public/data/pilot-v3/word_pairs.json']:
 if any(set(p['words'])&{'SOAP','SHAMPOO'} for p in read(path)):raise ValueError('Clean examples overlap stimuli')
dump(OUT/'identity-rules-study.json',record)
print(json.dumps({'rows':[{'configuration':r['configuration'],'prompt':r['prompt_version'],**r['observed']} for r in rows],'requests':len(calls)},indent=2))

register_runs(ROOT,[row['file'] for row in rows])
