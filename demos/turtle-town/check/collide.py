# blender -b -P collide.py : triangle-level overlap test between every pair of links that move relative to each other
import json, struct, os, itertools
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = json.load(open(R + '/check/anim.json'))
links = {}
for m in A['man']:
    b = open(R + '/' + m['file'], 'rb').read(); n = struct.unpack_from('<I', b, 80)[0]
    V = []
    for i in range(n):
        f = struct.unpack_from('<9f', b, 84 + 50 * i + 12)
        for k in range(3): V.append((f[3*k], f[3*k+2], -f[3*k+1]))
    links.setdefault(m['link'], []).append((m['name'], V))
hits = {}
polys = {l: [(p[0], p[1], [(3*i, 3*i+1, 3*i+2) for i in range(len(p[1])//3)]) for p in ps] for l, ps in links.items()}
fixed = {p[0]: BVHTree.FromPolygons(p[1], p[2]) for p in polys['body']}
def bb(V): return [(min(v[k] for v in V), max(v[k] for v in V)) for k in range(3)]
fb = {p[0]: bb(p[1]) for p in polys['body']}
hit = lambda a, b: all(a[k][0] < b[k][1] and b[k][0] < a[k][1] for k in range(3))
rough = {l: [bb(p[1]) for p in ps] for l, ps in polys.items()}
tests = 0
for fi, F in enumerate(A['frames']):
    cur = []
    for l, ps in polys.items():
        if l == 'body': continue
        e = F[l]; M = Matrix([[e[r + 4*c] for c in range(4)] for r in range(4)])
        for pi, p in enumerate(ps):
            r = rough[l][pi]
            c = [M @ Vector((r[0][i], r[1][j], r[2][k])) for i in (0,1) for j in (0,1) for k in (0,1)]
            cur.append([l, p[0], bb(c), M, p, None])
    def tree(c):
        if c[5] is None: c[5] = BVHTree.FromPolygons([c[3] @ Vector(v) for v in c[4][1]], c[4][2])
        return c[5]
    for a in cur:
        for n, bx in fb.items():
            if hit(a[2], bx):
                tests += 1; o = tree(a).overlap(fixed[n])
                if o: h = hits.setdefault((a[1], n), [0, 0, fi]); h[0] += 1; h[1] = max(h[1], len(o))
    for a, b in itertools.combinations(cur, 2):
        if a[0] != b[0] and hit(a[2], b[2]):
            tests += 1; o = tree(a).overlap(tree(b))
            if o: h = hits.setdefault((a[1], b[1]), [0, 0, fi]); h[0] += 1; h[1] = max(h[1], len(o))
out = ['frames %d, pair tests %d, colliding pairs %d' % (len(A['frames']), tests, len(hits))] + ['%s x %s : %d frames, max %d tris, first %d' % (*k, *v) for k, v in sorted(hits.items(), key=lambda q: -q[1][0])]
open(R + '/check/collisions.txt', 'w').write('\n'.join(out)); print('\n'.join(out))
