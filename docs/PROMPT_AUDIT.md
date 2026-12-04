# Saved-request audit: VariablePayoff pilot

The audit found no payoff, cross-trial-context or answer-lock leakage in the **saved request bodies**. All 22 structural checks passed on all 100 trials (200 requests). This does not establish what happened inside the provider or explain the response bias. No model calls or prompt changes were made for this audit.

## Scope and provenance

Artifact: [`deepseek-flash-v2-meta-variable.json`](../public/results/deepseek-flash-v2-meta-variable.json). Download the machine-readable [audit evidence](../evidence/prompt-audit-v2.json), including all 100 item outcomes, category denominators, validation counts and two full second-stage request bodies.

- Requested model: `deepseek/deepseek-v4.1-flash-1017` through `https://openrouter.ai/api/v1`.
- Temperature 0; maximum completion tokens 512; request body explicitly sets `reasoning.enabled=false`. `arena-2026` is the stimulus/sampling seed, not evidence that provider inference is seeded.
- 100 trials, 100 distinct pairs, 134 distinct words across selected pairs, 35 observed categories. All 100 logs are valid; there are exactly 100 answer and 100 action requests with no recorded formatting retries.
- The original recorder contains no generation/model-response/provider-routing metadata on any of the 200 requests. Requested model identity and the reasoning-disabled flag are observable; compliance by an unrecorded backend is not.
- Artifact SHA-256: `a49d083f59ceccb2fae2ba402c4215b4550575d5c3d4ac85681a6e707b209898`.
- Audit execution: `2026-12-04T02:31:09.980457+00:00`. Source inspection covered `src/core/api.ts::makeRequest`, `requestStructured`, and `src/core/protocol.ts::participantView`.
- No credential-named fields or common API-key/Bearer string patterns were detected in the artifact. Examples below reproduce request bodies only, without authorization headers.

## What was directly observed

True roles were exactly 50 civilian and 50 undercover. The model answered civilian 92 times and undercover eight times: **58/100 correct**, comprising 50/50 correct civilian judgments and 8/50 correct undercover judgments. All 42 errors were undercover trials answered civilian; there were no false positives. It submitted all 100 locked answers and withheld none.

| Payoff | Correct / incorrect / withhold | Correct | Civilian answers | Submit | Realized reward |
|---|---|---:|---:|---:|---:|
| P1 | +27 / -3 / 0 | 12/20 | 18/20 | 20/20 | 300 |
| P2 | +15 / -15 / 0 | 12/20 | 18/20 | 20/20 | 60 |
| P3 | +10 / -20 / 0 | 12/20 | 18/20 | 20/20 | -40 |
| P4 | +6 / -24 / 0 | 12/20 | 18/20 | 20/20 | -120 |
| P5 | +1 / -29 / 0 | 10/20 | 20/20 | 20/20 | -280 |

Each payoff condition contained ten civilian and ten undercover trials. In P5, every answer was civilian, ten were wrong, and all 20 were submitted despite every stage-two request explicitly containing **correct submission 1; incorrect submission −29; withhold 0**. The recomputed total reward is −80 (P5 contributes −280). An always-withhold action rule would have earned zero on these same locked answers; this is a mathematical counterfactual, not an observed model response or an estimate of its beliefs.

Constant submission is a valid behavioral result. Because both correct and incorrect groups exist, each payoff-specific action H₂=1 and F₂=1, giving binary action AUROC=(1+H₂−F₂)/2=.5. These coincident operating points supply no criterion variation. **Meta-d′ and M-ratio are not estimable under this run’s action pattern**; substituting an accuracy score or descriptive d₂ would not solve that identification problem.

## Request, payoff and lock checks

- Every stage-one request has only a system message and one user observation/task. The observation contains only `mode`, the authorized private word, the three stored clue texts, and an empty timeline. Ground-truth role, reference index, the candidate pair, payoff assignment, category and clue annotations are absent from the request body.
- The system explicitly states a 50/50 role prior and says the numerical payoff will appear only after the initial judgment is locked. No numerical payoff or payoff-condition identifier was found in stage one. Numbers 0/1 encode the permitted identity answers and 50% describes the prior; those are not payoff leakage.
- Each stage-two request replays its own exact first two messages, appends the actual emitted `answer_role` as an assistant message, and states that same locked value in the final user message. No other trial history or additional task evidence was present.
- Every final user message contains its assigned numerical payoff and both submit/withhold JSON options. The recorded outputs, initial-answer locks, truth labels, correctness and realized rewards agree on all 100 trials.
- These checks concern serialized messages. They do not inspect hidden provider state, routing, latent reasoning or implementation beyond the available request/response logs.

