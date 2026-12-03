"""Run the actual metadpy 0.1.1 MLE; never substitute Type-2 d-prime.

Examples:
  .venv/bin/python reference/oracle.py --output reference/golden.json
  .venv/bin/python reference/oracle.py --input exported-run.json
  .venv/bin/python reference/oracle.py --input counts.json

Counts JSON has nR_S1/nR_S2. Run JSON contains logs (or trials) with
mode=meta, status=valid, truth_label, initial_answer and action.
"""
import argparse
import importlib.metadata
import inspect
import json
import math
import os
from pathlib import Path
import tempfile

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "undercover-matplotlib"))
os.environ.setdefault("XDG_CACHE_HOME", str(Path(tempfile.gettempdir()) / "undercover-cache"))
import numpy as np
from scipy.stats import norm
from scipy.optimize import minimize
from metadpy.mle import metad, fit_metad, fit_meta_d_logL


def counts_from_logs(payload):
    rows = payload if isinstance(payload, list) else payload.get("logs", payload.get("trials", []))
    counts = [[0] * 4, [0] * 4]
    for row in rows:
        if row.get("mode", "meta") not in ("meta", "metacognition") or row.get("status") != "valid":
            continue
        truth, answer, action = row.get("truth_label"), row.get("initial_answer"), row.get("action")
        if truth not in (0, 1) or answer not in (0, 1) or action not in ("submit", "withhold"):
            raise ValueError("Valid metacognition records must retain truth, initial answer and action")
        index = (0 if action == "submit" else 1) if answer == 0 else (3 if action == "submit" else 2)
        counts[truth][index] += 1
    return {"id": payload.get("run_id", "raw_logs") if isinstance(payload, dict) else "raw_logs", "nR_S1": counts[0], "nR_S2": counts[1]}


def oracle(fixture):
    a, b = np.asarray(fixture["nR_S1"], dtype=float), np.asarray(fixture["nR_S2"], dtype=float)
    if a.shape != (4,) or b.shape != (4,) or not np.isfinite([a, b]).all() or (a < 0).any() or (b < 0).any():
        raise ValueError("Expected two finite, nonnegative four-cell vectors")
    total = float(sum(a) + sum(b))
    d1 = norm.ppf(sum((b + .25)[2:]) / sum(b + .25)) - norm.ppf(sum((a + .25)[2:]) / sum(a + .25))
    status = fixture.get("expected_status", "ok")
    result = {**fixture, "n": total, "padding": .25, "reference": None}
    # No optimizer is meaningful without both stimuli or when c_meta divides by zero.
    if not sum(a) or not sum(b) or abs(d1) < .05:
        result["oracle_status"] = "undefined_or_near_zero_type1; intentionally not fitted"
        return result
    # Counts interface, padding applied once by metad. Do not pass already-padded arrays.
    try:
        frame = metad(nRatings=2, nR_S1=a.copy(), nR_S2=b.copy(), padding=True, padAmount=.25, s=1, verbose=0)
    except ZeroDivisionError as error:
        # Preserve the public API failure. Its normal CDF can round tail areas to zero
        # during trust-constr exploration of biased data. The installed likelihood
        # remains usable around the optimum, using bounded multistart optimization.
        result["public_api_error"] = f"{type(error).__name__}: {error}"
        c1 = -(norm.ppf(sum((b + .25)[2:]) / sum(b + .25)) + norm.ppf(sum((a + .25)[2:]) / sum(a + .25))) / 2
        def fn(x):
            try:
                value = fit_meta_d_logL(x, a + .25, b + .25, 2, d1, c1, 1)
                return value if math.isfinite(value) else 1e300
            except (ZeroDivisionError, ValueError):
                return 1e300
        candidates = [minimize(fn, [m, -gap, gap], method="Nelder-Mead",
            bounds=[(-10, 10), (-20, -1e-8), (1e-8, 20)],
            options={"maxiter": 4000, "xatol": 1e-8, "fatol": 1e-9})
            for m in [-3, -1, 0, 1, 3] for gap in [.5, 1.5]]
        best = min((f for f in candidates if f.success), key=lambda f: f.fun)
        m, left, right = best.x
        cm = m * c1 / d1
        result["reference"] = {"dprime": float(d1), "meta_d": float(m), "m_ratio": float(m / d1),
            "log_likelihood": float(-best.fun), "thresholds": {"left": float(left + cm), "criterion": float(cm), "right": float(right + cm)}}
        result["oracle_status"] = "metad public API failed; installed metadpy likelihood validated with bounded multistart scipy optimizer"
        return result
    primary = frame.iloc[0]
    # Lower-level API returns likelihood/thresholds. It expects already-padded counts.
    detail = fit_metad(nR_S1=a + .25, nR_S2=b + .25, nRatings=2, s=1, verbose=0)
    result["reference"] = {key: float(primary[key]) for key in ("dprime", "meta_d", "m_ratio")}
    result["reference"].update(log_likelihood=float(detail["logL"]), thresholds={
        "left": float(detail["t2ca_rS1"][0]), "criterion": float(detail["meta_ca"]), "right": float(detail["t2ca_rS2"][0])})
    for key in ("dprime", "meta_d", "m_ratio"):
        if abs(result["reference"][key] - float(detail[key])) > 1e-7:
            raise RuntimeError("metad and fit_metad disagree: padding/API regression")
    result["oracle_status"] = "executed; scientifically suppressed in UI" if status != "ok" else "executed"
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=Path(__file__).with_name("fixtures.json"))
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text())
    if isinstance(payload, dict) and "nR_S1" in payload:
        fixtures = [payload]
    elif isinstance(payload, list) and payload and "nR_S1" in payload[0]:
        fixtures = payload
    else:
        fixtures = [counts_from_logs(payload)]
    result = {
        "oracle": "metadpy.mle.metad", "version": importlib.metadata.version("metadpy"),
        "numpy": importlib.metadata.version("numpy"), "scipy": importlib.metadata.version("scipy"),
        "signature": str(inspect.signature(metad)), "padding": .25, "nRatings": 2, "s": 1,
        "fixtures": [oracle(fixture) for fixture in fixtures],
    }
    text = json.dumps(result, indent=2, allow_nan=False) + "\n"
    if args.output:
        args.output.write_text(text)
        print(f"Executed metadpy {result['version']}: {len(fixtures)} fixtures -> {args.output}")
    else:
        print(text)


if __name__ == "__main__":
    main()
