# Send Cove only

On this Mac, Apple’s AVPlayer starts Dune and Reed **44 milliseconds farther into the song** than requested. Both channels are 2,112 samples ahead at 48,000 samples per second. Half a frame at 24 frames per second allows 1,000 samples (20.83 milliseconds).

- **Cove is ready.** The shoal of fish in portrait keeps moving. Music starts at 13.32025 seconds with zero offset. Both channels match the station through the loop and the last of 288,000 sample pairs.
- **Hold Dune.** The spotted ray in portrait keeps moving, but music starts at 13.37325 seconds instead of 13.32925. The last 1,148 sample pairs are silent, about 24 milliseconds.
- **Hold Reed.** The moon jelly in landscape keeps moving. Music lasts six seconds but starts at 13.36094 seconds instead of 13.31694.

The offset persists after the loop. Even after adjusting for it, 44 milliseconds of audio differ at the loop in each held clip. FFmpeg reproduces all three selections exactly. A six-second duration alone misses the playback difference.

All three movies finished in WebKit and Chromium. I checked all 144 frames per movie for movement and saw no labels. I found no added microphone audio in the files. I measured playback before the speakers on this Mac. Other devices are untested.

## Repeat the check

From this folder run `python3 check.py` or use Python with NumPy and SciPy installed. It builds `play.m`, checks frame times and pixels, and compares AVPlayer’s stereo output with each M4A wrapped at 16 seconds. Look for the offsets at 0, 2, 3 and 5 seconds. The script also checks a deliberate 30-millisecond shift in memory.
