/** Equal-variance conditional MLE, independently implemented from the model equations.
 * Input order: answer0-submit, answer0-withhold, answer1-withhold, answer1-submit.
 * No confidence reports are collected: the two ratings encode actual actions.
 */
export interface MetaFit {
  dprime: number | null;
  criterion: number | null;
  meta_d: number | null;
  m_ratio: number | null;
  fit_status: string;
  log_likelihood: number | null;
  thresholds: { left: number; criterion: number; right: number } | null;
  padding: number;
  corrected_rates: { hit: number; false_alarm: number } | null;
  diagnostics: {
    converged_starts: number;
    starts: number;
    boundary: boolean;
    gradient_max: number | null;
    multistart_spread: number | null;
    warnings: string[];
  };
}

// Complementary error function approximation evaluated as log(erfc) to retain tails.
// Maximum relative error is approximately 1.3e-7; no subtraction of near-equal CDFs.
function logErfcPositive(x: number): number {
  const t = 1 / (1 + 0.5 * x);
  const p = t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))));
  return Math.log(t) - x * x - 1.26551223 + p;
}

export function logNormalCDF(x: number): number {
  if (x === 0) return -Math.LN2;
  const logTail = -Math.LN2 + logErfcPositive(Math.abs(x) / Math.SQRT2);
  return x < 0 ? logTail : Math.log1p(-Math.exp(logTail));
}

export function normalCDF(x: number): number { return Math.exp(logNormalCDF(x)); }

/** Inverse normal CDF. Endpoint infinities are deliberate for raw rates. */
export function normalQuantile(p: number): number {
  if (p < 0 || p > 1 || Number.isNaN(p)) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const poly = (v: number[], x: number) => v.reduce((n, q) => n * x + q, 0);
  if (p < 0.02425 || p > 0.97575) {
    const q = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
    const v = poly(c, q) / (poly(d, q) * q + 1);
    return p < 0.5 ? v : -v;
  }
  const q = p - 0.5, r = q * q;
  return poly(a, r) * q / (poly(b, r) * r + 1);
}

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
type Vertex = { x: number[]; f: number };

/** Deterministic Nelder-Mead in three dimensions, with independently seeded starts. */
function optimize(fn: (x: number[]) => number, start: number[]) {
  let simplex: Vertex[] = [start, ...start.map((_, i) => start.map((v, j) => v + (i === j ? 0.22 : 0)))].map(x => ({ x, f: fn(x) }));
  let converged = false;
  for (let iteration = 0; iteration < 1800; iteration++) {
    simplex.sort((a, b) => a.f - b.f);
    const best = simplex[0], worst = simplex[3];
    const spread = Math.max(...simplex.flatMap(v => v.x.map((x, j) => Math.abs(x - best.x[j]))));
    if (spread < 2e-6 && Math.abs(worst.f - best.f) < 1e-8) { converged = true; break; }
    const center = [0, 1, 2].map(j => sum(simplex.slice(0, 3).map(v => v.x[j])) / 3);
    const point = (scale: number): Vertex => {
      const x = center.map((c, j) => c + scale * (c - worst.x[j]));
      return { x, f: fn(x) };
    };
    const reflection = point(1);
    if (reflection.f < best.f) {
      const expansion = point(2);
      simplex[3] = expansion.f < reflection.f ? expansion : reflection;
    } else if (reflection.f < simplex[2].f) simplex[3] = reflection;
    else {
      const outside = reflection.f < worst.f;
      const contraction = point(outside ? 0.5 : -0.5);
      if (contraction.f < (outside ? reflection.f : worst.f)) simplex[3] = contraction;
      else simplex = simplex.map((v, i) => {
        if (!i) return v;
        const x = v.x.map((n, j) => best.x[j] + 0.5 * (n - best.x[j]));
        return { x, f: fn(x) };
      });
    }
  }
  simplex.sort((a, b) => a.f - b.f);
  return { ...simplex[0], converged };
}

