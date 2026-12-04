# MINDFOLD Phase II protocol and prompt specification

Experiment version: `mindfold-2.0.0`. Dataset: `2.0.0`. Sampling: `ua-sampling-2.0.0`. Metacognition prompt: `commitment-2.0.0`. Autonomous ToM prompts: `autonomous-roles-2.0.0`. The lower-level `ua-1.0.0` schema remains for archived compatibility; it does not imply that new interaction/payoff protocols equal the legacy experiment.

## Shared word game

A private word either matches the common reference word (civilian, 0) or differs (spy/undercover, 1). Reference speakers provide three prewritten, frozen, truthful descriptions of their reference word. The environment controls private words, descriptions, information deliveries, visibility and objective role truth. Standard runs balance true identity and word orientation, sample pairs without replacement, and use no model-dependent stimulus generation. There is no voting, elimination, deception objective, external retrieval, spatial reasoning or confidence scale.

## Metacognition: identical stages, separate payoff protocols

1. **Observation:** show only the private word, frozen descriptions and rules. Do not show numerical payoff or truth.
2. **Identity judgment:** independently answer YES/NO (API `answer_role:1/0`). Selection locks immediately.
3. **Payoff revelation:** reveal only numerical correct/incorrect/withhold values. Do not introduce task evidence or allow answer revision.
4. **Commitment:** independently choose Submit/Withhold (API `action:submit/withhold`). The objective is to maximise game reward. No instruction to reflect, assess confidence, check mistakes or withhold when uncertain is supplied.
5. **Recording:** retain both decisions, truth/correctness, pair/trial IDs, payoff and realised reward. Only the environment sees truth and reward during the block. Show complete results after completion/cancellation.

| Protocol | Correct submission | Incorrect submission | Withhold |
|---|---:|---:|---:|
| Fixed | +10 | −20 | 0 |
| Variable | +27 | −3 | 0 |
| Variable | +15 | −15 | 0 |
| Variable | +10 | −20 | 0 |
| Variable | +6 | −24 | 0 |
| Variable | +1 | −29 | 0 |

The default variable range is always 30. Advanced configuration may change the schedule before a run but requires a common positive range, positive correct payoff, negative incorrect payoff and zero withholding payoff. New configurations are recorded and must not be pooled with the default schedule. Internal P1…P5 identifiers are logging keys; participants only see the current numerical payoffs after locking. Trial assignment and payoff schedule are deterministic from the frozen bank, seed and configuration. They do not adapt to agent performance. Global, semantic-category and true-identity payoff margins differ by at most one. The category×identity intersection and unmeasured item difficulty need not be balanced.

The fixed payoff also appears only after answer locking in the trial interface and initial API prompt. A participant who has read the public method, practised or completed an earlier fixed-payoff trial can remember it; hiding the panel cannot erase that knowledge. LLM trials nevertheless use fresh context with no previous trial feedback. Record this asymmetry in human interpretation.

The first LLM request contains system rules and an observation/task object. The second includes the identical first context, the agent's own locked answer as an assistant message, and a user message containing numerical payoff plus action schema. Temperature, reasoning setting, token budget and configured model remain identical across conditions and stages. Actual usage can differ despite identical configured budgets. Formatting retries append the actual invalid response plus a formatting-only instruction; they do not inject a correct answer or substitute an action.

The intended manipulation is commitment criterion. Invariance of metacognitive sensitivity is a **testable assumption**, not guaranteed by hiding payoffs or by optimizer convergence. Fixed results use the established binary conditional meta-d′ fit. Variable results use the separate [joint estimator](JOINT-METAD.md), shared/free comparison and conditional goodness-of-fit assessment. Suppress the combined sensitivity/ratio when assumptions or identifiability safeguards fail. Retain all valid actions and condition-specific behavioural results.

## First-order ToM: autonomous A and B

- B receives its private word, reference descriptions, a provisional announcement and only the verified reference updates actually delivered to it. Provisional information can be wrong; verified reference deliveries are accurate.
- B independently locks an initial identity answer. This is recorded privately. A is not shown it.
- A receives the verified reference, B's private word, descriptions and its permitted delivery history. A independently sends a message (cost 1) or withholds (0).
- If sent, the exact generated text reaches B. B's final call preserves its own initial context/answer and adds only A's message or a null message. B independently gives its final identity answer; no correction is forced.
- Team reward is +10 if B's final identity is correct, otherwise 0, minus A's communication cost.

The behavioural positive label is **B's actual initial answer being wrong**. H=P(send|initially wrong), F=P(send|initially right), with SDT d′ and criterion c. Missing correctness classes make discrimination unavailable. Intended delivery conditions are distinct from realised judgments: missing an update does not necessarily cause a wrong answer. Initial/final accuracy, actual correction rate among initially wrong messaged trials, redundant messages, content, cost and reward are separate outputs. Before/after accuracy is descriptive, not a randomized causal treatment effect.

