# Send Cove only

I played each MP4 to the end on this Mac in WebKit and Chromium. All three showed six seconds of motion with the expected subject and orientation. Each file had 144 distinct frames at 24 frames per second. I saw no camera labels.

- **Dune, hold.** The portrait ray moves throughout. Apple's AVFoundation starts both channels at 13.37325 seconds in the song, 44 milliseconds ahead of the selected cue. Audio ends 23.9 milliseconds short, with 286,852 of 288,000 samples per channel.
- **Reed, hold.** The landscape jelly pulses throughout. Audio lasts six seconds, but both channels start at 13.36094 seconds, also 44 milliseconds ahead.
- **Cove, ready.** The fish circle in portrait. Both channels start at 13.32025 seconds and match the station through the loop and all 288,000 samples per channel.

Half a frame is 20.83 milliseconds. Even after allowing for the 44 millisecond shift, the music differs around the loop from 2.627 to 2.671 seconds in Dune and 2.639 to 2.683 in Reed.

## Reproduce

Run `swift -O check.swift` beside the six files on this Mac. It decodes each pair with AVFoundation, repeats the 16-second song and checks both channels at the start, 2 seconds, 3 seconds and the end. A positive offset of 2,112 samples at 48 kHz means the song is 44 milliseconds ahead.

FFmpeg matched all three selections sample for sample, so that check alone misses both failures. WebKit playback confirmed the offsets after accounting for the same 4,096 samples missed when capturing each original song. I found no extra audio in the files. I did not test physical speakers or the camera's microphone settings.
