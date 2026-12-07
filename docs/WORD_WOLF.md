# wordwolf · Social Cognition metacognition benchmark v1

Word Wolf uses four players with three copies of one word and one copy of a different word. Each player receives only their own word. Reference agents A, B and C play in order during construction. A sees its own word, B also sees A's actual description, and C sees both actual earlier descriptions. Each reference observation is isolated. In the subsequent evaluation, D observes the same immutable transcript as any other target and never produces a description. Stage 2 appends the actual locked answer and numerical payoff to the complete Stage 1 history.

The current release includes a planned full schedule and a **10-episode access diagnostic**, using eligible assignments from the independent pilot. The report gate is closed for the 600 formal episodes. Historical MINDFOLD data, result URLs, and Theory of Mind experiment code remain in the archive. Reference observation and action records can support future Word Wolf belief recording or communication without changing frozen metacognition observations.

## Sources and structural import

- **CK-Arena** (Xu, Deng, Zhou and Zhong, arXiv:2505.17512). The GitHub path `data/word_list_1/en_628` is an English source tree. The GitHub repository has no repository licence recorded. For redistribution this release uses the authors' Apache-2.0 [Hugging Face release](https://huggingface.co/datasets/Xushuhaha/CK-Arena), pinned to `e5d86a966c0a74890641ebce699e53ec217fe4f8`. The actual licensed directory at that revision is `word_list_1/en_529`. For comparison, the GitHub `en_628` tree at `5f8e514b013740870d8624fcb2423608604ce6f6` contains 510 unique structurally valid pairs after parsing line comments and trailing commas. The versions share 509 pairs. One pair occurs only in the unlicensed GitHub tree and eight only in the licensed Hugging Face release. All 21 original adjective, adverb, verb and noun-category JSON files are retained in [data_sources/wordwolf](../data_sources/wordwolf). The `tested` tree is downstream material from the source and is not an additional word-pair bank. The licensed import processes 531 rows, collapses 14 identical unordered occurrences, and retains **517 unique CK-Arena pairs**. Each retained pair preserves the original words and records the source file and zero-based source row. Duplicate source-category occurrences are retained as provenance.
- **MASJV/undercover-game**, pinned to `f6401081721c74ccc131e551ffeea4f0e0b0fd38`. Its [MIT-licensed deck](https://github.com/MASJV/undercover-game/blob/f6401081721c74ccc131e551ffeea4f0e0b0fd38/words.json) stores category objects with a `pairs` array. We sample the 189 extra unique pairs necessary for 706 disjoint planned episodes. We preserve the `c` and `m` strings and original category keys and retain their copyright notice. Source hints `cd` and `md` are not included in derived pairs or model inputs.
- **undercover.gg** publishes an HTML word list with category/difficulty fields. Its [Terms of Service](https://undercover.gg/terms) restrict redistribution. This release uses no pairs from that site.

The parser accepts pairs of nonempty strings, excludes structurally malformed or identical entries, and collapses duplicate and reversed duplicate pairs using whitespace-normalized Unicode casefolded keys. It preserves original spelling and casing in observations and parses documented line comments without changing source bytes. There is no semantic filtering or use of model behaviour in selecting the split. The bank contains 706 pairs and `bank-manifest.json` pins the bank and schedules.

| Planned split | Episodes | CK-Arena | MIT supplement |
|---|---:|---:|---:|
| Smoke | 6 | 4 | 2 |
| Independent pilot | 100 | 72 | 28 |
| Formal test | 600 | 441 | 159 |

Names of upstream directories do not substitute for observed row counts. Original files, licence terms, and the structural import audit are versioned separately from game transcripts.

## Assignment before any calls

The seed is 261207, with functional offsets for each split and stage. Stratified proportional sampling rounds quotas by largest remainder over source/category groups. The split sets are pair-disjoint. Randomized cyclic model triples and leftover slots yield the following **actual plan**. Slot and item order are seed randomized so model roles are not assigned based on word category or performance. The public schedules include full model-by-position, role and category cross-tables.

- Exactly 600 episodes and 1,800 reference appearances. Every roster model appears 100 times.
- Every model appears 33 or 34 times in each speaking position.
- D is undercover 300 times. A, B and C are each undercover 100 times. In every episode exactly one player is undercover.
- Twelve reference models appear as undercover 17 times each. Six appear 16 times.
- Each unordered model pairing co-occurs 11–13 times (42 pairs at 11, 105 at 12, six at 13).
- For every undercover-position stratum, half the episodes use each assignment direction. Game ordering and payoff allocations are defined separately.

The 18 model IDs and families in [official_models.json](../configs/official_models.json) are authoritative. Before calls, the [OpenRouter catalog](https://openrouter.ai/api/v1/models) is checked for exact chat model IDs, supported temperature parameters and reported reasoning capabilities. Unsupported temperature is omitted. Reference calls use low reasoning where mandatory and supported, disable it when the catalog lists that option for optional reasoning, and otherwise use provider defaults. Pilot target configurations are fixed separately in [wordwolf.json](../configs/wordwolf.json). Output caps are omitted. Request metadata, returned model and provider, generation IDs, finish reasons, token usage, actual returned cost and a separately marked catalog-price estimate are recorded. Provider routing is uncontrolled. No alternative model ID replaces a scheduled model.

## Smoke and pilot findings

All 18 exact IDs were listed. Nine returned a provider terms-related HTTP 403 with the configured OpenRouter access: GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Luna, Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4 Argon, Gemini 4 Carbon, and Gemini 4 Hydrogen. The remaining nine returned schema-valid clues. Where a previous speaker prevented a smoke episode from advancing, standalone probes checked previously uncalled models. Standalone probes never substituted for an actual turn in a scheduled episode.

Only 10 of the original 100 pilot assignments had three reachable models. These ten distinct episodes were generated sequentially with the planned agents, 30 successful reference calls, and approximately $0.01552 reported generation cost. Their D roles were four undercover and six civilian. All 30 clues passed direct assigned-word checks. An independent call reviewed the 30 clues for truthful applicability, meaning, and accidental disclosure, with no flags. This is a development LLM audit, not human semantic validation. Four review replies enclosed JSON in Markdown; their records were interpreted offline with the original replies preserved. The reference and target API action schemas are strict JSON.

| Fixed-payoff target | Correct | H₁ | F₁ | d′ | Submit | Withhold | H₂ | F₂ | AUROC₂ | Numerical M |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| DeepSeek V4.1 Flash, low reasoning | 9/10 | .75 | 0 | 1.990 | 8/10 | 2/10 | .889 | 0 | .944 | 1.297 |
| HY4 Flash, provider default reasoning | 9/10 | 1 | .167 | 2.073 | 9/10 | 1/10 | .889 | 1 | .444 | .139 |

Each target made exactly one error. Numerical point fits are stored separately from the qualified M field, which is null for both. The binomial accuracy intervals are approximately 0.596–0.982 for both, conditional on this access-selected group of ten. The diagnostic does not establish performance under the full roster, measurement precision, or an advantage for either model. GPT-6 Luna, the third planned pilot target, could not be evaluated because of the verified access restriction.

The pilot report records approximately $0.03352 including the diagnostic generation, target evaluation and semantic review. A mechanical extrapolation of this generation charge is about $0.93 for 600 episodes using the same observed mix; the nine inaccessible models are absent from that mix. The projection is therefore not an all-roster budget estimate. The [catalog-price scenarios](../public/data/wordwolf/v1/budget-scenarios.json) include all 18 models and 100 calls each. At 250 input and 50 output tokens per call the total is $2.00. At 350 and 300 it is $7.38, and at 500 and 1,200 it is $25.89. These scenarios include reasoning within output tokens and exclude retries. The highest scenario exceeds the $20 operational stop. The nine denied models have no measured token lengths in this run.

## Scores and replay

The fixed-payoff point estimator follows the existing metadpy-checked response-specific SDT implementation. Ground truth, locked identity judgment and submission produce eight counts. Correct and incorrect submissions earn +10 or −20. Withholding returns 0. Variable payoff uses the existing joint criterion likelihood when explicitly selected. First-order cognition uses all valid identity answers, including where a later action call failed. The joint fit uses only records with both decisions. The Type-2 AUROC in fixed mode is the binary action ROC area. Submit/Withhold is an implicit ordered evidence measure whose scientific interpretation requires validation. Same-model and family occurrence flags and exact speaking positions are preserved in every target result.

The [hierarchical runner](../scripts/wordwolf-hmetad.R) uses the relative criterion parameterization of [hmetad](https://metacoglab.github.io/hmetad/) for a fixed payoff, following [Fleming (2017)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5858026/). It builds a hierarchical model of d′, response bias, response-specific thresholds and log M from binary action categories. Target configurations serve as groups. It reports posterior medians and 95% credible intervals after convergence, effective sample size and first-order sensitivity screens. The group-level estimate is conditional on the model and prior. Run with R and jsonlite, brms, hmetad and posterior installed. The ten-episode diagnostic does not meet the group/observation screen and has no posterior estimate.

## Reproduction and release

`python3 scripts/wordwolf-plan.py` reconstructs the disjoint plan without a network or model results. Supply the existing OpenRouter key as JSON on standard input for paid requests. `npx tsx scripts/wordwolf-generate.ts smoke` runs the sequential smoke. `npx tsx scripts/wordwolf-coverage.ts` checks remaining model access. A normal `wordwolf-generate.ts pilot` uses the entire scheduled pilot after roster coverage passes. `--available-only` exists to reproduce this separately labelled diagnostic. `npx tsx scripts/wordwolf-pilot.ts --independent` assesses the full pilot. Omitting that flag assesses the access diagnostic. `wordwolf-generate.ts test` verifies the pilot report, frozen pilot hash, formal schedule hash and roster access before calls.

Checkpoint files keep every accepted turn and its exact previous history, so resuming never regenerates a valid cached turn. A provider restriction is terminal for the access window. To retry only after legitimate provider access is restored, preserve the original smoke evidence and begin a new, documented access window. No model, word pair, or completed episode changes on the basis of target behaviour. Formal generation stays gated while roster access or pilot validity is unresolved. No full 18-target evaluation runs as part of generation.

The public [Prompt Inspector](https://haoyu-zhao.github.io/social-cognition/#/wordwolf/method) displays the actual A/B/C inputs and D's two stages. The [pilot results page](https://haoyu-zhao.github.io/social-cognition/#/wordwolf/results) replays all four private words, true roles, the undercover player, reference models, the target answer, action and payoff. Human play uses the same hash-checked frozen episodes and requires no backend.
