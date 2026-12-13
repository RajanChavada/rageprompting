**Send Cove. Hold Dune and Reed for Mac viewers.**

I played each MP4 at normal speed in Apple’s AVPlayer on this Mac. All showed six seconds. FFmpeg matched all three music selections, but Apple started two songs 44 milliseconds farther in. At 24 frames per second, the allowed difference is 20.83 milliseconds.

- **Dune, hold.** The spotted ray keeps moving in portrait. Apple starts the song at 13.37325 seconds instead of 13.32925. The audio ends at 5.976 seconds, about 24 milliseconds before the picture.
- **Reed, hold.** The moon jelly pulses in landscape. The stereo track lasts six seconds but starts at 13.36094 instead of 13.31694.
- **Cove, ready.** The fish keep swimming in portrait. Both channels match all 288,000 samples from 13.32025 seconds, including the restart at 2.67975 seconds and the ending.

Both held clips also glitch at the restart. Even after aligning the music, 44 milliseconds differ from the recording in Dune (2.627 to 2.671 seconds) and Reed (2.639 to 2.683 seconds). Both resume 44 milliseconds ahead.

Each movie had 144 frames with movement between every pair. I saw no labels and found one stereo track each, with no evidence of added microphone sound. The exports alone cannot establish whether the camera accessed a microphone.

**To repeat**, play the originals through the restart near 2.7 seconds. Run `swift -suppress-warnings -module-cache-path work/cache check.swift` here with FFmpeg installed. It compares both channels against the 16-second loops using Apple’s AVAssetReader and FFmpeg separately. Apple’s results matched the audio captured during playback. At 48,000 samples per second, 2,112 samples exceed the 1,000 allowed. The check caught a deliberate 1,001-sample shift and a 300-sample dropout in memory. I tested macOS 27.2.1 only.