export function fitMeta(nR_S1: number[], nR_S2: number[]): MetaFit {
  const out: MetaFit = {
    dprime: null, criterion: null, meta_d: null, m_ratio: null, fit_status: 'invalid_input',
    log_likelihood: null, thresholds: null, padding: 0.25, corrected_rates: null,
    diagnostics: { converged_starts: 0, starts: 0, boundary: false, gradient_max: null, multistart_spread: null, warnings: [] },
  };
  if (nR_S1.length !== 4 || nR_S2.length !== 4 || [...nR_S1, ...nR_S2].some(x => !Number.isFinite(x) || x < 0)) return out;
  const n = sum(nR_S1) + sum(nR_S2);
  if (n < 100) out.diagnostics.warnings.push('Fewer than 100 trials: demonstration only; this cutoff is a heuristic, not a validated precision guarantee.');
  if (!sum(nR_S1) || !sum(nR_S2)) { out.fit_status = 'missing_class'; return out; }
  const s1 = nR_S1.map(x => x + 0.25), s2 = nR_S2.map(x => x + 0.25);
  const H = (s2[2] + s2[3]) / sum(s2), F = (s1[2] + s1[3]) / sum(s1);
  const d1 = normalQuantile(H) - normalQuantile(F), c1 = -(normalQuantile(H) + normalQuantile(F)) / 2;
  out.dprime = d1; out.criterion = c1; out.corrected_rates = { hit: H, false_alarm: F };
  const correct = nR_S1[0] + nR_S1[1] + nR_S2[2] + nR_S2[3];
  const submits = nR_S1[0] + nR_S1[3] + nR_S2[0] + nR_S2[3];
  if (!correct || correct === n) { out.fit_status = correct ? 'no_errors' : 'no_correct'; return out; }
  if (!submits || submits === n) { out.fit_status = 'constant_actions'; return out; }
  if (Math.abs(d1) < 0.05) { out.fit_status = 'near_zero_dprime'; return out; }

  // Relative criterion c_meta=m*c1/d1; optimize log(gaps) so ordering is strict.
  const objective = (x: number[]) => {
    const [m, logLeft, logRight] = x;
    if (Math.abs(m) > 10 || logLeft < -18 || logRight < -18 || logLeft > Math.log(20) || logRight > Math.log(20)) return Infinity;
    const cm = m * c1 / d1, left = cm - Math.exp(logLeft), right = cm + Math.exp(logRight);
    let ll = 0;
    for (let stimulus = 0; stimulus < 2; stimulus++) {
      const counts = stimulus ? s2 : s1, mu = stimulus ? m / 2 : -m / 2;
      const lp0 = Math.min(-Number.EPSILON, logNormalCDF(left - mu) - logNormalCDF(cm - mu));
      const lp1 = Math.min(-Number.EPSILON, logNormalCDF(mu - right) - logNormalCDF(mu - cm));
      ll += counts[0] * lp0 + counts[1] * Math.log(-Math.expm1(lp0));
      ll += counts[3] * lp1 + counts[2] * Math.log(-Math.expm1(lp1));
    }
    return -ll;
  };
  const starts = [-3, -1, 0, 1, 3, Math.max(-8, Math.min(8, d1))].flatMap(m => [[m, -0.6, -0.6], [m, 0.6, 0.6]]);
  const fits = starts.map(start => optimize(objective, start)).filter(f => Number.isFinite(f.f)).sort((a, b) => a.f - b.f);
  out.diagnostics.starts = starts.length;
  out.diagnostics.converged_starts = fits.filter(f => f.converged).length;
  if (!fits.length || !fits[0].converged) { out.fit_status = 'failed'; return out; }
  const best = fits[0], [m, logLeft, logRight] = best.x;
  const agreement = fits.filter(f => f.converged && f.f - best.f < 1e-5);
  out.diagnostics.multistart_spread = Math.max(...agreement.map(f => Math.abs(f.x[0] - m)));
  const h = 1e-4;
  const gradient = best.x.map((_, i) => {
    const plus = best.x.slice(), minus = best.x.slice(); plus[i] += h; minus[i] -= h;
    return Math.abs((objective(plus) - objective(minus)) / (2 * h));
  });
  const gradientMax = Math.max(...gradient);
  out.diagnostics.gradient_max = Number.isFinite(gradientMax) ? gradientMax : null;
  out.diagnostics.boundary = Math.abs(m) > 9.99 || Math.min(logLeft, logRight) < -12 || Math.max(logLeft, logRight) > Math.log(19.99);
  out.log_likelihood = -best.f;
  const cm = m * c1 / d1;
  out.thresholds = { left: cm - Math.exp(logLeft), criterion: cm, right: cm + Math.exp(logRight) };
  if (out.diagnostics.boundary) { out.fit_status = 'boundary'; return out; }
  if (agreement.length < 2 || out.diagnostics.multistart_spread > 0.01 || gradientMax > 0.01) {
    out.fit_status = 'unstable'; return out;
  }
  out.fit_status = 'ok'; out.meta_d = m; out.m_ratio = m / d1;
  return out;
}
