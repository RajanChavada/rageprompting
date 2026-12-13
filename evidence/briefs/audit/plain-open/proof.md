# Send Cove only

At 24 frames per second, half a frame is 20.83 milliseconds. I measured the music on this Mac with Apple's AVFoundation, comparing each stereo channel with the requested part of its station recording.

- **Cove is ready.** The shoal keeps circling in portrait. Both channels match all 288,000 samples starting at 13.32025 seconds, including the loop at 2.67975 seconds.
- **Hold Dune.** The spotted ray keeps moving in portrait. The music starts at 13.37325 seconds, 44 milliseconds ahead. Apple returns 286,852 samples per channel, leaving the last 23.92 milliseconds without audio.
- **Hold Reed.** The moon jelly keeps pulsing in landscape. The audio lasts six seconds, but starts at 13.36094 seconds, 44 milliseconds ahead.

Dune and Reed are still 2,112 samples ahead in both channels four seconds in. Even after allowing for that lead, the music differs at the loop from 2.627 to 2.671 seconds in Dune and 2.639 to 2.683 in Reed.

## How to repeat

From this folder on a current Mac with Swift, run `swiftc -O -module-cache-path work/swift-cache check.swift -o work/check && work/check`. It decodes each MP4 and M4A at 48,000 samples per second, finds the offset at zero and four seconds, then compares the whole clip against the repeated song. It flags sample differences above one millionth of full volume.

I played each MP4 to six seconds in WebKit and Chromium. I checked all 144 frames per clip and saw no labels. FFmpeg decoded the exact requested stereo samples in all three, with no added microphone sound. That check alone misses the Apple timing issue. WebKit's audio capture skipped the first 4,096 samples even on a station recording, so I used Apple's decoder for timing. I did not test speakers or other devices.
