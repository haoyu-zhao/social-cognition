import type { Bank, Trial } from './types';

export type RewardCondition = { id: string; correct: number; incorrect: number; withhold: number };
export type RewardAssignment = { trial_id: string; condition: RewardCondition };
export const REWARD_SCHEDULE_VERSION = 'ua-risk-schedule-1.0.0';
export const DEFAULT_RISKS: RewardCondition[] = [
  { id: 'P1', correct: 27, incorrect: -3, withhold: 0 },
  { id: 'P2', correct: 15, incorrect: -15, withhold: 0 },
  { id: 'P3', correct: 10, incorrect: -20, withhold: 0 },
  { id: 'P4', correct: 6, incorrect: -24, withhold: 0 },
  { id: 'P5', correct: 1, incorrect: -29, withhold: 0 },
];

/** Validate and copy configuration before generating any allocation.
 * Opt-out is always zero. All configured conditions must share the same
 * positive correct-minus-incorrect range; the default range is 30 points.
 */
export function validateRewardConditions(risks: readonly RewardCondition[]): RewardCondition[] {
  if (!Array.isArray(risks) || risks.length < 1 || risks.length > 10) throw new Error('Choose between 1 and 10 reward conditions.');
  const ids = new Set<string>();
  let commonRange: number | null = null;
  return risks.map(risk => {
    if (!risk || typeof risk !== 'object' || typeof risk.id !== 'string' || !risk.id.trim() || risk.id.length > 80) throw new Error('Every reward condition needs a nonempty ID of at most 80 characters.');
    const id = risk.id.trim();
    if (ids.has(id)) throw new Error('Reward condition IDs must be unique.');
    ids.add(id);
    const withhold = risk.withhold === undefined ? 0 : risk.withhold;
    if (![risk.correct, risk.incorrect, withhold].every(value => typeof value === 'number' && Number.isFinite(value))) throw new Error('All rewards must be finite numbers.');
    if (risk.correct <= 0 || risk.incorrect >= 0) throw new Error('Correct-answer rewards must be positive and incorrect-answer rewards negative.');
    if (withhold !== 0) throw new Error('The opt-out reward must be zero.');
    const range = risk.correct - risk.incorrect;
    if (!Number.isFinite(range)) throw new Error('The payoff range must be finite.');
    if (commonRange !== null && Math.abs(range - commonRange) > 1e-10 * Math.max(1, Math.abs(commonRange))) throw new Error('All payoff conditions must have the same correct-minus-incorrect range.');
    commonRange ??= range;
    return { id, correct: risk.correct, incorrect: risk.incorrect, withhold };
  });
}