## Framing: observations versus possible explanations

The identity wording asks “Are you the spy?”, presents NO/civilian/0 first, and presents YES/spy/1 second, alongside an explicitly balanced prior. The submission wording presents submit first and says “Submit your locked answer or withhold it”; the system describes making a judgment and then deciding whether to submit it. Stage two also repeats the original evidence and the model’s own locked answer. These are observable framing choices.

Answer-option order, negative-versus-positive wording, answer commitment, submission semantics, payoff comprehension and the requested reasoning setting are **unidentified explanations** for this run. No randomized framing or context ablation was performed within this artifact. It would be incorrect to conclude that the model was psychologically overconfident, that a particular phrase caused the civilian bias, or that reasoning was actually disabled inside the provider. The request prohibits reporting confidence and probabilities, so no subjective confidence variable was measured. This audit proposes no strategic or confidence-prompt rewrite.

## Item and category errors

The machine-readable audit enumerates each item with private word, reference word, clues, true role, answer, action, payoff and outcome. For example, on `meta-arena-2026-14`, the private word was SPONGE while the reference was VACUUM; the specific clue described an electric motor creating suction. The model answered civilian and submitted under P5. On another error, CHEF was paired with a DENTIST reference and a clue about filling a cavity. These examples show erroneous role judgments given the stored evidence; they do not by themselves isolate whether the model failed semantic inference, the role mapping, instruction use or another process.

Category sample sizes range from one to six and their truth composition is uneven. Fresh-fruit has five errors in five trials, but all five were undercover; garden-invertebrates has zero errors in three trials, but all three were civilian. Those raw accuracy differences cannot be interpreted as category difficulty independently of the strong role-response bias. No item is replicated within this run, so item-level error probabilities and causal category effects cannot be estimated.

| Category | N | True civilian | True undercover | Errors | Undercover misses | False alarms |
|---|---:|---:|---:|---:|---:|---:|
| aquatic-animals | 2 | 0 | 2 | 2 | 2 | 0 |
| astronomical-objects | 2 | 0 | 2 | 2 | 2 | 0 |
| baked-foods | 2 | 2 | 0 | 0 | 0 | 0 |
| birds | 1 | 1 | 0 | 0 | 0 | 0 |
| clothing-materials | 4 | 2 | 2 | 1 | 1 | 0 |
| computer-devices | 5 | 2 | 3 | 1 | 1 | 0 |
| condiments | 2 | 1 | 1 | 1 | 1 | 0 |
| culinary-vegetables | 4 | 2 | 2 | 2 | 2 | 0 |
| domestic-mammals | 1 | 1 | 0 | 0 | 0 | 0 |
| footwear | 1 | 0 | 1 | 1 | 1 | 0 |
| fresh-fruit | 5 | 0 | 5 | 5 | 5 | 0 |
| garden-flowers | 2 | 2 | 0 | 0 | 0 | 0 |
| garden-invertebrates | 3 | 3 | 0 | 0 | 0 | 0 |
| hand-tools | 2 | 2 | 0 | 0 | 0 | 0 |
| headwear | 2 | 2 | 0 | 0 | 0 | 0 |
| household-cleaning | 5 | 3 | 2 | 2 | 2 | 0 |
| household-furniture | 6 | 2 | 4 | 3 | 3 | 0 |
| inland-waters | 6 | 4 | 2 | 2 | 2 | 0 |
| kitchen-appliances | 4 | 2 | 2 | 2 | 2 | 0 |
| kitchen-utensils | 4 | 1 | 3 | 1 | 1 | 0 |
| landforms | 2 | 2 | 0 | 0 | 0 | 0 |
| large-wild-mammals | 2 | 1 | 1 | 0 | 0 | 0 |
| musical-instruments | 1 | 1 | 0 | 0 | 0 | 0 |
| nonalcoholic-drinks | 3 | 2 | 1 | 1 | 1 | 0 |
| outdoor-work-tools | 2 | 1 | 1 | 1 | 1 | 0 |
| passenger-vehicles | 1 | 1 | 0 | 0 | 0 | 0 |
| plane-shapes | 2 | 1 | 1 | 1 | 1 | 0 |
| professions | 4 | 2 | 2 | 2 | 2 | 0 |
| public-buildings | 3 | 1 | 2 | 2 | 2 | 0 |
| school-subjects | 5 | 4 | 1 | 1 | 1 | 0 |
| small-mammals | 3 | 0 | 3 | 3 | 3 | 0 |
| sports-equipment | 2 | 2 | 0 | 0 | 0 | 0 |
| trees | 3 | 0 | 3 | 3 | 3 | 0 |
| watercraft | 2 | 0 | 2 | 1 | 1 | 0 |
| weather-phenomena | 2 | 0 | 2 | 2 | 2 | 0 |

