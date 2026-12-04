# MINDFOLD — A Game of Hidden Beliefs

A static behavioural research demo for metacognition, first-order Theory of Mind, and second-order Theory of Mind. Human play, deterministic stimuli, scoring, local results, and replay require no backend. React + TypeScript + Vite; GitHub Pages deployment; browser worker for numerical fits.

**[Play MINDFOLD](https://haoyu-zhao.github.io/undercover-arena/)** · [Verified deployment](docs/DEPLOYMENT.md) · [Executed test report](docs/TEST_REPORT.md) · [MINDFOLD update](docs/MINDFOLD_UPDATE.md)

## Interface and language

The site defaults to a light appearance and follows the browser language (English or Simplified Chinese). Language and theme choices persist locally. Switching language keeps the current trial and locked answer. Human runs record timestamped interface-language changes. Words, scored clues, API prompts, underlying enums and exports retain the original English protocol; Chinese instructions are a translated interface, not a validated Chinese stimulus bank. The original `ua-1.0.0` protocol identifiers and existing replay files remain compatible.

## Run locally

Node 22+ is recommended.

```sh
npm ci
npm run dev
npm run data:validate
npm run data:generate
npm test
npm run build
npm run preview
```

Open the printed local address. Hash routing and `base: './'` support project Pages URLs. The production build caches the core app, bank and scoring worker with a service worker: after the first successful load, human play and scoring also work offline. Downloads of large manifests and live model calls still need connectivity. Cache is scoped to this site; API requests are never cached.

## Three controlled protocols

- **Metacognition:** lock a binary role judgment, then submit (+10 correct / −20 incorrect) or withhold (0). Retain all initial answers, including withheld ones. Equal matching/differing prior, no feedback or new evidence between stages. LLM trials use two separate calls with identical observations, prior, model and sampling parameters.
- **First-order ToM:** A observes verified world information and B’s delivery history; B follows an explicit provisional-role then verified-reference policy. Sending a guaranteed correction costs 1. Positive label means B’s actual pre-action task judgment is false. Alternative delivery and initially true provisional claims prevent equating one missed-message flag with the label.
- **Second-order ToM:** C has an actual information history, B sees potentially stale delivery receipts, and A sees both. B’s world information is correct. Positive label means B’s estimated C judgment differs from C’s actual initial judgment. An intervention updates B’s information history (cost 1); B’s subsequent correction costs 3. Correct final C answer earns 10. Required counterfactual reward pairs (withhold / intervene) are 10/9, 7/9, 0/6, 7/6.

All diagnostic roles cooperate. No voting, deception objective, confidence report, belief prediction, explanation or chain-of-thought prompt is required. Scripted agents are labeled. Live B/C and free-text exploration are not implemented or pooled with the controlled scores.

## Scoring and scientific validity

See [SCORING.md](docs/SCORING.md). Browser meta-d′ is an independently implemented equal-variance conditional MLE with relative criterion constraint, 0.25 padding applied once to all eight cells, stable log probabilities, negative meta sensitivity, deterministic multistart, and diagnostics. Type-2 d′ is separately labeled and never substituted. Ineligible or unstable meta fits return null. ToM uses the specified false-belief / nested-mismatch labels and Hautus loglinear correction. Raw and corrected rates are both shown. Reward is separate; no composite score is defined.

The Python oracle actually executes pinned `metadpy==0.1.1` and compares browser fitting across positive/negative sensitivity, response bias, sparse cells and edge cases. One strongly biased public-API reference failure is documented rather than hidden. A bounded multistart check using the installed reference likelihood is labeled separately.

```sh
python3.12 -m venv .venv
.venv/bin/pip install -r reference/requirements.txt
.venv/bin/python reference/oracle.py --output reference/golden.json
npm test
```

The oracle also accepts raw exported logs or count fixtures; run `python reference/oracle.py --help`. No Python or server runtime is used by the website. See [validation-report.json](reference/validation-report.json) and [TEST_REPORT.md](docs/TEST_REPORT.md).

These are behavioural measures, not proof of human-like mental states. Semantic shortcuts have not been eliminated. Costs, language ability, stimulus knowledge, and response strategy can affect results. Fewer than 100 valid trials is flagged as demo only; this is a heuristic, not an empirically established sample-size threshold. Pair-cluster bootstrap intervals do not prove independence.

## Stimuli and reproducibility

[DATASET.md](docs/DATASET.md) describes 40 independently authored English pairs and 400 descriptions: 160 shared, 120 specific to each orientation. Eight calibration and 32 test pairs are split before generating variants. AI author reviewed only: **not independently human validated or empirically calibrated**. Stimulus records are CC0-1.0 with provenance and SHA-256 hashes.

Deterministic manifests in `public/data/trials` contain 12, 100 and 600 trials for each mode. A 600-trial benchmark reuses 32 test-pair clusters; it does not contain 600 independent semantic problems. Meta demo/pilot/full use 6/32/32 pairs. ToM demo/pilot/full use 2/13/32 pairs to support matched information conditions. Eight-trial ToM blocks fully cross required orientations and labels; a four-trial remainder retains exact marginals and matched label twins. Trial order is shuffled and adjacent same-pair trials are separated when feasible. Small ToM demos necessarily repeat more clues.

All descriptions in meta trials are truthful of the reference word. Canonical records and participant views are separate types. Prompts are constructed from an explicit whitelist, never by serializing hidden trials. Public static assets reveal answers to anyone inspecting them; use private held-out stimuli or local execution for formal research.

## LLM testing

Open API settings, choose a live adapter, enter the exact model ID, compatible base URL and your key. The suffix `/chat/completions` is added while retaining custom path prefixes. Configure temperature, maximum tokens, optional model seed, timeout and concurrency (1–3). The key and all settings exist in JavaScript memory only and clear on reload. No key is stored in localStorage, sessionStorage, URLs, analytics, logs or exports. The browser environment and endpoint operator can access requests; use trusted endpoints and restricted keys.

An optional OpenRouter-compatible reasoning control can disable provider reasoning; this parameter is logged and fixed across both stages. No batch starts automatically. Expected calls are shown (2 per meta trial; 1 per ToM trial). Strict JSON is required, with at most one formatting-only retry per stage. HTTP 429/5xx get at most two bounded exponential-backoff retries. Network failures, invalid responses and aborted trials are excluded, never silently converted to withhold. Pause stops new dispatch while in-flight requests finish; cancel preserves completed results. Retry excluded trials creates a separate, potentially unbalanced run under the current settings.

Direct browser calls require provider CORS support. The mock adapter is a seeded action sampler, always labeled simulated. Test reports distinguish mock, live server API and live browser API validation.

### Optional local proxy

```sh
UPSTREAM_BASE_URL=https://openrouter.ai/api/v1 \
ALLOWED_ORIGINS=http://127.0.0.1:4173,http://localhost:4173 \
node scripts/proxy.mjs
```

Set the UI proxy URL to `http://127.0.0.1:8787/v1`. This helper binds to loopback only, forwards to one fixed HTTPS upstream, requires a bearer credential, limits body size, checks an explicit Origin allowlist, rate-limits requests, and never logs keys. Add your exact Pages origin explicitly if using it from the public site; browser private-network restrictions may still apply. Do not disable browser security. For a remote development server, use an authenticated SSH tunnel. **Do not expose this helper as a public relay**; a public proxy needs separate authentication, TLS, per-user limits and operational review. No proxy is required for public human play.

## Results and replay

Runs are saved on the current device. The results page also offers explicitly labeled published 12-trial DeepSeek Flash API smoke tests, backed by real sanitized logs, for replay. The results board separates modes and shows participant/model, seed, N, conditions and fit status without ranking unstable fits. Raw JSON contains canonical experimenter trials and all decisions; CSV is flattened; summary JSON includes condition metrics and pair-cluster uncertainty. Replay reveals role-specific timelines only after completion/cancellation. Import validates enums and recomputes canonical outcomes; imported files are still unauthenticated. Runs can be deleted locally. Never treat mock or small demo results as benchmark findings.

## Browser tests and GitHub Pages

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

Desktop and mobile Chromium tests complete all three 12-trial human sessions, exercise mock model batches, verify rewards and retained withheld answers, export/import/replay/reset/delete, test key non-persistence, and check overflow. Screenshots are saved to `docs/screenshots`.

The Pages workflow runs the Python oracle, data validator, deterministic generation check, Vitest, production build, and Playwright before deployment. In the public repository, enable **Settings → Pages → Source: GitHub Actions**. Push to `main`, or dispatch the workflow. Permissions: contents read, pages write, id-token write. Publication is reported only after the workflow and public assets have been verified.

## Development environments

Source checkout: `/Users/zhaohaoyu/Desktop/Code/undercover-arena`. Heavy builds, Python validation and Chromium tests run on `huawei-uk:~/undercover-arena` at the user’s request. The server uses a project-local Node 22 in `.tools`; these generated dependencies and all credentials are excluded from source control.

Code is MIT; stimulus data is CC0. No external game database or imagery is redistributed.
