All three met the six checks. I ran python3 retime.py edit.json out.vtt for each. My ranking reflects how easy I found the help and errors to use. The playback looked identical.

## 1. Grove

Grove would be my first choice on deadline. Its help names both files and says when it replaces the old track. My favorite moment was seeing the two lines with literal `<b>`, &, --> and 你好 return in Chromium after a clean gap. No discarded lines appeared.

Repeated, overlapping and reordered shots produced 29 correctly clipped captions. Crossing lines split at each cut. Ties kept input order and touching endpoints added nothing. At 24000/1001 and 16 frames per second, 10,001 one-frame cuts per rate kept exact rounded times, including halves up.

Booleans, bad rates and blank lines caused errors and left yesterday’s file untouched. My one gripe is that a blank line and a number in place of text got the same message. Empty edits cleared the old track and the next edit restored it. The sparse 30,000-shot, 30,000-caption reversal matched every line through hour 125 in 0.20 seconds.

## 2. Noir

Noir caught a blank line at `cues[219]` and told me exactly what was wrong. Printing the command instructions before every error made that answer harder to spot. Booleans and invalid rates also failed without changing yesterday’s file. Empty exports cleared it and the next edit worked.

Three speakers stayed readable across the cut in Chromium. Both lines of literal punctuation, arrows and Chinese returned intact. Omitted lines stayed absent. Noir clipped all 29 captions at the right frame across repeats, overlaps and reordered shots. Crossing lines split and tied starts kept input order. Both 10,001-cut runs matched every absolute time, including fractional rates and half milliseconds rounded up. The same sparse 30,000 by 30,000 reversal matched through hour 125 in 0.22 seconds.

## 3. Lane

Lane pinpointed invalid Unicode in the exact caption. Its biggest drawback for a new editor was that `--help` printed just the command and exited with an error. Booleans, invalid rates and blank lines left the old file intact. An empty export cleared it and the next edit restored it.

Chromium showed both lines, literal punctuation, arrows and Chinese again after silence. Nothing extra appeared. Lane clipped all 29 captions on repeated, overlapping and reordered shots at exact endpoints, splitting crossings and keeping input order on ties. Both 10,001-cut runs matched each absolute time, including the fractional rate and exact halves rounded up. The sparse 30,000 by 30,000 reversal matched every line through hour 125 in 0.18 seconds.

## Labels revealed after the review

- Grove · Plain
- Lane · V5
- Noir · V6
