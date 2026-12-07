import numpy as np, json, os, wave, math, subprocess, re
HERE = os.path.dirname(os.path.abspath(__file__))
FFMPEG = 'ffmpeg'
sr = 48000
N = sr * 20
rng = np.random.default_rng(7)
E = json.load(open(os.path.join(HERE, 'events.json')))
foley = np.zeros((N, 2))
music = np.zeros((N, 2))


def noise(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / sr)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4) / np.sqrt(1 + (f / hi) ** 4)
    y = np.fft.irfft(X * g, n)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-12)


def add(buf, t0, sig, gain=1.0, pan=0.0):
    i0 = int(t0 * sr)
    if i0 >= N or i0 < 0:
        return
    n = min(len(sig), N - i0)
    a = (pan + 1) * math.pi / 4
    buf[i0:i0 + n, 0] += sig[:n] * gain * math.cos(a) * 1.414
    buf[i0:i0 + n, 1] += sig[:n] * gain * math.sin(a) * 1.414


def crackle(n, rate, decay=0.004):
    imp = (rng.random(n) < rate / sr) * rng.random(n) ** 2
    k = np.exp(-np.arange(int(decay * 6 * sr)) / (decay * sr))
    return np.convolve(imp, k)[:n]


def rustle(dur, hi=7500, rate=220):
    n = int(dur * sr)
    u = np.arange(n) / n
    macro = np.sin(np.pi * u ** 0.7) ** 1.5
    return (noise(n, 1500, hi) * (0.18 + 0.9 * crackle(n, rate)) + 0.1 * noise(n, 4000, 12000)) * macro


def snap(dur=0.09):
    n = int(dur * sr)
    t = np.arange(n) / sr
    return noise(n, 2500, 11000) * np.exp(-t / 0.018) * (0.5 + crackle(n, 900, 0.002))


GAIN = dict(fold=0.5, squash=0.55, petal=0.6, narrow=0.45, reverse=0.4, head=0.3, wing=0.5)
for kind, t0, t1 in E['ev']:
    g = GAIN[kind]
    for pan in (-0.35, 0.35):
        add(foley, t0, rustle(t1 - t0), g * 0.7, pan)
    add(foley, t0 + 0.82 * (t1 - t0), snap(), g * 0.9, rng.uniform(-0.2, 0.2))
for a, b in E['flips']:
    n = int((b - a) * sr); u = np.arange(n) / n
    add(foley, a, noise(n, 500, 4000) * np.sin(np.pi * u) ** 2, 0.22, 0.0)
    tt = np.arange(int(0.12 * sr)) / sr
    add(foley, b - 0.02, np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / 0.03), 0.25, 0.0)
    add(foley, b - 0.02, snap(0.06), 0.25, 0.0)
a, b = E['standup']
add(foley, a, rustle(b - a, 6000, 120), 0.2, 0.0)
for i, tf in enumerate(E['flaps']):
    n = int(0.2 * sr); u = np.arange(n) / n
    d = 1.0 / (1.0 + 0.55 * (tf - 10.0)) ** 1.6
    add(foley, tf, noise(n, 220, 2400) * np.sin(np.pi * u) ** 2, 0.55 * d, min(0.5, 0.05 * (tf - 10)))
    add(foley, tf, rustle(0.16, 9000, 300), 0.22 * d, 0.0)


def mf(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def pluck(m, vel=1.0, dur=3.5):
    f = mf(m); n = int(dur * sr); t = np.arange(n) / sr
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t / 1.3) + 0.32 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.6)
         + 0.1 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.3))
    return s * np.minimum(1, t / 0.006) * vel


