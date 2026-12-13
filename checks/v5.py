"""Run from here with python3 -B -m unittest test_retime."""

import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory


class RetimeTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory(dir="work")
        self.addCleanup(tmp.cleanup)
        self.source = Path(tmp.name, "edit.json")
        self.target = Path(tmp.name, "out.vtt")

    def run_edit(self, edit, valid=True):
        self.source.write_bytes(edit if isinstance(edit, bytes) else json.dumps(edit).encode())
        result = subprocess.run([sys.executable, "retime.py", self.source, self.target],
                                capture_output=True, text=True)
        if valid:
            self.assertEqual(result.returncode, 0, result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(result.stderr.strip())
        return self.target.read_bytes().decode()

    def test_reordered_repeated_and_continuous_cuts(self):
        edit = {
            "fps": [16, 1],
            "cuts": [[10, 12], [12, 13], [10, 11], [0, 1]],
            "cues": [[11, 13, "A"], [10, 13, "B"], [9, 11, "C"],
                     [0, 1, "🎬 <i> & -->\n第二行"], [1, 10, "outside"]],
        }
        self.assertEqual(self.run_edit(edit), """WEBVTT

00:00:00.000 --> 00:00:00.125
B

00:00:00.000 --> 00:00:00.063
C

00:00:00.063 --> 00:00:00.125
A

00:00:00.125 --> 00:00:00.188
A

00:00:00.125 --> 00:00:00.188
B

00:00:00.188 --> 00:00:00.250
B

00:00:00.188 --> 00:00:00.250
C

00:00:00.250 --> 00:00:00.313
🎬 &lt;i&gt; &amp; --&gt;
第二行

""")

    def test_fractional_rate_does_not_accumulate_rounding_errors(self):
        edit = {"fps": [24000, 1001], "cuts": [[0, 1]] * 24000 + [[1, 2]],
                "cues": [[1, 2, "End"]]}
        self.assertEqual(self.run_edit(edit), "WEBVTT\n\n00:16:41.000 --> 00:16:41.042\nEnd\n\n")

    def test_failure_preserves_previous_track_then_valid_edit_replaces_it(self):
        edit = {"fps": [24, 1], "cuts": [[0, 1]], "cues": [[0, 1, "old"]]}
        previous = self.run_edit(edit)
        for bad in (b"{", dict(edit, fps=[True, 1]), dict(edit, cuts=[[1, 1]]),
                    dict(edit, cues=[[8, 9, "bad\n \nline"]])):
            self.assertEqual(self.run_edit(bad, valid=False), previous)
        self.assertEqual(self.run_edit(dict(edit, cuts=[])), "WEBVTT\n\n")
