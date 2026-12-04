"""Independent SciPy check of the proposed shared-sensitivity extension.

This does NOT imply metadpy validates this extension. It uses a full (1 + 2K)
dimensional bounded optimizer, independently of the TS profiled algorithm.
Run in the pinned reference environment: python reference/joint_oracle.py
Optional --input accepts {fixtures:[{id,conditions:[{id,a,b}],truth?:...}]}.
"""
import argparse
import json
import platform
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import scipy
from scipy.optimize import minimize
from scipy.special import log_ndtr, ndtr, ndtri


def type1(conditions):
    # Add .25 to each of the eight pooled cells ONCE, not once per risk.
    a = np.sum([c['a'] for c in conditions], axis=0)
    b = np.sum([c['b'] for c in conditions], axis=0)
    h = (sum(b[2:]) + .5) / (sum(b) + 1)
    f = (sum(a[2:]) + .5) / (sum(a) + 1)
    return float(ndtri(h) - ndtri(f)), float(-(ndtri(h) + ndtri(f)) / 2)


def likelihood(params, conditions, dprime, criterion):
    m = params[0]
    cm = m * criterion / dprime
    loss = 0.
    for i, condition in enumerate(conditions):
        for truth, key in enumerate(('a', 'b')):
            mu = m / 2 if truth else -m / 2
            counts = np.asarray(condition[key]) + .25
            for answer in (0, 1):
                z = mu - cm if answer else cm - mu
                gap = params[1 + 2*i + answer]
                lp = min(-np.finfo(float).eps, log_ndtr(z - gap) - log_ndtr(z))
                si, wi = (3, 2) if answer else (0, 1)
                loss -= counts[si] * lp + counts[wi] * np.log(-np.expm1(lp))
    return float(loss)


def fit(conditions, fixed_type1=None):
    dprime, criterion = fixed_type1 or type1(conditions)
    if abs(dprime) < .05:
        return {'status': 'near_zero_dprime', 'dprime': dprime, 'criterion': criterion}
    scale = sum(sum(c['a']) + sum(c['b']) for c in conditions)
    fun = lambda x: likelihood(x, conditions, dprime, criterion) / scale
    bounds = [(-10, 10)] + [(1e-8, 20)] * (2*len(conditions))
    solutions = []
    for m in (-5., -1., .5, 2., 5.):
        x0 = [m] + [1.] * (2*len(conditions))
        initial = minimize(fun, x0, method='L-BFGS-B', bounds=bounds,
                           options={'ftol': 1e-14, 'gtol': 1e-9, 'maxiter': 3000, 'maxls': 50})
        # Powell provides an independent derivative-free check/refinement.
        refined = minimize(fun, initial.x, method='Powell', bounds=bounds,
                           options={'ftol': 1e-12, 'xtol': 1e-9, 'maxiter': 2000})
        solutions.extend((initial, refined))
    best = min(solutions, key=lambda r: r.fun)
    m, cm = float(best.x[0]), float(best.x[0] * criterion / dprime)
    return {'status': 'ok' if best.success else 'numerical_failure',
            'dprime': dprime, 'criterion': criterion, 'meta_d': m,
            'm_ratio': m/dprime, 'log_likelihood': -likelihood(best.x, conditions, dprime, criterion),
            'thresholds': {c['id']: {'left': cm-float(best.x[1+2*i]), 'criterion': cm,
                                   'right': cm+float(best.x[2+2*i])} for i, c in enumerate(conditions)},
            'successful_starts': sum(bool(s.success) for s in solutions),
            'best_solution_disagreement': max(abs(float(s.x[0])-m) for s in solutions if (s.fun-best.fun)*scale < 1e-5),
            'boundary': abs(m)>9.99 or any(g<1e-5 or g>19.99 for g in best.x[1:])}


def simulate(seed, dprime, criterion, meta, trials=6000, metas=None):
    rng = np.random.default_rng(seed)
    conditions = []
    gaps = [(.2, .3), (.5, .6), (.8, 1.), (1.2, 1.3), (1.8, 2.)]
    for r, (left, right) in enumerate(gaps):
        m = meta if metas is None else metas[r]
        cm = m * criterion / dprime
        vectors = []
        for truth in (0, 1):
            actual_mu = dprime/2 if truth else -dprime/2
            n1 = rng.binomial(trials//2, ndtr(actual_mu-criterion))
            counts = [0, 0, 0, 0]
            for answer, n in enumerate((trials//2-n1, n1)):
                mu = m/2 if truth else -m/2
                z = mu-cm if answer else cm-mu
                p = np.exp(log_ndtr(z-(right if answer else left))-log_ndtr(z))
                ns = int(rng.binomial(n, p))
                si, wi = (3, 2) if answer else (0, 1)
                counts[si], counts[wi] = ns, int(n-ns)
            vectors.append(counts)
        conditions.append({'id': f'R{r+1}', 'a': vectors[0], 'b': vectors[1]})
    return conditions


def default_fixtures():
    cases = [('shared_positive', 42, 1.5, .15, 1.2, None),
             ('shared_negative', 152, 1.5, -.2, -1., None),
             ('biased', 912, 1.2, .5, 1.8, None),
             ('heterogeneous', 123, 1.5, .15, 1.2, [-1.5, -.5, .5, 1.5, 3.])]
    return [{'id': name, 'truth': {'dprime': d, 'criterion': c, 'meta_d': m,
                                 'condition_meta': ms, 'trials_per_condition': 6000, 'numpy_seed': seed},
             'conditions': simulate(seed, d, c, m, metas=ms)} for name, seed, d, c, m, ms in cases]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', type=Path)
    parser.add_argument('--output', type=Path, default=Path('reference/joint-golden.json'))
    args = parser.parse_args()
    fixtures = json.loads(args.input.read_text())['fixtures'] if args.input else default_fixtures()
    for fixture in fixtures:
        conditions = fixture['conditions']
        shared = fit(conditions)
        free = [fit([c], (shared['dprime'], shared['criterion'])) for c in conditions]
        fixture['reference'] = shared
        fixture['free_reference'] = free
        fixture['lr_statistic'] = max(0., 2*(sum(f['log_likelihood'] for f in free)-shared['log_likelihood']))
    output = {'oracle': 'Independent SciPy full-dimensional bounded likelihood optimization; proposed extension, not metadpy validation',
              'executed_at': datetime.now(timezone.utc).isoformat(),
              'environment': {'python': platform.python_version(), 'numpy': np.__version__, 'scipy': scipy.__version__},
              'fixtures': fixtures}
    args.output.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({'output': str(args.output), 'fixtures': len(fixtures),
                      'fits': [{'id': f['id'], 'meta_d': f['reference']['meta_d'],
                                'lr': f['lr_statistic']} for f in fixtures]}))


if __name__ == '__main__':
    main()
