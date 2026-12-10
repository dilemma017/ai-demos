"""Adds the soft rising air swell (0.20 → 1.23 s, peak ≈ -18 dBFS) to the unchanged SFX track.
usage: python3 add_swell.py sfx.wav sfx_v2.wav"""
import sys, wave, numpy as np
from scipy.signal import butter, sosfilt
src, dst = sys.argv[1], sys.argv[2]
w = wave.open(src); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(float) / 32767
rng = np.random.default_rng(1203)
t0, t1 = 0.20, 1.23; n = int((t1 - t0) * sr) + int(0.06 * sr); t = np.arange(n) / sr; p = np.clip(t / (t1 - t0), 0, 1)
out = np.zeros((n, 2))
for ch in range(2):
    s = rng.standard_normal(n); blk = 480; y = np.zeros(n)
    for b in range(0, n, blk):
        pc = p[min(b + blk // 2, n - 1)]; lo = 250 + 1800 * pc ** 1.5; hi = min(lo * 3.0, 18000)
        sos = butter(2, [lo, hi], 'bandpass', fs=sr, output='sos'); seg = sosfilt(sos, s[max(0, b - 2048):b + blk]); y[b:b + blk] = seg[-min(blk, n - b):]
    out[:, ch] = y
env = p ** 2.0 * np.where(t <= (t1 - t0), 1.0, np.exp(-(t - (t1 - t0)) / 0.012))   # rises to the flash, quick release
sw = out * env[:, None]; sw *= 10 ** (-18 / 20) / np.abs(sw).max() * 0.98
i0 = int(t0 * sr); x[i0:i0 + n] += sw
pcm = (np.clip(x, -1, 1) * 32767).round().astype('<i2')
with wave.open(dst, 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr); o.writeframes(pcm.tobytes())
print('swell peak dBFS %.2f' % (20 * np.log10(np.abs(sw).max())), ' total peak %.2f' % (20 * np.log10(np.abs(x).max())))
