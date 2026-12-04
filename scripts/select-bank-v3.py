#!/usr/bin/env python3
"""Freeze quality-gated release selection BEFORE any v3 empirical model pilot.
Uses existing saved reviews only. Does not access task accuracy or action logs.
Requires networkx3.4.2 on the authoring host; the final rebuilder needs stdlib only.
"""
import collections,hashlib,importlib.util,json,pathlib,time
import networkx as nx
ROOT=pathlib.Path(__file__).resolve().parents[1];D=ROOT/'data_sources/v3'
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build-bank-v3.py');builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
def write(path,x):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
audits=[];flags=collections.defaultdict(list);reviewed=set()
for path in sorted((ROOT/'evidence').glob('v3-editorial-*.json')):
    report=json.loads(path.read_text());audits.append({'file':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
    for snapshot in report.get('snapshots',[]):
        current=D/'accepted'/f"{snapshot['pair_id']}.json"
        if current.exists() and hashlib.sha256(current.read_bytes()).hexdigest()==snapshot['sha256']:reviewed.add(snapshot['pair_id'])
    for finding in report.get('findings',[]):flags[finding['pair_id']].append(finding)
eligible=[];excluded=[];concept_pairs=set()
for path in sorted((D/'accepted').glob('*.json')):
    r=json.loads(path.read_text());p=r['candidate'];reasons=[]
    if p['id'] in flags:reasons.append('Unresolved editorial semantic finding; quarantined before freeze.')
    if any(builder.normalized(w) in ['soap','shampoo','coffee','tea'] for w in p['words']):reasons.append('Practice/protocol-demonstration concept excluded from scored pool.')
    if not builder.category(p):reasons.append('Semantic category lacks a recorded project taxonomy annotation.')
    if not r.get('accepted') or r.get('issues'):reasons.append('Quality gate not passed.')
    a,b=map(builder.concept,p['words'])
    if a==b:reasons.append('Conventional lexical aliases collapse to one concept.')
    key=tuple(sorted([a,b]))
    if key in concept_pairs:reasons.append('Duplicate unordered normalized concept pair (including recorded number/lexical variants).')
    if reasons:excluded.append({'pair_id':p['id'],'words':p['words'],'reasons':reasons});continue
    eligible.append(r);concept_pairs.add(key)
assert len(eligible)>=700,f'Only{len(eligible)} eligible items; need600main+100independentpilot. Continue authoring/review, do not duplicate.'
graph=nx.Graph();edge_map={}
for r in eligible:
    p=r['candidate'];a,b=map(builder.concept,p['words']);key=tuple(sorted([a,b]));edge_map[key]=r
    graph.add_edge(a,b,weight=10+(3 if p['id'] in reviewed else 0)+(2 if p.get('candidate_origin')=='retained_v2_external' else 0))
matched=nx.max_weight_matching(graph,maxcardinality=True,weight='weight');records=[edge_map[tuple(sorted(edge))] for edge in matched]
def stratified(records):
    groups=collections.defaultdict(list)
    for r in sorted(records,key=lambda r:hashlib.sha256(('mindfold-v3-freeze:'+r['candidate']['id']).encode()).hexdigest()):groups[builder.category(r['candidate'])].append(r)
    result=[]
    while any(groups.values()):
        for category in sorted(groups):
            if groups[category]:result.append(groups[category].pop(0))
    return result
def fill_pool(initial,available,target):
    chosen=list(initial[:target]);ids={r['candidate']['id'] for r in chosen}
    counts=collections.Counter(builder.concept(w) for r in chosen for w in r['candidate']['words'])
    remaining=stratified([r for r in available if r['candidate']['id'] not in ids])
    # Prefer new concepts when a fully disjoint matching is too small. Stable
    # category/hash order breaks ties; every item already passed quality gates.
    remaining.sort(key=lambda r:sum(counts[builder.concept(w)] for w in r['candidate']['words']))
    for r in remaining:
        if len(chosen)==target:break
        words=list(map(builder.concept,r['candidate']['words']))
        if all(counts[w]<2 for w in words):chosen.append(r);counts.update(words)
    assert len(chosen)==target,'Insufficient quality-gated candidates within pool reuse cap2; continue review.'
    return chosen
evaluation=fill_pool(stratified(records),eligible,600)
main_ids={r['candidate']['id'] for r in evaluation}
remaining=[r for r in eligible if r['candidate']['id'] not in main_ids]
pilot_graph=nx.Graph();pilot_edges={}
main_words={builder.concept(w) for r in evaluation for w in r['candidate']['words']}
for r in remaining:
    a,b=map(builder.concept,r['candidate']['words']);pilot_edges[tuple(sorted([a,b]))]=r
    pilot_graph.add_edge(a,b,weight=1+int(a not in main_words)+int(b not in main_words))
pilot_matching=nx.max_weight_matching(pilot_graph,maxcardinality=True,weight='weight')
pilot=fill_pool(stratified([pilot_edges[tuple(sorted(e))] for e in pilot_matching]),remaining,100)
main_concepts={builder.concept(w) for r in evaluation for w in r['candidate']['words']};pilot_concepts={builder.concept(w) for r in pilot for w in r['candidate']['words']}
selection={'algorithm':'networkx3.4.2 maximum-cardinality weighted matching prioritises600main concepts; separate matching selects100remaining pilot pairs; each pool capped reuse≤2 with new concepts preferred; category/hash tie order','frozen_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'eligible_pairs':len(eligible),'maximum_disjoint_matching':len(matched),'evaluation_pairs':600,'pilot_pairs':100,'pilot_policy':'100 reserved pairs for a prespecified two-family engineering/difficulty pilot; not mixed with600 untouched main evaluation pairs. No model outcomes enter selection.','pilot_shared_concepts_with_evaluation':sorted(main_concepts&pilot_concepts),'authoring_candidate_pool_sha256':hashlib.sha256((D/'candidate-pool.json').read_bytes()).hexdigest(),'editorial_audits':audits,'editorial_release_coverage':sum(r['candidate']['id'] in reviewed for r in evaluation)/600,'limitations':'Maximum matching prioritises diversity among already reviewed candidates; its edge weights are curation heuristics, not validated semantic quality or empirical difficulty scores. Lexical normalization does not remove every semantic dependency.'}
write(D/'release-items.json',{'selection':selection,'evaluation':evaluation,'pilot':pilot});write(D/'release-exclusions.json',excluded)
print(json.dumps({'selected':600,'reserved_pilot':100,'matching_size':len(matched),'main_word_forms':len({w for r in evaluation for w in r['candidate']['words']}),'pilot_shared_concepts':len(main_concepts&pilot_concepts),'quarantined':len(excluded)}))
