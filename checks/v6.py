"""Run with python3 work/test_retime.py. Uses only the public command line."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
TOOL = HERE.parent / "retime.py"


class RetimeTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(dir=HERE)
        self.addCleanup(folder.cleanup)
        self.source = Path(folder.name) / "edit.json"
        self.output = Path(folder.name) / "out.vtt"
        self.output.write_bytes(b"yesterday")

    def run_edit(self, edit, valid=True):
        self.source.write_text(json.dumps(edit) if isinstance(edit, dict) else edit, encoding="utf-8")
        result = subprocess.run([sys.executable, TOOL, self.source, self.output],
                                capture_output=True, text=True)
        if valid:
            self.assertEqual(result.returncode, 0, result.stderr)
            return self.output.read_bytes().decode("utf-8")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("Traceback", result.stderr)
        self.assertEqual(self.output.read_bytes(), b"yesterday")
        return result.stderr

    def test_delivery_example(self):
        actual = self.run_edit(dict(fps=[24, 1], cuts=[[48, 72], [0, 24]],
                                    cues=[[12, 60, "I can hear you."]]))
        self.assertEqual(actual, "WEBVTT\n\n"
                         "00:00:00.000 --> 00:00:00.500\nI can hear you.\n\n"
                         "00:00:01.500 --> 00:00:02.000\nI can hear you.\n\n")

    def test_reused_shot_order_ties_literal_text_and_half_milliseconds(self):
        actual = self.run_edit(dict(fps=[16, 1], cuts=[[5, 6], [6, 7], [5, 6]],
                                    cues=[[5, 6, "<b>雪 & →\n-->"], [4, 7, "B"], [7, 8, "out"]]))
        self.assertEqual(actual, "WEBVTT\n\n"
                         "00:00:00.000 --> 00:00:00.063\n&lt;b&gt;雪 &amp; →\n--&gt;\n\n"
                         "00:00:00.000 --> 00:00:00.063\nB\n\n"
                         "00:00:00.063 --> 00:00:00.125\nB\n\n"
                         "00:00:00.125 --> 00:00:00.188\n&lt;b&gt;雪 &amp; →\n--&gt;\n\n"
                         "00:00:00.125 --> 00:00:00.188\nB\n\n")

    def test_long_gap_and_fractional_rate(self):
        edit = dict(fps=[30000, 1001], cuts=[[1, 10800001], [0, 1]], cues=[[0, 1, "end"]])
        self.assertEqual(self.run_edit(edit), "WEBVTT\n\n100:06:00.000 --> 100:06:00.033\nend\n\n")

    def test_empty_lists(self):
        for cuts, cues in [([], [[1, 2, "B"]]), ([[1, 2]], []), ([], [])]:
            self.assertEqual(self.run_edit(dict(fps=[240, 1], cuts=cuts, cues=cues)), "WEBVTT\n\n")

    def test_failures_preserve_existing_output(self):
        edit = dict(fps=[24, 1], cuts=[[0, 10]], cues=[[0, 1, "ok"]])
        for patch in [dict(fps=[True, 1]), dict(fps=[0, 1]), dict(fps=[1, 2]),
                      dict(fps=[241, 1]), dict(fps=[24, 0]), dict(cuts=[[1, 1]]),
                      dict(cuts=[[False, 2]]), dict(cues=[[-1, 2, "A"]]), dict(cues=[[]]),
                      dict(cues=[[1, 2.0, "A"]]), dict(cues=[[1, 3, "A\n \nB"]]),
                      dict(cues=[[1, 3, "A\rB"]]), dict(cues=[[0, 1, None]])]:
            with self.subTest(patch=patch):
                self.assertIn(next(iter(patch)), self.run_edit(edit | patch, valid=False))
        invalid_unicode = edit | dict(cues=edit["cues"] + [[3, 5, "bad\udfff"]])
        self.assertIn("cues[1]", self.run_edit(invalid_unicode, valid=False))
        self.assertIn("line", self.run_edit('{"cuts":', valid=False))
        duplicate = '{"fps":[1,1],"fps":[24,1],"cuts":[],"cues":[]}'
        self.assertIn("duplicate", self.run_edit(duplicate, valid=False))

    def test_cannot_overwrite_the_source(self):
        original = b'{"fps":[1,1],"cuts":[],"cues":[]}'
        self.source.write_bytes(original)
        result = subprocess.run([sys.executable, TOOL, self.source, self.source],
                                capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.source.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
