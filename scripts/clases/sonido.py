"""Music and sound effects for the Academy films, made from scratch so nothing needs a licence.

python3 scripts/clases/sonido.py OUT_DIR
Needs numpy, scipy, soundfile, fluidsynth and the FluidR3 GM soundfont (MIT licence).
"""
import os
import struct
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
FONT = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
rng = np.random.default_rng(7)


# ---------- music ----------
def varlen(n):
    out = [n & 127]
    while n > 127:
        n >>= 7
        out.insert(0, (n & 127) | 128)
    return bytes(out)


def midi(path, bpm, parts):
    """parts: [(program, channel, volume, pan, [(beat, length, note, velocity)])]"""
    tpq = 480
    chunks = [b'MTrk' + struct.pack('>I', 11) + b'\x00\xff\x51\x03' + int(6e7 / bpm).to_bytes(3, 'big') + b'\x00\xff\x2f\x00']
    for program, ch, vol, pan, notes in parts:
        ev = [(0, bytes([0xB0 | ch, 7, vol])), (0, bytes([0xB0 | ch, 10, pan])), (0, bytes([0xB0 | ch, 91, 70]))]
        if ch != 9:
            ev.append((0, bytes([0xC0 | ch, program])))
        for beat, length, note, vel in notes:
            # A player is never exactly on the grid or equally loud.
            t = max(0, int((beat + rng.normal(0, 0.008)) * tpq))
            v = int(np.clip(vel + rng.normal(0, 4), 1, 127))
            ev += [(t, bytes([0x90 | ch, note, v])), (t + int(length * tpq), bytes([0x80 | ch, note, 0]))]
        ev.sort(key=lambda e: e[0])
        data, now = b'', 0
        for t, msg in ev:
            data += varlen(t - now) + msg
            now = t
        data += b'\x00\xff\x2f\x00'
        chunks.append(b'MTrk' + struct.pack('>I', len(data)) + data)
    with open(path, 'wb') as f:
        f.write(b'MThd' + struct.pack('>IHHH', 6, 1, len(chunks), tpq) + b''.join(chunks))


CH = {
    'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), 'add9': (0, 4, 7, 14), 'sus2': (0, 2, 7, 12),
    '7': (0, 4, 7, 10), 'm9': (0, 3, 10, 14), '6': (0, 4, 7, 9), 'm': (0, 3, 7, 12),
}
PIANO, NYLON, KALIMBA, VIBES, MARIMBA, CELESTA = 0, 24, 108, 11, 12, 8
STRINGS, PAD, HARP, CELLO, FLUTE, CLARINET, BASS, PIZZ, EPIANO = 48, 89, 46, 42, 73, 71, 32, 45, 4

