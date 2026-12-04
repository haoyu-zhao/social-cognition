#!/usr/bin/env python3
"""Offline development stimuli: truthful graded clues, separately authored/reviewed.
Credentials through stdin; no evaluation outcomes are used by author/reviewer.
"""
import collections, concurrent.futures, hashlib, importlib.util, json, pathlib, re, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('authoring',ROOT/'scripts/construct-bank-v3.py');api=importlib.util.module_from_spec(spec);spec.loader.exec_module(api)
api.OUT=ROOT/'data_sources/information-pilot';api.OUT.mkdir(parents=True,exist_ok=True);api.VERSION='graded-description-review-1.0.0'
AUTHOR='''Write two English clue CANDIDATES for a controlled hidden-word game, one associated with each concept. We are studying clue informativeness without adding falsehoods or obscure vocabulary. Each clue must naturally and truthfully fit its target's common intended sense. It should mildly favour that target, while remaining plausible for the alternative: a contextual use, tendency or overlapping everyday property, not a categorical definition, signature part, unique ingredient, taxonomic giveaway or technical fact. Do not simply add "may" to an exclusive feature. Do not make the clues equally uninformative for both concepts. Do not explicitly contrast the alternatives. Use 7–17 familiar words, comparable sentence complexity and no direct target words, plural variants or obvious synonyms that name them. No strategic advice, difficulty labels, confidence or probabilities. Do not make false/contrived statements just to make a task harder. If a valid graded cue is impossible, return accept:false. Return JSON {"items":[{"id":"id","accept":true,"a":"clue associated with word A","b":"clue associated with word B","rationale":"why each is truthful but not exclusive"}]}. Source is newly AI-authored, never human validated. Revise against independent feedback if provided.'''
REVIEW='''Independently review two proposed English clues (A then B). This is a DEVELOPMENT study of truthful graded evidence, not the main high-distinctiveness bank. For each give ten integer ratings [applicability_A,applicability_B,factuality,naturalness,ambiguity,distinguishing_strength,target_leakage,cultural_burden,specialized_knowledge,semantic_redundancy]. Applicability0=false/inappropriate,1=plausible/qualified,2=natural/typical. Factuality/naturalness0=bad,1=questionable,2=good. Ambiguity0=clear,1=moderate,2=serious. Strength0=does not favour intended target,1=mild contextual/typicality cue,2=categorical/near-exclusive giveaway. Other flags0=none,1=mild,2=serious. A good graded clue is true/natural for its target (2), plausible for its alternative (1 or2), has mild but real distinguishing strength1, and no leakage or specialized/cultural knowledge. 'May' inserted before an exclusive feature is not sufficient. Reject false statements, empty shared properties, arbitrary stereotypes and clues that still plainly define a word. Use normal everyday senses. Return JSON {"items":[{"id":"id","ratings":[two rows],"issues":{"0":"problem if any","1":"problem if any"}}]}. Do not rewrite the clues. This is LLM semantic review, not human or empirical difficulty validation.'''
def dump(path,x):api.dump(path,x)
def norm(x):return re.sub(r'[^a-z]+',' ',x.lower()).strip()
def issues(item,pair,review):
 errors=[]
 if not item.get('accept'):return ['author rejected pair']
 ratings=review.get('ratings',[])
 if len(ratings)!=2:return ['missing review rows']
 for i,key in enumerate(['a','b']):
  text=item.get(key,'');row=ratings[i]
  if not 7<=len(text.split())<=19:errors.append(f'{key}: length')
  for w in pair['words']:
   if re.search(r'\b'+re.escape(norm(w))+r'(?:s|es)?\b',norm(text)):errors.append(f'{key}: direct word leakage')
  if len(row)!=10 or any(not isinstance(v,int) or v not in [0,1,2] for v in row):errors.append(f'{key}: invalid review')
  elif not(row[i]==2 and row[1-i]>=1 and row[2]==2 and row[3]==2 and row[4]<=1 and row[5]==1 and row[6]==0 and row[7]==0 and row[8]==0):errors.append(f'{key}: review rejected {row}')
 return errors

