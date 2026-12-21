"""Renders the background music (src/lib/music/theme.json) to assets/music/theme.wav for the phone app.
Follows the same rules as src/lib/music/arrange.ts. WAV (not AAC) so the loop has no gap. Run: python3 scripts/make-music.py"""
import json, math, os, random, struct, wave

ROOT = os.path.join(os.path.dirname(__file__), '..')
import sys
NAME = sys.argv[1] if len(sys.argv) > 1 else 'theme'  # theme or ny
theme = json.load(open(os.path.join(ROOT, 'src', 'lib', 'music', NAME + '.json')))
BELLS = bool(theme.get('bells'))
RATE = 22050
STEP = 60 / theme['bpm'] / 2
NAMES = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
midi = lambda n: 12 * (int(n[-1]) + 1) + NAMES[n[0]] + (1 if n[1] == '#' else 0)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = dict(C=(48, [0, 4, 7]), Am=(45, [0, 3, 7]), F=(41, [0, 4, 7]), G=(43, [0, 4, 7]), Dm=(50, [0, 3, 7]), Em=(40, [0, 3, 7]))

notes = []
mel = [x for x in theme['melody'].split() if x != '|']
for i, tok in enumerate(mel):
    if tok in '-.':
        continue
    n = 1
    while i + n < len(mel) and mel[i + n] == '-':
        n += 1
    notes.append(dict(t=i * STEP, d=n * STEP * 0.95, f=hz(midi(tok)), to=None, wave='sine' if BELLS else 'triangle', v=0.2 if BELLS else 0.16))
    if BELLS:
        notes.append(dict(t=i * STEP, d=0.3, f=hz(midi(tok) + 12), to=None, wave='sine', v=0.05))
for bar, name in enumerate(theme['chords']):
    root, tones = CHORDS[name]
    t0 = bar * 8 * STEP
    notes.append(dict(t=t0, d=3 * STEP, f=hz(root), to=None, wave='triangle', v=0.22))
    notes.append(dict(t=t0 + 4 * STEP, d=3 * STEP, f=hz(root + 7), to=None, wave='triangle', v=0.2))
    for s, k in enumerate([0, 1, 2, 1, 0, 1, 2, 1]):
        notes.append(dict(t=t0 + s * STEP, d=0.13, f=hz(root + 12 + tones[k] + (12 if root < 45 else 0)), to=None, wave='triangle' if BELLS else 'square', v=0.05 if BELLS else 0.028))
    for s in (0, 4):
        notes.append(dict(t=t0 + s * STEP, d=0.12, f=140, to=45, wave='sine', v=0.3))
    if not BELLS:
        for s in (1, 3, 5, 7):
            notes.append(dict(t=t0 + s * STEP, d=0.03, f=0, to=None, wave='noise', v=0.025))
    else:
        for s in range(8):
            strong = s in (2, 6)
            notes.append(dict(t=t0 + s * STEP, d=0.07 if strong else 0.03, f=0, to=None, wave='noise', v=0.04 if strong else 0.016))
            if s % 2:
                notes.append(dict(t=t0 + s * STEP, d=0.05, f=2637 if s % 4 == 1 else 3136, to=None, wave='sine', v=0.015))

LOOP = len(theme['chords']) * 8 * STEP
N = int(LOOP * RATE)
buf = [0.0] * N
random.seed(1)
for n in notes:
    a, length = int(n['t'] * RATE), int((n['d'] + 0.02) * RATE)
    ph = 0.0
    for j in range(length):
        tt = j / RATE
        if tt < 0.01:
            env = n['v'] * tt / 0.01
        else:
            env = n['v'] * math.exp(math.log(0.0001 / n['v']) * min(1, (tt - 0.01) / max(n['d'] - 0.01, 1e-3)))
        f = n['f'] if not n['to'] else n['f'] * (n['to'] / n['f']) ** min(1, tt / n['d'])
        ph += f / RATE
        x = ph % 1
        w = n['wave']
        s = (random.random() * 2 - 1) if w == 'noise' else math.sin(2 * math.pi * x) if w == 'sine' else (1 if x < 0.5 else -1) if w == 'square' else (4 * x - 1 if x < 0.5 else 3 - 4 * x)
        buf[(a + j) % N] += s * env  # wrap tails to the start so the loop is seamless
out = os.path.join(ROOT, 'assets', 'music')
os.makedirs(out, exist_ok=True)
tmp = os.path.join(out, NAME + '.wav')
with wave.open(tmp, 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
    w.writeframes(b''.join(struct.pack('<h', max(-32767, min(32767, int(v * 32767)))) for v in buf))
peak = max(abs(v) for v in buf)
print(NAME + '.wav', round(LOOP, 1), 's', os.path.getsize(tmp) // 1024, 'KB, peak', round(peak, 2))
