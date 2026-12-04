# Stimulus bank 3.0.0: construction and validation scope

Version 3 replaces the exhaustive six-concept category combinations in v2 with individually authored semantic contrasts. The release contains 600 main-evaluation pairs, each with six shared descriptions and four descriptions per word (8,400 records). A further 100 pairs are reserved for a prespecified two-family pilot. The pilot and main items are frozen together before any v3 task responses are collected. The game, payoffs, autonomous-agent architecture and psychological scoring are unchanged.

Exact measured diversity and source counts are in [`public/data/diagnostics.json`](../public/data/diagnostics.json). An auditable before/after table is displayed in the Dataset Explorer. The historical600-pair v2 bank and its 32 trial manifests remain under `public/data/legacy-v2`; existing logs retain bank 2.0.0 and sampling design 2.0.0. They are not rescored as v3 trials.

## Source access and licensing

| Resource | Material used | Terms and decision |
|---|---|---|
| CK-Arena | Existing pinned English pair records; exact selected matches retain row provenance | Apache-2.0; revision`e5d86a966c0a74890641ebce699e53ec217fe4f8`;223 rows,210 unique pairs. Original extracts and notices retained. |
| CoMet | Existing licensed article Figures 20–21 pair records | Article v1 CC-BY-4.0;200 printed rows,197 unique pairs. Repository had no explicit redistribution license and is not the import license. |
| CSLB property norms | Research reference and access audit only | Official full-norm access is contact-based. Public article appendix was inspected; no full norm tables or appendix vocabulary were imported into this bank. |
| McRae semantic feature norms | Research reference and access audit only | Official supplement permits noncommercial research/education use with citation; no broad redistribution grant was assumed. No property/frequency records copied. |
| Small World of Words | Research reference and access audit only | CC-BY-NC-ND3.0 plus stated distribution restrictions; download requires identifying information/agreement. No form submitted and no association records imported. |

The primary-source URLs, access dates, inspected-file hashes and qualifications are retained in [`evidence/v3-resource-audit.json`](../evidence/v3-resource-audit.json). CK/CoMet extraction details remain in [`data_sources/README.md`](../data_sources/README.md). Exact matches discovered among authored candidates are attributed transparently as verified licensed pair overlaps; this does not mean a model originally obtained the pair from that source. `candidate_origin` preserves the actual proposal route. All 14 descriptions per pair are newly AI-authored in that pair's context, never copied semantic norms. New material is offered under CC0-1.0; imported records retain their original licenses and attribution. Human collection of a reference norm does not validate these descriptions.

## Candidate construction and selection

Candidate sources comprise preserved licensed pair pools, an AI-curated concept-disjoint proposal list, and independently requested common-noun contrasts across 48 everyday domains. No category is expanded into its exhaustive Cartesian or pairwise combinations. Candidate origin, intended senses and proposal outputs are recorded before review. Familiar conventional compounds are permitted; obscure technical terms, synonyms, category/member pairs, number variants of the same concept and weak contrasts are screened out. Neither source prestige nor an author's acceptance is sufficient for release.

The construction pipeline first uses maximum-cardinality weighted graph matching on candidate words, then a disclosed reuse cap of two where needed to assemble a sufficiently large review pool. This candidate-stage cap is not a final quality guarantee. Released selection repeats matching on **quality-gated normalized concepts** and prioritises disjointness. The normalization file lists explicit conventional aliases and number variants; it does not claim to be an exhaustive semantic ontology. Ambiguous changes such as marble/marbles are not blindly stemmed. Duplicate unordered concept pairs are removed, including reversal and recorded number variants.

Final edge weights prefer independently editorially inspected items and retained licensed imports when cardinality is equal. These are curation heuristics, not validated semantic-similarity or psychological-difficulty scores. A frozen, explicit project taxonomy harmonizes synonymous author category labels and separately annotates licensed source pairs. Original category labels are retained. These domains are not imported psychological norms or a difficulty scale. Category round robin and a deterministic hash establish the selection order. The 600 main items receive priority for concept disjointness; a separate graph matching then reserves 100 remaining pairs for the pilot, favouring concepts not already in the main pool. Reuse is capped at two within each pool. No accuracy, reward or model outcome enters selection. The selection manifest reports remaining concept reuse and any concept overlap between the two pools.

## Separate generation, review and revision

`scripts/construct-bank-v3.py` authors 14 clues per candidate, with 5–19 English words per clue. It asks for different substantive properties, not superficial paraphrases. Authoring and semantic review use different model families: Tencent HY4 Flash and DeepSeek V4.1 Flash in explicitly recorded roles. Early cohorts used Tencent as author and DeepSeek as reviewer; later cohorts reversed these roles. Requested reasoning configuration, returned model/provider, timestamps, raw content, usage and request hashes are preserved. Provider routing was not pinned. Attempts to access other reviewer families returned provider policy errors and are not counted as successful review.