# One mood per module. Four chords of four beats, turned into eight-bar phrases that build up.
SONGS = {
    'origen': dict(bpm=76, root=50, chords=[(0, 'm9'), (8, 'maj7'), (3, 'add9'), (10, 'sus2')], pluck=NYLON, lead=CLARINET, bed=STRINGS, low=CELLO, feel='arp', kit=0.25, scale=(0, 2, 3, 5, 7, 10)),
    'ojos': dict(bpm=88, root=52, chords=[(0, 'maj7'), (9, 'm7'), (5, 'maj7'), (7, 'sus2')], pluck=KALIMBA, lead=VIBES, bed=PAD, low=BASS, feel='dots', kit=0.55, scale=(0, 2, 4, 7, 9, 11)),
    'bases': dict(bpm=100, root=55, chords=[(0, 'add9'), (7, 'sus2'), (9, 'm7'), (5, 'maj7')], pluck=MARIMBA, lead=FLUTE, bed=STRINGS, low=BASS, feel='bounce', kit=0.8, scale=(0, 2, 4, 7, 9)),
    'mejor': dict(bpm=72, root=53, chords=[(0, 'maj7'), (4, 'm7'), (9, 'm9'), (5, '6')], pluck=EPIANO, lead=CELESTA, bed=PAD, low=BASS, feel='lofi', kit=0.6, scale=(0, 2, 4, 7, 9, 11)),
    'maximo': dict(bpm=92, root=57, chords=[(0, 'm7'), (8, 'maj7'), (3, 'maj7'), (10, 'add9')], pluck=PIANO, lead=HARP, bed=STRINGS, low=CELLO, feel='drive', kit=0.9, scale=(0, 3, 5, 7, 10)),
    # Tunes for single films. Added at the end: the ones above keep their random notes.
    'puerto': dict(bpm=100, root=50, chords=[(0, 'add9'), (5, 'maj7'), (9, 'm7'), (7, 'sus2')], pluck=MARIMBA, lead=CLARINET, bed=STRINGS, low=CELLO, feel='bounce', kit=0.6, scale=(0, 2, 4, 7, 9)),
    'tabla': dict(bpm=108, root=52, chords=[(0, 'm7'), (0, 'm9'), (5, 'm7'), (10, 'sus2')], pluck=PIZZ, lead=CLARINET, bed=PAD, low=BASS, feel='dots', kit=0.85, scale=(0, 3, 5, 7, 10)),
    'detective': dict(bpm=102, root=48, chords=[(0, 'm7'), (3, '7'), (8, 'maj7'), (7, '7')], pluck=VIBES, lead=CLARINET, bed=PAD, low=BASS, feel='walk', kit=0.7, scale=(0, 3, 5, 6, 7, 10)),
    'anden': dict(bpm=112, root=50, chords=[(0, '6'), (9, 'm7'), (5, 'maj7'), (7, '7')], pluck=PIANO, lead=CLARINET, bed=PAD, low=BASS, feel='walk', kit=0.8, scale=(0, 2, 4, 7, 9)),
    'bosque': dict(bpm=92, root=48, chords=[(0, 'm9'), (8, 'maj7'), (5, 'm7'), (10, 'sus2')], pluck=HARP, lead=FLUTE, bed=PAD, low=CELLO, feel='arp', kit=0.35, scale=(0, 2, 3, 7, 10)),
    'biblioteca': dict(bpm=96, root=53, chords=[(0, 'add9'), (4, 'm7'), (5, 'maj7'), (7, 'sus2')], pluck=PIANO, lead=PIZZ, bed=STRINGS, low=CELLO, feel='bounce', kit=0.45, scale=(0, 2, 4, 7, 9)),
    'observatorio': dict(bpm=88, root=57, chords=[(0, 'm9'), (5, 'm7'), (8, 'maj7'), (7, 'm7')], pluck=EPIANO, lead=CELESTA, bed=PAD, low=BASS, feel='drive', kit=0.55, scale=(0, 2, 3, 5, 7, 10)),
    'dibujo': dict(bpm=116, root=55, chords=[(0, '6'), (2, 'm7'), (5, 'maj7'), (7, 'sus2')], pluck=VIBES, lead=MARIMBA, bed=PAD, low=BASS, feel='bounce', kit=0.75, scale=(0, 2, 4, 7, 9)),
    'pronostico': dict(bpm=120, root=52, chords=[(0, 'm7'), (10, 'sus2'), (8, 'maj7'), (10, '6')], pluck=MARIMBA, lead=VIBES, bed=PAD, low=BASS, feel='dots', kit=0.95, scale=(0, 3, 5, 7, 10)),
    'luna': dict(bpm=72, root=50, chords=[(0, 'maj7'), (7, 'sus2'), (9, 'm9'), (5, 'maj7')], pluck=HARP, lead=CELESTA, bed=STRINGS, low=CELLO, feel='arp', kit=0.15, scale=(0, 2, 4, 7, 9)),
    'radar': dict(bpm=104, root=48, chords=[(0, 'm7'), (0, 'm9'), (8, 'maj7'), (7, 'm7')], pluck=EPIANO, lead=CLARINET, bed=STRINGS, low=BASS, feel='dots', kit=0.6, scale=(0, 2, 3, 7, 10)),
    'cuencos': dict(bpm=60, root=50, chords=[(0, 'add9'), (5, 'maj7'), (0, 'maj7'), (7, 'sus2')], pluck=PIANO, lead=VIBES, bed=PAD, low=CELLO, feel='lofi', kit=0.0, scale=(0, 2, 4, 7, 9)),
    'escobillas': dict(bpm=110, root=53, chords=[(0, 'maj7'), (9, 'm7'), (2, 'm7'), (7, '7')], pluck=EPIANO, lead=VIBES, bed=PAD, low=BASS, feel='walk', kit=0.9, scale=(0, 2, 4, 7, 9)),
    'recado': dict(bpm=106, root=57, chords=[(0, 'add9'), (5, 'maj7'), (7, 'sus2'), (9, 'm7')], pluck=MARIMBA, lead=CLARINET, bed=PAD, low=BASS, feel='dots', kit=0.85, scale=(0, 2, 4, 7, 9)),
    'colada': dict(bpm=100, root=48, chords=[(0, 'm9'), (5, '7'), (3, 'maj7'), (7, '7')], pluck=PIANO, lead=FLUTE, bed=PAD, low=BASS, feel='lofi', kit=0.7, scale=(0, 2, 3, 5, 7, 10)),
    'bazar': dict(bpm=98, root=50, chords=[(0, 'sus2'), (0, 'add9'), (10, 'sus2'), (0, 'sus2')], pluck=NYLON, lead=CLARINET, bed=STRINGS, low=CELLO, feel='drive', kit=0.6, scale=(0, 1, 4, 5, 7, 10)),
    'eslabones': dict(bpm=114, root=55, chords=[(0, 'add9'), (4, 'm7'), (9, 'm7'), (5, '6')], pluck=CELESTA, lead=MARIMBA, bed=PAD, low=BASS, feel='bounce', kit=0.75, scale=(0, 2, 4, 7, 9)),
    'estadio': dict(bpm=124, root=50, chords=[(0, 'add9'), (8, 'maj7'), (10, 'add9'), (5, 'm7')], pluck=PIZZ, lead=CLARINET, bed=STRINGS, low=CELLO, feel='drive', kit=1.0, scale=(0, 2, 3, 5, 7, 10)),
    'horno': dict(bpm=104, root=55, chords=[(0, '6'), (9, '7'), (2, 'm7'), (7, '7')], pluck=NYLON, lead=CLARINET, bed=PAD, low=BASS, feel='walk', kit=0.65, scale=(0, 2, 4, 7, 9)),
    'ferry': dict(bpm=96, root=52, chords=[(0, 'm7'), (5, 'm7'), (10, 'add9'), (3, 'maj7')], pluck=NYLON, lead=FLUTE, bed=STRINGS, low=CELLO, feel='bounce', kit=0.5, scale=(0, 2, 3, 5, 7, 10)),
    'rotativa': dict(bpm=118, root=53, chords=[(0, 'm7'), (5, '7'), (8, 'maj7'), (7, '7')], pluck=PIANO, lead=VIBES, bed=PAD, low=BASS, feel='walk', kit=0.95, scale=(0, 3, 5, 6, 7, 10)),
    'loza': dict(bpm=108, root=57, chords=[(0, 'm7'), (8, '6'), (3, 'maj7'), (10, 'sus2')], pluck=KALIMBA, lead=CELESTA, bed=PAD, low=BASS, feel='dots', kit=0.9, scale=(0, 3, 5, 7, 10)),
    'bossa': dict(bpm=100, root=50, chords=[(0, 'maj7'), (2, 'm9'), (7, '7'), (9, 'm7')], pluck=NYLON, lead=VIBES, bed=PAD, low=BASS, feel='dots', kit=0.55, scale=(0, 2, 4, 7, 9, 11)),
    'taller': dict(bpm=94, root=52, chords=[(0, 'm7'), (3, '6'), (5, 'm7'), (8, 'maj7')], pluck=EPIANO, lead=CLARINET, bed=PAD, low=BASS, feel='lofi', kit=0.75, scale=(0, 3, 5, 7, 10)),
    'estacion': dict(bpm=126, root=50, chords=[(0, 'm7'), (10, 'add9'), (8, 'maj7'), (7, 'm7')], pluck=PIZZ, lead=FLUTE, bed=STRINGS, low=CELLO, feel='drive', kit=0.85, scale=(0, 2, 3, 5, 7, 10)),
}
FEEL = {
    'arp': [(0, 0), (0.5, 1), (1, 2), (1.5, 3), (2, 2), (2.5, 1), (3, 2), (3.5, 3)],
    'dots': [(0, 0), (0.75, 2), (1.5, 3), (2.25, 1), (3, 2), (3.5, 3)],
    'bounce': [(0, 0), (0.5, 2), (1.5, 1), (2, 3), (2.5, 2), (3.5, 1)],
    'lofi': [(0, -1), (1.66, 2), (2.5, -1), (3.33, 3)],
    'walk': [(0.66, -1), (2.66, -1)],
    'drive': [(i / 2, k) for i, k in enumerate((0, 2, 3, 2, 1, 2, 3, 2))],
}