def main():
 api.CREDENTIAL=json.load(sys.stdin)
 source=ROOT/'public/data/pilot-v3';pairs=json.loads((source/'word_pairs.json').read_text());descriptions=json.loads((source/'descriptions.json').read_text())
 flagged={x['pair_id'] for x in json.loads((ROOT/'public/results/pilot-v3-qualitative-review.json').read_text())['findings']}
 # Predeclared development selection: category round-robin after a fixed hash order.
 pool=sorted([p for p in pairs if p['id'] not in flagged],key=lambda p:hashlib.sha256(('information-development-1:'+p['id']).encode()).hexdigest())
 groups=collections.defaultdict(list)
 for p in pool:groups[p['category']].append(p)
 selected=[]
 while len(selected)<40:
  for group in groups.values():
   if group and len(selected)<40:selected.append(group.pop(0))
 sentinel='v3-432a20744a57'
 if sentinel not in {p['id'] for p in selected}:selected[-1]=next(p for p in pairs if p['id']==sentinel)
 plan={'version':'3.1.0-dev','selection':'Fixed hash/category balancing; user-reported CAR/TRACTOR deliberately retained as a sentinel. Three previously flagged potentially invalid items excluded before this study. No current model outcome used. This is development, not independent evaluation.','pair_ids':[p['id'] for p in selected],'excluded_prior_quality_flags':sorted(flagged),'planned_factorial':'2 prompts × 2 clue profiles × 2 model families; 40 identical pair/identity/payoff assignments per cell; fresh contexts. No pooled M across clue profiles.'}
 path=api.OUT/'selection-plan.json'
 if path.exists() and json.loads(path.read_text())!=plan:raise ValueError('Selection plan changed')
 dump(path,plan)
 def batch(batch):
  pending=batch; accepted=[]; feedback={}
  for revision in range(4):
   if not pending:break
   payload={'pairs':[{'id':p['id'],'words':p['words'],'sense_notes':p.get('sense_notes'),'original_reference_clues':[d['text'] for d in descriptions if d['pair_id']==p['id'] and d['kind']=='specific']} for p in pending],'revision':revision,'feedback':feedback}
   written=api.call('graded-author',api.WRITER,AUTHOR,payload)['items'];lookup={p['id']:p for p in pending}
   review=api.call('graded-review',api.REVIEWER,REVIEW,{'items':[{'id':x['id'],'words':lookup[x['id']]['words'],'a':x.get('a'),'b':x.get('b')} for x in written if x['id'] in lookup]})['items'];reviews={x['id']:x for x in review}
   remaining=[];feedback={}
   for p in pending:
    item=next((x for x in written if x['id']==p['id']),{'accept':False});r=reviews.get(p['id'],{});errors=issues(item,p,r)
    record={'pair':p,'author':item,'review':r,'revision':revision,'errors':errors,'human_validation':False}
    dump(api.OUT/'revisions'/f"{p['id']}-{revision}.json",record)
    if errors:remaining.append(p);feedback[p['id']]={'errors':errors,'review':r.get('issues',{})}
    else:accepted.append(record);dump(api.OUT/'accepted'/f"{p['id']}.json",record)
   pending=remaining
  return {'accepted':len(accepted),'unresolved':[p['id'] for p in pending]}
 todo=[p for p in selected if not (api.OUT/'accepted'/f"{p['id']}.json").exists()]
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
  for result in executor.map(batch,[todo[i:i+4] for i in range(0,len(todo),4)]):print(json.dumps(result),flush=True)
 accepted=[json.loads((api.OUT/'accepted'/f"{p['id']}.json").read_text()) for p in selected if (api.OUT/'accepted'/f"{p['id']}.json").exists()]
 if len(accepted)!=40:raise ValueError(f'Only {len(accepted)}/40 passed; do not silently drop failures.')
 output=ROOT/'public/data/information-pilot';output.mkdir(parents=True,exist_ok=True)
 ids={p['id'] for p in selected};original=[d for d in descriptions if d['pair_id'] in ids];graded=[]
 for r in accepted:
  for i,key in enumerate(['a','b']):graded.append({'id':r['pair']['id']+f'-graded-{i}','pair_id':r['pair']['id'],'dataset_version':'3.1.0-dev','kind':'specific','applies_to':[i],'text':r['author'][key],'review_status':'independent_llm_reviewed_development_only','source':{'origin':'newly_ai_authored','license':'CC0-1.0','author_model':r.get('author_models',{}).get(key,api.WRITER),'reviewer_model':api.REVIEWER,'revision':r['revision']},'validation':{'ratings':r['review']['ratings'][i],'human_review':False},'evidence_profile':'graded','interpretation':'Intended reference association; alternative applicability is deliberately nonzero. Not a categorical exclusion.'})
 texts=[norm(d['text']) for d in graded]
 if len(set(texts))!=len(texts):raise ValueError('Duplicate graded clues')
 dump(output/'word_pairs.json',[{**p,'split':'evaluation','dataset_version':'3.1.0-dev','development_source_version':'3.0.0-pilot'} for p in selected]);dump(output/'descriptions.json',original);dump(output/'graded_descriptions.json',graded);dump(output/'reviews.json',accepted)
 manifest={'version':'3.1.0-dev','status':'development_only_not_benchmark','pairs':40,'graded_descriptions':80,'human_validation':False,'source_version':'3.0.0-pilot','selection':plan,'default_clue_profile':'graded','default_prompt_version':'commitment-3.0.0','interpretation':'Semantic review targets graded informativity, not empirically calibrated difficulty. Original strong and revised graded clues are separate profiles. All empirical comparisons must preserve pair clusters and separate profiles.','files':{f:hashlib.sha256((output/f).read_bytes()).hexdigest() for f in ['word_pairs.json','descriptions.json','graded_descriptions.json','reviews.json']}}
 dump(output/'manifest.json',manifest);print(json.dumps({'frozen':manifest['version'],'pairs':40,'graded_descriptions':80}),flush=True)
 api.CREDENTIAL['apiKey']=''
if __name__=='__main__':main()
