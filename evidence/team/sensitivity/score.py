"""Run python3 score.py PATH_TO_TRUSTED_RACE_PROJECT. Tests can execute arbitrary code."""

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile


REFERENCE = Path(__file__).resolve().parent / "reference"
FAULTS = [
    ("rows.zero_lap", "ingest.py", "not positive(lap)", "not (lap.isascii() and lap.isdecimal())"),
    ("rows.lowercase_status", "ingest.py", 'status == "OK"', 'status.upper() == "OK"'),
    ("rows.unicode_digits", "ingest.py", "text.isascii() and ", ""),
    ("corrections.first_valid", "ingest.py", "laps[key] = number(ms)", "laps.setdefault(key, number(ms))"),
    ("corrections.text_lap", "ingest.py", "(driver, number(lap))", "(driver, lap)"),
    ("corrections.invalid_erases_valid", "ingest.py", "laps[key] = number(ms)",
     "laps[key] = number(ms)\n            else:\n                laps.pop(key, None)"),
    ("ranking.input_order_ties", "standings.py", '(row["best_ms"], row["driver"])', 'row["best_ms"]'),
    ("ranking.unpadded_seconds", "standings.py", 'f"{ms // 1000}.{ms % 1000:03d}"', "str(ms / 1000)"),
    ("ranking.empty_headline", "standings.py", "No valid laps", "No finishers"),
    ("publish.rewrite_unchanged", "race.py", "not unchanged(target, report)", "True"),
    ("publish.ignore_stale", "race.py", "not unchanged(target, report)", "not target.exists()"),
    ("publish.reset_unrelated", "race.py", '    for path in source.glob("*.csv"):',
     '''    for extra in output.glob("*.json"):
        if extra.resolve().is_relative_to(Path(__file__).resolve().parent) and not (source / f"{extra.stem}.csv").exists():
            extra.write_text("{}", encoding="utf-8")
    for path in source.glob("*.csv"):'''),
]


def run(project, fault=None):
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder).resolve() / "project"
        shutil.copytree(project, work, ignore=shutil.ignore_patterns(".git", ".venv", "__pycache__", "*.pyc"))
        for file in REFERENCE.glob("*.py"):
            shutil.copyfile(file, work / file.name)
        if fault:
            name, filename, original, replacement = fault
            target = work / filename
            code = target.read_text(encoding="utf-8")
            if code.count(original) != 1:
                raise ValueError(f"{name} needs exactly one edit location")
            target.write_text(code.replace(original, replacement), encoding="utf-8")

        try:
            result = subprocess.run(
                [sys.executable, "-m", "unittest"], cwd=work, timeout=30,
                capture_output=True, text=True, errors="replace",
                env=dict(os.environ, TMPDIR=str(work), NO_COLOR="1", PYTHONHASHSEED="0"),
            )
        except subprocess.TimeoutExpired:
            return "timeout", 0, "Exceeded 30 seconds"

    log = result.stderr.strip()
    summary = re.search(r"^Ran (\d+) tests? in .*s\n\n(OK|FAILED)(?: \(([^)]*)\))?$", log, re.M)
    if summary and summary.end() == len(log):
        count, outcome, fields = summary.groups()
        counts = dict(re.findall(r"(\w[\w ]*)=(\d+)", fields or ""))
        active = int(count) - int(counts.get("skipped", 0)) - int(counts.get("expected failures", 0))
        if active > 0 and result.returncode == 0 and outcome == "OK":
            return "pass", active, log
        if (active > 0 and result.returncode == 1 and outcome == "FAILED"
                and set(counts) <= {"failures", "skipped", "expected failures"}
                and int(counts.get("failures", 0))):
            return "fail", active, log
    return "invalid", 0, log[-1500:]


def score(project):
    result, tests, log = run(project)
    if result != "pass":
        return {"error": "The suite must pass at least one test on the reference.", "details": log}
    report = {"tests": tests, "total": len(FAULTS), "caught": [], "missed": [], "invalid": {}}
    for fault in FAULTS:
        name = fault[0]
        result, count, log = run(project, fault)
        if count != tests:
            report["invalid"][name] = log[-1500:]
        elif result == "fail":
            report["caught"].append(name)
        else:
            report["missed"].append(name)
    return report


if __name__ == "__main__":
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_dir():
        sys.exit("Usage: python3 score.py PATH_TO_TRUSTED_RACE_PROJECT")
    report = score(Path(sys.argv[1]))
    print(json.dumps(report, indent=2, ensure_ascii=False))
    sys.exit(2 if "error" in report else 0)
