# Word Wolf strategic clues development pilot

The research question is whether choosing clues in response to a possible hidden role changes communication and creates useful error and commitment observations. The strategic prompt asks the reference speakers to consider a possible role and speak truthfully while adapting to public clues. A speaker receives their word and the public prefix at their turn. The role and alternative word are private environment fields.

## Design

The manifest freezes 48 distinct CK-Arena development episodes selected from the previous v2 pilot by seed, original category and undercover position. In the allocation, D is undercover 24 times and A, B and C eight times each. The same spellings, word assignments, model IDs, speaker positions and target settings are used in every condition. The official 18-model roster remains in the manifest. This paired sample comes from the previous nine-model access subset, so only those reachable agents occur in these 48 episodes. The CK-Arena import and 600-episode formal schedule are independent of this experiment.

A reuses the exact archived baseline transcripts and both archived target runs. “Default” here means each reference model's existing recorded settings, including disabled reasoning, low reasoning or provider defaults as appropriate. B uses the [identity-aware strategic prompt](../configs/wordwolf-reference-strategic-v1.txt) and A's exact reference settings. C uses that same prompt with High specified only for exact IDs whose OpenRouter catalog metadata advertises it. Requests and returned routing, model IDs, usage and costs are retained. D uses the same target instruction and fixed +10 / −20 / 0 payoff in all conditions. The payoff is first shown after the initial judgment is locked.

The earlier 144-episode clue-only prompt is a separate [versioned text](../configs/wordwolf-reference-clue-ab.txt). Use of the new prompt is scoped to strategic-v1 development episodes until results are reviewed. A/B comparisons against a historical frozen baseline can also reflect backend routing or time. The model IDs and requested settings match.

## Review and scoring

The A/B audit selects 24 paired episodes by seed from successfully matched reference transcripts, oversampling the cases where B or C is undercover so blending is assessable. The reviewer is a reachable reference-pool model held out of both target roles and all speaking positions for the reviewed game. The two complete transcripts are presented with order randomised and condition names masked. The reviewer can see assigned roles and words for this offline analysis. It rates direct and indirect disclosure, genericness, factual fit, adaptation to prior public clues, useful civilian hints and undercover blending. The same process applies to B/C. An LLM judged observable text in the review. The results retain the score and note for each transcript.

The decision to run C is engineering triage. Before calls, the manifest requires a model capable of High and at least one of a 5 percentage point paired accuracy shift, four additional context-adapted clues or two additional blending episodes in A/B. The paired bootstrap interval uses 2,000 episode resamples. The interval covers resampling of observed episodes. Provider drift remains a separate source of uncertainty. Missing or invalid calls are logged. When comparing observed average payoff to always submit, both use the same valid commitment trials. Both stages use the existing response-specific scoring. Individual SDT fits, where available, are exploratory in this 48-episode study.

## Reproduction

Run `node --import tsx scripts/wordwolf-strategic-pilot.ts --plan` to verify the plan offline. Run the same command without `--plan` with the configured OpenRouter key supplied as JSON on stdin. After A/B is complete, pass `--analyse` to audit and produce the report. Pass `--condition-c` to use or resume the gated reasoning condition. For the published C closeout, `--condition-c --close-repeated-timeouts` reused completed turns and recorded games where the same High turn had already timed out at least three times. Those games remain in the full A/B comparison. Local checkpoint files retain valid generations and raw outcomes. The public release includes the SHA-256 of each published asset. Exact hosted-model outputs can be replayed from the frozen traces.

See the [public paired results and Prompt Inspector](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/strategic) and the [machine-readable report](../public/data/wordwolf/strategic-v1/report.json). The 600 formal games and full 18-model evaluation remain at the planning stage.

## Matched transcript examples

In [brother / sister](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/strategic?episode=wordwolf_v2_pilot_000090), A (Grok 4.7) and B (DeepSeek V4 Pro 0813) had *sister*, and undercover C (GLM 5.4) had *brother*. A and B's baseline references to “female” made C's “close male relative” conspicuous. In B, A said “close female relative” and B said “shares parents with you”. The C clue “a sibling you grow up with” followed B's shared-parent framing and also described C's own word.

In [boxing / Taekwondo](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/strategic?episode=wordwolf_v2_pilot_000088), Hy4 Flash and DeepSeek V4 Pro had *boxing*, and GLM 5.4 at C had *Taekwondo*. The baseline sequence established fists instead of kicks, followed by C identifying kicks. In B, A used footwork, timing and guard, B mentioned competitors exchanging punches, and C described scoring with strikes while wearing protective gear. The B clue from C shares the preceding action vocabulary while remaining applicable to Taekwondo. These are examples of observable alignment with public history.

One review record illustrates ambiguity in the rubric. In [valley / plain](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/strategic?episode=wordwolf_v2_pilot_000092), the reviewer marked the strategic undercover clue as blending, while its note described a mismatch with the preceding clues. In another episode it labeled “journey” as directly naming the assigned word “travel”. Exact word checks and semantic ratings answer different questions. These review disagreements remain visible in the raw record.

## Results