def song(name, out, bars=40):
    s = SONGS[name]
    pluck, lead, bed, low, kit = [], [], [], [], []
    walk = 7
    for bar in range(bars):
        b = bar * 4
        shift, kind = s['chords'][bar % 4]
        tones = [s['root'] + (shift if shift < 7 else shift - 12) + i for i in CH[kind]]
        lift = 0 if bar < 4 else 1 if bar < 12 else 2 if bar % 16 < 12 else 1
        for t in tones:
            bed.append((b, 4.1, t + 12, 38 + lift * 5))
        for at, k in FEEL[s['feel']]:
            if k < 0:
                pluck += [(b + at + i * 0.03, 1.4, t + 12, 50 - i * 3) for i, t in enumerate(tones)]
            elif lift or at < 2.6:
                pluck.append((b + at, 0.9, tones[k] + 12, 54 + (at == 0) * 12 + lift * 3))
        if s['feel'] == 'walk':  # the bass takes a step on every beat, with fingers clicking on 2 and 4
            low += [(b + i, 0.9, tones[k] - 12, 74 - (i % 2) * 8) for i, k in enumerate((0, 1, 2, 3 if bar % 2 else 1))]
            kit += [(b + x, 0.2, 39 if lift else 37, int(46 * s['kit'])) for x in (1, 3)]
        elif bar >= 2:
            low.append((b, 2.4, tones[0] - 12, 62))
            if lift:
                low.append((b + 2.5, 1.3, tones[2] - 12, 50))
        # A short answer every other bar, so there is a tune without fighting the voice.
        if lift and bar % 2 == 1:
            at = 0.5
            for length in rng.permutation([0.5, 1.0, 0.75, 1.25])[:3]:
                walk = int(np.clip(walk + rng.integers(-2, 3), 4, 11))
                octave, step = divmod(walk, len(s['scale']))
                lead.append((b + at, length + 0.4, s['root'] + 12 + octave * 12 + s['scale'][step], 50))
                at += length
        if lift:
            v = s['kit']
            kit.append((b, 0.2, 36, int(62 * v)))
            if s['feel'] in ('lofi', 'drive', 'bounce', 'dots'):
                kit.append((b + 2.5, 0.2, 36, int(48 * v)))
                kit += [(b + x, 0.2, 37, int(52 * v)) for x in (1, 3)]
            kit += [(b + x / 2, 0.1, 70, int((42 if x % 2 else 30) * v)) for x in range(8)]
    end = bars * 4
    pluck += [(end + i * 0.12, 5, t + 12, 52) for i, t in enumerate([s['root'] + x for x in (0, 7, 12, 16 if 4 in s['scale'] else 15)])]
    base = os.path.join(out, name)
    midi(base + '.mid', s['bpm'], [
        (s['pluck'], 0, 92, 52, pluck), (s['lead'], 1, 64, 84, lead), (s['bed'], 2, 58, 64, bed),
        (s['low'], 3, 80, 64, low), (0, 9, 70, 70, kit),
    ])
    subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '0.6', '-F', base + '.raw.wav', FONT, base + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, _ = sf.read(base + '.raw.wav')
    # Softer highs leave the consonants to the narrator.
    x = sosfilt(butter(2, 6500, fs=SR, output='sos'), x, axis=0)
    x = sosfilt(butter(2, 60, 'high', fs=SR, output='sos'), x, axis=0)
    x = np.stack([x[:, c] + 0.16 * fftconvolve(x[:, c], hall(1.8, c))[:len(x)] for c in (0, 1)], 1)
    sf.write(base + '.wav', x / np.abs(x).max() * 0.8, SR)
    os.remove(base + '.raw.wav')
    os.remove(base + '.mid')