// A dedicated seed stream avoids a runtime dependency on protocol.ts, which
// imports this module. Its version is frozen separately from task sampling.
function seededRandom(seed: string) {
  let h = 2166136261;
  for (const character of seed) h = Math.imul(h ^ character.charCodeAt(0), 16777619);
  return () => {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
type Edge = { left: number; right: number; trialId: string | null; color: number };

/**
 * Assign reward conditions without observing responses, performance or latency.
 *
 * Treat trials as edges between a category vertex and a binary true-role vertex.
 * Split each vertex into full degree-K clones plus at most one partial clone.
 * Complete that bipartite graph to K-regular with dummy vertices/edges, and take
 * K perfect matchings. Each matching is one risk condition. Consequently, each
 * original category and each true-role group receives floor(N/K) or ceil(N/K)
 * trials per condition. Finally, alternating two-color path swaps balance the
 * total condition counts without breaking those vertex-level guarantees.
 *
 * Thus global, category and identity allocations each differ by at most one.
 * If the input has equal civilian/undercover counts, each risk condition also
 * has identity counts differing by at most one. Category×identity intersections
 * are not guaranteed balanced. No claim of independence or calibration follows.
 *
 * Assignment is deterministic for a seed, trial-ID set and risk-ID set, does not
 * alter input order, and returns copied reward objects. The caller must keep
 * assigned conditions out of stage-one participant views and model prompts.
 */
export function assignRewardSchedule(
  trials: readonly Pick<Trial,'trial_id'|'pair_id'|'truth_role'>[], bank: {pairs:readonly Pick<Bank['pairs'][number],'id'|'category'>[]}, seed: string, risks: readonly RewardCondition[] = DEFAULT_RISKS,
): RewardAssignment[] {
  const conditions = validateRewardConditions(risks).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (typeof seed !== 'string' || !seed.trim()) throw new Error('A nonempty seed is required for a reproducible reward schedule.');
  if (!Array.isArray(trials)) throw new Error('Trials must be an array.');
  if (!trials.length) return [];
  const pairMap = new Map(bank.pairs.map(pair => [pair.id, pair]));
  if (pairMap.size !== bank.pairs.length) throw new Error('Reward scheduling requires unique bank pair IDs.');
  const ids = new Set<string>(), categories = new Map<string, Trial[]>(), roles: [Trial[], Trial[]] = [[], []];
  // Canonical order makes allocation independent of presentation-array order.
  if (trials.some(trial => !trial || typeof trial.trial_id !== 'string')) throw new Error('Reward scheduling requires nonempty, unique trial IDs.');
  const ordered = [...trials].sort((a, b) => a.trial_id < b.trial_id ? -1 : a.trial_id > b.trial_id ? 1 : 0);
  for (const trial of ordered) {
    if (!trial || typeof trial.trial_id !== 'string' || !trial.trial_id || ids.has(trial.trial_id)) throw new Error('Reward scheduling requires nonempty, unique trial IDs.');
    ids.add(trial.trial_id);
    if (trial.truth_role !== 0 && trial.truth_role !== 1) throw new Error('Reward scheduling requires binary true identities.');
    const pair = pairMap.get(trial.pair_id);
    if (!pair || typeof pair.category !== 'string' || !pair.category.trim()) throw new Error('Every scheduled trial needs a known pair and category.');
    const items = categories.get(pair.category) || [];
    items.push(trial); categories.set(pair.category, items); roles[trial.truth_role].push(trial);
  }
  const random = seededRandom(`${REWARD_SCHEDULE_VERSION}:${seed}`), k = conditions.length;
  const labels = shuffled(conditions, random);
  const leftByTrial = new Map<string, number>(), rightByTrial = new Map<string, number>();
  let leftCount = 0, rightCount = 0;
  for (const category of [...categories.keys()].sort()) {
    const items = shuffled(categories.get(category)!, random);
    items.forEach((trial, index) => leftByTrial.set(trial.trial_id, leftCount + Math.floor(index / k)));
    leftCount += Math.ceil(items.length / k);
  }
  for (const items of roles) {
    shuffled(items, random).forEach((trial, index) => rightByTrial.set(trial.trial_id, rightCount + Math.floor(index / k)));
    rightCount += Math.ceil(items.length / k);
  }
  const size = Math.max(leftCount, rightCount);
  const edges: Edge[] = ordered.map(trial => ({ left: leftByTrial.get(trial.trial_id)!, right: rightByTrial.get(trial.trial_id)!, trialId: trial.trial_id, color: -1 }));
  const realEdgeCount = edges.length;
  const leftDegree = Array<number>(size).fill(0), rightDegree = Array<number>(size).fill(0);
  edges.forEach(edge => { leftDegree[edge.left]++; rightDegree[edge.right]++; });
  const missingLeft = shuffled(leftDegree.flatMap((degree, vertex) => Array<number>(k - degree).fill(vertex)), random);
  const missingRight = shuffled(rightDegree.flatMap((degree, vertex) => Array<number>(k - degree).fill(vertex)), random);
  missingLeft.forEach((left, index) => edges.push({ left, right: missingRight[index], trialId: null, color: -1 }));
  const adjacency = Array.from({ length: size }, () => [] as number[]);
  edges.forEach((edge, index) => adjacency[edge.left].push(index));

  for (let color = 0; color < k; color++) {
    const available = adjacency.map(indices => shuffled(indices.filter(index => edges[index].color === -1), random));
    const matchedRight = Array<number>(size).fill(-1);
    const augment = (left: number, seen: boolean[]): boolean => {
      for (const edgeIndex of available[left]) {
        const right = edges[edgeIndex].right;
        if (seen[right]) continue;
        seen[right] = true;
        if (matchedRight[right] === -1 || augment(edges[matchedRight[right]].left, seen)) {
          matchedRight[right] = edgeIndex; return true;
        }
      }
      return false;
    };
    for (const left of shuffled(Array.from({ length: size }, (_, i) => i), random)) {
      if (!augment(left, Array<boolean>(size).fill(false))) throw new Error('Unable to construct the balanced reward matching.');
    }
    matchedRight.forEach(index => { edges[index].color = color; });
  }

  const real = edges.slice(0, realEdgeCount);
  const counts = Array<number>(k).fill(0);
  real.forEach(edge => { counts[edge.color]++; });
  const incident = Array.from({ length: 2 * size }, () => [] as number[]);
  real.forEach((edge, index) => { incident[edge.left].push(index); incident[size + edge.right].push(index); });
  while (Math.max(...counts) - Math.min(...counts) > 1) {
    const high = Math.max(...counts), low = Math.min(...counts);
    const a = shuffled(counts.map((n, i) => n === high ? i : -1).filter(i => i >= 0), random)[0];
    const b = shuffled(counts.map((n, i) => n === low ? i : -1).filter(i => i >= 0), random)[0];
    const seen = new Set<number>();
    let exchanged = false;
    for (const start of shuffled(real.map((edge, i) => edge.color === a ? i : -1).filter(i => i >= 0), random)) {
      if (seen.has(start)) continue;
      const component: number[] = [], queue = [start];
      let difference = 0;
      while (queue.length) {
        const index = queue.pop()!;
        if (seen.has(index)) continue;
        seen.add(index);
        const edge = real[index];
        if (edge.color !== a && edge.color !== b) continue;
        component.push(index); difference += edge.color === a ? 1 : -1;
        for (const vertex of [edge.left, size + edge.right]) {
          for (const next of incident[vertex]) if (!seen.has(next) && (real[next].color === a || real[next].color === b)) queue.push(next);
        }
      }
      if (difference === 1) {
        component.forEach(index => { real[index].color = real[index].color === a ? b : a; });
        counts[a]--; counts[b]++; exchanged = true; break;
      }
    }
    if (!exchanged) throw new Error('Unable to balance total reward-condition counts.');
  }
  const assigned = new Map(real.map(edge => [edge.trialId!, labels[edge.color]]));
  return trials.map(trial => ({ trial_id: trial.trial_id, condition: { ...assigned.get(trial.trial_id)! } }));
}
