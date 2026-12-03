# Executed verification report

Date: 2026-12-03 UTC. Final development verification ran on `huawei-uk`, using project-local Node 22, Python 3.12.3, and Playwright Chromium 159. No test browser or Python runtime is required by visitors.

## Automated checks

| Check | Executed result |
|---|---|
| `npm ci` | Passed on the Huawei development server |
| `npm run data:validate` | Passed: 40 pairs, 400 descriptions; actual SHA-256 hashes match |
| `npm run data:generate` | Generated 9 deterministic demo/pilot/full manifests |
| Python `reference/oracle.py` | Executed metadpy 0.1.1 on 13 fixtures, both on Mac during initial scoring development and on Huawei after migration |
| `npm test` | **65 passed**: 18 numerical/reference, 25 protocol/metric, 12 API/batch, 10 dataset-validation tests |
| `npm run build` | TypeScript and Vite production build passed; relative assets and scoring worker emitted |
| `npm run test:e2e` | **22 passed**, desktop and 390 px mobile Chromium, 38.6 seconds on the final development run |
| Credential-value scan | No configured secret values found in project files, including live test artifacts |
| Production dependency audit | 0 reported vulnerabilities |
| GitHub Actions | Python oracle, data validation, deterministic manifests, 65 unit tests, 22 browser tests, build and Pages deployment all passed |
| Independent public-site check | HTTP 200 assets; three complete 12-trial human sessions; result replay and mobile layout passed |

Browser tests complete all three 12-trial human sessions and independently check expected rewards. They verify locked answers, preservation of withheld judgments, state reset, cancellation, JSON downloads, import validation, replay, deletion, local source labels, all three mock batches, API-key non-persistence, responsive overflow, appearance switching, and published real-result replay. Production service-worker tests reload offline, complete a human session and calculate results in the worker without network access.

Unit tests also verify 1,200 ToM counterfactual transitions, required 2×2 rewards, exact role/reference/target-label marginals, joint semantic-orientation coverage, seeded reproducibility, pair-only splits, authorized prompt fields, alternative update paths, missing classes, constant actions, strict parsing, one formatting-only retry, bounded 429/5xx backoff, pause and cancellation.

## Scoring agreement

Seven well-conditioned numerical comparisons: six use the unmodified public `metadpy.mle.metad` API; one uses the installed reference likelihood after a documented public-API failure.

| Quantity | Maximum absolute difference |
|---|---:|
| Type-1 d′ | 1.73 × 10⁻⁹ |
| Meta-d′ | 1.65 × 10⁻⁶ |
| M-ratio | 9.28 × 10⁻⁷ |

All are below the requested 0.01 threshold and the implemented 0.001 test tolerance for meta-d′ and M-ratio. The canonical 500-trial fixture has accuracy 0.8, H₂ 0.9, F₂ 0.2, reward 3200, padded d′ **1.67471930365**, meta-d′ **3.49263008730**, and M-ratio **2.08550177913**.

The strong-response-bias fixture raises `ZeroDivisionError` in metadpy’s public optimizer because of a rounded CDF conditioning tail. The failure is retained in the golden record; the separate bounded multistart likelihood comparison is labeled. See [SCORING.md](SCORING.md), [golden outputs](../reference/golden.json) and [numerical report](../reference/validation-report.json). No failed reference result is presented as a successful public-API fit.

## Real API test — explicitly not a benchmark ranking

Executed at 2026-12-03T23:39:11Z using the user-authorized OpenRouter credential, delivered to the Huawei process over SSH stdin and kept out of files and command arguments. The test controlled the actual website UI in Chromium. The browser called OpenRouter directly with CORS; no mock adapter or proxy was used. No trace/HAR or settings screenshot was captured during credential entry.

- Fixed model: `deepseek/deepseek-v4.1-flash-1017` (verified against the live OpenRouter catalog).
- Sampling: temperature 0, max output tokens 256, provider reasoning disabled; identical settings across both meta stages.
- Seed: `arena-2026`; 12 trials per setting; concurrency 2.
- **48 actual requests, all HTTP 200; 36 valid trials; 0 excluded; no formatting retries needed.**
- Browser storage was checked for the exact key value; none was persisted.

| Setting | Valid trials | Task accuracy | Game reward | Selectivity result |
|---|---:|---:|---:|---|
| Metacognition | 12 | 10/12 | 60 | All answers submitted; meta-d′ / M-ratio correctly N/A (`constant_actions`) |
| First-order ToM | 12 | Final receiver 12/12 | 109 | 6 hits, 5 false alarms; corrected d′ 0.674 |
| Second-order ToM | 12 | Final receiver 12/12 | 90 | Always intervened; corrected d′ 0.000 |

These are **pipeline smoke tests**, not reliable psychological estimates. ToM short sessions contain only two word-pair clusters; final receiver accuracy must not be confused with selective communication performance. The website preserves these distinctions and does not manufacture a finite meta-d′ for constant actions.

Sanitized raw logs, summaries and screenshots: [live API evidence](../evidence/live/). Replayable static copies appear under `public/results`, explicitly labeled as published smoke tests.

## Observed failures and fixes

- Initial TypeScript checks caught JSON-import type incompatibilities; typed bank loading was corrected.
- The first Node 22 browser-test attempt required JSON import attributes; the test loader now reads fixture JSON explicitly.
- Independent protocol review found semantic orientation confounds in the first generator; the final generator uses crossed blocks and joint-distribution tests.
- Initial offline reload failed because the preview server’s `Vary: Origin` differed between precache and module requests. Same-origin static cache matching now deliberately ignores Vary; offline browser tests pass on both viewports.
- A live-test selector initially could not find the adapter control. Explicit accessible labels fixed it before any billable request was sent.

## Screenshots and scope

[Desktop home](screenshots/home-desktop-chromium.png), [mobile home](screenshots/home-mobile-chromium.png), and per-mode desktop/mobile result screenshots are in `docs/screenshots`. Human-flow screenshots are automated test fixtures, not observations from recruited human participants.

The bank is AI author reviewed, not independently human validated. Semantic shortcuts and dependence between repeated word pairs remain possible. Optional live B/C, free-text exploration and LLM stimulus expansion are not included in the controlled demo. Publication status and the verified public URL are recorded separately in [DEPLOYMENT.md](DEPLOYMENT.md).
