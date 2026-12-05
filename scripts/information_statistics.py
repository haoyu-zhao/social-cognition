"""Descriptive, pair-clustered development contrasts; no psychological fitter substitutes."""
import random,statistics,json
def register_runs(root,files):
 """Publish only actual, complete logs through the app's explicit replay allowlist."""
 path=root/'public/results/index.json';entries=json.loads(path.read_text());by_file={r['file']:r for r in entries}
 for file in files:
  run=json.loads((root/'public/results'/file).read_text())
  if run['status']!='complete' or len(run['logs'])!=run['size']:raise ValueError('Incomplete published run')
  row={key:run[key] for key in ['mode','model','size','bank_version','sampling_design','reward_protocol','experiment_version','sampling','meta_prompt_version','clue_profile']}
  row.update(file=file,valid=sum(l['status']=='valid' for l in run['logs']),development_only=run.get('study',{}).get('development_only',False),contaminated_example=run.get('meta_prompt_version')=='identity-examples-5.0.0',transport='Actual production API adapter on Huawei; development-only comparison')
  by_file[file]=row
 path.write_text(json.dumps(list(by_file.values()),ensure_ascii=False,indent=2)+'\n')
def stats(logs):
 valid=[l for l in logs if l['status']=='valid'];n=len(valid);correct=[l for l in valid if l['correct']];wrong=[l for l in valid if not l['correct']]
 rate=lambda rows:sum(l['action']=='submit' for l in rows)/len(rows) if rows else None
 roles={str(v):[l for l in valid if l['truth_label']==v] for v in [0,1]}
 return {'n':n,'excluded':len(logs)-n,'accuracy':len(correct)/n if n else None,'submission':rate(valid),'correct':len(correct),'errors':len(wrong),'withholds':sum(l['action']=='withhold' for l in valid),'H2':rate(correct),'F2':rate(wrong),'civilian_accuracy':sum(l['correct'] for l in roles['0'])/len(roles['0']) if roles['0'] else None,'spy_accuracy':sum(l['correct'] for l in roles['1'])/len(roles['1']) if roles['1'] else None,'H1':sum(l['initial_answer']==1 for l in roles['1'])/len(roles['1']) if roles['1'] else None,'F1':sum(l['initial_answer']==1 for l in roles['0'])/len(roles['0']) if roles['0'] else None,'reward':sum(l['reward'] for l in valid)}
def paired(a,b):
 a={l['pair_id']:l for l in a if l['status']=='valid'};b={l['pair_id']:l for l in b if l['status']=='valid'};ids=sorted(a.keys()&b.keys());rows=[]
 for key,f in [('accuracy',lambda l:float(l['correct'])),('submission',lambda l:float(l['action']=='submit')),('reward',lambda l:float(l['reward']))]:
  differences=[f(b[id])-f(a[id]) for id in ids];rng=random.Random('information-study-pair-bootstrap-'+key)
  draws=sorted(statistics.mean(rng.choice(differences) for _ in differences) for _ in range(1000)) if differences else []
  rows.append({'metric':key,'difference_new_minus_original':statistics.mean(differences) if differences else None,'pair_bootstrap_95':[draws[25],draws[975]] if draws else None,'improved':sum(d>0 for d in differences),'worsened':sum(d<0 for d in differences),'unchanged':sum(d==0 for d in differences)})
 return {'matched_pairs':len(ids),'method':'1000 deterministic percentile resamples of paired word-pair differences. Development-only; one observation per condition, no correction for all cross-pair semantic dependence.','effects':rows}
