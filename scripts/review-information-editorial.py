#!/usr/bin/env python3
"""Independent review of explicitly recorded Codex editorial revisions."""
import importlib.util,json,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('pipeline',ROOT/'scripts/build-information-pilot.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p);p.api.CREDENTIAL=json.load(sys.stdin)
edits={
 'v3-b9a5e8d47e12':{'b':'People often arrive with a shopping list and leave carrying several bags.'},
 'v3-fef503392a08':{'a':'It can be used throughout the day to keep everyday activities on schedule.','b':'It can be kept close while someone repeats a short activity several times.'},
 'v3-6e2f52eb1496':{'a':'It may be scattered over a work surface to keep soft food from sticking.','b':'It is often measured in small spoonfuls while preparing food or drinks.'},
}
for pair_id,changes in edits.items():
 source=p.api.OUT/'revisions'/f'{pair_id}-3.json';r=json.loads(source.read_text());r['author'].update(changes);r['author']['rationale']+=' Explicit Codex editorial revision replaces rejected wording with an everyday use or contextual tendency, subject to independent review.'
 review=p.api.call('graded-editorial-review',p.api.REVIEWER,p.REVIEW,{'items':[{'id':pair_id,'words':r['pair']['words'],'a':r['author']['a'],'b':r['author']['b']}]})['items'][0]
 r.update({'review':review,'revision':5 if pair_id=='v3-6e2f52eb1496' else 4,'author_models':{k:'Codex AI editorial revision' for k in changes},'errors':p.issues(r['author'],r['pair'],review),'editorial_changes':changes,'human_validation':False})
 p.dump(p.api.OUT/'revisions'/f"{pair_id}-{r['revision']}-editorial.json",r)
 if not r['errors']:p.dump(p.api.OUT/'accepted'/f'{pair_id}.json',r)
 print(json.dumps({'pair_id':pair_id,'errors':r['errors']}),flush=True)
 if r['errors']:raise SystemExit(1)
p.api.CREDENTIAL['apiKey']=''
