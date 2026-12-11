#!/usr/bin/env python3
# render.py - "GPT-6.3 Astra is here" v3 renderer. renderFrame(f) is a pure function of the frame index.
# ---------------------------------------------------------------- CONSTANTS (edit here; RENAME = NAME/VERSION/PRODUCT/TAIL/LABELS_*)
W = 1920; H = 1080; FPS = 60; DUR = 27.000; NF = 1620; SEED = 63; DOT_COUNT = 720
NAME = "GPT-6.3 Astra"; VERSION = "6.3"; PRODUCT = "Astra"; TAIL = "is here"; USER = "@dilemma017"
LABELS_A = ["GPT-6", "GPT-6.2"]; LABELS_B = ["GPT-6.2", "GPT-6.3"]
# ----------------------------------------------------------------
import os, sys, json, math, ctypes, time
import numpy as np, cv2
from PIL import Image, ImageFont, ImageDraw
cv2.setNumThreads(int(os.environ.get('CV_THREADS', '1')))
HERE = os.path.dirname(os.path.abspath(__file__))
FPS = int(os.environ.get('FPS', FPS)); NF = int(round(DUR * FPS))
ASSETS = os.path.join(HERE, 'assets'); os.makedirs(ASSETS, exist_ok=True)
PHOTO_DIR = os.environ.get('PHOTOS', os.path.join(HERE, 'photos'))
PHOTO_FILES = {  # attached files (identified by looking); P6 (limb + crescent moon) was not attached -> nearest: ISS aurora limb
    'P1': 'weic2205b.jpg', 'P2': 'pillarsofcreation_composite.jpg', 'P3': 'Hubble_Sombrero_Large_heic2506a.jpg',
    'P4': 'webb-first-deep-field.jpg', 'P5': 'ISS070-E-1178.jpg', 'P6': 'iss030e110900_lrg.jpg', 'P7': 'iss070e075895.jpg',
    'P8': 'jpegPIA14934.width-1600.jpg'}
FONT_DIR = '/usr/share/fonts/opentype/inter'
FONTS = {w: os.path.join(FONT_DIR, f'Inter-{w}.otf') for w in ('Light', 'Regular', 'Medium', 'SemiBold', 'Bold')}
if not os.path.exists(FONTS['Bold']):  # fallback DM Sans (variable font, default instance)
    FONTS = {w: '/usr/share/fonts/truetype/google-fonts/ofl/dmsans/DMSans[opsz,wght].ttf' for w in FONTS}

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
WHITE, BLACK, BLUE, BLUE2, GOLD, NAVY, INK = map(hexc, ('#FAFAF8', '#0D0D0D', '#2F5BFF', '#7FA2FF', '#FFB84D', '#070D24', '#0B0A1F'))
PASTELS = [hexc(c) for c in ('#CDBDFF', '#BFDFFF', '#BDEBD3', '#FFF1A8', '#FFCDB2', '#FFC2D9')]
WGOLD = np.array([1.0, 0.90, 0.72], np.float32)
CX, CY = W / 2, H / 2

# ---------------------------------------------------------------- C core
_fx = ctypes.CDLL(os.path.join(HERE, 'fx.so'))
_P, _I, _F = ctypes.c_void_p, ctypes.c_int, ctypes.c_float
_fx.splat_bilinear.argtypes = [_P, _I, _I, _I, _P, _P, _P]
_fx.splat_gauss.argtypes = [_P, _I, _I, _I, _P, _P, _P, _P]
_fx.splat_disc.argtypes = [_P, _I, _I, _I, _P, _P, _P, _P]
_fx.disc_mask.argtypes = [_P, _I, _I, _I, _P, _P, _P, _P]
_fx.add_sprite.argtypes = [_P, _I, _I, _P, _I, _I, _F, _F, _F, _F, _F, _F]
_fx.sim_dots.argtypes = [_I, _P, _P, _P, _P, _P, _P, _I, _F, _F, _F, _F, _F, _F, _F, _F, _F, _P, _P, _I, _F]
_fx.sim_dots.restype = _I
def _c(a): return np.ascontiguousarray(a, np.float32)
def _pp(a): return a.ctypes.data_as(_P)
def _cols(c, n, k=3): c = np.asarray(c, np.float32); return _c(np.broadcast_to(c, (n, k)) if c.ndim == 1 else c)
def splat_bl(buf, x, y, rgb):
    x, y = _c(x), _c(y); n = len(x); rgb = _cols(rgb, n); _fx.splat_bilinear(_pp(buf), buf.shape[1], buf.shape[0], n, _pp(x), _pp(y), _pp(rgb))
def splat_g(buf, x, y, sig, rgb):
    x, y = _c(x), _c(y); n = len(x); s = _c(np.broadcast_to(np.asarray(sig, np.float32), (n,))); rgb = _cols(rgb, n)
    _fx.splat_gauss(_pp(buf), buf.shape[1], buf.shape[0], n, _pp(x), _pp(y), _pp(s), _pp(rgb))
def splat_d(buf, x, y, r, rgba):
    x, y = _c(x), _c(y); n = len(x); r = _c(np.broadcast_to(np.asarray(r, np.float32), (n,))); c = _cols(rgba, n, 4)
    _fx.splat_disc(_pp(buf), buf.shape[1], buf.shape[0], n, _pp(x), _pp(y), _pp(r), _pp(c))
def mask_d(m, x, y, r, a):
    x, y = _c(x), _c(y); n = len(x); r = _c(np.broadcast_to(np.asarray(r, np.float32), (n,))); a = _c(np.broadcast_to(np.asarray(a, np.float32), (n,)))
    _fx.disc_mask(_pp(m), m.shape[1], m.shape[0], n, _pp(x), _pp(y), _pp(r), _pp(a))
def sprite(buf, sp, x, y, scale, rgb):
    _fx.add_sprite(_pp(buf), buf.shape[1], buf.shape[0], _pp(sp), sp.shape[1], sp.shape[0], float(x), float(y), float(scale), float(rgb[0]), float(rgb[1]), float(rgb[2]))

# ---------------------------------------------------------------- easing / timing
def clamp(x, a=0.0, b=1.0): return a if x < a else b if x > b else x
def outCubic(u): u = clamp(u); return 1 - (1 - u) ** 3
def inCubic(u): u = clamp(u); return u ** 3
def inOutCubic(u): u = clamp(u); return 4 * u ** 3 if u < .5 else 1 - (-2 * u + 2) ** 3 / 2
def outBack(u, s=1.70158): u = clamp(u); c3 = s + 1; return 1 + c3 * (u - 1) ** 3 + s * (u - 1) ** 2
def smooth(a, b, x): u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u)
def lerp(a, b, u): return a + (b - a) * u
def pop(u, start, os_, split=0.55):
    """start -> 1+os (outCubic) -> settle to 1 (inOutCubic): overshoot & settle"""
    if u <= 0: return start
    if u < split: return lerp(start, 1 + os_, outCubic(u / split))
    return lerp(1 + os_, 1.0, inOutCubic((u - split) / (1 - split)))
def nsmooth(x, a, b):  # vectorised smoothstep
    u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)

def T(k): return 0.128 + 0.4118 * k
def fr(t): return int(round(t * FPS))
L3 = {22, 30, 34, 38, 58}; L2 = {6, 8, 18, 26, 41, 42, 50, 54, 62}
def LVL(k): return 3 if k in L3 else 2 if k in L2 else 1
BF = [fr(T(k)) for k in range(65)]
def B(k): return BF[k]
def sec(tf): return tf / FPS
def env(tf, f0, dur_s, attack_f=1.0):
    """ease-out pulse starting at frame f0 (fast attack, outCubic decay)"""
    d = tf - f0
    if d < 0: return 0.0
    if d < attack_f: return d / attack_f
    u = (d - attack_f) / FPS / dur_s; return 0.0 if u >= 1 else (1 - u) ** 3
def beat_env(tf, dur_s=0.12, kmin=0, kmax=64):
    """most recent beat pulse weighted by level (1,2,3)"""
    best = 0.0
    for k in range(kmin, kmax + 1):
        if BF[k] > tf: break
        e = env(tf, BF[k], dur_s); best = max(best, e * LVL(k))
    return best

# ---------------------------------------------------------------- RNG helpers (deterministic)
def RNG(tag): return np.random.default_rng([SEED, tag])

# ---------------------------------------------------------------- sprites
def _grid(n): r = (np.arange(n, dtype=np.float32) - (n - 1) / 2); return np.meshgrid(r, r)
def mk_sprites():
    S = {}
    X, Y = _grid(1025); D = np.hypot(X, Y)
    S['halo'] = (0.60 * np.exp(-D ** 2 / (2 * 14 ** 2)) + 0.26 * np.exp(-D ** 2 / (2 * 46 ** 2)) + 0.10 * np.exp(-D / 150)).astype(np.float32)
    S['spike'] = (0.55 * (np.exp(-np.abs(Y) / 1.1) * np.exp(-np.abs(X) / 150) + np.exp(-np.abs(X) / 1.1) * np.exp(-np.abs(Y) / 150))).astype(np.float32)
    X, Y = _grid(161); D = np.hypot(X, Y)
    S['twinkle'] = (np.exp(-D ** 2 / (2 * 1.6 ** 2)) + 0.6 * np.exp(-np.abs(Y) / 0.8) * np.exp(-np.abs(X) / 20) + 0.6 * np.exp(-np.abs(X) / 0.8) * np.exp(-np.abs(Y) / 20)
                    + 0.25 * np.exp(-D ** 2 / (2 * 7 ** 2))).astype(np.float32)
    X, Y = _grid(513); D = np.hypot(X, Y)
    S['glow'] = np.exp(-D ** 2 / (2 * 70 ** 2)).astype(np.float32)
    A = np.arctan2(Y, X)
    S['rays'] = (((0.5 + 0.5 * np.cos(12 * A)) ** 10 * 0.7 + (0.5 + 0.5 * np.cos(6 * A + 0.3)) ** 16 * 0.5) * np.exp(-D / 70) * (1 - np.exp(-D / 6))).astype(np.float32)
    x = np.arange(1601, dtype=np.float32) - 800; y = np.arange(41, dtype=np.float32) - 20
    S['streak'] = (np.exp(-y[:, None] ** 2 / (2 * 2.2 ** 2)) * np.exp(-np.abs(x[None, :]) / 300) + 0.25 * np.exp(-y[:, None] ** 2 / (2 * 8 ** 2)) * np.exp(-np.abs(x[None, :]) / 150)).astype(np.float32)
    return S
SP = mk_sprites()
POINT_R = 0.012 * H  # 13 px

def draw_point(buf, x, y, s=1.0, inten=1.0, col=None, halo=1.0):
    """THE POINT: bright white core disc + gold halo + 4-point spike"""
    if s <= 0.01 or inten <= 0.001: return
    col = WGOLD if col is None else col
    sprite(buf, SP['halo'], x, y, s, col * (0.9 * inten * halo))
    sprite(buf, SP['spike'], x, y, max(0.4, s ** 0.5), col * (0.55 * inten * halo))
    splat_d(buf, [x], [y], [POINT_R * s], np.r_[np.minimum(1.0, 0.85 * col + 0.35) * min(1.6, 1.15 * inten), min(1.0, inten)])

# ---------------------------------------------------------------- text (PIL FreeType, round dots on i/j/.)
_fonts, _gl, CAPR = {}, {}, {}
def font(weight, size):
    k = (weight, size)
    if k not in _fonts: _fonts[k] = ImageFont.truetype(FONTS[weight], size)
    return _fonts[k]
def cap_ratio(weight):
    if weight not in CAPR: b = font(weight, 1000).getbbox('H', anchor='ls'); CAPR[weight] = -b[1] / 1000
    return CAPR[weight]
