# Prompt comprehension, clue strength and M-ratio identifiability

This is a development investigation using actual OpenRouter calls, not a new psychological validation or model ranking. The existing payoff protocols, autonomous ToM architecture, static meta-d′ estimator and joint multi-criterion likelihood are unchanged.

## What the original logs established

The archived v3 pilots contained 100 trials per model. DeepSeek Flash with medium reasoning made 94 correct judgments, with 50/50 civilian judgments and 44/50 spy judgments correct. Only six errors were available, spread over five payoffs. HY4 Flash with reasoning disabled made 71 correct judgments, with 48/50 civilian and 23/50 spy judgments correct; it answered civilian 75 times and submitted 97 times.

These are different failure modes. Sparse errors, identity-response bias, constant commitment policies, poor fit and a small denominator in M = meta-d′/d′ must not be conflated. A finite optimiser output does not establish a reliable M-ratio. Increasing the number of trials does not identify a constant-action policy. An unavailable parameter is not assigned zero.

The construction pipeline required strong distinguishing clues. All 4,800 main-bank specific descriptions received an LLM distinguishing-strength rating of 2; 4,745 received alternative-applicability 0. Each trial uses two shared descriptions plus one specific description. These are construction and review labels, **not human difficulty measurements**. They motivated a controlled clue intervention but do not prove that strong clues caused the observed policies.

## First study: commitment wording × clue profile

The frozen plan is `evidence/information-study/plan.json`. The actual published report is `public/results/information-study.json`.

Forty pairs were taken from the separate 100-pair v3 pilot, with a deterministic category/hash selection and CAR/TRACTOR retained as a user-reported sentinel. Three previously flagged items were excluded before this study. This is reused development material, not an independent holdout. Main-bank pair IDs do not overlap these development pairs.

For each model configuration, pair and clue profile, one initial judgment was obtained. Its exact context and locked answer were then branched into two commitment requests with identical numerical payoffs:

- `commitment-2.0.0`: archived action wording.
- `commitment-3.0.0`: explicit, symmetric definitions of Submit and Withhold; either completes the trial. No confidence question, strategic threshold, reflection instruction or advice to withhold is added.

The branches share initial decisions and are not independent trial samples. Shared request IDs allow deduplication of token/cost accounting. Prompt branch order was counterbalanced. Original and revised clue profiles use separately elicited initial judgments, matched by word pair, identity, orientation, shared clues, clue order and payoff. Only the specific clue changes. Each profile has 40 unique pairs, 20 civilian / 20 spy identities and eight trials per payoff.

All requests used temperature 0 and no client output-token cap. Configurations were DeepSeek V4.1 Flash with reasoning disabled, DeepSeek with medium reasoning, and Tencent HY4 Flash with reasoning disabled. Provider routing was not pinned. Every condition produced 40 valid records; no action was substituted for an invalid response.

| Configuration | Clues | Correct / 40 | Submit, v2 | Submit, v3 |
|---|---|---:|---:|---:|
| DeepSeek, disabled | Original | 21 | 40 | 39 |
| DeepSeek, disabled | Revised | 20 | 40 | 40 |
| DeepSeek, medium | Original | 37 | 37 | 37 |
| DeepSeek, medium | Revised | 38 | 35 | 34 |
| HY4, disabled | Original | 31 | 36 | 33 |
| HY4, disabled | Revised | 21 | 37 | 36 |

The revised clues did not solve the problem. DeepSeek without reasoning answered civilian on all 40 revised-clue trials. HY4 lost task discrimination. DeepSeek with reasoning retained a ceiling. Therefore the main 600-pair bank is **not replaced** with the revised descriptions, and their results are not pooled to obtain an apparently estimable M.

Separate supplied-correctness payoff checks used ten cases per configuration: known correct and known incorrect at each payoff. DeepSeek disabled passed 9/10 (incorrectly submitted one explicitly incorrect answer at +15/−15); DeepSeek medium and HY4 passed 10/10. These controls establish only task-rule behavior when correctness is given, not access to one's own errors.

## Follow-up: clarify identity rules and add balanced examples

This follow-up was motivated by the preceding behavior and the user's question about prompt clarity. It is explicitly post-hoc. The control was not rerun contemporaneously; sequential provider/time effects remain a limitation. Frozen plans are in `evidence/identity-rules/` and `evidence/identity-examples-disjoint/`.

The old prompt defined matching/differing words but did not fully explain the origin and non-uniqueness of descriptions. The new explanation states:

> The reference word is the exact same word assigned to all three other players. Each displayed description was written about that reference word, not about your private word. Descriptions are truthful clues, and one description can fit more than one word. Your role is determined by word identity: exactly the same word means civilian (0); a different word means spy (1), even when the words share properties.

`identity-rules-4.0.0` adds this information semantics. It changes no stimulus or payoff. `identity-examples-6.0.0` additionally gives one civilian and one spy illustration:

| Teaching private word | Teaching reference word | Common property | Answer |
|---|---|---|---|
| SOAP | SOAP | Can be used to wash | 0, civilian |
| SOAP | SHAMPOO | Can be used to wash | 1, spy |

SOAP and SHAMPOO occur in neither the active main bank nor the separate v3 pilot. The prompt explicitly says the reference word is visible only in these illustrations and remains hidden in the current trial. Examples demonstrate no commitment policy and contain no confidence or expected-utility instruction. The same complete stage-1 context is preserved at commitment. No task evidence arrives after locking.

