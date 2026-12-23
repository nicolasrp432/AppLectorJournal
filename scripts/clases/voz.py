"""Turns a new recording of one film into its voice track, timings and captions.

python3 scripts/clases/voz.py <slug> <recording.mp3> <words.json>

The recording reads the lines of constants/courseScripts.ts in order. words.json is the
transcript with times: [["Cuando", 0.12, 0.40], …]. A word is anything between spaces, and there
must be as many as in the spoken lines, so numbers are written the way they are said.
Writes voz/<slug>.opus, voz/palabras.json and constants/filmTimes.json."""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf

SR, LEAD, TAIL, GAP = 44100, 0.9, 3.0, 0.28
# Extra silence after a line, counted from zero: a moment to try it before the answer.
PAUSE = {
    'cuando-leer-sonaba': {3: 3.4}, 'de-la-palabra-a-la-idea': {3: 1.0}, 'bloques-demo': {1: 0.8, 2: 2.6},
    'atencion': {2: 2.2, 4: 2.4}, 'recuerdo': {1: 1.2, 2: 3.4, 3: 0.6}, 'para-que-lees': {6: 1.4},
    'vuelve-atras': {5: 1.2}, 'cambia-de-marcha': {5: 1.2}, 'voz-interior': {5: 1.0},
    'mundo-despertar': {4: 0.4}, 'ej-schulte': {0: 2.4}, 'ej-intruso': {0: 1.4, 1: 2.4},
    'mundo-conexiones': {1: 2.6}, 'ej-figuras': {0: 0.5, 1: 2.8}, 'ej-cambio-de-regla': {0: 2.0, 1: 1.4},
    'ej-punto-central': {0: 1.2}, 'ej-radar': {1: 1.6}, 'ej-pausa': {5: 6.0, 6: 0.8}, 'ej-ritmo': {0: 0.6},
    'ej-ritmo-y-detalle': {1: 2.8}, 'ej-comprension': {0: 2.4}, 'ej-bandeja': {0: 1.6, 4: 3.0},
    'ej-cadena': {0: 0.8, 7: 3.4}, 'ej-panaderia': {0: 0.8}, 'ej-ferry': {0: 1.6}, 'ej-butacas': {0: 0.8},
    'ej-tazas': {0: 1.2}, 'ej-azotea': {0: 1.4}, 'ej-traje': {1: 0.4},
}
here = Path(__file__).parent; root = here.parent.parent
slug, recording, transcript = sys.argv[1], sys.argv[2], json.loads(Path(sys.argv[3]).read_text())
spoken_file, times_file = here / 'voz/palabras.json', root / 'constants/filmTimes.json'
spoken, times = json.loads(spoken_file.read_text()), json.loads(times_file.read_text())

# Each line ends on its own last word, so the split only needs the number of words per line.
counts = [len(line) for line in spoken.get(slug, [])]
script = re.search(rf"\n  '?{re.escape(slug)}'?: \[\n(.*?)\n  \],", (root / 'constants/courseScripts.ts').read_text(), re.S).group(1)
if script.count('\n    [') + 1 != len(counts) or sum(counts) != len(transcript):
    # The script changed: take the lines from it instead.
    counts = [len(m.split()) for m in re.findall(r"\n    \['(.*?)'[,\]]", '\n' + script)]
assert sum(counts) == len(transcript), f'{sum(counts)} words in the script, {len(transcript)} in the recording'
words = iter(transcript); lines = [[next(words) for _ in range(n)] for n in counts]

with tempfile.TemporaryDirectory() as d:
    subprocess.run(['ffmpeg', '-v', 'error', '-i', recording, '-ac', '1', '-ar', str(SR), d + '/a.wav'], check=True); a, _ = sf.read(d + '/a.wav')
level = lambda t: np.sqrt(np.mean(a[max(0, int((t - .02) * SR)):int((t + .02) * SR)] ** 2) + 1e-12)
def quiet(lo, hi):  # the quietest instant between two lines
    ts = np.arange(lo, max(hi, lo + .02), .01); return float(ts[np.argmin([level(t) for t in ts])])
cuts = [0] + [quiet(a_[-1][2] - .05, b[0][1] + .05) for a_, b in zip(lines, lines[1:])] + [len(a) / SR]

out, pos, said = [np.zeros(int(LEAD * SR))], LEAD, []
for k, line in enumerate(lines):
    seg = a[int(cuts[k] * SR):int(cuts[k + 1] * SR)].copy(); f = int(.012 * SR)
    seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    said.append([[w, round(t0 - cuts[k] + pos, 2), round(t1 - cuts[k] + pos, 2)] for w, t0, t1 in line])
    gap = int((PAUSE.get(slug, {}).get(k, 0) + (GAP if k < len(lines) - 1 else TAIL)) * SR)
    out += [seg, np.zeros(gap)]; pos += (len(seg) + gap) / SR
voice = np.concatenate(out)
spoken[slug] = said; times[slug] = {'starts': [0] + [round(l[0][1] - .12, 2) for l in said[1:]], 'seconds': round(len(voice) / SR, 2)}
with tempfile.TemporaryDirectory() as d:
    sf.write(d + '/v.wav', voice, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/v.wav', '-c:a', 'libopus', '-b:a', '80k', here / f'voz/{slug}.opus'], check=True)
for path, data in ((spoken_file, spoken), (times_file, times)):
    path.write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in data.items()) + '\n}\n')
print(slug, times[slug])
