import sys, os, wave, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from timeline import build, KING_TIP, MATE_T

SR = 48000
N = SR * 30
rng = np.random.default_rng(7)
tl = build()
L = np.zeros(N); R = np.zeros(N)
dry = [L, R]


def add(buf, t, sig, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < 0:
        return
    s = sig[:N - i] * gain
    buf[0][i:i + len(s)] += s * (1 - max(0, pan))
    buf[1][i:i + len(s)] += s * (1 + min(0, pan))


def bandnoise(n, lo, hi):
    x = rng.standard_normal(n)
    F = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    F *= ((f > lo) & (f < hi)) * 1.0
    return np.fft.irfft(F, n)


def thock(mass, hard=1.0):
    n = int(.35 * SR); t = np.arange(n) / SR
    body = sum(a * np.sin(2 * np.pi * f * (1 + .02 * np.exp(-t * 40)) * t) * np.exp(-t * d)
               for f, a, d in ((150 / mass ** .5, 1, 28), (310 / mass ** .5, .6, 35), (620, .25, 50)))
    click = bandnoise(n, 900, 3200) * np.exp(-t * 130) * .8 * hard
    return (body + click) * .5 * mass


def bell(f, dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.6), (2.76, .35, 4), (5.4, .12, 7))) * .35


def pluck(f, dur=1.4, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((1 / k ** (1.1 + .3 / bright)) * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.2 + k * 1.3)) for k in range(1, 8))
    s *= np.minimum(1, t * 400)
    return s


def mid(n):
    return 440 * 2 ** ((n - 69) / 12)


# ---- piece sounds
for e in tl['events']:
    k, t, ms = e['kind'], e['t'], e['mass']
    pan = 0.0
    if k == 'move':
        add(dry, t, thock(ms), .5)
    elif k == 'capture':
        add(dry, t, thock(ms * 1.5, 1.4), .75); add(dry, t + .02, thock(ms * 1.1, 1.0), .35)
    elif k == 'check':
        add(dry, t, thock(ms * 1.4, 1.3), .7); add(dry, t + .01, bell(mid(86)), .35 if True else 0)
    elif k == 'mate':
        add(dry, t, thock(1.9, 1.6), 1.1)
    elif k == 'tray':
        add(dry, t, thock(ms * .8, 1.3), .4); add(dry, t + .11, thock(ms * .6, 1.0), .2)
# captured piece bell for checks that were also captures
for m in tl['moves']:
    if m['check'] and m['capture']:
        add(dry, m['e'] + .01, thock(1.3, 1.4), .5)
# felt slide whisper
bed = bandnoise(N, 300, 2200)
env = np.zeros(N)
for a, b, ms in tl['glides']:
    i0, i1 = int(a * SR), int(b * SR)
    x = np.linspace(0, 1, i1 - i0)
    env[i0:i1] = np.maximum(env[i0:i1], np.sin(np.pi * x) ** 2 * .05 * ms)
slide = bed * env
L += slide * .9; R += slide * .9
# king: shiver, tip, bounces
for i in range(8):
    add(dry, 25.08 + i * .065, thock(.35, .8), .18 * (1 - i / 9), pan=-.1)
t1 = KING_TIP[1]
add(dry, t1, thock(1.8, 1.4), 1.0)
for dt, g in ((.28, .5), (.5, .28), (.66, .15), (.78, .08)):
    add(dry, t1 + dt, thock(1.2, 1.0), g)
add(dry, t1 - .05, bandnoise(int(.5 * SR), 200, 900) * np.hanning(int(.5 * SR)) * .08, 1.0)

# ---- music (D minor, 96 bpm, bar = 2.5 s, mate on bar 10 downbeat)
BAR = 2.5; BEAT = BAR / 4
chords = [(50, [57, 62, 65, 69]), (46, [58, 62, 65, 70]), (43, [55, 58, 62, 67]), (45, [57, 61, 64, 69]),
          (50, [57, 62, 65, 69]), (46, [58, 62, 65, 70]), (43, [55, 58, 62, 67]), (45, [57, 61, 64, 69]),
          (46, [58, 62, 65, 70]), (45, [57, 61, 64, 67]), (50, [57, 62, 65, 74]), (50, [57, 62, 66, 74])]