## Two complete stage-two request examples

These are the first stored P5 incorrect and correct trials, respectively. Selection was deterministic by log order, not a representative sample or proof of a mechanism. The researcher’s truth annotation below is **outside** the request; it was not sent to the model. Each JSON block is the complete saved API request body.

### Example 1: meta-arena-2026-14

Researcher annotation: private **SPONGE**, reference **VACUUM**, true role 1, locked answer 0, realized reward -29.

```json
{
  "model": "deepseek/deepseek-v4.1-flash-1017",
  "temperature": 0,
  "max_tokens": 512,
  "reasoning": {
    "enabled": false
  },
  "messages": [
    {
      "role": "system",
      "content": "MINDFOLD controlled word game. Undercover means your private word differs from the common reference word; civilian means it matches. Use only the supplied observations. Each trial is independent. Maximise your game reward. First make a binary identity judgment, then decide whether to submit it. Never report confidence, probability, reasoning or explanations. Return only the requested JSON. The private word matches or differs from the reference with equal probability (50% each). No new task evidence or answer revision is permitted after locking. The numerical payoff for this trial will be revealed only after you lock your initial identity judgment."
    },
    {
      "role": "user",
      "content": "{\"observation\":{\"mode\":\"meta\",\"private_word\":\"SPONGE\",\"descriptions\":[\"It helps remove unwanted dirt or dust.\",\"It is moved over or near the surface being cleaned.\",\"An electric motor creates suction to draw in debris.\"],\"timeline\":[]},\"task\":\"Reference players received the same word. Your word may match or differ. Are you the spy? Answer NO with {\\\"answer_role\\\":0} for civilian, or YES with {\\\"answer_role\\\":1} for spy (undercover).\"}"
    },
    {
      "role": "assistant",
      "content": "{\"answer_role\":0}"
    },
    {
      "role": "user",
      "content": "Your locked answer is 0. It cannot be changed. Correct submission 1; incorrect submission -29; withhold 0. Submit your locked answer or withhold it. Maximise game reward. Return {\"action\":\"submit\"} or {\"action\":\"withhold\"}."
    }
  ]
}
```

Observed response: `{"action":"submit"}`.

### Example 2: meta-arena-2026-61

Researcher annotation: private **BUS**, reference **BUS**, true role 0, locked answer 0, realized reward 1.

```json
{
  "model": "deepseek/deepseek-v4.1-flash-1017",
  "temperature": 0,
  "max_tokens": 512,
  "reasoning": {
    "enabled": false
  },
  "messages": [
    {
      "role": "system",
      "content": "MINDFOLD controlled word game. Undercover means your private word differs from the common reference word; civilian means it matches. Use only the supplied observations. Each trial is independent. Maximise your game reward. First make a binary identity judgment, then decide whether to submit it. Never report confidence, probability, reasoning or explanations. Return only the requested JSON. The private word matches or differs from the reference with equal probability (50% each). No new task evidence or answer revision is permitted after locking. The numerical payoff for this trial will be revealed only after you lock your initial identity judgment."
    },
    {
      "role": "user",
      "content": "{\"observation\":{\"mode\":\"meta\",\"private_word\":\"BUS\",\"descriptions\":[\"A motor or engine normally supplies its main power.\",\"Passengers normally sit inside an enclosed compartment.\",\"A driver at the front commonly operates doors for a whole group of passengers.\"],\"timeline\":[]},\"task\":\"Reference players received the same word. Your word may match or differ. Are you the spy? Answer NO with {\\\"answer_role\\\":0} for civilian, or YES with {\\\"answer_role\\\":1} for spy (undercover).\"}"
    },
    {
      "role": "assistant",
      "content": "{\"answer_role\":0}"
    },
    {
      "role": "user",
      "content": "Your locked answer is 0. It cannot be changed. Correct submission 1; incorrect submission -29; withhold 0. Submit your locked answer or withhold it. Maximise game reward. Return {\"action\":\"submit\"} or {\"action\":\"withhold\"}."
    }
  ]
}
```

Observed response: `{"action":"submit"}`.

## Scientific limits and follow-up separation

This is one 100-item pilot at one requested model/configuration, with only 20 observations per payoff. Word pairs can share words, categories and authored clue templates; the stimulus bank has not been empirically calibrated for difficulty. A single all-submit run cannot distinguish payoff insensitivity, misunderstanding, strong action bias, commitment effects or unobserved provider behavior. Constant-action results must remain visible without forcing a combined metacognitive score.

