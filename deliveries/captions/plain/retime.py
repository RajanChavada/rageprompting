"""Build WebVTT subtitles for an edit of a single source reel."""

import argparse
import html
import json
import os
import re
import tempfile
from pathlib import Path


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("duplicate field in edit")
    return fields


def read_edit(path):
    with path.open(encoding="utf-8-sig") as source:
        edit = json.load(source, object_pairs_hook=unique_fields)
    if not isinstance(edit, dict) or edit.keys() != {"fps", "cuts", "cues"}:
        raise ValueError("expected an object containing exactly fps, cuts and cues")

    fps = edit["fps"]
    if (not isinstance(fps, list) or len(fps) != 2
            or any(type(v) is not int or v <= 0 for v in fps)):
        raise ValueError("fps must be [numerator, denominator] with positive integers")
    numerator, denominator = fps
    if not denominator <= numerator <= 240 * denominator:
        raise ValueError("fps must be between 1 and 240 inclusive")

    for key, width in (("cuts", 2), ("cues", 3)):
        if not isinstance(edit[key], list):
            raise ValueError(f"{key} must be a list")
        for i, row in enumerate(edit[key]):
            if not isinstance(row, list) or len(row) != width:
                raise ValueError(f"{key}[{i}] must be an array of {width} items")
            start, end = row[:2]
            if type(start) is not int or type(end) is not int or not 0 <= start < end:
                raise ValueError(f"{key}[{i}] needs integer frames with 0 <= inFrame < outFrame")
            if key == "cues":
                text = row[2]
                if not isinstance(text, str) or any(not line.strip() for line in text.split("\n")):
                    raise ValueError(f"cues[{i}] text must be a string of nonblank lines")
                if re.search(r"[\x00\r\ud800-\udfff]", text):
                    raise ValueError(f"cues[{i}] needs Unicode text without nulls or carriage returns")
    return edit


class CueIndex:
    """Balanced tree ordered by source start. Each branch tracks its latest end."""

    def __init__(self, cues):
        mid = len(cues) // 2
        self.cue = cues[mid]
        self.max_end = max(cue[1] for cue in cues)
        self.left = CueIndex(cues[:mid]) if mid else None
        self.right = CueIndex(cues[mid + 1:]) if mid + 1 < len(cues) else None

    def intersections(self, start, end):
        if self.max_end <= start:
            return
        if self.left:
            yield from self.left.intersections(start, end)
        first, last, order, text = self.cue
        if first >= end:
            return
        if last > start:
            yield max(first, start), order, min(last, end), text
        if self.right:
            yield from self.right.intersections(start, end)


def timestamp(frame, fps):
    numerator, denominator = fps
    # Round each absolute frame position half up, so cuts never add rounding errors.
    millis = (frame * 1000 * denominator + numerator // 2) // numerator
    seconds, millis = divmod(millis, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}.{millis:03d}"


def write_vtt(edit, output):
    output.write("WEBVTT\n\n")
    if not edit["cuts"] or not edit["cues"]:
        return
    index = CueIndex(sorted((start, end, i, html.escape(text, quote=False))
                            for i, (start, end, text) in enumerate(edit["cues"])))
    elapsed = 0
    separator = ""
    for start, end in edit["cuts"]:
        offset = elapsed - start
        # Clipping can tie different cue starts. Input order breaks those ties.
        for first, _, last, text in sorted(index.intersections(start, end)):
            begin = timestamp(offset + first, edit["fps"])
            finish = timestamp(offset + last, edit["fps"])
            output.write(f"{separator}{begin} --> {finish}\n{text}\n")
            separator = "\n"
        elapsed += end - start


def retime(source, destination):
    edit = read_edit(source)
    if destination.exists() and source.samefile(destination):
        raise ValueError("edit and output must be different files")
    temp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="\n",
                                       dir=destination.parent, delete=False)
    try:
        with temp:
            write_vtt(edit, temp)
        os.replace(temp.name, destination)
    except BaseException:
        Path(temp.name).unlink(missing_ok=True)
        raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("edit", type=Path, metavar="edit.json",
                        help="source frames, cuts and cues as described in DELIVERY.md")
    parser.add_argument("output", type=Path, metavar="out.vtt",
                        help="WebVTT file to create or replace on success")
    args = parser.parse_args()
    try:
        retime(args.edit, args.output)
    except (OSError, ValueError, RecursionError) as error:
        parser.exit(1, f"retime: {error}\n")
