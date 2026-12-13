import json
from pathlib import Path
from subprocess import check_output
import numpy as np
from scipy.signal import correlate

rate = 48000
starts = {"Dune": 13.32925, "Reed": 13.31694, "Cove": 13.32025}
Path("work").mkdir(exist_ok=True)
check_output(["clang", "-fobjc-arc", "-Wno-deprecated-declarations", "-framework", "Foundation",
              "-framework", "AVFoundation", "-framework", "MediaToolbox", "-framework", "CoreMedia",
              "play.m", "-o", "work/play"])


def decode(path, *options):
    return check_output(["ffmpeg", "-v", "error", "-i", path, *options, "-"])


def stereo(data):
    return np.frombuffer(data, "<f4").reshape(-1, 2)


def match(song, start, clip, at):
    # Find the most similar quarter second within 125 ms on either side of the cue.
    radius, size = 6000, 12000
    x = clip[at:at + size].astype(float)
    y = song[(start + at + np.arange(-radius, size + radius)) % len(song)].astype(float)
    sums = np.r_[0, np.cumsum(y*y)]
    score = correlate(y, x, mode="valid") / np.sqrt(np.sum(x*x) * (sums[size:] - sums[:-size]))
    peak = score.argmax()
    return int(peak - radius), round(float(score[peak]), 6)


for name, seconds in starts.items():
    movie = name + ".mp4"
    video = json.loads(check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "frame=pts,duration:stream=time_base,width,height", "-of", "json", movie]))
    stream = video["streams"][0]
    assert stream["time_base"] == "1/48000"
    assert [(f["pts"], f["duration"]) for f in video["frames"]] == [(i*2000, 2000) for i in range(144)]
    print(name, stream["width"], "x", stream["height"], "at 24 frames per second for 6 seconds")
    frames = decode(movie, "-vf", "scale=360:-2,format=gray", "-fps_mode", "passthrough", "-f", "rawvideo")
    gray = np.frombuffer(frames, np.uint8).reshape(144, -1, 360)
    changed = (np.abs(np.diff(gray.astype(np.int16), axis=0)) >= 6).sum(axis=(1, 2))
    print("Fewest pixels changing by at least 6/255 at 360 pixels wide", changed.min())

    song = stereo(decode(name + ".m4a", "-f", "f32le"))
    assert song.shape == (16 * rate, 2)
    start = round(seconds * rate)
    # A deliberate 30 ms shift of the real song must fail the half-frame limit.
    assert match(song[:, 0], start, song[start+1440:, 0], 0)[0] == 1440
    positions = start + np.arange(6 * rate)
    expected = song[positions % len(song)]
    ff = stereo(decode(movie, "-f", "f32le"))
    print("FFmpeg max absolute error", np.abs(ff - expected).max())
    apple = stereo(check_output(["work/play", movie]))
    assert apple.shape == expected.shape
    print("AVPlayer max absolute error", np.abs(apple - expected).max())
    for ch in (0, 1):
        offsets = [match(song[:, ch], start, apple[:, ch], t * rate) for t in (0, 2, 3, 5)]
        print("Channel", ch+1, "(samples ahead, similarity) at 0, 2, 3, 5 seconds", offsets)
        shift = offsets[0][0]
        error = np.abs(apple[:, ch] - song[(positions + shift) % len(song), ch])
        bad = np.flatnonzero(error > 1e-5)
        regions = np.split(bad, np.flatnonzero(np.diff(bad) > 1) + 1)
        print("Mismatching ranges after alignment, end excluded",
              [(int(b[0]), int(b[-1])+1) for b in regions if b.size])
    print("Silent sample pairs at end", len(apple) - 1 - np.flatnonzero(apple.any(axis=1))[-1])