def pad(ms, dur, att=1.6, rel=2.6):
    n = int((dur + rel) * sr); t = np.arange(n) / sr
    env = np.minimum(1, t / att) ** 2 * np.where(t < dur, 1.0, np.maximum(0, 1 - (t - dur) / rel) ** 2)
    out = np.zeros((n, 2))
    for m in ms:
        f = mf(m)
        for ch, det in ((0, -0.0016), (1, 0.0016)):
            ph = rng.uniform(0, 6.28)
            out[:, ch] += np.sin(2 * np.pi * f * (1 + det) * t + ph) + 0.18 * np.sin(4 * np.pi * f * (1 + det) * t + ph)
    return out * env[:, None] * (1 + 0.08 * np.sin(2 * np.pi * 0.23 * t))[:, None] / len(ms)


CH = [(0.0, 5.0, [47, 54, 57, 62]), (5.0, 10.0, [43, 50, 54, 59]), (10.0, 15.0, [38, 50, 57, 64, 66]),
      (15.0, 17.5, [45, 52, 57, 59, 64]), (17.5, 20.0, [38, 45, 50, 54, 57, 62])]
for a, b, ms in CH:
    p = pad(ms, b - a)
    i0 = int(a * sr); n = min(len(p), N - i0)
    music[i0:i0 + n] += 0.5 * p[:n]
NOTES = [(0.5, 78, .6), (1.5, 74, .5), (2.5, 71, .5), (3.5, 69, .5), (4.25, 71, .45), (5.0, 74, .6), (6.0, 71, .5),
         (7.0, 78, .55), (8.0, 76, .55), (9.0, 74, .6), (9.5, 76, .65), (10.0, 78, .9), (10.0, 81, .7), (10.0, 62, .7),
         (10.5, 81, .6), (11.0, 86, .7), (11.5, 81, .55), (12.0, 78, .6), (12.5, 76, .5), (13.0, 78, .6), (13.5, 81, .6),
         (14.0, 83, .65), (14.5, 81, .55), (15.0, 76, .6), (15.0, 69, .5), (15.5, 71, .45), (16.0, 76, .5), (16.5, 81, .55),
         (17.0, 76, .5), (17.5, 74, .7), (17.5, 78, .6), (17.5, 62, .6), (18.25, 69, .4), (19.0, 74, .35)]
for t0, m, v in NOTES:
    add(music, t0, pluck(m, v), 0.2, rng.uniform(-0.3, 0.3))


def fftconv(x, h):
    n = len(x) + len(h) - 1
    nf = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[:len(x)]


m_ir = int(2.6 * sr); ti = np.arange(m_ir) / sr
wetm = np.zeros((N, 2)); wetf = np.zeros((N, 2))
for ch in range(2):
    ir = noise(m_ir, 200, 6000) * np.exp(-ti / 0.7)
    ir /= np.sqrt(np.sum(ir ** 2))
    wetm[:, ch] = fftconv(music[:, ch], ir)
    wetf[:, ch] = fftconv(foley[:, ch], ir)
mix = 0.75 * music + 0.5 * wetm + 0.6 * foley + 0.12 * wetf
t = np.arange(N) / sr
env = np.minimum(1, t / 0.15) * np.where(t < 18.7, 1.0, 0.5 * (1 + np.cos(np.pi * np.clip((t - 18.7) / 1.3, 0, 1))))
mix *= env[:, None]
mix *= 0.5 / np.abs(mix).max()


def save(x, path):
    w = wave.open(path, 'wb')
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    w.close()


out = os.path.join(HERE, 'crane_audio.wav')
save(mix, out)
lufs = None
try:
    r = subprocess.run([FFMPEG, '-hide_banner', '-nostats', '-i', out, '-af', 'ebur128', '-f', 'null', '-'],
                       capture_output=True, text=True)
    lufs = float(re.findall(r'I:\s*(-?[\d.]+)\s*LUFS', r.stderr)[-1])
except Exception as e:
    print('measure failed', e)
if lufs is not None:
    g = 10 ** ((-24.0 - lufs) / 20)
    g = min(g, 0.95 / np.abs(mix).max())
    save(mix * g, out)
    print('measured', lufs, 'LUFS, gain', round(20 * math.log10(g), 2), 'dB -> target -24')
print('audio saved', out)
