#!/usr/bin/env python3
"""Compact, deterministic archival of executed curation evidence; never regenerate text."""
import collections,gzip,hashlib,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1];D=ROOT/'data_sources/v3'
def write(path,x):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def archive(name,paths):
    target=D/name
    with target.open('wb') as raw:
        with gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as stream:
            for path in sorted(paths):
                stream.write((json.dumps({'path':str(path.relative_to(D)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'record':json.loads(path.read_text())},ensure_ascii=False,separators=(',',':'))+'\n').encode())
    return {'file':name,'records':len(paths),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
archives=[archive('author-review-calls.jsonl.gz',list((D/'calls').glob('*.json'))),archive('revision-history.jsonl.gz',list((D/'items').glob('*.json'))),archive('raw-responses.jsonl.gz',list((D/'responses').glob('*.json'))),archive('request-errors.jsonl.gz',list((D/'errors').glob('*.json')))]
release=json.loads((D/'release-items.json').read_text());records=release['evaluation']+release['pilot'];selected={r['candidate']['id'] for r in records}
editorial=[];flags=[];inspected=set();matching_snapshots=set()
release_hashes={r['candidate']['id']:hashlib.sha256((json.dumps(r,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest() for r in records}
for p in sorted((ROOT/'evidence').glob('v3-editorial-*.json')):
    r=json.loads(p.read_text());inspected.update(r.get('reviewed_pair_ids',[]));flags.extend(r.get('findings',[]));editorial.append({'file':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'reviewed_pairs':len(r.get('reviewed_pair_ids',[])),'findings':len(r.get('findings',[]))})
    matching_snapshots.update(s['pair_id'] for s in r.get('snapshots',[]) if release_hashes.get(s['pair_id'])==s['sha256'])
assert not selected&{f['pair_id'] for f in flags},'Unresolved editorial finding selected.'
report={'version':'3.0.0','archives':archives,'review_dimensions':['applicability_A','applicability_B','factuality','naturalness','ambiguity','distinguishing_strength','target_leakage','cultural_burden','specialized_knowledge','semantic_redundancy'],'selected_pairs':len(records),'selected_description_records':14*len(records),'independent_model_reviewed_descriptions':14*len(records),'human_reviewed_descriptions':0,'additional_ai_editorial':{'unique_pairs_inspected':len(inspected),'findings':len(flags),'release_pairs_inspected':len(matching_snapshots),'released_snapshot_hash_match_required':True,'unresolved_flagged_pairs_in_release':0,'reports':editorial},'author_reviewer_cohorts':dict(collections.Counter(r['author_model']+' → '+r['reviewer_model'] for r in records)),'revision_distribution':dict(sorted(collections.Counter(r['revision'] for r in records).items())),'repair_pass_pairs':sum(bool(r['candidate'].get('repair_source')) for r in records),'limitations':['Every released description has independent model-family ratings; these ratings can be wrong.','Additional editorial review is AI-only, with its actual coverage reported separately. Findings include redundancy, sense ambiguity and factuality; not all findings are factual errors.','Neither authors nor reviewers are human participants. No psychometric validation is inferred from review agreement.','Not all early failed malformed outputs retained raw content; their error hashes are preserved. Later calls archive raw content before parsing.','Model/provider routing was recorded where reported, not pinned or independently authenticated.'],'rebuild':'python3 scripts/build-bank-v3.py; requires frozen release-items.json, not API credentials or the generation cache.'}
write(D/'review-report.json',report);write(ROOT/'public/data/review-report.json',report)
print(json.dumps({'archives':archives,'selected_pairs':len(records),'editorial_coverage':len(matching_snapshots)/len(records)}))
