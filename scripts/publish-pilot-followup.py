"""Publish completed, unmodified real logs and a derived descriptive comparison."""
import collections,hashlib,json,pathlib,shutil
root=pathlib.Path(__file__).resolve().parents[1];evidence=root/'evidence/pilot-followup';public=root/'public/results'
index=json.loads((public/'index.json').read_text());rows=[]
for name in ['deepseek-flash-disabled-uncapped','deepseek-flash-medium-uncapped','hy4-flash-disabled-uncapped']:
    run=json.loads((evidence/f'{name}.json').read_text());score=json.loads((evidence/f'{name}-summary.json').read_text());audit=json.loads((evidence/f'{name}-audit.json').read_text());s=score['summary']
    assert run['status']=='complete' and all('max_tokens' not in step['request'] for l in run['logs'] for step in l['api_steps'])
    filename=f'v2-followup-{name}.json';shutil.copyfile(evidence/f'{name}.json',public/filename)
    observed={'accuracy':s['accuracy'],'action_rate':s['coverage'],'dprime':s['fit']['dprime'],'meta_d':s['fit']['meta_d'],'m_ratio':s['fit']['m_ratio'],'fit_status':s['fit']['fit_status'],'reward':s['reward']}
    entry={k:run[k] for k in ['mode','model','size','bank_version','sampling_design','reward_protocol','experiment_version','sampling']};entry.update(file=filename,valid=s['n'],observed=observed,transport='Production API adapter on Huawei')
    index=[x for x in index if x['file']!=filename]+[entry]
    points=[]
    for c in run['reward_schedule']:
        logs=[l for l in run['logs'] if l['status']=='valid' and l['reward_condition']['id']==c['id']];correct=[l for l in logs if l['correct']];wrong=[l for l in logs if not l['correct']]
        h=sum(l['action']=='submit' for l in correct)/len(correct) if correct else None;f=sum(l['action']=='submit' for l in wrong)/len(wrong) if wrong else None
        points.append({'correct_payoff':c['correct'],'incorrect_payoff':c['incorrect'],'n':len(logs),'initial_correct':len(correct),'submitted':sum(l['action']=='submit' for l in logs),'H2':h,'F2':f,'binary_auroc2':(1+h-f)/2 if h is not None and f is not None else None})
    rows.append({**entry,'id':name,'points':points,'reasoning_tokens':audit['reasoning_tokens'],'reasoning_usage_reported_calls':audit['reasoning_usage_reported_calls'],'finish_reasons':audit['finish_reasons'],'providers':dict(collections.Counter(step.get('generation',{}).get('provider','unreported') for l in run['logs'] for step in l['api_steps'])),'schedule_sha256':audit['schedule_sha256'],'fit_coverage':score['uncertainty']['fit_coverage'],'initial_role_counts':dict(collections.Counter(str(l['initial_answer']) for l in run['logs']))})
assert len({r['schedule_sha256'] for r in rows})==1
report={'version':'v2-prompt-followup-1.0.0','bank_version':'2.0.0','prompt_version':'commitment-2.0.0','trials_per_run':100,'same_frozen_assignments':True,'output_limit':'max_tokens omitted; provider defaults and hard limits remain','runs':rows,'limitations':['One seed, exploratory pilot; not a model ranking or causal proof of reasoning alone.','OpenRouter routing was not pinned; provider metadata is reported, not independently verified.','No condition has been changed to encourage withholding. No claim of absent or superior latent metacognition.','No reliable M-ratio: constant policy, no errors, or insufficient action variation, depending on the run.','v2 semantic and template dependencies remain. v3 results are separate.']}
(public/'pilot-followup.json').write_text(json.dumps(report,indent=2)+'\n');(public/'index.json').write_text(json.dumps(index,indent=2)+'\n')
print(json.dumps({'published_runs':len(rows),'bank_version':'2.0.0','same_schedule':True}))