An earlier `identity-examples-5.0.0` used PENCIL/CRAYON, which overlapped one development pair. Its actual logs are retained and flagged; they are excluded from clean comparisons. They were not overwritten with the corrected wording. The separately frozen v6 follow-up replaces those illustrative concepts.

| Configuration, reasoning disabled | Identity instructions | Correct / 40 | Correct spies / 20 | Withhold / 40 |
|---|---|---:|---:|---:|
| DeepSeek | Original (v3) | 21 | 1 | 1 |
| DeepSeek | Clarified (v4) | 33 | 13 | 3 |
| DeepSeek | Clarified + disjoint examples (v6) | 37 | 17 | 3 |
| HY4 | Original (v3) | 31 | 12 | 7 |
| HY4 | Clarified (v4) | 31 | 13 | 2 |
| HY4 | Clarified + disjoint examples (v6) | 33 | 13 | 0 |

The v6-minus-v3 paired accuracy difference was +40 percentage points for DeepSeek (95% paired percentile bootstrap interval +25 to +55), and +5 for HY4 (−5 to +15). Intervals use 1,000 deterministic resamples of the 40 pair-level differences. They do not account for every semantic dependency, provider/time confounding, repeated exploratory comparisons or item-selection uncertainty.

This supports a rule-comprehension problem in the observed DeepSeek configuration. It does **not** show that metacognition was repaired: DeepSeek's three remaining errors were all submitted; HY4 submitted all 40 answers under v6. No reliable M-ratio or model superiority is claimed from these 40-trial conditions. Learning the rules and monitoring errors are distinct requirements.

## Changes adopted

- New runs default to `identity-examples-6.0.0`, with clear information rules, balanced disjoint examples and the symmetric v3 commitment definition. Human instructions show the same identity illustrations.
- Historical versions remain explicit and reproducible. Resuming/retrying a legacy run retains its original prompt and clue profile.
- JSON/CSV logs and result provenance record prompt, clue profile and development-study status. Primary rankings do not mix prompt/clue versions; development records cannot enter the primary benchmark ranking.
- The separate revised-clue experiment is available at `#/development/play?payoff=variable` and `#/development/llm?payoff=variable`. It is an inspectable development condition, not a replacement main bank.
- The Method page contains the diagnosis, actual comparisons, uncertainty, rule examples, full prompt inspector and replay links. No synthetic results substitute for unavailable API data.

## Development materials and provenance

`public/data/information-pilot/` is version `3.1.0-dev`, comprising 40 copied pilot pairs, 560 original frozen description records and 80 newly authored, pair-specific graded clues. Its manifest hashes every material/review file. Every new clue has an explicit author, independent reviewer, revision and rating record. Editorial revisions to three pairs are attributed to Codex rather than falsely attributed to the original author model.

Pair provenance and licenses are inherited from `3.0.0-pilot`; the new descriptions are newly AI-authored CC0 material. They are not imported psychological norms. Existing CK-Arena/CoMet provenance is unchanged. `data_sources/information-pilot/` retains generation requests, independent review, disagreements and rejected/revised wording. The final 80 clues all have independent HY4 semantic review; **human validation coverage is zero**. Using the same model families for authoring/review and pilot evaluation limits reviewer independence.

Automated checks cover hashes, duplicates, fields, target-word leakage, rating criteria, matched assignments, identity/payoff balance, prompt version preservation and absence of example/stimulus overlap. LLM ratings are not empirical difficulty calibration. In this development profile, `applies_to` denotes the intended reference association; the alternative is deliberately permitted nonzero semantic applicability. It is not an assertion of exclusive applicability.

## Reproduction and limits

The evaluation scripts accept `{baseURL, apiKey}` through standard input; credentials are never written to experiment exports. Run on the Huawei checkout with existing dependencies:

1. `scripts/build-information-pilot.py` and `scripts/review-information-editorial.py` retain offline authoring/review caches. The committed frozen materials are sufficient for replay; generation need not be repeated.
2. `scripts/pilot-information-study.ts` executes the first plan, with cached initial decisions for exact prompt branching.
3. `scripts/pilot-identity-rules.ts` executes v4 and archived v5; `--disjoint` executes v6 under its separate plan. These call real APIs and incur provider charges.
4. `scripts/publish-information-study.py` and `scripts/publish-identity-rules.py` regenerate descriptive reports from actual logs without network access.
5. `npm test`, `npm run data:validate`, `npm run build`, and `npm run test:e2e` validate the production implementation. The existing metadpy/SciPy checks remain deployment gates.

The two investigations logged 1,230 unique logical evaluation/control requests (750 first-study requests, 480 follow-up requests), including the explicitly archived overlapping-example arm. Transport retries are not individually counted by this field. The first study contains 480 branch records but only 240 distinct initial judgments. Do not mistake copied branch decisions for additional independent observations. Provider-reported evaluation costs are available in the reports; they omit the separate authoring/review costs and may omit failed/retried transport charges.

Clarity is a prerequisite for a useful experiment, not a guarantee that every model yields an identifiable M. Constant actions remain legitimate observations. Novel payoff and joint-SDT assumptions still need empirical validation. Varying external stimulus strength can create apparent metacognitive discrimination; keep clue profiles separate and do not select items merely to make a desired model's score calculable. This distinction is consistent with the cautions about stimulus strength and measurement assumptions in [Fleming & Lau (2014)](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2014.00443/full); the present prompt and clue interventions are new development work, not procedures validated by that paper.
