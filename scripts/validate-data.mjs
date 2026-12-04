import {validateV3} from './validate-v3.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(root, 'public/data');
const read = name => JSON.parse(readFileSync(resolve(dataDir, name), 'utf8'));
export const normalizedPair = words => words.map(w => String(w).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ')).sort().join('|');
const normalizedText = text => String(text || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hashFile = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const licensedSources = new Map(['ck-arena', 'comet-paper'].map(folder => {
  const source = JSON.parse(readFileSync(resolve(root, `data_sources/${folder}/external_pairs.json`), 'utf8'));
  return [source.source_id, source];
}));

/** Structural/provenance validation is distinct from the disclosed AI semantic review.
 * Repeated template text across different pairs is deliberate in bank v2 and must
 * have the same template_id. Duplicate clues within a pair are always rejected.
 */
export function validateData(pairs, descriptions, manifest, verifyHashes = true) {
  if (manifest?.version === '3.0.0') return validateV3(pairs, descriptions, manifest, verifyHashes);
  const errors = [];
  const require = (condition, message) => { if (!condition) errors.push(message); };
  require(Array.isArray(pairs) && pairs.length >= 600, 'At least 600 distinct evaluation pairs are required.');
  require(Array.isArray(descriptions), 'Descriptions must be an array.');
  if (!Array.isArray(pairs) || !Array.isArray(descriptions)) return errors;
  const pairIds = new Set(), pairKeys = new Set(), pairMap = new Map(), groupWords = new Map();
  for (const p of pairs) {
    if (!p || typeof p !== 'object') { require(false, 'Invalid pair record.'); continue; }
    require(typeof p.id === 'string' && p.id.length > 0 && !pairIds.has(p.id), `Missing or duplicate pair id: ${p.id}`);
    pairIds.add(p.id);
    const wordsValid = Array.isArray(p.words) && p.words.length === 2 && p.words.every(w => typeof w === 'string' && /^[A-Za-z]+(?:[ -][A-Za-z]+)*$/.test(w));
    require(wordsValid, `Invalid words: ${p.id}`);
    if (wordsValid) {
      const key = normalizedPair(p.words);
      require(!pairKeys.has(key), `Duplicate unordered pair: ${p.id}`);
      require(normalizedPair([p.words[0]]) !== normalizedPair([p.words[1]]), `Identical words: ${p.id}`);
      pairKeys.add(key);
      const words = groupWords.get(p.category) || new Set();
      p.words.forEach(w => words.add(w)); groupWords.set(p.category, words);
    }
    require(p.split === 'evaluation', `Active bank must use one evaluation pool: ${p.id}`);
    require(p.dataset_version === '2.0.0' && p.validation_status === 'ai_reviewed_not_human_validated', `Missing or incorrect pair version/review status: ${p.id}`);
    require(typeof p.category === 'string' && p.category.length > 0, `Missing category: ${p.id}`);
    require(typeof p.sense_notes === 'string' && p.sense_notes.length > 0, `Missing sense notes: ${p.id}`);
    const provenance = p.provenance;
    if (provenance?.origin === 'external_pair_import') {
      require(provenance.kind === 'external' && Array.isArray(provenance.sources) && provenance.sources.length > 0, `Missing external source: ${p.id}`);
      require(typeof provenance.source_url === 'string' && provenance.source_url.startsWith('https://'), `Missing external source URL: ${p.id}`);
      for (const source of provenance.sources || []) {
        require(['ck-arena-hf', 'comet-paper'].includes(source?.source_id), `Unknown licensed source: ${p.id}`);
        require(source?.license === (source?.source_id === 'ck-arena-hf' ? 'Apache-2.0' : 'CC-BY-4.0'), `Incorrect external license: ${p.id}`);
        const record = source?.source_record;
        require(typeof source?.revision === 'string' && typeof source?.source_url === 'string' && typeof source?.attribution === 'string' && source.attribution.length > 10, `Incomplete external attribution: ${p.id}`);
        require(typeof record?.sha256 === 'string' && /^[a-f0-9]{64}$/.test(record.sha256) && Number.isInteger(record?.row_index) && typeof record?.url === 'string', `Missing source row/hash: ${p.id}`);
        require(Array.isArray(record?.words) && wordsValid && normalizedPair(record.words) === normalizedPair(p.words), `Source pair does not match imported pair: ${p.id}`);
        const approvedSource = licensedSources.get(source?.source_id);
        const approvedPair = wordsValid ? approvedSource?.pairs.find(item => item.normalized_key === normalizedPair(p.words)) : null;
        require(source?.revision === approvedSource?.revision && source?.attribution === approvedSource?.attribution && approvedPair?.occurrences.some(item => JSON.stringify(item) === JSON.stringify(record)), `Source provenance does not match pinned source index: ${p.id}`);
      }
    } else {
      require(provenance?.origin === 'independently_authored' && provenance?.kind === 'authored' && provenance?.license === 'CC0-1.0', `Invalid authored provenance: ${p.id}`);
    }
    pairMap.set(p.id, p);
  }
  const ids = new Set(), pairTexts = new Map(), byPair = new Map(), templates = new Map(), textTemplates = new Map();
  for (const d of descriptions) {
    if (!d || typeof d !== 'object') { require(false, 'Invalid description record.'); continue; }
    require(typeof d.id === 'string' && d.id.length > 0 && !ids.has(d.id), `Missing or duplicate description id: ${d.id}`);
    ids.add(d.id);
    const text = normalizedText(d.text), seen = pairTexts.get(d.pair_id) || new Set();
    require(typeof d.text === 'string' && text.length > 12 && !seen.has(text), `Missing or duplicate clue within pair: ${d.id}`);
    seen.add(text); pairTexts.set(d.pair_id, seen);
    require(pairMap.has(d.pair_id), `Unknown pair for description: ${d.id}`);
    const list = byPair.get(d.pair_id) || []; list.push(d); byPair.set(d.pair_id, list);
    const validApplicability = Array.isArray(d.applies_to) && d.applies_to.length >= 1 && d.applies_to.every(n => n === 0 || n === 1) && new Set(d.applies_to).size === d.applies_to.length;
    require(validApplicability, `Invalid applicability: ${d.id}`);
    require(['shared', 'specific'].includes(d.kind), `Invalid kind: ${d.id}`);
    require(d.kind === 'shared' ? d.applies_to?.length === 2 : d.applies_to?.length === 1, `Kind/applicability mismatch: ${d.id}`);
    require(d.review_status === 'author_reviewed_not_human_validated', `Unsupported review claim: ${d.id}`);
    require(d.source?.origin === 'independently_authored' && d.source?.license === 'CC0-1.0', `Description source must remain independently authored CC0: ${d.id}`);
    require(d.source?.semantic_group === pairMap.get(d.pair_id)?.category, `Template category mismatch: ${d.id}`);
    const templateId = d.source?.template_id;
    require(typeof templateId === 'string' && templateId.length > 0, `Missing reuse template id: ${d.id}`);
    if (typeof templateId === 'string') {
      require(!templates.has(templateId) || templates.get(templateId) === text, `Template id has conflicting text: ${d.id}`);
      templates.set(templateId, text);
      require(!textTemplates.has(text) || textTemplates.get(text) === templateId, `Repeated text lacks consistent provenance: ${d.id}`);
      textTemplates.set(text, templateId);
    }
    for (const word of pairMap.get(d.pair_id)?.words || []) {
      require(!String(d.text).toLowerCase().includes(String(word).toLowerCase()), `Word/substring leakage (${word}): ${d.id}`);
    }
  }
  for (const p of pairs) {
    if (!p || typeof p !== 'object') continue;
    const ds = byPair.get(p.id) || [];
    require(ds.length === 10, `Expected exactly 10 descriptions: ${p.id}`);
    require(ds.filter(d => d.kind === 'shared').length === 4, `Expected exactly 4 shared descriptions: ${p.id}`);
    for (const index of [0, 1]) require(ds.filter(d => d.kind === 'specific' && Array.isArray(d.applies_to) && d.applies_to.includes(index)).length === 3, `Expected exactly 3 specific descriptions for word ${index}: ${p.id}`);
  }
  const imported = pairs.filter(p => p?.provenance?.origin === 'external_pair_import');
  const counts = {
    pairs: pairs.length, evaluation_pairs: pairs.filter(p => p?.split === 'evaluation').length,
    descriptions: descriptions.length, shared: descriptions.filter(d => d?.kind === 'shared').length,
    specific: descriptions.filter(d => d?.kind === 'specific').length,
    semantic_groups: groupWords.size, concept_entries: [...groupWords.values()].reduce((n, words) => n + words.size, 0),
    unique_word_forms: new Set(pairs.flatMap(p => Array.isArray(p?.words) ? p.words : [])).size,
    unique_description_texts: new Set(descriptions.map(d => d?.text)).size, authored_description_templates: templates.size,
    external_pairs: imported.length, independently_authored_pairs: pairs.length - imported.length,
    pairs_with_multiple_external_sources: imported.filter(p => (p.provenance.sources || []).length > 1).length,
    pair_specific_shared_descriptions: descriptions.filter(d => d?.kind === 'shared' && d.source?.template_id?.includes(':shared-feature:')).length,
  };
  require(manifest?.version === '2.0.0' && manifest?.pool === 'evaluation' && typeof manifest?.protocol_version === 'string' && Number.isInteger(manifest?.seed), 'Manifest version, evaluation pool, protocol version, or seed is incorrect.');
  require(manifest?.license === 'CC0-1.0 AND Apache-2.0 AND CC-BY-4.0', 'Manifest must disclose all bank licenses.');
  require(manifest?.semantic_review?.independent_human_validation === false && manifest?.calibration_status === 'not_empirically_calibrated', 'Manifest must disclose review/calibration limits.');
  for (const [key, value] of Object.entries(counts)) require(manifest?.counts?.[key] === value, `Manifest count mismatch: ${key}`);
  for (const sourceId of ['ck-arena-hf', 'comet-paper']) {
    const count = imported.filter(p => (p.provenance.sources || []).some(s => s.source_id === sourceId)).length;
    require(manifest?.counts?.external_source_counts?.[sourceId] === count, `Manifest source count mismatch: ${sourceId}`);
  }
  require(manifest?.counts?.specific_per_word === descriptions.filter(d => d?.kind === 'specific' && d.applies_to?.[0] === 0).length && manifest?.counts?.specific_per_word === descriptions.filter(d => d?.kind === 'specific' && d.applies_to?.[0] === 1).length, 'Specific description orientation counts differ.');
  if (verifyHashes) {
    for (const name of ['word_pairs.json', 'descriptions.json']) require(hashFile(resolve(dataDir, 'legacy-v2', name)) === manifest?.sha256?.[name], `SHA-256 mismatch: ${name}`);
    require(hashFile(resolve(root, 'scripts/build-bank-v2.py')) === manifest?.reproduction?.authoring_source_sha256, 'Authoring source SHA-256 mismatch.');
    for (const artifact of manifest?.source_artifacts || []) require(hashFile(resolve(dataDir, artifact.path)) === artifact.sha256, `Source notice/license SHA-256 mismatch: ${artifact.path}`);
    for (const source of manifest?.source_audit?.sources || []) {
      const folder = source.source_id === 'ck-arena-hf' ? 'ck-arena' : 'comet-paper';
      require(hashFile(resolve(root, `data_sources/${folder}/external_pairs.json`)) === source.external_pair_index_sha256, `External index SHA-256 mismatch: ${source.source_id}`);
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pairs = read('word_pairs.json'), descriptions = read('descriptions.json'), manifest = read('manifest.json');
  const errors = validateData(pairs, descriptions, manifest);
  if (errors.length) { process.stderr.write(errors.join('\n') + '\n'); process.exitCode = 1; }
  else process.stdout.write(JSON.stringify({status: 'pass', ...manifest.counts, review_status: manifest.review_status, sha256: manifest.sha256}, null, 2) + '\n');
}
