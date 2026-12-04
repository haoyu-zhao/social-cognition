# GitHub Pages deployment

Public URL: https://haoyu-zhao.github.io/undercover-arena/

Repository: https://github.com/haoyu-zhao/undercover-arena

Hosting remains GitHub Pages with HTTPS and hash routes. Human offline gameplay/scoring use static files; API calls are direct to the user-configured provider. Heavy development and verification run on `huawei-uk:~/undercover-arena`; the Mac checkout is `workspace/projects/social-intelligence/undercover-arena` under the workspace root.

The Pages workflow validates the data, regenerates frozen manifests and rejects differences, executes the standard metadpy and independent joint SciPy oracles, runs all unit tests, builds production assets, and runs desktop/mobile Playwright tests before deployment. It uploads verification artifacts and publishes only after validation succeeds. Keys and dependency environments are excluded from the repository.

After publication, run:

```sh
node scripts/verify-public.mjs https://haoyu-zhao.github.io/undercover-arena/
```

This checks the actual public version, both human metacognition payoffs, offline scripted ToM gameplay/scoring, all four real replay links, KaTeX, dataset version, editable SVG and Chinese/mobile layout. The verification report is stored in `evidence/deployment-v2/report.json`. A successful local build alone is not treated as a successful deployment. The final commit/workflow and public-verification outcome are reported with the release.

## Verified Phase II release

- Deployed application commit: [`da6374ac6f17789c6c348256e487706eea61ac9b`](https://github.com/haoyu-zhao/undercover-arena/commit/da6374ac6f17789c6c348256e487706eea61ac9b).
- [GitHub Actions run 47249034863](https://github.com/haoyu-zhao/undercover-arena/actions/runs/47249034863): both validation and deployment succeeded, completed 2026-12-04 02:09:24 UTC.
- Public browser verification: **2026-12-04 02:10:03 UTC**, HTTP 200, active bank 2.0.0 with 600 pairs.
- Four public human-flow software tests completed 24 trials each: fixed meta reward 0, variable meta reward 0, scripted ToM1 reward 120, scripted ToM2 reward 144 under always-withhold test actions.
- All four published 100-trial real API replays loaded without a key. Editable SVG, KaTeX, Dataset Explorer and Chinese mobile language persistence worked. No JavaScript errors or failed resources were recorded.

[Machine-readable verification](../evidence/deployment-v2/report.json) · [Public How It Works screenshot](../evidence/deployment-v2/public-how-it-works.png) · [Public Chinese mobile screenshot](../evidence/deployment-v2/public-how-it-works-mobile-zh.png)

The follow-up commit containing this report adds verification/documentation only; it does not change the deployed application assets.