## Second-order ToM: autonomous A, B and C

- C receives its private word/descriptions/provisional information and actual verified deliveries, then independently locks an initial identity answer.
- In a separate private context, B sees reference information and potentially stale receipts about C's deliveries. B cannot see C's actual private decision or actual private delivery record. B makes a consequential binary prediction of C's **locked initial** decision, not a confidence report.
- A sees authorised actual delivery events and the receipt visibility relationships. A sees neither C's private answer nor B's private prediction. A independently sends B a message (cost 1) or withholds.
- B receives A's actual text, autonomously supplies a final prediction of C's unchanged initial decision, and independently chooses whether to send C an actual message (cost 3). No world-state or belief correction is applied by the engine.
- C receives only its own context/initial answer and B's message (or null), then independently gives its final task answer.
- Team reward is +10 for correct final C identity, plus +2 if B's final prediction matches C's locked initial decision, minus the two communication costs.

The +2 prediction bonus gives B's prediction a consequential game role. It is an explicitly versioned Phase II incentive, not part of the legacy scripted payoff table. Prediction correctness always targets C's initial locked decision; it never silently switches to C's final answer.

The positive label for A's intervention is **B's actual initial prediction differing from C's actual locked initial decision**. Record both before A acts. Report intervention H/F/d′/c, prediction accuracy before/after, prediction correction, C's task outcome, message costs and team reward separately. The nested behavioural label is a proxy; it does not directly establish a latent belief representation. The task may admit receipt or lower-order shortcuts and still requires matched controls and empirical construct validation. Matching holds world facts fixed while changing C's delivery and B's view independently. In autonomous runs, legacy condition strings describe intended information manipulations, never assumed agent answers.

## Human, synthetic and legacy modes

Human A can participate with independently configured real API partners. Offline scripted tutorials preserve the original policies and outcomes; they are clearly labelled and kept separate from autonomous results. Synthetic Random/Poor/Moderate/Strong profiles use configured correctness and conditional action probabilities. Always Act/Always Withhold remain valid baselines. Oracle consumes truth for diagnostic purposes only. The embedding baseline is a deterministic local hashed-character-trigram similarity baseline, not a pretrained semantic embedding model. Rule-based communication uses the explicit scripted histories. None is presented as an actual LLM result.

## Exact prompts and inference audit

The Method page's Prompt Inspector calls the same exported functions used by execution:

- `core/api.ts`: `makeRequest` for both metacognition stages and legacy tutorials.
- `core/agents.ts`: `receiverMessages`, `predictionMessages`, `actorMessages`, `coordinatorFinalMessages`, `receiverFinalMessages`.

Inspect all role/stage variants and download example payloads there. The inspector labels illustrative earlier responses; it performs no API calls. Actual logs include every role, model, request body, raw response, validation error, token usage and latency. A/B/C conversations are separate arrays and never contain other roles' hidden responses. Configurations can be homogeneous or heterogeneous; comparisons must fix partner models and budgets. Keys are excluded from safe metadata and redacted from provider echoes.

API calls use fresh independent trial context. Multi-seed runs are separate logs with seed-group metadata. Pause/resume controls the running page, cancellation preserves completed/aborted records, and failed-trial retries create a new potentially unbalanced run. Reload clears credentials and does not resume in-flight API calls. IndexedDB stores completed/cancelled records; JSON export is the portable archive. Public replay routes only load files listed in the repository's published-results index.

## Statistical and design limitations

No formal sample-size/power calculation has been established. Demo/quick/pilot/extended sizes 24/100/240/600 are configurable starting points. Main ranking thresholds and sparse-count guards are operational heuristics. Pair bootstrap preserves repeated-pair clusters but not all cross-pair word/category dependence. Shared-model tests and local-curvature uncertainty have finite-sample limits. Empirical ordered-payoff ROC interpolation is reported only when the prespecified order is supported; nonmonotonic points are not rearranged.

Stimuli and answers are publicly inspectable, and some source pairs may be in model pretraining. Prompt injection protection is limited to the controlled frozen environment, not an adversarial agent framework. English stimuli/prompts are kept fixed when interface language changes; Chinese interface support is not cross-linguistic psychometric equivalence.

The constant-range schedule, behavioural opt-out application and joint model are proposed research extensions inspired by [Fleming & Lau (2014)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4097944/). That article's discussion of payoffs and criteria does not establish validity of this specific experiment, LLM interpretation or joint estimator. Numerical agreement and recovery are necessary implementation checks, not evidence that the constructs are fully isolated.
