# Graded clue development materials

This directory audits newly authored descriptions, not a replacement of the frozen main bank.

- Source pairs: 40 deterministic selections from `public/data/pilot-v3`, plus the explicitly retained CAR/TRACTOR sentinel; exact selection and previously flagged exclusions are in `selection-plan.json`.
- The source pair provenance and licenses are copied without reassignment. Existing licensed CK-Arena/CoMet material remains identifiable; no psychological norm data were imported for this intervention.
- New descriptions: one per word, 80 final texts, newly AI-authored under the project's CC0 data release. Authoring and review used separate model calls/contexts (DeepSeek Flash and Tencent HY4 Flash). Codex editorial wording is attributed explicitly where used.
- `requests/`, `responses/`, `accepted/`, and `revisions/` retain the actual generation/review sequence, including failed reviews and repairs. No API key is included.
- Review scores are `[Word A applicability, Word B applicability, factual correctness, naturalness, ambiguity, distinguishing strength, target leakage, cultural dependence, specialised knowledge, redundancy]`, on the generation protocol's stated ordinal scales.
- The intended target must have applicability 2, the alternative at least 1; factual correctness and naturalness 2; ambiguity at most 1; strength 1; leakage, cultural and specialised flags 0. These are **LLM review criteria**, not proven semantic truth or human psychometric calibration.
- The field `applies_to` in the graded profile identifies the intended reference association; it does not claim that the alternative cannot satisfy the description.
- Human review/validation: none. Review family independence is limited because both families also appear in the pilot.

The frozen `3.1.0-dev` manifest hashes public material and review files. Its defaults record the initial development plan; subsequent runs explicitly record their own prompt version. Historical v3 main/pilot records are not rewritten. See `docs/PROMPT_AND_CLUE_DIAGNOSIS.md` for the observed failures of the simple clue-weakening intervention and the separate rules/examples correction.
