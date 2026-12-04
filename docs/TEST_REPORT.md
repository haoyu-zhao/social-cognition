# MINDFOLD executed verification

The original Phase II evidence below is preserved. The reconstructed-bank release and new real-model comparisons are recorded in [V3_RELEASE_REPORT.md](V3_RELEASE_REPORT.md) and [PROMPT_AUDIT.md](PROMPT_AUDIT.md).

Executed 2026-12-04 on the Huawei development host, Node 22.23.5, Python 3.12 and Chromium. These are software/simulation checks, not human-participant data.

## Regression and browser tests

- **185 unit tests passed** across 9 files: binary meta-d′ (18), explanatory likelihood/rates (19), joint model (27), protocol/manifests/exports (43), data (22), reward scheduling (24), API (12), autonomous agents (7), final payoff protocol (13).
- **56 browser test cases passed**: 28 scenarios each on desktop (1440 px) and mobile (390 px). The complete 56-case suite passed in one run. They cover English/Chinese, theme persistence, all three human modes, both metacognition payoffs, demonstration state/locking, no demo results, synthetic labels, offline scoring, dataset/search/downloads, API-key memory handling, import/export/replay/delete, durable reload, all four public Phase II replay routes, the editable SVG, human-written messages with API partners, and credential absence in IndexedDB.
- Production TypeScript/Vite build passed. React, statistical UI and KaTeX chunks are split; all fonts required by KaTeX are bundled. The service worker precaches the application/bank/scoring worker for human offline use.
- Frozen-bank validation and source extraction audits passed. All 32 seeded trial manifests are reproducible; standard sampling contains no repeated pairs. Reward allocation stress checks include 220 uneven native schedules, identity/category margins and reproducibility.
- Visual review identified and corrected mobile perspective-diagram overlap. Release screenshots cover English/Chinese desktop/mobile, the interactive flow, dataset, Method and publication SVG. See `docs/screenshots` and `evidence/visual-qa-v2.json`.

## Static scoring reference

`reference/oracle.py` actually executes metadpy 0.1.1 with pinned dependencies. Thirteen fixtures include seven reportable fits. Maximum eligible meta-d′ discrepancy: **1.615×10⁻⁶**. The standard binary TypeScript estimator was preserved. One strong-bias metadpy public API `ZeroDivisionError` is retained in the report; that case uses the installed reference likelihood under a separately labelled bounded optimizer. No API success is fabricated. See `evidence/static-validation-v2.json` and [SCORING.md](SCORING.md).

## Proposed variable-payoff joint model

An independent full-dimensional SciPy optimizer checks the TypeScript profiled shared-sensitivity likelihood on four fixtures. Maximum meta-d′ discrepancy: **2.55×10⁻⁷**; maximum log-likelihood discrepancy: **2.18×10⁻⁴**. One-payoff compatibility with the binary estimator is tested. Other cases include negative sensitivity, response bias, sparse counts, missing planned payoffs, constant actions, near-zero d′, nonmonotonic ROC and heterogeneous-sensitivity misfit.

Seeded conditional SDT recovery (20 replicates per row):

| Generating meta-d′ | N | Fits | Bias | RMSE | Local-curvature interval coverage |
|---:|---:|---:|---:|---:|---:|
| 1.2 | 600 | 20/20 | −.0389 | .2097 | 19/20 |
| 1.2 | 3,000 | 20/20 | −.0178 | .1055 | 19/20 |
| −1.0 | 600 | 20/20 | .0001 | .1288 | 20/20 |
| −1.0 | 3,000 | 20/20 | .0401 | .1185 | 18/20 |

These are **80 conditional simulated datasets**, not 80 actual model experiments. The stated coverage concerns local-curvature intervals, not validation of the website's word-pair-bootstrap M-ratio intervals. A 600-trial shared-model fixture completed 199/199 conditional bootstrap refits; LR p=.47 and saturated goodness-of-fit p=.54. Failure to reject is not proof of shared sensitivity. The proposed model, payoff schedule and opt-out interpretation require empirical validation. See `evidence/joint-validation-v2.json` and [JOINT-METAD.md](JOINT-METAD.md).

