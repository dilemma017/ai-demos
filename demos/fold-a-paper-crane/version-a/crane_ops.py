import numpy as np, math

pi = math.pi
R2 = math.sqrt(2.0)
EPS = 0.005
o3 = np.zeros(3)
X3 = np.array([1.0, 0, 0])
Z3 = np.array([0, 0, 1.0])


def ease(u):
    u = 0.0 if u < 0 else (1.0 if u > 1 else u)
    return u * u * (3 - 2 * u)


def U(t, t0, t1):
    return min(1.0, max(0.0, (t - t0) / (t1 - t0)))


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def P3(p):
    return np.array([p[0], p[1], 0.0])


def rot(a, d, ang):
    a = np.asarray(a, float)
    d = unit(d)
    K = np.array([[0, -d[2], d[1]], [d[2], 0, -d[0]], [-d[1], d[0], 0]])
    R = np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * (K @ K)
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = a - R @ a
    return M


def app(M, p):
    return M[:3, :3] @ p + M[:3, 3]


def frame(a, b, c):
    e1 = unit(b - a)
    e3 = unit(np.cross(e1, c - a))
    e2 = np.cross(e3, e1)
    M = np.eye(4)
    M[:3, 0] = e1
    M[:3, 1] = e2
    M[:3, 2] = e3
    M[:3, 3] = a
    return M


def tri_map(src, dst):
    return frame(*dst) @ np.linalg.inv(frame(*src))


class Face:
    def __init__(self, poly, T=None, layer=0.0, recs=None, tags=None):
        self.poly = np.asarray(poly, float)
        self.T = np.eye(4) if T is None else T
        self.layer = layer
        self.recs = [] if recs is None else recs
        self.tags = set() if tags is None else tags

    def flat(self):
        return self.poly @ self.T[:2, :2].T + self.T[:2, 3]

    def c(self):
        return self.flat().mean(axis=0)

    def sigma(self):
        return 1.0 if self.T[2, 2] > 0 else -1.0


creases = []


def split_face(f, a, d, tb):
    q = f.flat()
    s = d[0] * (q[:, 1] - a[1]) - d[1] * (q[:, 0] - a[0])
    tol = 1e-7
    if not (s.max() > tol and s.min() < -tol):
        return [f]
    pos, neg, cut = [], [], []
    n = len(q)
    for i in range(n):
        j = (i + 1) % n
        p = f.poly[i]
        if s[i] >= -tol:
            pos.append(p)
        if s[i] <= tol:
            neg.append(p)
        if abs(s[i]) <= tol:
            cut.append(p)
        if (s[i] > tol and s[j] < -tol) or (s[i] < -tol and s[j] > tol):
            x = p + (s[i] / (s[i] - s[j])) * (f.poly[j] - p)
            pos.append(x)
            neg.append(x)
            cut.append(x)
    if len(cut) >= 2:
        creases.append((cut[0], cut[-1], tb))
    out = []
    for pl in (pos, neg):
        P = np.array(pl)
        m = len(P)
        if m < 3:
            continue
        ar = 0.5 * abs(sum(P[i, 0] * P[(i + 1) % m, 1] - P[(i + 1) % m, 0] * P[i, 1] for i in range(m)))
        if ar > 1e-10:
            out.append(Face(P, f.T.copy(), f.layer, list(f.recs), set(f.tags)))
    return out


def run_op(faces, t0, t1, splits, groups, relayer=None, keep_mu=False):
    for (a, d, pred) in splits:
        out = []
        for f in faces:
            out += split_face(f, a, d, t0) if pred(f) else [f]
        faces = out
    for f in faces:
        Ts = f.T.copy()
        mus = f.sigma() * f.layer
        g = None
        for gg in groups:
            if gg['sel'](f):
                g = gg
                break
        if g is not None:
            Te = g['Tend'](Ts)
            le = g['layer'](f.layer)
            fn = g['fn']
            for tg in g.get('tags', ()):
                f.tags.add(tg)
        else:
            Te = Ts
            le = relayer(f) if relayer else f.layer
            fn = None
        f.T = Te
        f.layer = le
        mue = mus if keep_mu else f.sigma() * le
        f.recs.append((t0, t1, Ts, mus, Te, mue, fn))
    return faces


def face_state(f, t):
    T = np.eye(4)
    mu = 0.0
    for (t0, t1, Ts, mus, Te, mue, fn) in f.recs:
        if t < t0:
            break
        if t >= t1:
            T, mu = Te, mue
            continue
        T = fn(t, Ts) if fn else Ts
        mu = mus + (mue - mus) * ease((t - t0) / (t1 - t0))
        break
    return T, mu


