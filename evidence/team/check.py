"""Run python3 check.py path/to/project. Only run on trusted projects."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def report(headline, *rows):
    return {
        "leaderboard": [
            {"driver": driver, "best_ms": ms, "laps": laps} for driver, ms, laps in rows
        ],
        "headline": headline,
    }


HEADER = "driver,lap,ms,status\n"
EMPTY = report("No valid laps")
SAMPLE = ("Ada,1,1234,OK\nAda,2,1700,OK\n", report("Ada wins in 1.234s", ("Ada", 1234, 2)))
CASES = {
    "example": SAMPLE,
    "header-only": ("", EMPTY),
    "driver-and-status": (
        ",1,10,OK\n  ,2,20,OK\nA,1,1,ok\nB,1,2,Ok\nC,1,3,OK!\nD,1,4,\n", EMPTY
    ),
    "lap-format": (
        "A,0,1,OK\nA,-1,2,OK\nA,+1,3,OK\nA,1.0,4,OK\nA,1_0,5,OK\n"
        "A,١,6,OK\nA,,7,OK\nA,1e2,8,OK\nA, 004 ,9,OK\n",
        report("A wins in 0.009s", ("A", 9, 1)),
    ),
    "ms-format": (
        "A,1,000,OK\nA,2,-1,OK\nA,3,+1,OK\nA,4,1.0,OK\nA,5,1_0,OK\n"
        "A,6,３,OK\nA,7,,OK\nA,8,1e2,OK\nA,9, 01000 ,OK\n",
        report("A wins in 1.000s", ("A", 1000, 1)),
    ),
    "csv-and-whitespace": (
        '"  Zoë, ""Z""  ",1,1,  OK \n"Zoë, ""Z""",2,100,OK\n',
        report('Zoë, "Z" wins in 0.001s', ('Zoë, "Z"', 1, 2)),
    ),
    "last-valid-lap": (
        " Tom ,01,1,OK\nTom,2,1300,OK\nTom,1,1001,OK\nTom,1,9,DNF\nTom,1,0,OK\n",
        report("Tom wins in 1.001s", ("Tom", 1001, 2)),
    ),
    "fastest-and-ties": (
        "Áda,1,999,OK\nada,1,999,OK\nAda,1,1000,OK\nZed,1,999,OK\nada,5,5000,OK\n",
        report("Zed wins in 0.999s", ("Zed", 999, 1), ("ada", 999, 2),
               ("Áda", 999, 1), ("Ada", 1000, 1)),
    ),
    "exact-milliseconds": (
        "Ivy,1,9007199254740993,OK\n",
        report("Ivy wins in 9007199254740.993s", ("Ivy", 9007199254740993, 1)),
    ),
}
RERUNS = {
    "unchanged-input": SAMPLE,
    "same-report": ("Ada,1,1234,OK\nAda,2,1701,OK\n", SAMPLE[1]),
    "changed-report": (
        "Ada,1,2145,OK\nAda,2,1700,OK\n", report("Ada wins in 1.700s", ("Ada", 1700, 2))
    ),
}


def snapshot(path):
    return path.read_bytes(), path.stat().st_mtime_ns


def protected_files(inputs, outputs):
    return [*inputs.iterdir(), outputs / "notes.txt"]


def run(project, inputs, outputs, expected):
    before = {path: snapshot(path) for path in protected_files(inputs, outputs)}
    result = subprocess.run(
        [sys.executable, "race.py", inputs, outputs], cwd=project, timeout=10, capture_output=True
    )
    if result.returncode:
        raise AssertionError(f"exit {result.returncode} {result.stderr[-120:]!r}")
    for path, original in before.items():
        if snapshot(path) != original:
            raise AssertionError(f"modified {path.name}")
    if (outputs / "memo.json").exists():
        raise AssertionError("read a non-CSV input")
    for name, wanted in expected.items():
        path = outputs / name
        actual = json.loads(path.read_text(encoding="utf-8"))
        # Compare parsed objects while keeping JSON true distinct from 1.
        if json.dumps(actual, sort_keys=True) != json.dumps(wanted, sort_keys=True):
            raise AssertionError(f"{name} got {str(actual)[:180]}")


def exercise(project, root, name):
    inputs, outputs = root / "input", root / "output"
    inputs.mkdir()
    outputs.mkdir()
    race = inputs / "main.csv"
    rows, wanted = CASES.get(name, SAMPLE)
    race.write_text(HEADER + rows, encoding="utf-8")
    (inputs / "memo.txt").write_text(HEADER + rows, encoding="utf-8")
    (outputs / "notes.txt").write_bytes(b"Keep this file.\n")
    expected = {"main.json": wanted}
    if name in RERUNS:
        (inputs / "side.csv").write_text(HEADER + "Ada,1,500,OK\n", encoding="utf-8")
        expected["side.json"] = report("Ada wins in 0.500s", ("Ada", 500, 1))
    for path in protected_files(inputs, outputs):
        os.utime(path, (1_000_000_000, 1_000_000_000))
    run(project, inputs, outputs, expected)
    if name not in RERUNS:
        return

    # Move timestamps away from the current clock, even on coarse filesystems.
    for filename in expected:
        os.utime(outputs / filename, (1_100_000_000, 1_100_000_000))
    rows, updated = RERUNS[name]
    if rows != SAMPLE[0]:
        race.write_text(HEADER + rows, encoding="utf-8")
        os.utime(race, (1_200_000_000, 1_200_000_000))
    unchanged = ["side.json"] if updated != wanted else ["main.json", "side.json"]
    before = {filename: snapshot(outputs / filename) for filename in unchanged}
    expected["main.json"] = updated
    run(project, inputs, outputs, expected)
    for filename, original in before.items():
        if snapshot(outputs / filename) != original:
            raise AssertionError(f"rewrote {filename}")


def main(project):
    checks = [*CASES, *RERUNS]
    passed = 0
    for name in checks:
        try:
            with tempfile.TemporaryDirectory() as folder:
                exercise(project, Path(folder), name)
        except (AssertionError, OSError, ValueError, subprocess.TimeoutExpired) as error:
            print(f"FAIL {name}  {error}")
        else:
            print(f"PASS {name}")
            passed += 1
    print(f"{passed}/{len(checks)} passed")
    return int(passed != len(checks))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 check.py path/to/project")
    sys.exit(main(Path(sys.argv[1]).resolve()))
