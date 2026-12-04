"""Derive descriptive pilot tables from completed, unmodified actual API logs."""
import collections,hashlib,json,pathlib,shutil
R=pathlib.Path(__file__).resolve().parents[1];P=R/'public/results';D=R/'evidence/pilot-v3'
index=json.loads((P/'index.json').read_text());rows=[];items={}
for name in ['deepseek-flash-medium','hy4-flash-disabled']:
    run=json.loads((D/f'{name}.json').read_text());score=json.loads((D/f'{name}-summary.json').read_text());audit=json.loads((D/f'{name}-audit.json').read_text());s=score['summary']
    assert run['status']=='complete' and run['bank_version']=='3.0.0-pilot'
    assert all('max_tokens' not in step['request'] and 'max_completion_tokens' not in step['request'] for l in run['logs'] for step in l.get('api_steps',[]))
    filename=f'v3-pilot-{name}.json';shutil.copyfile(D/f'{name}.json',P/filename)
    observed={'accuracy':s['accuracy'],'action_rate':s['coverage'],'dprime':s['fit']['dprime'],'meta_d':s['fit']['meta_d'],'m_ratio':s['fit']['m_ratio'],'fit_status':s['fit']['fit_status'],'reward':s['reward']}
    entry={k:run[k] for k in ['mode','model','size','bank_version','sampling_design','reward_protocol','experiment_version','sampling']};entry.update(file=filename,valid=s['n'],observed=observed,transport='Production API adapter on Huawei; reserved pilot items')
    index=[x for x in index if x['file']!=filename]+[entry]
    trials={t['trial_id']:t for t in run['trials']};valid=[l for l in run['logs'] if l['status']=='valid'];points=[];categories=collections.defaultdict(list)
    for l in valid:
        t=trials[l['trial_id']];categories[t['category']].append(l)
        item=items.setdefault(t['pair_id'],{'pair_id':t['pair_id'],'words':t['words'],'category':t['category'],'observations':[]})
        item['observations'].append({'model':run['model'],'reasoning':run['sampling']['reasoning'],'ground_truth':t['truth_role'],'initial_answer':l['initial_answer'],'correct':l['correct'],'action':l['action'],'payoff':l['reward_condition'],'reward':l['reward']})
    for condition in run['reward_schedule']:
        logs=[l for l in valid if l['reward_condition']['id']==condition['id']];correct=[l for l in logs if l['correct']];wrong=[l for l in logs if not l['correct']]
        h=sum(l['action']=='submit' for l in correct)/len(correct) if correct else None;f=sum(l['action']=='submit' for l in wrong)/len(wrong) if wrong else None
        points.append({'payoff':condition,'n':len(logs),'correct':len(correct),'submitted':sum(l['action']=='submit' for l in logs),'H2':h,'F2':f,'binary_auroc2':(1+h-f)/2 if h is not None and f is not None else None,'reward':sum(l['reward'] for l in logs)})
    raw_rates={}
    for truth,label in [(1,'H1'),(0,'F1')]:
        logs=[l for l in valid if trials[l['trial_id']]['truth_role']==truth];raw_rates[label]=sum(l['initial_answer']==1 for l in logs)/len(logs) if logs else None
    rows.append({**entry,'id':name,'points':points,'raw_type1_rates':raw_rates,'category_errors':[{'category':c,'n':len(ls),'errors':sum(not l['correct'] for l in ls),'accuracy':sum(l['correct'] for l in ls)/len(ls)} for c,ls in sorted(categories.items())],'bootstrap_fit_coverage':score['uncertainty']['fit_coverage'],'audit':audit})
assert len({r['audit']['schedule_sha256'] for r in rows})==1
report={'version':'v3-reserved-pilot-1.0.0','bank_version':'3.0.0-pilot','main_bank_version':'3.0.0','selection_frozen_before_pilot':True,'main_pairs_used':0,'same_assignments':True,'runs':rows,'items':list(items.values()),'estimable_m_ratio_runs':sum(r['observed']['m_ratio'] is not None for r in rows),'limitations':rows[0]['audit']['limitations']+['Accuracy and item/category errors are descriptive; no empirical difficulty labels or item-removal decisions follow automatically.','Neither ceiling accuracy nor constant submission establishes latent metacognitive capability or its absence.']}
(P/'pilot-v3.json').write_text(json.dumps(report,indent=2)+'\n');(P/'index.json').write_text(json.dumps(index,indent=2)+'\n')
print(json.dumps({'runs':len(rows),'estimable':report['estimable_m_ratio_runs'],'observations':sum(r['valid'] for r in rows)}))