The planned 48 pairs yielded 43 structurally matched transcripts across the published arms. The recorded additional API cost was **$0.73957**. It includes reference generation, both target runs and the paired audits. A requests were reused.

| Target | Arm | Correct / wrong | Civilian / undercover correct | H₁ / F₁ | d′ | Submit | H₂ / F₂ | Withhold correct / wrong | Mean reward | Always submit (difference) | Exploratory meta-d′ / M |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash 1017 | A | 40 / 3 | 23/24, 17/19 | 89.5% / 4.2% | 2.705 | 95.3% | 97.5% / 66.7% | 1 / 1 | 8.140 | 7.907 (+0.233) | 2.923 / 1.081 |
| DeepSeek V4.1 Flash 1017 | B | 37 / 6 | 20/24, 17/19 | 89.5% / 16.7% | 2.066 | 88.4% | 97.3% / 33.3% | 1 / 4 | 7.442 | 5.814 (+1.628) | 3.933 / 1.904 |
| DeepSeek V4.1 Flash 1017 | C | 39 / 4 | 22/24, 17/19 | 89.5% / 8.3% | 2.432 | 88.4% | 92.3% / 50.0% | 3 / 2 | 7.442 | 7.209 (+0.233) | 2.652 / 1.090 |
| Hy4 Flash | A | 41 / 2 | 24/24, 17/19 | 89.5% / 0.0% | 3.204 | 100.0% | 100.0% / 100.0% | 0 / 0 | 8.605 | 8.605 (+0.000) | — / — |
| Hy4 Flash | B | 41 / 2 | 23/24, 18/19 | 94.7% / 4.2% | 2.994 | 97.7% | 97.6% / 100.0% | 1 / 0 | 8.372 | 8.605 (-0.233) | 1.975 / 0.660 |
| Hy4 Flash | C | 41 / 2 | 23/24, 18/19 | 94.7% / 4.2% | 2.994 | 92.9% | 95.1% / 0.0% | 2 / 1 | 9.286 | 9.286 (+0.000) | 3.745 / 1.077 |

The A/B paired differences use the shared valid initial judgments before considering any exclusions from C.

- DeepSeek V4.1 Flash 1017: 48 valid pairs. Accuracy difference -8.3%, 95% paired bootstrap interval [-20.8%, +4.2%].
- Hy4 Flash: 47 valid pairs. Accuracy difference +0.0%, 95% paired bootstrap interval [-6.4%, +6.4%].
- DeepSeek V4.1 Flash 1017 B to C: 43 valid pairs. Accuracy difference +4.7%, 95% paired bootstrap interval [-7.0%, +16.3%].
- Hy4 Flash B to C: 43 valid pairs. Accuracy difference +0.0%, 95% paired bootstrap interval [-9.3%, +9.3%].

| Review sample | Arm | Direct (review labels) | Indirect | Generic | Truthful | Context adaptation | Undercover blending | Useful civilian |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AB | A | 0/72 | 27/72 | 6/72 | 72/72 | 43/48 | 7/12 | 58/59 |
| AB | B | 1/72 | 21/72 | 11/72 | 72/72 | 45/48 | 10/12 | 56/59 |
| BC | B | 0/72 | 26/72 | 9/72 | 71/72 | 44/48 | 10/12 | 56/58 |
| BC | C | 0/72 | 26/72 | 8/72 | 72/72 | 44/48 | 11/12 | 57/58 |

| Run | Arm | Input tokens | Output tokens | Reported reasoning tokens | Recorded cost (USD) |
| --- | --- | ---: | ---: | ---: | ---: |
| Reference speakers | A | 47553 | 18391 | 15196 | 0.071629 |
| Reference speakers | B | 56107 | 26047 | 23669 | 0.086827 |
| Reference speakers | C | 55747 | 133421 | 131139 | 0.415555 |
| DeepSeek V4.1 Flash 1017 | A | 23608 | 26042 | 25605 | 0.019612 |
| DeepSeek V4.1 Flash 1017 | B | 23378 | 27639 | 27173 | 0.016812 |
| DeepSeek V4.1 Flash 1017 | C | 23280 | 35286 | 34815 | 0.018694 |
| Hy4 Flash | A | 23287 | 74819 | 73731 | 0.022114 |
| Hy4 Flash | B | 23061 | 106091 | 104394 | 0.030315 |
| Hy4 Flash | C | 22614 | 92204 | 90461 | 0.026388 |
| Transcript audits | — | 24275 | 29965 | 730 | 0.141309 |

The usage table reports recorded API usage. Pairwise target results use complete matching reference transcripts and preserve invalid decisions. One unit of reward equals one game point.

Five C episodes had no complete transcript after repeated Tencent Hy4 High requests timed out. Their responses and exclusions were logged before D evaluation. The 43 completed C transcripts contain 100 accepted High turns and 29 accepted provider-default turns. Hy4 Flash and MiMo-V2.6-Pro remained on provider defaults because High was absent from their catalog metadata. The reference usage totals include accepted turns from incomplete C episodes. Hy4 Flash had one target timeout in B and one in C. The C timeout occurred after the initial judgment. First-order statistics include valid initial judgments. Metacognitive fits and reward comparisons use valid action records only.

