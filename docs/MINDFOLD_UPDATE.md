> Historical version 1 release notes. For the current Phase II protocol, dataset and verification, see [README](../README.md), [PROTOCOL](PROTOCOL.md) and [TEST_REPORT](TEST_REPORT.md).

# MINDFOLD interface update

Verified on 4 December 2026 using the Huawei development server. The public project URL remains https://haoyu-zhao.github.io/undercover-arena/.

## Presentation

MINDFOLD — A Game of Hidden Beliefs now uses a custom folded mark, matching favicon, a light default, open experiment rows and readable document sections. The visual reference was [CLE](https://haoyu-zhao.github.io/CLE/index.html): strong typography, generous whitespace, restrained colour and fine separators. Dark appearance remains an explicit preference. The former application's saved default-dark preference is not migrated.

English and Simplified Chinese cover navigation, task instructions, scripted information histories, dataset controls, methods, metrics, replay and API settings. The initial language follows the browser; explicit selection persists. Switching language retains the current trial, locked answer and in-memory API configuration. New human runs record timestamped interface-language changes. New trials scroll to the top so phone users see the materials before making the next decision.

Words, scored clues, raw event records, request bodies, export enums, deterministic manifests and numerical scoring retain the original English protocol. Chinese instructions are an interface translation, not a validated Chinese stimulus bank. Raw JSON and formulas are not translated. Existing run files and protocol identifiers remain compatible.

## Executed verification

- TypeScript and production build passed on Huawei; no development dependencies were installed on the Mac.
- 65 unit tests passed, including all protocol, API, dataset and reference-fit tests.
- 34 desktop/mobile browser tests passed (47.8 seconds). These include the three complete English and Chinese human sessions, all mock modes, offline play/scoring, imports, exports, replay and key non-persistence.
- Following the mobile scroll correction, all 12 language/session browser cases passed again (18.2 seconds), including viewport checks for every new trial.
- Language tests verify unchanged English clues, locked-answer retention, canonical dropdown values, English/redacted API request previews, theme/language persistence and recorded language history.
- Visual inspection covered English and Chinese home pages, setup, methodology and the active second-order task at desktop and 390 px mobile widths. No horizontal overflow occurred across the inspected routes. A QA-only Chinese font was installed under the server's ignored tooling directory.
- Data validation passed: 40 pairs, 400 descriptions (160 shared, 240 specific), 8 calibration pairs and 32 test pairs. Content hashes match the existing bank.
- Pinned metadpy 0.1.1 was executed afresh on 13 fixtures. All browser eligibility statuses matched; seven numerical fits passed. Maximum absolute differences: d′ 1.73e−9; meta-d′ 1.61e−6; M-ratio 9.10e−7; log likelihood 3.30e−7. See [scoring report](../evidence/mindfold/scoring.json) and [executed oracle](../evidence/mindfold/oracle.json).

As documented in the original scoring report, six numerical comparisons use metadpy's unmodified public API. One uses the installed reference likelihood after a recorded public-API failure; it is not represented as a successful public-API fit.

No additional paid model calls were needed for this interface update. The previously executed real DeepSeek run remains available for replay: 48 successful requests, 36 valid trials across the three modes. These are functional smoke tests, not a model ranking.

The initial new language test incorrectly matched a multiline accessible heading without whitespace. Its selector was corrected; no application failure was concealed. The final checks above passed.

## Published verification

[GitHub Actions run 47235884616](https://github.com/haoyu-zhao/undercover-arena/actions/runs/47235884616) successfully rebuilt, re-executed the Python oracle, validated the bank/manifests, passed all 65 unit and 34 browser tests, and deployed application commit `3b53e7d41aa208736d9e26435891fe02256ebcf0`.

The independent public-origin check at 00:26:59 UTC returned HTTP 200 for the page and all sampled resources. It completed 12 human trials in each mode, checked expected all-withhold rewards (0 / 60 / 72), loaded the published real-model replay, and confirmed mobile layout, light default, Chinese switching and persistence. There were no JavaScript errors. See the [public verification record](../evidence/mindfold/report.json).

Development source on the Mac is now at `/Users/zhaohaoyu/Desktop/Code/workspace/projects/social-intelligence/undercover-arena`; the Huawei development checkout remains `huawei-uk:~/undercover-arena`.
