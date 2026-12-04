import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const normalize=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
export function validateV3(pairs,descriptions,manifest,verifyHashes=true){
 const errors=[],check=(v,m)=>{if(!v)errors.push(m);};
 check(Array.isArray(pairs)&&pairs.length===600,'v3 requires exactly600 evaluation pairs.');
 check(Array.isArray(descriptions)&&descriptions.length===8400,'v3 requires8400 description records.');
 if(!Array.isArray(pairs)||!Array.isArray(descriptions))return errors;
 const ids=new Set(),keys=new Set(),conceptKeys=new Set(),map=new Map(),concepts=new Map();
 for(const p of pairs){
  check(p.id&&!ids.has(p.id),`Duplicate/missing pairID:${p.id}`);ids.add(p.id);map.set(p.id,p);
  const valid=Array.isArray(p.words)&&p.words.length===2&&p.words.every(w=>typeof w==='string'&&/^[A-Za-z]+(?:[ -][A-Za-z]+)*$/.test(w));check(valid,`Invalid words:${p.id}`);
  const k=valid?p.words.map(normalize).sort().join('|'):'';check(k&&!keys.has(k)&&normalize(p.words[0])!==normalize(p.words[1]),`Duplicate unordered pair:${p.id}`);keys.add(k);
  check(p.dataset_version==='3.0.0'&&p.split==='evaluation',`Wrong version/split:${p.id}`);
  check(p.validation_status==='independent_llm_reviewed_not_human_validated',`Incorrect review claim:${p.id}`);
  check(typeof p.category==='string'&&p.category.length>0&&p.category!=='licensed-source-candidates',`Missing semantic category:${p.id}`);
  check(typeof p.sense_notes==='string'&&p.sense_notes.length>0,`Missing senses:${p.id}`);
  check(Array.isArray(p.concept_ids)&&p.concept_ids.length===2&&p.concept_ids[0]!==p.concept_ids[1],`Invalid normalized concepts:${p.id}`);
  const conceptKey=[...(p.concept_ids??[])].sort().join('|');check(!conceptKeys.has(conceptKey),`Duplicate normalized unordered concept pair:${p.id}`);conceptKeys.add(conceptKey);
  for(const c of p.concept_ids??[])concepts.set(c,(concepts.get(c)??0)+1);
  const provenance=p.provenance;
  if(provenance?.kind==='external'){
   check(provenance.origin==='external_pair_import'&&provenance.sources?.length>0,`Missing external record:${p.id}`);
   for(const source of provenance.sources??[]){
    const folder=source.source_id==='ck-arena-hf'?'ck-arena':source.source_id==='comet-paper'?'comet-paper':null;
    check(folder,`Unknown source:${p.id}`);if(!folder)continue;
    const approved=JSON.parse(readFileSync(`data_sources/${folder}/external_pairs.json`,'utf8'));
    const entry=approved.pairs.find(x=>x.words.map(normalize).sort().join('|')===k);
    check(source.license===approved.license&&source.revision===approved.revision&&source.attribution===approved.attribution&&entry?.occurrences.some(x=>JSON.stringify(x)===JSON.stringify(source.source_record)),`Provenance mismatch:${p.id}`);
   }
  }else check(provenance?.origin==='independently_authored'&&provenance?.kind==='authored'&&provenance?.license==='CC0-1.0',`Incorrect authored provenance:${p.id}`);
 }
 const dids=new Set(),counts=new Map(),texts=new Set(),normalizedTexts=new Set();
 for(const d of descriptions){
  check(d.id&&!dids.has(d.id),`Duplicate descriptionID:${d.id}`);dids.add(d.id);const p=map.get(d.pair_id);check(p,`Unknown pair:${d.id}`);
  const ds=counts.get(d.pair_id)??[];ds.push(d);counts.set(d.pair_id,ds);texts.add(d.text);normalizedTexts.add(normalize(d.text));
  check(typeof d.text==='string'&&(d.text.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)??[]).length>=5&&(d.text.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)??[]).length<=19,`Invalid clue length:${d.id}`);
  const expected=d.kind==='shared'?[0,1]:d.applies_to?.[0]===0?[0]:[1];check(['shared','specific'].includes(d.kind)&&JSON.stringify(d.applies_to)===JSON.stringify(expected),`Incorrect applicability:${d.id}`);
  for(const w of p?.words??[])check(!new RegExp(`\\b${normalize(w)}(?:s|es)?\\b`).test(normalize(d.text)),`Target leakage:${d.id}`);
  check(d.dataset_version==='3.0.0'&&d.review_status==='independent_llm_reviewed_not_human_validated'&&d.validation?.human_review===false&&d.validation?.automated==='passed',`Unsupported validation claim:${d.id}`);
  check(d.source?.origin==='independently_authored'&&d.source?.license==='CC0-1.0'&&d.source?.pair_context_id===d.pair_id&&d.source?.author_model!==d.source?.reviewer_model,`Invalid authorship/independence:${d.id}`);
  const r=d.validation?.llm_ratings;
  if(!Array.isArray(r)||r.length!==10||!r.every(n=>Number.isInteger(n)&&n>=0&&n<=2)){check(false,`Missing full independent review:${d.id}`);continue;}
  const [a,b,f,n,amb,dist,leak,cult,special,redundancy]=r;
  check(d.kind==='shared'?a===2&&b===2:((d.applies_to[0]===0?a===2&&b<=1:b===2&&a<=1)&&dist===2),`LLM applicability gate failed:${d.id}`);
  check(f===2&&n===2&&amb===0&&leak===0&&cult===0&&special===0&&redundancy<=1,`LLM quality gate failed:${d.id}`);
 }
 for(const p of pairs){const ds=counts.get(p.id)??[];check(ds.length===14&&ds.filter(d=>d.kind==='shared').length===6&&[0,1].every(i=>ds.filter(d=>d.kind==='specific'&&d.applies_to[0]===i).length===4),`Expected6/4/4:${p.id}`);check(new Set(ds.map(d=>normalize(d.text))).size===14,`Duplicate clue within pair:${p.id}`);}
 const actual={pairs:pairs.length,evaluation_pairs:pairs.length,descriptions:descriptions.length,shared:descriptions.filter(d=>d.kind==='shared').length,specific:descriptions.filter(d=>d.kind==='specific').length,unique_word_forms:new Set(pairs.flatMap(p=>p.words.map(normalize))).size,unique_normalized_concepts:concepts.size,unique_description_texts:texts.size,unique_normalized_description_texts:normalizedTexts.size,semantic_groups:new Set(pairs.map(p=>p.category)).size,external_pairs:pairs.filter(p=>p.provenance.kind==='external').length};
 for(const [k,v] of Object.entries(actual))check(manifest.counts?.[k]===v,`Manifest mismatch:${k}`);
 check(normalizedTexts.size/descriptions.length>=.95,'Excessive exact description duplication.');check(Math.max(...concepts.values())<=2,'Concept reuse exceeds disclosed release cap2.');
 check(manifest.semantic_review?.independent_human_validation===false&&manifest.calibration_status==='not_empirically_calibrated','Unsupported human/calibration claim.');
 if(verifyHashes){for(const [file,digest] of Object.entries(manifest.sha256??{}))check(hash('public/data/'+file)===digest,`Hash mismatch:${file}`);check(hash('data_sources/v3/release-items.json')===manifest.reproduction?.release_items_sha256,'Release input hash mismatch.');check(hash('scripts/build-bank-v3.py')===manifest.reproduction?.authoring_source_sha256,'Rebuilder hash mismatch.');}
 return errors;
}
