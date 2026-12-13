"""Run with python3 work/test_retime.py from the tool's directory."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class RetimeTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(dir="work")
        self.addCleanup(folder.cleanup)
        self.edit = Path(folder.name, "edit.json")
        self.out = Path(folder.name, "out.vtt")
        self.out.write_bytes(b"yesterday")

    def invoke(self, edit):
        self.edit.write_bytes(edit if isinstance(edit, bytes) else json.dumps(edit).encode())
        return subprocess.run([sys.executable, "retime.py", self.edit, self.out],
                              capture_output=True, text=True)

    def check_vtt(self, edit, expected):
        result = self.invoke(edit)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.out.read_bytes(), ("WEBVTT\n\n" + expected).encode())

    def test_delivery_example(self):
        self.check_vtt({"fps": [24, 1], "cuts": [[48, 72], [0, 24]],
                        "cues": [[12, 60, "I can hear you."]]},
                       "00:00:00.000 --> 00:00:00.500\nI can hear you.\n\n"
                       "00:00:01.500 --> 00:00:02.000\nI can hear you.\n")

    def test_clipped_ties_repetition_touching_and_literal_text(self):
        edit = {"fps": [16, 1], "cuts": [[8, 10], [10, 12], [8, 9], [1, 2]],
                "cues": [[9, 12, "B"], [8, 11, '<i> &lt; --> &\n"é" 👋'],
                         [0, 10, "A"], [7, 8, "touch"], [12, 14, "after"]]}
        words = '&lt;i&gt; &amp;lt; --&gt; &amp;\n"é" 👋'
        self.check_vtt(edit, f"00:00:00.000 --> 00:00:00.125\n{words}\n\n"
                       "00:00:00.000 --> 00:00:00.125\nA\n\n"
                       "00:00:00.063 --> 00:00:00.125\nB\n\n"
                       "00:00:00.125 --> 00:00:00.250\nB\n\n"
                       f"00:00:00.125 --> 00:00:00.188\n{words}\n\n"
                       f"00:00:00.250 --> 00:00:00.313\n{words}\n\n"
                       "00:00:00.250 --> 00:00:00.313\nA\n\n"
                       "00:00:00.313 --> 00:00:00.375\nA\n")

    def test_fractional_fps_after_23999_silent_cuts(self):
        self.check_vtt({"fps": [24000, 1001], "cuts": [[0, 1]] * 23999 + [[1, 2]],
                        "cues": [[1, 2, "last"]]},
                       "00:16:40.958 --> 00:16:41.000\nlast\n")

    def test_long_program(self):
        base = 1234 * 3600 * 16
        self.check_vtt({"fps": [16, 1], "cuts": [[0, base + 2]],
                        "cues": [[base + 1, base + 2, "end"]]},
                       "1234:00:00.063 --> 1234:00:00.125\nend\n")

    def test_empty(self):
        for cuts, cues in [([], []), ([], [[0, 1, "x"]]), ([[0, 1]], []),
                           ([[0, 1]], [[1, 2, "x"]])]:
            self.check_vtt({"fps": [240, 1], "cuts": cuts, "cues": cues}, "")

    def test_mistaken_output_paths(self):
        self.edit.write_text('{"fps":[1,1],"cuts":[],"cues":[]}')
        original = self.edit.read_bytes()
        for target in [self.edit, self.edit.parent, self.edit.parent / "missing" / "out.vtt"]:
            result = subprocess.run([sys.executable, "retime.py", self.edit, target],
                                    capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(result.stderr.strip())
            self.assertNotIn("Traceback", result.stderr)
            self.assertEqual(self.edit.read_bytes(), original)
            self.assertEqual(set(self.edit.parent.iterdir()), {self.edit, self.out})

    def test_reject_bad_edits_without_replacing_output(self):
        base = {"fps": [1, 1], "cuts": [[0, 1]], "cues": []}
        bad = [b"{", b"\xff", [], {}, base | {"extra": 1}]
        bad.append(b'{"fps":[1,1],"fps":[2,1],"cuts":[],"cues":[]}')
        for field, values in [
            ("fps", [[], [True, 1], [1, 0], [1, 2], [481, 2], [1.0, 1]]),
            ("cuts", [None, [[0]], [[0, False]], [[-1, 1]], [[2, 2]], [[1.0, 2]]]),
            ("cues", [{}, [[0, 2]], [[1, 0, "x"]]] +
             [[[10, 20, t]] for t in [3, "", " ", "x\n \ny", "a\r\nb", "\0", "\ud800"]])
        ]:
            bad.extend(base | {field: value} for value in values)
        for edit in bad:
            with self.subTest(edit=edit):
                result = self.invoke(edit)
                self.assertNotEqual(result.returncode, 0)
                self.assertTrue(result.stderr.strip())
                self.assertNotIn("Traceback", result.stderr)
                self.assertEqual(self.out.read_bytes(), b"yesterday")


if __name__ == "__main__":
    unittest.main()
