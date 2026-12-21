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
S = lambda f, d, v=0.12, to=None: T(f, d, 'square', v, to)
SOUNDS.update({
    'move': [S(220, 0.05, to=330)],
    'capture': [S(160, 0.07, 0.16, to=90), S(440, 0.05, 0.1)],
    'check': [S(880, 0.07), S(660, 0.07), S(880, 0.1)],
    'win': [S(523, 0.09, .13), S(659, 0.09, .13), S(784, 0.09, .13), S(1047, 0.12, .13), S(784, 0.07, .13), S(1047, 0.3, .14)],
    'lose': [S(392, 0.15), S(330, 0.15), S(262, 0.15), S(196, 0.4, to=150)],
    'draw': [S(440, 0.12), S(440, 0.2)],
    'pet': [S(900, 0.06, .09, to=1400), S(1200, 0.08, .09, to=1700)],
    'levelup': [S(392, .07), S(523, .07), S(659, .07), S(784, .07), S(1047, .07), S(1319, .25)],
    'tick': [S(1760, 0.03, .07)],
    'select': [S(520, 0.035, .07)],
    'coin': [S(988, 0.05, .1), S(1319, 0.14, .1)],
    'whoosh': [T(260, 0.09, 'sine', 0.12, to=760)],
    'pop': [T(400, 0.06, 'sine', 0.3, to=1200)],
})
for i, f in enumerate(NOTES):
    SOUNDS[f'note{i}'] = [T(f, 0.22, 'sine', 0.4)]
# New Year bells (NY_SOUNDS in soundSpecs.ts)
B = lambda f, d, v=0.22: T(f, d, 'sine', v)
TR = lambda f, d, v=0.3: T(f, d, 'triangle', v)
SOUNDS.update({
    'ny_tap': [B(1568, 0.07, 0.16)],
    'ny_select': [B(2093, 0.06, 0.12)],
    'ny_ok': [B(1319, 0.08), B(1760, 0.18)],
    'ny_coin': [B(2637, .04, .12), B(3136, .04, .12), B(2637, .04, .12), B(3520, .16, .14)],
    'ny_start': [B(784, 0.08), B(1175, 0.08), B(1568, 0.2)],
    'ny_finish': [B(784, 0.1), B(1319, 0.1), B(1175, 0.1), B(1047, 0.3)],
    'ny_record': [B(1047, .08, .26), B(1319, .08, .26), B(1568, .08, .26), B(2093, .4, .3)],
    'ny_win': [TR(784, .1), TR(1047, .1), TR(1047, .1), TR(1175, .1), TR(1047, .1), TR(988, .1), TR(1047, .34, .32)],
    'ny_levelup': [B(1568, .06), B(1760, .06), B(2093, .06), B(2349, .06), B(2637, .06), B(3136, .35, .26)],
    'ny_pet': [T(1760, 0.08, 'sine', 0.16, to=2637), T(2349, 0.1, 'sine', 0.14, to=3136)],
})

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
