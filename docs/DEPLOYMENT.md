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
