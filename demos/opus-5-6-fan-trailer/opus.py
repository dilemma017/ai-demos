# Procedural renderer for "Claude Opus 5.6" fan concept edit (26.75 s, 1920x1080, 30 fps)
import math, functools
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1920, 1080, 30
DUR = 26.75
DUR = 26.40
NF = int(round(DUR * FPS))          # 792 frames = 26.40 s
B0, BEAT = 0.240, 0.857
def beat(k): return B0 + BEAT * k
def fr(T): return int(T * FPS + 0.5)
def ft(T): return fr(T) / FPS       # frame-quantised time

FONT_DIR = Path(__file__).resolve().parent / "fonts"
FONT = {w: str(FONT_DIR / f"Newsreader-{w}.ttf") for w in (300, 400, 500)}
MONO = str(FONT_DIR / "DejaVuSansMono.ttf")

def C(h): return np.array([int(h[i:i+2], 16) / 255 for i in (1, 3, 5)], np.float32)
CREAM, CORAL, INK, NAVY, SAGE = C("#F0EEE6"), C("#D97757"), C("#141413"), C("#0B1020"), C("#9DB39A")
GOLD = C("#E2A75E")

YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def ease_out(u, p=3): u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** p
def ease_io(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)

def fbm(h, w, seed, base=6, oct=5):
    rng = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); a = 1.0; tot = 0
    for o in range(oct):
        g = rng.random((base * 2 ** o + 1, int(base * 2 ** o * w / h) + 1)).astype(np.float32)
        out += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); tot += a; a *= 0.5
    out /= tot; out -= out.min(); out /= out.max(); return out

def cam(img, s=1.0, dx=0.0, dy=0.0, cx=W / 2, cy=H / 2):
    if abs(s - 1) < 1e-4 and abs(dx) < 1e-3 and abs(dy) < 1e-3: return img
    M = np.float32([[s, 0, (1 - s) * cx + dx], [0, s, (1 - s) * cy + dy]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

# ---------------- text ----------------
@functools.lru_cache(maxsize=None)
def _font(w, size): return ImageFont.truetype(FONT[w], size)

@functools.lru_cache(maxsize=None)
def arc_text(text, size, weight, cx, cy, R, lift, track):
    """glyphs placed on a circle; returns (mask crop float32, x0, y0)"""
    f = _font(weight, size); tr = track * size
    advs = [f.getlength(ch) for ch in text]; L = sum(advs) + tr * (len(text) - 1)
    big = Image.new("L", (W, H), 0); S = int(size * 2.6); s = -L / 2; rr = R + lift
    for ch, a in zip(text, advs):
        sc = s + a / 2; phi = sc / rr; s += a + tr
        if ch == " ": continue
        g = Image.new("L", (S, S), 0); ImageDraw.Draw(g).text((S / 2, S / 2), ch, font=f, anchor="ms", fill=255)
        g = g.rotate(-math.degrees(phi), resample=Image.BICUBIC, center=(S / 2, S / 2))
        px, py = cx + rr * math.sin(phi), cy - rr * math.cos(phi)
        big.paste(g, (int(round(px - S / 2)), int(round(py - S / 2))), g)
    m = np.asarray(big, np.float32) / 255; ys, xs = np.nonzero(m > 0.002)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    return m[y0:y1, x0:x1].copy(), int(x0), int(y0)

def flat_text(text, size, weight, cx, baseline, track):
    return arc_text(text, size, weight, float(cx), float(baseline + 1e6), 1e6, 0.0, track)

def blend(img, m, x0, y0, color, a=1.0):
    h, w = m.shape; X0, Y0 = max(x0, 0), max(y0, 0); X1, Y1 = min(x0 + w, W), min(y0 + h, H)
    if X1 <= X0 or Y1 <= Y0: return
    mm = m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0][..., None] * a
    reg = img[Y0:Y1, X0:X1]; reg *= (1 - mm); reg += mm * color

@functools.lru_cache(maxsize=None)
def _shadow(key):
    m, x0, y0 = key_lookup[key]; pad = 24
    p = np.pad(m, pad); p = cv2.GaussianBlur(p, (0, 0), 7); return p, x0 - pad, y0 - pad
key_lookup = {}

def put_text(img, tm, color, a=1.0, dy=0, shadow=0.0, shcol=None):
    m, x0, y0 = tm
    if shadow > 0:
        k = id(m); key_lookup[k] = tm; sm, sx, sy = _shadow(k)
        blend(img, sm, sx, sy + int(dy) + 4, NAVY * 0.4 if shcol is None else shcol, shadow * a)
    blend(img, m, x0, y0 + int(round(dy)), color, a)

def kin_dy(tl): return 14 * math.exp(-tl / 0.10)     # text settles upward after landing

# ---------------- handle ----------------
def _make_handle():
    f = ImageFont.truetype(FONT[400], 26); txt = "@dilemma017"
    l, t, r, b = f.getbbox(txt); ox, oy = W - 48 - r, H - 48 - b
    im = Image.new("L", (W, H)); ImageDraw.Draw(im).text((ox, oy), txt, font=f, fill=255)
    sh = Image.new("L", (W, H)); ImageDraw.Draw(sh).text((ox + 1, oy + 2), txt, font=f, fill=255)
    sh = sh.filter(ImageFilter.GaussianBlur(2.2))
    y0, x0 = oy - 20, ox - 20
    return (np.asarray(im, np.float32)[y0:, x0:] / 255, np.asarray(sh, np.float32)[y0:, x0:] / 255, x0, y0)
HM, HS, HX, HY = _make_handle()
def handle(img):
    reg = img[HY:, HX:]
    reg *= (1 - HS[..., None] * 0.45)
    a = HM[..., None] * 0.40; reg *= (1 - a); reg += a * CREAM

# ---------------- shared planet geometry ----------------
PCX, APEX, PR = 960.0, 756.0, 3200.0
PCY = APEX + PR
PD = np.sqrt((XX - PCX) ** 2 + (YY - PCY) ** 2) - PR          # signed distance to horizon
def arc_y(x, cx=PCX, cy=PCY, R=PR): return cy - np.sqrt(R * R - (x - cx) ** 2)

rng0 = np.random.default_rng(7)
def starfield(n, seed, bright=1.0, size=(W, H)):
    rng = np.random.default_rng(seed); im = np.zeros((size[1], size[0]), np.uint8)
    for _ in range(n):
        x, y = rng.random() * size[0], rng.random() * size[1]; b = rng.random() ** 3
        cv2.circle(im, (int(x * 4), int(y * 4)), int((0.6 + 1.6 * b) * 4), int(255 * (0.25 + 0.75 * b) * bright), -1, cv2.LINE_AA, 2)
    return im.astype(np.float32) / 255

SKY = NAVY + (C("#1B2446") - NAVY) * smooth(0, APEX, YY)[..., None]
SKY = SKY + starfield(700, 3)[..., None] * 0.8 * (1 - smooth(APEX - 200, APEX, YY))[..., None]

def soft_dot(img, x, y, r, color, glow=0.0, a=1.0):
    R = int(r * 6 + 4); x0, y0 = int(x) - R, int(y) - R
    yy, xx = np.mgrid[y0:y0 + 2 * R, x0:x0 + 2 * R].astype(np.float32)
    d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2)
    m = np.clip(r - d + 0.5, 0, 1) + glow * np.exp(-(d / (r * 2.2)) ** 2) * (d > r - 1)
    blend(img, np.clip(m, 0, 1).astype(np.float32), x0, y0, color, a)

def to_f(u8): return u8.astype(np.float32) / 255

# =============== SECTION 1: opening ===============
DR = 2400.0; DCY = 760 + DR
DD = np.sqrt((XX - PCX) ** 2 + (YY - DCY) ** 2) - DR
_pl = fbm(H, W, 11)
DAWN_BASE = np.where((DD < 0)[..., None], (C("#070B16") + 0.035 * _pl[..., None]) * (0.6 + 0.4 * smooth(-500, 0, DD))[..., None],
                     NAVY * 0.7 + starfield(900, 5)[..., None] * 0.9)
