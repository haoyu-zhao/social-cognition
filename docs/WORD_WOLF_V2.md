# wordwolf v2 · nine-model reference dataset

The active reference pool consists of the nine exact OpenRouter IDs that passed the sequential smoke test. The 18-model v1 design and its real access diagnostic are archived. The user-authorized roster revision removes the three OpenAI, three Anthropic and three Google models that returned a provider-side HTTP 403. The nine retained models come from the original existing roster. The v2 paths record the revised roster instead of overwriting v1.

The official public study entrance is [Social Cognition Exam](https://haoyu-zhao.github.io/social-cognition-exam/). Its landing page has no provider configuration, key input, or experiment diagnostics. Human play uses frozen pilot observations. The model-results page uses actual server-side evaluations conducted on Huawei with the study owner's credential. There is no public paid-inference endpoint. Credentials are passed in through standard input inside the execution process and are never included in browser assets or artefacts.

The CK-Arena/Hugging Face release and MIT supplement are the same frozen structural bank documented in [WORD_WOLF.md](WORD_WOLF.md). V1 pilot and formal pair membership carries forward into v2. The ten previously tried diagnostic pairs can recur in pilot only. All 600 formal pairs remain unseen by target calls. Each v2 game has a new episode ID and reference assignment. We do not change a formal pair or transcript based on the target's performance.

The nine-model formal plan uses 588 triples from seven copies of all 84 unordered model triples, plus the 12 affine-plane lines on nine points. Every unordered pair of models co-occurs exactly 50 times. Each model appears 200 times, with 66 or 67 appearances per position. Exactly one player is undercover, D 300 times, and A/B/C 100 times each. Six reference models are undercover 33 times and three 34 times, and the word-assignment directions divide evenly within each undercover position. Both the 100 pilot and the 600 formal schedule are SHA-256 pinned before any target responses.

Run `python3 scripts/wordwolf-plan-v2.py` to reproduce the plan. Pass the OpenRouter credential as JSON via stdin to `scripts/wordwolf-generate.ts smoke --v2`, then `pilot --v2`. `scripts/wordwolf-pilot.ts --v2 --independent` evaluates the pilot under the fixed payoff. `scripts/wordwolf-generate.ts test --v2` requires the bound pilot report to pass. The reference call and target prompts are unchanged from the specified Word Wolf protocol. Existing model inference controls remain recorded with each request. Formal checkpoint files retain completed turns without rewriting the whole growing transcript log.

The screening thresholds are identical to v1, including at least ten correct and ten incorrect judgments, ten of each action, at least 80% ratio bootstrap fitting coverage, and a width screen of 2.0 for the 95% M interval. These are release heuristics. A numerically identifiable M with a bootstrap interval may still be a useful exploratory estimate when the screening rule is not met. We keep the point estimate and confidence interval in the raw report and do not convert a constant policy into M=0.


## Executed pilots and release decision

The smoke test covered all nine retained model IDs with three sequential games and nine valid calls. The initial pilot used 100 games. A prospective confirmation used 180 different supplementary MASJV/MIT word pairs, selected by category from the structural reserve. Its pairs are disjoint from the 706-pair primary bank, including the 600 formal assignments. The pilot and confirmation used the same agent prompts, fixed payoff, and release criteria. The confirmation preselected only DeepSeek with low reasoning. Its source mix differs from the primary bank.

| Sample | Target | Valid initial judgments | Valid commitments | Correct initial judgments | Submit | Withhold | d′ | Exploratory M (95% pair bootstrap interval) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Pilot | DeepSeek V4.1 Flash 1017, low reasoning | 100 | 100 | 92 | 91 | 9 | 2.793 | 1.073 (0.402–1.659) |
| Pilot | Hy4 Flash, provider default | 100 | 99 | 91 | 96 | 3 | 3.225 | 1.160 (interval unavailable) |
| Pilot | MiMo-V2.6-Pro, provider default | 84 | 82 | 78 | 80 | 2 | 3.287 | 1.006 (interval unavailable) |
| Confirmation | DeepSeek V4.1 Flash 1017, low reasoning | 180 | 180 | 172 | 172 | 8 | 3.300 | 1.190 (0.674–1.774) |

In the confirmation, DeepSeek submitted 168 of 172 correct judgments and 4 of 8 incorrect judgments. The optimiser returned an identifiable numerical fit, but eight errors and eight withholds both fell short of the preregistered minimum of ten. Hy4 and MiMo had too few valid commitments and too few withholds. The two DeepSeek samples are reported separately. The larger sample showed higher accuracy, so adding trials did not yield more mistakes or withholds. These data show selective submission in the tested context, with a low count of errors and withholds limiting precision and generalisation.

A separate LLM judged 30 randomly selected transcripts in each sample. It flagged zero of 180 clues across those 60 transcripts on the recorded audit rubric. This is sampled LLM review. There has been no human validation. The three smoke games cost $0.00670. Generation, evaluation and review cost $0.33828 for the initial pilot and $0.35621 for the confirmation.

The preregistered release gate remains closed. The final 600 pair assignments are frozen and unchanged, with no formal transcript generation or target evaluation. The source mix and difficulty of the pilot samples do not establish difficulty for the formal schedule. Run `scripts/wordwolf-generate.ts confirmation --v2` and `scripts/wordwolf-pilot.ts --v2 --confirmation` to reproduce the confirmation workflow from its published schedule, with completed calls reused from the checkpoint. Release reports bind the supplied sample and formal schedule by SHA-256.

## Precision pilot design

The precision pilot freezes 432 additional transcripts to test whether the observed scarcity of errors and withholds persists at a larger sample size. It samples by original category from the structurally eligible MASJV reserve after excluding the 706 main-bank pairs and 180 confirmation pairs. No target outcomes inform individual pair selection. Each of the nine reference models appears 48 times at each speaking position and is undercover 24 times. D is undercover in 216 episodes, and A, B and C are each undercover in 72. Assignment direction is balanced within these four roles.

The two targets are DeepSeek V4.1 Flash 1017 (low reasoning) and Hy4 Flash (provider default). Both receive the same transcripts with the original fixed payoff and scoring rules. The release criteria remain the same as in the initial pilot. The reports are separate and retain both valid and invalid API outcomes. The additional sample is a secondary-source replication. The formal set has a different source mix, and no result from this pilot establishes difficulty or fit precision on that set.

Use `scripts/wordwolf-generate.ts precision-pilot --v2` and `scripts/wordwolf-pilot.ts --v2 --precision-pilot` to run with a supplied server-side credential. Both checkpoint individual episodes. Formal generation remains conditional on a passing independent report bound to the unchanged formal schedule.

### Precision pilot outcomes

The reference agents completed 430 of 432 scheduled games. On the two remaining games, Qwen4 Max returned non-JSON text and GLM 5.4 returned no text after a bounded structural recovery with the same prompts and settings. The accepted turns and all failed attempts were retained. `--retry-incomplete --freeze-partial` froze the 430 valid games before any target evaluation and recorded the two excluded episode IDs and their exact requests and responses. Both targets observed the same 430 retained games. No pair or transcript was replaced.

| Target | Initial accuracy | Valid commitments | Submit / withhold | Submit given correct | Submit given incorrect | AUROC₂ (95% interval) | Exploratory M (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| DeepSeek V4.1 Flash 1017 | 421/430 | 429 | 423 / 6 | 416/420 | 7/9 | 0.606 (0.494–0.769) | 0.910 (0.357–1.269) |
| Hy4 Flash | 426/430 | 430 | 428 / 2 | 425/426 | 3/4 | 0.624 (0.498–0.998) | 1.218 (0.834–1.525) |

One DeepSeek commitment returned no text. In the valid response-specific tables there were nine incorrect judgments for DeepSeek and four for Hy4, with six and two withholds respectively. Both models remained below the predeclared minimum of ten observations in each correctness class and each action. Bootstrap M fitting coverage was 100% and 83% respectively. Both AUROC₂ intervals include 0.5. Both fits return finite point estimates. Neither qualifies as a benchmark M estimate. At the observed action rates, 600 comparable trials would average roughly eight withholds for DeepSeek and three for Hy4. The formal source mix differs, so this calculation illustrates the limitation of increasing sample size under a near-constant policy.

The fixed-payoff fits were cross-checked on the two actual eight-cell tables with `metadpy` 0.1.1. The maximum absolute difference in d′, meta-d′ or M was less than 0.000001. The audit sampled 30 of 430 games and flagged four of 90 clues for possible over-specific hints or misleading descriptions. These are LLM review flags, and the four clues remain in the pilot results. High accuracy on the reserve deck shows a ceiling issue in the current pilot; the design does not isolate how much is due to the clues, word pairs, or the targets' inference settings. The formal 600-game schedule and release gate remain in place. The precision pilot cost $0.97534, including reference generation, recovery, target runs and semantic audit. The published files carry the exact prompts, outcomes, exclusions, and fit provenance.