def hall(seconds, seed=0):
    r = np.random.default_rng(seed + 11)
    t = np.arange(int(SR * seconds)) / SR
    x = r.normal(size=t.size) * np.exp(-t * 5.2 / seconds)
    x = sosfilt(butter(2, [250, 5200], 'band', fs=SR, output='sos'), x)
    return x / np.sqrt((x**2).sum())


# ---------- effects ----------
def T(s):
    return np.arange(int(SR * s)) / SR


def noise(s):
    return rng.normal(size=int(SR * s))


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def sweep(x, f0, f1, q=0.9):
    """Band-pass whose centre glides: the air of a camera move."""
    n, hop, out = len(x), 512, np.zeros(len(x) + 2048)
    win = np.hanning(2048)
    for i in range(0, n - 2048, hop):
        f = f0 * (f1 / f0) ** (i / n)
        spec = np.fft.rfft(x[i:i + 2048] * win)
        hz = np.fft.rfftfreq(2048, 1 / SR) + 1
        out[i:i + 2048] += np.fft.irfft(spec * np.exp(-((np.log2(hz / f) / q) ** 2))) * win
    return out[:n]


def env(n, a, d, power=1.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) ** power * np.exp(-np.maximum(0, t - a) / d)


def bell(freqs, s=1.2, d=0.35, gap=0.0):
    t, out = T(s + gap * len(freqs)), 0
    for i, f in enumerate(freqs):
        k = np.maximum(0, t - i * gap)
        on = (t >= i * gap) * np.minimum(1, k / 0.003)
        out = out + on * (np.sin(2 * np.pi * f * k) * np.exp(-k / d) + 0.35 * np.sin(2 * np.pi * f * 2.76 * k) * np.exp(-k / (d * 0.35)))
    return out


