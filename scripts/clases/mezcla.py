"""python3 scripts/clases/mezcla.py <slug> <carpeta>: mixes one film.

The folder holds the sounds of sonido.py and `<slug>.json`, the cue sheet render.cjs writes:
which effect lands on which frame and which ambience belongs to each plate. The voice leads;
the music dips under it and comes back in the pauses."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
here, slug, work = Path(__file__).parent, sys.argv[1], Path(sys.argv[2])
plan = json.loads((work / f'{slug}.json').read_text())
N = int(plan['seconds'] * SR)
db = lambda x: 10 ** (x / 20)
rng = np.random.default_rng(len(slug))

def load(name):
    a, sr = sf.read(work / f'{name}.wav', always_2d=True, dtype='float32')
    if sr != SR: a = signal.resample_poly(a, SR, sr, axis=0)
    return np.repeat(a, 2, 1) if a.shape[1] == 1 else a

def loop(a, n, over=1.5):
    k = int(over * SR); ramp = np.linspace(0, 1, k, dtype='float32')[:, None]; out = a[:n].copy()
    while len(out) < n: out = np.concatenate([out[:-k], out[-k:] * np.sqrt(1 - ramp) + a[:k] * np.sqrt(ramp), a[k:]])
    return out[:n]

def envelope(x, attack, release):
    step = 240; e = np.sqrt(np.mean(x[:len(x) // step * step].reshape(-1, step) ** 2, 1) + 1e-12)
    a, r, v, out = np.exp(-step / SR / attack), np.exp(-step / SR / release), 0.0, np.empty_like(e)
    for i, y in enumerate(e): v = y + (a if y > v else r) * (v - y); out[i] = v
    return np.interp(np.arange(len(x)), np.arange(len(out)) * step, out)

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', here / f'voz/{slug}.opus', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, 'float32').astype('float64'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
# Voice: remove rumble, lift the consonants and even it out (3:1 above -24 dB).
voice = signal.sosfiltfilt(signal.butter(2, 80, 'high', fs=SR, output='sos'), voice)
voice = voice + 0.28 * signal.sosfiltfilt(signal.butter(1, [2800, 7500], 'band', fs=SR, output='sos'), voice)
level = 20 * np.log10(envelope(voice, 0.006, 0.12) + 1e-9)
voice = voice * db(-np.maximum(0, level + 24) * 0.66) * db(7)
talk = np.clip(envelope(voice, 0.04, 0.45) / db(-26), 0, 1)

tune = plan.get('music', plan['module']); music = loop(load(tune), N)
loud = {'ojos': -19.6}.get(tune, -15)
# Leaves a hole where the consonants live, then rides the level: full in the pauses.
music = music - 0.5 * signal.sosfilt(signal.butter(1, [900, 4200], 'band', fs=SR, output='sos'), music, axis=0)
if tune != plan['module']:  # its own tune: as loud as the others, by its weight and by its place next to the voice
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)))
    near = signal.sosfilt(signal.butter(2, [500, 4000], 'band', fs=SR, output='sos'), music.mean(1))
    loud = (rms(music) + 3 + rms(near) + 10.5) / 2
music = music * db(-20.5 - loud - 10 * talk)[:, None]
for a, b in plan.get('hush', []):  # a beat of silence before something important
    t = np.arange(N) / SR; music = music * np.clip(np.maximum((a - t) / .06, (t - b) / .5), 0, 1)[:, None]
edge = np.ones(N); edge[:int(.25 * SR)] = np.linspace(0, 1, int(.25 * SR)); edge[-int(1.6 * SR):] = np.cos(np.linspace(0, np.pi / 2, int(1.6 * SR))) ** 2
bus = music * edge[:, None]

for cue in plan['amb']:  # short fades, so each plate brings its own place
    a, b = int(max(0, cue['t0'] - .25) * SR), min(N, int((cue['t1'] + .35) * SR))
    x = load('fx-reloj' if cue['name'] == 'reloj' else 'amb-' + cue['name']); start = 0 if cue['name'] == 'reloj' else int(rng.uniform(0, max(0, len(x) - (b - a) - SR)))
    if cue['name'] != 'reloj': x = x * db(-24) / np.sqrt(np.mean(x ** 2))
    x = loop(x[start:] if len(x) - start > 3 * SR else x, b - a, 1.5 if len(x) > 3.1 * SR else .02).copy(); k = min(int(.35 * SR), (b - a) // 2)
    x[:k] *= np.linspace(0, 1, k)[:, None]; x[-k:] *= np.linspace(1, 0, k)[:, None]
    bus[a:b] += x * db(-7 if cue['name'] == 'reloj' else -5) * db(-7 * talk[a:b])[:, None]

for cue in plan['sfx']:
    x = load('fx-' + cue['name']); a = int(cue['t'] * SR)
    if a >= N: continue
    a = max(0, a); x = x[:N - a]; bus[a:a + len(x)] += x * cue.get('gain', 1) * db(-10.5) * db(-5 * talk[a:a + len(x)])[:, None]

mix = bus + voice[:, None]
# How far the voice stands above everything else where someone is speaking, in the band that
# carries words. Under 12 dB it starts to be tiring to follow on a phone.
band = signal.butter(2, [500, 4000], 'band', fs=SR, output='sos')
power = lambda x: np.sqrt(np.mean(signal.sosfilt(band, x)[:N // 9600 * 9600].reshape(-1, 9600) ** 2, 1) + 1e-12)
v, b = power(voice), power(bus.mean(1)); on = v > db(-34); margin = 20 * np.log10(v[on] / b[on])
print(slug, f'voz sobre fondo: mediana {np.median(margin):.1f} dB, peor 5 % {np.percentile(margin, 5):.1f} dB')
work.joinpath('mix').mkdir(exist_ok=True); rough = work / f'mix/{slug}.wav'; sf.write(rough, mix * .5, SR, subtype='FLOAT')
probe = subprocess.run(['ffmpeg', '-hide_banner', '-i', rough, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(probe[probe.rindex('{'):])
gain = -16 - float(m['input_i'])
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', rough, '-af', f'volume={gain}dB,aresample=192000,alimiter=limit={db(-2):.4f}:attack=3:release=60:level=0,aresample={SR}', '-c:a', 'pcm_s16le', work / f'{slug}.wav'], check=True)
