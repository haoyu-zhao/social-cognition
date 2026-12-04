#!/usr/bin/env python3
"""Rebuild frozen v3 bytes from saved author/reviewer outcomes; no API or network.
Release selection is fixed before empirical pilot. See docs/DATASET_V3.md.
"""
import argparse,collections,hashlib,json,math,pathlib,re
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data_sources/v3'
def normalized(text):return re.sub(r'[^a-z0-9]+',' ',text.lower()).strip()
def pair_key(words):return '|'.join(sorted(normalized(w) for w in words))
CATEGORY_MAP=json.loads((SOURCE/'category-map.json').read_text())
def category(pair):
    return CATEGORY_MAP['source_pair_categories'].get(pair_key(pair['words'])) if pair['category']=='licensed-source-candidates' else CATEGORY_MAP['category_aliases'].get(pair['category'])
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def write(path,x):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
# Explicit familiar lexical variants only; no claim of an exhaustive semantic ontology.
ALIASES=[['sofa','couch'],['fridge','refrigerator'],['car','automobile'],['truck','lorry'],['eggplant','aubergine'],['zucchini','courgette'],['flashlight','torch'],['sneaker','trainer','sneakers','trainers'],['trousers','pants'],['candy','sweet'],['cookie','biscuit'],['pacifier','dummy'],['stroller','pushchair'],['garbage can','trash can','rubbish bin'],['trash bag','garbage bag'],['elevator','lift'],['faucet','tap'],['wrench','spanner'],['soccer ball','association football'],['popsicle','ice lolly'],['cotton candy','candy floss'],['adhesive bandage','band aid'],['eraser','rubber eraser'],['cell phone','mobile phone','cellphone'],['soda','soft drink'],['sweater','jumper'],['vest','waistcoat'],['zipper','zip'],['shopping cart','shopping trolley'],['rain boots','wellington boots'],['checkers','draughts'],['jigsaw','jigsaw puzzle']]
CANONICAL={normalized(w):normalized(group[0]) for group in ALIASES for w in group}
# Explicit conventional number variants observed in the candidate pool. Do not
# stem blindly: pants→pan, floss→fly, glasses→glass and marbles→marble change sense.
NUMBER_VARIANTS={w+'s':w for w in ['bead','boot','cymbal','dumpling','earring','flip-flop','globe','glove','high heel','hiking boot','lopper','mitten','nail clipper','noodle','nut','pancake','pea','pill','playing card','pretzel','sandal','slipper','sneaker','sock','stocking','sunflower seed','tablet','trekking pole','waffle']}
NUMBER_VARIANTS={normalized(k):normalized(v) for k,v in NUMBER_VARIANTS.items()}
def concept(word):
    word=NUMBER_VARIANTS.get(normalized(word),normalized(word))
    return CANONICAL.get(word,word)
def near_duplicates(texts,threshold=.8):
    """Exact token-set Jaccard screen using a shared global-order prefix index.
    Lexical screen only: neither low overlap nor paraphrase establishes semantic diversity.
    """
    unique=sorted(set(normalized(t) for t in texts));sets=[set(t.split()) for t in unique]
    freq=collections.Counter(w for tokens in sets for w in tokens);index=collections.defaultdict(list);pairs=[]
    for i,tokens in enumerate(sets):
        ordered=sorted(tokens,key=lambda w:(freq[w],w));prefix=ordered[:len(tokens)-math.ceil(threshold*len(tokens))+1]
        candidates={j for w in prefix for j in index[w]}
        for j in sorted(candidates):
            other=sets[j]
            if min(len(tokens),len(other))<threshold*max(len(tokens),len(other)):continue
            similarity=len(tokens&other)/len(tokens|other)
            if similarity>=threshold:pairs.append({'a':unique[j],'b':unique[i],'jaccard':round(similarity,6)})
        for w in prefix:index[w].append(i)
    affected={r[k] for r in pairs for k in ['a','b']}
    return {'method':'Exact token-set Jaccard ≥0.80 among distinct normalized texts; global-frequency prefix filtering','threshold':threshold,'near_duplicate_text_pairs':len(pairs),'affected_unique_texts':len(affected),'affected_records':sum(normalized(t) in affected for t in texts),'examples':pairs[:100]}