def _round_dot(m, ch):
    n, lab, st, _ = cv2.connectedComponentsWithStats((m > 0.5).astype(np.uint8))
    if n < 2: return m
    comps = [i for i in range(1, n) if st[i, 4] > 4]
    if not comps: return m
    i = max(comps, key=lambda c: st[c, 4]) if ch == '.' else min(comps, key=lambda c: st[c, 1])
    if ch in 'ij' and len(comps) < 2: return m
    x, y, w, h = st[i, :4]; sel = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    m = m.copy(); m[sel] = 0
    r = math.sqrt(w * h / math.pi); cx, cy = x + w / 2, y + h / 2; ss = 8
    can = np.zeros((m.shape[0] * ss, m.shape[1] * ss), np.uint8)
    cv2.circle(can, (int(cx * ss), int(cy * ss)), int(r * ss), 255, -1, cv2.LINE_AA)
    c = cv2.resize(can, (m.shape[1], m.shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return np.maximum(m, c)
def glyph(weight, size, ch):
    k = (weight, size, ch)
    if k in _gl: return _gl[k]
    f = font(weight, size); x0, y0, x1, y1 = f.getbbox(ch, anchor='ls'); pad = 6
    im = Image.new('L', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), 0)
    ImageDraw.Draw(im).text((pad - x0, pad - y0), ch, font=f, fill=255, anchor='ls')
    m = np.asarray(im, np.float32) / 255
    if ch in 'ij.': m = _round_dot(m, ch)
    _gl[k] = (m, x0 - pad, y0 - pad, f.getlength(ch)); return _gl[k]
class Layout:
    def __init__(s, text, weight, cap, track=0.06, maxw=W * 0.9 - 8):
        for _ in range(12):
            size = max(8, int(round(cap / cap_ratio(weight)))); f = font(weight, size); pen = 0.0; gs = []
            for ch in text:
                if ch == ' ': pen += f.getlength(' ') + track * size; continue
                m, ox, oy, adv = glyph(weight, size, ch); h, w = m.shape
                gs.append(dict(ch=ch, m=m, x=pen + ox, y=oy, w=w, h=h, cx=pen + ox + w / 2, cy=oy + h / 2)); pen += adv + track * size
            x0 = min(g['x'] + 6 for g in gs); x1 = max(g['x'] + g['w'] - 6 for g in gs)
            if x1 - x0 <= maxw: break
            cap *= maxw / (x1 - x0) * 0.995
        s.g, s.cap, s.size, s.x0, s.x1, s.weight = gs, cap_ratio(weight) * size, size, x0, x1, weight
        s.width = x1 - x0
    def centers(s, cx, cyc, align='c'):
        """glyph centres when the ink box is centred (align c) / left (l) / right (r) at cx and cap-centre at cyc"""
        base = cyc + s.cap / 2; sh = cx - (s.x0 + s.x1) / 2 if align == 'c' else cx - s.x0 if align == 'l' else cx - s.x1
        return [(sh + g['cx'], base + g['cy']) for g in s.g]
class Alpha:
    def __init__(s): s.a = np.zeros((H, W), np.float32); s.bb = None
    def clear(s):
        if s.bb: y0, y1, x0, x1 = s.bb; s.a[y0:y1, x0:x1] = 0
        s.bb = None
    def put(s, out, x0, y0, mode='max'):
        h, w = out.shape; xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
        if xb <= xa or yb <= ya: return
        src = out[ya - y0:yb - y0, xa - x0:xb - x0]; dst = s.a[ya:yb, xa:xb]
        if mode == 'max': np.maximum(dst, src, out=dst)
        else: dst += src
        s.bb = (ya, yb, xa, xb) if s.bb is None else (min(s.bb[0], ya), max(s.bb[1], yb), min(s.bb[2], xa), max(s.bb[3], xb))
def blit(al, m, cx, cy, scale=1.0, alpha=1.0, sx=None, sy=None):
    if alpha <= 0.002 or scale <= 0.005: return
    sx = scale if sx is None else sx; sy = scale if sy is None else sy
    h, w = m.shape; hw, hh = w * sx / 2, h * sy / 2
    x0, y0 = int(math.floor(cx - hw)) - 1, int(math.floor(cy - hh)) - 1; x1, y1 = int(math.ceil(cx + hw)) + 2, int(math.ceil(cy + hh)) + 2
    M = np.float32([[sx, 0, cx - sx * w / 2 - x0 + (sx - 1) * 0.5], [0, sy, cy - sy * h / 2 - y0 + (sy - 1) * 0.5]])
    out = cv2.warpAffine(m, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderValue=0)
    if alpha < 1: out *= alpha
    al.put(out, x0, y0)
def draw_layout(al, L, cx, cyc, scale=1.0, align='c', per=None, alpha=1.0, gcx=None, gcy=None):
    """per(i, g, (x,y)) -> (dx, dy, s, a). global scale about (gcx,gcy) (default: the layout centre)."""
    gcx = cx if gcx is None else gcx; gcy = cyc if gcy is None else gcy
    for i, (g, (x, y)) in enumerate(zip(L.g, L.centers(cx, cyc, align))):
        dx, dy, s, a = per(i, g, (x, y)) if per else (0, 0, 1, 1)
        px, py = gcx + scale * (x - gcx) + dx, gcy + scale * (y - gcy) + dy
        blit(al, g['m'], px, py, scale * s, alpha * a)
def comp_alpha(buf, al, col, glow=0.0, glow_col=None):
    if al.bb is None: return
    y0, y1, x0, x1 = al.bb; a = al.a[y0:y1, x0:x1, None]; r = buf[y0:y1, x0:x1]
    r *= (1 - a); r += a * col
    if glow > 0:
        pad = 60; ya, yb, xa, xb = max(0, y0 - pad), min(H, y1 + pad), max(0, x0 - pad), min(W, x1 + pad)
        sm = cv2.resize(al.a[ya:yb, xa:xb], ((xb - xa) // 4 + 1, (yb - ya) // 4 + 1), interpolation=cv2.INTER_AREA)
        sm = cv2.GaussianBlur(sm, (0, 0), 5); sm = cv2.resize(sm, (xb - xa, yb - ya), interpolation=cv2.INTER_LINEAR)
        buf[ya:yb, xa:xb] += sm[..., None] * (glow * (WGOLD if glow_col is None else glow_col))
AL = Alpha(); AL2 = Alpha()
_LC = {}
def LAY(text, weight, cap, track):
    k = (text, weight, round(cap, 2), track)
    if k not in _LC: _LC[k] = Layout(text, weight, cap, track)
    return _LC[k]

# ---------------------------------------------------------------- DEEP: nebula + 3-layer starfield
def _fbm(rng, w, h, octaves, base=3, pers=0.55):
    acc = np.zeros((h, w), np.float32); amp, tot = 1.0, 0.0
    for o in range(octaves):
        gw = base * 2 ** o; gh = max(2, int(round(gw * h / w)))
        g = rng.random((gh + 3, gw + 3)).astype(np.float32)
        up = cv2.resize(g, (int(w * (gw + 3) / gw), int(h * (gh + 3) / gh)), interpolation=cv2.INTER_CUBIC)[:h, :w]
        acc += amp * up; tot += amp; amp *= pers
    return acc / tot
def build_nebula():
    p = os.path.join(ASSETS, 'nebula.npy')
    if os.path.exists(p): return np.load(p)
    rng = RNG(1); w, h = 1200, 675; TW, TH = 2400, 1350
    q1, q2 = _fbm(rng, w, h, 6, 3), _fbm(rng, w, h, 6, 3)
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    base = _fbm(rng, w, h, 7, 3, 0.58)
    warped = cv2.remap(base, X + (q1 - .5) * 260, Y + (q2 - .5) * 260, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    det = _fbm(rng, w, h, 7, 6, 0.6); hue = _fbm(rng, w, h, 4, 2); dust = _fbm(rng, w, h, 7, 4, 0.6)
    n = np.clip((warped - .5) * 2.6 + .5 + (det - .5) * .5, 0, 1)
    # diagonal nebula band (composition with depth)
    d = ((X / w - .5) * .55 + (Y / h - .5) * 1.0 + 0.05) / 1.14
    band = np.exp(-d ** 2 / (2 * .19 ** 2)) * .85 + .15
    cloud = nsmooth(n, .38, .95) ** 1.4 * band
    hue = nsmooth(hue, .3, .7)
    VIO, MAG, BLU, LAV = np.float32([.36, .19, .62]), np.float32([.55, .20, .48]), np.float32([.16, .24, .62]), np.float32([.80, .70, 1.0])
    col = INK[None, None, :] * 0.9 + cloud[..., None] * (VIO * (1 - hue[..., None]) + MAG * hue[..., None] * .8 + BLU * (1 - hue[..., None]) * .25) * .75
    col += (cloud ** 3)[..., None] * LAV * .35
    col *= (1 - .55 * nsmooth(dust, .55, .82) * band)[..., None]
    col = cv2.resize(col.astype(np.float32), (TW, TH), interpolation=cv2.INTER_CUBIC)
    # faint light streak
    Xs, Ys = np.meshgrid(np.arange(TW, dtype=np.float32), np.arange(TH, dtype=np.float32))
    a, b = np.float32([-150, 1150]), np.float32([2550, 120]); dv = (b - a) / np.linalg.norm(b - a); nv = np.float32([-dv[1], dv[0]])
    dd = (Xs - a[0]) * nv[0] + (Ys - a[1]) * nv[1]; along = ((Xs - a[0]) * dv[0] + (Ys - a[1]) * dv[1]) / np.linalg.norm(b - a)
    taper = np.sin(np.clip(along, 0, 1) * np.pi) ** 1.5
    col += ((np.exp(-dd ** 2 / (2 * 4.0 ** 2)) * .045 + np.exp(-dd ** 2 / (2 * 55 ** 2)) * .035) * taper ** 2)[..., None] * np.float32([.85, .82, 1.0])
    col = np.clip(col, 0, 2).astype(np.float32); np.save(p, col); return col
def build_stars():
    rng = RNG(2); L = []
    for (n, s0, s1, b0, b1, k) in ((7000, .55, .85, .10, .45, .30), (1800, .8, 1.3, .25, .75, .65), (230, 1.2, 2.0, .55, 1.3, 1.25)):
        nb = int(n * .45); x = rng.uniform(-700, W + 700, n).astype(np.float32); y = rng.uniform(-450, H + 450, n).astype(np.float32)
        t = rng.uniform(-1, 1, nb) * 1600; off = rng.normal(0, 170, nb)   # band (milky-way-like cluster)
        x[:nb] = CX + t * .45 - off * .87; y[:nb] = CY + t * .87 * .55 + off * .45
        temp = rng.random(n); col = np.where(temp[:, None] < .35, [.72, .84, 1.0], np.where(temp[:, None] < .8, [1, 1, 1], np.where(temp[:, None] < .95, [1, .9, .74], [1, .78, .5]))).astype(np.float32)
        b = (b0 + (b1 - b0) * rng.random(n) ** 2.2).astype(np.float32)
        L.append(dict(x=x, y=y, s=rng.uniform(s0, s1, n).astype(np.float32), c=col, b=b, k=k, ph=rng.uniform(0, 6.28, n).astype(np.float32), fr=rng.uniform(.6, 2.2, n).astype(np.float32)))
    spk = np.argsort(-L[2]['b'])[:12]; return L, spk
NEB = build_nebula(); STARS, SPIKE_IDX = build_stars()
NEB_OFF = ((NEB.shape[1] - W) / 2, (NEB.shape[0] - H) / 2)
def cam_xy(t): return np.float32([16 * t, -5 * t])   # constant slow drift (world px)
def deep_bg(t, neb=1.0, stars=1.0, pan=(0, 0), zoom=1.0, rot=0.0, twinkle=1.0, star_pulse=0.0, spikes=True):
    p = cam_xy(t) + np.float32(pan); buf = None
    # nebula (depth .35)
    k = .35; z = 1 + (zoom - 1) * k; c, s = math.cos(rot * k), math.sin(rot * k)
    ox, oy = NEB_OFF; M = np.float32([[z * c, -z * s, 0], [z * s, z * c, 0]])
    tx = -(ox + CX + k * p[0]); ty = -(oy + CY + k * p[1])
    M[0, 2] = CX + M[0, 0] * tx + M[0, 1] * ty; M[1, 2] = CY + M[1, 0] * tx + M[1, 1] * ty
    buf = cv2.warpAffine(NEB, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    if neb != 1.0: buf *= neb
    if stars > 0:
        for li, Ld in enumerate(STARS):
            k = Ld['k']; z = 1 + (zoom - 1) * k; c, s = math.cos(rot * k), math.sin(rot * k)
            dx, dy = Ld['x'] - CX - k * p[0], Ld['y'] - CY - k * p[1]
            x, y = CX + z * (c * dx - s * dy), CY + z * (s * dx + c * dy)
            b = Ld['b'] * stars * (1 + star_pulse * (0.5 + li * .4))
            if li > 0 and twinkle: b = b * (1 + .22 * np.sin(Ld['ph'] + Ld['fr'] * 6.283 * t))
            if li == 0: splat_bl(buf, x, y, Ld['c'] * b[:, None])
            else: splat_g(buf, x, y, Ld['s'] * z, Ld['c'] * b[:, None])
            if li == 2 and spikes:
                for i in SPIKE_IDX:
                    if -50 < x[i] < W + 50 and -50 < y[i] < H + 50:
                        sprite(buf, SP['twinkle'], x[i], y[i], .8 + .35 * Ld['b'][i], Ld['c'][i] * (.35 * b[i] * (1 + .25 * math.sin(Ld['ph'][i] + 2.1 * t))))
    return buf

# ---------------------------------------------------------------- GALAXY (160k particles, dust lanes)
def build_galaxy():
    rng = RNG(3); N = 160000; nb, na = int(N * .16), int(N * .56); nd = N - nb - na
    r_a = np.clip(.07 + rng.exponential(.42, na), 0, 1.35); arm = rng.integers(0, 2, na); sec_ = rng.random(na) < .3
    th_a = arm * np.pi + sec_ * (np.pi / 2) + np.log(r_a / .07) / math.tan(.30) + rng.normal(0, .30, na) * (.55 + .8 * r_a) * np.where(sec_, 1.4, 1)
    r_d = np.clip(rng.exponential(.45, nd), .02, 1.4); th_d = rng.integers(0, 2, nd) * np.pi + np.log(np.maximum(r_d, .07) / .07) / math.tan(.30) + rng.normal(0, .75, nd)
    xb, yb, zb = rng.normal(0, .085, nb), rng.normal(0, .085, nb), rng.normal(0, .06, nb)
    r_b = np.hypot(xb, yb); th_b = np.arctan2(yb, xb)
    r = np.r_[r_b, r_a, r_d].astype(np.float32); th = np.r_[th_b, th_a, th_d].astype(np.float32)
    z = np.r_[zb, rng.normal(0, .016, na + nd)].astype(np.float32)
    col = np.empty((N, 3), np.float32); col[:nb] = [1.0, .78, .48]
    wa = np.clip(r_a / .55, 0, 1)[:, None]; col[nb:nb + na] = (1 - wa) * np.float32([1.0, .92, .80]) + wa * np.float32([.66, .80, 1.0])
    pink = rng.random(na) < .03; col[nb:nb + na][pink] = [1.0, .55, .78]
    wd = np.clip(r_d / .7, 0, 1)[:, None]; col[nb + na:] = (1 - wd) * np.float32([1.0, .86, .66]) + wd * np.float32([.75, .82, 1.0])
    b = np.r_[np.full(nb, .055), np.full(na, .36), np.full(nd, .20)].astype(np.float32); b[nb:nb + na][pink] *= 2.5
    b *= rng.uniform(.5, 1.5, N).astype(np.float32)
    ndu = 50000; rdu = np.clip(.12 + rng.exponential(.3, ndu), 0, 1.0); armd = rng.integers(0, 2, ndu)
    thdu = armd * np.pi + np.log(rdu / .07) / math.tan(.30) - .22 + rng.normal(0, .10, ndu)
    return dict(r=r, th=th, z=z, col=col, b=b, rdu=rdu.astype(np.float32), thdu=thdu.astype(np.float32), zdu=rng.normal(0, .008, ndu).astype(np.float32))
GAL = None
def galaxy_layer(buf, t_abs, u=1.0, dist=3.0, yaw=0.0, inc=1.05, roll=0.0, rings=(), gain=1.0, ctr=(CX, CY)):
    global GAL
    if GAL is None: GAL = build_galaxy()
    G = GAL; F = 1800.0
    rr = G['r'] * (u if u < 1 else 1.0)
    unwind = (1 - u) * 2.6 / (G['r'] + .12)
    th = G['th'] + .14 / (G['r'] + .15) * t_abs + yaw + unwind
    def proj(r_, th_, z_):
        X, Y = r_ * np.cos(th_), r_ * np.sin(th_); ci, si = math.cos(inc), math.sin(inc)
        Y2, Z2 = Y * ci - z_ * si, Y * si + z_ * ci; cr, sr = math.cos(roll), math.sin(roll)
        X3, Y3 = X * cr - Y2 * sr, X * sr + Y2 * cr; dpt = dist + Z2
        return ctr[0] + F * X3 / dpt, ctr[1] + F * Y3 / dpt
    x, y = proj(rr, th, G['z'])
    b = G['b'] * gain * (.25 + .75 * min(1, u * 1.2)) * (3.0 / dist) ** 2
    for (R, a) in rings: b = b * (1 + .25 * a * np.exp(-((G['r'] - R) / .05) ** 2))
    gl = np.zeros_like(buf); splat_bl(gl, x, y, G['col'] * b[:, None])
    # dust lanes (half-res density -> attenuation)
    if u > .3:
        xd, yd = proj(G['rdu'] * min(1, u), G['thdu'] + .14 / (G['rdu'] + .15) * t_abs + yaw + (1 - u) * 2.6 / (G['rdu'] + .12), G['zdu'])
        dm = np.zeros((H // 2, W // 2, 3), np.float32); splat_bl(dm, xd / 2, yd / 2, np.float32([1, 0, 0]) * (.20 * (3.0 / dist) ** 2 * min(1, (u - .3) / .5)))
        dm = cv2.GaussianBlur(dm[..., 0], (0, 0), 1.6); att = np.exp(-cv2.resize(dm, (W, H), interpolation=cv2.INTER_LINEAR))
        gl *= att[..., None]
    sm = cv2.resize(gl, (W // 4, H // 4), interpolation=cv2.INTER_AREA); sm = cv2.GaussianBlur(sm, (0, 0), 5)
    gl += cv2.resize(sm, (W, H), interpolation=cv2.INTER_LINEAR) * 1.6
    buf += gl
    sprite(buf, SP['glow'], ctr[0], ctr[1], 1.3 * 3.0 / dist * max(.2, u), np.float32([1.0, .78, .48]) * (.38 * gain))
    for (R, a) in rings:   # faint ring line
        if a <= 0: continue
        ang = np.linspace(0, 2 * np.pi, 900, endpoint=False).astype(np.float32); x, y = proj(np.full(900, R, np.float32), ang, np.zeros(900, np.float32))
        splat_g(buf, x, y, 2.2, np.float32([.75, .85, 1.0]) * (.10 * a))
    return buf

# ---------------------------------------------------------------- PHOTOS (shared grade, star separation, cached in assets/)
def grade(img):
    img = img + (img * img * (3 - 2 * img) - img) * .35                       # gentle S-curve
    L = (img @ np.float32([.2126, .7152, .0722]))[..., None]; img = L + (img - L) * 1.1   # saturation x1.1
    L = np.clip(L, 0, 1); ws = (1 - L) ** 3; wh = nsmooth(L, .55, 1.0)
    img = img * (1 - .30 * ws) + INK * 3.0 * .30 * ws * L + INK * .30 * ws * (1 - L)        # shadows -> ink violet
    img = img * (1 - .22 * wh) + img * np.float32([1.04, .97, .84]) * .22 * wh        # highlights -> warm white-gold
    img = np.clip(img, 0, 1); return INK + img * (1 - INK)                           # black point lifted to ink (4%)
PHOTO = {}
SHOT_ASPECT_HEADROOM = 1.25
def load_photo(pid):
    if pid in PHOTO: return PHOTO[pid]
    meta_p = os.path.join(ASSETS, f'{pid}_meta.json')
    if not os.path.exists(meta_p):
        src = os.path.join(PHOTO_DIR, PHOTO_FILES[pid]); im = cv2.imread(src)
        if im is None: raise FileNotFoundError(src)
        if pid == 'P7': im = clean_labels_p7(im)
        if pid == 'P6': im = im[175:, :]          # crop ISS hardware out of the frame
        ih, iw = im.shape[:2]; sc = max(W / iw, H / ih) * SHOT_ASPECT_HEADROOM
        aw, ah = int(round(iw * sc)), int(round(ih * sc))
        if max(aw, ah) > 4096: f = 4096 / max(aw, ah); aw, ah = int(aw * f), int(ah * f)
        g = grade(im[:, :, ::-1].astype(np.float32) / 255)
        g = np.clip(cv2.resize(g, (aw, ah), interpolation=cv2.INTER_CUBIC if sc > 1 else cv2.INTER_AREA), 0, 1)
        hp = g - cv2.GaussianBlur(g, (0, 0), 3.0 * max(1, sc / 2)); lh = np.clip(hp.max(2), 0, None)
        thr = max(.06, float(np.percentile(lh, 99.3))); m = nsmooth(lh, thr, thr * 2.2)
        m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]; star = np.clip(hp, 0, None) * m; base = g - star
        cv2.imwrite(os.path.join(ASSETS, f'{pid}_base.png'), (np.clip(base, 0, 1)[:, :, ::-1] * 65535 + .5).astype(np.uint16))
        cv2.imwrite(os.path.join(ASSETS, f'{pid}_stars.png'), (np.clip(star, 0, 1)[:, :, ::-1] * 255 + .5).astype(np.uint8))
        sl = cv2.GaussianBlur(star.max(2), (0, 0), 1.5); pts = []
        for _ in range(12):
            yx = np.unravel_index(np.argmax(sl), sl.shape); v = float(sl[yx])
            if v < .05: break
            pts.append([float(yx[1]), float(yx[0]), v]); y, x = yx; sl[max(0, y - 70):y + 70, max(0, x - 70):x + 70] = 0
        Lb = base.mean(2); city = (nsmooth(Lb - cv2.GaussianBlur(Lb, (0, 0), 6), .03, .15) * 255).astype(np.uint8) if pid == 'P7' else None
        if city is not None: cv2.imwrite(os.path.join(ASSETS, 'P7_city.png'), city)
        sun = None
        if pid == 'P5': bl = cv2.GaussianBlur(base.mean(2), (0, 0), 8); yx = np.unravel_index(np.argmax(bl), bl.shape); sun = [float(yx[1]), float(yx[0])]
        json.dump(dict(w=aw, h=ah, top=pts, sun=sun, src=PHOTO_FILES[pid]), open(meta_p, 'w'))
    meta = json.load(open(meta_p))
    P = dict(meta=meta, base=cv2.imread(os.path.join(ASSETS, f'{pid}_base.png'), cv2.IMREAD_UNCHANGED)[:, :, ::-1].copy(),
             star=cv2.imread(os.path.join(ASSETS, f'{pid}_stars.png'))[:, :, ::-1].copy())
    if pid == 'P7': P['city'] = cv2.imread(os.path.join(ASSETS, 'P7_city.png'), 0)
    rng = RNG(100 + int(pid[1])); n = 260
    P['glint'] = dict(x=rng.uniform(0, W, n).astype(np.float32), y=rng.uniform(0, H, n).astype(np.float32), vx=rng.normal(0, 7, n).astype(np.float32),
                      vy=rng.normal(-3, 5, n).astype(np.float32), ph=rng.uniform(0, 6.28, n).astype(np.float32), fr=rng.uniform(.4, 1.2, n).astype(np.float32),
                      s=rng.uniform(.8, 1.6, n).astype(np.float32))
    PHOTO[pid] = P; return P
def clean_labels_p7(im):
    """remove the burned-in caption labels (London / Amsterdam / Paris, leader line, N arrow) by feathered patch transfer"""
    mn = im.min(2).astype(int); sp = im.max(2).astype(int) - mn; out = im.astype(np.float32)
    for (x0, y0, x1, y1, sx, sy) in [(280, 160, 360, 200, 70, 0), (470, 205, 575, 260, 0, 50), (195, 278, 268, 314, -75, 0), (0, 436, 48, 480, 60, -6)]:
        m = np.zeros(im.shape[:2], np.uint8)
        m[y0:y1, x0:x1] = ((mn[y0:y1, x0:x1] > 110) & (sp[y0:y1, x0:x1] < 70)).astype(np.uint8) * 255
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
        f = np.clip(cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2.5)[..., None] * 1.6, 0, 1)
        out = out * (1 - f) + np.roll(im, (-sy, -sx), (0, 1)).astype(np.float32) * f
    return np.clip(out, 0, 255).astype(np.uint8)
def photo_frame(pid, t, z, c, orbit=(0.0, 0.0), twk=1.0, glints=1.0, extra=None, collapse=None):
    P = load_photo(pid); m = P['meta']; aw, ah = m['w'], m['h']; k = z / SHOT_ASPECT_HEADROOM
    hx, hy = W / 2 / k, H / 2 / k; cx = clamp(c[0] * aw, hx, aw - hx); cy = clamp(c[1] * ah, hy, ah - hy)
    kk = k * (collapse if collapse else 1.0); ox, oy = orbit
    Mb = np.float32([[kk, 0, CX - kk * cx + ox], [0, kk, CY - kk * cy + oy]]); Ms = Mb.copy(); Ms[0, 2] -= 2.5 * ox; Ms[1, 2] -= 2.5 * oy
    bm = cv2.BORDER_CONSTANT if collapse else cv2.BORDER_REFLECT
    base = cv2.warpAffine(P['base'], Mb, (W, H), flags=cv2.INTER_LINEAR, borderMode=bm)
    buf = base.astype(np.float32); buf *= 1 / 65535
    st = cv2.warpAffine(P['star'], Ms, (W, H), flags=cv2.INTER_LINEAR, borderMode=bm); buf += st.astype(np.float32) * (1 / 255)
    if pid == 'P7':   # twinkling city lights
        cm = cv2.warpAffine(P['city'], Mb, (W // 2, H // 2) if False else (W, H), flags=cv2.INTER_LINEAR).astype(np.float32) * (1 / 255)
        ph = np.float32(t * 5.0); tw = (np.sin(ph + (np.arange(H, dtype=np.float32)[:, None] * .37 + np.arange(W, dtype=np.float32)[None, :] * .21) * .6) * .5 + .5) ** 3
        buf += (cm * tw * .22)[..., None] * np.float32([1.0, .82, .55])
    for (x, y, v) in m['top'][:12]:     # 4-point twinkles on the 12 brightest stars (they ride the star layer)
        sx, sy = Ms[0, 0] * x + Ms[0, 2], Ms[1, 1] * y + Ms[1, 2]
        if -40 < sx < W + 40 and -40 < sy < H + 40:
            a = twk * min(1.0, v * 2.5) * (.45 + .3 * math.sin(t * 2.3 + x * .01)); sprite(buf, SP['twinkle'], sx, sy, .9 + .6 * min(1, v * 2) * kk, np.float32([1, .96, .9]) * a)
    if glints > 0:
        g = P['glint']; gx = (g['x'] + g['vx'] * t) % W; gy = (g['y'] + g['vy'] * t) % H
        a = np.maximum(0, np.sin(g['ph'] + g['fr'] * 6.283 * t)) ** 8 * .55 * glints
        splat_g(buf, gx, gy, g['s'], np.float32([1, .93, .8])[None, :] * a[:, None])
    if extra: extra(buf, Mb, Ms)
    return buf

# ---------------------------------------------------------------- LIMB (planet limb circle in world space; camera = zoom about centre + offset)
LIMB_R = 2300.0; LIMB_TOP = 790.0; LIMB_CY = LIMB_TOP + LIMB_R
XS = (np.arange(W, dtype=np.float32) + .5)
def build_city():
    rng = RNG(4); pts = []
    for _ in range(140):
        phi = rng.uniform(-.5, .5); dep = 18 + rng.exponential(110); n = int(rng.integers(4, 40)); sp = rng.uniform(.003, .012)
        pts.append(np.c_[phi + rng.normal(0, sp, n), dep + rng.normal(0, 6 + dep * .05, n), rng.uniform(.25, 1, n)])
    p = np.vstack(pts).astype(np.float32); return p
CITY = build_city()
def w2s(x, y, z, off): return CX + z * (np.asarray(x) - CX) + off[0], CY + z * (np.asarray(y) - CY) + off[1]
def limb_scene(t, z=1.0, off=(0, 0), sun_g=.3, burst=0.0, pulse=0.0, neb=.45, xsun=None, rot=0.0):
    off = np.float32(off); buf = deep_bg(t, neb=neb, stars=1.0, star_pulse=pulse * .6, pan=(0, 0), zoom=z)
    ccx, ccy = w2s(CX, LIMB_CY, z, off); R = z * LIMB_R; top = ccy - R; xs = CX + off[0] if xsun is None else xsun
    # sun glow in the sky (before the planet occludes it)
    g = sun_g + burst
    sprite(buf, SP['glow'], xs, top + 30, 4.2 + 2.5 * g, np.float32([1.0, .66, .32]) * (.32 * g))
    sprite(buf, SP['glow'], xs, top + 10, 1.6 + 1.0 * g, np.float32([1.0, .86, .62]) * (.5 * g))
    if burst > 0: splat_d(buf, [xs], [top + 18 - 22 * min(1, burst)], [34 * (0.6 + .6 * min(1, burst))], np.float32([1, .98, .92, 1]))
    y0 = int(max(0, top - 360))
    if y0 < H:
        ys = (np.arange(y0, H, dtype=np.float32) + .5)[:, None]; dx = XS[None, :] - ccx; dy = ys - ccy
        d = cv2.magnitude(np.ascontiguousarray(np.broadcast_to(dx, (len(ys), W)), np.float32), np.ascontiguousarray(np.broadcast_to(dy, (len(ys), W)), np.float32)) - R
        d /= z; band = buf[y0:]
        pa = np.clip(.5 - d * z, 0, 1)
        I = (.28 + (1.0 * g + .25) * np.exp(-((XS - xs) / (700 * z)) ** 2))[None, :] * (1 + pulse * .5)
        dpos = np.maximum(d, 0)
        planet = np.float32([.010, .013, .030]) + np.exp(np.minimum(d, 0) / 90)[..., None] * np.float32([.02, .035, .09]) \
            + (np.exp(np.minimum(d, 0) / 60) * np.exp(-((XS - xs) / (520 * z)) ** 2)[None, :] * g * .35)[..., None] * np.float32([1.0, .6, .3])
        band *= (1 - pa)[..., None]; band += planet * pa[..., None]
        atm = (np.exp(-((d - 2.0) / 3.5) ** 2) * I * g * 1.2)[..., None] * np.float32([1.0, .55, .22]) \
            + (np.exp(-((d - 6.5) / 5.5) ** 2) * I)[..., None] * np.float32([.85, .92, 1.0]) * .75 \
            + (np.exp(-((d - 14) / 13) ** 2) * I)[..., None] * np.float32([.22, .52, 1.0]) * .55 \
            + (np.exp(-dpos / 75) * (d > -1) * I)[..., None] * np.float32([.05, .13, .38]) * .55
        band += atm
    # city lights on the dark side
    phi = CITY[:, 0] + rot; rr = R - CITY[:, 1] * z; px, py = ccx + rr * np.sin(phi), ccy - rr * np.cos(phi)
    bb = CITY[:, 2] * np.clip((CITY[:, 1] - 6) / 30, 0, 1) * .22 * (1 + .25 * np.sin(phi * 900 + t * 3))
    splat_bl(buf, px, py, np.float32([1.0, .74, .42])[None, :] * bb[:, None])
    if burst > 0:
        b = min(1.0, burst)
        sprite(buf, SP['streak'], xs, top + 2, 1.0 + .6 * b, np.float32([1.0, .9, .75]) * (1.2 * b))
        sprite(buf, SP['rays'], xs, top + 4, 1.4 + 1.2 * b, np.float32([1.0, .88, .66]) * (.9 * b))
    return buf, (ccx, ccy, R, top, xs)

# ---------------------------------------------------------------- shared dot physics (C, 240 Hz), cached
def sim(tag, n, spawn_t, x, y, vx, vy, rad, t0, t1, floor, walls=(-300, W + 300)):
    p = os.path.join(ASSETS, f'sim_{tag}.npz')
    if os.path.exists(p): return dict(np.load(p))
    dt = 1 / 240; steps = int(math.ceil((t1 - t0) / dt)) + 2; pos = np.zeros((steps, n, 2), np.float32); imp = np.zeros((20000, 4), np.float32)
    X, Y, VX, VY = _c(x), _c(y), _c(vx), _c(vy); ST, RA = _c(spawn_t), _c(rad)
    ni = _fx.sim_dots(n, _pp(X), _pp(Y), _pp(VX), _pp(VY), _pp(ST), _pp(RA), steps, dt, t0, 2400.0, 0.45, floor[0], floor[1], floor[2], walls[0], walls[1], _pp(pos), _pp(imp), 20000, 140.0)
    d = dict(pos=pos, imp=imp[:ni], spawn=ST, rad=RA, t0=np.float32(t0)); np.savez(p, **d); return d
def sim_at_per(S, t):
    s = (np.asarray(t, np.float32) - float(S['t0'])) * 240; i = np.clip(np.floor(s).astype(int), 0, len(S['pos']) - 2); a = np.clip(s - i, 0, 1)[:, None]; n = np.arange(len(i))
    return S['pos'][i, n] * (1 - a) + S['pos'][i + 1, n] * a
def sim_at(S, t):
    s = (t - float(S['t0'])) * 240; i = int(clamp(math.floor(s), 0, len(S['pos']) - 2)); a = clamp(s - i, 0, 1)
    return S['pos'][i] * (1 - a) + S['pos'][i + 1] * a
def build_rain():
    rng = RNG(5); n = DOT_COUNT; cum = [.01, .04, .09, .22, .42, .70, 1.0]; cnt = [int(round(c * n)) for c in cum]
    st = np.zeros(n, np.float32); i = 0
    for b in range(7):
        a_t = sec(B(15 + b - 1)) if b > 0 else sec(B(15)); b_t = sec(B(15 + b)) if b > 0 else sec(B(15)) + .05; m = cnt[b] - (cnt[b - 1] if b else 0)
        st[i:i + m] = np.sort(a_t + (b_t - a_t) * (np.arange(m) + rng.random(m)) / max(m, 1)); i += m
    x = np.clip(CX + rng.normal(0, 290, n), 140, W - 140); y = -24 - rng.uniform(0, 70, n)
    return sim('rain', n, st, x, y, rng.normal(0, 50, n), rng.uniform(450, 800, n), np.full(n, 5.5), sec(B(15)), sec(B(22)) + .02, (CX, LIMB_CY, LIMB_R))
def build_burst(tag, n, seed, r0, r1, sp0, sp1, t0, dur, floor):
    rng = RNG(seed); a = rng.uniform(0, 2 * np.pi, n); s = rng.uniform(sp0, sp1, n) ** 1.0
    rad = rng.uniform(r0, r1, n); x = CX + np.cos(a) * rng.uniform(0, 18, n); y = CY + np.sin(a) * rng.uniform(0, 18, n)
    return sim(tag, n, np.full(n, t0, np.float32), x, y, np.cos(a) * s, np.sin(a) * s - rng.uniform(300, 700, n), rad, t0, t0 + dur, floor), rng.integers(0, 6, n)
RAIN = None; CONF_W = None; CONF_H4 = None
def pastel_ramp(u):
    u = np.clip(np.asarray(u, np.float32), 0, 1) * (len(PASTELS) - 1); i = np.minimum(u.astype(int), len(PASTELS) - 2); a = (u - i)[:, None]
    P = np.array(PASTELS); return (P[i] * (1 - a) + P[i + 1] * a).astype(np.float32)
def rain_data():
    global RAIN
    if RAIN is None:
        S = build_rain(); p527 = sim_at(S, sec(B(21))); order = np.argsort(p527[:, 0] + p527[:, 1] * 1e-3); rank = np.empty(DOT_COUNT, int); rank[order] = np.arange(DOT_COUNT)
        RAIN = dict(S=S, rank=rank, col=pastel_ramp(rank / (DOT_COUNT - 1)), p527=p527)
    return RAIN

# ---------------------------------------------------------------- name dot-matrix targets (H2) and layouts
def name_mask(L, cx, cyc):
    al = Alpha(); draw_layout(al, L, cx, cyc); return al.a.copy()
def dot_targets(mask, n=DOT_COUNT):
    ys, xs = np.nonzero(mask > .5); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); rng = RNG(6); J = rng.random((400, 400, 2)).astype(np.float32) - .5
    def cnt(p):
        nx, ny = int((x1 - x0) / p) + 2, int((y1 - y0) / p) + 2; nx, ny = min(nx, 400), min(ny, 400)
        gx, gy = np.meshgrid(np.arange(nx), np.arange(ny)); px = x0 + (gx + .5 + J[:ny, :nx, 0] * .5) * p; py = y0 + (gy + .5 + J[:ny, :nx, 1] * .5) * p
        ok = (px < W) & (py < H); px, py = px[ok], py[ok]; sel = mask[py.astype(int), px.astype(int)] > .5; return px[sel], py[sel]
    lo, hi = 2.0, 40.0
    for _ in range(40):
        mid = (lo + hi) / 2; c = len(cnt(mid)[0])
        if c >= n: lo = mid
        else: hi = mid
    px, py = cnt(lo)
    if len(px) > n: keep = np.round(np.linspace(0, len(px) - 1, n)).astype(int); px, py = px[keep], py[keep]
    o = np.argsort(px + py * 1e-3); return np.c_[px[o], py[o]].astype(np.float32), lo
H2_CAP = .14 * H; H2_CY = 405.0
_H2 = {}
def h2_data():
    if not _H2:
        L = LAY(NAME, 'Bold', H2_CAP, .045); m = name_mask(L, CX, H2_CY); tg, pitch = dot_targets(m); _H2.update(L=L, mask=m, tg=tg, pitch=pitch)
        _H2['Lt'] = LAY(TAIL, 'Light', .062 * H, .16)
    return _H2

# ---------------------------------------------------------------- scenes
def sc_deep_open(tf):
    t = sec(tf); buf = deep_bg(t); s = 1.0 + .06 * (env(tf, B(0), .22, 2) + env(tf, B(1), .22, 2))
    s *= 1 - .08 * inOutCubic((tf - (B(2) - 6)) / 6); draw_point(buf, CX, CY, s); return buf

HOOK_CAP = .12 * H; WEIGHTS = ['Light', 'Regular', 'Medium', 'Bold']
def sc_hook(tf):
    t = sec(tf); f0 = B(2); buf = deep_bg(t)
    bl = env(tf, f0, .30, 2); end = B(6); imp = clamp((tf - (end - 6)) / 6)
    ps = .75 + 2.6 * bl + .55 * inCubic(imp); draw_point(buf, CX, CY, ps, .55 + .9 * bl + .6 * imp, halo=1 + 1.5 * bl)
    AL.clear(); wi = 0; steps = [B(2), B(3), B(4), B(5)]
    for j in range(4):
        if tf >= steps[j]: wi = j
    xf = clamp((tf - steps[wi]) / 3) if wi > 0 else 1.0
    lays = [(LAY(NAME, WEIGHTS[wi], HOOK_CAP, .10), xf)] + ([(LAY(NAME, WEIGHTS[wi - 1], HOOK_CAP, .10), 1 - xf)] if xf < 1 else [])
    wp = 1 + .025 * max(env(tf, steps[1], .15), env(tf, steps[2], .15), env(tf, steps[3], .15))
    for L, aa in lays:
        n = len(L.g); mid = (L.x0 + L.x1) / 2; order = np.argsort([abs(g['cx'] - mid) for g in L.g]); rk = np.empty(n); rk[order] = np.arange(n)
        def per(i, g, p, L=L, rk=rk):
            u = (tf - f0 - rk[i] * 2) / 16; s = pop(u, .86, .05); a = outCubic((tf - f0 - rk[i] * 2) / 7); dy = 22 * (1 - outCubic(u))
            if tf >= end - 8:   # anticipation (2f pull-back) then implode into the point
                v = (tf - (end - 8)) / 8; pull = .04 * math.sin(math.pi * clamp(v / .3)) if v < .3 else 0
                k = inCubic(clamp((v - .25) / .75)); dx, dy2 = (p[0] - CX) * (pull - k * .985), (p[1] - CY) * (pull - k * .985)
                return dx, dy + dy2, s * (1 - .9 * k) * (1 + pull), a * (1 - .3 * k)
            return 0, dy, s * wp, a
        draw_layout(AL, L, CX, CY, per=per, alpha=aa)
    comp_alpha(buf, AL, WHITE, glow=.20)
    # light sweep across the letters
    sw = (tf - (f0 + 8)) / 44
    if 0 < sw < 1 and AL.bb:
        y0, y1, x0, x1 = AL.bb; xx = np.arange(x0, x1, dtype=np.float32)[None, :]; yy = np.arange(y0, y1, dtype=np.float32)[:, None]
        sx = lerp(-300, W + 300, inOutCubic(sw)); band = np.exp(-((xx + (yy - CY) * .45 - sx) / 70) ** 2)
        buf[y0:y1, x0:x1] += (AL.a[y0:y1, x0:x1] * band)[..., None] * np.float32([1.0, .85, .6]) * .9
    return buf

def sc_galaxy_birth(tf):
    f0 = B(6); dt = sec(tf - f0); t = sec(tf); buf = deep_bg(t, neb=.55)
    u = outCubic(dt / .8) * (1 + .03 * math.sin(math.pi * clamp((dt - .5) / .6)))
    pull = outCubic(dt / .55); dol = inOutCubic((dt - .55) / 1.1); dist = lerp(lerp(2.4, 3.4, pull), 2.1, dol)
    yaw = .95 * inOutCubic(dt / 1.65); roll = -.25 + .18 * inOutCubic(dt / 1.65)
    rings = [(1.7 * outCubic(sec(tf - B(k)) / .75), 1 - clamp(sec(tf - B(k)) / .75)) for k in (7, 8, 9) if tf >= B(k)]
    galaxy_layer(buf, t, u=max(.02, u), dist=dist, yaw=yaw, inc=1.02 + .1 * dol, roll=roll, rings=rings)
    draw_point(buf, CX, CY, 1.0 + 2 * (1 - clamp(dt / .3)), max(0, 1 - dt / .35) * 1.4)
    fl = clamp((tf - (B(10) - 3) + 1) / 3)
    if fl > 0: sprite(buf, SP['glow'], CX, CY, 2 + 14 * fl, np.float32([1, .95, .85]) * (2.5 * fl)); buf *= 1 - .7 * fl; buf += .95 * fl
    if tf < f0 + 2: a = .55 if tf < f0 + 1 else .30; buf *= 1 - a; buf += a
    return buf

def _photo_shot(pid, f0, f1, z0, z1, c0, c1, ease=inOutCubic, orb=(14, 6), extra=None, twk=1.0):
    def fn(tf):
        u = (tf - f0) / (f1 - f0); t = sec(tf); z = lerp(z0, z1, ease(u)); c = (lerp(c0[0], c1[0], inOutCubic(u)), lerp(c0[1], c1[1], inOutCubic(u)))
        o = (orb[0] * math.sin(math.pi * (u - .5)), orb[1] * math.sin(math.pi * (u - .5)))
        return photo_frame(pid, t, z, c, orbit=o, extra=(lambda b, Mb, Ms: extra(b, Mb, Ms, tf, u)) if extra else None, twk=twk)
    return fn
def _p1_extra(buf, Mb, Ms, tf, u):
    a = env(tf, B(14), .45, 4) * 1.0
    if a > 0:
        x, y = 1180 + 120 * outCubic((tf - B(14)) / 30), 300
        sprite(buf, SP['streak'], x, y, 1.3, np.float32([1, .9, .75]) * a * .9); sprite(buf, SP['glow'], x, y, 1.6, np.float32([1, .85, .65]) * a * .35)
        sprite(buf, SP['rays'], x, y, 1.0, np.float32([1, .9, .8]) * a * .5)
SHOT_P1 = _photo_shot('P1', B(10), B(15), 1.00, 1.15, (.37, .52), (.60, .47), orb=(16, 5), extra=_p1_extra)
def sc_p1(tf):
    buf = SHOT_P1(tf); w = 1 - outCubic((tf - B(10)) / 10)
    if w > 0: buf *= 1 - .9 * w; buf += .9 * w * np.float32([1, .97, .9])
    return buf

def _rain_screen(tf, z, off):
    R = rain_data(); S = R['S']; t = sec(tf); p = sim_at(S, t); alive = S['spawn'] <= t
    x, y = w2s(p[:, 0], p[:, 1], z, off); return x, y, alive
def limb_cam(tf):
    u = inOutCubic((tf - B(15)) / (B(22) - B(15))); z = 1.0 + .10 * u
    off = (-10 * sec(tf - B(15)), 2.5 * sec(tf - B(15)))
    return z, off
def sc_limb(tf):
    t = sec(tf); z, off = limb_cam(tf); grow = inOutCubic((tf - B(15)) / (B(22) - B(15)))
    burst = 0.0; pulse = 0.0
    if tf >= B(22): burst = 1.0 * (.35 + .65 * env(tf, B(22), .9, 1)); pulse = beat_env(tf, .25, 22, 26) / 2
    buf, (ccx, ccy, R, top, xs) = limb_scene(t, z, off, sun_g=.12 + .55 * grow, burst=burst, pulse=pulse)
    rd = rain_data(); col = rd['col']; H2 = None
    f_inh = B(21); f_lock = B(22)
    if tf < f_inh:
        x, y, al = _rain_screen(tf, z, off)
        splat_d(buf, x[al], y[al], 5.5 * z, np.c_[col[al], np.ones(al.sum())])
        splat_d(buf, x[al] - 1.6 * z, y[al] - 1.8 * z, 1.8 * z, np.c_[np.ones((al.sum(), 3)), np.full(al.sum(), .35)])
    elif tf < f_lock:
        H2 = h2_data(); tg = H2['tg']; rk = rd['rank']; T_ = tg[rk]; st = f_inh + 6 + 6 * (rk / DOT_COUNT)
        ts = np.minimum(tf, st); pw = sim_at_per(rd['S'], ts / FPS); x0, y0 = w2s(pw[:, 0], pw[:, 1], z, off)
        rest = np.hypot(pw[:, 0] - CX, pw[:, 1] - LIMB_CY) < LIMB_R + 5.5 * 6
        dip = np.where(rest, 12 * np.array([outCubic((v - f_inh) / 6) for v in ts], np.float32), 0)
        u = np.clip((tf - st) / (f_lock - st), 0, 1); e = np.array([outBack(v, 1.0) for v in u], np.float32)
        arc = -np.sin(np.pi * u) * (60 + 90 * (rk % 7) / 6)
        x = x0 + (T_[:, 0] - x0) * e; y = (y0 + dip) + (T_[:, 1] - y0 - dip) * e + arc
        r = 5.5 * lerp(z, 1.0, u)
        splat_d(buf, x, y, r, np.c_[col, np.ones(DOT_COUNT)])
    else:
        H2 = h2_data(); tg = H2['tg']; L = H2['L']; rk = rd['rank']; T_ = tg[rk]
        pu = (tf - f_lock) / 14; sc = 1 + .06 * math.sin(math.pi * clamp(pu) ** .6) if pu < 1 else 1.0
        x = CX + sc * (T_[:, 0] - CX); y = H2_CY + sc * (T_[:, 1] - H2_CY)
        fu = (tf - B(23)) / 10; sw = outCubic(fu); wa = clamp(fu * 1.4)
        dcol = col * (1 - wa) + WHITE * wa; dal = 1 - clamp((tf - B(23) - 6) / 8)
        if dal > 0: splat_d(buf, x, y, 5.5 * sc * (1 + .65 * sw), np.c_[dcol, np.full(DOT_COUNT, dal)])
        ta = clamp((tf - B(23) - 3) / 9)
        if ta > 0:
            AL.clear(); draw_layout(AL, L, CX, H2_CY, alpha=inOutCubic(ta), scale=sc); comp_alpha(buf, AL, WHITE, glow=.22 * (1 + beat_env(tf, .2, 23, 26) * .3))
        ua = (tf - B(24)) / 16
        if ua > 0:
            AL2.clear(); Lt = H2['Lt']; draw_layout(AL2, Lt, CX, H2_CY + H2_CAP / 2 + 95 + 8 * (1 - outCubic(ua)), alpha=outCubic(ua)); comp_alpha(buf, AL2, WHITE, glow=.12)
    return buf

def _barrage_extra_none(*a): pass
BARRAGE = [('P8', 26, (.5, .52), (.5, .50)), ('P2', 27, (.50, .47), (.52, .40)), ('P3', 28, (.5, .48), (.5, .47)), ('P4', 29, (.47, .50), (.5, .48))]
def sc_barrage(tf):
    for i, (pid, k, c0, c1) in enumerate(BARRAGE):
        if tf < (B(BARRAGE[i + 1][1]) if i < 3 else B(30)): break
    f0 = B(k); f1 = B(BARRAGE[i + 1][1]) if i < 3 else B(30); u = (tf - f0) / (f1 - f0); t = sec(tf)
    z = 1.0 + .10 * outCubic(u); c = (lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u))
    col = None
    if pid == 'P4':
        v = (tf - (B(30) - 8)) / 8
        if v > 0:
            pre = .03 * math.sin(math.pi * clamp(v / .3)) if v < .3 else 0; k_ = inCubic(clamp((v - .2) / .8)); col = max(.015, (1 + pre) * (1 - k_))
    buf = photo_frame(pid, t, z, c, orbit=(10 * (u - .5), 4 * (u - .5)), collapse=col)
    if col is not None:
        v = clamp((tf - (B(30) - 8)) / 8); rr = (1 - inCubic(v)) * 1150 + 10
        Y, X = np.ogrid[:H, :W]; m = np.clip((rr - np.sqrt((X - CX) ** 2 + (Y - CY) ** 2, dtype=np.float32)) / (60 + 200 * (1 - v)), 0, 1)
        buf *= m[..., None]; buf += deep_bg(t, neb=.0, stars=.6, spikes=False) * (1 - m[..., None]) * v
        draw_point(buf, CX, CY, .5 + 1.2 * v, .3 + 1.5 * v, halo=1 + v)
    return buf

# ---- DOTS-LABELS
LAB_CAP = .09 * H
def lab_layout(labels, drum):
    La = LAY(labels[0], 'Medium', LAB_CAP, .03)
    if drum:
        Lp = LAY(labels[1][:-1], 'Medium', LAB_CAP, .03); dig = [LAY(str(d), 'Medium', LAB_CAP, .03) for d in range(10)]
        cellw = max(d.width for d in dig) + 6; rx1 = W * .95 - 30; rx0 = rx1 - cellw - Lp.width - .03 * Lp.size
        return dict(La=La, Lp=Lp, dig=dig, cellw=cellw, rx0=rx0, rx1=rx1)
    Lb = LAY(labels[1], 'Medium', LAB_CAP, .03); rx1 = W * .95 - 30; return dict(La=La, Lb=Lb, rx0=rx1 - Lb.width, rx1=rx1)
LAB_LY = 255.0; LAB_RY = 560.0
FIELD = np.array([[230 + c * 64, 470 + r * 64] for r in range(5) for c in range(8)], np.float32); FIELD_COL = np.repeat(np.arange(8)[None, :], 5, 0).ravel()
def mouth(lay): return np.float32([lay['rx0'] - 78, LAB_RY])
def bez(p0, p1, p2, p3, u):
    u = u[:, None] if np.ndim(u) else u; a = (1 - u); return a ** 3 * p0 + 3 * a * a * u * p1 + 3 * a * u * u * p2 + u ** 3 * p3
def flow_path(src, m, u):
    p0 = src; p1 = src + np.float32([340, 0]); p2 = np.c_[np.full(len(src), m[0] - 260), m[1] + (src[:, 1] - 600) * .22]; return bez(p0, p1, p2, np.broadcast_to(m, src.shape), u)
_PT = {}
def particles_for(tag, nper=900):
    if tag in _PT: return _PT[tag]
    rng = RNG(7 if tag == 'B' else 8); n = 40 * nper
    P = dict(src=np.repeat(np.arange(40), nper), dl=rng.uniform(0, .22, n).astype(np.float32), du=rng.uniform(.30, .46, n).astype(np.float32),
             sp=rng.uniform(10, 110, n).astype(np.float32), ph=rng.uniform(0, 6.28, n).astype(np.float32), off=rng.normal(0, 6, (n, 2)).astype(np.float32),
             col=np.where(rng.random((n, 1)) < .45, [1.0, .80, .52], np.where(rng.random((n, 1)) < .7, [.70, .82, 1.0], [1, 1, 1])).astype(np.float32),
             b=rng.uniform(.25, .9, n).astype(np.float32), s=rng.uniform(.6, 1.1, n).astype(np.float32))
    _PT[tag] = P; return P
def drum_pos(tf, f0, f1, target):
    """continuous digit index of the drum. spins from f0, decelerates over 4 beats, locks at f1 with 15% overshoot + 10f settle"""
    T_ = sec(f1 - f0); v0 = 24.0; D = v0 * T_ / 2.2; s_end = 20 + target
    if tf < f1: u = clamp((tf - f0) / (f1 - f0)); return s_end - D * (1 - u) ** 2.2, v0 * (1 - u) ** 1.2
    tau = tf - f1
    if tau >= 10: return float(s_end), 0.0
    return s_end + .15 * math.sin(math.pi * tau / 5.0) * math.exp(-tau / 3.2) / .63, 0.0
def sc_labels(tf, which):
    t = sec(tf); A = which == 'A'; f0 = B(30) if A else B(34); fend = B(34) if A else B(42)
    flows = [B(31), B(32)] if A else [B(35), B(36), B(37)]; fcol = B(33) if A else B(38)
    lay = lab_layout(LABELS_A if A else LABELS_B, drum=not A); m = mouth(lay)
    buf = deep_bg(t, neb=.85, star_pulse=beat_env(tf, .2, 30, 42) * .15)
    AL.clear(); ci = clamp((tf - f0) / 14)
    def per(i, g, p): u = (tf - f0 - i) / 12; return 0, 8 * (1 - outCubic(u)), pop(u, .94, .04), 1.0   # hard cut-in, staggered pop
    draw_layout(AL, lay['La'], W * .05 + 40, LAB_LY, align='l', per=per, alpha=.78)
    # right label (static or prefix + digit drum)
    if A: draw_layout(AL, lay['Lb'], lay['rx1'], LAB_RY, align='r', per=per)
    else:
        draw_layout(AL, lay['Lp'], lay['rx1'] - lay['cellw'] - .03 * lay['Lp'].size, LAB_RY, align='r', per=per)
        s, v = drum_pos(tf, f0, fcol, int(VERSION[-1])); dcx = lay['rx1'] - lay['cellw'] / 2; pitch = LAB_CAP * 1.35
        dr = Alpha(); base = math.floor(s)
        for j in (-1, 0, 1, 2):
            d = (base + j) % 10; off = (base + j - s) * pitch
            if abs(off) < pitch * 1.2: draw_layout(dr, lay['dig'][d], dcx, LAB_RY + off, alpha=ci)
        if dr.bb:
            y0, y1, x0, x1 = dr.bb; reg = dr.a[y0:y1, x0:x1]
            bl = int(min(pitch * 1.6, v * pitch / FPS * 1.1))
            if bl >= 2: reg = cv2.blur(reg, (1, bl))
            yy = np.arange(y0, y1, dtype=np.float32)[:, None] - LAB_RY; hw = LAB_CAP * .66
            reg = reg * np.clip((hw - np.abs(yy)) / 7, 0, 1)   # odometer window
            AL.put(reg.copy(), x0, y0)
    comp_alpha(buf, AL, WHITE, glow=.12)
    # dot field
    P = particles_for(which); pt_mode = not A
    alive = np.ones(40, bool); depart = np.full(40, 1e9)
    for j, ff in enumerate(flows):
        c = 7 - j; idx = np.nonzero(FIELD_COL == c)[0]; depart[idx] = ff + (np.arange(len(idx)) * 2)
    rest = depart > 1e8; depart[rest] = fcol - 14 + (7 - FIELD_COL[rest]) * 1.0
    appear = np.array([outBack((tf - f0 - 2 * FIELD_COL[i] - 3) / 6, 1.4) for i in range(40)], np.float32)
    du_dot = 22.0
    if not pt_mode:
        ant = np.clip((tf - depart + 4) / 4, 0, 1); ant = np.where(tf < depart, np.sin(np.pi * ant) * 7, 0)
        u = np.clip((tf - depart) / np.where(rest, fcol - depart, np.minimum(du_dot, fcol - depart)), 0, 1); e = np.array([inOutCubic(v) for v in u], np.float32)
        pos = flow_path(FIELD, m, e); pos[:, 0] -= ant
        live = (u < 1) & (appear > 0); r = 9.5 * appear * (1 - .75 * e)
        cols = np.array(PASTELS)[np.arange(40) % 6] * .35 + .7
        splat_d(buf, pos[live, 0], pos[live, 1], r[live], np.c_[cols[live], np.ones(live.sum())])
        splat_g(buf, pos[live, 0], pos[live, 1], 9 * appear[live], cols[live] * .22)
        arrived = ((u >= 1) & ~rest).sum()
    else:
        # galaxy-like particle funnel (thousands)
        dd = depart[P['src']]; rs = rest[P['src']]; dl = np.where(rs, P['dl'] * .25, P['dl']); rel = sec(tf - dd) - dl
        durr = np.maximum(.05, np.where(rs, sec(fcol - dd) - dl, np.minimum(P['du'], sec(fcol - dd) - dl)))
        uu = np.clip(rel / durr, 0, 1); e = uu * uu * (3 - 2 * uu)
        live = (rel > 0) & (uu < 1)
        src = FIELD[P['src']] + P['off']; pth = flow_path(src[live], m, e[live])
        perp = P['sp'][live] * (1 - e[live]) ** .9 * np.sin(P['ph'][live] + 6.283 * 1.6 * e[live]); perp2 = P['sp'][live] * .35 * (1 - e[live]) * np.cos(P['ph'][live] + 6.283 * 1.6 * e[live])
        x = pth[:, 0] + perp2; y = pth[:, 1] + perp
        bb = P['b'][live] * (.6 + .6 * np.sin(P['ph'][live] * 3 + t * 9) ** 2)
        splat_bl(buf, x, y, P['col'][live] * bb[:, None] * 2.2)
        splat_g(buf, x[::3], y[::3], 1.3, P['col'][live][::3] * (bb[::3, None] * .55))
        # source dots dissolve as their particles leave
        frac_left = np.clip(1 - sec(tf - depart) / .18, 0, 1); r = 9.5 * appear * frac_left
        cols = np.array(PASTELS)[np.arange(40) % 6] * .35 + .7; vis = r > .3
        splat_d(buf, FIELD[vis, 0], FIELD[vis, 1], r[vis], np.c_[cols[vis], np.ones(vis.sum())])
        splat_g(buf, FIELD[vis, 0], FIELD[vis, 1], 9 * appear[vis], cols[vis] * .22)
        arrived = (sec(tf - depart) > .5).sum()
    # funnel mouth nucleus / the ONE point
    if tf < fcol:
        draw_point(buf, m[0], m[1], .35 + .02 * arrived, .25 + .03 * arrived, col=np.float32([.9, .93, 1.0]), halo=.5)
    else:
        cu = clamp((tf - fcol) / 6); col = WGOLD * (1 - cu) + BLUE2 * cu
        ps = pop((tf - fcol) / 12, 1.8, .10) * (1 + .25 * (env(tf, B(39), .25) + env(tf, B(40), .25)) * (not A))
        if not A and tf >= B(41):   # gold-white bloom fills the frame
            v = (tf - B(41)) / (fend - B(41)); g = inCubic(v); col = BLUE2 * (1 - outCubic(v * 2)) + WGOLD * outCubic(v * 2)
            sprite(buf, SP['glow'], m[0], m[1], 1 + 30 * g, col * (1.5 + 3 * g)); ps *= 1 + 3 * g
            buf *= 1 - .92 * g; buf += .92 * g * np.float32([1, .93, .8])
        draw_point(buf, m[0], m[1], ps, 1.25, col=col)
        if not A:   # thin shockwave ring
            ru = sec(tf - fcol) / .7
            if ru < 1:
                rr = 20 + 760 * outCubic(ru); ang = np.linspace(0, 2 * np.pi, 1800, endpoint=False)
                splat_g(buf, m[0] + rr * np.cos(ang), m[1] + rr * np.sin(ang), 1.4, BLUE2 * (.55 * (1 - ru) ** 1.5))
    return buf

# ---- MONTAGE
def sc_m_galaxy(tf):
    f0 = B(42); dt = sec(tf - f0); t = sec(tf); buf = deep_bg(t, neb=.55, zoom=1 + .02 * dt)
    galaxy_layer(buf, t + 3, u=1.0, dist=lerp(2.15, 1.45, inOutCubic(dt / .83)), yaw=1.3 + .7 * dt, inc=.92, roll=.15 - .2 * dt)
    w = 1 - outCubic((tf - f0) / 12)
    if w > 0: buf *= 1 - .92 * w; buf += .92 * w * np.float32([1, .93, .8])
    return buf
def _p7_extra(buf, Mb, Ms, tf, u): pass
SHOT_P7 = _photo_shot('P7', B(44), B(46), 1.02, 1.12, (.52, .58), (.55, .52), orb=(10, 4))
def _p5_extra(buf, Mb, Ms, tf, u):
    P = load_photo('P5'); s = P['meta']['sun']; x, y = Mb[0, 0] * s[0] + Mb[0, 2], Mb[1, 1] * s[1] + Mb[1, 2]; g = .3 + 1.0 * inOutCubic(u)
    sprite(buf, SP['glow'], x, y, 1.2 + 2.5 * g, np.float32([1, .72, .45]) * (.35 * g)); sprite(buf, SP['streak'], x, y, .8 + .8 * g, np.float32([1, .85, .7]) * (.8 * g))
    sprite(buf, SP['rays'], x, y, .6 + 1.4 * g, np.float32([1, .9, .78]) * (.55 * g))
SHOT_P5 = _photo_shot('P5', B(48), B(50), 1.00, 1.15, (.47, .52), (.49, .51), orb=(8, 3), extra=_p5_extra)
SHOT_P6 = _photo_shot('P6', B(52), B(54), 1.00, 1.12, (.42, .52), (.56, .48), orb=(12, 4))
ORB_RNG = RNG(9)
def build_orbit():
    rng = ORB_RNG; arcs = [((CX, 590), 800, 230, -.20), ((CX, 520), 660, 300, .30)]; xs, ys, ss, cs, bs, ph = [], [], [], [], [], []
    for (c, a, b, rot) in arcs:
        cl = rng.uniform(0, 2 * np.pi, 46)
        for k in range(46):
            n = 15; th = cl[k] + rng.normal(0, .07, n); jit = rng.normal(0, 10, n)
            x = a * np.cos(th); y = b * np.sin(th); nx, ny = np.cos(th) / a, np.sin(th) / b; nn = np.hypot(nx, ny); x += jit * nx / nn; y += jit * ny / nn
            xr = c[0] + x * math.cos(rot) - y * math.sin(rot); yr = c[1] + x * math.sin(rot) + y * math.cos(rot)
            xs += list(xr); ys += list(yr); ss += list(rng.uniform(.7, 1.8, n)); bs += list(rng.uniform(.25, 1.0, n)); ph += list(rng.uniform(0, 6.28, n))
            cs += list(np.where(rng.random((n, 1)) < .5, [1, .82, .5], np.where(rng.random((n, 1)) < .6, [1, 1, 1], [.75, .85, 1])))
    return dict(arcs=arcs, x=np.float32(xs), y=np.float32(ys), s=np.float32(ss), c=np.float32(cs), b=np.float32(bs), ph=np.float32(ph))
ORB = build_orbit()
NAVY_BG = None
def sc_orbit(tf):
    global NAVY_BG
    if NAVY_BG is None:
        Y, X = np.mgrid[:H, :W].astype(np.float32); r = np.sqrt(((X - CX) / W) ** 2 + ((Y - CY * 1.1) / H) ** 2)
        NAVY_BG = (NAVY[None, None, :] * (1.3 - .9 * r[..., None]) + np.float32([.03, .05, .12]) * np.exp(-r * 4)[..., None]).astype(np.float32)
    f0 = B(46); f1 = B(48); u = (tf - f0) / (f1 - f0); t = sec(tf)
    buf = NAVY_BG.copy(); L = STARS[1]
    q = np.zeros((H // 4, W // 4), np.float32)
    for (c, a, bb_, rot) in ORB['arcs']:
        d_ = 1 + .03 * u; cv2.ellipse(q, (int(c[0] / 4 * 16), int(c[1] / 4 * 16)), (int(a * d_ / 4 * 16), int(bb_ * d_ / 4 * 16)), math.degrees(rot), 0, 360, 1.0, 2, cv2.LINE_AA, 4)
    q = cv2.GaussianBlur(q, (0, 0), 1.5) + cv2.GaussianBlur(q, (0, 0), 6) * 1.5; buf += cv2.resize(q, (W, H))[..., None] * np.float32([.55, .45, .3]) * .5; splat_g(buf, L['x'][:400] - 6 * t, L['y'][:400], L['s'][:400], L['c'][:400] * L['b'][:400, None] * .6)
    o = ORB; drift = 1 + .03 * u; x = CX + (o['x'] - CX) * drift; y = CY + (o['y'] - CY) * drift
    b = o['b'] * (.55 + .45 * np.sin(o['ph'] + t * 2.5)); splat_g(buf, x, y, o['s'], o['c'] * b[:, None] * 1.5)
    for i in range(0, len(x), 47): sprite(buf, SP['twinkle'], x[i], y[i], .7, o['c'][i] * (.35 * b[i]))
    (c, a, bb, rot) = o['arcs'][0]
    def arcp(th): xx, yy = a * math.cos(th), bb * math.sin(th); return c[0] + (xx * math.cos(rot) - yy * math.sin(rot)) * drift, c[1] + (xx * math.sin(rot) + yy * math.cos(rot)) * drift
    th0 = 2.7 + 2 * math.pi * inOutCubic(u)
    tr = np.linspace(0, 1, 120); txy = np.array([arcp(th0 - 1.4 * v * min(1, u * 3 + .1)) for v in tr], np.float32)
    splat_g(buf, txy[:, 0], txy[:, 1], 3 + 9 * (1 - tr), np.outer((1 - tr) ** 2 * .30, [1, .75, .4]))
    ox, oy = arcp(th0); sprite(buf, SP['glow'], ox, oy, .9, np.float32([1, .7, .35]) * .9); draw_point(buf, ox, oy, 2.0, 1.3, col=np.float32([1, .78, .42]))
    return buf
def sc_halftone(tf):
    f0 = B(50); t = sec(tf - f0); buf = np.empty((H, W, 3), np.float32); buf[:] = WHITE
    sp = 38.0; gx, gy = np.meshgrid(np.arange(-1, W / sp + 2) * sp + 7, np.arange(-1, H / sp + 2) * sp + 9); gx, gy = gx.ravel() + 4 * t, gy.ravel() - 2 * t
    d = np.hypot(gx - CX, gy - CY); ph = d / 330 - t * 2.4
    w = .5 + .5 * np.cos(2 * np.pi * ph); front = np.exp(-((d - t * 1500) / 90) ** 2)
    r = 2.0 + 9.0 * w ** 2 * np.clip(1.3 - d / 1600, .3, 1) + 5 * front
    bf = env(tf, f0, .35, 1); col = np.outer(1 - front * bf * 1.6, BLACK) + np.outer(np.clip(front * bf * 1.6, 0, 1), BLUE)
    sh = np.zeros((H // 4, W // 4), np.float32); mask_d(sh, (gx + 3) / 4, (gy + 5) / 4, r / 4, .55); sh = cv2.GaussianBlur(sh, (0, 0), 1.6)
    buf *= (1 - .16 * cv2.resize(sh, (W, H)))[..., None]
    splat_d(buf, gx, gy, r, np.c_[col, np.ones(len(gx))])
    if bf > 0: buf = buf * (1 - .18 * bf) + BLUE * (.18 * bf)
    return buf
def sc_swell(tf):
    t = sec(tf); buf = deep_bg(t); f0 = B(54); f1 = B(55)
    if tf < f1:
        R = POINT_R + (.30 * H - POINT_R) * pop((tf - f0) / 8, 0, .05, .5); br = 1 + .05 * math.sin(sec(tf - f0) * 9)
        sprite(buf, SP['glow'], CX, CY, R / 60 * 1.6, WGOLD * .55); splat_d(buf, [CX], [CY], [R * br], np.r_[np.float32([1, .96, .88]), 1])
        splat_g(buf, [CX], [CY], [R * .5], np.float32([1, .85, .6]) * .25)
        return buf
    # split into three glowing dots, bounce in sequence (4 frames apart)
    u = (tf - f1) / 5; R = lerp(.30 * H, 44, outCubic(u)); gap = 175 * pop(u, 0, .06)
    for j in range(3):
        x = CX + (j - 1) * gap; b0 = f1 + 3 + 4 * j; v = (tf - b0) / 14; hy = 0
        if 0 < v < 1: hy = -95 * math.sin(math.pi * v) ** 1.3 + (6 * math.sin(math.pi * clamp(v / .15)) if v < .15 else 0)
        sprite(buf, SP['glow'], x, CY + hy, R / 60 * 1.2, WGOLD * .45); splat_d(buf, [x], [CY + hy], [R], np.r_[np.float32([1, .96, .88]), 1])
    return buf
def sc_confetti_white(tf):
    global CONF_W
    if CONF_W is None: CONF_W = build_burst('conf_w', 200, 10, 11, 24, 900, 2600, sec(B(56)), .5, (CX, 1e6 + H, 1e6))
    S, ci = CONF_W; buf = np.empty((H, W, 3), np.float32); buf[:] = WHITE; t = sec(tf) + .5 / FPS; p = sim_at(S, t); r = S['rad'] * clamp((tf - B(56) + 1) / 2)
    sh = np.zeros((H // 4, W // 4), np.float32); mask_d(sh, (p[:, 0] + 3) / 4, (p[:, 1] + 8) / 4, r / 4, .6); sh = cv2.GaussianBlur(sh, (0, 0), 1.8)
    buf *= (1 - .18 * cv2.resize(sh, (W, H)))[..., None]
    splat_d(buf, p[:, 0], p[:, 1], r, np.c_[np.array(PASTELS)[ci] * .84 + np.float32([.02, .02, .06]), np.ones(len(r))])
    return buf
def sc_dot(tf):
    f0 = B(57); f1 = B(58); buf = np.empty((H, W, 3), np.float32); buf[:] = WHITE; r = .025 * H * (1 + .015 * math.sin(sec(tf - f0) * 5)) * (1 - .1 * inOutCubic((tf - (f1 - 6)) / 6))
    x, y = CX + 2 * sec(tf - f0), CY
    sh = np.zeros((H // 4, W // 4), np.float32); mask_d(sh, [x / 4], [(y + 7) / 4], [r / 4], [.7]); sh = cv2.GaussianBlur(sh, (0, 0), 2.2)
    buf *= (1 - .16 * cv2.resize(sh, (W, H)))[..., None]; splat_d(buf, [x], [y], [r], np.r_[BLACK, 1]); return buf

# ---- H4 closing
H4_CAP = .11 * H; H4_CY = 440.0
def sc_closing(tf):
    global CONF_H4
    f0 = B(58); t = sec(tf); dt = sec(tf - f0); fdust = B(64); fend = fr(26.8)
    if CONF_H4 is None: CONF_H4 = build_burst('conf_h4', 300, 11, 4.5, 8.0, 450, 1600, sec(f0), 2.6, (CX, LIMB_CY, LIMB_R))
    sink = 560 * inCubic((tf - fdust) / (fend - fdust)); z = 1.0 + .03 * inOutCubic(dt / 2.5); off = (-6 * dt, sink)
    buf, _ = limb_scene(t, z, off, sun_g=.45 + .1 * beat_env(tf, .3, 58, 64), pulse=beat_env(tf, .25, 58, 64) / 2, neb=.45)
    S, ci = CONF_H4; p = sim_at(S, t + .5 / FPS); ra = clamp((tf - f0 + 1) / 2); x, y = w2s(p[:, 0], p[:, 1], z, off)
    splat_d(buf, x, y, S['rad'] * ra * z, np.c_[np.array(PASTELS)[ci], np.ones(len(x))])
    L = LAY(NAME, 'SemiBold', H4_CAP, .06); Lt = LAY(TAIL, 'Light', .05 * H, .2); dv = (tf - fdust) / (fend - 2 - fdust)
    pc_y = H4_CY + H4_CAP / 2 + 80; tail_y = pc_y + 78
    ta = 1.0 if dv <= 0 else 1 - clamp(dv * 4)
    if ta > 0:
        AL.clear(); pul = 1 + .012 * beat_env(tf, .2, 59, 64)
        def per(i, g, p_): u = (tf - f0 - 2 * i * .5) / 18; return 0, 0, pop(u, .92, .03) * pul, outCubic(u * 2)
        draw_layout(AL, L, CX, H4_CY, per=per, alpha=ta); comp_alpha(buf, AL, WHITE, glow=.2 * (1 + .5 * beat_env(tf, .25, 59, 64)))
        ua = (tf - B(60)) / 16
        if ua > 0: AL2.clear(); draw_layout(AL2, Lt, CX, tail_y + 8 * (1 - outCubic(ua)), alpha=outCubic(ua) * ta); comp_alpha(buf, AL2, WHITE, glow=.1)
        pu = (tf - B(59)) / 14
        if pu > 0: draw_point(buf, CX, pc_y - 26 * (1 - outCubic(pu)), pop(pu, .2, .12) * (1 + .2 * beat_env(tf, .25, 60, 64)), ta * 1.1, col=BLUE2, halo=.9)
    if dv > 0:   # letters break into dust that flows into the centre
        D = closing_dust(L, Lt, pc_y, tail_y); e = np.clip((dv * 1.15 - D['dl']) / .85, 0, 1); e = e * e * (3 - 2 * e)
        rot = e * D['sw']; dx, dy = D['x'] - CX, D['y'] - CY; k = 1 - e
        px = CX + k * (dx * np.cos(rot) - dy * np.sin(rot)); py = CY + k * (dx * np.sin(rot) + dy * np.cos(rot))
        a = (1 - e ** 3) * clamp(dv * 6); splat_bl(buf, px, py, D['c'] * a[:, None]); splat_g(buf, px[::5], py[::5], 1.0, D['c'][::5] * (a[::5, None] * .4))
        draw_point(buf, CX, CY, .3 + .7 * inOutCubic(dv), .3 + .7 * inOutCubic(dv))
        bl = smooth(0, 1, (dv - .25) / .75)
        if bl > 0: buf = buf * (1 - bl) + frame0_scene() * bl
    return buf
_DUST = {}
def closing_dust(L, Lt, pc_y, tail_y):
    if 'x' in _DUST: return _DUST
    al = Alpha(); draw_layout(al, L, CX, H4_CY); draw_layout(al, Lt, CX, tail_y); ys, xs = np.nonzero(al.a > .5); rng = RNG(12)
    sel = rng.choice(len(xs), min(6000, len(xs)), replace=False); x = xs[sel].astype(np.float32) + rng.random(len(sel)).astype(np.float32); y = ys[sel].astype(np.float32) + rng.random(len(sel)).astype(np.float32)
    _DUST.update(x=x, y=y, dl=(np.abs(x - CX) / W * .25 + rng.random(len(x)) * .08).astype(np.float32), sw=rng.uniform(.6, 1.6, len(x)).astype(np.float32),
                 c=np.where(rng.random((len(x), 1)) < .5, [1, .95, .85], [1, .82, .55]).astype(np.float32) * 1.2)
    return _DUST
_F0 = []
def frame0_scene():
    if not _F0: _F0.append(sc_deep_open(0))
    return _F0[0]

# ---------------------------------------------------------------- timeline
SCENES = [(0, B(2), 'DEEP', sc_deep_open), (B(2), B(6), 'HOOK', sc_hook), (B(6), B(10), 'GALAXY', sc_galaxy_birth), (B(10), B(15), 'PHOTO', sc_p1),
          (B(15), B(26), 'LIMB', sc_limb), (B(26), B(30), 'PHOTO', sc_barrage), (B(30), B(34), 'LABELS', lambda tf: sc_labels(tf, 'A')),
          (B(34), B(42), 'LABELS', lambda tf: sc_labels(tf, 'B')), (B(42), B(44), 'GALAXY', sc_m_galaxy), (B(44), B(46), 'PHOTO', SHOT_P7),
          (B(46), B(48), 'ORBIT', sc_orbit), (B(48), B(50), 'PHOTO', SHOT_P5), (B(50), B(52), 'WHITE', sc_halftone), (B(52), B(54), 'PHOTO', SHOT_P6),
          (B(54), B(56), 'DEEP', sc_swell), (B(56), B(57), 'WHITE', sc_confetti_white), (B(57), B(58), 'WHITE', sc_dot), (B(58), NF, 'LIMB', sc_closing)]
LOOP_HOLD = fr(26.8)
HERO = [(B(2), B(6)), (B(21), B(26)), (B(37), B(42)), (B(58), LOOP_HOLD)]
CUTS = sorted({s[0] for s in SCENES[1:]} | {B(27), B(28), B(29), B(44), B(55)})
SNAPS = [B(6), B(22), B(23), B(30) - 8, B(33), B(38), B(41), B(54), B(55), B(56), B(58), B(64)]
def scene_of(f):
    for (a, b, kind, fn) in SCENES:
        if a <= f < b: return kind, fn, a
    return SCENES[-1][2], SCENES[-1][3], SCENES[-1][0]
def subN(f):
    if 'FORCE_N' in os.environ: return int(os.environ['FORCE_N'])
    if f == 0 or f >= LOOP_HOLD: return 1
    if any(a <= f < b for a, b in HERO): return 8
    if any(0 <= f - e < 6 for e in CUTS + SNAPS): return 4
    return 1

# ---------------------------------------------------------------- post: bloom, flash, chroma, vignette, grain (12 Hz), watermark, dither
_VIG = {}
def vignette(amt):
    if amt not in _VIG:
        Y, X = np.mgrid[:H, :W].astype(np.float32); r2 = ((X - CX) / CX) ** 2 * .8 + ((Y - CY) / CY) ** 2 * .8; _VIG[amt] = (1 - amt * np.clip(r2, 0, 1.6) / 1.6).astype(np.float32)[..., None]
    return _VIG[amt]
_GR = {}
def grain(i):
    if i not in _GR:
        if len(_GR) > 4: _GR.clear()
        g = RNG(1000 + i).standard_normal((H // 2, W // 2)).astype(np.float32); g = np.clip(g, -2.2, 2.2) * (.012 / 2.2)
        _GR[i] = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)
    return _GR[i]
_DI = []
def dither(f):
    if not _DI:
        for j in range(4): r = RNG(2000 + j); _DI.append((r.random((H, W, 3), np.float32) - r.random((H, W, 3), np.float32)))
    return _DI[f % 4]
_WM = {}
def watermark():
    if not _WM:
        fnt = font('Medium', int(round(.0175 * H))); b = fnt.getbbox(USER, anchor='ls'); pad = 4
        im = Image.new('L', (b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad)); ImageDraw.Draw(im).text((pad - b[0], pad - b[1]), USER, font=fnt, fill=255, anchor='ls')
        m = np.asarray(im, np.float32) / 255; yb = int(H * .95); xr = int(W * .95)
        _WM.update(m=m, x0=xr - (m.shape[1] - pad), y0=yb - (pad - b[1]))
    return _WM
def pump(tf):
    best = 0.0
    for k in range(65):
        if BF[k] > tf: break
        best = max(best, .008 * LVL(k) * env(tf, BF[k], .12, 1))
    return best
def post(acc, f, kind):
    light = kind == 'WHITE'
    # bloom (threshold + 3 blur levels at quarter res)
    if not light:
        q = cv2.resize(acc, (W // 4, H // 4), interpolation=cv2.INTER_AREA); q = np.maximum(q - .62, 0)
        strength = .55 if kind != 'PHOTO' else .42
        if kind == 'PHOTO' and B(26) <= f < B(30):
            c0 = max(c for c in [B(26), B(27), B(28), B(29)] if c <= f); strength *= 1 + 1.4 * math.exp(-(f - c0) / 6)
        bl = cv2.GaussianBlur(q, (0, 0), 3) * .5 + cv2.GaussianBlur(q, (0, 0), 10) * .35 + cv2.GaussianBlur(q, (0, 0), 28) * .3
        acc += cv2.resize(bl, (W, H), interpolation=cv2.INTER_LINEAR) * strength
    # soft highlight shoulder (keeps blooms creamy, never harsh clipping)
    np.maximum(acc, 0, out=acc); hi = acc > .82
    if hi.any(): acc[hi] = .82 + .18 * (1 - np.exp(-(acc[hi] - .82) / .18))
    # beat pump (+0.8% / x2 / x3)
    p = pump(f)
    if p > 1e-4:
        s = 1 + p; M = np.float32([[s, 0, CX * (1 - s)], [0, s, CY * (1 - s)]]); acc = cv2.warpAffine(acc, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    # level-3 flash (2 frames) + chromatic offset (4 frames)
    for k in L3:
        d = f - BF[k]
        if 0 <= d < 2:
            if light or acc.mean() > .5: acc = acc * .82 + BLUE * .18
            else: a = .35 if d == 0 else .22; acc = acc * (1 - a) + a
        if 0 <= d < 4:
            o = 2 if d < 2 else 1; acc[:, o:, 0] = acc[:, :-o, 0].copy(); acc[:, :-o, 2] = acc[:, o:, 2].copy()
    acc *= vignette(.035 if light else .06)
    if not light:
        g = grain(f * 12 // FPS); lum = acc.mean(2); wgt = np.clip((.92 - lum) / .15, 0, 1); acc += (g * wgt)[..., None]
    else:
        g = grain(f * 12 // FPS); lum = acc.mean(2); wgt = np.clip((.85 - lum) / .2, 0, 1); acc += (g * wgt)[..., None]
    wm = watermark(); y0, x0 = wm['y0'], wm['x0']; h, w = wm['m'].shape; reg = acc[y0:y0 + h, x0:x0 + w]
    lumr = float(reg.mean()); c = np.float32([.06, .06, .08]) if lumr > .55 else np.float32([1, 1, 1]); a = wm['m'][..., None] * .55
    reg *= 1 - a; reg += a * c
    out = acc * 255; out += dither(f); np.clip(out, 0, 255, out=out); out += .5
    return out.astype(np.uint8)

def render_frame(f, raw=False):
    if f >= LOOP_HOLD: f = 0
    kind, fn, a = scene_of(f); N = subN(f); acc = None
    for i in range(N):
        tf = f + (.5 * i / N if N > 1 else 0.0)
        img = fn(tf)
        if acc is None: acc = img.copy() if N > 1 else img
        else: acc += img
    if N > 1: acc *= 1 / N
    return acc if raw else post(acc, f, kind)

# ---------------------------------------------------------------- hits.json (beat grid, cuts, scripted events, physics impacts)
def build_hits():
    beats = [dict(k=k, t=BF[k] / FPS, f=BF[k], lvl=LVL(k)) for k in range(65)]
    cuts = [dict(t=c / FPS, f=c) for c in CUTS]
    ev = []
    def E(tp, f, **kw): ev.append(dict(type=tp, t=f / FPS, f=f, **kw))
    E('hook_thock', B(2)); E('shhk', B(2))
    E('galaxy_swell', B(6), t1=B(10) / FPS)
    for k in (7, 8, 9): E('ring_shimmer', B(k))
    E('pad', B(10), t1=B(15) / FPS)
    E('riser', B(20), t1=B(22) / FPS); E('drop', B(22)); E('whomp', B(23))
    for i, k in enumerate((26, 27, 28, 29)): E('barrage_tok', B(k), step=i)
    E('blip_up', B(33), t_end=B(33) / FPS); E('tok', B(33))
    # drum ticks: every digit crossing (<= 1 per 50 ms), from the same drum curve the picture uses
    last = -1; lt = -1.0
    for f in range(B(34), B(38)):
        for sub in range(4):
            tf = f + sub / 4; s, v = drum_pos(tf, B(34), B(38), int(VERSION[-1]))
            if last >= 0 and math.floor(s) != last and tf / FPS - lt > .05: E('drum_tick', int(tf)); ev[-1]['t'] = tf / FPS; lt = tf / FPS
            last = math.floor(s)
    E('blip_up', B(38), t_end=B(38) / FPS); E('lock', B(38)); E('thoom', B(38))
    E('confetti_sparkle', B(56)); E('blip_up', B(58), t_end=B(58) / FPS); E('tok', B(58)); E('confetti_sparkle', B(58)); E('closing_swell', B(58)); E('blip_down', B(64))
    # rain impacts (visible, <= 3 per 40 ms)
    S = rain_data()['S']; imp = S['imp']; imp = imp[np.argsort(imp[:, 0])]; out = []; rng = RNG(13)
    for (t, x, y, v) in imp:
        if not (sec(B(15)) <= t < sec(B(21))) or not (0 <= x < W): continue
        if sum(1 for o in out if t - o['t'] < .040) >= 3: continue
        out.append(dict(t=float(t), x=float(x / W), v=float(v), pitch=float(900 + 1300 * rng.random())))
    return dict(w=W, h=H, fps=FPS, dur=DUR, nf=NF, seed=SEED, beats=beats, cuts=cuts, events=ev, impacts=out)

# ---------------------------------------------------------------- CLI
def prep():
    t0 = time.time(); [load_photo(p) for p in PHOTO_FILES]; rain_data(); h2_data()
    global CONF_W, CONF_H4
    CONF_W = build_burst('conf_w', 200, 10, 11, 24, 900, 2600, sec(B(56)), .5, (CX, 1e6 + H, 1e6))
    CONF_H4 = build_burst('conf_h4', 300, 11, 4.5, 8.0, 450, 1600, sec(B(58)), 2.6, (CX, LIMB_CY, LIMB_R)); print(f'prep done {time.time() - t0:.1f}s')
if __name__ == '__main__':
    import argparse, subprocess
    ap = argparse.ArgumentParser(); ap.add_argument('--from', dest='f0', type=int); ap.add_argument('--to', dest='f1', type=int); ap.add_argument('--out')
    ap.add_argument('--stills'); ap.add_argument('--outdir', default='stills'); ap.add_argument('--time'); ap.add_argument('--hits'); ap.add_argument('--prep', action='store_true')
    a = ap.parse_args()
    if a.prep: prep()
    if a.hits: json.dump(build_hits(), open(a.hits, 'w'), indent=1); print('hits ->', a.hits)
    if a.stills:
        os.makedirs(a.outdir, exist_ok=True)
        for f in map(int, a.stills.split(',')): cv2.imwrite(os.path.join(a.outdir, f'f{f:05d}.jpg'), render_frame(f)[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 92])
        print('stills ->', a.outdir)
    if a.time:
        res = {}
        for f in map(int, a.time.split(',')):
            t0 = time.time(); render_frame(f); ms = time.time() - t0; k = f'{scene_of(f)[0]}/N{subN(f)}'; res.setdefault(k, []).append(ms)
        for k, v in res.items(): print(f'{k:14s} {sum(v) / len(v):.3f} s/frame ({len(v)} frames)')
    if a.f0 is not None:
        f0, f1 = a.f0, min(a.f1, NF); outp = a.out or f'segs/seg_{f0:05d}_{f1:05d}.mkv'; os.makedirs(os.path.dirname(outp) or '.', exist_ok=True); tmp = outp.replace('.mkv', '.part.mkv')
        ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'mjpeg', '-q:v', '2', '-pix_fmt', 'yuvj444p', tmp], stdin=subprocess.PIPE)
        t0 = time.time()
        for f in range(f0, f1):
            ff.stdin.write(render_frame(f).tobytes())
            if (f - f0) % 30 == 29: print(f'[{f0}-{f1}] {f + 1 - f0}/{f1 - f0} {(time.time() - t0) / (f + 1 - f0):.3f} s/frame', flush=True)
        ff.stdin.close(); assert ff.wait() == 0; os.replace(tmp, outp); print(f'segment {outp}: {f1 - f0} frames in {time.time() - t0:.1f}s')