# ---------------------------------------------------------------- geometry constants
yh = 1 - R2
S = np.array([0.0, -R2]); S3 = P3(S)
Q3 = np.array([0.0, yh, 0.0])
PL3 = np.array([yh, yh, 0.0]); PR3 = np.array([-yh, yh, 0.0])
ML3 = np.array([-R2 / 2, -R2 / 2, 0.0]); MR3 = np.array([R2 / 2, -R2 / 2, 0.0])
W3 = np.array([-R2, 0.0, 0.0])
dM = np.array([-1.0, -1.0, 0.0]) / R2
ax2 = np.array([0.0, -1.0, 0.0])
tK = math.tan(math.radians(22.5)); tN = math.tan(math.radians(11.25))
dKL = unit(PL3 - S3); dKR = unit(PR3 - S3)
aN = math.radians(11.25)
dNL = np.array([-math.sin(aN), math.cos(aN), 0.0]); dNR = np.array([math.sin(aN), math.cos(aN), 0.0])
yv = -0.45; V3 = np.array([0.0, yv, 0.0])
gN = math.radians(17.0); gT = math.radians(14.0)
rN = np.array([-math.cos(gN), -math.sin(gN), 0.0]); rT = np.array([math.cos(gT), -math.sin(gT), 0.0])
yw = -0.22

T_F1 = (0.60, 1.35); T_F2 = (1.35, 2.05); T_SQF = (2.05, 2.80); T_SQB = (3.12, 3.80)
T_PB = (3.80, 4.50); T_PF = (4.80, 5.50); T_NF = (5.50, 6.05); T_NB = (6.35, 6.90)
T_NT = (6.90, 8.10); T_HD = (8.10, 8.55); T_WG = 8.55
FLIPS = [(2.80, 3.12), (4.50, 4.80), (6.05, 6.35)]


def Leq(f, v):
    return abs(f.layer - v) < 1e-6


def sM(f):
    c = f.c()
    return dM[0] * c[1] - dM[1] * c[0]


def outerK(c):
    return abs(c[0]) > (c[1] + R2) * tK + 1e-9


def outerN(c):
    return abs(c[0]) > (c[1] + R2) * tN + 1e-9


def side(r, v, c):
    return r[0] * (c[1] - v[1]) - r[1] * (c[0] - v[0])


def flap_f(ph):
    u = ph % 1.0
    if u < 0.42:
        return -math.cos(pi * u / 0.42)
    return math.cos(pi * (u - 0.42) / 0.58)


def phase(t):
    tau = t - 10.0
    return 2.0 * tau + 0.9 * (1 - math.exp(-tau / 1.5))


def omega(t):
    if t < 8.55:
        return 0.0
    if t < 9.40:
        return math.radians(100) * ease((t - 8.55) / 0.85)
    if t < 9.60:
        return math.radians(100)
    if t < 10.0:
        return math.radians(100 - 52 * ease((t - 9.6) / 0.4))
    return math.radians(90 + 42 * flap_f(phase(t)))


def squash_groups(t0, t1, zs, Lo, Li, left_only, lay):
    sg = -zs

    def ab(t):
        u = U(t, t0, t1)
        if u < 0.4:
            a = 0.5 * pi * ease(u / 0.4)
            return a, a, False
        a = 0.5 * pi * (1 - ease((u - 0.4) / 0.6))
        return a, pi - a, True

    def tip(a):
        b = 2 * math.atan(math.sin(a))
        return np.array([0.0, -R2 * math.cos(b), zs * R2 * math.sin(b)])

    src = (o3, ML3, W3)

    def f2o(t, Ts):
        a, b, ph = ab(t)
        return rot(o3, ax2, sg * a) @ Ts

    def f2i(t, Ts):
        a, b, ph = ab(t)
        return rot(o3, ax2, sg * b) @ Ts

    def f1o(t, Ts):
        a, b, ph = ab(t)
        if not ph:
            return rot(o3, ax2, sg * a) @ Ts
        return tri_map(src, (o3, app(rot(o3, ax2, sg * a), ML3), tip(a))) @ Ts

    def f1i(t, Ts):
        a, b, ph = ab(t)
        if not ph:
            return rot(o3, ax2, sg * a) @ Ts
        return tri_map(src, (o3, app(rot(o3, ax2, sg * b), ML3), tip(a))) @ Ts

    lo = (lambda f: f.c()[0] < 0) if left_only else (lambda f: True)
    Rl = rot(o3, ax2, pi)
    Rm = rot(o3, dM, pi)
    return [
        dict(sel=lambda f: Leq(f, Lo) and lo(f) and sM(f) > 0, fn=f2o, Tend=lambda Ts: Ts, layer=lambda L: lay[0]),
        dict(sel=lambda f: Leq(f, Li) and lo(f) and sM(f) > 0, fn=f2i, Tend=lambda Ts: Rl @ Ts, layer=lambda L: lay[1]),
        dict(sel=lambda f: Leq(f, Lo) and lo(f) and sM(f) < 0, fn=f1o, Tend=lambda Ts: Rm @ Ts, layer=lambda L: lay[2]),
        dict(sel=lambda f: Leq(f, Li) and lo(f) and sM(f) < 0, fn=f1i, Tend=lambda Ts: Rl @ Rm @ Ts, layer=lambda L: lay[3]),
    ]


