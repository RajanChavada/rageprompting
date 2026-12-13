# Send Cove only

This Mac's AVPlayer reached six seconds on all three movies. At 24 frames per second, half a frame is 20.83 milliseconds. Dune and Reed both skipped 44 milliseconds of the selected music, just over a frame.

- **Cove is ready.** The portrait shoal kept moving. Music started at 13.32025 seconds. Both channels matched the requested song through the loop at 2.67975 seconds and all the way to the end, 288,000 samples each.
- **Hold Dune.** The portrait ray kept moving, but the song started at 13.37325 seconds instead of 13.32925. Music ended at 5.976 seconds, leaving about 24 milliseconds silent.
- **Hold Reed.** The landscape jelly kept moving. The song started at 13.36094 seconds instead of 13.31694. It played for six seconds with the same timing error after the loop.

Both held movies were 2,112 samples ahead per channel at 48,000 samples per second. Even after allowing for that shift, 44 milliseconds near each loop did not match. FFmpeg reproduced all three requested selections correctly. This explains why checking duration alone misses the problem.

## Reproduce

Run `python3 check.py` here. It calls `Decode.swift` to play the movies and compare AVPlayer's stereo output against Apple's decoded audio. It finds the closest match to each M4A at zero and four seconds, then compares every sample against the repeating 16-second recording. It repeats the comparison with FFmpeg and checks every video timestamp and frame.

All 144 frames per movie showed movement through the last frame. I saw no labels in the previews and found no added microphone sound. I tested digital output on this Mac only, without listening through speakers.
