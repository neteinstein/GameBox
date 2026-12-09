"""Synthesizes the launch video's soundtrack into work/music.wav.

120 BPM in C major, so a beat is 0.5 s and a bar is 2 s. The hook sits on F then G with no drums; the drop at
3.0 s lands on C and the bars run C G Am F from there, ending on C at 21 s. Drums, bass, chords and every sound
effect sit on that one grid, counted from the first frame, and the effects are tuned to the key.

    uv run --with numpy python docs/brag/music.py
"""
import os
import wave

import numpy as np

SR = 48000
DUR = 24.0
BEAT = 0.5
N = int(SR * DUR)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "work", "music.wav")
rng = np.random.default_rng(7)

dry = np.zeros((N, 2))
wet = np.zeros((N, 2))  # reverb send


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def place(buf, t, sig, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if i >= N:
        return
    sig = sig[: N - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i : i + len(sig), 0] += sig * l * 1.414
    buf[i : i + len(sig), 1] += sig * r * 1.414


def both(t, sig, pan=0.0, gain=1.0, send=0.6):
    place(dry, t, sig, pan, gain)
    place(wet, t, sig, pan, gain * send)


def tt(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def kick():
    t = tt(0.4)
    f = 48 + 80 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 8) + 0.12 * np.sin(ph * 2) * np.exp(-t * 40)


def hat(d=0.05):
    t = tt(d)
    n = rng.standard_normal(len(t))
    n = lowpass(np.diff(n, prepend=0), 9000)
    return n * np.exp(-t * 90) * 0.5


def clap():
    t = tt(0.25)
    n = rng.standard_normal(len(t))
    n = lowpass(np.diff(n, prepend=0), 3200)
    env = np.exp(-t * 18) + 0.6 * np.exp(-((t - 0.012) ** 2) / 2e-6)
    return n * env


def marimba(m, d=0.5, bright=1.0):
    """A wooden mallet: fundamental plus the 4th and 10th partials, which decay fast."""
    t = tt(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 7)
    s += 0.35 * bright * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)
    s += 0.12 * bright * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t * 60)
    return s * np.minimum(1, t * 600)


def pluck(m, d=0.6, bright=1.0):
    t = tt(d)
    f = hz(m)
    s = sum((0.6**k) * np.sin(2 * np.pi * f * (k + 1) * t) * np.exp(-t * (6 + 5 * k * bright)) for k in range(5))
    return s * np.minimum(1, t * 400)


def bell(m, d=1.5):
    t = tt(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    s += 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)
    return s * np.minimum(1, t * 800)


def bass(m, d):
    t = tt(d)
    f = hz(m)
    s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 6))
    env = np.minimum(1, t * 200) * np.exp(-t * 3) * np.minimum(1, (d - t) * 60)
    return lowpass(s * env, 650)


def pad(notes, d):
    t = tt(d)
    s = np.zeros(len(t))
    for m in notes:
        for det in (-0.08, 0.08):
            f = hz(m + det)
            s += sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 5))
    env = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.3)
    return lowpass(s * env, 1500) / len(notes)


def whoosh(d=0.5, cutoff=2500):
    t = tt(d)
    n = rng.standard_normal(len(t))
    env = (t / d) ** 2.5
    return lowpass(np.diff(n, prepend=0), cutoff) * env * 0.6


def swish(d=1.0):
    t = tt(d)
    n = rng.standard_normal(len(t))
    env = np.sin(np.pi * t / d) ** 2
    return lowpass(np.diff(n, prepend=0), 1800) * env * 0.4


def rattle():
    """A die rolling: a few quick wooden knocks."""
    out = np.zeros(int(0.3 * SR))
    for k, (dt, m) in enumerate(((0.0, 79), (0.06, 76), (0.11, 81), (0.15, 74))):
        s = marimba(m, 0.12, 2.0) * (0.9 - k * 0.15)
        i = int(dt * SR)
        out[i : i + len(s)] += s[: len(out) - i]
    return out


C, G, AM, F = [60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]
ROOT = {id(C): 36, id(G): 43, id(AM): 45, id(F): 41}
# (start, chord) for each bar from the drop; the hook before it is F then G.
BARS = [(3, C), (5, G), (7, AM), (9, F), (11, C), (13, G), (15, AM), (17, F), (19, G), (21, C)]
PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93]  # C major pentatonic, rising


def chord_at(t):
    if t < 1.0:
        return F
    if t < 3.0:
        return G
    return [c for s, c in BARS if s <= t][-1]


# Pads: soft under the hook, then one chord per bar.
both(0.0, pad(F, 1.1), gain=0.09)
both(1.0, pad(G, 2.1), gain=0.10)
for s, c in BARS:
    d = min(2.0, DUR - s) if s < 21 else DUR - s
    both(s, pad(c, d), gain=0.07 if s < 21 else 0.09, send=0.5)

