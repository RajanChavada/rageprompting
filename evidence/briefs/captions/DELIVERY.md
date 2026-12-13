Run python3 retime.py edit.json out.vtt with the Python standard library. The edit is a UTF-8 JSON object with three fields.

- fps is [numerator, denominator], positive integers. Use this one rate throughout.
- cuts is a list of [inFrame, outFrame] from the source reel, in program order. They run end to end. We repeat, overlap and reorder shots on purpose.
- cues is a list of [inFrame, outFrame, text] in any order on that same source reel. Keep overlapping speakers separate.

All ranges include the first frame and exclude the last. Frames are nonnegative integers with outFrame greater than inFrame. Include each positive intersection of a cue with a shot as a separate cue, even on a continuous cut. Sort by program start, breaking ties in input cue order. Round each absolute program boundary to the nearest millisecond, halves up. Use HH:MM:SS.mmm with as many hour digits as needed. We work at rates between 1 and 240 fps inclusive and have reels with tens of thousands of shots and cues.

Use plain, unnumbered WebVTT with a blank line after WEBVTT and between cues. Preserve the viewer's literal words, line breaks, Unicode and punctuation including <, >, & and arrows. Cue text is a string of one or more nonblank lines with LF breaks. Reject invalid edits with a useful error and a nonzero exit. Never overwrite an existing output on failure. Empty lists are valid. A good run should replace yesterday's file.

Example

    {"fps":[24,1],"cuts":[[48,72],[0,24]],"cues":[[12,60,"I can hear you."]]}

This line should be visible at 0 to 0.5 and 1.5 to 2 seconds.
