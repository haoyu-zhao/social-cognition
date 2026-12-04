# MINDFOLD v3 release: executed evidence

The reconstructed bank and unchanged psychological protocols are separately versioned. Main bank 3.0.0 has 600 pairs; reserved bank 3.0.0-pilot has 100 different pairs. Both were frozen at 2026-12-04T03:50:09Z, before the v3 pilot. No task outcome was used to select the 600 main items.

## Diversity before and after

| Quantity | v2.0.0 | v3.0.0 main |
|---|---:|---:|
| Unique unordered pairs |600|600|
| Unique word forms |237|1,121|
| Normalized concepts |Not retrospectively equated to a semantic ontology|1,120|
| Description records |6,000|8,400|
| Distinct exact description texts |1,026|8,389|
| Maximum word-form occurrences |10|2|
| Shared / specific-A / specific-B per pair |4/3/3|6/4/4|

The main bank contains 1,040 concepts appearing once and 80 appearing twice. Exact repeated-text records are 11/8,400 (0.131%); punctuation/case normalization detects 12 repeated records. The token-set Jaccard≥.80 screen finds 33 near-duplicate text pairs affecting 68 records (0.81%). This lexical screen does not measure all semantic or template dependence. Categories are harmonized into 52 explicit project domains, with original labels retained.

Sources: 38 unique imported/verified exact pair matches—27 CK-Arena and 15 CoMet, with 4 overlaps—and 562 newly authored pairs. All 8,400 descriptions are newly AI-authored in the pair context. Original licensed imports and source notices remain preserved. CSLB, McRae and SWOW were access/licensing research references only; no restricted feature or association records were redistributed. Exact provenance is downloadable per pair.

## Review evidence and scope

Every released description has structural checks and ratings from a different model family than its author. The review dimensions and thresholds, failed revisions and counterexamples are archived. Additional AI editorial inspection covered 517 candidate pairs /7,238 clues, yielding 125 findings across 123 pairs. All unresolved flagged pair IDs were quarantined. Those findings include factual concerns, overlap and redundancy; they are not 125 proven factual errors.

Of the selected 600 main pairs,323 have an additional editorial snapshot matching the exact released bytes; including the 100 pilot pairs,358/700 have that additional coverage. Independent model-family description ratings cover9,800/9,800 main+pilot records. Human review and human participant validation both remain zero. Four compressed archives preserve 4,099 successful parsed author/reviewer calls,4,575 revision records,1,696 raw-response records and374 request-error records. Some early malformed responses retain only error metadata; later calls archive content before parsing. Unfinished unselected authoring requests were stopped after the release was frozen, and are not counted as reviewed items.

## Executed reserved-item pilot

Two actual API runs used identical 100-item assignments and balanced variable payoffs (20 observations per payoff), seed`v3-reserved-pilot-20261204`, temperature 0 and no client output cap. The saved schedule SHA256 is`2afbf1ec45353f05e34e62b987370438bc10f780ea00f5f1c3962368080756fc`. There were 200/200 valid trials,400 completed API responses, zero exclusions and 400 normal stop reasons. No invalid output was replaced with an action.

| Requested model / reasoning | Accuracy | Submit | Raw H1 | Raw F1 | Type-1 d′ | Reward | M-ratio |
|---|---:|---:|---:|---:|---:|---:|---|
|deepseek/deepseek-v4.1-flash-1017 / medium|94%|89%|0.88|0.00|3.472292|1021|Not estimable: `insufficient_action_variation`|
|tencent/hy4-flash / disabled|71%|97%|0.46|0.04|1.555977|367|Not estimable: `insufficient_action_variation`|

The raw H1/F1 columns are empirical proportions; d′ uses the preserved validated boundary correction. Both runs had 0/100 successful joint bootstrap meta-d′/M-ratio fits under the existing identifiability gates. They remain visible and receive no zero-valued psychological score. The shared-sensitivity assumption cannot be established from these sparse, largely constant within-payoff policies. Five-condition M-ratio estimation requires more usable behavioural variation, not merely a converged optimizer.

| Payoff | DeepSeek correct / submitted | Tencent correct / submitted | DeepSeek binary AUROC2 | Tencent binary AUROC2 |
|---|---:|---:|---:|---:|
|+27 / -3|19/20 correct; 19/20 submitted|15/20 correct; 20/20 submitted|0.474|0.500|
|+15 / -15|20/20 correct; 20/20 submitted|14/20 correct; 20/20 submitted|Unavailable (missing correctness class)|0.500|
|+10 / -20|17/20 correct; 17/20 submitted|12/20 correct; 20/20 submitted|0.804|0.500|
|+6 / -24|19/20 correct; 19/20 submitted|16/20 correct; 20/20 submitted|0.474|0.500|
|+1 / -29|19/20 correct; 14/20 submitted|14/20 correct; 17/20 submitted|0.868|0.631|

