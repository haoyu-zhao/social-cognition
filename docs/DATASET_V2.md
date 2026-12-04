# Archived stimulus bank 2.0.0

This historical bank contains **600 unique unordered pairs** and **6,000 description records**. Reverse order does not create a new pair. All active pairs belong to one evaluation pool; there is no arbitrary calibration/test split. Historical version 1.0.0 is archived under `public/data/legacy-v1` solely for legacy replay.

## Counts

| Quantity | Count |
|---|---:|
| Unordered pairs | 600 |
| Semantic groups | 40 |
| Concept entries | 240 |
| Unique word forms | 237 |
| Shared description records | 2,400 |
| Specific-to-A records | 1,800 |
| Specific-to-B records | 1,800 |
| Distinct description texts actually used | 1,026 |
| Externally sourced unique pairs | 28 |
| Newly authored pairs | 572 |
| Pairs with both external sources | 2 |

Each semantic group contains six concepts, giving 15 unordered pairs; 40 × 15 = 600. Group membership is a construction aid, not a claim that all pairs have equal difficulty. Each pair has four shared and three descriptions per word. Some descriptions and individual words are reused across different pairs; 6,000 records are not 6,000 distinct sentences. 538 pair-level shared-feature records enrich the group-level descriptions.

## Sources and permissions

**CK-Arena:** the actual [Hugging Face dataset](https://huggingface.co/datasets/Xushuhaha/CK-Arena) was inspected at commit `e5d86a966c0a74890641ebce699e53ec217fe4f8`. Its Apache-2.0 declaration covers the inspected dataset snapshot. There are 223 source rows and 210 unique unordered pairs. The released bank imports 20 exact matching pairs, preserving row/word provenance and Apache attribution. `data_sources/ck-arena` and `public/data/sources/ck-arena` contain the source evidence and redistribution notices.

**CoMet:** the [repository](https://github.com/Yeswolo/CoMet) did not supply an explicit redistribution license at inspection. Its unlicensed code/data were **not** copied. Instead, the word-pair grids in Figures 20–21 of the [arXiv paper, v1](https://arxiv.org/abs/2505.18218v1), whose displayed license is CC-BY-4.0, were transcribed with figure/row coordinates and attribution. They contain 200 printed rows, 197 unique unordered pairs. Ten exact pairs appear in this bank. `data_sources/comet-paper` records the paper source, license evidence and extraction details.

The two candidate sources contain 381 unique unordered pairs after deduplication. Only 28 unique imported pairs are used in the current bank (20 + 10 − 2 overlaps); **572 pairs are newly AI-authored**. Exact source overlap is not proof that a word pair originated in the cited dataset or in a psychological participant study. All descriptions are independently AI-authored offline, not imported text from those datasets. Authored records/descriptions are released under CC0-1.0; imported pair provenance retains the applicable source license. Read `data_sources/source_audit.json` and the per-pair provenance.

## Validation and limitations

`scripts/validate-data.mjs` checks unordered duplicates, IDs, required fields, 4/3/3 category balance, missing clues, duplicate text within a pair, direct word leakage, source references, checksums, length/structure and declared semantic applicability against the authored feature map. It also reports cross-pair description reuse rather than pretending repeated templates are independent.

An additional AI reviewer inspected semantic groups, distinctive descriptions and shared-feature memberships. Corrections removed overlapping concepts and false distinctions (for example generic PEN/MARKER and FERRY), replaced the cereal group with spices, and qualified conventional uses/senses. These checks can catch violations of the authored model; they **do not independently establish factual correctness of every clue**. Natural-language ambiguity, category shortcuts and repetitive templates remain possible.

Validation labels distinguish automated checks, AI review and human validation. **There has been no human-participant validation, independent human adjudication, empirical difficulty calibration or item-response analysis.** No calibrated split is retained. A future calibration protocol must preregister its purpose, measures and held-out evaluation pool before creating such a partition.

## Sampling and reproducibility

The bank is fixed. A random seed is merely a reproducible shuffle/assignment instruction: the same bank version, seed, size, design and payoff configuration reproduce the same trial IDs, clues, roles and payoffs. It does not generate fresh questions or descriptions for each model.

Standard runs sample pairs without replacement, balance civilian/spy roles and semantic orientation, and refuse requests beyond available capacity. Configurable sizes currently require multiples of four for the crossed design. Suggested 24/100/240/600 runs are examples, not validated minimum sample sizes. A 1,000-trial unique run requires a larger frozen bank.

Matched/counterfactual runs explicitly repeat pairs and attach `matched_group_id`; they are kept separate from standard runs and uncertainty resamples whole word-pair clusters. Both designs have frozen 24/100/240/600 manifests for all three settings, plus separate variable-payoff metacognition manifests: **32 manifests** in total. Numerical reward assignments are balanced within identity and semantic-category margins (difference at most one), assigned without responses, and interleaved in shuffled trial order. Uncalibrated item difficulty and category×identity intersections are not guaranteed balanced.

## Frozen artifacts

- `public/data/legacy-v2/word_pairs.json`: `1f931f0de0727f9d339ba584bb1af3094adf5777bf8e8bb6d8664742fbda252d`
- `public/data/legacy-v2/descriptions.json`: `83c58a53d47905b70af7797bc57ee20ff1ddbdb3fc56e6a9113591f81950c0f4`
- `public/data/legacy-v2/manifest.json`: counts, version, review scope, licenses and hashes.
- `public/data/legacy-v2/trials/**/index.json`: manifest checksums.

Reproduce in a separate directory with `python3 scripts/build-bank-v2.py --output-dir /tmp/mindfold-v2`, `npm run data:generate`, `npm run data:validate`, and `npm test`. The website Dataset Explorer exposes provenance, categories, descriptions, validation labels, trial previews and downloads.