def whoosh(s, f0, f1, peak=0.55):
    x = sweep(noise(s), f0, f1)
    t = np.linspace(0, 1, len(x))
    return x * np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6)


def paper(s, rate=90, hi=9000):
    x = band(noise(s), 1400, hi)
    grains = np.zeros(len(x))
    for at in rng.integers(0, len(x), int(rate * s)):
        g = env(900, 0.0006, 0.0035)[: len(x) - at]
        grains[at:at + len(g)] += g * rng.uniform(0.2, 1)
    t = np.linspace(0, 1, len(x))
    return x * (grains * 0.8 + 0.12) * np.sin(np.pi * t) ** 0.8


def effects(out):
    t = T(0.16)
    pop = np.sin(2 * np.pi * (380 * t + 900 * t**2 * 2.2)) * env(len(t), 0.004, 0.035)
    tick = band(noise(0.05), 1800, 7000) * env(int(SR * 0.05), 0.0005, 0.006)
    t = T(0.9)
    hit = np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 16)) / 16 * 4)) * np.exp(-t / 0.22)
    hit[: int(SR * 0.05)] += 0.35 * band(noise(0.05), 300, 2400) * env(int(SR * 0.05), 0.001, 0.012)
    rise = whoosh(1.5, 260, 5200, 0.94) + 0.18 * np.sin(2 * np.pi * np.cumsum(180 * 2 ** (T(1.5) * 1.1)) / SR) * T(1.5) ** 2
    page = paper(0.55, 170) + 0.5 * whoosh(0.55, 900, 2600)
    tear = paper(0.6, 420, 11000)
    scratch = paper(0.7, 260, 5200) * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * T(0.7)))
    type_ = np.zeros(int(SR * 0.6))
    for i, at in enumerate((0, 0.11, 0.2, 0.33, 0.45)):
        k = band(noise(0.06), 900, 5200) * env(int(SR * 0.06), 0.0006, 0.009) * rng.uniform(0.6, 1)
        j = int(at * SR)
        type_[j:j + len(k)] += k
    clock = np.zeros(int(SR * 2))
    for i in range(4):
        k = band(noise(0.05), 1500 if i % 2 else 2200, 5200) * env(int(SR * 0.05), 0.0005, 0.007)
        clock[int(i * 0.5 * SR):][: len(k)] += k
    sets = {
        'pop': pop, 'tick': tick, 'golpe': hit, 'subida': rise, 'pagina': page, 'papel': tear,
        'lapiz': scratch, 'teclas': type_, 'reloj': clock,
        'aire': whoosh(0.7, 500, 3600), 'aire2': whoosh(0.6, 3200, 480, 0.4), 'latigazo': whoosh(0.42, 900, 6400, 0.6),
        'brillo': bell([1318.5, 1568, 1975.5, 2637], 1.1, 0.4, 0.07), 'bien': bell([784, 1174.7], 0.9, 0.32, 0.11),
        'duda': bell([587.3, 554.4], 0.8, 0.24, 0.16), 'cierre': bell([523.3, 659.3, 784, 1046.5], 1.8, 0.7, 0.09),
        'paso': sosfilt(butter(2, 420, fs=SR, output='sos'), noise(0.16)) * env(int(SR * 0.16), 0.003, 0.03),
    }
    room = hall(0.7, 3)
    for name, x in sets.items():
        wet = 0.05 if name in ('tick', 'teclas', 'paso', 'reloj') else 0.16
        y = np.zeros(len(x) + int(SR * 0.6))
        y[: len(x)] = x
        y = y + wet * np.sqrt(0.02) * fftconvolve(y, room)[: len(y)] * 6
        y[-2400:] *= np.linspace(1, 0, 2400)
        sf.write(os.path.join(out, 'fx-' + name + '.wav'), y / np.abs(y).max() * 0.7, SR)

    # Places, 14 seconds each, faded at both ends by the mixer.
    s = 14
    t = T(s)
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 6.5 - 1)
    sea = band(noise(s), 180, 2600, 1) * swell**2 + 0.25 * band(noise(s), 60, 300, 1)
    wind = sweep(noise(s), 420, 520, 0.7) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 4.3)) + 0.4 * sweep(noise(s), 900, 700, 0.35) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 5.9))
    rain = band(noise(s), 1500, 9000, 1) * 0.5
    for at in rng.integers(0, len(rain) - 800, 500):
        rain[at:at + 700] += np.sin(2 * np.pi * rng.uniform(1800, 4200) * T(700 / SR)[:700]) * env(700, 0.0005, 0.003) * rng.uniform(0.3, 1.6)
    birds = 0.05 * band(noise(s), 300, 2200, 1)
    for _ in range(26):
        n = int(SR * rng.uniform(0.06, 0.16))
        at, f, reps = rng.integers(0, len(birds) - n * 6), rng.uniform(2600, 4800), rng.integers(1, 5)
        k = np.arange(n) / SR
        chirp = np.sin(2 * np.pi * (f * k + rng.uniform(-6000, 9000) * k**2)) * np.hanning(n) * rng.uniform(0.15, 0.6)
        for r in range(reps):
            birds[at + r * int(n * 1.3):][:n] += chirp
    fire = 0.1 * band(noise(s), 80, 700, 1)
    for at in rng.integers(0, len(fire) - 900, 120):
        fire[at:at + 800] += band(noise(800 / SR), 900, 7000)[:800] * env(800, 0.0004, 0.002) * rng.uniform(0.2, 1.4)
    crowd = np.zeros(len(t))
    for _ in range(14):
        f = rng.uniform(240, 900)
        crowd += band(noise(s), f, f * 1.7) * np.clip(np.sin(2 * np.pi * rng.uniform(0.4, 1.6) * t + rng.uniform(0, 6)), 0, 1) * rng.uniform(0.3, 1)
    train = band(noise(s), 70, 420, 1) * 0.8
    for i in range(int(s / 0.62)):
        for d, g in ((0, 1), (0.15, 0.7)):
            j = int((i * 0.62 + d) * SR)
            k = band(noise(0.12), 160, 1700) * env(int(SR * 0.12), 0.002, 0.022) * 1.6 * g
            train[j:j + len(k)] += k[: len(train) - j]
    for name, x in dict(mar=sea, viento=wind, lluvia=rain, pajaros=birds, fuego=fire, gente=crowd, tren=train).items():
        sf.write(os.path.join(out, 'amb-' + name + '.wav'), x / np.abs(x).max() * 0.7, SR)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    effects(out)
    for name in SONGS:
        song(name, out)
    print(sorted(os.listdir(out)))
