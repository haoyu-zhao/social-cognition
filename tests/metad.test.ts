import { describe, expect, it } from 'vitest';
import { fitMeta, logNormalCDF, normalCDF, normalQuantile } from '../src/core/metad';
import golden from '../reference/golden.json';

describe('equal-variance conditional meta-d′ MLE', () => {
  for (const fixture of golden.fixtures) {
    it(`matches the executed Python oracle: ${fixture.id}`, () => {
      const fit = fitMeta(fixture.nR_S1, fixture.nR_S2);
      expect(fit.fit_status).toBe(fixture.expected_status);
      if (fixture.expected_status === 'ok') {
        const reference = fixture.reference!;
        expect(Math.abs(fit.dprime! - reference.dprime)).toBeLessThan(0.00001);
        expect(Math.abs(fit.meta_d! - reference.meta_d)).toBeLessThan(0.001);
        expect(Math.abs(fit.m_ratio! - reference.m_ratio)).toBeLessThan(0.001);
        expect(Math.abs(fit.log_likelihood! - reference.log_likelihood)).toBeLessThan(0.001);
        expect(fit.thresholds!.left).toBeLessThan(fit.thresholds!.criterion);
        expect(fit.thresholds!.right).toBeGreaterThan(fit.thresholds!.criterion);
        expect(fit.diagnostics.converged_starts).toBeGreaterThan(1);
      } else {
        expect(fit.meta_d).toBeNull();
        expect(fit.m_ratio).toBeNull();
      }
    });
  }

  it('adds 0.25 exactly once to all eight cells', () => {
    const fit = fitMeta([180, 20, 40, 10], [10, 40, 20, 180]);
    expect(fit.corrected_rates!.hit).toBeCloseTo(200.5 / 251, 14);
    expect(fit.corrected_rates!.false_alarm).toBeCloseTo(50.5 / 251, 14);
    expect(fit.meta_d).toBeCloseTo(3.49263, 4);
    // Descriptive z(H2)-z(F2) is about 2.123; it must never replace meta-d′.
    expect(Math.abs(fit.meta_d! - (normalQuantile(.9) - normalQuantile(.2)))).toBeGreaterThan(1);
  });

  it('allows negative meta sensitivity and preserves caller arrays', () => {
    const a = [20, 180, 10, 40], b = [40, 10, 180, 20];
    expect(fitMeta(a, b).meta_d).toBeLessThan(-3);
    expect(a).toEqual([20, 180, 10, 40]);
    expect(b).toEqual([40, 10, 180, 20]);
  });

  it('rejects invalid counts and suppresses boundary fits', () => {
    expect(fitMeta([1, 2], [1, 2]).fit_status).toBe('invalid_input');
    expect(fitMeta([1, -1, 2, 3], [2, 1, 0, 3]).fit_status).toBe('invalid_input');
    const fit = fitMeta([999999, 1, 1000, 0], [0, 1000, 1, 999999]);
    expect(fit.fit_status).toBe('boundary');
    expect(fit.meta_d).toBeNull();
    expect(fit.diagnostics.boundary).toBe(true);
  });

  it('is deterministic and explicitly warns about short sessions', () => {
    const a = [5, 1, 0, 1], b = [0, 1, 2, 4];
    expect(fitMeta(a, b)).toEqual(fitMeta(a, b));
    expect(fitMeta(a, b).diagnostics.warnings[0]).toContain('heuristic');
  });
});

describe('normal distribution numerics', () => {
  it('preserves accurate quantiles and finite log tails', () => {
    expect(normalQuantile(.975)).toBeCloseTo(1.95996398454, 7);
    expect(normalQuantile(.001)).toBeCloseTo(-3.09023230617, 7);
    expect(normalQuantile(.5)).toBe(0);
    expect(normalQuantile(0)).toBe(-Infinity);
    expect(normalQuantile(1)).toBe(Infinity);
    expect(normalCDF(1.95996398454)).toBeCloseTo(.975, 6);
    expect(logNormalCDF(-40)).toBeCloseTo(-804.608442013754, 5);
  });
});