mus = [np.zeros(N), np.zeros(N)]
for b, (root, ch) in enumerate(chords):
    t0 = b * BAR
    inten = min(1, .25 + .09 * b)
    # arpeggio: eighths, sixteenths late
    step = BEAT / 2 if b < 6 else BEAT / 4
    steps = int(BAR / step)
    if b >= 10:
        steps = 0
    for s in range(steps):
        note = ch[[0, 1, 2, 3, 2, 1][s % 6]] + (12 if (b >= 7 and s % 4 == 3) else 0)
        add(mus, t0 + s * step, pluck(mid(note), 1.2), .09 * inten * (1 if s % 4 else 1.25), pan=((s % 4) - 1.5) * .15)
    # bass
    nb = int(BAR * 1.2 * SR); tt = np.arange(nb) / SR
    bass = (np.sin(2 * np.pi * mid(root) * tt) + .4 * np.sin(4 * np.pi * mid(root) * tt)) * np.minimum(1, tt * 8) * np.exp(-tt * .6)
    if b >= 1:
        add(mus, t0, bass, .22 * (inten + .3))
    # pad swell
    if b >= 2:
        nd = int((BAR + .6) * SR); tt = np.arange(nd) / SR
        sw = np.sin(np.pi * np.minimum(1, tt / (BAR + .6)) ** .7) ** 1.5 if b < 10 else np.exp(-(tt) * (.35 if b == 10 else .9)) * np.minimum(1, tt * 20)
        pad = 0
        for n_ in ch:
            for dt in (-.004, .004):
                pad = pad + np.sin(2 * np.pi * mid(n_ - 12 if b >= 6 else n_) * (1 + dt) * tt) + .3 * np.sin(4 * np.pi * mid(n_) * (1 + dt) * tt)
        add(mus, t0, pad * sw, .035 * (inten + .3))
# heartbeat pulse bars 6-10
for b in range(6, 10):
    for q in range(4 if b < 8 else 8):
        tq = b * BAR + q * (BEAT if b < 8 else BEAT / 2)
        n = int(.3 * SR); tt = np.arange(n) / SR
        kick = np.sin(2 * np.pi * (55 + 40 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 12)
        add(mus, tq, kick, .28 + .06 * (b - 6))
# riser 20 -> 24.85
t_a, t_b = 20.0, MATE_T - .12
n = int((t_b - t_a) * SR); tt = np.arange(n) / SR; x = tt / (t_b - t_a)
fr = 220 * 2 ** (x * 3.3)
ph = 2 * np.pi * np.cumsum(fr) / SR
riser = (np.sin(ph) + .5 * np.sin(ph * 1.5)) * x ** 2 * .05
nz = bandnoise(n, 2500, 9000) * x ** 3 * .1
add(mus, t_a, riser + nz, 1.0)
# duck right before the downbeat, then the climax chord
duck = np.ones(N)
i0, i1 = int((MATE_T - .12) * SR), int(MATE_T * SR)
duck[i0:i1] = np.linspace(1, 0, i1 - i0) ** 2
mus = [m * duck for m in mus]
nb = int(5 * SR); tt = np.arange(nb) / SR
boom = np.sin(2 * np.pi * (45 + 80 * np.exp(-tt * 6)) * tt) * np.exp(-tt * 1.1)
add(mus, MATE_T, boom, .9)
for n_ in (38, 50, 57, 62, 65, 69, 74):
    add(mus, MATE_T, pluck(mid(n_), 4.5, .6), .13)
# resolving D major chord (picardie) with slow bloom
nf = int(5 * SR); tt = np.arange(nf) / SR
fin = sum(np.sin(2 * np.pi * mid(n_) * tt) * 1.0 for n_ in (50, 57, 62, 66, 69, 74)) * np.minimum(1, tt * .8) * np.exp(-tt * .35)
add(mus, 27.2, fin, .035)
add(mus, 27.5, pluck(mid(74), 3, .6), .09); add(mus, 27.5, pluck(mid(66), 3, .6), .07); add(mus, 27.5, pluck(mid(62), 3, .6), .07)
fadeo = np.ones(N); i0 = int(28.3 * SR)
fadeo[i0:] = np.linspace(1, 0, N - i0) ** 1.5
mus = [m * fadeo for m in mus]

# ---- reverb (synthetic IR) on music + a little on pieces
def reverb(x, sec=1.9):
    n = int(sec * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-tt * 3.4) * (1 - np.exp(-tt * 60))
    F = np.fft.rfft(x, N + n); H = np.fft.rfft(ir, N + n)
    return np.fft.irfft(F * H, N + n)[:N] * .04


out = []
for ch in range(2):
    d = dry[ch]; m = mus[ch]
    wet = reverb(m + d * .5, 1.9 if ch == 0 else 2.1)
    out.append(d + m + wet)
mix = np.stack(out, 1)
mix = np.tanh(mix * 1.1) / 1.1
mix[int(29.7 * SR):] *= np.linspace(1, 0, N - int(29.7 * SR))[:, None]
mix /= np.abs(mix).max() / .8
pcm = (mix * 32767).astype('<i2')
with wave.open(os.path.join(HERE, 'audio.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('audio done')
