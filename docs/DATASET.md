# Frozen stimulus banks

The current release is **3.0.0**, with 600 main-evaluation pairs and8,400 pair-specific descriptions. A prespecified 100-pair pilot pool is published separately as`3.0.0-pilot`. There is no arbitrary calibration/test split and no claim of a calibrated difficulty scale.

- [v3 construction, sources, review gates, pilot protocol and limitations](DATASET_V3.md)
- [Machine-readable diversity report](../public/data/diagnostics.json)
- [Independent-model review and revision archive](../data_sources/v3/review-report.json)
- [Exact semantic-resource access and licensing audit](../evidence/v3-resource-audit.json)
- [Historical v2 methods and counts](DATASET_V2.md)
- [Preserved v2 manifest](../public/data/legacy-v2/manifest.json)
- [Licensed CK-Arena and CoMet extraction details](../data_sources/README.md)

The question bank is fixed. A random seed reproduces sampling, ordering, identity, clue and payoff assignments; it never generates new language for each evaluated model. Standard runs use distinct unordered pairs without replacement and reject requests beyond capacity. Matched/counterfactual runs explicitly repeat pairs and use word-pair-cluster uncertainty. They remain separate from standard evaluation.

All descriptions receive automated checks and saved independent model-family semantic ratings. Additional AI editorial review and its actual coverage are reported separately. **No human-participant validation is claimed.** Concept disjointness, unique text and lexical near-duplicate checks improve inspectability but do not establish semantic or statistical independence.

Old experiment logs retain their original bank and sampling-design versions. No historical score is silently reassigned to the reconstructed bank.
