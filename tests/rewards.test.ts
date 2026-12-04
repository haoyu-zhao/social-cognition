import { describe, it, expect } from 'vitest';
import { assignRewardSchedule, DEFAULT_RISKS, validateRewardConditions, type RewardCondition } from '../src/core/rewards';
import { generateTrials } from '../src/core/protocol';
import type { Bank, Trial } from '../src/core/types';
import pairs from '../public/data/word_pairs.json';
import descriptions from '../public/data/descriptions.json';
import manifest from '../public/data/manifest.json';
import v2Pairs from '../public/data/legacy-v2/word_pairs.json';
import v2Descriptions from '../public/data/legacy-v2/descriptions.json';
import v2Manifest from '../public/data/legacy-v2/manifest.json';
const bank = { pairs, descriptions, manifest } as unknown as Bank;
const pairMap = new Map(bank.pairs.map(pair => [pair.id, pair]));
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

function countsFor(trials: Trial[], seed: string, risks: RewardCondition[] = DEFAULT_RISKS) {
  const schedule = assignRewardSchedule(trials, bank, seed, risks);
  const counts = new Map<string, number[]>();
  schedule.forEach((assignment, index) => {
    expect(assignment.trial_id).toBe(trials[index].trial_id);
    const t = trials[index], r = risks.findIndex(risk => risk.id === assignment.condition.id);
    for (const key of ['all', `role:${t.truth_role}`, `category:${pairMap.get(t.pair_id)!.category}`]) {
      const row = counts.get(key) || Array<number>(risks.length).fill(0);
      row[r]++; counts.set(key, row);
    }
  });
  return { schedule, counts };
}

describe('preassigned reward schedule', () => {
  it('retains the original v2 full-bank category allocations',()=>{
    const archived={pairs:v2Pairs,descriptions:v2Descriptions,manifest:v2Manifest} as unknown as Bank;
    const trials=generateTrials(archived,'meta',600,'rewards-trials-600'),schedule=assignRewardSchedule(trials,archived,'allocation-A');
    for(const category of new Set(archived.pairs.map(p=>p.category))){const ids=new Set(archived.pairs.filter(p=>p.category===category).map(p=>p.id));expect(DEFAULT_RISKS.map(r=>schedule.filter((a,i)=>ids.has(trials[i].pair_id)&&a.condition.id===r.id).length)).toEqual([3,3,3,3,3]);}
  });
  it('has the five agreed correct, incorrect and opt-out rewards', () => {
    expect(DEFAULT_RISKS).toEqual([[27, -3], [15, -15], [10, -20], [6, -24], [1, -29]].map(([correct, incorrect], i) => ({ id: `P${i + 1}`, correct, incorrect, withhold: 0 })));
    expect(DEFAULT_RISKS.every(r => r.correct - r.incorrect === 30 && r.withhold === 0)).toBe(true);
  });
  for (const n of [24, 100, 240, 600]) it(`${n} trials: exact marginal/category balance, identity balance and deterministic allocation`, () => {
    const trials = generateTrials(bank, 'meta', n, `rewards-trials-${n}`);
    for (const seed of ['allocation-A', 'allocation-B', 'allocation-C']) {
      const { schedule, counts } = countsFor(trials, seed);
      expect(schedule).toHaveLength(n);
      expect(schedule).toEqual(assignRewardSchedule(trials, bank, seed));
      for (const row of counts.values()) expect(spread(row)).toBeLessThanOrEqual(1);
      for (let r = 0; r < DEFAULT_RISKS.length; r++) expect(Math.abs(counts.get('role:0')![r] - counts.get('role:1')![r])).toBeLessThanOrEqual(1);
      if (n === 600) {
        expect(counts.get('all')).toEqual([120, 120, 120, 120, 120]);
        expect(counts.get('role:0')).toEqual([60, 60, 60, 60, 60]);
        expect(counts.get('role:1')).toEqual([60, 60, 60, 60, 60]);
        for (const [key, row] of counts) if (key.startsWith('category:')) {
          const categorySize=trials.filter(t=>bank.pairs.find(p=>p.id===t.pair_id)?.category===key.slice('category:'.length)).length;
          expect(row.reduce((sum,n)=>sum+n,0)).toBe(categorySize);
          expect(row.every(n=>n===Math.floor(categorySize/5)||n===Math.ceil(categorySize/5))).toBe(true);
        }
      }
    }
  });
  it('changes with the seed and does not put conditions into sequential blocks', () => {
    const trials = generateTrials(bank, 'meta', 600, 'interleaving');
    const a = assignRewardSchedule(trials, bank, 'a'), b = assignRewardSchedule(trials, bank, 'b');
    expect(a).not.toEqual(b);
    const transitions = a.slice(1).filter((row, i) => row.condition.id !== a[i].condition.id).length;
    expect(transitions).toBeGreaterThan(250);
    for (let i = 0; i < a.length; i += 50) expect(new Set(a.slice(i, i + 50).map(row => row.condition.id)).size).toBe(5);
  });
  it('assigns by trial ID independently of input presentation order and risk-list order', () => {
    const trials = generateTrials(bank, 'meta', 100, 'order');
    const a = assignRewardSchedule(trials, bank, 'stable');
    const b = assignRewardSchedule([...trials].reverse(), bank, 'stable', [...DEFAULT_RISKS].reverse());
    expect([...b].reverse()).toEqual(a);
  });
  it('never mutates trials, source data or configuration and returns independent reward copies', () => {
    const trials = generateTrials(bank, 'meta', 24, 'immutable'), before = JSON.stringify(trials);
    const risks = structuredClone(DEFAULT_RISKS), riskBefore = JSON.stringify(risks);
    const schedule = assignRewardSchedule(trials, bank, 'immutable', risks);
    expect(JSON.stringify(trials)).toBe(before); expect(JSON.stringify(risks)).toBe(riskBefore);
    schedule[0].condition.correct = 999;
    expect(JSON.stringify(risks)).toBe(riskBefore);
    expect(schedule.slice(1).every(row => row.condition.correct === risks.find(r => r.id === row.condition.id)!.correct)).toBe(true);
  });
  it('does not condition allocation on previous answers, actions, performance or reward magnitude', () => {
    const trials = generateTrials(bank, 'meta', 100, 'nonadaptive');
    const a = assignRewardSchedule(trials, bank, 'fixed');
    const augmented = trials.map((t, i) => ({ ...t, initial_answer: i % 2, action: 'submit', correct: true, latency_ms: 0, previous_score: 500 }));
    expect(assignRewardSchedule(augmented, bank, 'fixed')).toEqual(a);
    const changedAmounts = DEFAULT_RISKS.map(r => ({ ...r, correct: r.correct * 2, incorrect: r.incorrect * 2 }));
    expect(assignRewardSchedule(trials, bank, 'fixed', changedAmounts).map(x => x.condition.id)).toEqual(a.map(x => x.condition.id));
  });
  it('supports 1–10 conditions and highly uneven/small category and role groups', () => {
    for (let k = 1; k <= 10; k++) for (const n of [1, 7, 19, 53, 101]) {
      const risks = Array.from({ length: k }, (_, i) => ({ id: `custom-${i}`, correct: 29 - i, incorrect: -1 - i, withhold: 0 }));
      const trials = Array.from({ length: n }, (_, i) => ({ trial_id: `t-${i}`, pair_id: bank.pairs[(i * i + i * 17) % 600].id, truth_role: i % 7 < 2 ? 0 : 1 })) as Trial[];
      const { counts } = countsFor(trials, `uneven-${k}-${n}`, risks);
      for (const row of counts.values()) expect(spread(row)).toBeLessThanOrEqual(1);
    }
    expect(assignRewardSchedule([], bank, 'empty')).toEqual([]);
  });
});

