import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chessgame import parse_game, Pos

FPS = 30
DUR = 30.0
HT = {'P': .97, 'R': 1.07, 'N': 1.1, 'B': 1.35, 'Q': 1.65, 'K': 1.9}
RAD = {'P': .27, 'R': .33, 'N': .32, 'B': .32, 'Q': .35, 'K': .36}
MASS = {'P': .6, 'N': .75, 'B': .75, 'R': .9, 'Q': 1.0, 'K': 1.0}
# relative slot weights: calm opening, quick middle, slow at sacrifices / checks
W = [1, 1, 1, 1,
     .75, .75, .8, .75, .8, .75,
     .7, .7, .7, .7, .7, .7, .7, .7,
     1.0, .75, 1.0, .7, 1.2, .7, 1.15, .8, .7, .65, 1.1, .7, 1.4, 1.0, 1.7]
T0 = 0.4
MATE_T = 25.0
KING_TIP = (25.70, 26.45)


def xy(sq):
    return (sq[0] - 3.5, sq[1] - 3.5)


def build():
    moves, _ = parse_game()
    f = (MATE_T - T0) / sum(W)
    p0 = Pos()
    cur = {i: xy(s) for s, i in p0.ids.items()}
    kind = {i: i[1] for i in p0.ids.values()}
    segs = {i: [] for i in cur}
    events, glides, tray_n = [], [], {'w': 0, 'b': 0}
    t = T0
    for m, w in zip(moves, W):
        s, e = t, t + w * f
        if m['n'] == 33:
            e = MATE_T
        d = e - s
        m['s'], m['e'] = s, e
        parts = [(m['id'], s, e)]
        if m['castle']:
            rid, rf, rt = m['castle']
            parts = [(m['id'], s, s + .55 * d), (rid, s + .35 * d, e)]
            m['castle_xy'] = (xy(rt))
        captured_id = m['capture']
        for pid, t0, t1 in parts:
            a = cur[pid]
            b = xy(m['to']) if pid == m['id'] else xy(m['castle'][2])
            seg = (b[0] - a[0], b[1] - a[1])
            obst = 0.0
            for q, qp in cur.items():
                if q == pid or q == captured_id:
                    continue
                if pid != m['id'] or True:
                    pass
                dx, dy = b[0] - a[0], b[1] - a[1]
                L2 = dx * dx + dy * dy
                u = max(0, min(1, ((qp[0] - a[0]) * dx + (qp[1] - a[1]) * dy) / L2)) if L2 else 0
                px, py = a[0] + u * dx, a[1] + u * dy
                if math.hypot(qp[0] - px, qp[1] - py) < RAD[kind[q]] + RAD[kind[pid]] + .1:
                    obst = max(obst, HT[kind[q]] + .12)
            minlift = .5 if kind[pid] == 'N' else .3
            H = min(2.3, max(minlift, obst))
            segs[pid].append(dict(type='move', t0=t0, t1=t1, a=a, b=b, H=H))
            cur[pid] = b
            glides.append((t0 + .2 * (t1 - t0), t0 + .85 * (t1 - t0), MASS[kind[pid]]))
            ek = 'mate' if m['mate'] else 'check' if m['check'] else 'capture' if captured_id else 'move'
            if pid == m['id'] and m['castle']:
                ek = 'move'
            events.append(dict(t=t1, kind=ek if pid == m['id'] else 'move', mass=MASS[kind[pid]]))
        if captured_id:
            col = captured_id[0]
            k = tray_n[col]; tray_n[col] += 1
            sx = (-1 if col == 'w' else 1) * (5.6 + .95 * (k % 2))
            ty = -1.9 + 1.25 * (k // 2) + (.25 if k % 2 else 0)
            t0 = s + .1 * d
            t1 = t0 + .7
            segs[captured_id].append(dict(type='fly', t0=t0, t1=t1, a=cur[captured_id], b=(sx, ty), A=1.5))
            cur[captured_id] = (sx, ty)
            events.append(dict(t=t1, kind='tray', mass=MASS[m['capture_kind']]))
        if m['check']:
            m['ring_xy'] = xy(m['king_sq'])
        t = e
    return dict(moves=moves, segs=segs, events=events, glides=glides, kind=kind, init={i: xy(s) for s, i in p0.ids.items()})


def ss(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def sss(x):
    x = max(0.0, min(1.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def state(tl, pid, t):
    """returns (x, y, z) for piece at time t"""
    x, y = tl['init'][pid]
    z = 0.0
    for sg in tl['segs'][pid]:
        if t >= sg['t1']:
            x, y = sg['b']
            z = -0.4 if sg['type'] == 'fly' else 0.0
            continue
        if t > sg['t0']:
            u = (t - sg['t0']) / (sg['t1'] - sg['t0'])
            a, b = sg['a'], sg['b']
            if sg['type'] == 'move':
                h = sss((u - .2) / .65)
                z = sg['H'] * ss(u / .3) * (1 - ss((u - .7) / .3))
            else:
                h = ss(u * .95 + .05 * u)
                z = -0.4 * u + 4 * sg['A'] * u * (1 - u)
            x, y = a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h
        break
    return x, y, z


if __name__ == '__main__':
    tl = build()
    for m in tl['moves']:
        print(m['n'], m['san'], round(m['s'], 2), round(m['e'], 2))