SX, SY = 760.0, float(arc_y(760.0, PCX, DCY, DR))
SUNF = (np.exp(-((XX - SX) / 700) ** 2) + 0.12)
ATM = (np.exp(-np.maximum(DD, 0) / 14) * 0.9 + np.exp(-np.maximum(DD, 0) / 110) * 0.30) * (DD > 0)
ATM_IN = np.exp(np.minimum(DD, 0) / 5) * (DD <= 0)
RSUN = np.sqrt((XX - SX) ** 2 + (YY - SY) ** 2)
BLOOM = np.exp(-(RSUN / 26) ** 2) * 1.6 + np.exp(-RSUN / 170) * 0.55 + np.exp(-((YY - SY) / 4) ** 2) * np.exp(-np.abs(XX - SX) / 520) * 0.7
BLOOM *= (DD > -3) | (RSUN < 40)

def s_dawn(t):
    I = 0.05 + 0.25 * (t / 0.24) if t < ft(0.24) else min(1.0, 0.45 + (t - ft(0.24)) / 0.9)
    atm_col = mix(CORAL, C("#5B78B8"), smooth(0, 120, np.maximum(DD, 0))[..., None])
    img = DAWN_BASE + (ATM * SUNF * (0.35 + 0.65 * I))[..., None] * atm_col \
        + (ATM_IN * SUNF * I)[..., None] * mix(CORAL, CREAM, 0.6) + (BLOOM * I)[..., None] * mix(CREAM, CORAL, 0.15)
    img = 1 - np.exp(-img * 1.15)
    img = img.astype(np.float32)
    if t >= ft(0.24) - 1e-6:
        tl = t - ft(0.24); put_text(img, arc_text("every era", 104, 500, PCX, DCY, DR, 46.0, 0.04), CREAM, dy=kin_dy(tl), shadow=0.75)
    return cam(img, 1.0 + 0.035 * t / 1.95, dx=-8 * t)

def s_dunes(tl):
    sky = mix(mix(NAVY, CORAL, 0.35), mix(CORAL, CREAM, 0.55), smooth(80, 600, YY)[..., None])
    sx, sy = 1460.0, 548.0; rs = np.sqrt((XX - sx) ** 2 + (YY - sy) ** 2)
    img = sky + (np.clip(30 - rs + 0.5, 0, 1) * 0.9 + np.exp(-rs / 150) * 0.35)[..., None] * CREAM
    x = np.arange(W, dtype=np.float32)
    for i in range(5):
        d = i / 4; xs = x + tl * (10 + 34 * i) + i * 300
        base = 560 + i * 105; amp = 26 + 30 * i
        h = amp * (0.55 * np.sin(xs * 0.0042 / (1 + 0.3 * i) + i) + 0.3 * np.sin(xs * 0.011 + 2 * i) + 0.15 * np.sin(xs * 0.027 + i * 3))
        yt = base - h; sl = np.gradient(yt)
        shade = 0.5 + 0.5 * np.tanh(sl * 6)           # surfaces dipping toward the sun (right) lit
        lit, shd = GOLD * (1.0 + 0.1 * d), C("#4A2419") * (0.8 + 0.3 * (1 - d))
        col = mix(shd, lit, shade[:, None])            # W x 3
        haze = 0.65 * (1 - d) ** 1.4
        col = mix(col, mix(CORAL, CREAM, 0.45), haze)
        depth = 1 - 0.28 * np.clip((YY - yt[None, :]) / 260, 0, 1)
        crest = np.exp(-np.maximum(YY - yt[None, :], 0) / 2.0) * shade[None, :] * 0.5
        m = np.clip(YY - yt[None, :] + 0.5, 0, 1)[..., None]
        lay = col[None, :, :] * depth[..., None] + crest[..., None] * CREAM
        img = img * (1 - m) + lay * m
    img = img.astype(np.float32)
    put_text(img, arc_text("leaves behind", 104, 500, PCX, PCY + 140, PR, 0.0, 0.04), CREAM, dy=kin_dy(tl), shadow=0.95, shcol=C("#2A120C"))
    return cam(img, 1.02 + 0.03 * tl / 1.72, dx=-18 * tl)

_st = np.random.default_rng(21)
STARS = np.c_[_st.uniform(-1500, 1500, 1600), _st.uniform(-1500, 1500, 1600), _st.random(1600) ** 3]
CONST = [[(-560, -260), (-430, -330), (-300, -280), (-200, -380), (-90, -300), (-150, -190)],
         [(140, -420), (260, -340), (380, -400), (470, -300), (420, -200), (300, -230)],
         [(-80, -40), (60, -110), (190, -60), (250, 40), (110, 80)]]
MW = fbm(1600, 1600, 31, base=4)
MW = (MW * np.exp(-((np.mgrid[0:1600, 0:1600][0] - np.mgrid[0:1600, 0:1600][1]) / 260.0) ** 2)).astype(np.float32)

def s_stars(tl):
    a = 0.06 * tl + 0.2; ca, sa = math.cos(a), math.sin(a); ox, oy = 960, 620
    M = cv2.getRotationMatrix2D((800, 800), -math.degrees(a), 1.0); M[:, 2] += (ox - 800, oy - 800)
    band = cv2.warpAffine(MW, M, (W, H))
    img = NAVY + band[..., None] * C("#2C3A6A") * 0.9
    cv = np.zeros((H * 1, W), np.uint8); lines = np.zeros((H, W), np.uint8); nodes = np.zeros((H, W), np.uint8)
    rot = lambda x, y: (ox + x * ca - y * sa, oy + x * sa + y * ca)
    for x, y, b in STARS:
        px, py = rot(x, y)
        if -5 < px < W + 5 and -5 < py < H + 5:
            cv2.circle(cv, (int(px * 4), int(py * 4)), int((0.7 + 1.8 * b) * 4), int(255 * (0.3 + 0.7 * b)), -1, cv2.LINE_AA, 2)
    segs = [(c[i], c[i + 1]) for c in CONST for i in range(len(c) - 1)]
    prog = min(1.0, tl / 1.25) * len(segs)
    for j, (p, q) in enumerate(segs):
        f = min(1.0, max(0.0, prog - j))
        if f <= 0: break
        P, Q = rot(*p), rot(*q); Q2 = (P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f)
        cv2.line(lines, (int(P[0] * 16), int(P[1] * 16)), (int(Q2[0] * 16), int(Q2[1] * 16)), 200, 2, cv2.LINE_AA, 4)
    for c in CONST:
        for p in c:
            P = rot(*p); cv2.circle(nodes, (int(P[0] * 16), int(P[1] * 16)), 5 * 16, 255, -1, cv2.LINE_AA, 4)
    img = img + to_f(cv)[..., None] * CREAM
    blend(img, to_f(lines), 0, 0, mix(CREAM, SAGE, 0.3), 0.85)
    blend(img, to_f(nodes), 0, 0, CORAL, 1.0)
    img = img.astype(np.float32)
    put_text(img, arc_text("one great work.", 104, 500, PCX, PCY + 160, PR, 0.0, 0.04), CREAM, dy=kin_dy(tl), shadow=0.75)
    return cam(img, 1.0 + 0.04 * tl / 1.71)

def paper_tex(h, w, seed):
    rng = np.random.default_rng(seed)
    n = rng.normal(0, 1, (h, w)).astype(np.float32)
    fib = cv2.GaussianBlur(n, (0, 0), sigmaX=9, sigmaY=0.8) * 3 + cv2.GaussianBlur(n, (0, 0), sigmaX=0.8, sigmaY=7) * 2.2
    blot = fbm(h, w, seed + 1, base=5) - 0.5
    v = fib * 0.018 + blot * 0.05 + cv2.GaussianBlur(n, (0, 0), 0.7) * 0.01
    return v.astype(np.float32)
PAPER = paper_tex(H + 60, W + 120, 41)
_hx = np.arange(0, W + 1, 4, dtype=np.float32)
_wob = (np.interp(_hx, np.linspace(0, W, 40), np.random.default_rng(5).normal(0, 1.6, 40)))
HAND = np.c_[_hx, arc_y(_hx) + _wob]