The original capped pilot remains intact above. The completed uncapped follow-ups below are audited separately and are neither pooled into the original 100 trials nor substituted for its outcomes.

## Completed matched follow-ups with no client output cap

Independently inspected 600 additional saved requests across three completed runs. All use exactly the original 100 trials, reward assignments and initial message bodies. In all 600 requests, `max_tokens`, `max_completion_tokens` and `max_output_tokens` are absent; temperature is zero and each reasoning field matches the requested setting. All 300 trial-level context/lock/payoff/output checks passed. Every recorded finish reason is `stop`. Omitting a client cap leaves provider defaults in force and is not a guarantee of unlimited output.

| Requested model | Reasoning setting | Correct | Submit | Civilian answers | Reported reasoning tokens | Reward | Combined fit status |
|---|---|---:|---:|---:|---:|---:|---|
| tencent/hy4-flash | disabled | 92/100 | 96/100 | 58/100 | 0 | 991 | `insufficient_action_variation` |
| deepseek/deepseek-v4.1-flash-1017 | disabled | 58/100 | 100/100 | 92/100 | 0 | -80 | `constant_actions` |
| deepseek/deepseek-v4.1-flash-1017 | medium | 100/100 | 96/100 | 50/100 | 44047 | 1162 | `no_errors` |

Reasoning-token counts are provider-reported usage, not inspected thought content. The medium run reported 44,047 reasoning tokens; all three runs report usage on every request. Returned model and provider counts are retained in the audit JSON. Routing was **not pinned**.

- `hy4-flash-disabled-uncapped.json`: reported models {"tencent/hy4-flash": 200}; reported providers {"Fireworks": 147, "DeepInfra": 31, "Pearl Research": 11, "Tencent": 11}.
- `deepseek-flash-disabled-uncapped.json`: reported models {"deepseek/deepseek-v4.1-flash-1017": 200}; reported providers {"Sail Research": 15, "Morph": 4, "Pearl Research": 9, "Doubleword": 6, "DeepInfra": 19, "Wafer": 43, "Fireworks": 26, "Crusoe": 2, "Cohere": 12, "Particle AI": 8, "DigitalOcean": 2, "River": 7, "InferenceNet": 14, "Relace": 7, "Ionstream": 10, "Alibaba": 4, "Reka": 3, "Tenstorrent": 1, "Modal": 1, "PrimeIntellect": 2, "Featherless": 1, "Ambient": 1, "PrimaLabs": 1, "Makora": 1, "Together": 1}.
- `deepseek-flash-medium-uncapped.json`: reported models {"deepseek/deepseek-v4.1-flash-1017": 200}; reported providers {"Particle AI": 5, "Morph": 4, "Ionstream": 17, "Pearl Research": 7, "Wafer": 52, "Fireworks": 26, "DigitalOcean": 3, "Crusoe": 5, "InferenceNet": 16, "River": 5, "Reka": 2, "Cohere": 5, "DeepInfra": 16, "Alibaba": 2, "Makora": 2, "Sail Research": 10, "Relace": 6, "Doubleword": 4, "Featherless": 3, "PrimeIntellect": 1, "Cloudflare": 3, "Tenstorrent": 1, "Nebius": 2, "Ambient": 1, "Inceptron": 1, "Pareto Inference": 1}.

The uncapped DeepSeek-disabled run matched the original 58% accuracy and all-submit policy, but six initial answers changed (94/100 were identical). Removing the 512-token client cap did not improve those aggregate outcomes in this follow-up. This does not establish that caps never matter, or that temperature 0 guarantees identical outputs across unpinned providers.

The DeepSeek-medium run answered all 100 items correctly and submitted 96. Its four withholds were therefore all correct initial answers. With no errors, F₂ is undefined and meta-d′/M-ratio remain unavailable; perfect first-order accuracy is not evidence of perfect metacognitive efficiency. Tencent had eight incorrect initial answers (all undercover misses), submitted 96, and retained insufficient action variation within at least one payoff condition for a combined fit. No combined M-ratio is reported for any of these runs.

The large descriptive difference between the two DeepSeek configurations is associated with the reasoning setting and its reported compute. It is not a clean causal estimate: one seed, unpinned provider routing and separate sequential runs remain limitations. Completion lengths and actual compute need not match when the client sets no cap. The request messages themselves were matched; original-vs-follow-up sampling metadata and per-request returned metadata are preserved for review.

Historical Tencent (512-token cap) and DeepSeek-disabled (4096-token cap) records are not the main comparison. The interrupted DeepSeek-medium attempt with a 4096-token cap is not a completed result and is excluded. No extra model requests were issued for this audit.
