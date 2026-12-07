import numpy as np, math, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import crane_ops as co
from crane_ops import ease, U, pi, R2, EPS

H = 0.0032
WINSET = 0.0045
FPS = 30
NF = 600

faces, ev = co.build()
print('faces', len(faces))

# ---------------------------------------------------------------- conforming mesh
pts = []


def pid(p):
    for i, q in enumerate(pts):
        if abs(q[0] - p[0]) < 1e-6 and abs(q[1] - p[1]) < 1e-6:
            return i
    pts.append(np.array(p, float))
    return len(pts) - 1


raw = []
for f in faces:
    ids = []
    for p in f.poly:
        k = pid(p)
        if not ids or ids[-1] != k:
            ids.append(k)
    if len(ids) > 1 and ids[0] == ids[-1]:
        ids.pop()
    raw.append(ids)
PT = np.array(pts)
polys = []
for ids in raw:
    out = []
    n = len(ids)
    for i in range(n):
        a = ids[i]; b = ids[(i + 1) % n]
        out.append(a)
        pa = PT[a]; ab = PT[b] - pa; L = np.linalg.norm(ab)
        w = PT - pa
        tp = (w @ ab) / L
        dist = np.abs(w[:, 0] * ab[1] - w[:, 1] * ab[0]) / L
        on = [(tp[k], k) for k in range(len(PT)) if dist[k] < 1e-6 and 1e-5 < tp[k] < L - 1e-5]
        on.sort()
        out += [k for _, k in on]
    polys.append(out)

edges = {}
for fi, ids in enumerate(polys):
    n = len(ids)
    for i in range(n):
        a = ids[i]; b = ids[(i + 1) % n]
        edges.setdefault((min(a, b), max(a, b)), []).append((fi, i))


def inset(P, w):
    n = len(P)
    out = np.zeros_like(P)
    for i in range(n):
        p = P[i]
        e1 = co.unit(p - P[i - 1]); e2 = co.unit(P[(i + 1) % n] - p)
        n1 = np.array([-e1[1], e1[0]]); n2 = np.array([-e2[1], e2[0]])
        w1 = w[i - 1]; w2 = w[i]
        cr = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(cr) < 1e-6:
            out[i] = p + n1 * 0.5 * (w1 + w2)
        else:
            rhs = n2 * w2 - n1 * w1
            a = (rhs[0] * e2[1] - rhs[1] * e2[0]) / cr
            out[i] = p + n1 * w1 + e1 * a
    return out


Pin = []
base = []
nv = 0
for fi, ids in enumerate(polys):
    P = PT[ids]; n = len(ids)
    area = 0.5 * abs(sum(P[i, 0] * P[(i + 1) % n, 1] - P[(i + 1) % n, 0] * P[i, 1] for i in range(n)))
    per = sum(np.linalg.norm(P[(i + 1) % n] - P[i]) for i in range(n))
    wf = min(WINSET, 0.3 * 2 * area / per)
    w = [wf if len(edges[(min(ids[i], ids[(i + 1) % n]), max(ids[i], ids[(i + 1) % n]))]) == 2 else 0.0 for i in range(n)]
    Pin.append(inset(P, w))
    base.append(nv)
    nv += 2 * n
print('verts', nv)

mpolys = []   # (vertex list, material, birth)
for fi, ids in enumerate(polys):
    n = len(ids); b = base[fi]
    mpolys.append(([b + i for i in range(n)], 0, 1e9))
    mpolys.append(([b + n + i for i in reversed(range(n))], 1, 1e9))
bridges = []
for (ga, gb), lst in edges.items():
    if len(lst) == 1:
        fi, i = lst[0]; n = len(polys[fi]); b = base[fi]; j = (i + 1) % n
        mpolys.append(([b + i, b + n + i, b + n + j, b + j], 0, 1e9))
    elif len(lst) == 2:
        (fA, iA), (fB, iB) = lst
        nA = len(polys[fA]); nB = len(polys[fB]); bA = base[fA]; bB = base[fB]
        jA = (iA + 1) % nA; jB = (iB + 1) % nB
        mid = 0.5 * (PT[ga] + PT[gb])
        birth = 1e9
        for (c0, c1, tb) in co.creases:
            d = c1 - c0; L2 = d @ d
            s = min(1.0, max(0.0, ((mid - c0) @ d) / L2))
            if np.linalg.norm(c0 + s * d - mid) < 1e-5:
                birth = min(birth, tb)
        if birth > 1e8:
            birth = 0.0
        mpolys.append(([bA + iA, bB + jB, bB + iB, bA + jA], 0, birth))
        mpolys.append(([bA + nA + iA, bA + nA + jA, bB + nB + iB, bB + nB + jB], 1, birth))
        bridges.append((bA + iA, bB + jB))

UVall = np.zeros((nv, 2))
for fi in range(len(polys)):
    n = len(polys[fi]); b = base[fi]
    uv = (Pin[fi] / R2 + 1) / 2
    UVall[b:b + n] = uv; UVall[b + n:b + 2 * n] = uv
loop_total = np.array([len(p[0]) for p in mpolys], np.int32)
loop_verts = np.array([v for p in mpolys for v in p[0]], np.int32)
mat = np.array([p[1] for p in mpolys], np.int32)
birth = np.array([p[2] for p in mpolys], np.float32)
uvs = UVall[loop_verts].astype(np.float32)


# ---------------------------------------------------------------- per-frame model verts
def model_verts(t):
    V = np.zeros((nv, 3))
    for fi, f in enumerate(faces):
        T, mu = co.face_state(f, t)
        n = len(polys[fi]); b = base[fi]
        P = Pin[fi] @ T[:3, :2].T + T[:3, 3]
        nr = T[:3, 2]
        V[b:b + n] = P + (mu * EPS + H / 2) * nr
        V[b + n:b + 2 * n] = P + (mu * EPS - H / 2) * nr
    return V


