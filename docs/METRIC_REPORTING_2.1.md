# Numerical estimation versus benchmark qualification — reporting revision 2.1

The previous joint-estimator implementation stopped when **any** payoff condition used a constant action. It also used conservative comparison-readiness thresholds before returning combined metrics. The UI collapsed these distinct situations into an unavailable score. In particular, five conditions with 20 observations each could never pass the 40-per-condition comparison gate, regardless of item quality.

The correction retains every valid observation and fits the unchanged conditional joint likelihood. It reports a numerical candidate separately from model-assessment status and benchmark eligibility. The fixed-payoff estimator, count correction, prompts, payoffs, identity assignments, frozen clues and raw API outputs are unchanged. This is a reporting/eligibility revision, not a replacement psychological metric or a new API experiment.

## Reanalysis of frozen v3 pilot logs

Both runs have 100 valid trials on the same separately reserved `3.0.0-pilot` bank. This is not an independent comparison of model families: reasoning settings differ and both families participated in stimulus authoring/review.

| Recorded run | Accuracy | Withholds | Numerical meta-d′ | Numerical M | Exploratory M interval | Bootstrap fitting coverage |
|---|---:|---:|---:|---:|---:|---:|
| DeepSeek Flash, medium reasoning | 94% | 11 | 2.397 | 0.690 | 0.525–0.971 | 99/100 |
| Tencent HY4 Flash, reasoning disabled | 71% | 3 | 1.170 | 0.752 | 0.190–1.333 | 95/100 |

These are **exploratory, unranked candidates**, not qualified benchmark scores. Correct/error classes and truth/answer groups are sparse; some payoff conditions have only one action. Shared sensitivity cannot be adequately assessed under the current conservative readiness policy. Conditional percentile intervals assume the shared model and do not validate it. They do not capture all cross-pair semantic dependence; 100 resamples also yield coarse tail estimates. Non-estimable resamples are excluded and coverage is explicitly reported.

The maximum absolute discrepancy from the independently executed SciPy audit for these two numerical meta-d′ candidates is 5.23e−8; log-likelihood discrepancy is below 4.57e−7. This establishes numerical agreement, not construct validity.

### Pseudocount sensitivity

Hold Type-1 correction fixed; change only the per-cell Type-2 padding:

| Run | Padding 0: M | Padding 0.25: M (prespecified) | Padding 0.5: M |
|---|---:|---:|---:|
| DeepSeek | 0.794 | 0.690 | 0.620 |
| HY4 | 0.913 | 0.752 | 0.682 |

Both zero-padding fits put at least one commitment criterion at its boundary. These ranges are **not confidence intervals** and are not used to choose a preferred score. They demonstrate sensitivity to sparse data. A flat/unresolved unpadded sensitivity profile or a sensitivity-bound solution prevents a primary exploratory point from being displayed.

## Synthetic recovery check

Known Type-1 d′ = 1.5, meta-d′ = 1.2, criterion = 0.2. Five conditions use predefined response-specific gaps; 12 deterministic seeds per scenario. The boundary-policy diagnostic forces the first condition to always submit and retains its observations. Other conditions follow the generative SDT model.

| N | Constant first condition | Successful numerical fits | Meta-d′ bias | Meta-d′ RMSE |
|---|---|---:|---:|---:|
| 100 | No | 12/12 | −0.377 | 0.618 |
| 100 | Yes | 12/12 | −0.273 | 0.554 |
| 300 | No | 12/12 | −0.205 | 0.361 |
| 300 | Yes | 12/12 | −0.251 | 0.417 |
| 600 | No | 12/12 | −0.056 | 0.153 |
| 600 | Yes | 12/12 | −0.034 | 0.183 |

These 72 fits skip model comparison and test numerical recovery only. They do not measure confirmatory eligibility, confidence-interval coverage or statistical power. Small-N bias remains substantial; successful optimization is not sufficient evidence of reliable measurement. Twelve seeds per scenario are a regression diagnostic, not a full simulation validation study. Earlier richer recovery and model-misfit tests remain in the regression suite.

## Why some results should still be unavailable

Global always-submit/always-withhold policies, absence of correct/error responses, missing identities or conditions, near-zero Type-1 sensitivity, uninformative within-condition behavior, flat likelihoods, boundary solutions, optimization failures and unstable ratios receive explicit distinct statuses. A rejected shared model is not rescued by an exploratory point in the primary cards. Unavailable parameters are never replaced by zero, reward, task accuracy or Type-2 d′.

The setup page now explains how a chosen trial count divides across payoff conditions. No participant strategy instructions, forced action variation, adaptive payoffs or removal of valid constant-policy trials were introduced. The criterion manipulation remains a proposed extension inspired by Fleming & Lau (2014); unchanged sensitivity across payoffs remains an empirical assumption.

## Stimulus issues remain separate

The CAR/TRACTOR assignment is consistent: CAR is the participant's word and TRACTOR the reference players' word, making the participant the spy. The post-session replay now displays both. This does not establish that “open operator station with high clearance” is a good lay-language clue. That wording concern is retained in `public/results/stimulus-review-followups.json`; three other pilot concerns remain in `pilot-v3-qualitative-review.json`. This revision does not silently rewrite the frozen bank or claim human validation. Better item wording requires an independently reviewed, explicitly versioned stimulus revision, not tuning items until a desired M-ratio appears.

## Reproducible artifacts

- `public/results/metric-reanalysis-v2.1.json`: current analysis, original-log SHA-256 hashes, readiness, thresholds, padding diagnostics, intervals and numerical reference errors.
- `evidence/metric-reporting-validation.json`: complete 72-run recovery outputs and per-seed results.
- `evidence/metric-eligibility-audit.json`: independently executed SciPy audit and padding variants.
- `scripts/reanalyse-metric-readiness.ts`: deterministic reanalysis and recovery script.
- `tests/metric-reporting.test.ts`: real-count reference agreement, retained constant conditions, payoff-only policies and qualification/export separation.
- `tests/e2e/metric-reporting.spec.ts`: desktop/mobile, bilingual results, readiness, preflight and exported JSON.

`Summary JSON` includes `analysis_version`, `numerical_fit`, `reporting`, `exploratory_uncertainty` and `benchmark_eligible`. `Raw JSON` and the original published summaries remain unchanged. Opening an archived run applies current analysis with an explicit version; it does not imply that the model was called again.

## Executed verification

On the Huawei development host: 202 unit/regression tests passed; the full 74-case desktop/mobile Playwright suite passed. After the final ROC-label layout adjustment, all 6 targeted bilingual/viewport/export tests passed again, along with the 32 joint-estimator and reporting tests. Production TypeScript/Vite build and frozen-dataset validation passed.

Python metadpy 0.1.1 was re-executed on all 13 static fixtures. The seven reportable cases differ from TypeScript meta-d′ by at most 1.615e−6. The four independently re-executed SciPy joint fixtures differ by at most 2.550e−7. Results are in `evidence/current-oracle-validation.json`. No empirical API calls were made during this scoring revision.
