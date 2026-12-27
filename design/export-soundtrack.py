"""Make the in-game loops and a listening tour. Needs NumPy, SciPy and FFmpeg.

Pass the directory with the eight named score WAVs and the country and town
field recordings. The runtime needs only the resulting MP3s.
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
SOURCE = Path(sys.argv[1])
RATE = 48000
# Loop lengths follow the downbeats of each performance. The ambience uses
# independent periods so details move relative to the beat on each pass.
# ID, musical period, overlap, field reel, in point, field period
CUES = [
    ('title', 32.0, .12, 'country', .37, 14.43),
    ('yard', 3840/92, .18, 'country', 16.37, 14.15),
    ('market', 3840/132, .16, 'town', 1.62, 12.97),
    ('nest', 2880/70, .32, 'country', 32.38, 14.22),
    ('club', 37.5, .15, 'country', 48.38, 14.41),
    ('league', 4080/108, .22, 'town', 16.43, 14.19),
    ('match', 3840/108, .14, 'town', 32.54, 14.17),
    ('race', 24.0, .09, 'town', 48.43, 14.39),
]


def ff(*args, data=None):
    return subprocess.run(['ffmpeg', '-nostdin', '-y', *map(str, args)],
                          input=data, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, check=True)


def read(name):
    sr, data = wavfile.read(SOURCE / (name + '.wav'))
    assert sr == RATE and data.shape[1] == 2
    return data.astype('float32') / 32768


def loop(data, start, period, overlap, field):
    n, count = round(period*RATE), round(overlap*RATE)
    clip = data[round(start*RATE):][:n+count]
    assert len(clip) == n+count
    if field:
        clip = sosfilt(butter(2, 95, 'highpass', fs=RATE, output='sos'), clip, axis=0)
    out = clip[:n].copy()
    t = np.linspace(0, np.pi/2, count)[:, None]
    # The correlated musical phrases need a constant-sum blend. The two
    # independent ends of a field recording use an equal-power crossfade.
    power = 1 if field else 2
    out[:count] = np.cos(t)**power * clip[n:] + np.sin(t)**power * clip[:count]
    return out


def master(label, clip, level, quality):
    meter = ff('-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', 'pipe:0',
               '-af', 'ebur128=peak=true', '-f', 'null', '-',
               data=clip.astype('<f4').tobytes()).stderr.decode(errors='replace')
    lufs = float(re.findall(r'I:\s*(-?[.\d]+) LUFS', meter)[-1])
    gain = min(10**((level-lufs)/20), .70/np.max(np.abs(clip)))
    out = SOURCE / (label + '.wav')
    wavfile.write(out, RATE, np.rint(clip*gain*32767).astype('<i2'))
    target = ASSETS / (label + '.mp3')
    ff('-v', 'error', '-i', out, '-c:a', 'libmp3lame', '-q:a', quality, target)
    print(label, round(len(clip)/RATE, 3), 's', round(lufs+20*np.log10(gain), 1),
          'LUFS', target.stat().st_size//1024, 'KiB', flush=True)
    # Check the actual decoded playable version, including gapless metadata.
    raw = ff('-v', 'error', '-xerror', '-i', target, '-f', 'f32le', 'pipe:1').stdout
    decoded = np.frombuffer(raw, dtype='<f4').reshape(-1, 2)
    assert len(decoded) == len(clip) and .01 < np.max(np.abs(decoded)) < 1.
    return decoded


def save_mix(name, buf):
    dest = ROOT / 'design' / name
    wavfile.write(dest.with_suffix('.wav'), RATE, np.rint(buf*32767).astype('<i2'))
    ff('-v', 'error', '-i', dest.with_suffix('.wav'), '-c:a', 'libmp3lame',
       '-q:a', 2, dest.with_suffix('.mp3'))


reels = {k: read(k) for k in ('country', 'town')}
tour = np.zeros((RATE*57, 2), dtype='float32')
joins = []
for i, (key, length, blend, reel, start, field_period) in enumerate(CUES):
    music = master('music-'+key, loop(read(key), 0, length, blend, False), -18, 4)
    field = master('ambience-'+key, loop(reels[reel], start, field_period, .85, True), -26, 6)
    for track in (music, field):
        joins.append(np.concatenate((track[-RATE:], track[:RATE])))
    sample = (music[:8*RATE] + field[:8*RATE]*.89)*.77
    ramp = np.linspace(0, 1, RATE)[:, None]
    sample[:RATE] *= ramp
    sample[-RATE:] *= ramp[::-1]
    tour[i*7*RATE:(i*7+8)*RATE] += sample
assert np.max(abs(tour)) < 1.
save_mix('county-soundtrack', tour)
wavfile.write(SOURCE/'joins.wav', RATE, np.rint(np.concatenate(joins)*32767).astype('<i2'))
