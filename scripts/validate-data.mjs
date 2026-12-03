import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(root, 'public/data');
const read = name => JSON.parse(readFileSync(resolve(dataDir, name), 'utf8'));
export function validateData(pairs, descriptions, manifest, verifyHashes = true) {
  const errors = [];
  const require = (condition, message) => { if (!condition) errors.push(message); };
  require(Array.isArray(pairs) && pairs.length >= 30, 'At least 30 word pairs are required.');
  require(Array.isArray(descriptions), 'Descriptions must be an array.');
  if (!Array.isArray(pairs) || !Array.isArray(descriptions)) return errors;
  const pairIds = new Set();
  const pairWords = new Set();
  const map = new Map();
  for (const p of pairs) {
    require(typeof p.id === 'string' && p.id.length > 0 && !pairIds.has(p.id), `Missing or duplicate pair id: ${p.id}`);
    pairIds.add(p.id);
    require(Array.isArray(p.words) && p.words.length === 2 && p.words.every(w => typeof w === 'string' && /^[A-Za-z]+$/.test(w)), `Invalid words: ${p.id}`);
    const words = (p.words || []).map(w => String(w).toLowerCase()).sort().join('/');
    require(!pairWords.has(words), `Duplicate pair: ${p.id}`);
    require(String(p.words?.[0]).toLowerCase() !== String(p.words?.[1]).toLowerCase(), `Identical words: ${p.id}`);
    pairWords.add(words);
    require(['calibration', 'test'].includes(p.split), `Invalid pair-level split: ${p.id}`);
    require(typeof p.category === 'string' && p.category.length > 0, `Missing category: ${p.id}`);
    require(typeof p.sense_notes === 'string' && p.sense_notes.length > 0, `Missing sense notes: ${p.id}`);
    require(p.provenance?.origin === 'independently_authored' && p.provenance?.license === 'CC0-1.0', `Invalid provenance: ${p.id}`);
    map.set(p.id, p);
  }
  const ids = new Set();
  const texts = new Set();
  for (const d of descriptions) {
    require(typeof d.id === 'string' && d.id.length > 0 && !ids.has(d.id), `Missing or duplicate description id: ${d.id}`);
    ids.add(d.id);
    const normalized = String(d.text || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    require(typeof d.text === 'string' && normalized.length > 12 && !texts.has(normalized), `Missing or duplicate description text: ${d.id}`);
    texts.add(normalized);
    require(map.has(d.pair_id), `Unknown pair for description: ${d.id}`);
    require(Array.isArray(d.applies_to) && d.applies_to.length >= 1 && d.applies_to.every(n => n === 0 || n === 1) && new Set(d.applies_to).size === d.applies_to.length, `Invalid applicability: ${d.id}`);
    require(['shared', 'specific'].includes(d.kind), `Invalid kind: ${d.id}`);
    require(d.kind === 'shared' ? d.applies_to?.length === 2 : d.applies_to?.length === 1, `Kind/applicability mismatch: ${d.id}`);
    require(d.review_status === 'author_reviewed_not_human_validated', `Unreviewed or unknown review status: ${d.id}`);
    require(d.source?.origin === 'independently_authored' && d.source?.license === 'CC0-1.0', `Invalid source: ${d.id}`);
    for (const word of map.get(d.pair_id)?.words || []) {
      require(!String(d.text).toLowerCase().includes(word.toLowerCase()), `Word/substring leakage (${word}): ${d.id}`);
    }
  }
  for (const p of pairs) {
    const ds = descriptions.filter(d => d.pair_id === p.id);
    require(ds.length >= 10, `Fewer than 10 descriptions: ${p.id}`);
    require(ds.filter(d => d.kind === 'shared').length >= 4, `Fewer than 4 shared descriptions: ${p.id}`);
    for (const wordIndex of [0, 1]) require(ds.filter(d => d.kind === 'specific' && Array.isArray(d.applies_to) && d.applies_to.includes(wordIndex)).length >= 3, `Fewer than 3 specific descriptions for word ${wordIndex}: ${p.id}`);
  }
  const counts = {
    pairs: pairs.length,
    descriptions: descriptions.length,
    shared: descriptions.filter(d => d.kind === 'shared').length,
    specific: descriptions.filter(d => d.kind === 'specific').length,
    calibration_pairs: pairs.filter(p => p.split === 'calibration').length,
    test_pairs: pairs.filter(p => p.split === 'test').length,
  };
  require(manifest?.license === 'CC0-1.0', 'Manifest license is missing or incorrect.');
  require(typeof manifest?.version === 'string' && typeof manifest?.protocol_version === 'string' && Number.isInteger(manifest?.seed), 'Manifest version, protocol version, or seed is missing.');
  for (const [key, value] of Object.entries(counts)) require(manifest?.counts?.[key] === value, `Manifest count mismatch: ${key}`);
  if (verifyHashes) for (const name of ['word_pairs.json', 'descriptions.json']) {
    const hash = createHash('sha256').update(readFileSync(resolve(dataDir, name))).digest('hex');
    require(hash === manifest?.sha256?.[name], `SHA-256 mismatch: ${name}`);
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pairs = read('word_pairs.json');
  const descriptions = read('descriptions.json');
  const manifest = read('manifest.json');
  const errors = validateData(pairs, descriptions, manifest);
  if (errors.length) {
    process.stderr.write(errors.join('\n') + '\n');
    process.exitCode = 1;
  } else {
    process.stdout.write(JSON.stringify({status: 'pass', ...manifest.counts, review_status: manifest.review_status, sha256: manifest.sha256}, null, 2) + '\n');
  }
}