def petal(faces, t0, t1, zs, Lf, Ls, Lp, Lside):
    s22 = math.sin(math.radians(22.5))

    def th(t):
        return pi * ease(U(t, t0, t1))

    def psi(a):
        return 2 * math.atan2(s22 * math.sin(a / 2), math.cos(a / 2))

    def RP(a):
        return rot(Q3, X3, -zs * a)

    def RS(sd, p):
        return rot(S3, dKL if sd < 0 else dKR, (zs if sd < 0 else -zs) * p)

    def fS2(sd):
        return lambda t, Ts: RS(sd, psi(th(t))) @ Ts

    def fS1(sd):
        Pt = PL3 if sd < 0 else PR3
        Mt = ML3 if sd < 0 else MR3

        def fn(t, Ts):
            a = th(t)
            if a < 1e-6:
                return Ts
            return tri_map((S3, Pt, Mt), (app(RP(a), S3), Pt, app(RS(sd, psi(a)), Mt))) @ Ts
        return fn

    groups = [dict(sel=lambda f: Leq(f, Lf) and not outerK(f.c()) and f.c()[1] < yh,
                   fn=lambda t, Ts: RP(th(t)) @ Ts, Tend=lambda Ts: RP(pi) @ Ts, layer=lambda L: Lp)]
    for sd in (-1, 1):
        groups.append(dict(sel=lambda f, sd=sd: Leq(f, Ls) and outerK(f.c()) and f.c()[0] * sd > 0,
                           fn=fS2(sd), Tend=lambda Ts, sd=sd: RS(sd, pi) @ Ts, layer=lambda L: Lside))
        groups.append(dict(sel=lambda f, sd=sd: Leq(f, Lf) and outerK(f.c()) and f.c()[0] * sd > 0,
                           fn=fS1(sd), Tend=lambda Ts, sd=sd: RP(pi) @ RS(sd, pi) @ Ts, layer=lambda L: Lside))
    splits = [(S, dKL, lambda f: (Leq(f, Lf) or Leq(f, Ls)) and f.c()[0] < 0),
              (S, dKR, lambda f: (Leq(f, Lf) or Leq(f, Ls)) and f.c()[0] > 0),
              (Q3, X3, lambda f: Leq(f, Lf))]
    return run_op(faces, t0, t1, splits, groups)


def narrow(faces, t0, t1, zs, page, layfn):
    groups = []
    for sd, d in ((-1, dNL), (1, dNR)):
        ang = zs if sd < 0 else -zs
        groups.append(dict(sel=lambda f, sd=sd: page(f) and outerN(f.c()) and f.c()[0] * sd > 0,
                           fn=lambda t, Ts, d=d, ang=ang: rot(S3, d, ang * pi * ease(U(t, t0, t1))) @ Ts,
                           Tend=lambda Ts, d=d: rot(S3, d, pi) @ Ts, layer=layfn))
    splits = [(S, dNL, lambda f: page(f) and f.c()[0] < 0), (S, dNR, lambda f: page(f) and f.c()[0] > 0)]
    return run_op(faces, t0, t1, splits, groups)


def reverse_fn(Vp, d0, rho, t0, t1, w0, w1):
    def fn(t, Ts):
        u = ease(U(U(t, t0, t1), w0, w1))
        Rz = rot(Vp, Z3, rho * u)
        return rot(Vp, Rz[:3, :3] @ d0, pi * u) @ Rz @ Ts
    return fn