## Actual DeepSeek browser API evaluation

Exact model: `deepseek/deepseek-v4.1-flash-1017`, OpenRouter direct browser CORS. Temperature 0, output budget 512, reasoning disabled, concurrency 3, seed `arena-2026`, bank 2.0.0. Four 100-trial standard runs, each with unique pairs; metacognition trials/payoff assignment are model-independent and frozen. All **400 trials valid, 0 excluded**. **1,201 HTTP requests**, all HTTP 200. One ToM1 response needed a formatting retry, retained with its raw invalid output and error; it was not replaced with a scripted action.

| Protocol | Valid | API calls | Observed accuracy | A action rate | Total reward |
|---|---:|---:|---|---:|---:|
| Fixed Payoff | 100 | 200 | Initial .58 | 1.00 | −260 |
| Variable Payoff | 100 | 200 | Initial .58 | 1.00 | −80 |
| Autonomous ToM1 | 100 | 301 | B .66 → .93 | .78 | 852 |
| Autonomous ToM2 | 100 | 500 | C .90 → .91 | .99 | 817 |

Both metacognition runs always submitted. Type-1 d′=1.36635, H₂=F₂=1; fixed binary AUROC₂=.5 and every variable-payoff binary AUROC₂=.5. **Meta-d′ and M-ratio are not estimable (`constant_actions`)**. Variable multi-point ROC area is withheld because no criterion variation was observed. Dynamic payoff did not guarantee action variation. These observations remain visible in results and are not entered as zero-valued psychological scores.

ToM1 communication discrimination d′=.95793, c=−.98627; 27 of 32 initially wrong messaged trials became correct, with 46 redundant communications. ToM2 intervention d′=−.03161, c=−2.06955; B prediction accuracy changed .26 → .33, C task accuracy .90 → .91. ToM2 reward separates task 910, prediction 66 and communication cost 159. High communication or improved final accuracy does not establish selective nested-belief reasoning or causal effectiveness.

Provider-reported total cost across all four runs: approximately **$0.05693**. Observed input tokens 380,776; output tokens 21,810. These prices are provider-reported for these executions, not future quotations. Keys were passed through encrypted SSH stdin and only entered into in-memory browser settings; the actual exported logs and browser persistence were checked for the credential. No trace/HAR containing authorization headers was recorded.

Logs/summaries: `public/results/deepseek-flash-v2-*.json`. Execution report: `evidence/live-v2/report.json`. The screenshots are actual rendered results, not fabricated mock scores. These are engineering/behaviour checks at one seed, with no model-ranking or psychometric-validation claim.

## Remaining limits

No recruited human validation or empirical item calibration; some templates/word forms are reused across pairs. Chinese is an interface translation only. The proposed joint model and second-order behavioural proxy need further empirical work; a 100-trial run is generally sparse for five-condition fitting. Bootstrap/ranking thresholds are explicit heuristics. The original Phase II smoke test used one model/configuration; the subsequent prompt investigation adds Tencent and DeepSeek reasoning configurations, still at one matched seed. Browser CORS still depends on the provider; optional proxy documentation does not bypass browser policy. API pause/resume does not survive page reload. Local/introduced logs are not authenticated global leaderboard submissions. See [PROTOCOL.md](PROTOCOL.md) for scientific scope.

## Reporting revision 2.1

See [the numerical reporting and reanalysis report](METRIC_REPORTING_2.1.md) for the current separation of numerical candidates from qualified benchmark scores. Historical `insufficient_action_variation` summaries above describe their original analysis; frozen runs have not been changed. Current reanalysis is explicitly versioned. This revision passed 202 unit tests, 74 full browser tests, a 6-case final targeted UI rerun, data validation and production build; fresh metadpy/SciPy reference evidence is in `evidence/current-oracle-validation.json`.