def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def hermite(ts, ps, t, m0=None, m1=None):
    ts = np.asarray(ts, float); ps = np.asarray(ps, float); n = len(ts)
    ms = np.zeros_like(ps)
    for i in range(n):
        if i == 0:
            ms[i] = (ps[1] - ps[0]) / (ts[1] - ts[0]) if m0 is None else m0
        elif i == n - 1:
            ms[i] = (ps[-1] - ps[-2]) / (ts[-1] - ts[-2]) if m1 is None else m1
        else:
            h0 = ts[i] - ts[i - 1]; h1 = ts[i + 1] - ts[i]
            ms[i] = ((ps[i] - ps[i - 1]) / h0 * h1 + (ps[i + 1] - ps[i]) / h1 * h0) / (h0 + h1)
    t = min(max(t, ts[0]), ts[-1])
    i = int(min(max(np.searchsorted(ts, t, side='right') - 1, 0), n - 2))
    h = ts[i + 1] - ts[i]; s = (t - ts[i]) / h
    return ((2 * s ** 3 - 3 * s ** 2 + 1) * ps[i] + (s ** 3 - 2 * s ** 2 + s) * h * ms[i]
            + (-2 * s ** 3 + 3 * s ** 2) * ps[i + 1] + (s ** 3 - s ** 2) * h * ms[i + 1])


YAW = math.radians(38.0)
verts = np.zeros((NF, nv, 3), np.float32)
pos10 = np.zeros(3)
FT = [10.0, 11.0, 12.2, 13.4, 15.5, 18.0, 20.0]
FP = [None, (0.75, 0.8, 1.25), (1.15, 3.1, 2.25), (0.9, 6.0, 2.8), (1.6, 13.5, 4.4), (4.6, 29.0, 8.3), (8.5, 45.0, 11.6)]


def fpath(t):
    return hermite(FT, FP, t, m0=np.zeros(3))


for fr in range(NF):
    t = fr / FPS
    Vm = model_verts(t)
    if t <= 10.0:
        flip = pi * sum(ease(U(t, a, b)) for a, b in co.FLIPS)
        M = Rz(YAW * ease((t - 7.0) / 1.8)) @ Rx(0.5 * pi * ease((t - 6.95) / 1.4)) @ Ry(flip)
        Vw = Vm @ M.T
        pos = np.array([0, 0, -Vw[:, 2].min() + 0.0015])
        if fr == 300:
            pos10 = pos.copy()
            FP[0] = tuple(pos10)
    else:
        p = fpath(t)
        v = (fpath(min(t + 0.01, 20.0)) - fpath(t - 0.01)) / (min(t + 0.01, 20.0) - (t - 0.01))
        w = ease((t - 10.0) / 0.9)
        dy = math.atan2(v[1], v[0]) - YAW
        dy = (dy + pi) % (2 * pi) - pi
        yaw = YAW + w * dy
        pitch = w * min(0.5, 0.6 * math.atan2(v[2], math.hypot(v[0], v[1])))
        M = Rz(yaw) @ Ry(-pitch) @ Rx(0.5 * pi) @ Ry(3 * pi)
        Vw = Vm @ M.T
        pos = p + np.array([0, 0, 0.045 * co.flap_f(co.phase(t) - 0.18) * ease((t - 10.0) / 0.5)])
    verts[fr] = Vw + pos
    if fr % 100 == 0:
        gap = max(np.linalg.norm(Vm[a] - Vm[b]) for a, b in bridges)
        print('frame', fr, 'max bridge gap', round(float(gap), 4), 'zmax', round(float(verts[fr][:, 2].max()), 3))

# ---------------------------------------------------------------- camera
cen = verts.mean(axis=1).astype(float)
k = np.exp(-0.5 * (np.arange(-21, 22) / 7.0) ** 2); k /= k.sum()
pad = np.concatenate([np.repeat(cen[:1], 21, 0), cen, np.repeat(cen[-1:], 21, 0)])
tgt = np.stack([np.convolve(pad[:, i], k, mode='valid') for i in range(3)], axis=1)
tgt[:, 2] += 0.05
CT = [0.0, 5.0, 10.0, 13.0, 16.5, 20.0]
CP = [(2.4, -4.9, 3.3), (1.2, -4.8, 2.5), (-0.9, -4.1, 1.55), (-0.7, -2.4, 1.9), (0.0, 0.4, 2.4), (0.3, 1.2, 2.6)]
cam = np.array([hermite(CT, CP, fr / FPS, m1=np.zeros(3)) for fr in range(NF)])

np.savez(os.path.join(HERE, 'crane_geom.npz'), verts=verts, loop_total=loop_total, loop_verts=loop_verts,
         mat=mat, birth=birth, uvs=uvs, cam=cam.astype(np.float32), tgt=tgt.astype(np.float32))

flaps = []
kk = 0
while True:
    lo, hi = 10.0, 21.0
    for _ in range(50):
        mid = 0.5 * (lo + hi)
        if co.phase(mid) < kk:
            lo = mid
        else:
            hi = mid
    if lo >= 19.6:
        break
    flaps.append(lo); kk += 1
json.dump(dict(ev=ev, flips=co.FLIPS, flaps=flaps, standup=(6.95, 8.35)), open(os.path.join(HERE, 'events.json'), 'w'))
print('saved', verts.shape, 'polys', len(mpolys), 'flaps', len(flaps))
