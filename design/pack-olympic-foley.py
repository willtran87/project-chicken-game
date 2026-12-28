"""Cut the two original Sound takes into the small offline Olympic sound bank.

Usage: python design/pack-olympic-foley.py <18-second WAV> <9-second WAV>
Web Audio gets these as mono mu-law samples. Inlining avoids an asynchronous
media load on first contact and works when index.html is opened as a file.
"""
import base64
import json
from pathlib import Path
import struct
import subprocess
import sys

RATE = 22050

def decode(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path,
        '-af', 'highpass=f=68', '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'])
    return [n[0] for n in struct.iter_unpack('<h', raw)]

def mulaw(x):
    bias = 132
    sign = 128 if x < 0 else 0
    v = min(abs(x), 32635) + bias
    exponent = v.bit_length() - 8
    return 255 ^ (sign | exponent << 4 | (v >> (exponent+3)) & 15)

def extract(data, start, end, attack=.002, tail=.025):
    chunk = data[round(start*RATE):round(end*RATE)]
    gain = 30000 / max(abs(v) for v in chunk)
    packed = bytearray()
    for i, value in enumerate(chunk):
        fade = min(1, i/(attack*RATE), (len(chunk)-1-i)/(tail*RATE))
        packed.append(mulaw(round(value*gain*fade)))
    return base64.b64encode(packed).decode('ascii')

if __name__ == '__main__':
    a, b = map(decode, sys.argv[1:])
    bank = {
        'cluck': extract(a, .074, .268), 'buck': extract(a, .72, .98),
        'squawk': extract(a, 2.078, 2.39), 'murmur': extract(a, 3.184, 3.51),
        'flap': extract(a, 4.16, 4.55), 'flutter': extract(a, 4.579, 4.99),
        'brush': extract(a, 6.242, 6.69), 'flurry': extract(a, 7.368, 7.825),
        'scratch': extract(a, 10.076, 10.72), 'scuff': extract(a, 11.183, 11.725),
        'tap': extract(a, 14.074, 14.274), 'knock': extract(a, 14.75, 14.946),
        'creak': extract(b, .245, .763, .012, .07), 'strain': extract(b, 1.25, 2.185, .06, .07),
        'splash': extract(b, 3.417, 3.89), 'squelch': extract(b, 3.945, 4.359),
        'slosh': extract(b, 5.066, 5.55), 'cheer': extract(b, 6.275, 7.803, .03, .3),
        'applause': extract(b, 7.47, 8.429, .025, .15)
    }
    target = Path(__file__).resolve().parents[1] / 'game' / 'olympic-foley.js'
    target.write_text('// Original Sound effects, packed by design/pack-olympic-foley.py.\n' +
        'globalThis.CTL.olympicFoley=' + json.dumps(dict(rate=RATE, clips=bank),indent=2) + ';\n',
        encoding='utf-8')
    print(len(bank), 'samples,', target.stat().st_size, 'bytes')