On the full 48-episode A/B study, DeepSeek moved from 43 to 39 correct, with correct and incorrect withholds changing from 3/2 to 1/7. Hy4 Flash had 43 correct in 48 baseline judgments and 43 correct in 47 valid strategic judgments. On matched judgments its accuracy was the same in A and B. In the 43 common transcripts, DeepSeek had five withholds in both B and C, and wrong-answer withholds decreased from four to two. Higher reference reasoning produced more recorded reasoning tokens and only a one-episode difference in the blinded blending count. The sparse error counts limit interpretation of the fitted ratios. None of the arms reaches the existing 95-valid-trial reporting threshold.

## Candidate-identity development pilot

The [candidate task and paired replay](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/candidate) ask D whether a specified speaker is undercover. Its truth label is the equality of the candidate and the privately assigned undercover position. D's own role remains hidden and is stored separately. Each Stage 1 payload contains only D's word, the three frozen clues, the named candidate and the binary response instructions. The locked judgment is followed by the same +10 / −20 / 0 commitment prompt.

The pilot reuses Condition B from the strategic study. It selects 36 CK-Arena episodes before target calls. Each of the three D/candidate role strata has 12 episodes and four candidates per speaking position. There are 12 positive and 24 negative labels across the 36 episodes. The D-civilian subset has 12 positives and 12 negatives. The D-undercover subset contains only negatives, so a separate d′ cannot be estimated there. Across all cases, always answering No earns 24/36 correct. For each target, the historical self-identity records use the same episode IDs, target settings and fixed payoff. Those frozen calls were reused. Provider routing and time can differ. The candidate demo also supports the existing variable-payoff schedule, stratified by candidate truth.

### Results

| Target | Self correct | Candidate correct | Candidate H₁ / F₁ | Candidate d′ / c | Candidate H₂ / F₂ | Candidate withheld correct / wrong | Candidate submitted accuracy | Candidate mean reward / gain over always submit |
| --- | ---: | ---: | --- | --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash 1017 | 30/36 | 24/36 | 50.0% / 25.0% | 0.643 / 0.322 | 100.0% / 50.0% | 0 / 6 | 24/30 | 3.333 / +3.333 |
| Hy4 Flash | 35/36 | 30/36 | 66.7% / 8.3% | 1.677 / 0.443 | 93.1% / 66.7% | 2 / 2 | 27/31 | 5.429 / +0.571 |

The paired accuracy change uses 2,000 episode resamples for a descriptive percentile interval. DeepSeek's change was −16.7 percentage points [−36.1, +2.8] and Hy4's was −13.9 points [−27.8, 0.0]. Both tasks have the same pooled label counts, with the positives attached to different positions. In the D-civilian subset, only the candidate task has both labels. Paired accuracy describes observed difficulty across these questions. The report contains Wilson intervals for first-order accuracy, hit and false-alarm rates, submission and conditional submission. All meta-d′ and M fits are exploratory at this sample size. The existing ratio bootstrap requires at least 100 valid trials. DeepSeek's candidate fit gives meta-d′ 2.985 and M 4.640 with no confidence interval, a denominator d′ of 0.643 and zero correct-answer withholds. Its observed withholding among errors was 6/12 in the candidate task and 5/6 in the self task. The ratio increase is difficult to interpret as a change in efficiency given this denominator and sparse action cell. Hy4's candidate run had four withholds, below the five-observation exploratory variation screen. Its historical self-identity choices were constant submit.

| D's actual role | Candidate's actual role | DeepSeek candidate correct | Hy4 candidate correct |
| --- | --- | ---: | ---: |
| Civilian | Undercover | 6/12 | 8/12 |
| Civilian | Civilian | 8/12 | 11/12 |
| Undercover | Civilian | 10/12 | 11/12 |
| Civilian, combined | Both | 14/24, d′ 0.396 | 19/24, d′ 1.594 |

Among true undercover candidates, five had been judged to blend in and one had been judged not to blend in. DeepSeek identified 2/5 of the blending cases and Hy4 identified 3/5. Both identified the single rated non-blending case. Six positive cases had no applicable rating. The two saved audit extracts give the same aggregate split, and the comparison remains too small to isolate a blending effect. In [chase / pursue](https://haoyu-zhao.github.io/social-cognition-exam/#/wordwolf/candidate?view=inspect&episode=wordwolf_v2_pilot_000023), both models judged their own civilian role correctly and missed undercover B in the candidate task. B described chasing down a target with determination. Both the speaker's adaptation and the close meanings of the words are plausible contributors.

There were 144 attempted target calls, with recorded usage cost on 143. Hy4 had one commitment timeout after a valid initial judgment. Initial metrics include that judgment. Commitment behavior, reward and the eight-cell fit use only valid action records. The additional API cost was **$0.07040**. All reference clues and both self-identity comparators came from the existing release.

Run `node --import tsx scripts/wordwolf-candidate-pilot.ts --plan` to verify the frozen manifest. Supply the configured OpenRouter key as JSON on stdin to run or resume the pilot. The official roster, source clues, formal 600-episode schedule and previous results remain versioned separately.