describe('reward configuration and schedule validation', () => {
  it('accepts a constant positive payoff range and defaults an omitted opt-out reward to zero', () => {
    expect(validateRewardConditions([{ id: ' custom ', correct: 5.5, incorrect: -3.2, withhold: 0 }])).toEqual([{ id: 'custom', correct: 5.5, incorrect: -3.2, withhold: 0 }]);
    expect(validateRewardConditions([{ id: 'implicit-zero', correct: 10, incorrect: -1 } as RewardCondition])[0].withhold).toBe(0);
  });
  const invalidConfigurations: RewardCondition[][] = [
    [], Array.from({ length: 11 }, (_, i) => ({ ...DEFAULT_RISKS[0], id: String(i) })),
    [{ ...DEFAULT_RISKS[0], id: '' }], [{ ...DEFAULT_RISKS[0] }, { ...DEFAULT_RISKS[0], id: ' P1 ' }],
    [{ ...DEFAULT_RISKS[0], correct: Infinity }], [{ ...DEFAULT_RISKS[0], incorrect: NaN }],
    [{ ...DEFAULT_RISKS[0], withhold: Infinity }], [{ ...DEFAULT_RISKS[0], correct: 0 }],
    [{ ...DEFAULT_RISKS[0], incorrect: 0 }], [{ ...DEFAULT_RISKS[0], withhold: 10 }],
    [{ ...DEFAULT_RISKS[0], withhold: -2 }],
    [{ ...DEFAULT_RISKS[0] }, { ...DEFAULT_RISKS[1], correct: 16 }],
  ];
  invalidConfigurations.forEach((risks, index) => it(`rejects invalid condition configuration ${index}`, () => expect(() => validateRewardConditions(risks)).toThrow()));
  it('rejects ambiguous identifiers, missing categories, unknown pairs and invalid roles', () => {
    const trials = generateTrials(bank, 'meta', 24, 'validation');
    expect(() => assignRewardSchedule(trials, bank, '')).toThrow('seed');
    expect(() => assignRewardSchedule([trials[0], trials[0]], bank, 'x')).toThrow('unique trial');
    expect(() => assignRewardSchedule([{ ...trials[0], pair_id: 'unknown' }], bank, 'x')).toThrow('known pair');
    expect(() => assignRewardSchedule([{ ...trials[0], truth_role: 2 } as unknown as Trial], bank, 'x')).toThrow('binary');
    const duplicateBank = { ...bank, pairs: [...bank.pairs, bank.pairs[0]] };
    expect(() => assignRewardSchedule(trials, duplicateBank, 'x')).toThrow('unique bank');
  });
});