def s_paper(tl):
    p = PAPER[30 + int(4 * tl):30 + int(4 * tl) + H, 60 - int(10 * tl):60 - int(10 * tl) + W]
    img = (CREAM + p[..., None] * np.array([1, 0.97, 0.9], np.float32)) * (1 - 0.10 * smooth(0.5, 1.4, np.sqrt(((XX - 960) / 960) ** 2 + ((YY - 540) / 540) ** 2)))[..., None]
    img = img.astype(np.float32)
    rv = min(1.0, tl / 0.45 + 0.08); n = max(2, int(len(HAND) * rv))
    ln = np.zeros((H, W), np.uint8)
    pts = (HAND[:n] * 16).astype(np.int32)
    cv2.polylines(ln, [pts], False, 255, 3, cv2.LINE_AA, 4)
    blend(img, to_f(ln), 0, 0, INK, 0.9)
    u = ease_out((tl - 0.12) / 0.85, 4)
    x = 1760 - (1760 - 960) * u + 8 * math.sin(tl * 2.2) * u
    soft_dot(img, x, float(arc_y(x)) - 1, 12, CORAL, glow=0.35)
    soft_dot(img, 300, float(arc_y(300.0)) - 1, 4, SAGE)
    put_text(img, arc_text("its magnum opus.", 104, 500, PCX, PCY, PR, 40.0, 0.04), INK, dy=kin_dy(tl), shadow=0.30, shcol=C("#3A3226"))
    return cam(img, 1.0 + 0.045 * tl / 1.72, dx=-6 * tl)

# =============== SECTION 2: horizon swaps ===============
RY0 = 740; HR = H - RY0
RX, RYY = XX[RY0:], YY[RY0:]
RSD = PD[RY0:]
INSIDE = (RSD < 0).astype(np.float32)
NA = fbm(512, 512, 61, base=4)

def tex_halftone(t):
    c = 15.0; gx = (RX + t * 40) / c; gy = RYY / c
    ix, iy = np.floor(gx).astype(np.int32), np.floor(gy).astype(np.int32)
    n = NA[(iy * 3 + int(t * 6)) % 512, (ix * 3) % 512]
    r = 0.08 + 0.42 * n ** 1.5
    d = np.sqrt((gx - ix - 0.5) ** 2 + (gy - iy - 0.5) ** 2)
    m = smooth(r + 0.06, r - 0.06, d)[..., None]
    return mix(C("#16203C"), CORAL, m)

def _circuit():
    rng = np.random.default_rng(71); im = np.zeros((HR, W * 2), np.uint8)
    for _ in range(260):
        x, y = rng.integers(0, W * 2) // 12 * 12, rng.integers(0, HR) // 12 * 12; pts = [(x, y)]
        for _ in range(rng.integers(2, 6)):
            if rng.random() < 0.5: x += int(rng.integers(-20, 21)) * 12
            else: y += int(rng.integers(-6, 7)) * 12
            pts.append((x, y))
        cv2.polylines(im, [np.array(pts, np.int32)], False, 255, 2, cv2.LINE_AA)
        cv2.circle(im, pts[-1], 4, 255, -1, cv2.LINE_AA); cv2.circle(im, pts[0], 3, 160, 1, cv2.LINE_AA)
    return im.astype(np.float32) / 255
CIRC = _circuit()
def tex_circuit(t):
    o = int(t * 90) % W; m = CIRC[:, o:o + W]
    pulse = np.exp(-((((RX - t * 900) % 700) - 350) / 60) ** 2)
    return C("#0E2420") + m[..., None] * (SAGE * 0.75 + pulse[..., None] * CORAL * 0.9)

def _glyphs():
    f = ImageFont.truetype(MONO, 15); rng = np.random.default_rng(81)
    im = Image.new("L", (W, HR * 2)); d = ImageDraw.Draw(im); ch = "01{}[]<>/=+;:abcdefxyz#$*"
    for y in range(0, HR * 2, 18):
        for x in range(0, W, 14):
            d.text((x, y), ch[rng.integers(len(ch))], font=f, fill=int(110 + 145 * rng.random()))
    return np.asarray(im, np.float32) / 255
