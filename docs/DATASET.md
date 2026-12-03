# Undercover Arena stimulus bank 1.0.0

This bank contains **40 distinct word pairs and 400 independently authored descriptions**. Every pair has four shared descriptions, three descriptions discriminative for its first word, and three for its second word. This gives 160 shared descriptions and 240 specific descriptions. No external game database was copied.

The descriptions were individually composed and semantically reviewed by the authoring AI assistant. `author_reviewed_not_human_validated` is the review status of every item. **No independent human validation, participant pilot, empirical difficulty calibration, or inter-rater agreement study has been performed.** “Calibration” names a reserved pair split, not an achieved calibration procedure.

## Files and reproducibility

- `public/data/word_pairs.json`: uppercase words, stable slug IDs, semantic category, pair-level split, explicit sense notes, and per-record provenance.
- `public/data/descriptions.json`: stable IDs, `pair_id`, permitted reference indices in `applies_to`, text, shared/specific kind, review status, and per-record source/license.
- `public/data/manifest.json`: dataset version, protocol version, fixed authoring seed, actual counts, SHA-256 file hashes, license, creation date, and limitations.
- Generated trial manifests are separate assets. Their seeded condition and trial-order randomization does not create new independent word pairs.

Run `node scripts/validate-data.mjs` from the repository root. The validator checks IDs, minimum counts, exact duplicate text globally, duplicate pairs, word/substring leakage within the relevant pair, applicability schemas, shared/specific agreement, review status, source/license, pair split, manifest counts, and SHA-256 hashes. It does not establish semantic correctness automatically. The hashes cover exact UTF-8 file bytes, including the final newline.

## Split and independence

The split is fixed before any empirical testing. Every fifth pair in the authored order is assigned to `calibration`; all other pairs are assigned to `test`. There are **8 calibration pairs / 80 descriptions** and **32 test pairs / 320 descriptions**. All clues and variants of one pair belong to the same split. The paired terms themselves are not reused across pairs. Practice examples must use other words.

A 600-trial run necessarily reuses pairs and descriptions. It is a repeated-variant benchmark with at most 32 test-pair clusters, not 600 independent semantic problems. The full published asset is smaller than the aspirational 100-pair bank in the specification. Pair-cluster resampling can describe some dependence but does not guarantee independence between related concepts or prove generalization.

## Semantic review choices

The intended senses are explicitly recorded in each pair. “Orange” refers to the fruit, “tea” to the drink infused from tea leaves, “pen” to an ink writing implement, and “clock” to a time-of-day display. “Specific” means relatively discriminative for this pair, not globally unique or logically exclusive of every unusual instance.

Descriptions use qualified wording where distinctions are tendencies: typical clothing uses, hotel/hostel accommodation, butterfly/moth antennae and resting posture, and mountain/hill prominence. There is no universal height threshold separating the last two. Bee/wasp descriptions refer to familiar kinds where a trait is not universal; for example, only a familiar domesticated kind is said to produce honey in wax combs. Geography clues do not claim that every desert is sandy or every beach is hot. Biological statements avoid unsupported universal claims.

The exact coffee/tea fixture from the task is present: two shared clues (“It can be served hot or cold.” and “Some people drink it every morning.”), followed by the coffee-specific clue “It is made from roasted beans.” Its truth changes with the private word, not with the descriptions. Other reference orientations use descriptions whose `applies_to` includes that orientation.

Author review does not make these stimuli psychometrically validated. Conventional semantic associations may still support shortcuts; category familiarity, reading ability, and language proficiency may affect performance. Ambiguous items should be revised only with a new dataset version and regenerated hashes and trial manifests, preserving the older version with existing run logs.

## License and public answers

The authored pair records and description text are dedicated to the public domain under **CC0-1.0**: <https://creativecommons.org/publicdomain/zero/1.0/>. Each record carries its provenance and license. The code has its own repository license.

A static website necessarily ships its stimulus bank and hidden canonical trial data to the browser. Participant views and model prompts filter authorized fields, but developer tools and direct JSON downloads can expose answers. This demo is not tamper-proof. Formal studies should use a separately governed private test bank or an appropriate controlled local research workflow, with independent human stimulus review before drawing strong conclusions.
