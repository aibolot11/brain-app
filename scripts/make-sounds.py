"""Renders the sounds of src/lib/soundSpecs.ts to WAV files in assets/sounds/ (phone app).
Keep the numbers here in step with soundSpecs.ts. Run: python3 scripts/make-sounds.py"""
import math, os, struct, wave

RATE = 22050
NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637, 3136, 3520, 4186]
T = lambda f, d, wave='triangle', v=0.35, to=None: dict(f=f, to=to, d=d, wave=wave, v=v)
SOUNDS = {
    'tap': [T(700, 0.04, 'sine', 0.25)],
    'ok': [T(660, 0.07), T(990, 0.11)],
    'bad': [T(220, 0.22, 'square', 0.12, to=130)],
    'start': [T(440, 0.08, v=0.3), T(880, 0.14, v=0.3)],
    'finish': [T(523, 0.1), T(659, 0.1), T(784, 0.22)],
    'record': [T(523, 0.09), T(659, 0.09), T(784, 0.09), T(1047, 0.32, v=0.4)],
}
for i, f in enumerate(NOTES):
    SOUNDS[f'note{i}'] = [T(f, 0.22, 'sine', 0.4)]

def osc(wave_, phase):
    x = phase % 1.0
    if wave_ == 'sine': return math.sin(2 * math.pi * x)
    if wave_ == 'square': return 1.0 if x < 0.5 else -1.0
    return 4 * abs(x - 0.5) - 1  # triangle

out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
os.makedirs(out, exist_ok=True)
for name, tones in SOUNDS.items():
    frames = []
    for t in tones:
        n = int(t['d'] * RATE); phase = 0.0
        for k in range(n):
            p = k / n
            f = t['f'] + ((t['to'] or t['f']) - t['f']) * p
            phase += f / RATE
            env = min(1.0, k / (0.005 * RATE)) * (1 - p) ** 2  # quick attack, smooth decay
            frames.append(int(32767 * t['v'] * env * osc(t['wave'], phase)))
    with wave.open(os.path.join(out, f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', s) for s in frames))
print('sounds:', len(SOUNDS))