GLY = _glyphs(); GSPD = np.random.default_rng(82).uniform(60, 240, W // 14 + 1).astype(np.float32)
GPH = np.random.default_rng(83).uniform(0, 600, W // 14 + 1).astype(np.float32)
def tex_glyph(t):
    col = (RX // 14).astype(np.int32); sh = GSPD[col] * t
    rows = ((RYY - RY0 - sh) % (HR * 2)).astype(np.int32)
    g = GLY[rows, RX.astype(np.int32)]
    trail = ((RYY - RY0 + GPH[col] - sh * 2.2) % 420) / 420.0
    head = trail ** 3
    return C("#0A1418") + g[..., None] * (SAGE * 0.55 * head[..., None] + CREAM * (head ** 8)[..., None] * 0.9)

def tex_crystal(t):
    s = 64.0; q = (RX + t * 25 - (RYY) / math.sqrt(3)) / s; r = (2 * RYY / math.sqrt(3)) / s
    iq, ir = np.floor(q), np.floor(r); fq, fr_ = q - iq, r - ir; tri = (fq + fr_ > 1).astype(np.float32)
    hsh = np.sin(iq * 12.9898 + ir * 78.233 + tri * 37.7) * 43758.5453; hsh = hsh - np.floor(hsh)
    b = 0.5 + 0.5 * np.cos(hsh * 6.283 - t * 2.2)
    e = np.minimum(np.minimum(fq, fr_), np.abs(1 - fq - fr_) / 1.0)
    edge = smooth(0.05, 0.0, e)
    base = mix(C("#121A33"), C("#2B3A60"), (b ** 2 * 0.8)[..., None])      # v2: dimmer, lower contrast
    return base + edge[..., None] * mix(CREAM, SAGE, 0.5) * 0.22 + ((b > 0.97) * 0.08)[..., None] * CREAM

def tex_ocean(t):
    vy = RYY - RY0 + 12; z = 2600 / vy; wx = (RX - 960) * z / 600
    h = np.zeros_like(RX); dx = np.zeros_like(RX); dz = np.zeros_like(RX)
    for kx, kz, w, a in ((0.9, 0.5, 1.3, 1.0), (-0.6, 0.9, 1.7, 0.6), (1.7, 1.1, 2.3, 0.35), (-2.3, 1.9, 3.1, 0.2)):
        ph = kx * wx + kz * z - w * t; h += a * np.sin(ph); dx += a * kx * np.cos(ph); dz += a * kz * np.cos(ph)
    spec = np.clip(0.5 + 0.5 * np.tanh((dz * 0.6 - dx * 0.3 - 1.2) * 2), 0, 1) ** 3
    fog = np.exp(-vy / 70)
    base = mix(C("#0C2236"), C("#1F4A60"), (0.5 + 0.12 * h)[..., None])
    return mix(base + spec[..., None] * CREAM * 0.8, mix(CORAL, CREAM, 0.5) * 0.7, fog[..., None])

WH = cv2.resize(np.random.default_rng(91).random((HR // 26 + 1, W // 3)).astype(np.float32), (W + 40, HR), interpolation=cv2.INTER_CUBIC)
WH2 = cv2.resize(np.random.default_rng(92).random((HR // 8 + 1, W // 1)).astype(np.float32), (W + 40, HR), interpolation=cv2.INTER_LINEAR)
def tex_wheat(t):
    vy = RYY - RY0
    mx = (RX + 20 + 7 * np.sin(t * 2.4 + RX * 0.004 - vy * 0.01) * (vy / HR + 0.2)).astype(np.float32)
    my = (RYY - RY0).astype(np.float32)
    v = cv2.remap(WH * 0.6 + WH2 * 0.4, mx, my, cv2.INTER_LINEAR)
    stalk = 0.55 + 0.45 * np.cos(RX * 0.9 + np.floor(RX / 3) * 2.1) * 0.5
    col = mix(C("#6B4A1E"), GOLD, (v * stalk)[..., None]) * (0.75 + 0.25 * (1 - vy / HR))[..., None]
    return mix(col, mix(CORAL, CREAM, 0.55), np.exp(-vy / 30)[..., None])

def tex_paper(t):
    o = int(t * 20) % 110; p = PAPER[:HR, o:o + W]
    return CREAM * 0.96 + p[..., None] * np.array([1, 0.97, 0.9], np.float32)

NB = fbm(HR, W + 420, 101, base=3); NC = fbm(HR, W + 420, 102, base=3)
def tex_topo(t):
    o = int(t * 30) % 400; a = NB[:HR, o:o + W]; b = NC[:HR, o:o + W]
    f = a + (b - a) * (0.5 + 0.5 * math.sin(t * 1.5))
    v = f * 18 + t * 0.6; fr_ = v - np.floor(v); line = smooth(0.09, 0.0, np.abs(fr_ - 0.5) - 0.41)
    major = (np.floor(v) % 5 == 0)
    return C("#0F1A26") + line[..., None] * np.where(major[..., None], CORAL, SAGE * 0.8)

def tex_voronoi(t):
    s = 58.0; gx, gy = (RX + t * 20) / s, RYY / s; ix, iy = np.floor(gx), np.floor(gy)
    d1 = np.full(RX.shape, 9.0, np.float32); d2 = d1.copy(); hid = np.zeros_like(RX)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx, cy = ix + ox, iy + oy
            hh = np.sin(cx * 127.1 + cy * 311.7) * 43758.5453; hh -= np.floor(hh)
            px = cx + 0.5 + 0.38 * np.sin(t * 1.6 + hh * 6.283); py = cy + 0.5 + 0.38 * np.cos(t * 1.3 + hh * 9.1)
            d = np.sqrt((gx - px) ** 2 + (gy - py) ** 2)
            closer = d < d1; d2 = np.where(closer, d1, np.minimum(d2, d)); hid = np.where(closer, hh, hid); d1 = np.minimum(d1, d)
    edge = smooth(0.07, 0.02, d2 - d1)
    base = mix(C("#18263A"), mix(SAGE, NAVY, 0.45), hid[..., None])
    return base + edge[..., None] * (CORAL - base) * 0.95

TEX = [tex_halftone, tex_circuit, tex_glyph, tex_crystal, tex_ocean, tex_wheat, tex_paper, tex_topo, tex_voronoi]
SWAPS = [beat(8), beat(9), beat(10), beat(11), beat(12), beat(13), beat(14), beat(14) + BEAT / 2, beat(15)]
LIMB = (0.55 + 0.45 * np.exp(RSD / 140))[..., None]          # haze toward horizon
RIM_IN = np.exp(np.minimum(RSD, 0) / 18)[..., None]
GLOW_UP = (np.exp(-np.maximum(PD, 0) / 26) * (PD > 0) * 0.45)[..., None]
LINE = np.exp(-(PD / 1.15) ** 2)

def horizon_frame(texrgb, t_sec, dot_x, line_col=CREAM):
    img = SKY.copy() + GLOW_UP * mix(CORAL, CREAM, 0.4) * 0.6
    if texrgb is not None:
        reg = img[RY0:]; tx = texrgb * LIMB + RIM_IN * mix(CORAL, CREAM, 0.5) * 0.25
        reg[:] = reg * (1 - INSIDE[..., None]) + tx * INSIDE[..., None]
    blend(img, LINE, 0, 0, line_col, 0.95)
    soft_dot(img, dot_x, float(arc_y(dot_x)), 10, CORAL, glow=0.45)
    return img.astype(np.float32)

S2W = [(beat(8), "the next one"), (beat(10), "is almost"), (beat(12), "here?")]
def s_horizon(t):
    i = max([j for j in range(len(SWAPS)) if fr(SWAPS[j]) <= int(round(t * FPS))] + [0])
    tl = t - ft(SWAPS[i])
    tex = TEX[i](t)
    lc = INK if i == 6 else CREAM
    img = horizon_frame(tex, t, 560 + (t - ft(beat(8))) * 120, lc)
    wi = max([j for j in range(3) if fr(S2W[j][0]) <= int(round(t * FPS))] + [0])
    put_text(img, arc_text(S2W[wi][1], 104, 500, PCX, PCY, PR, 40.0, 0.04), CREAM, dy=kin_dy(t - ft(S2W[wi][0])), shadow=0.8)
    u = (t - ft(beat(8))) / (13.5 - ft(beat(8)))
    s = 1.0 + 0.05 * u + (0.025 * u ** 3)
    sh = 0 if t < ft(12.24) else 3.0 * ((t - 12.24) / 1.26) ** 2
    return cam(img, s, dx=math.sin(t * 61) * sh, dy=math.cos(t * 47) * sh)

# =============== SECTION 3: title drop ===============
T_DROP, T_LOCK = ft(beat(16)), ft(beat(18))
TITLE = arc_text("Claude Opus 5.6", 124, 400, PCX, PCY, PR, 44.0, 0.05)
_m, _x0, _y0 = TITLE; _ys, _xs = np.nonzero(_m > 0.35)
_rp = np.random.default_rng(111)
TGT = np.c_[_xs + _x0, _ys + _y0].astype(np.float32); TW = _m[_ys, _xs]
_ang = _rp.uniform(0, 2 * np.pi, len(TGT)); _rad = _rp.uniform(250, 1300, len(TGT)) ** 1.0
START = TGT + np.c_[np.cos(_ang) * _rad * 1.3, np.sin(_ang) * _rad * 0.6 - 120]
SWIRL = _rp.uniform(-1, 1, (len(TGT), 2)).astype(np.float32)
NAVYPLANET = (C("#0E1530") + 0.05 * fbm(HR, W, 121)[..., None]).astype(np.float32)

TFULL = np.zeros((H, W), np.float32); _h, _w = TITLE[0].shape
TFULL[TITLE[2]:TITLE[2] + _h, TITLE[1]:TITLE[1] + _w] = TITLE[0]
TCX, TCY = TITLE[1] + _w / 2, TITLE[2] + _h / 2
TGLOW = cv2.GaussianBlur(TFULL, (0, 0), 14)
TSHAD = np.roll(cv2.GaussianBlur(TFULL, (0, 0), 7), 4, axis=0)
def s_title(t):
    # v2: title slams in on the flash (scale 1.08 -> 1.00 over 0.25 s, short glow); subtle push-in from 15.67
    tl = t - T_DROP
    img = horizon_frame(NAVYPLANET, t, 1280 + tl * 40)
    sc = 1.08 - 0.08 * ease_out(tl / 0.25, 3)
    m = cam(TFULL, sc, cx=TCX, cy=TCY); g = cam(TGLOW, sc, cx=TCX, cy=TCY)
    blend(img, TSHAD, 0, 0, NAVY * 0.4, 0.5)
    fl = math.exp(-tl / 0.18)
    if fl > 0.02: blend(img, np.clip(g * 1.6, 0, 1), 0, 0, mix(CORAL, CREAM, 0.3), 0.75 * fl)
    blend(img, m, 0, 0, CREAM)
    s = 1.0 + 0.008 * min(1.0, tl / (T_LOCK - T_DROP)) + (0.04 * ease_io((t - T_LOCK) / (17.38 - T_LOCK)) if t > T_LOCK else 0)
    return cam(img, s, cx=960, cy=700)

# =============== SECTION 4: the work montage ===============
def bgimg(col): return np.zeros((H, W, 3), np.float32) + col
GRID = np.zeros((H, W), np.uint8)
for x in range(0, W, 40): cv2.line(GRID, (x, 0), (x, H), 60 if x % 200 else 120, 1)
for y in range(0, H, 40): cv2.line(GRID, (0, y), (W, y), 60 if y % 200 else 120, 1)
GRID = GRID.astype(np.float32) / 255

def lines_layer(segs, p, thick=2):
    im = np.zeros((H, W), np.uint8); n = p * len(segs)
    for j, (a, b) in enumerate(segs):
        f = min(1.0, n - j)
        if f <= 0: break
        e = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
        cv2.line(im, (int(a[0] * 16), int(a[1] * 16)), (int(e[0] * 16), int(e[1] * 16)), 255, thick, cv2.LINE_AA, 4)
    return to_f(im)

def _building():
    s = []; x0, x1, yb = 560, 1360, 900
    s += [((x0, yb), (x1, yb)), ((x0, yb), (x0, 330)), ((x1, yb), (x1, 330)), ((x0, 330), (x1, 330)), ((x0 - 40, 330), (960, 170)), ((960, 170), (x1 + 40, 330))]
    for fy in range(830, 340, -70): s.append(((x0, fy), (x1, fy)))
    for wx in range(610, 1320, 100):
        for fy in range(830, 360, -70): s += [((wx, fy - 14), (wx + 50, fy - 14)), ((wx + 50, fy - 14), (wx + 50, fy - 52)), ((wx + 50, fy - 52), (wx, fy - 52)), ((wx, fy - 52), (wx, fy - 14))]
    return s
BLD = _building(); BLD_DIM = [((560, 960), (1360, 960)), ((560, 945), (560, 975)), ((1360, 945), (1360, 975)), ((1440, 900), (1440, 170)), ((1425, 170), (1455, 170))]
def sh_blueprint(p, tl):
    img = bgimg(C("#10224A")) + GRID[..., None] * C("#3A5A9A") * 0.5
    blend(img, lines_layer(BLD, p ** 0.8), 0, 0, CREAM, 0.95)
    blend(img, lines_layer(BLD_DIM, min(1, p * 1.5)), 0, 0, CORAL, 0.9)
    return img

_ra = np.random.default_rng(131)
AG = np.c_[_ra.normal(960, 420, 46), _ra.normal(520, 230, 46)]
AGE = [(i, j) for i in range(46) for j in np.argsort(np.hypot(*(AG - AG[i]).T))[1:4] if i < j]
AGO = np.argsort(np.hypot(AG[:, 0] - 960, AG[:, 1] - 520))
AGR = np.empty(46); AGR[AGO] = np.arange(46)
def sh_agents(p, tl):
    img = bgimg(NAVY); lit = AGR < p * 50
    el = np.zeros((H, W), np.uint8); ed = np.zeros((H, W), np.uint8)
    for i, j in AGE:
        L = el if (lit[i] and lit[j]) else ed
        cv2.line(L, tuple((AG[i] * 16).astype(int)), tuple((AG[j] * 16).astype(int)), 255, 2, cv2.LINE_AA, 4)
    blend(img, to_f(ed), 0, 0, SAGE * 0.5, 0.6); blend(img, to_f(el), 0, 0, CREAM, 0.8)
    for k in range(46):
        x, y = AG[k]
        if lit[k]: soft_dot(img, x, y, 9, CORAL, glow=0.5 * (1 + math.sin(tl * 9 + k)))
        else: soft_dot(img, x, y, 6, SAGE * 0.7)
    return img

def _codeimg():
    f = ImageFont.truetype(MONO, 22); im = Image.new("L", (760, 900)); d = ImageDraw.Draw(im)
    src = ["fn assemble(plan) {", "  let parts = plan.split();", "  for p in parts {", "    graph.add(p);", "    link(p, p.next);",
           "  }", "  return graph.compile();", "}", "", "struct Node { id, edges }", "impl Node {", "  fn grow(&mut self) {",
           "    self.edges.push(new());", "  }", "}", "", "compile --target=lattice", "  [ok] 128 nodes", "  [ok] 384 edges", "  [ok] done"]
    for i, l in enumerate(src): d.text((10, 10 + i * 40), l, font=f, fill=255)
    return np.asarray(im, np.float32) / 255
CODE = _codeimg()
_phi = (1 + 5 ** 0.5) / 2
ICO = np.array([(-1, _phi, 0), (1, _phi, 0), (-1, -_phi, 0), (1, -_phi, 0), (0, -1, _phi), (0, 1, _phi), (0, -1, -_phi), (0, 1, -_phi), (_phi, 0, -1), (_phi, 0, 1), (-_phi, 0, -1), (-_phi, 0, 1)], float)
ICOE = [(i, j) for i in range(12) for j in range(i + 1, 12) if abs(np.linalg.norm(ICO[i] - ICO[j]) - 2) < 1e-6]
def sh_code3d(p, tl):
    img = bgimg(INK); n = int(min(1, p * 1.3) * 20)
    m = CODE[:min(900, 10 + n * 40)]
    blend(img, m, 150, 120, SAGE, 0.9)
    a, b = tl * 0.9 + p * 2, 0.5 + tl * 0.4
    R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]) @ np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
    for scale, col in ((1.0, CREAM), (0.55, CORAL)):
        v = ICO @ R.T * scale; z = v[:, 2] + 4; P = np.c_[1330 + v[:, 0] / z * 900, 540 + v[:, 1] / z * 900]
        segs = [(P[i], P[j]) for i, j in ICOE]
        blend(img, lines_layer(segs, min(1, p * 1.2 + (0.3 if scale < 1 else 0))), 0, 0, col, 0.95)
        if scale == 1.0:
            for q in P: soft_dot(img, q[0], q[1], 5, CORAL)
    return img

_rc = np.random.default_rng(141); CITY_H = _rc.integers(1, 7, (6, 6)); CITY_D = _rc.random((6, 6))
def sh_city(p, tl):
    img = bgimg(CREAM) * 0.97; cvs = np.full((H, W, 3), 0, np.uint8); msk = np.zeros((H, W), np.uint8)
    top = np.array([0.92, 0.90, 0.85]) * 255; left = INK * 255 + 40; right = CORAL * 255
    ox, oy, a, b = 960, 330, 64, 37
    for s in range(10):
        for i in range(6):
            j = s - i
            if not 0 <= j < 6: continue
            hgt = CITY_H[i, j] * 46 * ease_out((p * 1.6 - CITY_D[i, j] * 0.6), 3)
            cx, cy = ox + (i - j) * a, oy + (i + j) * b
            T = np.array([(cx, cy - hgt), (cx + a * .9, cy + b * .9 - hgt), (cx, cy + 2 * b * .9 - hgt), (cx - a * .9, cy + b * .9 - hgt)])
            Lf = np.array([T[3], T[2], T[2] + (0, hgt), T[3] + (0, hgt)]); Rf = np.array([T[2], T[1], T[1] + (0, hgt), T[2] + (0, hgt)])
            for poly, col in ((Lf, left), (Rf, right), (T, top)):
                cv2.fillConvexPoly(cvs, (poly * 16).astype(np.int32), col.tolist(), cv2.LINE_AA, 4)
                cv2.fillConvexPoly(msk, (poly * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
            for k in range(int(hgt // 12)):
                yy = int(T[3][1] + 10 + k * 12); xx = int(T[3][0] + 8); ln = 10 + (k * 7 + i * 3 + j) % 30
                cv2.line(cvs, (xx, yy + 2), (min(xx + ln, int(T[2][0]) - 4), yy + 2 + 4), (230, 228, 220), 1, cv2.LINE_AA)
    m = to_f(msk)[..., None]; return (img * (1 - m) + to_f(cvs) * m).astype(np.float32)

def sh_timeline(p, tl):
    img = bgimg(CREAM); im = np.zeros((H, W), np.uint8); fill = np.zeros((H, W), np.uint8); acc = np.zeros((H, W), np.uint8)
    rows = [(0.0, 0.25), (0.15, 0.42), (0.3, 0.55), (0.38, 0.7), (0.5, 0.78), (0.62, 0.86), (0.7, 0.95), (0.85, 1.0)]
    x0, x1 = 360, 1620
    for i, (a, b) in enumerate(rows):
        y = 230 + i * 80; xa, xb = x0 + a * (x1 - x0), x0 + b * (x1 - x0)
        cv2.rectangle(im, (int(xa), y), (int(xb), y + 36), 255, 2, cv2.LINE_AA)
        f = np.clip((p * 1.25 - i * 0.1) * 1.4, 0, 1)
        if f > 0: cv2.rectangle(acc if i % 3 == 2 else fill, (int(xa), y), (int(xa + (xb - xa) * f), y + 36), 255, -1)
        cv2.line(im, (200, y + 18), (300, y + 18), 255, 2)
    blend(img, to_f(im), 0, 0, INK, 0.5); blend(img, to_f(fill), 0, 0, CORAL, 0.9); blend(img, to_f(acc), 0, 0, SAGE, 0.95)
    xn = x0 + min(1, p * 1.1) * (x1 - x0)
    blend(img, np.ones((720, 3), np.float32), int(xn), 190, INK, 0.8)
    return img

def _page():
    rng = np.random.default_rng(151); pg = np.zeros((3000, 1000), np.uint8); hl = []
    cv2.rectangle(pg, (80, 90), (760, 130), 255, -1); cv2.rectangle(pg, (80, 150), (560, 170), 150, -1)
    y = 240
    while y < 2900:
        if rng.random() < 0.12:
            cv2.rectangle(pg, (80, y), (920, y + 300), 90, 2); y += 340; continue
        n = rng.integers(4, 9)
        for k in range(n):
            w = 840 if k < n - 1 else rng.integers(250, 700); cv2.rectangle(pg, (80, y), (80 + int(w), y + 12), 120, -1)
            hl.append((y, int(w))); y += 30
        y += 30
    return pg.astype(np.float32) / 255, hl
PAGE, PHL = _page()
def sh_paper(p, tl):
    img = bgimg(mix(CREAM, INK, 0.12)); off = int(p * 900)
    crop = PAGE[off:off + H]; pw = np.ones((H, 1000), np.float32)
    blend(img, pw, 460, 0, C("#F8F6EF"), 1.0)
    blend(img, crop, 460, 0, INK, 0.75)
    hm = np.zeros((H, W), np.float32)
    for idx, (y, w) in enumerate(PHL):
        yy = y - off
        if 180 < yy < 900 and idx % 3 == 0:
            f = np.clip((p * 8 - (idx % 9) * 0.3), 0, 1)
            hm[yy - 6:yy + 18, 530:530 + int(w * f) + 20] = 1
    blend(img, hm, 0, 0, CORAL, 0.35)
    return img

_rs = np.random.default_rng(161); SCX = np.sort(_rs.uniform(0, 1, 130)); SCY = np.clip(0.2 + 0.6 * SCX + _rs.normal(0, 0.11, 130), 0.02, 0.98)
def sh_scatter(p, tl):
    img = bgimg(CREAM); ax = np.zeros((H, W), np.uint8)
    x0, y0, x1, y1 = 360, 900, 1560, 180
    for g in range(1, 6): cv2.line(ax, (x0, int(y0 + (y1 - y0) * g / 5)), (x1, int(y0 + (y1 - y0) * g / 5)), 70, 1)
    cv2.line(ax, (x0, y0), (x1, y0), 255, 2); cv2.line(ax, (x0, y0), (x0, y1), 255, 2)
    blend(img, to_f(ax), 0, 0, INK, 0.8)
    sq = np.zeros((H, W), np.uint8); n = int(min(1, p * 1.3) * 130)
    for i in range(n):
        x, y = x0 + SCX[i] * (x1 - x0), y0 + SCY[i] * (y1 - y0); cv2.rectangle(sq, (int(x - 5), int(y - 5)), (int(x + 5), int(y + 5)), 255, -1)
    blend(img, to_f(sq), 0, 0, CORAL, 0.95)
    if p > 0.55:
        f = min(1, (p - 0.55) / 0.4); ln = np.zeros((H, W), np.uint8)
        cv2.line(ln, (x0 * 16, int((y0 + 0.2 * (y1 - y0)) * 16)), (int((x0 + f * (x1 - x0)) * 16), int((y0 + (0.2 + 0.6 * f) * (y1 - y0)) * 16)), 255, 3, cv2.LINE_AA, 4)
        blend(img, to_f(ln), 0, 0, SAGE * 0.8, 1.0)
    return img

def _traces():
    rng = np.random.default_rng(171); tr = []
    for side in range(4):
        for k in range(10):
            off = -225 + k * 50
            if side == 0: x, y, dx, dy = 960 + off, 300, 0, -1
            elif side == 1: x, y, dx, dy = 960 + off, 780, 0, 1
            elif side == 2: x, y, dx, dy = 720, 540 + off * 0.9, -1, 0
            else: x, y, dx, dy = 1200, 540 + off * 0.9, 1, 0
            pts = [(x, y)]; L = rng.integers(60, 160); x += dx * L; y += dy * L; pts.append((x, y))
            bend = rng.choice([-1, 1]) * rng.integers(20, 90)
            if dx == 0: x += bend
            else: y += bend
            pts.append((x, y)); x += dx * rng.integers(80, 400); y += dy * rng.integers(80, 300); pts.append((x, y)); tr.append(pts)
    return tr
TRC = _traces()
def sh_chip(p, tl):
    img = bgimg(C("#0D1A2E")) + GRID[..., None] * C("#2A4060") * 0.25
    segs = []
    for k in range(3):
        for t_ in TRC: segs.append((t_[k], t_[k + 1]))
    blend(img, lines_layer(segs, min(1, p * 1.15)), 0, 0, CREAM, 0.85)
    box = np.zeros((H, W), np.uint8); cv2.rectangle(box, (720, 300), (1200, 780), 255, 3, cv2.LINE_AA)
    cv2.rectangle(box, (800, 380), (1120, 700), 120, 1, cv2.LINE_AA)
    blend(img, to_f(box), 0, 0, CORAL, 0.95)
    if p > 0.6:
        for t_ in TRC[::2]: soft_dot(img, t_[-1][0], t_[-1][1], 5, SAGE, glow=0.3)
    return img

NNL = [5, 9, 9, 7, 3]; NNP = [(560 + i * 200, 540 + (j - (n - 1) / 2) * 90) for i, n in enumerate(NNL) for j in range(n)]
NNI = np.cumsum([0] + NNL)
NNE = [(a, b) for l in range(4) for a in range(NNI[l], NNI[l + 1]) for b in range(NNI[l + 1], NNI[l + 2])]
_rn = np.random.default_rng(181); NNPH = _rn.random(len(NNE))
NNEDGE = np.zeros((H, W), np.uint8)
for a, b in NNE: cv2.line(NNEDGE, (int(NNP[a][0] * 16), int(NNP[a][1] * 16)), (int(NNP[b][0] * 16), int(NNP[b][1] * 16)), 90, 1, cv2.LINE_AA, 4)
NNEDGE = to_f(NNEDGE)
def sh_neural(p, tl):
    img = bgimg(NAVY); blend(img, NNEDGE, 0, 0, SAGE, 0.9)
    wave = (p * 1.6 + tl * 0.5) % 1.2
    for k, (a, b) in enumerate(NNE[::3]):
        f = (tl * 1.4 + NNPH[k]) % 1.0; A, B = NNP[a], NNP[b]
        soft_dot(img, A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, 2.5, CREAM, glow=0.3, a=0.8)
    for idx, (x, y) in enumerate(NNP):
        layer = np.searchsorted(NNI, idx, side="right") - 1
        g = math.exp(-((layer / 4 - wave) / 0.12) ** 2)
        soft_dot(img, x, y, 10 + 4 * g, mix(SAGE, CORAL, g), glow=0.6 * g)
    return img

# ---- v2: "finish." shots (new, read as done) ----
def ease_back(u, k=1.6):
    u = min(max(u, 0.0), 1.0); return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2

def sh_assemble(p, tl):          # think/plan/build elements snap into one finished structure
    img = bgimg(CREAM)
    e = lambda d: ease_back((p - d) / 0.30)
    frame_segs = [((700, 880), (1220, 880)), ((700, 880), (700, 330)), ((1220, 880), (1220, 330)), ((700, 330), (1220, 330)), ((660, 330), (960, 190)), ((960, 190), (1260, 330))]
    blend(img, lines_layer(frame_segs, min(1.0, p * 2.4)), 0, 0, INK, 0.8)
    fl, ac = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8)
    for k in range(6):
        d = 0.10 + k * 0.07
        if p < d: continue
        y = 812 - k * 80; off = (1 - e(d)) * (1000 if k % 2 else -1000)
        cv2.rectangle(ac if k % 3 == 2 else fl, (int(735 + off), y), (int(1185 + off), y + 54), 255, -1)
    blend(img, to_f(fl), 0, 0, CORAL, 0.92); blend(img, to_f(ac), 0, 0, SAGE, 0.95)
    crown = [(760, 300), (860, 258), (960, 214), (1060, 258), (1160, 300)]
    ce = e(0.55) if p >= 0.55 else 0.0
    if ce > 0:
        P = [(x, y - (1 - ce) * 500) for x, y in crown]
        blend(img, lines_layer([(P[i], P[i + 1]) for i in range(4)], 1.0), 0, 0, INK, 0.7)
        for x, y in P: soft_dot(img, x, y, 9, CORAL, glow=0.3)
    if p >= 0.95:
        g = math.exp(-(p - 0.95) * 6)
        soft_dot(img, 960, 214, 16, CORAL, glow=0.9, a=0.6 * g + 0.4)
    return img

def sh_progress(p, tl):          # progress bar filling to the end
    img = bgimg(INK)
    f = 0.70 + 0.30 * ease_out(tl / 0.17, 3); x0, x1, y0, y1 = 360, 1560, 820, 852
    tr, fi = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8)
    cv2.rectangle(tr, (x0, y0), (x1, y1), 255, 2, cv2.LINE_AA)
    cv2.rectangle(fi, (x0 + 5, y0 + 5), (int(x0 + 5 + (x1 - x0 - 10) * f), y1 - 5), 255, -1)
    for k in range(25):
        xx = int(x0 + (x1 - x0) * k / 24); cv2.line(tr if xx > x0 + (x1 - x0) * f else fi, (xx, y0 - 30), (xx, y0 - 16), 255, 2)
    blend(img, to_f(tr), 0, 0, CREAM, 0.35); blend(img, to_f(fi), 0, 0, CORAL, 0.95)
    soft_dot(img, x0 + (x1 - x0) * f, (y0 + y1) / 2, 12, CREAM, glow=0.6)
    return img

def _tick(img, x, y, f, col, th=4):
    pts = [(x + 8, y + 24), (x + 19, y + 35), (x + 40, y + 6)]
    blend(img, lines_layer([(pts[0], pts[1]), (pts[1], pts[2])], f, th), 0, 0, col, 1.0)
def sh_checklist(p, tl):         # every row ticked
    img = bgimg(CREAM); done = 4 + 2.2 * ease_out(tl / 0.17, 2)
    bx = np.zeros((H, W), np.uint8); ln = np.zeros((H, W), np.uint8)
    for col in (260, 1220):
        for k in range(6):
            y = 230 + k * 110
            cv2.rectangle(bx, (col, y), (col + 44, y + 44), 255, 2, cv2.LINE_AA)
            cv2.rectangle(ln, (col + 70, y + 16), (col + 70 + 300 - (k * 37) % 120, y + 30), 255, -1)
    blend(img, to_f(bx), 0, 0, INK, 0.8); blend(img, to_f(ln), 0, 0, INK, 0.22)
    for col in (260, 1220):
        for k in range(6):
            f = min(1.0, max(0.0, done - k))
            if f > 0: _tick(img, col, 230 + k * 110, f, CORAL, 5)
    return img

RING = np.zeros((H, W), np.uint8); cv2.circle(RING, (960 * 16, 520 * 16), 380 * 16, 255, 2, cv2.LINE_AA, 4); RING = to_f(RING)
def sh_ring(p, tl):              # a circle closing on itself
    img = SKY.copy(); f = 0.80 + 0.20 * ease_out(tl / 0.15, 3)
    arc = np.zeros((H, W), np.uint8)
    cv2.ellipse(arc, (960 * 16, 520 * 16), (420 * 16, 420 * 16), -90, 0, 360 * f, 255, 7, cv2.LINE_AA, 4)
    blend(img, RING, 0, 0, CREAM, 0.3)
    a = to_f(arc); blend(img, a, 0, 0, CORAL, 1.0)
    if f > 0.995: blend(img, np.clip(cv2.GaussianBlur(a, (0, 0), 12) * 3, 0, 1), 0, 0, CORAL, 0.5)
    ang = -math.pi / 2 + 2 * math.pi * f
    soft_dot(img, 960 + 420 * math.cos(ang), 520 + 420 * math.sin(ang), 12, CREAM, glow=0.6)
    return img

def sh_check(p, tl):             # final checkmark over the horizon line
    img = bgimg(CREAM); f = ease_out(tl / 0.12, 3)
    pts = [(830, 280), (915, 365), (1100, 160)]
    blend(img, lines_layer([(pts[0], pts[1]), (pts[1], pts[2])], f, 26), 0, 0, CORAL, 1.0)
    blend(img, LINE, 0, 0, INK, 0.7); soft_dot(img, 960, APEX, 12, CORAL, glow=0.35)
    return img

SHOTS = {"bp": (sh_blueprint, False), "ag": (sh_agents, False), "c3": (sh_code3d, False), "ic": (sh_city, True), "tl": (sh_timeline, True),
         "pp": (sh_paper, True), "sc": (sh_scatter, True), "ch": (sh_chip, False), "nn": (sh_neural, False),
         "as": (sh_assemble, True), "pg": (sh_progress, False), "cl": (sh_checklist, True), "rg": (sh_ring, False), "ck": (sh_check, True)}
MONT = []
_seq = ["bp", "ag", "c3", "sc", "ch", "tl", "pp", "ic", "nn", "as", "pg", "cl", "rg", "ck"]
_ts = [beat(20), beat(21), beat(22)] + [beat(23) + j * BEAT / 4 for j in range(4)] + [beat(24), beat(25), beat(26)] + [beat(27) + j * BEAT / 4 for j in range(4)]
for name, T in zip(_seq, _ts): MONT.append((T, name, T in _ts[3:7] or T in _ts[10:14]))
WORDS = [(beat(20), "think."), (beat(22), "plan."), (beat(24), "build."), (beat(26), "finish.")]

@functools.lru_cache(maxsize=None)
def _scrim(word):
    m, x0, y0 = flat_text(word, 230, 400, 960, 620, 0.02); h, w = m.shape
    cx, cy, rx, ry = x0 + w / 2, y0 + h / 2 + 8, w * 0.62 + 70, h * 0.85 + 60
    ya, yb, xa, xb = int(cy - ry * 1.3), int(cy + ry * 1.3), int(max(0, cx - rx * 1.3)), int(min(W, cx + rx * 1.3))
    yy, xx = np.mgrid[ya:yb, xa:xb].astype(np.float32)
    q = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    return smooth(1.15, 0.6, q).astype(np.float32), (ya, yb, xa, xb)

def s_montage(t):
    n = int(round(t * FPS))
    i = max(j for j in range(len(MONT)) if fr(MONT[j][0]) <= n)
    T, name, ins = MONT[i]; tl = t - ft(T)
    fn, light = SHOTS[name]
    p = (0.55 + tl / 0.6) if ins else min(1.0, 0.08 + tl / 0.75)
    img = fn(min(p, 1.0), tl)
    wi = max(j for j in range(4) if fr(WORDS[j][0]) <= n); wt = t - ft(WORDS[wi][0])
    tm = flat_text(WORDS[wi][1], 230, 400, 960, 620, 0.02)
    # v2: soft elliptical blur + ~60 % scrim behind the word
    ell, (ya, yb, xa, xb) = _scrim(WORDS[wi][1])
    reg = img[ya:yb, xa:xb]; bl = cv2.GaussianBlur(reg, (0, 0), 9)
    e3 = ell[..., None]; reg[:] = reg * (1 - e3) + bl * e3
    reg[:] = reg * (1 - 0.62 * e3) + (CREAM if light else INK) * 0.62 * e3
    put_text(img, tm, INK if light else CREAM, dy=kin_dy(wt) * 0.6)
    if ins: s = 1.16 - 0.08 * (tl / (BEAT / 4))
    else: s = 1.0 + 0.05 * tl / BEAT
    return cam(img, s, dx=(-20 * tl if i % 2 else 20 * tl))

# =============== SECTION 5: outro ===============
def _earth():
    ecx, ecy, er = 960.0, 2330.0, 1600.0
    dx, dy = (XX - ecx) / er, (YY - ecy) / er; rr = dx * dx + dy * dy; ins = rr < 1
    dz = np.sqrt(np.clip(1 - rr, 0, 1))
    L = np.array([-0.85, -0.25, 0.30]); L /= np.linalg.norm(L)
    lam = dx * L[0] + dy * L[1] + dz * L[2]
    # v2: night side — dark ocean, sparse warm city lights, soft moonlit clouds, thin atmosphere
    vmap = (dz * 1500).astype(np.float32)
    umap = (dx / np.sqrt(np.clip(1 - dy * dy, 0.05, 1)) * 900 + 1000).astype(np.float32)
    def T(src): return cv2.remap(src, umap, vmap, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    land = smooth(0.50, 0.58, T(fbm(700, 2000, 202, base=4)))
    surf = mix(C("#03060D") + (0.02 * T(fbm(700, 2000, 201, base=6)))[..., None], C("#090D17"), land[..., None])
    cloud = smooth(0.55, 0.88, T(fbm(700, 2000, 203, base=7)))
    surf = surf + cloud[..., None] * C("#5C6B8E") * 0.16
    rng = np.random.default_rng(204); clus = fbm(700, 2000, 206, base=9)
    pts = ((rng.random((700, 2000)) > 0.9965) * (clus > 0.55) * (0.4 + 0.6 * rng.random((700, 2000)))).astype(np.float32)
    lt = T(cv2.GaussianBlur(pts, (0, 0), 0.7) * 3.0 + cv2.GaussianBlur(pts, (0, 0), 3.5) * 1.2)
    lt = lt * land * (1 - 0.8 * cloud)
    surf = surf + lt[..., None] * mix(CORAL, C("#FFC98A"), 0.5)
    sd = (np.sqrt(rr) - 1) * er
    rise = np.exp(-((XX - 1560) / 300) ** 2)[..., None]
    atm = (np.exp(-np.maximum(sd, 0) / 9) * 0.65 + np.exp(-np.maximum(sd, 0) / 55) * 0.16) * (sd > 0)
    atmcol = mix(C("#3D63B8"), CORAL, rise * 0.8)
    rimin = np.exp(np.minimum(sd, 0) / 14)[..., None] * C("#3D63B8") * 0.30
    sky = NAVY * 0.5 + starfield(500, 205)[..., None] * 0.7
    img = np.where(ins[..., None], surf + rimin, sky) + atm[..., None] * atmcol
    return np.clip(img, 0, 1).astype(np.float32)
EARTH = _earth()
def _window():
    m = np.zeros((H, W), np.uint8); cv2.rectangle(m, (300, 210), (1620, 870), 255, -1)
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1)
    k = np.zeros((H, W), np.float32); cv2.rectangle(k, (150 + 140, 80 + 140), (1770 - 140, 1000 - 140), 1, -1)
    win = np.clip(cv2.GaussianBlur(k, (0, 0), 1.0), 0, 1)
    d = cv2.distanceTransform((win < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    win = np.clip(1 - d / 140, 0, 1); win = (win > 0.999).astype(np.float32)
    # rounded rect via distance from inner rect
    win = np.clip(140 - d + 0.5, 0, 1)
    din = cv2.distanceTransform((win > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    bezel = np.exp(-((din - 3) / 2.0) ** 2) * 0.35 + np.exp(-din / 30) * 0.15
    wall = INK * (1.0 + 0.4 * (1 - YY / H))[..., None] + np.exp(-(d - 2) / 18)[..., None] * C("#2A2A28") * 0.8
    return win.astype(np.float32), wall.astype(np.float32), bezel.astype(np.float32)
WIN, WALL, BEZEL = _window()
OT = flat_text("Claude Opus 5.6", 116, 400, 960, 505, 0.04)
OS = flat_text("coming soon?", 76, 400, 960, 625, 0.06)

def s_outro(t):
    tl = t - ft(24.23); u = tl / 2.52
    e = cam(EARTH, 1.0 + 0.07 * u, dx=-12 * u, cx=960, cy=700)
    wl = cam(WALL, 1.0 + 0.012 * u); wn = cam(WIN, 1.0 + 0.012 * u)[..., None]
    img = e * wn + wl * (1 - wn)
    blend(img, cam(BEZEL, 1.0 + 0.012 * u), 0, 0, CREAM, 0.5)
    img = img.astype(np.float32)
    put_text(img, OT, CREAM, dy=kin_dy(tl) * 0.7, shadow=0.55)
    if t >= ft(beat(29)) - 1e-6:
        put_text(img, OS, CREAM, a=0.88, dy=kin_dy(t - ft(beat(29))) * 0.5, shadow=0.5)
    return img

# =============== dispatch + post ===============
F_GAP0, F_DROP = fr(13.50), fr(beat(16))

def raw(n):
    t = n / FPS
    if n < fr(1.95): return s_dawn(t)
    if n < fr(beat(4)): return s_dunes(t - ft(1.95))
    if n < fr(5.38): return s_stars(t - ft(beat(4)))
    if n < fr(beat(8)): return s_paper(t - ft(5.38))
    if n < F_GAP0: return s_horizon(t)
    if n < F_DROP: return None
    if n < fr(beat(20)): return s_title(t)
    if n < fr(beat(28)): return s_montage(t)
    return s_outro(t)

GRAIN = [np.random.default_rng(900 + i).normal(0, 0.035, (H, W)).astype(np.float32) for i in range(8)]
_r = np.sqrt(((XX - W / 2) / (W / 2)) ** 2 + ((YY - H / 2) / (H / 2)) ** 2) / math.sqrt(2)
VIG = (1 - 0.38 * _r ** 2.4)[..., None].astype(np.float32)
HITS = [beat(k) for k in range(31) if k % 4 in (0, 2)]
INS_T = [T for T, _, ins in MONT if ins]
PUNCH = [fr(beat(8)), fr(beat(20)), fr(beat(28))]

def zoomblur(img, amt):
    acc = np.zeros_like(img)
    for j in range(6): acc += cam(img, 1 + amt * j / 5)
    return acc / 6

def chroma(img, a):
    out = img.copy()
    for ch, sgn in ((0, 1), (2, -1)):
        s = 1 + sgn * a / 900; M = np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * H / 2]])
        out[..., ch] = cv2.warpAffine(np.ascontiguousarray(img[..., ch]), M, (W, H), borderMode=cv2.BORDER_REFLECT)
    return out

def frame(n):
    t = n / FPS
    img = raw(n)
    if img is None:
        img = np.zeros((H, W, 3), np.float32); handle(img); return img
    img = img.copy() if not img.flags.writeable else img
    for P in PUNCH:
        if 0 <= n - P < 3: img = zoomblur(img, [0.09, 0.05, 0.025][n - P])
    a = 0.0
    for h in HITS:
        if 0 <= t - h + 1e-6 < 0.3:
            amp = 2.5 if h < 7 else 6.0
            a = max(a, amp * math.exp(-(t - ft(h)) / 0.07))
    for T in INS_T:
        if 0 <= n - fr(T) < 7: a = max(a, 10.0 * math.exp(-(n - fr(T)) / 3))
    if t > 12.24 and t < 13.5: a = max(a, 4 * ((t - 12.24) / 1.26) ** 2)
    if a > 0.3: img = chroma(img, a)
    if n == F_DROP: img[:] = CREAM
    if n == F_DROP + 1: img = mix(img, CREAM, 0.55)
    if n == fr(beat(20)): img = mix(img, CREAM, 0.6)
    img = img * VIG + GRAIN[n % 8][..., None]
    handle(img)
    if t > 25.95: img *= max(0.0, (26.30 - t) / 0.35)
    return np.clip(img, 0, 1)

def to_u8(img): return (img * 255 + 0.5).astype(np.uint8)