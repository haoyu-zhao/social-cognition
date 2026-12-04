import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { validateData, normalizedPair } from '../scripts/validate-data.mjs';
import pairs from '../public/data/legacy-v2/word_pairs.json';
import descriptions from '../public/data/legacy-v2/descriptions.json';
import manifest from '../public/data/legacy-v2/manifest.json';

describe('frozen bank v2: unique evaluation pairs and disclosed source provenance', () => {
  it('validates the entire bank, pinned source rows and actual file hashes', () => {
    expect(validateData(pairs, descriptions, manifest)).toEqual([]);
  });
  it('has 600 unique unordered pairs in one evaluation pool, with exactly ten descriptions each', () => {
    expect(pairs).toHaveLength(600);
    expect(new Set(pairs.map(p => normalizedPair(p.words))).size).toBe(600);
    expect(new Set(pairs.map(p => p.split))).toEqual(new Set(['evaluation']));
    expect(pairs.every(p => p.dataset_version === '2.0.0' && p.validation_status === 'ai_reviewed_not_human_validated')).toBe(true);
    expect(descriptions).toHaveLength(6000);
    for (const pair of pairs) {
      const ds = descriptions.filter(d => d.pair_id === pair.id);
      expect(ds.filter(d => d.kind === 'shared')).toHaveLength(4);
      for (const index of [0, 1]) expect(ds.filter(d => d.kind === 'specific' && d.applies_to.includes(index))).toHaveLength(3);
    }
  });
  it('discloses repeated concepts and clue templates without calling them independent items', () => {
    expect(manifest.counts.semantic_groups).toBe(40);
    expect(manifest.counts.concept_entries).toBe(240);
    expect(manifest.counts.unique_word_forms).toBe(237);
    expect(new Set(descriptions.map(d => d.text)).size).toBe(1026);
    expect(new Set(descriptions.map(d => d.source.template_id)).size).toBe(1026);
    expect(descriptions.filter(d => d.kind === 'shared' && d.source.template_id.includes(':shared-feature:'))).toHaveLength(538);
    expect(manifest.semantic_review.independent_human_validation).toBe(false);
    expect(manifest.calibration_status).toBe('not_empirically_calibrated');
    expect(manifest.dependence.note).toContain('not independence');
  });
  it('counts actual imported pairs separately from all newly authored clues', () => {
    const imported = pairs.filter(p => p.provenance.kind === 'external');
    expect(imported).toHaveLength(28);
    expect(pairs.filter(p => p.provenance.kind === 'authored')).toHaveLength(572);
    expect(imported.filter(p => p.provenance.sources?.some(s => s.source_id === 'ck-arena-hf'))).toHaveLength(20);
    expect(imported.filter(p => p.provenance.sources?.some(s => s.source_id === 'comet-paper'))).toHaveLength(10);
    expect(imported.filter(p => p.provenance.sources?.length === 2)).toHaveLength(2);
    expect(descriptions.every(d => d.source.origin === 'independently_authored' && d.source.license === 'CC0-1.0')).toBe(true);
  });
  it('rebuilds all three frozen files byte for byte without network access', () => {
    const folder = mkdtempSync(join(tmpdir(), 'mindfold-bank-v2-'));
    try {
      execFileSync('python3', ['scripts/build-bank-v2.py', '--output-dir', folder], { cwd: resolve('.'), stdio: 'pipe' });
      for (const name of ['word_pairs.json', 'descriptions.json', 'manifest.json']) {
        expect(readFileSync(join(folder, name), 'utf8')).toBe(readFileSync(resolve('public/data/legacy-v2', name), 'utf8'));
      }
    } finally { rmSync(folder, { recursive: true, force: true }); }
  });
  it('preserves the legacy 40-pair bank and its original content hashes', () => {
    const legacy = JSON.parse(readFileSync('public/data/legacy-v1/manifest.json', 'utf8'));
    expect(legacy.version).toBe('1.0.0');
    expect(legacy.counts.pairs).toBe(40);
    expect(legacy.counts.descriptions).toBe(400);
    for (const name of ['word_pairs.json', 'descriptions.json']) {
      const hash = createHash('sha256').update(readFileSync(`public/data/legacy-v1/${name}`)).digest('hex');
      expect(hash).toBe(legacy.sha256[name]);
    }
  });
});

describe('validator rejects corrupted, leaking or misleading bank records', () => {
  const mutations: [string, (p: typeof pairs, d: typeof descriptions, m: typeof manifest) => void][] = [
    ['missing pair ID', p => { p[0].id = ''; }],
    ['incorrect pair version', p => { p[0].dataset_version = '1.0.0'; }],
    ['incorrect pair review status', p => { p[0].validation_status = 'human_validated'; }],
    ['duplicate pair in reversed lowercase order', p => { p[1].words = [...p[0].words].reverse().map(w => w.toLowerCase()); }],
    ['duplicate description ID', (_p, d) => { d[1].id = d[0].id; }],
    ['duplicate clue within a pair', (_p, d) => { d[1].text = d[0].text; }],
    ['word substring leakage', (p, d) => { d[0].text = 'The word is ' + p[0].words[0]; }],
    ['invalid applicability', (_p, d) => { d[0].applies_to = [2]; }],
    ['unverified claim of human review', (_p, d) => { d[0].review_status = 'human_validated'; }],
    ['invented calibration split', p => { p[0].split = 'calibration'; }],
    ['wrong manifest count', (_p, _d, m) => { m.counts.pairs = 999; }],
    ['hidden shared-template reuse', (_p, d) => { d[0].source.template_id = 'undisclosed-copy'; }],
    ['external authorship claimed for a new clue', (_p, d) => { d[0].source.origin = 'external_pair_import'; }],
    ['source pair mismatch', p => { const x = p.find(p => p.provenance.sources?.length); if (x?.provenance.sources) x.provenance.sources[0].source_record.words = ['unrelated', 'objects']; }],
    ['invented external source hash', p => { const x = p.find(p => p.provenance.sources?.length); if (x?.provenance.sources) x.provenance.sources[0].source_record.sha256 = '0'.repeat(64); }],
    ['false calibration claim', (_p, _d, m) => { m.calibration_status = 'validated'; }],
  ];
  for (const [name, mutate] of mutations) it(name, () => {
    const p = structuredClone(pairs), d = structuredClone(descriptions), m = structuredClone(manifest);
    mutate(p, d, m);
    expect(validateData(p, d, m, false).length).toBeGreaterThan(0);
  });
});