def sources():
    lookup=collections.defaultdict(list)
    for folder in ['ck-arena','comet-paper']:
        s=json.loads((ROOT/f'data_sources/{folder}/external_pairs.json').read_text())
        for p in s['pairs']:
            lookup[pair_key(p['words'])].append({'source_id':s['source_id'],'license':s['license'],'revision':s['revision'],'source_url':s['source_url'],'attribution':s['attribution'],'source_record':p['occurrences'][0]})
    return lookup
def build(records,directory,version,pool,selection):
    lookup=sources();pairs=[];descriptions=[];reviews=[]
    for record in records:
        p=record['candidate'];author=record['author'];review=record['review'];pid=p['id'];external=lookup.get(pair_key(p['words']),[])
        assert record['accepted'] and not record['issues'] and record['human_validation'] is False
        origin={'origin':'external_pair_import','kind':'external','source_url':external[0]['source_url'],'license':' AND '.join(sorted(set(s['license'] for s in external))),'sources':external} if external else {'origin':'independently_authored','kind':'authored','license':'CC0-1.0','author':p.get('candidate_origin','AI author')}
        provenance={**origin,'candidate_origin':p.get('candidate_origin'),'pair_selection':'Quality-gated candidate graph; matching prioritises concept disjointness, never exhaustive category combinations.','description_origin':'All fourteen descriptions independently AI-authored for this specific pair; never copied from semantic norms.'}
        pair={'id':pid,'dataset_version':version,'validation_status':'independent_llm_reviewed_not_human_validated','words':p['words'],'concept_ids':[concept(w) for w in p['words']],'category':category(p),'original_candidate_category':p['category'],'split':pool,'sense_notes':p['sense_notes'],'provenance':provenance,'reported_synonyms':p.get('synonyms',[[],[]]),'review_record':f'reviews.json#{pid}'};assert pair['category'];pairs.append(pair)
        texts=author['shared']+author['a']+author['b'];assert len(texts)==14
        for i,text in enumerate(texts):
            did=f'{pid}-{i:02}';applies=[0,1] if i<6 else [0] if i<10 else [1]
            descriptions.append({'id':did,'pair_id':pid,'dataset_version':version,'kind':'shared' if i<6 else 'specific','applies_to':applies,'text':text,'review_status':'independent_llm_reviewed_not_human_validated','source':{'origin':'independently_authored','license':'CC0-1.0','author_model':record['author_model'],'reviewer_model':record['reviewer_model'],'pair_context_id':pid,'revision':record['revision'],'release_record_sha256':hashlib.sha256(json.dumps(record,sort_keys=True).encode()).hexdigest()},'validation':{'automated':'passed','llm_ratings':review['ratings'][i],'human_review':False}})
        reviews.append(record)
    words=collections.Counter(normalized(w) for p in pairs for w in p['words']);concepts=collections.Counter(c for p in pairs for c in p['concept_ids']);texts=[d['text'] for d in descriptions];normalized_texts=collections.Counter(map(normalized,texts));cats=collections.Counter(p['category'] for p in pairs);n=len(pairs)
    counts={'pairs':n,'evaluation_pairs':n if pool=='evaluation' else 0,'pilot_pairs':n if pool=='pilot' else 0,'descriptions':len(descriptions),'shared':6*n,'specific':8*n,'specific_per_word':4*n,'semantic_groups':len(cats),'concept_entries':2*n,'unique_word_forms':len(words),'unique_normalized_concepts':len(concepts),'unique_description_texts':len(set(texts)),'unique_normalized_description_texts':len(normalized_texts),'external_pairs':sum(p['provenance']['kind']=='external' for p in pairs),'external_source_counts':{sid:sum(any(s['source_id']==sid for s in p['provenance'].get('sources',[])) for p in pairs) for sid in ['ck-arena-hf','comet-paper']},'pairs_with_multiple_external_sources':sum(len(p['provenance'].get('sources',[]))>1 for p in pairs)};counts['independently_authored_pairs']=n-counts['external_pairs']
    report={'version':version,'counts':counts,'concept_reuse_distribution':dict(sorted(collections.Counter(concepts.values()).items())),'maximum_occurrences_per_concept':max(concepts.values()),'reused_concepts':{k:v for k,v in concepts.items() if v>1},'word_form_reuse_distribution':dict(sorted(collections.Counter(words.values()).items())),'category_distribution':dict(sorted(cats.items())),'pair_license_distribution':dict(collections.Counter(p['provenance']['license'] for p in pairs)),'pair_source_distribution':dict(collections.Counter(p['provenance']['kind'] for p in pairs)),'exact_duplicate_record_rate':(len(texts)-len(set(texts)))/len(texts),'normalized_duplicate_record_rate':(len(texts)-len(normalized_texts))/len(texts),'near_duplicates':near_duplicates(texts),'description_word_count':dict(sorted(collections.Counter(len(re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?",t)) for t in texts).items())),'review':{'automated_coverage':1,'independent_llm_description_coverage':1,'human_review_coverage':0,'revised_pairs':sum(r['revision']>0 for r in records),'reviewer_models':sorted(set(r['reviewer_model'] for r in records)),'author_models':sorted(set(r['author_model'] for r in records))},'limitations':['LLM review is fallible and is not human participant validation.','Lexical uniqueness and low near-duplicate rates do not establish semantic or statistical independence.','The concept normalisation table covers named lexical variants, not all synonymous or overlapping concepts.','No empirical task difficulty labels are inferred from lexical similarity.']}
    for filename,obj in [('word_pairs.json',pairs),('descriptions.json',descriptions),('reviews.json',reviews),('diagnostics.json',report)]:write(directory/filename,obj)
    manifest={'version':version,'seed':20261204,'created_at':selection['frozen_at'],'protocol_version':'ua-1.0.0','sampling_design_version':'ua-sampling-3.0.0','pool':pool,'counts':counts,'sha256':{name:sha(directory/name) for name in ['word_pairs.json','descriptions.json','reviews.json','diagnostics.json']},'license':'CC0-1.0 AND Apache-2.0 AND CC-BY-4.0','review_status':'independent_llm_reviewed_not_human_validated','calibration_status':'not_empirically_calibrated','semantic_review':{'independent_human_validation':False,'description_review_coverage':1,'reviewer_models':report['review']['reviewer_models'],'author_models':report['review']['author_models'],'rating_fields':['applicability_A','applicability_B','factuality','naturalness','ambiguity','distinguishing_strength','target_leakage','cultural_burden','specialized_knowledge','semantic_redundancy'],'thresholds':'shared applicability2/2; specific target2,alternative≤1,strength2; factuality/naturalness2; all other risks0 except minor related-facet redundancy≤1; paraphrase/serious redundancy2 rejected','limitations':'Independent model-family review, not independent human judgement or empirical psychometric validation.'},'dependence':{'note':'Unique pair IDs are not independence. Semantic category, feature and concept overlap remain possible; see diagnostics.json.','concept_reuse':report['concept_reuse_distribution'],'maximum_occurrences_per_concept':report['maximum_occurrences_per_concept']},'selection':selection,'provenance':'Pair-specific AI-authored descriptions. Exact licensed source pair matches retain pinned row provenance. CSLB, McRae and SWOW are research references only; no restricted property/association data are imported.','reproduction':{'command':'python3 scripts/build-bank-v3.py','release_items_sha256':sha(SOURCE/'release-items.json'),'authoring_source_sha256':sha(pathlib.Path(__file__)),'category_map_sha256':sha(SOURCE/'category-map.json')},'legacy':{'directory':'legacy-v2','version':'2.0.0','note':'Bank2.0.0 and all historical results preserved unchanged.'}}
    write(directory/'manifest.json',manifest)
    return report
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--output-dir',type=pathlib.Path,default=ROOT/'public/data');args=parser.parse_args()
    release=json.loads((SOURCE/'release-items.json').read_text())
    report=build(release['evaluation'],args.output_dir,'3.0.0','evaluation',release['selection'])
    if release.get('pilot'):build(release['pilot'],args.output_dir/'pilot-v3','3.0.0-pilot','pilot',release['selection'])
    write(args.output_dir/'concept-normalization.json',{'version':'lexical-aliases-1.0.0','groups':ALIASES,'number_variants':NUMBER_VARIANTS,'scope':'Explicit familiar lexical and number variants only; not a validated ontology. Broader semantic overlap is not collapsed; ambiguous number changes such as marble/marbles are not silently merged.'})
    print(json.dumps(report['counts']))
