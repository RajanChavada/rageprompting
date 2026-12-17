"""Run python3 check.py to verify the scorer with a temporary command-line suite."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class Rules(unittest.TestCase):
    def test_race(self):
        source = Path("inputs")
        output = Path("reports")
        source.mkdir()
        (source / "archive.csv").mkdir()
        output.mkdir()
        header = "driver,lap,ms,status\n"
        timing = source / "club.csv"
        rows = '''Zed,1,1000,OK
" Ana, É ",004,7,OK
"Ana, É",4, 01000 , OK
"Ana, É",4,500,PENALTY
"Ana, É",6,2000,OK
Zero,0,1,OK
Case,1,2,ok
Digit,1,٣,OK
TooFew,1,3
TooMany,1,3,OK,other
'''
        timing.write_text(header + rows, encoding="utf-8")
        (source / "empty.csv").write_text(header + ",1,1,OK\n", encoding="utf-8")
        schedule = output / "calendar.json"
        schedule.write_text('{"start": 10}', encoding="utf-8")
        club = output / "club.json"
        empty = output / "empty.json"
        command = [sys.executable, "race.py", source, output]
        subprocess.run(command, check=True)
        self.assertEqual(timing.read_text(encoding="utf-8"), header + rows)
        self.assertEqual(schedule.read_text(encoding="utf-8"), '{"start": 10}')
        self.assertEqual(json.loads(club.read_bytes()), {
            "leaderboard": [
                {"driver": "Ana, É", "best_ms": 1000, "laps": 2},
                {"driver": "Zed", "best_ms": 1000, "laps": 1},
            ],
            "headline": "Ana, É wins in 1.000s",
        })
        self.assertEqual(json.loads(empty.read_bytes()), {"leaderboard": [], "headline": "No valid laps"})
        os.utime(club, (1000000000, 1000000000))
        before = club.stat().st_mtime_ns
        (source / "empty.csv").write_text(header + "Kai,1," + "0" * 5000 + "9,OK\n", encoding="utf-8")
        subprocess.run(command, check=True)
        self.assertEqual(club.stat().st_mtime_ns, before)
        self.assertEqual(json.loads(empty.read_bytes())["headline"], "Kai wins in 0.009s")


if __name__ == "__main__":
    if not __debug__:
        sys.exit("Run without -O to enable checks.")
    from score import score

    with tempfile.TemporaryDirectory() as folder:
        project = Path(folder)
        assert "error" in score(project)
        shutil.copyfile(__file__, project / "test_rules.py")
        result = score(project)
        assert result["tests"] == 1 and len(result["caught"]) == result["total"] == 12, result
        print("Empty suite rejected. The command-line test passed on the reference and caught all 12 faults.")
