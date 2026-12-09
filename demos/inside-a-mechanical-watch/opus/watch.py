import bpy, bmesh, os, wave
import numpy as np
from math import sin, cos, pi, radians, atan2, floor, acos, tan, asin, sqrt
from mathutils import Vector, Matrix

OUT = os.path.dirname(os.path.abspath(__file__))
RENDER = os.environ.get("WATCH_RENDER", "1") == "1"
FPS, NF = 30, 600


def sstep(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def sm5(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def lerp(a, b, x):
    return a + (b - a) * x


def pol(r, a):
    return (r * cos(a), r * sin(a))


# ---------------------------------------------------------------- timing
DEC = 1 / 6


def tau(t):
    if t <= 10:
        return t
    if t <= 10 + DEC:
        s = t - 10
        return 10 + s - s * s / (2 * DEC)
    if t <= 10.8:
        return 10 + DEC / 2
    if t <= 10.8 + DEC:
        s = t - 10.8
        return 10 + DEC / 2 + s * s / (2 * DEC)
    return t - 0.8


def side(n):
    return 1 if n % 2 == 0 else -1


def mech(t):
    u = 6 * tau(t)  # beats (21600 bph, balance 3 Hz)
    k = floor(u + 1e-9)
    s = sstep(0, 0.07, u - k)
    esc = -radians(12) * (k + s)  # 15-tooth escape wheel: half a tooth per beat
    fourth = -esc * 8 / 96
    third = -fourth * 10 / 75
    center = -third * 10 / 80
    return dict(bal=radians(210) * sin(pi * u),
                fork=-radians(9) * (side(k - 1) * (1 - s) + side(k) * s),
                esc=esc, fourth=fourth, third=third, center=center,
                barrel=-center * 12 / 96)


# ---------------------------------------------------------------- scene
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 0, NF - 1
sc.render.fps = FPS


# ---------------------------------------------------------------- materials
def mat(name, base, metallic=1.0, rough=0.2, kind=None, bs=0.2, coat=0.0, emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*base, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.02
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = 0.5
    if not kind:
        return m
    tc = N.new("ShaderNodeTexCoord")

    def math(op, a, b=None):
        n = N.new("ShaderNodeMath")
        n.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                L.new(v, n.inputs[i])
        return n.outputs[0]

    if kind == "brushed":
        mp = N.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1.0, 45.0, 1.0)
        L.new(tc.outputs["Object"], mp.inputs["Vector"])
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 6
        nz.inputs["Detail"].default_value = 8
        L.new(mp.outputs["Vector"], nz.inputs["Vector"])
        h = nz.outputs["Fac"]
    elif kind == "cotes":
        wv = N.new("ShaderNodeTexWave")
        wv.wave_type = "BANDS"
        wv.bands_direction = "DIAGONAL"
        wv.inputs["Scale"].default_value = 0.12
        wv.inputs["Distortion"].default_value = 0.0
        L.new(tc.outputs["Object"], wv.inputs["Vector"])
        h = wv.outputs["Fac"]
    elif kind == "perlage":
        vo = N.new("ShaderNodeTexVoronoi")
        vo.inputs["Scale"].default_value = 1.5
        L.new(tc.outputs["Object"], vo.inputs["Vector"])
        h = math("SINE", math("MULTIPLY", vo.outputs["Distance"], 40.0))
    elif kind == "sunburst":
        sp = N.new("ShaderNodeSeparateXYZ")
        L.new(tc.outputs["Object"], sp.inputs[0])
        h = math("SINE", math("MULTIPLY", math("ARCTAN2", sp.outputs["Y"], sp.outputs["X"]), 260.0))
    elif kind == "rings":
        wv = N.new("ShaderNodeTexWave")
        wv.wave_type = "RINGS"
        wv.inputs["Scale"].default_value = 2.5
        wv.inputs["Distortion"].default_value = 0.0
        L.new(tc.outputs["Object"], wv.inputs["Vector"])
        h = wv.outputs["Fac"]
    else:  # grain
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 40
        nz.inputs["Detail"].default_value = 6
        L.new(tc.outputs["Object"], nz.inputs["Vector"])
        h = nz.outputs["Fac"]
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1 if kind in ("perlage", "sunburst") else 0
    mr.inputs["To Min"].default_value = rough * 0.6
    mr.inputs["To Max"].default_value = rough * 1.5
    L.new(h, mr.inputs["Value"])
    L.new(mr.outputs["Result"], p.inputs["Roughness"])
    b = N.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = bs
    b.inputs["Distance"].default_value = 0.01
    L.new(h, b.inputs["Height"])
    L.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


GOLD = mat("gold", (1.0, 0.72, 0.40), 1, 0.22, "brushed", 0.12)
GOLDP = mat("goldp", (1.0, 0.76, 0.46), 1, 0.07)
RHOD = mat("rhod", (0.87, 0.87, 0.89), 1, 0.18, "cotes", 0.3)
PLATE = mat("plate", (0.80, 0.80, 0.82), 1, 0.30, "perlage", 0.25)
STEEL = mat("steel", (0.80, 0.80, 0.82), 1, 0.05)
BLUE = mat("blue", (0.05, 0.12, 0.55), 1, 0.12, coat=0.6)
RUBY = mat("ruby", (0.55, 0.0, 0.03), 0.0, 0.03, coat=1.0, emit=(0.35, 0.0, 0.02))
DIAL = mat("dial", (0.86, 0.84, 0.79), 0.3, 0.38, "grain", 0.04)
SUBD = mat("subd", (0.78, 0.77, 0.74), 0.4, 0.30, "rings", 0.12)
BLACK = mat("black", (0.015, 0.015, 0.017), 0, 0.45)
CASE = mat("case", (0.86, 0.86, 0.88), 1, 0.06)
RATCH = mat("ratch", (0.86, 0.86, 0.90), 1, 0.15, "sunburst", 0.3)
HAIR = mat("hair", (0.72, 0.74, 0.80), 1, 0.18)


# ---------------------------------------------------------------- geometry
def add_prism(bm, pts, z0, z1):
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))