def build():
    faces = [Face(np.array([[R2, 0], [0, R2], [-R2, 0], [0, -R2]]))]
    ev = []
    t0, t1 = T_F1
    faces = run_op(faces, t0, t1, [(o3, X3, lambda f: True)],
                   [dict(sel=lambda f: f.c()[1] > 0, fn=lambda t, Ts: rot(o3, X3, pi * ease(U(t, *T_F1))) @ Ts,
                         Tend=lambda Ts: rot(o3, X3, pi) @ Ts, layer=lambda L: 1.0)])
    ev.append(('fold', t0, t1))
    t0, t1 = T_F2
    faces = run_op(faces, t0, t1, [(o3, ax2, lambda f: True)],
                   [dict(sel=lambda f: f.c()[0] > 0, fn=lambda t, Ts: rot(o3, ax2, pi * ease(U(t, *T_F2))) @ Ts,
                         Tend=lambda Ts: rot(o3, ax2, pi) @ Ts, layer=lambda L: 3.0 - L)])
    ev.append(('fold', t0, t1))
    t0, t1 = T_SQF
    faces = run_op(faces, t0, t1, [(o3, dM, lambda f: f.layer > 1.5)],
                   squash_groups(t0, t1, 1.0, 3.0, 2.0, False, (2.0, 1.0, 3.0, 3.0)))
    ev.append(('squash', t0, t1))
    t0, t1 = T_SQB
    faces = run_op(faces, t0, t1, [(o3, dM, lambda f: f.layer < 1.5 and f.c()[0] < 0)],
                   squash_groups(t0, t1, -1.0, 0.0, 1.0, True, (1.0, 1.0, 0.0, 0.0)),
                   relayer=lambda f: 2.0 if (Leq(f, 1.0) and f.c()[0] > 0) else f.layer)
    ev.append(('squash', t0, t1))
    faces = petal(faces, T_PB[0], T_PB[1], -1.0, 0.0, 1.0, -2.0, -1.0); ev.append(('petal',) + T_PB)
    faces = petal(faces, T_PF[0], T_PF[1], 1.0, 3.0, 2.0, 5.0, 4.0); ev.append(('petal',) + T_PF)
    faces = narrow(faces, T_NF[0], T_NF[1], 1.0, lambda f: f.layer > 1.5, lambda L: 11.0 - L); ev.append(('narrow',) + T_NF)
    faces = narrow(faces, T_NB[0], T_NB[1], -1.0, lambda f: f.layer < 1.5, lambda L: -5.0 - L); ev.append(('narrow',) + T_NB)
    t0, t1 = T_NT
    tl = lambda L: 3.0 - L if L < 1.5 else 19.0 - L
    dn0 = np.array([0, -1.0, 0])
    groups = [
        dict(sel=lambda f: f.c()[0] < 0 and side(rN, V3, f.c()) > 0, tags=('neck',),
             fn=reverse_fn(V3, dn0, -(pi - 2 * gN), t0, t1, 0.0, 0.62),
             Tend=lambda Ts: rot(V3, rN, pi) @ Ts, layer=tl),
        dict(sel=lambda f: f.c()[0] > 0 and side(rT, V3, f.c()) < 0, tags=('tail',),
             fn=reverse_fn(V3, dn0, (pi - 2 * gT), t0, t1, 0.38, 1.0),
             Tend=lambda Ts: rot(V3, rT, pi) @ Ts, layer=tl)]
    faces = run_op(faces, t0, t1, [(V3, rN, lambda f: f.c()[0] < 0), (V3, rT, lambda f: f.c()[0] > 0)], groups,
                   relayer=lambda f: f.layer + 16.0 if f.layer > 1.5 else f.layer)
    ev.append(('reverse', t0, t0 + 0.62 * (t1 - t0))); ev.append(('reverse', t0 + 0.38 * (t1 - t0), t1))
    t0, t1 = T_HD
    ell = R2 + yv
    dn = np.array([-math.sin(2 * gN), math.cos(2 * gN), 0.0])
    Vh = V3 + 0.78 * ell * dn
    ad = math.atan2(dn[1], dn[0]); ah = math.radians(220.0); ar = 0.5 * (ad + ah)
    rh = np.array([math.cos(ar), math.sin(ar), 0.0])
    st = side(rh, Vh, V3 + ell * dn)
    hl = lambda L: 9.05 + (9 - L) * 0.06 if L < 9.5 else 9.95 - (L - 10) * 0.06
    faces = run_op(faces, t0, t1, [(Vh, rh, lambda f: 'neck' in f.tags)],
                   [dict(sel=lambda f: 'neck' in f.tags and side(rh, Vh, f.c()) * st > 0,
                         fn=reverse_fn(Vh, dn, ah - ad, t0, t1, 0.0, 1.0),
                         Tend=lambda Ts: rot(Vh, rh, pi) @ Ts, layer=hl)])
    ev.append(('head', t0, t1))
    aw = np.array([0.0, yw, 0.0])
    hf = np.array([0.0, yw, 19.5 * EPS]); hb = np.array([0.0, yw, -0.5 * EPS])
    faces = run_op(faces, T_WG, 1e9, [(aw, X3, lambda f: f.layer > 19.9 or f.layer < -0.9)],
                   [dict(sel=lambda f: f.layer > 19.9 and f.c()[1] > yw, fn=lambda t, Ts: rot(hf, X3, omega(t)) @ Ts,
                         Tend=lambda Ts: Ts, layer=lambda L: L),
                    dict(sel=lambda f: f.layer < -0.9 and f.c()[1] > yw, fn=lambda t, Ts: rot(hb, X3, -omega(t)) @ Ts,
                         Tend=lambda Ts: Ts, layer=lambda L: L)], keep_mu=True)
    ev.append(('wing', T_WG, 9.40))
    return faces, ev
