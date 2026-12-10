"""Quality gates used for v2: frame-difference scan, loop seam MAD, key-frame contact sheet, dark-gradient banding crops.
usage: python3 qa_v2.py gptastra63_1920x1080_60fps_sfx_v2.mp4"""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
f = sys.argv[1]; W, H = 480, 270
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', f'scale={W}:{H},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
g = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(float); d = np.abs(np.diff(g, axis=0)).mean((1, 2))
win = set()
for a, b in [(74, 77), (125, 128), (223, 234), (559, 562)]: win |= set(range(a - 1, b + 2))   # flash / bloom windows ±1
med = np.median(d); bad = []
for i, v in enumerate(d):
    loc = np.median(d[max(0, i - 8):i + 9])
    if v > max(3 * loc, 2 * med, 1.0) and not ((i in win) or (i + 1 in win)): bad.append((i, i + 1, round(v, 2), round(loc, 2)))
print('frames', len(g), ' unexplained spikes:', bad, ' hook max step-change %.2f' % np.abs(np.diff(d[:73])).max())
idx = [0, 40, 72, 80, 140, 180, 220, 280, 300, 340, 400, 460, 470, 500, 540, 570, 600, 659]
sel = '+'.join(f'eq(n\\,{n})' for n in idx)
r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', f'select={sel}', '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
F = dict(zip(idx, np.frombuffer(r, np.uint8).reshape(-1, 1080, 1920, 3)))
print('MAD 659 vs 0: %.3f /255' % np.abs(F[659].astype(float) - F[0].astype(float)).mean())
keys = [0, 40, 72, 80, 140, 180, 220, 280, 340, 400, 460, 500, 540, 570, 600, 659]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20); tw, th = 480, 270
S = Image.new('RGB', (4 * tw, 4 * th))
for k, n in enumerate(keys):
    im = Image.fromarray(F[n]).resize((tw, th), Image.LANCZOS); dd = ImageDraw.Draw(im); dd.rectangle([0, 0, 56, 26], fill=(0, 0, 0)); dd.text((4, 2), str(n), fill=(255, 220, 0), font=font); S.paste(im, ((k % 4) * tw, (k // 4) * th))
S.save('contact_sheet_v2.jpg', quality=88)
crops = []
for n, (x, y) in [(0, (0, 640)), (300, (1400, 640)), (470, (0, 0))]:
    c = F[n][y:y + 380, x:x + 520].astype(float); m = c.mean((0, 1)); crops.append(np.clip((c - m) * 8 + 128, 0, 255).astype(np.uint8))
Image.fromarray(np.concatenate(crops, 1)).save('banding_v2_x8.png')