def add_ring(bm, outer, ri, z0, z1):
    No = len(outer)
    ang = np.unwrap([atan2(y, x) for x, y in outer])
    M = max(48, min(256, No // 3))
    ain = [ang[0] + 2 * pi * j / M for j in range(M)]
    inner = [pol(ri, a) for a in ain]
    V = {}
    for tag, z in (("t", z1), ("b", z0)):
        V[tag + "o"] = [bm.verts.new((x, y, z)) for x, y in outer]
        V[tag + "i"] = [bm.verts.new((x, y, z)) for x, y in inner]
    i = j = 0
    tris = []
    while i < No or j < M:
        ao = ang[i + 1] if i + 1 < No else ang[0] + 2 * pi
        ai = ain[j + 1] if j + 1 < M else ain[0] + 2 * pi
        if j >= M or (i < No and ao <= ai):
            tris.append((("o", i % No), ("o", (i + 1) % No), ("i", j % M)))
            i += 1
        else:
            tris.append((("o", i % No), ("i", (j + 1) % M), ("i", j % M)))
            j += 1
    for tri in tris:
        bm.faces.new([V["t" + a][b] for a, b in tri])
        bm.faces.new([V["b" + a][b] for a, b in reversed(tri)])
    for i in range(No):
        k = (i + 1) % No
        bm.faces.new((V["bo"][i], V["bo"][k], V["to"][k], V["to"][i]))
    for i in range(M):
        k = (i + 1) % M
        bm.faces.new((V["bi"][k], V["bi"][i], V["ti"][i], V["ti"][k]))


def circle(r, n=48, c=(0, 0)):
    return [(c[0] + r * cos(2 * pi * i / n), c[1] + r * sin(2 * pi * i / n)) for i in range(n)]


def capsule(p, q, r, n=14):
    p, q = Vector(p), Vector(q)
    a = atan2(q.y - p.y, q.x - p.x)
    pts = [tuple(q + Vector(pol(r, a - pi / 2 + pi * i / n))) for i in range(n + 1)]
    pts += [tuple(p + Vector(pol(r, a + pi / 2 + pi * i / n))) for i in range(n + 1)]
    return pts


def strip(p, q, w0, w1=None):
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    n = Vector((-d.y, d.x))
    w1 = w0 if w1 is None else w1
    return [tuple(p - n * w0), tuple(q - n * w1), tuple(q + n * w1), tuple(p + n * w0)]


def finish(name, bm, m, loc=(0, 0, 0), bevel=0.0, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        try:
            me.shade_smooth()
            me.set_sharp_from_angle(angle=radians(30))
        except Exception:
            pass
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    ob.location = loc
    if bevel > 0:
        md = ob.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 2
        md.limit_method = "ANGLE"
        md.angle_limit = radians(40)
        try:
            md.harden_normals = True
        except Exception:
            pass
    return ob


def prism_obj(name, polys, z0, z1, m, loc=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    for p in polys:
        add_prism(bm, p, z0, z1)
    return finish(name, bm, m, loc, bevel)


def involute(z, m, add=1.0, ded=1.25, pa=radians(20), fn=6, rn=3, tn=3):
    rp = m * z / 2
    rb, ra, rf = rp * cos(pa), rp + add * m, rp - ded * m
    inv = lambda a: tan(a) - a
    pmin = 0.1 * pi / z

    def psi(r):
        a = acos(min(1.0, rb / max(r, rb)))
        return max(pmin, pi / (2 * z) + inv(pa) - inv(a))

    pts = []
    for k in range(z):
        c = 2 * pi * k / z
        for i in range(rn):
            pts.append(pol(rf, lerp(c - pi / z, c - psi(rf), i / rn)))
        for i in range(fn + 1):
            r = lerp(rf, ra, i / fn)
            pts.append(pol(r, c - psi(r)))
        for i in range(1, tn):
            pts.append(pol(ra, lerp(c - psi(ra), c + psi(ra), i / tn)))
        for i in range(fn, -1, -1):
            r = lerp(rf, ra, i / fn)
            pts.append(pol(r, c + psi(r)))
        for i in range(1, rn):
            pts.append(pol(rf, lerp(c + psi(rf), c + pi / z, i / rn)))
    return pts, rp, rf


def spoked(bm, outer, rf, rp, z0, z1, spokes=4, rh=None):
    ri = rf - max(0.18, 0.1 * rp)
    rh = rh or max(0.35, 0.14 * rp)
    add_ring(bm, outer, ri, z0, z1)
    add_prism(bm, circle(rh, 40), z0 - 0.02, z1 + 0.02)
    w = 0.05 * rp + 0.1
    for k in range(spokes):
        a = 2 * pi * k / spokes + 0.3
        add_prism(bm, strip(pol(rh * 0.7, a), pol(ri + 0.05, a), w * 0.65, w * 0.45), z0 + 0.012, z1 - 0.012)


def gear(name, z, m, z0, z1, loc, mt, spokes=4, add=1.0):
    pts, rp, rf = involute(z, m, add=add)
    bm = bmesh.new()
    if spokes:
        spoked(bm, pts, rf, rp, z0, z1, spokes)
    else:
        add_prism(bm, pts, z0, z1)
    return finish(name, bm, mt, (loc[0], loc[1], 0), bevel=min(0.025, 0.12 * m))


# ---------------------------------------------------------------- layout (mm)
V2 = lambda x, y: Vector((x, y))
C0 = V2(0, 0)
d1, d2, d3, d4 = 0.12 * 108 / 2, 0.09 * 90 / 2, 0.075 * 85 / 2, 0.06 * 104 / 2
BAR = V2(*pol(d1, radians(150)))
TH = V2(*pol(d2, radians(-50)))
FO = TH + V2(*pol(d3, -acos(-TH.x / d3)))
ESC = FO + V2(*pol(d4, radians(-20)))
E = V2(cos(radians(15)), sin(radians(15)))
NE = V2(-E.y, E.x)
PIV = ESC + 2.6 * E
BAL = PIV + 2.75 * E
HP = V2(1.5, -10.6)
HH = V2(-2.2, -13.3)


def mesh_offset(A, zA, offA, B, zB):
    al = atan2(B.y - A.y, B.x - A.x)
    return al + pi + pi / zB - (offA - al) * zA / zB


# ---------------------------------------------------------------- movement parts
rot = []  # (object, offset, key)

# barrel with teeth (mainspring barrel)
bpts, brp, brf = involute(96, 0.12)
bm = bmesh.new()
add_ring(bm, bpts, 4.9, 0.3, 0.6)
add_prism(bm, circle(5.45, 128), 0.6, 1.68)
barrel = finish("barrel", bm, GOLD, (BAR.x, BAR.y, 0), 0.02)
rot.append((barrel, 0.0, "barrel"))

pairs = [  # wheel(A) -> pinion(B)
    ("center_pinion", C0, 12, 0.12, (0.3, 0.62), "center", (BAR, 96)),
    ("third_pinion", TH, 10, 0.09, (0.7, 1.97), "third", (C0, 80)),
    ("fourth_pinion", FO, 10, 0.075, (0.45, 0.75), "fourth", (TH, 75)),
    ("escape_pinion", ESC, 8, 0.06, (1.45, 1.70), "esc", (FO, 96)),
]
for name, loc, zb, m, (z0, z1), key, (A, zA) in pairs:
    ob = gear(name, zb, m, z0, z1, loc, STEEL, spokes=0, add=0.75)
    rot.append((ob, mesh_offset(A, zA, 0.0, loc, zb), key))

for name, loc, z, m, (z0, z1), key in [
        ("center_wheel", C0, 80, 0.09, (1.75, 1.90), "center"),
        ("third_wheel", TH, 75, 0.075, (0.50, 0.64), "third"),
        ("fourth_wheel", FO, 96, 0.06, (1.50, 1.62), "fourth")]:
    rot.append((gear(name, z, m, z0, z1, loc, GOLD), 0.0, key))

# escape wheel (club teeth)
ep = []
for k in range(15):
    c = 2 * pi * k / 15
    ep += [pol(1.55, c), pol(2.1, c + 0.012), pol(2.1, c + 0.07), pol(2.0, c + 0.11), pol(1.6, c + 0.30)]
    ep += [pol(1.55, lerp(c + 0.30, c + 2 * pi / 15, i / 4)) for i in range(1, 4)]
bm = bmesh.new()
spoked(bm, ep, 1.55, 1.8, 1.0, 1.12, 4, rh=0.32)
escw = finish("escape_wheel", bm, STEEL, (ESC.x, ESC.y, 0), 0.012)
rot.append((escw, 0.05, "esc"))

# pallet fork (local origin = pivot)
Lf = lambda a, b: a * E + b * NE
bm = bmesh.new()
add_prism(bm, capsule(Lf(-0.3, 0), Lf(2.0, 0), 0.11), 1.0, 1.12)
for sgn in (1, -1):
    add_prism(bm, capsule(Lf(2.0, 0.08 * sgn), Lf(2.48, 0.2 * sgn), 0.07), 1.0, 1.12)
    Q = Lf(-0.985, 1.262 * sgn)
    add_prism(bm, capsule(Lf(0, 0), Q * 0.9, 0.17), 1.0, 1.12)
add_prism(bm, circle(0.3, 32), 0.98, 1.14)
fork = finish("pallet_fork", bm, STEEL, (PIV.x, PIV.y, 0), 0.02)
rot.append((fork, 0.0, "fork"))
bm = bmesh.new()
for sgn in (1, -1):
    Q = Lf(-0.985, 1.262 * sgn)
    ds = (Lf(-2.6, 0) - Q).normalized()
    add_prism(bm, strip(Q - ds * 0.15, Q + ds * 0.34, 0.065), 0.97, 1.15)
stones = finish("pallet_stones", bm, RUBY, (PIV.x, PIV.y, 0), 0.0)
rot.append((stones, 0.0, "fork"))

# balance wheel (local origin = balance staff)
bm = bmesh.new()
add_ring(bm, circle(3.35, 160), 3.0, 2.2, 2.45)
add_prism(bm, circle(0.45, 32), 2.15, 2.5)
for k in range(3):
    a = 2 * pi * k / 3 + 0.5
    add_prism(bm, strip(pol(0.3, a), pol(3.05, a), 0.16, 0.13), 2.25, 2.4)
for k in range(10):
    add_prism(bm, circle(0.14, 16, pol(3.18, 2 * pi * k / 10 + 0.31)), 2.45, 2.57)
add_prism(bm, circle(0.09, 16), 0.2, 3.25)
add_prism(bm, circle(0.55, 40), 1.15, 1.25)
balance = finish("balance", bm, GOLD, (BAL.x, BAL.y, 0), 0.02)
rot.append((balance, 0.0, "bal"))
pa = atan2(-E.y, -E.x)
bm = bmesh.new()
add_prism(bm, circle(0.07, 16, pol(0.42, pa)), 0.98, 1.26)
pin = finish("impulse_pin", bm, RUBY, (BAL.x, BAL.y, 0))
rot.append((pin, 0.0, "bal"))

# hairspring
cu = bpy.data.curves.new("hairspring", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.022
cu.bevel_resolution = 2
spl = cu.splines.new("POLY")
NP = 1100
spl.points.add(NP - 1)
for i in range(NP):
    th = 12 * 2 * pi * i / (NP - 1)
    r = 0.5 + 2.0 * i / (NP - 1)
    spl.points[i].co = (r * cos(th), r * sin(th), 1.8, 1)
cu.materials.append(HAIR)
hair = bpy.data.objects.new("hairspring", cu)
sc.collection.objects.link(hair)
hair.location = (BAL.x, BAL.y, 0)
rot.append((hair, 0.0, "hair"))

# main plate, arbors
prism_obj("main_plate", [circle(14.6, 200)], -1.0, 0.0, PLATE, bevel=0.1)
arb = []
for p, top in ((C0, 3.1), (TH, 3.1), (FO, 3.1), (ESC, 3.1), (PIV, 3.05)):
    arb.append(circle(0.1, 16, tuple(p)))
prism_obj("arbors", arb, 0.0, 3.1, STEEL)
prism_obj("banking_pins", [circle(0.07, 12, tuple(PIV + Lf(1.25, s * 0.5))) for s in (1, -1)], 0.0, 1.3, STEEL)

# bridges
BRL = BAL.normalized() * 13.3
prism_obj("train_bridge", [capsule(C0, TH, 0.9), capsule(TH, (9.8, 1.5), 0.9), capsule(FO, ESC, 0.8),
                           capsule(ESC, (5.5, -10.5), 0.8), capsule(FO, (-6, -9.5), 0.9)], 2.6, 3.05, RHOD, bevel=0.07)
PB = PIV + V2(0.6, -3.3)
prism_obj("pallet_bridge", [capsule(PIV, PB, 0.55)], 2.6, 3.0, RHOD, bevel=0.06)
prism_obj("balance_cock", [circle(1.15, 48, tuple(BAL)), capsule(BAL, BRL, 0.85)], 2.75, 3.15, RHOD, bevel=0.07)
BB1, BB2 = V2(-12.3, -2.0), V2(-8.0, 10.8)
prism_obj("barrel_bridge", [circle(4.3, 96, tuple(BAR)), capsule(BAR, BB1, 1.3), capsule(BAR, BB2, 1.3)],
          2.05, 2.5, RHOD, bevel=0.08)
rp_ = []
for k in range(40):
    c = 2 * pi * k / 40
    rp_ += [pol(lerp(3.3, 3.6, i / 4), c + 0.85 * (2 * pi / 40) * i / 4) for i in range(5)]
    rp_.append(pol(3.6, c + 0.92 * 2 * pi / 40))
bm = bmesh.new()
add_prism(bm, rp_, 2.5, 2.75)
finish("ratchet_wheel", bm, RATCH, (BAR.x, BAR.y, 0), 0.015)
prism_obj("click", [capsule(BAR + V2(*pol(4.4, radians(80))), BAR + V2(*pol(3.55, radians(48))), 0.2)],
          2.5, 2.7, STEEL, bevel=0.03)

# jewels
jw = [(C0, 3.05), (TH, 3.05), (FO, 3.05), (ESC, 3.05), (PIV, 3.0), (BAL, 3.15)]
prism_obj("chatons", [circle(0.55, 48, tuple(p)) for p, z in jw if z == 3.05], 3.05, 3.1, GOLDP, bevel=0.015)
prism_obj("chaton_pallet", [circle(0.5, 48, tuple(PIV))], 3.0, 3.05, GOLDP, bevel=0.015)
prism_obj("jewels", [circle(0.3, 40, tuple(p)) for p, z in jw if z == 3.05], 3.05, 3.14, RUBY, bevel=0.02)
prism_obj("jewel_pallet", [circle(0.28, 40, tuple(PIV))], 3.0, 3.09, RUBY, bevel=0.02)
prism_obj("endstone_cap", [circle(0.6, 48, tuple(BAL))], 3.15, 3.22, STEEL, bevel=0.02)
prism_obj("endstone", [circle(0.3, 40, tuple(BAL))], 3.22, 3.27, RUBY, bevel=0.015)


def screw(name, p, z, ang, r=0.42, h=0.2):
    g = 0.06
    polys = []
    for a0 in (ang, ang + pi):
        d = asin(g / r)
        polys.append([pol(r, a0 + d + (pi - 2 * d) * i / 20) for i in range(21)])
        polys[-1] = [(x + p[0], y + p[1]) for x, y in polys[-1]]
    prism_obj(name, polys, z, z + h, BLUE, bevel=0.035)
    prism_obj(name + "_slot", [circle(r * 0.9, 24, tuple(p))], z, z + 0.05, BLACK)


GB = V2(*pol(13.8, radians(300)))
for i, (p, z) in enumerate([((9.8, 1.5), 3.05), ((5.5, -10.5), 3.05), ((-6, -9.5), 3.05), (tuple(PB), 3.0),
                            (tuple(BRL), 3.15), (tuple(BB1), 2.5), (tuple(BB2), 2.5), (tuple(BAR), 2.75),
                            (tuple(BAR + V2(*pol(4.4, radians(80)))), 2.7), (tuple(HP), 1.42), (tuple(GB), 1.65)]):
    screw("screw%02d" % i, p, z, 0.7 * i + 0.3, r=0.85 if i == 7 else 0.42)
for k in (0, 1):
    screw("cap_screw%d" % k, tuple(BAL + V2(*pol(0.85, k * pi + 0.4))), 3.15, k + 1.1, r=0.18, h=0.1)

# gong + hammer
bm = bmesh.new()
RS, rs = 256, 16
vs = [[bm.verts.new(((13.8 + 0.2 * cos(2 * pi * j / rs)) * cos(2 * pi * i / RS),
                     (13.8 + 0.2 * cos(2 * pi * j / rs)) * sin(2 * pi * i / RS),
                     1.35 + 0.2 * sin(2 * pi * j / rs))) for j in range(rs)] for i in range(RS)]
for i in range(RS):
    for j in range(rs):
        bm.faces.new((vs[i][j], vs[(i + 1) % RS][j], vs[(i + 1) % RS][(j + 1) % rs], vs[i][(j + 1) % rs]))
gong = finish("gong", bm, STEEL)
gd = V2(-GB.y, GB.x).normalized()
prism_obj("gong_block", [strip(GB - gd * 0.7, GB + gd * 0.7, 0.45)], 0.0, 1.65, STEEL, bevel=0.06)
hv = HH - HP
hu = hv.normalized()
hn = V2(-hu.y, hu.x)
bm = bmesh.new()
add_prism(bm, capsule(V2(0, 0), hv * 0.86, 0.22), 1.2, 1.42)
add_prism(bm, strip(hu * (hv.length - 0.55), hu * (hv.length + 0.15), 0.38), 1.12, 1.55)
add_prism(bm, circle(0.5, 32), 1.15, 1.42)
hammer = finish("hammer", bm, STEEL, (HP.x, HP.y, 0), 0.04)

# ---------------------------------------------------------------- dial side
prism_obj("dial", [circle(14.8, 200)], -1.3, -1.1, DIAL, bevel=0.05)
bm = bmesh.new()
add_prism(bm, circle(2.9, 96), -1.33, -1.3)
finish("subdial", bm, SUBD, (FO.x, FO.y, 0))
mk = []
for i in range(12):
    a = pi / 2 - i * pi / 6
    for off in ((-0.32, 0.32) if i == 0 else (0,)):
        n = V2(-sin(a), cos(a)) * off
        mk.append(strip(V2(*pol(10.6, a)) + n, V2(*pol(13.0, a)) + n, 0.26 if i == 0 else 0.3))
prism_obj("markers", mk, -1.45, -1.3, STEEL, bevel=0.05)
tk = [strip(pol(13.6, 2 * pi * i / 60), pol(14.3, 2 * pi * i / 60), 0.06 if i % 5 else 0.1) for i in range(60)]
tk += [strip(tuple(FO + V2(*pol(2.45, 2 * pi * i / 60))), tuple(FO + V2(*pol(2.8, 2 * pi * i / 60))),
             0.025 if i % 5 else 0.045) for i in range(60)]
prism_obj("ticks", tk, -1.345, -1.3, BLACK)


def hand(name, poly, hub, z0, z1, loc):
    bm = bmesh.new()
    add_prism(bm, poly, z0, z1)
    for c, r in hub:
        add_prism(bm, circle(r, 32, c), z0, z1)
    return finish(name, bm, BLUE, (loc.x, loc.y, 0), 0.02)


hour = hand("hour_hand", [(0, -1.5), (0.42, 0), (0.12, 6.6), (0, 7.4), (-0.12, 6.6), (-0.42, 0)],
            [((0, 0), 0.65)], -1.5, -1.44, C0)
minute = hand("minute_hand", [(0, -2.0), (0.34, 0), (0.08, 11.6), (0, 12.4), (-0.08, 11.6), (-0.34, 0)],
              [((0, 0), 0.55)], -1.6, -1.54, C0)
secs = hand("seconds_hand", [(-0.05, -0.9), (0.05, -0.9), (0.025, 2.65), (-0.025, 2.65)],
            [((0, -0.75), 0.28), ((0, 0), 0.22)], -1.42, -1.39, FO)
prism_obj("center_cap", [circle(0.42, 32)], -1.66, -1.3, STEEL, bevel=0.05)
prism_obj("seconds_cap", [circle(0.15, 24, tuple(FO))], -1.46, -1.33, STEEL, bevel=0.02)

# case
bm = bmesh.new()
prof = [(14.9, -2.4), (16.2, -3.0), (17.6, -2.8), (18.4, -2.0), (18.7, -0.8), (18.7, 0.8), (18.4, 2.0),
        (17.6, 2.8), (16.0, 3.1), (15.2, 3.0), (15.2, -1.2), (14.9, -1.4)]
SEG = 192
rings = [[bm.verts.new((r * cos(2 * pi * s / SEG), r * sin(2 * pi * s / SEG), z)) for r, z in prof] for s in range(SEG)]
for s in range(SEG):
    a, b = rings[s], rings[(s + 1) % SEG]
    for i in range(len(prof)):
        j = (i + 1) % len(prof)
        bm.faces.new((a[i], a[j], b[j], b[i]))
finish("case", bm, CASE)
prism_obj("lugs", [capsule((sx * 10.8, sy * 15.0), (sx * 10.8, sy * 21.2), 1.6) for sx in (1, -1) for sy in (1, -1)],
          -1.6, 1.4, CASE, bevel=0.35)
cpts, _, _ = involute(36, 0.1)
bm = bmesh.new()
add_prism(bm, cpts, -1.0, 1.0)
add_prism(bm, circle(0.6, 24), 0.9, 1.6)
crown = finish("crown", bm, CASE, (-19.9, 0, 0), 0.03)
crown.rotation_euler = (0, radians(90), 0)

# ---------------------------------------------------------------- world + lights
w = bpy.data.worlds.new("W")
sc.world = w
w.use_nodes = True
N, L = w.node_tree.nodes, w.node_tree.links
bg = N["Background"]
bg.inputs["Color"].default_value = (1.0, 0.95, 0.88, 1)
tc = N.new("ShaderNodeTexCoord")
sp = N.new("ShaderNodeSeparateXYZ")
L.new(tc.outputs["Generated"], sp.inputs[0])


def wm(op, a, b=None):
    n = N.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            L.new(v, n.inputs[i])
    return n.outputs[0]


def wr(v, a, b, c, d):
    n = N.new("ShaderNodeMapRange")
    n.interpolation_type = "SMOOTHSTEP"
    for k, x in zip(("From Min", "From Max", "To Min", "To Max"), (a, b, c, d)):
        n.inputs[k].default_value = x
    L.new(v, n.inputs["Value"])
    return n.outputs["Result"]


az_ = wm("ABSOLUTE", sp.outputs["Z"])
band = wm("MULTIPLY", wr(az_, 0.38, 0.5, 0, 1), wr(az_, 0.8, 0.9, 1, 0))
sect = wr(wm("SINE", wm("ADD", wm("MULTIPLY", wm("ARCTAN2", sp.outputs["Y"], sp.outputs["X"]), 3.0), 0.4)), 0.5, 0.7, 0, 1)
hor = wm("MULTIPLY", wm("POWER", wm("SUBTRACT", 1.0, az_), 6.0), 0.25)
tot = wm("ADD", wm("ADD", wm("MULTIPLY", wm("MULTIPLY", band, sect), 6.0), hor), 0.03)
L.new(tot, bg.inputs["Strength"])


def sun(name, rx, rz, strength, angle, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "SUN")
    ld.energy, ld.angle, ld.color = strength, radians(angle), color
    for k, v in (("use_contact_shadow", True), ("contact_shadow_distance", 0.4),
                 ("contact_shadow_thickness", 0.05), ("shadow_cascade_max_distance", 400.0)):
        try:
            setattr(ld, k, v)
        except Exception:
            pass
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.rotation_euler = (radians(rx), 0, radians(rz))


sun("key", 38, 20, 2.2, 8, (1.0, 0.95, 0.88))
sun("fill", 60, -100, 0.6, 20, (0.82, 0.9, 1.0))
sun("front", 145, -15, 2.6, 10, (1.0, 0.97, 0.92))

# ---------------------------------------------------------------- camera
cd = bpy.data.cameras.new("Cam")
cd.lens, cd.sensor_width, cd.clip_start, cd.clip_end = 50, 36, 0.05, 2000
cd.dof.use_dof = True
cd.dof.aperture_blades = 7
cam = bpy.data.objects.new("Cam", cd)
sc.collection.objects.link(cam)
sc.camera = cam

KT = [0, 3.5, 6.5, 8.6, 9.6, 10.8]
H3 = Vector((HH.x + 0.15, HH.y + 0.25, 1.4))
KTg = [Vector((BAL.x - 0.6, BAL.y + 0.4, 2.3)), Vector((PIV.x, PIV.y, 1.1)), Vector((ESC.x - 0.3, ESC.y, 1.1)),
       Vector((0.6, -9.6, 1.3)), H3, H3 + Vector((0.05, 0.02, 0))]
KO = [Vector((-1.2, 5.6, 3.8)), Vector((0.9, 5.2, 4.0)), Vector((1.4, 5.0, 3.9)), Vector((1.8, 5.3, 3.7)),
      Vector((1.8, 5.8, 3.4)), Vector((1.8, 5.8, 3.4)) * 1.03]
KC = [a + b for a, b in zip(KTg, KO)]
TEND, REND = Vector((0, 0, -1.3)), 150.0


def spline(ts, vs, t):
    if t <= ts[0]:
        return vs[0].copy()
    if t >= ts[-1]:
        return vs[-1].copy()
    i = max(k for k in range(len(ts) - 1) if ts[k] <= t)
    t0, t1 = ts[i], ts[i + 1]

    def tg(k):
        if k == 0 or k == len(ts) - 1:
            return Vector((0, 0, 0))
        return (vs[k + 1] - vs[k - 1]) / (ts[k + 1] - ts[k - 1])

    m0, m1 = tg(i) * (t1 - t0), tg(i + 1) * (t1 - t0)
    s = (t - t0) / (t1 - t0)
    return (2 * s**3 - 3 * s**2 + 1) * vs[i] + (s**3 - 2 * s**2 + s) * m0 + (-2 * s**3 + 3 * s**2) * vs[i + 1] + (s**3 - s**2) * m1


R0 = KO[-1].length


def camera_at(t):
    if t <= 10.8:
        T, C = spline(KT, KTg, t), spline(KT, KC, t)
        d = C - T
        return C, T, atan2(d.y, d.x), d.length
    O5 = KO[-1]
    el0, az0 = asin(O5.z / R0), atan2(O5.y, O5.x)
    er, eT, ee = sm5((t - 10.8) / 3.6), sm5((t - 10.8) / 4.0), sm5((t - 11.3) / 5.9)
    T = KTg[-1].lerp(TEND, eT)
    r = R0 * (REND / R0) ** er * (1 - 0.035 * sstep(16.0, 20.0, t))
    el, az = lerp(el0, -pi / 2, ee), lerp(az0, pi / 2, ee)
    d = Vector((cos(el) * cos(az), cos(el) * sin(az), sin(el))) * r
    return T + d, T, az, r


def cam_rot(C, T, az, prev):
    d = C - T
    el = asin(max(-1.0, min(1.0, d.z / d.length)))
    hint = -sin(el) * Vector((cos(az), sin(az), 0)) + cos(el) * Vector((0, 0, 1))
    f = (T - C).normalized()
    r = f.cross(hint).normalized()
    u = r.cross(f)
    M = Matrix((r, u, -f)).transposed()
    return M.to_euler("XYZ", prev) if prev is not None else M.to_euler("XYZ")


def hammer_deg(t):
    if t < 9.2:
        return -7
    if t < 9.85:
        return lerp(-7, -28, sstep(9.2, 9.85, t))
    if t < 9.95:
        return -28
    if t < 10.0:
        return -28 + 28 * ((t - 9.95) / 0.05) ** 2
    if t < 10.25:
        x = (t - 10.0) / 0.25
        return -7 * (1 - (1 - x) ** 2)
    return -7


# ---------------------------------------------------------------- animation
prev = None
for f in range(NF):
    t = f / FPS
    mm = mech(t)
    mm["hair"] = 0.3 * mm["bal"]
    for ob, off, key in rot:
        ob.rotation_euler[2] = off + mm[key]
        ob.keyframe_insert("rotation_euler", index=2, frame=f)
    secs.rotation_euler[2] = radians(222) + mm["fourth"]
    minute.rotation_euler[2] = radians(63.7) + mm["center"]
    hour.rotation_euler[2] = radians(305.3) + mm["center"] / 12
    hammer.rotation_euler[2] = radians(hammer_deg(t))
    for ob in (secs, minute, hour, hammer):
        ob.keyframe_insert("rotation_euler", index=2, frame=f)
    gs = 1 + (0.004 * np.exp(-(t - 10) * 2.5) * sin(2 * pi * 7.5 * (t - 10)) if t >= 10 else 0)
    gong.scale = (gs, gs, 1)
    gong.keyframe_insert("scale", frame=f)
    C, T, az, r = camera_at(t)
    cam.location = C
    prev = cam_rot(C, T, az, prev)
    cam.rotation_euler = prev
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
    cd.dof.focus_distance = r
    cd.dof.aperture_fstop = 0.12 * max(1.0, r / R0) ** 1.3
    cd.keyframe_insert("dof.focus_distance", frame=f)
    cd.keyframe_insert("dof.aperture_fstop", frame=f)
for ac in bpy.data.actions:
    for fc in ac.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"

# ---------------------------------------------------------------- render settings
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
sc.render.film_transparent = True
sc.render.filepath = os.path.join(OUT, "frames", "f_")
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.image_settings.compression = 15
ee = sc.eevee
for k, v in (("taa_render_samples", 40), ("use_gtao", True), ("gtao_distance", 1.2), ("use_ssr", True),
             ("use_ssr_halfres", False), ("ssr_thickness", 0.3), ("ssr_max_roughness", 0.6), ("use_bloom", True),
             ("bloom_threshold", 1.5), ("bloom_intensity", 0.02), ("use_motion_blur", True),
             ("motion_blur_shutter", 0.5), ("bokeh_max_size", 80.0), ("use_bokeh_jittered", True),
             ("shadow_cube_size", "2048"), ("shadow_cascade_size", "4096"), ("use_soft_shadows", True)):
    try:
        setattr(ee, k, v)
    except Exception as ex:
        print("eevee setting skipped", k, ex)
sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass


# ---------------------------------------------------------------- audio
def make_audio():
    sr, n = 48000, 48000 * 20
    Lc, Rc = np.zeros(n), np.zeros(n)
    rng = np.random.default_rng(11)

    def add(sig, t0, gl, gr):
        i = int(round(t0 * sr))
        if i >= n:
            return
        s = sig[: n - i]
        Lc[i:i + len(s)] += gl * s
        Rc[i:i + len(s)] += gr * s

    def click(scale, dur=0.025):
        tt = np.arange(int(dur * sr)) / sr
        s = np.zeros_like(tt)
        for f0, d, a in ((3100, 0.004, 0.6), (4900, 0.003, 0.8), (7400, 0.0022, 0.6), (10800, 0.0014, 0.45),
                         (1650, 0.006, 0.25)):
            s += a * np.sin(2 * pi * f0 * scale * tt + rng.uniform(0, 2 * pi)) * np.exp(-tt / d)
        return s + 0.5 * rng.standard_normal(len(tt)) * np.exp(-tt / 0.0005)

    k = 0
    while True:
        ta = k / 6
        t = ta if ta <= 10 + 1e-9 else ta + 0.8
        if t >= 19.95:
            break
        sc_, g = (1.0, 0.32) if k % 2 == 0 else (0.93, 0.27)
        for off, gg in ((0, 0.45), (0.0024, 1.0), (0.0068, 0.6)):
            add(click(sc_ * (1 + 0.02 * rng.standard_normal())), t + off, g * gg * 0.95, g * gg * 1.05)
        k += 1
    for tc_ in (9.2, 9.85):
        add(click(0.6, 0.04), tc_, 0.12, 0.12)
    tt = np.arange(int(9.5 * sr)) / sr
    f0 = 880.0
    s = sum(a * np.sin(2 * pi * f0 * r * tt) * np.exp(-tt / d)
            for r, a, d in ((1.0, 1.0, 3.4), (2.76, 0.42, 1.7), (5.40, 0.22, 0.9), (8.93, 0.1, 0.45),
                            (1.0 + 1.6 / 880, 0.5, 3.0)))
    s = s * (1 - np.exp(-tt / 0.0008)) + 0.6 * rng.standard_normal(len(tt)) * np.exp(-tt / 0.0012)
    add(s * 0.30, 10.0, 1.0, 0.96)
    ta = np.arange(n) / sr
    env = np.interp(ta, [0, 4, 10, 10.4, 12, 16, 19.2, 20], [0, 0.22, 0.22, 0.12, 0.35, 1.0, 1.0, 0.0])
    lfo = 1 + 0.15 * np.sin(2 * pi * 0.17 * ta)
    for fq in (110, 164.81, 220, 277.18, 329.63):
        Lc += 0.016 * env * lfo * np.sin(2 * pi * fq * 1.0007 * ta)
        Rc += 0.016 * env * lfo * np.sin(2 * pi * fq * 0.9993 * ta + 0.7)
    fr = np.fft.rfftfreq(n, 1 / sr)
    shape = 1 / np.sqrt(np.maximum(fr, 30)) / (1 + (fr / 2500) ** 2)
    for ch in (Lc, Rc):
        x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * shape, n)
        ch += 0.0035 * x / x.std()
    st = np.stack([Lc, Rc], 1)
    st *= 0.9 / np.abs(st).max()
    with wave.open(os.path.join(OUT, "audio.wav"), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((st * 32767).astype("<i2").tobytes())


make_audio()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "watch.blend"))
if RENDER:
    bpy.ops.render.render(animation=True)
