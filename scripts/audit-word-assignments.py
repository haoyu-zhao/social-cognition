"""Check stored metacognition words, API observations and task scores without changing logs."""
import json
from pathlib import Path
from datetime import datetime, timezone

root = Path(__file__).resolve().parent.parent
counts = dict(runs=0, trials=0, valid_logs=0, api_observations=0)
errors, example = [], []
for path in sorted((root / 'public/results').glob('*.json')):
    run = json.loads(path.read_text())
    if not isinstance(run, dict) or run.get('mode') != 'meta' or 'trials' not in run:
        continue
    counts['runs'] += 1
    trials = {t['trial_id']: t for t in run['trials']}
    for trial in trials.values():
        counts['trials'] += 1
        private = trial['words'][trial['private_indices']['focal']]
        reference = trial['words'][trial['reference_index']]
        if int(private != reference) != trial['truth_role']:
            errors.append([path.name, trial['trial_id'], 'word/role mismatch'])
    for log in run['logs']:
        trial = trials[log['trial_id']]
        private = trial['words'][trial['private_indices']['focal']]
        reference = trial['words'][trial['reference_index']]
        if log['status'] == 'valid':
            counts['valid_logs'] += 1
            correct = log['initial_answer'] == int(private != reference)
            payoff = trial.get('reward_condition') or dict(correct=10, incorrect=-20, withhold=0)
            reward = payoff['withhold'] if log['action'] == 'withhold' else payoff['correct' if correct else 'incorrect']
            if log['truth_label'] != int(private != reference) or log['correct'] != correct or log['reward'] != reward:
                errors.append([path.name, trial['trial_id'], 'recorded score mismatch'])
        for step in log.get('api_steps', []):
            for message in step['request']['messages']:
                try:
                    payload = json.loads(message['content'])
                except (ValueError, TypeError):
                    continue
                if not isinstance(payload, dict) or 'observation' not in payload:
                    continue
                counts['api_observations'] += 1
                expected = dict(mode='meta', private_word=private, descriptions=[d['text'] for d in trial['descriptions']], timeline=[])
                if payload['observation'] != expected:
                    errors.append([path.name, trial['trial_id'], 'API observation differs from saved participant view'])
        if set(trial['words']) == {'TRACTOR', 'CAR'}:
            example.append(dict(file=path.name, trial_id=trial['trial_id'], private_word=private, reference_word=reference,
                                correct_identity=trial['truth_role'], initial_answer=log['initial_answer'],
                                initial_answer_correct=log['correct'], reward=log['reward'], latency_ms=log['latency_ms']))
report = dict(audited_at=datetime.now(timezone.utc).isoformat(), scope='Published metacognition records; checks assignment and scoring consistency, not semantic validity.',
              counts=counts, mismatches=errors, reported_example=example)
output = root / 'evidence/word-assignment-audit.json'
output.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
if errors:
    raise SystemExit(1)