The reviewer rates **every description** for applicability to A, applicability to B, factuality, naturalness, ambiguity, distinguishing strength, target-word leakage, cultural burden, specialized knowledge and within-category semantic repetition. Each dimension uses0–2. Acceptance requires:

- Shared descriptions: normally apply to both words (2,2).
- Distinctive descriptions: target applicability2, alternative at most1, distinguishing strength2. A distinctive clue must meaningfully favour its target; it need not logically exclude every unusual alternative instance.
- Factuality and naturalness2; ambiguity, leakage and cultural/specialist burden0.
- Semantic redundancy at most1: related facets may coexist; serious redundancy or paraphrase2 is rejected. This gate is explicit, and earlier review records are preserved when reapplied.
- Exactly6/4/4 clues, valid schema,5–19 words, no duplicate normalized clue within a pair, and no direct target-word/plural disclosure.

Failed descriptions return to the author with the review's counterexamples and the previous text. Up to three revisions are attempted per construction pass; targeted repair passes retain links to their prior failed records and undergo the same independent gate. Pair-level rejection is not converted into a successful item by inventing features. Malformed API outputs are logged and retried, never silently turned into approval or scored game actions.

Additional AI editorial review challenges accepted records using ordinary counterexamples and source checks. Findings include hidden sense restrictions, ordinary feature overlap, category/member pairs and substantive paraphrase repetition. Unresolved flagged pairs are quarantined before release; exact snapshot hashes connect findings to the text inspected. This extra coverage is reported separately from the 100% independent-model description rating coverage. **No human participants or independent human adjudicators have validated this bank.** Agreement between models can be wrong.

## Trial construction and sampling

Each trial presents exactly three frozen descriptions: two shared and one distinctive to the reference word. Thus the primary design always contains usable discrimination information under the review's semantic assumptions. The specific clue's display position is balanced across the full600-trial run, and shared order is seeded. The participant receives neither clue categories, semantic ratings nor empirical difficulty labels.

Standard sampling is without replacement. Identity and word orientation are crossed and balanced; semantic strata are interleaved. The existing deterministic payoff allocator balances payoff counts and identity/category margins without observing performance. Category×identity×payoff intersections and unmeasured difficulty are not automatically equal. All models receive the same frozen assignments for a given bank, seed, size and design. Matched counterfactual runs remain a separately labelled repeated-pair design, with pair-cluster uncertainty; they are never mixed into standard runs.

## Prespecified reserved-item pilot

Purpose: inspect engineering reliability, floor/ceiling behaviour, ambiguous items, initial hit/false-alarm rates, payoff-dependent submission and metric-estimation coverage. This is not a validated difficulty-calibration scale or a power study. `scripts/pilot-v3.ts` uses the production API adapter, Variable Payoff, seed`v3-reserved-pilot-20261204`, temperature 0, no client output cap, fresh contexts and no correctness feedback. It evaluates the same 100 reserved trials with DeepSeek medium reasoning and Tencent reasoning disabled. Configured settings are held constant across payoff conditions within each run; provider hard limits remain.

These two configurations are not an isolated causal comparison of model family. Both families also participated in authoring/review, so this is not an independent model-family holdout. The untouched600 main pairs remain separate regardless of pilot performance. Any later selection or protocol revision informed by these results must create a new version and preserve independent evaluation items. An item is not removed solely because a particular model fails it. Pilot logs contain one observation per item per model; item-level errors are descriptive observations, not calibrated difficulty estimates.

## Reproducibility and remaining dependencies

The offline stdlib-only rebuilder consumes frozen`data_sources/v3/release-items.json`; it does not call an API or regenerate language. File hashes, selected review records, exclusions, generation/review history and provenance are preserved. Rebuilding the release is distinct from rerunning stochastic authoring requests.

```sh
python3 scripts/build-bank-v3.py
npm run data:generate
npm run data:validate
npm test
```

Diagnostics report word forms, normalized concepts, reuse distributions and maxima, description records and distinct texts, exact duplicate rates, category/source/license distributions and review coverage. Near duplicates use token-set Jaccard≥0.80 with a global-order prefix index; the screen reports affected records and example pairs without pretending to detect all paraphrases. Low lexical overlap does not imply semantic independence. Shared attributes, category knowledge, stylistic regularities and common authored models can still induce dependence. Existing word-pair bootstrap handles repeated observations within a pair, not every cross-pair semantic dependency. Future inferential work should examine category/concept sensitivity and recruit human review and participants.