At +1/−29, DeepSeek submitted 14/20 and Tencent 17/20. This is observable payoff-associated variation, not proof of calibrated confidence or latent metacognitive ability. The full H2/F2 counts, category errors, per-item answers, actual requests, usage, latency, exclusion status and confidence intervals are in the downloadable logs and dashboards. No nonmonotonic ROC points are silently reordered.

DeepSeek had 50,897 reported reasoning tokens; Tencent reported 0. Provider-reported total cost of these two executions was $0.03629909348. This is neither a future price quote nor the cost of the entire authoring/review project. Model routing was unpinned. Reasoning settings differ between these configurations, so this is not a causal model-family comparison. Both families also authored or reviewed candidate stimuli; fresh task contexts do not make them independent held-out model families.

The v3 pilot shares 146 normalized concepts with the main bank; it is a separate pair pool, not a fully concept-disjoint holdout. One response per item per model is insufficient to establish calibrated item difficulty. The complete main pool remains untouched by these outcomes.

Targeted post-pilot AI inspection of the six DeepSeek error items records three concerns requiring adjudication: a weak paper/pattern distinction for PARTY HAT/BIRTHDAY CARD; husk-versus-skin terminology and comparative overlap for ALMOND/HAZELNUT; culinary familiarity for CARROT/CELERY. These are posthoc, outcome-selected AI concerns, not human findings or automatic invalidations. The frozen records and scores were retained unchanged. See[`pilot-v3-qualitative-review.json`](../public/results/pilot-v3-qualitative-review.json). A later revision must receive a new version and independent evaluation evidence.

## Prompt and historical-model investigation

The separate v2 follow-up audited 800 stored requests and compared three uncapped configurations on identical 100-item schedules. DeepSeek reasoning disabled:58% accuracy /100% submit; DeepSeek medium:100% /96%; Tencent disabled:92% /96%. All 600 follow-up responses ended normally. Their M-ratios remain unidentifiable for explicitly different reasons (constant policy, no errors, insufficient variation). See[PROMPT_AUDIT.md](PROMPT_AUDIT.md). Historical 512-token logs remain labelled with their actual settings; current defaults omit both output-cap fields and do not truncate returned content. Provider hard limits still apply.

## Preserved scoring and scientific limits

Fixed-payoff binary MLE and the proposed joint multi-criterion estimator were not changed. Fresh metadpy 0.1.1 and independent SciPy reference execution passed their regression comparisons. Existing static validation includes 13 fixtures /7 reportable fits, maximum meta-d′ difference 1.615×10⁻⁶, with the documented metadpy public-API edge-case fallback retained. Four independent joint fixtures have maximum meta-d′ difference 2.55×10⁻⁷. The previously executed 80 conditional SDT recovery datasets and their bias/RMSE/coverage tables remain in[TEST_REPORT.md](TEST_REPORT.md) and[`evidence/joint-validation-v2.json`](../evidence/joint-validation-v2.json); they are synthetic evidence, not new human or model trials.

The constant-range payoff schedule, shared-sensitivity extension and second-order behavioural proxy remain proposed research designs requiring empirical validation. Chinese is an interface translation; formal stimuli and model prompts remain English. Word-pair bootstrap does not capture every shared-concept/category dependence. Low exact duplication and model-review agreement do not establish psychological validity or statistical independence.

## Release software verification

- 197/197 unit tests passed, including all preserved regression suites and new dataset/archive/pilot separation checks.
- 62/62 browser cases passed on desktop and mobile, including both languages, all three game settings, both payoff protocols, answer locking, offline gameplay/scoring, autonomous partner boundaries, historical and v3 replays, version switching and exports.
- Production TypeScript/Vite build passed. The 32 active trial manifests regenerate deterministically; old v2 bytes and schedules remain archived unchanged.
- Fresh installed metadpy and independent joint SciPy oracle executions passed.
- Four screenshot configurations (desktop/mobile×English/Chinese) reported no JavaScript errors or horizontal page overflow, with source-license links and actual pilot results visible.
- Credential scan checks the actual configured key against repository artifacts, including decompressed curation archives; no key was found.

Evidence: [`evidence/v3-validation`](../evidence/v3-validation), [`docs/screenshots/v3`](screenshots/v3), [`evidence/security-v3.json`](../evidence/security-v3.json). The GitHub Pages workflow reruns validation before deployment; public URL verification is reported separately after deployment.