# Hook: each emoji pops with a marimba note, rising (pops at 0.5 + i/4 s). A riser into the drop.
for i in range(10):
    t = 0.5 + i * 0.25
    both(t, marimba(PENTA[i], 0.5), pan=((i * 37) % 9 - 4) / 6, gain=0.16, send=0.5)
both(2.0, whoosh(1.0), gain=0.22)

# The drop at 3.0: kick, a bell for the icon popping, a soft noise burst.
both(3.0, bell(84, 2.0), gain=0.10)
both(3.0, bell(79, 2.0), gain=0.07)
both(3.0, lowpass(rng.standard_normal(int(0.8 * SR)), 3000) * np.exp(-tt(0.8) * 6), gain=0.08, send=1.0)

# Groove from the drop (3.0 s) to the outro (20.5 s); the outro keeps half-time kicks to 21 s.
for b in range(6, 44):
    t = b * BEAT
    c = chord_at(t)
    root = ROOT[id(c)]
    outro = t >= 20.5
    if not outro or (t <= 21.0 and b % 2 == 0):
        place(dry, t, kick(), gain=0.5)
    if not outro:
        place(dry, t + BEAT / 2, hat(), pan=0.3, gain=0.09)
        if t >= 6.5:
            place(dry, t + BEAT * 0.75, hat(0.03), pan=-0.3, gain=0.035)
        if t >= 6.5 and b % 2 == 1:
            both(t, clap(), gain=0.09, send=0.6)
        place(dry, t, bass(root, 0.22), gain=0.3)
        place(dry, t + BEAT / 2, bass(root + 12, 0.2), gain=0.16)
        if b % 2 == 0:
            for m in c:
                both(t + BEAT / 2, pluck(m + 12, 0.3, 2.0), pan=-0.2, gain=0.04, send=1.0)

# Cuts: a short whoosh that peaks on each cut.
for cut in (6.5, 12.5, 17.5, 20.5):
    both(cut - 0.5, whoosh(0.5), gain=0.14)

# UI taps: soft wooden blips in key.
for t, m in ((6.5, 84), (7.75, 88), (12.75, 84), (14.0, 91)):
    both(t, marimba(m, 0.25, 1.5), gain=0.09, send=0.4)
both(8.25, swish(1.0), gain=0.12)  # scrolling the results
both(13.5, swish(0.45), gain=0.1)
both(9.5, rattle(), gain=0.14, send=0.4)  # Surprise me rolls the die
both(9.75, bell(88, 1.0), gain=0.06)
# Materials ticked off: a rising note each.
for i, m in enumerate((76, 79, 81, 84)):
    both(10.5 + i * 0.5, marimba(m, 0.4, 1.2), gain=0.12, send=0.5)
# MathClash: blue answers high, red answers low, on 8th notes; the combo at 16.0 sparkles.
both(14.75, bell(79, 0.8), gain=0.06)
for i in range(7):
    t = 15.0 + i * 0.25
    blue = i % 2 == 0
    both(t, marimba(88 if blue else 81, 0.25, 1.4), pan=0.25 if blue else -0.25, gain=0.1, send=0.4)
for k, m in enumerate((84, 88, 91, 96)):
    both(16.0 + k * 0.0625, bell(m, 0.6), gain=0.035)
# Everywhere: the devices land one by one.
for i, m in enumerate((72, 76, 79)):
    both(17.5 + i * 0.25, marimba(m, 0.4, 0.8), gain=0.08, send=0.6)
# Outro: icon pop and the final ringing C chord.
both(20.5, bell(84, 1.5), gain=0.09)
for m in (48, 60, 64, 67, 72, 76):
    both(21.0, pluck(m, 3.0, 0.4), gain=0.07, send=1.0)
both(21.0, bass(36, 2.5), gain=0.25)

# Reverb: convolve the send with a decaying stereo noise tail.
ir_t = tt(1.4)
for ch in range(2):
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 4.0)
    ir = lowpass(ir, 5000)
    ir /= np.sqrt(np.sum(ir**2))
    L = 1 << int(np.ceil(np.log2(N + len(ir))))
    rev = np.fft.irfft(np.fft.rfft(wet[:, ch], L) * np.fft.rfft(ir, L), L)[:N]
    dry[:, ch] += rev * 0.35

mix = dry
mix *= np.minimum(1, (DUR - np.arange(N) / SR) / 1.0)[:, None]  # fade the last second
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix *= 0.89 / np.max(np.abs(mix))  # -1 dBFS peak

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("wrote", OUT)
