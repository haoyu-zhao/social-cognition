# Verified public deployment

- Website: **https://haoyu-zhao.github.io/undercover-arena/**
- Source repository: https://github.com/haoyu-zhao/undercover-arena
- GitHub Pages: public, HTTPS enforced, Actions deployment.
- Deployed application commit: `6878201315b4e1ce6019d5f624acfa3323aa5b07`.
- Successful workflow: https://github.com/haoyu-zhao/undercover-arena/actions/runs/47230416829
- Workflow completed: 2026-12-03T23:49:05Z. Both `validate` and `deploy` succeeded.
- Independent public browser verification: **2026-12-03T23:50:11Z**.

The deployed URL returned HTTP 200. The CSS, JavaScript, scoring worker, all three bank files and published real-result files returned HTTP 200. No JavaScript errors were observed.

The public site was tested in Chromium directly from the Huawei server, without a local asset substitute:

| Public human session | Completed valid trials | Test action policy | Verified reward |
|---|---:|---|---:|
| Metacognition | 12 | Answer civilian, then withhold every answer | 0 |
| First-order ToM | 12 | Withhold every correction | 60 |
| Second-order ToM | 12 | Withhold every intervention | 72 |

Published real OpenRouter results loaded and replayed without a key. The public mobile layout at 390 px had no horizontal overflow. These scripted verification runs are software tests, not recruited human data.

See [machine-readable public verification](../evidence/deployment/report.json), [public desktop screenshot](../evidence/deployment/public-desktop.png), and [public mobile screenshot](../evidence/deployment/public-mobile.png).

Development checkout on Huawei: `~/undercover-arena` (`/mnt/jfs-00/team-agent/home/h50057111/undercover-arena`). The local Mac source checkout is `/Users/zhaohaoyu/Desktop/Code/undercover-arena`. Generated Node/Python dependencies and browsers run on Huawei; local generated dependencies were removed after migration. No credentials are in either tracked source tree.

Documentation and verification-artifact updates after the deployed commit do not change the application assets. Subsequent application changes should use the existing Pages workflow; no server deployment is required for visitors.
