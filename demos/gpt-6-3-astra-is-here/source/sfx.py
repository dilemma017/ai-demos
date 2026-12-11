#!/usr/bin/env python3
"""sfx.py (v3) - sparse, soft SFX-only track from hits.json (beat grid + scene cuts + physics impacts).
usage: python3 sfx.py hits.json sfx.wav
48 kHz stereo, exactly 27.000 s, true peak <= -14 dBFS, no reverb. Deterministic (SEED from hits.json)."""
import sys, json, numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from scipy.io import wavfile

SR = 48000
hits = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'hits.json'))
OUT = sys.argv[2] if len(sys.argv) > 2 else 'sfx.wav'
DUR = hits['dur']; N = int(round(DUR * SR))
rng = np.random.default_rng(hits['seed'])
L = np.zeros(N); R = np.zeros(N)
db = lambda d: 10 ** (d / 20)

def tt(n): return np.arange(n) / SR
def env_ar(n, a=0.002, shape=4.0):
    t = tt(n); e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-shape * t / (n / SR)); return e / max(e.max(), 1e-9)
def norm(x, peak_db): m = np.abs(x).max(); return x / m * db(peak_db) if m > 0 else x
def bp(x, lo, hi, order=4): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def sweep(f0, f1, dur, expo=True):
    n = int(dur * SR); t = tt(n); f = f0 * (f1 / f0) ** (t / dur) if expo else np.linspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def place(x, t, pan=0.0, end_at=False):
    """add mono x at time t (or ending at t), equal-power pan in [-1,1]"""
    i = int(round(t * SR)) - (len(x) if end_at else 0)
    if i >= N: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:N - i]; a = (pan + 1) * np.pi / 4
    L[i:i + len(x)] += x * np.cos(a) * np.sqrt(2)   # centre = unity gain per channel
    R[i:i + len(x)] += x * np.sin(a) * np.sqrt(2)
def spread(): return float(rng.uniform(-0.15, 0.15))

# ---------------- voices ----------------
def air_tick():   n = int(.030 * SR); return norm(bp(rng.standard_normal(n), 1000, 5000) * env_ar(n, .002, 5), -34)
def tok(lvl=-30): n = int(.050 * SR); return norm(sweep(700, 420, .050) * env_ar(n, .0015, 5), lvl)
def thump(f, dur, lvl):
    n = int(dur * SR); t = tt(n); fr = f * (1 + 0.6 * np.exp(-t / .02)); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * env_ar(n, .003, 4.5); return norm(x, lvl)
def rustle(dur, lvl): n = int(dur * SR); return norm(hp(lp(rng.standard_normal(n), 7000), 900) * env_ar(n, .004, 4), lvl)
def rev_swell(dur, lvl0, lvl1):
    n = int(dur * SR); t = tt(n) / dur; x = bp(rng.standard_normal(n), 500, 7000, 2) * (t ** 2.2)
    x = x / np.abs(x).max(); g = db(lvl0 + (lvl1 - lvl0) * t); return x * g * (1 - np.exp(-(1 - t) * dur * SR / 300))
def sparkle(lvl, notes=(2637, 3136, 3951), gap=.04):
    out = np.zeros(int((gap * len(notes) + .09) * SR))
    for k, f in enumerate(notes):
        n = int(.07 * SR); x = np.sin(2 * np.pi * f * tt(n)) * env_ar(n, .001, 6); i = int(k * gap * SR); out[i:i + n] += x
    return norm(out, lvl)
def blip(f0, f1, dur, lvl): n = int(dur * SR); e = np.minimum(1, tt(n) / .01) * np.minimum(1, (dur - tt(n)) / .03); return norm(sweep(f0, f1, dur) * e, lvl)
def click(f, dur, lvl): n = int(dur * SR); return norm(bp(rng.standard_normal(n), f * .7, f * 1.4, 2) * env_ar(n, .0005, 7) + .5 * np.sin(2 * np.pi * f * tt(n)) * env_ar(n, .0005, 7), lvl)

ev = {}
for e in hits['events']: ev.setdefault(e['type'], []).append(e)
CLOSING = min(e['t'] for e in ev['closing_swell']) - 1e-6
DROP_T = {round(e['t'], 4) for e in ev.get('drop', [])}
BARRAGE_T = {round(e['t'], 4): e['step'] for e in ev.get('barrage_tok', [])}
def tok_p(step, lvl=-30):
    k = 2 ** (2 * step / 12); n = int(.050 * SR); return norm(sweep(700 * k, 420 * k, .050) * env_ar(n, .0015, 5), lvl)
def warm_swell(dur, lvl, a=.35, r=.7):
    n = int(dur * SR); t = tt(n); en = np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1) ** 1.5
    return norm((np.sin(2 * np.pi * 110 * t) + .7 * np.sin(2 * np.pi * 165 * t)) * en, lvl)

