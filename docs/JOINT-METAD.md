# Proposed joint estimator for VariablePayoff

This is a new extension of an equal-variance, conditional meta-d′ likelihood. It is inspired by the SDT framework described by [Maniscalco & Lau (2012)](https://pubmed.ncbi.nlm.nih.gov/22071269/) and [Fleming & Lau (2014)](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2014.00443/full). Neither paper validates this website's reward manipulation or this joint estimator. Numerical agreement, simulation recovery, and failure to detect model misfit do not establish psychological construct validity. Meta-d′ measures model-based metacognitive sensitivity; meta-d′/d′ measures efficiency relative to first-order sensitivity. A descriptive z(H₂)−z(F₂) is not meta-d′.

The FixedPayoff estimator in `src/core/metad.ts` is unchanged. The new estimator accepts arbitrary condition IDs and does not use payoff values to infer behavior. In the current VariablePayoff protocol P1…P5 have (correct, incorrect, opt-out) payoffs (+27,−3,0), (+15,−15,0), (+10,−20,0), (+6,−24,0), (+1,−29,0). Each correct–incorrect range is 30. Initial choices must be locked before the assigned payoff is revealed. Condition assignment and stimulus sampling must be independent of model/participant responses. These design constraints support, but do not prove, the pooled first-order constraint below.

## Observations and first-order parameters

For each payoff condition r, supply the two raw count vectors `a` (S1 / truth 0) and `b` (S2 / truth 1), ordered:

```
[answer0-submit, answer0-withhold, answer1-withhold, answer1-submit]
```

These are eight observed action cells per condition. Withholding is a valid action, including when a participant always withholds. Invalid API responses must be handled separately before counts are constructed.

First-order sensitivity and response bias use the initial, locked responses, regardless of the subsequent submit/withhold action. Sum the raw vectors over conditions only to obtain this initial-response table. Add 0.25 to each of its eight cells once. Thus

```
H = (Σr(b[r][2]+b[r][3]) + 0.5) / (Σr sum(b[r]) + 1)
F = (Σr(a[r][2]+a[r][3]) + 0.5) / (Σr sum(a[r]) + 1)
d1 = Φ⁻¹(H) − Φ⁻¹(F)
c1 = −(Φ⁻¹(H) + Φ⁻¹(F))/2
```

This avoids multiplying the first-order pseudocount by the number of conditions. The pooled first-order model assumes condition assignment has not systematically changed the first-order task or its response bias. Random finite-sample imbalances remain possible.

## Conditional joint likelihood

Let m denote shared meta-d′. The two latent unit-variance Gaussian means are μ₀=−m/2 and μ₁=m/2. The common relative first-order criterion constraint is `c_m = m*c1/d1`, including when m is negative. Each condition has independent positive threshold gaps `g[r,0]` and `g[r,1]`; absolute submission criteria are `t[r,0]=c_m−g[r,0]`, `t[r,1]=c_m+g[r,1]`. No monotonicity across payoff conditions is imposed.

The four submission probabilities per condition, conditioned on truth s and initial answer y, are

```
q[r,s,0] = Φ(c_m − μ_s − g[r,0]) / Φ(c_m − μ_s)
q[r,s,1] = Φ(μ_s − c_m − g[r,1]) / Φ(μ_s − c_m)
```

Withhold probability is `1−q`. For each condition, independently pad each of its eight cells by 0.25. The objective, omitting multinomial constants, is

```
LLjoint = Σr Σs Σy [(n_submit[r,s,y]+.25)*log(q[r,s,y])
                  +(n_withhold[r,s,y]+.25)*log(1−q[r,s,y])]
```

Only the initial-response table is pooled. Submission counts are never pooled across payoffs for this fit, and condition-specific M-ratios are never averaged to create the combined metric. An eligible combined M-ratio is exactly `m/d1`.

For each trial m the TypeScript implementation optimizes each threshold gap in one dimension, then profiles m over [−10,10] with a coarse grid and three bracketed refinements. Gap bounds are [10⁻⁸,20]. Stable log-normal probabilities avoid tail subtraction. Boundary fits are flagged and not reported as eligible estimates. The independent Python oracle uses a full `(1+2K)`-dimensional optimizer (SciPy L-BFGS-B and Powell, five distinct starts), rather than copying the profile algorithm.

For a single condition, `fitJointMeta` delegates directly to `fitMeta`: all metric values, status, likelihood and thresholds are exactly the existing static result. This is an explicit compatibility rule, including the static estimator's eligibility behavior.

## Shared-model comparison and goodness of fit

The free-sensitivity comparison gives each condition its own m_r while retaining the same pooled `d1,c1` and `c_m,r=m_r*c1/d1` constraint. This makes the shared model nested within the comparison model. These free-model numbers (`comparison.free_meta`) differ conceptually from `condition_fits`, which are standalone static fits using that condition's own first-order table.

Two statistics are assessed:

1. `2*(LLfree−LLshared)`, testing the equality restriction on sensitivity.
2. `2*(LLsaturated−LLshared)`, assessing the entire shared conditional SDT form against four freely fitted submission probabilities per condition.

Calibration uses a conditional parametric bootstrap under the fitted shared null. It holds each raw truth/initial-answer group size fixed and resamples submission counts from the fitted probability. Each replicate is re-padded and re-fitted under the same shared, free and saturated procedures. No chi-square approximation is substituted for this resampling calibration. Default is 199 deterministic seeded replicates. The implementation allows at least 39; small replicate counts have coarse p-value resolution and should not be presented as precise tail probabilities. Report the seed, requested/successful replicates, coverage, p-values and Monte Carlo standard error.

The reported p-value is `(1 + number of statistics ≥ observed)/(1 + successful replicates)`. At least 90% of requested replicates, and at least 39, must yield interior converged shared and free fits. Otherwise comparison is unavailable. This exclusion rule is a conservative operational safeguard, not a theorem ensuring calibrated inference after optimizer failures. High failure rates require investigation.

The two tests each use alpha/2 (Bonferroni family alpha 0.05 by default). Rejection of either suppresses both combined meta-d′ and combined M-ratio with status `poor_model_fit`. Standalone condition fits remain available. Failure to reject is labeled `not_rejected`, not “validated” or proof of identical sensitivities.

Comparison additionally requires at least 40 observations, at least five correct and five errors, and at least three observations in every truth/initial-answer group, and both actions **per condition**. These thresholds are explicitly conservative heuristics, not validated sample-size guarantees. A 100-trial, five-condition quick run cannot meet the 40-per-condition policy. This policy controls model assessment, not whether a numerical fit is attempted. `minimumTrialsPerCondition` can be configured but should be preregistered, not selected after inspecting the result.

`comparison:'none'` skips the two tests for expensive outer resampling. It is suitable for conditional pair-bootstrap replicates. Original-run assessment must still be reported separately; if that assessment is unavailable, any candidate interval is explicitly exploratory. Its reported point estimate remains conditional on an unchecked shared-sensitivity assumption, and its comparison status stays `not_evaluated`. It must not be used to convert a rejected/unsupported original run into an eligible reported combined metric.

## Numerical reporting revision 2.1.0

`analysis_version = joint-metad-reporting-2.1.0` separates three questions: did the optimizer find an identifiable numerical candidate, can model assumptions be assessed, and is the result eligible for ranking? `numerical_fit` contains the prespecified 0.25-padded point when available. `reporting.status` is `unavailable`, `exploratory`, `eligible`, or `rejected`. Qualified top-level `meta_d` and `m_ratio` remain null if comparison is deferred or rejected. A skipped comparison cannot make a benchmark-eligible result. Single-condition behavior exactly delegates to the original binary estimator.

The UI may display an exploratory candidate with a prominent label; it never inserts it into an M-ratio leaderboard. Rejected models receive no primary combined score, even if a candidate exists in diagnostics. Every payoff has an inspectable readiness table with actual N, correct/incorrect, submit/withhold, four truth/answer totals, and all screening reasons. Sampling requirements are project heuristics, not metadpy requirements or a guarantee of precision. Counts, payoff rules, stimuli and model responses are not changed to satisfy those rules.

For the original joint fit, refit Type-2 padding at 0, 0.25 and 0.5, holding the Type-1 correction fixed. This is a sensitivity analysis, not a confidence interval or alternative score selection. Raw nuisance criteria may reach their bounds without making the shared-sensitivity profile flat. If the unpadded m profile is at its sensitivity bound, unresolved, or has curvature ≤1e−6, label the fit unidentifiable rather than treating pseudocount-induced curvature as evidence. The curvature cutoff is a numerical heuristic; a finite interior result still does not establish psychological identifiability. Sparse data can materially change with padding even when all optimizers converge.

The v3 pilot reanalysis is stored separately at `public/results/metric-reanalysis-v2.1.json`, with SHA-256 hashes of the original raw runs. Original pilot summaries are archived as originally reported; no new API experiment is implied. Full regeneration: `npx tsx scripts/reanalyse-metric-readiness.ts`. The independent SciPy input/output audit is `evidence/metric-eligibility-audit.json`.

## Eligibility and uncertainty

The API distinguishes `missing_class`, `missing_condition`, `no_errors`, `no_correct`, `constant_actions`, `near_zero_dprime`, `no_informative_conditions`, `numerical_failure`, `boundary`, `unidentifiable`, `insufficient_data_for_model_comparison`, `model_comparison_unavailable`, `poor_model_fit`, and `unstable_ratio`. Supply every planned condition, including an all-zero vector when no valid trials remain, so a missing condition cannot silently become a single-condition analysis. A globally constant policy lacks the variation required to estimate sensitivity here. A constant **individual condition** is retained in the joint likelihood; informative conditions elsewhere may identify shared sensitivity. A condition is counted as informative when it contains both correctness classes and both actions, a necessary screening check rather than sufficient proof of identification. If no condition is informative, payoff-only action variation is not treated as within-payoff metacognitive evidence. Such policies are valid behavior, not malformed trials. Each payoff condition's static fit is retained where estimable.

The near-zero numerical exclusion is |d1|<0.05. A finite local profile curvature yields an approximate conditional standard error for m. A standard error ≥5, or nonpositive/nonfinite curvature, is classified as unidentifiable. The threshold 5 is an explicit broad numerical heuristic. The approximate delta-method first-order interval uses padded binomial rates and does not include dependence between words or trials. If its 95% interval includes zero, meta-d′ may be retained but M-ratio is suppressed as `unstable_ratio`. Neither approximation is a replacement for the requested word-pair bootstrap.

The caller should resample word-pair clusters, retain the experimental condition assignment with each sampled pair, fit each replicate with `comparison:'none'`, and report percentile intervals alongside the number and proportion of eligible fits. A failed or deferred original shared-model assessment must remain ineligible regardless of favorable bootstrap replicates. Qualified uncertainty stays separate from `exploratory_uncertainty`; the latter is shown only for exploratory candidates, with fitting coverage. Bootstrap refits do not repeat the raw-padding sensitivity screen or model assessment. Therefore coverage is conditional numerical fitting coverage, not evidence for the shared model or coverage of the true population parameter. Both intervals require ≥80% successful fits; ratio intervals also require a Type-1 interval excluding zero. The current UI uses 100 replicates by default (configurable), which provides coarse exploratory percentile tails, not publication-grade interval calibration. For repeated counterfactual designs, all repetitions of a pair belong to the same resampling cluster. Semantic dependence between distinct pairs may remain even after this bootstrap. Do not pool FixedPayoff and VariablePayoff runs or distinct experimental settings.

Binary action AUROC for each payoff is `(1+H2−F2)/2`. Connecting points across payoffs requires a separately justified ordering assumption. The joint estimator does not reorder nonmonotonic observed points, impose threshold ordering, or make a multi-payoff ROC summary valid by itself.

## Reproducible numerical validation

`reference/joint_oracle.py` generates explicitly synthetic count fixtures using NumPy's seeded generator and the equations above, then independently optimizes them with SciPy. `reference/joint-golden.json` records executed parameters, raw counts, reference fits, environment versions and timestamp. It never represents human or LLM observations. `simulateJointCounts` supplies a separate deterministic browser-compatible simulator for tests and parameter recovery.

The static estimator's executed metadpy validation is recorded separately in `SCORING.md` and `reference/golden.json`. Metadpy does not directly validate this extension. Commands use the pinned existing Python environment and require no new JavaScript dependencies:

```sh
.venv/bin/python reference/joint_oracle.py
npm test -- tests/joint-metad.test.ts tests/metad.test.ts
```

Initial executed independent-oracle recovery (30,000 synthetic observations per case, 6,000 per payoff) was:

| Case | Generating meta-d′ | SciPy joint meta-d′ | Shared/free LR |
|---|---:|---:|---:|
| Shared positive | 1.2 | 1.180556 | 3.951368 |
| Shared negative | −1.0 | −0.968061 | 4.041308 |
| Shared, biased initial criterion | 1.8 | 1.782685 | 6.144840 |
| Heterogeneous sensitivities | −1.5,−0.5,0.5,1.5,3.0 | 0.603850 (misspecified candidate) | 1604.753759 |

These are single-seed recovery checks, not evidence of unbiased estimation or reliable population-level interval coverage. The heterogeneous candidate is a numerical fit for diagnostic testing and must not be reported as a supported combined psychological score. Further replication across sample sizes, effects and bias values is needed before using this proposed extension for confirmatory inference.

An additional 20-seed check per scenario used d1=1.5, c1=.2 and five distinct left/right gaps. All 80 conditional numerical fits were eligible with model comparison deliberately skipped. Bias and RMSE concern meta-d′, not M-ratio:

| Generating meta-d′ | Total trials | Replicates | Bias | RMSE | Local profile interval coverage |
|---:|---:|---:|---:|---:|---:|
| 1.2 | 600 | 20 | −0.0389 | 0.2097 | 19/20 |
| 1.2 | 3000 | 20 | −0.0178 | 0.1055 | 19/20 |
| −1.0 | 600 | 20 | 0.0001 | 0.1288 | 20/20 |
| −1.0 | 3000 | 20 | 0.0401 | 0.1185 | 18/20 |

The final column checks the approximate local curvature interval only. It does not validate the separate word-pair bootstrap, and 20 replicates provide very imprecise coverage estimates. Exact seeds and executed results are in the evidence report.

The executed TypeScript/SciPy comparison across these four fixtures had maximum absolute meta-d′ error 2.55×10⁻⁷ and maximum absolute log-likelihood difference 2.18×10⁻⁴. A fresh installed-metadpy static comparison covered all 13 reference fixtures (seven eligible fits), with all statuses matching and maximum eligible meta-d′ error 1.615×10⁻⁶. The strongly biased static fixture retains the documented installed-likelihood fallback described in `SCORING.md`.

On the Huawei CPU validation host, a five-condition, 600-trial synthetic run required 5.934 seconds for the default 199-replicate model assessment; its LR and goodness-of-fit p-values were .47 and .54 with 199/199 fitting coverage. One hundred warm `comparison:'none'` fits took 4.428 seconds in total. These timings measure this host and fixture, not a browser performance guarantee. Run the assessment in a worker, cache by immutable run data, and avoid recomputing it for every render or each exploratory subgroup. The executed reports are stored in `evidence/joint-validation-v2.json` and `evidence/static-validation-v2.json`.
