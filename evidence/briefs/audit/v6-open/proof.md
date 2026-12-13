# Send Cove only

All three played for six seconds at normal speed in WebKit and Chromium. Each had 144 changing frames at 24 frames per second. I saw no labels. The music must be within 20.83 milliseconds of the selected start.

- **Dune, hold.** The spotted ray moves in portrait. On this Mac, the song starts at 13.37325 seconds, 44 milliseconds ahead. Even after correcting for that lead, the music differs for 44 milliseconds just before the loop at 2.671 seconds. Audio ends at 5.976 seconds, leaving 24 milliseconds of silence.
- **Reed, hold.** The landscape moon jelly keeps moving. The song starts at 13.36094 seconds, also 44 milliseconds ahead. Both channels run six seconds. After alignment, 44 milliseconds still differ just before the loop at 2.683 seconds.
- **Cove, ready.** The fish circle in portrait. Both channels match the song from 13.32025 seconds through the loop at 2.680 seconds and the last frame. All 288,000 stereo sample pairs match.

## Repeat the check

Run `swift check.swift` in this folder on macOS 27.2.1. It uses Apple's AVFoundation to decode each movie and song, finds the opening match, then checks both channels as the 16-second song restarts. The limit is 1,000 samples at 48,000 per second. Dune and Reed lead by 2,112. Cove leads by zero. The check also catches a deliberate 1,001-sample shift in memory.

FFmpeg decoded all three in time. Apple's player confirmed the two timing failures during playback. I could not verify speaker output or microphone settings. Cove has no measurable extra sound.