# cuts: soft air tick
for c in hits['cuts']: place(air_tick(), c['t'], spread())
# beats
for b in hits['beats']:
    t, lv = b['t'], b['lvl']; key = round(t, 4)
    if t > 26.4: continue                                        # 26.483: descending blip, then near silence
    if t >= CLOSING and key != round(CLOSING + 1e-6, 4): place(tok(-31), t, spread()); continue   # closing: only toks
    if key in BARRAGE_T: place(tok_p(BARRAGE_T[key]), t, spread()); (lv == 2) and place(thump(70, .12, -24), t); continue
    if lv == 1: place(tok(-30), t, spread())
    elif lv == 2: place(tok(-30), t, spread()); place(thump(70, .12, -24), t)
    else:
        place(rev_swell(.35, -40, -26), t, spread(), end_at=True)
        if key not in DROP_T: place(thump(60, .20, -20), t)
        place(rustle(.18, -23), t, spread())
# hook
for e in ev.get('hook_thock', []): place(thump(150, .08, -24), e['t'])
for e in ev.get('shhk', []): n = int(.11 * SR); place(norm(hp(rng.standard_normal(n), 2500) * env_ar(n, .02, 4), -31), e['t'], .1)
# galaxy birth: warm low swell + shimmer on each ring
for e in ev.get('galaxy_swell', []): place(warm_swell(e['t1'] - e['t'], -26, .4, .6), e['t'])
for e in ev.get('ring_shimmer', []): place(sparkle(-36, (3136, 3951, 4699), .035), e['t'] + .01, spread())
# Cosmic Cliffs: very quiet airy pad
for e in ev.get('pad', []):
    d = e['t1'] - e['t']; n = int(d * SR); t = tt(n); en = np.minimum(1, t / .5) * np.clip((d - t) / .5, 0, 1)
    x = bp(rng.standard_normal(n), 400, 2600, 2) * .6 + np.sin(2 * np.pi * 220 * t) * .3 + np.sin(2 * np.pi * 330 * t + 1) * .2
    place(norm(x * en, -34), e['t'], -.2)
# rain impacts (<= 3 per 40 ms already enforced), pitched ticks panned by x
for k in hits['impacts']:
    n = int(.010 * SR); lvl = -40 + 3 * np.clip((k['v'] - 200) / 900, 0, 1)
    x = norm(np.sin(2 * np.pi * k['pitch'] * tt(n)) * env_ar(n, .0005, 5), lvl); place(x, k['t'], float(np.clip((k['x'] - .5) * 1.6, -.8, .8)))
for e in ev.get('riser', []): place(rev_swell(e['t1'] - e['t'], -34, -26), e['t1'], 0, end_at=True)
# drop
for e in ev.get('drop', []):
    n = int(.35 * SR); t = tt(n); boom = np.sin(2 * np.pi * np.cumsum(45 * (1 + .5 * np.exp(-t / .03))) / SR) * env_ar(n, .004, 3.2)
    place(norm(boom, -16), e['t']); place(rustle(.25, -26), e['t'], spread()); place(sparkle(-30), e['t'] + .02, .2)
for e in ev.get('whomp', []): place(blip(200, 90, .20, -24), e['t'])
# digit drum, lock
for e in ev.get('drum_tick', []): place(click(2600, .008, -34), e['t'], .3)
for e in ev.get('blip_up', []): place(blip(300, 1200, .25, -30), e['t_end'], spread(), end_at=True)
for e in ev.get('lock', []): place(click(3000, .02, -22), e['t'], .1); place(thump(80, .09, -21), e['t'])
for e in ev.get('thoom', []): place(thump(55, .30, -25), e['t'] + .01)
for e in ev.get('tok', []): place(tok(-29), e['t'])
for e in ev.get('confetti_sparkle', []): place(sparkle(-34, (3520, 4186, 4699, 5274), .03), e['t'] + .03, spread())
for e in ev.get('closing_swell', []): place(warm_swell(1.2, -22), e['t'] - .05)
for e in ev.get('blip_down', []): place(blip(900, 280, .30, -32), e['t'])

# ---------------- master: true-peak limit to -14 dBFS, exact length, quiet end ----------------
st = np.stack([L, R], 1)
fade = int(.25 * SR); st[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
def true_peak(x): return max(np.abs(resample_poly(x[:, c], 4, 1)).max() for c in range(2))
thr = db(-14.4); tp = true_peak(st)
if tp > thr:   # gentle sample-domain limiter (5 ms lookahead, 80 ms release) on the few hot spots
    from scipy.ndimage import minimum_filter1d
    g = np.minimum(1, thr / np.maximum(np.abs(st).max(1), 1e-9)); g = minimum_filter1d(g, int(.005 * SR))
    rel = np.exp(-1 / (.08 * SR)); out = np.empty_like(g); cur = 1.0
    for i in range(len(g)): cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel; out[i] = cur
    st *= out[:, None]
    tp = true_peak(st)
    if tp > thr: st *= thr / tp
tp = true_peak(st)
assert st.shape[0] == N
wavfile.write(OUT, SR, (np.clip(st, -1, 1) * 32767).astype(np.int16))
print(f'{OUT}: {N/SR:.3f} s, true peak {20*np.log10(tp):.2f} dBFS, rms {20*np.log10(np.sqrt((st**2).mean())+1e-12):.1f} dBFS, impacts {len(hits["impacts"])}')
