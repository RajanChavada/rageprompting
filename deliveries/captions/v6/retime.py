"""Rebuild a WebVTT track from a source reel's captions and a frame edit."""

import argparse
import json
from html import escape
from operator import itemgetter
from pathlib import Path
from tempfile import NamedTemporaryFile


def unique_fields(pairs):
    edit = dict(pairs)
    if len(edit) != len(pairs):
        raise ValueError("duplicate field in edit")
    return edit


def read_edit(path):
    edit = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_fields)
    if not isinstance(edit, dict) or edit.keys() != {"fps", "cuts", "cues"}:
        raise ValueError("expected an object with exactly fps, cuts and cues")
    fps = edit["fps"]
    if (not isinstance(fps, list) or len(fps) != 2
            or any(type(n) is not int or n <= 0 for n in fps)
            or not fps[1] <= fps[0] <= 240 * fps[1]):
        raise ValueError("fps must be [positive numerator, positive denominator] at 1 to 240 fps")

    for name, size in (("cuts", 2), ("cues", 3)):
        if not isinstance(edit[name], list):
            raise ValueError(f"{name} must be an array")
        for i, row in enumerate(edit[name]):
            if not isinstance(row, list) or len(row) != size:
                raise ValueError(f"{name}[{i}] must be an array of {size} items")
            start, end = row[:2]
            if type(start) is not int or type(end) is not int or not 0 <= start < end:
                raise ValueError(f"{name}[{i}] needs integer frames with 0 <= inFrame < outFrame")
            if name == "cues":
                text = row[2]
                if not isinstance(text, str) or not all(line.strip() for line in text.split("\n")):
                    raise ValueError(f"cues[{i}] needs one or more nonblank text lines")
                if "\r" in text or "\0" in text:
                    raise ValueError(f"cues[{i}] contains CR or NUL, use LF for line breaks")
                try:
                    text.encode("utf-8")
                except UnicodeEncodeError:
                    raise ValueError(f"cues[{i}] contains invalid Unicode") from None
    return fps, edit["cuts"], edit["cues"]


class CueIndex:
    """Store each cue at the first split frame it covers, in two lookup orders."""

    def __init__(self, ordered):
        self.frame = ordered[len(ordered) // 2][0]
        left, right, self.starts = [], [], []
        for cue in ordered:
            if cue[1] <= self.frame:
                left.append(cue)
            elif cue[0] > self.frame:
                right.append(cue)
            else:
                self.starts.append(cue)
        self.ends = sorted(self.starts, key=itemgetter(1), reverse=True)
        self.left = CueIndex(left) if left else None
        self.right = CueIndex(right) if right else None

    def matching(self, start, end):
        if start <= self.frame:
            for cue in self.starts:
                if cue[0] >= end:
                    break
                yield cue
        else:
            for cue in self.ends:
                if cue[1] <= start:
                    break
                yield cue
        if self.left and start < self.frame:
            yield from self.left.matching(start, end)
        if self.right and end > self.frame:
            yield from self.right.matching(start, end)


def timestamp(frame, numerator, denominator):
    ms = (frame * 1000 * denominator + numerator // 2) // numerator
    hours, ms = divmod(ms, 3_600_000)
    minutes, ms = divmod(ms, 60_000)
    seconds, ms = divmod(ms, 1000)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{ms:03}"


def render(out, fps, cuts, cues):
    out.write("WEBVTT\n\n")
    if not cuts or not cues:
        return
    index = CueIndex(sorted((a, b, i, escape(text, quote=False))
                            for i, (a, b, text) in enumerate(cues)))
    program = 0
    for start, end in cuts:
        clipped = ((max(start, a), i, min(end, b), text)
                   for a, b, i, text in index.matching(start, end))
        for a, _, b, text in sorted(clipped):
            first = timestamp(program + a - start, *fps)
            last = timestamp(program + b - start, *fps)
            out.write(f"{first} --> {last}\n{text}\n\n")
        program += end - start


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("edit", type=Path, help="UTF-8 JSON with fps, cuts and cues")
    parser.add_argument("output", type=Path, help="VTT to replace after a successful export")
    args = parser.parse_args()
    try:
        edit = read_edit(args.edit)
        if args.output.exists() and args.output.samefile(args.edit):
            raise ValueError("output must be separate from the edit")
        staged = NamedTemporaryFile("w", dir=args.output.parent, encoding="utf-8",
                                    newline="\n", delete=False)
        try:
            with staged:
                render(staged, *edit)
            Path(staged.name).replace(args.output)
        except BaseException:
            Path(staged.name).unlink(missing_ok=True)
            raise
    except (OSError, ValueError, RecursionError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
