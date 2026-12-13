from pathlib import Path
from subprocess import check_output, run
import numpy as np
from scipy.signal import correlate

starts = {'Dune': 13.32925, 'Reed': 13.31694, 'Cove': 13.32025}
Path('work').mkdir(exist_ok=True)
files = [f'{name}.{ext}' for name in starts for ext in ('m4a', 'mp4')]
run(['swift', '-module-cache-path', 'work/ModuleCache', '-suppress-warnings', 'Decode.swift', *files], check=True)

def decode(file, decoder):
    if decoder == 'AV':
        raw = Path(f'work/av-{file}.f32').read_bytes()
    else:
        raw = check_output(['ffmpeg', '-v', 'error', '-i', file, '-map', '0:a', '-f', 'f32le', '-'])
    return np.frombuffer(raw, '<f4').reshape(-1, 2)

def lag(song, sound, start):
    # Compare a quarter second against every start within 125 ms of the request.
    x = sound[:12000].astype(float)
    y = song[np.arange(start-6000, start+18000) % len(song)].astype(float)
    energy = np.r_[0, np.cumsum(y*y)]
    score = correlate(y, x, mode='valid') / np.sqrt((energy[len(x):]-energy[:-len(x)]) * (x@x))
    assert score.max() > .999
    return int(score.argmax()) - 6000

for name, seconds in starts.items():
    movie = name + '.mp4'
    start = round(seconds * 48000)
    for decoder in ('AV', 'FFmpeg'):
        song = decode(name + '.m4a', decoder)
        sound = decode(movie, decoder)
        assert len(song) == 768000 and not np.array_equal(sound[:,0], sound[:,1])
        for ch in range(2):
            offsets = [lag(song[:,ch], sound[t:,ch], start+t) for t in (0, 192000)]
            target = song[(start+offsets[0]+np.arange(len(sound))) % len(song),ch]
            wrong = np.flatnonzero(abs(target-sound[:,ch]) > 1e-5)
            print(name, decoder, 'LR'[ch], len(sound), 'offsets before/after loop', offsets,
                  'mismatches after alignment', len(wrong), wrong[:1], wrong[-1:])
            if decoder == 'AV':
                playback = np.fromfile(f'work/play-{movie}.{ch}.f32', '<f4')
                # AVPlayer pads the recording with silence outside the movie.
                playback = np.trim_zeros(playback)
                print('AVPlayer active samples', len(playback))
                np.testing.assert_allclose(playback, sound[:,ch], atol=1e-5)
    times = check_output(['ffprobe','-v','error','-select_streams','v','-show_entries',
                          'packet=pts_time,duration_time','-of','csv=p=0',movie])
    assert sorted(times.splitlines()) == [f'{i/24:.6f},0.041667'.encode() for i in range(144)]
    grey = check_output(['ffmpeg','-v','error','-i',movie,'-vf','scale=250:-2,format=gray','-f','rawvideo','-'])
    frames = np.frombuffer(grey,'u1').reshape(144,-1)
    motion = abs(np.diff(frames.astype(float),axis=0)).mean(axis=1)
    print(name, '144 frames, minimum mean brightness change', motion.min(), 'last', motion[-1])
    run(['ffmpeg','-v','error','-y','-i',movie,'-vf',"scale=300:-2,select='not(mod(n,24))+eq(n,143)',tile=4x2",
         '-frames:v','1',f'work/{name}.jpg'], check=True)
