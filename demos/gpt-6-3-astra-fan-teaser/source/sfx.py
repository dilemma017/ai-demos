"""Offline SFX synth for the Astra teaser. Timing comes from hits.json (exported from HITS in render.html)."""
import json, numpy as np, wave
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 11.0; N = int(SR * DUR)
J = json.load(open('hits.json')); HT = {k: v['t'] for k, v in J['HITS'].items()}
rng = np.random.default_rng(6303)
L = np.zeros(N); R = np.zeros(N)

def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def add(t, l, r=None, gain=1.0):
    i = int(round(t * SR)); r = l if r is None else r
    n = min(len(l), N - i)
    if n > 0: L[i:i + n] += l[:n] * gain; R[i:i + n] += r[:n] * gain

def boom(scale):
    d = 1.6 * scale; n = int(d * SR); t = np.arange(n) / SR
    f = 32 + 48 * np.exp(-t / 0.12)                       # pitch drop 80 → 32 Hz
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = (1 - np.exp(-t / 0.004)) * np.exp(-t / (0.55 * scale))
    sub = np.sin(ph) * env
    body = lp(rng.standard_normal(n), 180) * np.exp(-t / 0.18) * 0.9
    x = np.tanh((sub + body) * 1.4)
    # air hit: bright noise transient, decorrelated L/R
    na = int(0.5 * SR); ta = np.arange(na) / SR; ea = (1 - np.exp(-ta / 0.002)) * np.exp(-ta / (0.09 * scale))
    al = bp(rng.standard_normal(na), 1500, 9000) * ea; ar = bp(rng.standard_normal(na), 1500, 9000) * ea
    l = x.copy(); r = x.copy(); l[:na] += al * 0.55; r[:na] += ar * 0.55
    return l, r

def thump(level, f0=55, dec=0.22):
    n = int(0.6 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(f0 + 25 * np.exp(-t / 0.05)) / SR) * (1 - np.exp(-t / 0.006)) * np.exp(-t / dec)
    return x * level

def key(level, seed):
    g = np.random.default_rng(seed); n = int(0.05 * SR); t = np.arange(n) / SR
    click = hp(g.standard_normal(n), 2500) * np.exp(-t / 0.0035)
    body = bp(g.standard_normal(n), 900 + 500 * g.random(), 2600, 2) * np.exp(-t / 0.012) * 0.5
    x = (click + body) * level * (0.8 + 0.4 * g.random())
    pan = 0.5 + (g.random() - 0.5) * 0.4
    return x * np.sqrt(1 - pan) * 0.9, x * np.sqrt(pan) * 0.9

def air(level, dec, lo=800, hi=7000, att=0.003, length=1.0):
    n = int(length * SR); t = np.arange(n) / SR; e = (1 - np.exp(-t / att)) * np.exp(-t / dec)
    return bp(rng.standard_normal(n), lo, hi) * e * level, bp(rng.standard_normal(n), lo, hi) * e * level

# ---- big hits (9.32 largest) ----
for k, sc, g in [('big1', 0.95, 0.92), ('big2', 0.9, 0.85), ('big3', 1.15, 1.0)]:
    l, r = boom(sc); add(HT[k], l, r, g)
# ---- flash 1: light air-hit + small thump ----
l, r = air(0.35, 0.10); add(HT['flash1'], l, r); add(HT['flash1'], thump(0.25, 60, 0.15))
# ---- soft pulses ----
for k in ('pulse1', 'pulse2'):
    add(HT[k], thump(0.28, 48, 0.25)); l, r = air(0.08, 0.15, 300, 2500, 0.02); add(HT[k], l, r)
# ---- riser / whoosh 3.44 → 3.80 (ends exactly on the hit) ----
t0, t1 = HT['riser'], HT['big2']; n = int((t1 - t0) * SR); t = np.arange(n) / SR; p = t / (t1 - t0)
out = np.zeros((2, n))
for ch in range(2):
    src = rng.standard_normal(n); blk = 480
    for b in range(0, n, blk):
        pc = p[min(b + blk // 2, n - 1)]; lo = 200 + 2200 * pc ** 1.6; hi = lo * 3.2
        seg = bp(src[max(0, b - 2048):b + blk], lo, min(hi, 20000))[-(min(blk, n - b)):]
        out[ch, b:b + blk] = seg
env = (p ** 2.2) * (1 - np.exp(-(1 - p) * SR / 400 + 1e-9))
add(t0, out[0] * env * 0.75, out[1] * env * 0.75)
# ---- key ticks ----
s = 0
for f in J['INTRO_KEY_FRAMES']: s += 1; l, r = key(0.18, 100 + s); add(f / 30, l, r)
for i, f in enumerate(J['TAG_KEY_FRAMES']): s += 1; l, r = key(0.24 if i == 0 else 0.16, 200 + s); add(f / 30, l, r)
for tt in J['PROMPT_KEY_TIMES']: s += 1; l, r = key(0.17, 300 + s); add(tt, l, r)
l, r = key(0.26, 999); add(HT['tick2'], l, r)
# ---- tiny / soft accents ----
l, r = air(0.06, 0.05, 4000, 12000); add(HT['tiny'], l, r)
l, r = air(0.12, 0.12, 600, 3500, 0.01); add(HT['soft'], l, r); add(HT['soft'], thump(0.08, 120, 0.08))
# ---- send: soft click ----
l, r = key(0.30, 4242); add(HT["send"], l, r); add(HT["send"], thump(0.07, 90, 0.07))
l, r = air(0.05, 0.12, 1500, 8000); add(HT["send"], l, r)
# ---- sunrise: airy shimmer ----
n = int(1.8 * SR); t = np.arange(n) / SR
e = (1 - np.exp(-t / 0.05)) * np.exp(-t / 0.65)
mod = 0.6 + 0.4 * np.sin(2 * np.pi * 7.3 * t + rng.random() * 6) * np.sin(2 * np.pi * 3.1 * t)
add(HT['sunrise'], bp(rng.standard_normal(n), 4500, 13000) * e * mod * 0.32, bp(rng.standard_normal(n), 4500, 13000) * e * mod[::-1] * 0.32)
l, r = air(0.10, 0.5, 300, 1500, 0.04, 1.5); add(HT['sunrise'], l, r)
# ---- sparkles at the light waves ----
for k in ('wave1', 'wave2'):
    for j in range(14):
        tt = HT[k] + rng.random() * 0.16; m = int(0.03 * SR); ts = np.arange(m) / SR
        g = hp(rng.standard_normal(m), 6000) * np.exp(-ts / 0.006) * (0.10 + 0.08 * rng.random())
        pan = rng.random(); add(tt, g * np.sqrt(1 - pan), g * np.sqrt(pan))
# ---- tail fade 10.0 → 10.9, silence after for the loop ----
tt = np.arange(N) / SR; fade = np.clip((10.9 - tt) / 0.9, 0, 1) ** 2; fade[tt < 10.0] = 1
L *= fade; R *= fade
peak = max(np.abs(L).max(), np.abs(R).max()); g = 10 ** (-12 / 20) / peak
L *= g; R *= g
pk = 20 * np.log10(max(np.abs(L).max(), np.abs(R).max())); rms = 20 * np.log10(np.sqrt(np.mean(np.concatenate([L, R]) ** 2)))
pcm = (np.stack([L, R], 1) * 32767).round().astype('<i2')
with wave.open('sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(f'peak {pk:.2f} dBFS  rms {rms:.2f} dBFS')
