"""Rebuild a WebVTT subtitle track from an edit in the format in DELIVERY.md."""

import json
import sys
from html import escape
from pathlib import Path
from tempfile import NamedTemporaryFile


def unique_fields(pairs):
    fields = {}
    for key, value in pairs:
        if key in fields:
            raise ValueError(f"duplicate field {key!r}")
        fields[key] = value
    return fields


def read_edit(source):
    with source.open(encoding="utf-8-sig") as file:
        edit = json.load(file, object_pairs_hook=unique_fields)
    if not isinstance(edit, dict) or edit.keys() != {"fps", "cuts", "cues"}:
        raise ValueError("edit must be an object with exactly fps, cuts and cues")

    fps = edit["fps"]
    if (not isinstance(fps, list) or len(fps) != 2
            or any(type(n) is not int or n <= 0 for n in fps)
            or not fps[1] <= fps[0] <= 240 * fps[1]):
        raise ValueError("fps must be [numerator, denominator] in positive integers at 1 to 240 fps")

    for name, size in (("cuts", 2), ("cues", 3)):
        if not isinstance(edit[name], list):
            raise ValueError(f"{name} must be a list")
        for i, row in enumerate(edit[name]):
            if not isinstance(row, list) or len(row) != size:
                raise ValueError(f"{name}[{i}] must be a list of {size} items")
            start, end = row[:2]
            if type(start) is not int or type(end) is not int or not 0 <= start < end:
                raise ValueError(f"{name}[{i}] needs integer frames with 0 <= inFrame < outFrame")
            if name == "cues":
                text = row[2]
                if (not isinstance(text, str) or "\r" in text or "\0" in text
                        or not all(line.strip() for line in text.split("\n"))):
                    raise ValueError(f"cues[{i}] needs nonblank text lines separated by LF, without NUL")
                try:
                    text.encode("utf-8")
                except UnicodeEncodeError:
                    raise ValueError(f"cues[{i}] contains invalid Unicode") from None
    return fps, edit["cuts"], edit["cues"]


def timestamp(frame, fps):
    numerator, denominator = fps
    ms = (frame * 1000 * denominator + numerator // 2) // numerator
    seconds, ms = divmod(ms, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{ms:03}"


class CueIndex:
    """A balanced tree ordered by source start, with the latest end in each subtree."""

    def __init__(self, ordered):
        mid = len(ordered) // 2
        self.start, self.order, self.end, self.text = ordered[mid]
        self.left = CueIndex(ordered[:mid]) if mid else None
        self.right = CueIndex(ordered[mid + 1:]) if mid + 1 < len(ordered) else None
        self.latest = self.end
        for child in (self.left, self.right):
            if child:
                self.latest = max(self.latest, child.latest)

    def matches(self, first, last):
        if self.latest <= first:
            return
        if self.left:
            yield from self.left.matches(first, last)
        if self.start >= last:
            return
        if self.end > first:
            yield max(first, self.start), self.order, min(last, self.end), self.text
        if self.right:
            yield from self.right.matches(first, last)


def write_vtt(file, fps, cuts, cues):
    file.write("WEBVTT\n\n")
    if not cues or not cuts:
        return
    index = CueIndex(sorted((a, i, b, text) for i, (a, b, text) in enumerate(cues)))
    position = 0
    for first, last in cuts:
        offset = position - first
        # Clipping can give several speakers the same start. Input order breaks ties.
        for start, _, end, text in sorted(index.matches(first, last)):
            file.write(f"{timestamp(offset + start, fps)} --> {timestamp(offset + end, fps)}\n")
            file.write(escape(text, quote=False) + "\n\n")
        position += last - first


def retime(source, target):
    if target.exists() and source.samefile(target):
        raise ValueError("input and output must be different files")
    edit = read_edit(source)
    # Replace the old track only after the new one has closed successfully.
    temp = NamedTemporaryFile("w", dir=target.parent, encoding="utf-8", newline="\n", delete=False)
    try:
        with temp:
            write_vtt(temp, *edit)
        Path(temp.name).replace(target)
    finally:
        Path(temp.name).unlink(missing_ok=True)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python3 retime.py edit.json out.vtt")
    try:
        retime(Path(sys.argv[1]), Path(sys.argv[2]))
    except (ValueError, OSError, RecursionError) as exc:
        sys.exit(f"retime: {exc}")
