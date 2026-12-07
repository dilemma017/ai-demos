import bpy, bmesh, math, sys, os
import numpy as np
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from timeline import *

tl = build()
NF = int(DUR * FPS)
FRAMES = os.path.join(HERE, 'frames')
os.makedirs(FRAMES, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 0, NF - 1
sc.render.fps = FPS
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.render.engine = 'BLENDER_EEVEE'
ev = sc.eevee
ev.taa_render_samples = 32
for k, v in dict(use_gtao=True, use_ssr=True, use_bloom=True, use_soft_shadows=True, use_motion_blur=True,
                 shadow_cube_size='2048', shadow_cascade_size='2048', gtao_distance=.6, bloom_intensity=.05,
                 bloom_threshold=1.0, motion_blur_shutter=.4, use_ssr_refraction=False, ssr_quality=.8).items():
    try:
        setattr(ev, k, v)
    except Exception as ex:
        print('eevee opt', k, ex)
try:
    sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.look = 'Medium High Contrast'
except Exception:
    pass
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = os.path.join(FRAMES, 'f_')


def mat(name, color, rough=.4, metal=0.0, extra=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in (extra or {}).items():
        b.inputs[k].default_value = v
    return m


def wood(name, c1, c2, rough, scale):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    mp = nt.nodes.new('ShaderNodeMapping')
    cx = nt.nodes.new('ShaderNodeCombineXYZ')
    ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = 40.0
    nt.links.new(oi.outputs['Random'], ml.inputs[0])
    nt.links.new(ml.outputs[0], cx.inputs['X'])
    nt.links.new(ml.outputs[0], cx.inputs['Y'])
    nt.links.new(cx.outputs[0], mp.inputs['Location'])
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    mp.inputs['Scale'].default_value = (1, 5, 1)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.inputs['Scale'].default_value = scale
    wv.inputs['Distortion'].default_value = 5
    wv.inputs['Detail'].default_value = 4
    nt.links.new(mp.outputs[0], wv.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (*c1, 1)
    cr.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(wv.outputs['Fac'], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = .3
    return m


M_LIGHT = wood('maple', (.62, .42, .22), (.80, .60, .36), .38, 3)
M_DARK = wood('walnut', (.07, .03, .015), (.17, .08, .04), .35, 3)
M_FRAME = wood('frame', (.05, .02, .01), (.12, .055, .025), .3, 2)
M_TABLE = mat('table', (.02, .07, .075), .55)
M_WHITE = mat('ivory', (.82, .74, .58), .28, extra={'Coat Weight': .25, 'Subsurface Weight': .1})
M_BLACK = mat('ebony', (.012, .010, .010), .16, extra={'Coat Weight': .6})


def box(name, size, loc, m):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*size, 1)))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    return o


# board
box('table', (60, 60, .1), (0, 0, -.45), M_TABLE)
box('slab', (9.4, 9.4, .32), (0, 0, -.24), M_FRAME)
for (x, y, sx, sy) in ((0, 4.3, 9.4, .7), (0, -4.3, 9.4, .7), (4.3, 0, .7, 9.4), (-4.3, 0, .7, 9.4)):
    box('fr', (sx, sy, .14), (x, y, -.03), M_FRAME)
for f in range(8):
    for r in range(8):
        box(f'sq{f}{r}', (.995, .995, .08), (f - 3.5, r - 3.5, -.04), M_DARK if (f + r) % 2 == 0 else M_LIGHT)


def chaikin(pts, n=2):
    for _ in range(n):
        new = [pts[0]]
        for a, b in zip(pts[:-1], pts[1:]):
            new += [(.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]), (.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1])]
        new.append(pts[-1]); pts = new
    return pts


def lathe(bm, prof, seg=56):
    rings = []
    for r, z in chaikin(prof, 2):
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))] * seg)
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
    for ra, rb in zip(rings[:-1], rings[1:]):
        for k in range(seg):
            vs = [ra[k], ra[(k + 1) % seg], rb[(k + 1) % seg], rb[k]]
            u = []
            for v in vs:
                if v not in u:
                    u.append(v)
            if len(u) >= 3:
                try:
                    fc = bm.faces.new(u); fc.smooth = True
                except ValueError:
                    pass


def cube(bm, size, loc, rotz=0):
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(loc) @ Matrix.Rotation(rotz, 4, 'Z') @ Matrix.Diagonal((*size, 1)))


def sph(bm, r, loc):
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r, matrix=Matrix.Translation(loc))


PROF = {
    'P': [(0, 0), (.3, 0), (.31, .06), (.24, .14), (.14, .32), (.11, .5), (.2, .56), (.2, .6), (.1, .64), (.15, .7), (.2, .8), (.18, .9), (.1, .95), (0, .97)],
    'R': [(0, 0), (.35, 0), (.36, .07), (.28, .16), (.2, .35), (.2, .7), (.3, .8), (.3, .9), (.22, .92), (0, .92)],
    'B': [(0, 0), (.34, 0), (.35, .07), (.27, .16), (.16, .4), (.12, .7), (.24, .76), (.24, .8), (.12, .86), (.2, 1.0), (.2, 1.15), (.12, 1.28), (.04, 1.32), (0, 1.33)],
    'Q': [(0, 0), (.37, 0), (.38, .07), (.3, .17), (.17, .45), (.13, .9), (.27, .98), (.27, 1.04), (.15, 1.1), (.3, 1.35), (.34, 1.45), (.2, 1.46), (0, 1.46)],
    'K': [(0, 0), (.38, 0), (.39, .07), (.31, .17), (.18, .45), (.14, .95), (.28, 1.03), (.28, 1.1), (.16, 1.17), (.3, 1.4), (.3, 1.5), (0, 1.5)],
    'N': [(0, 0), (.34, 0), (.35, .07), (.28, .16), (.24, .3), (0, .3)],
}


def make_mesh(k):
    bm = bmesh.new()
    lathe(bm, PROF[k])
    if k == 'R':
        for i in range(6):
            a = i * math.pi / 3
            cube(bm, (.13, .13, .16), (.24 * math.cos(a), .24 * math.sin(a), 1.0), a)
    if k == 'B':
        sph(bm, .075, (0, 0, 1.36))
    if k == 'Q':
        for i in range(8):
            a = i * math.pi / 4
            sph(bm, .06, (.31 * math.cos(a), .31 * math.sin(a), 1.5))
        sph(bm, .1, (0, 0, 1.56))
    if k == 'K':
        cube(bm, (.1, .1, .42), (0, 0, 1.68))
        cube(bm, (.32, .1, .1), (0, 0, 1.76))
    if k == 'N':
        outl = [(-.26, .28), (.26, .28), (.2, .5), (.36, .68), (.42, .78), (.36, .88), (.22, .92), (.1, 1.08), (.0, .96), (-.1, 1.1), (-.2, .85), (-.3, .6)]
        vs = [bm.verts.new((-.14, y, z)) for y, z in outl]
        fc = bm.faces.new(vs)
        r = bmesh.ops.extrude_face_region(bm, geom=[fc])
        vv = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
        bmesh.ops.translate(bm, vec=(.28, 0, 0), verts=vv)
        sph(bm, .05, (.15, .72, .85)); sph(bm, .05, (-.15, .72, .85))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('mesh_' + k)
    bm.to_mesh(me); bm.free()
    return me


MESH = {k: make_mesh(k) for k in 'PRBQKN'}
pieces = {}
for pid, (x, y) in tl['init'].items():
    k = tl['kind'][pid]
    o = bpy.data.objects.new(pid, MESH[k])
    sc.collection.objects.link(o)
    if not o.data.materials:
        o.data.materials.append(M_WHITE)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = M_WHITE if pid[0] == 'w' else M_BLACK
    o.rotation_euler = (0, 0, math.pi if (k == 'N' and pid[0] == 'b') else 0)
    pieces[pid] = o


def lin_keys(obj, path, arrs, frames):
    ad = obj.animation_data_create()
    ad.action = ad.action or bpy.data.actions.new(obj.name + 'A')
    for i, arr in enumerate(arrs):
        fc = ad.action.fcurves.new(path, index=i)
        fc.keyframe_points.add(len(frames))
        co = np.empty(2 * len(frames)); co[0::2] = frames; co[1::2] = arr
        fc.keyframe_points.foreach_set('co', co)
        fc.keyframe_points.foreach_set('interpolation', [1] * len(frames))
        fc.update()


def sparse(frames, arrs):
    a = np.array(arrs).T
    keep = [0, len(frames) - 1]
    for i in range(1, len(frames) - 1):
        if not (np.allclose(a[i], a[i - 1], atol=1e-6) and np.allclose(a[i], a[i + 1], atol=1e-6)):
            keep.append(i)
    keep = sorted(set(keep))
    return [frames[i] for i in keep], [list(a[keep, j]) for j in range(a.shape[1])]


# king tip
KID = 'bK_e8'
TIPDIR = Vector((-.7071, -.7071, 0))
AXIS = Vector((0, 0, 1)).cross(TIPDIR)
PV = TIPDIR * .38
base_k = Vector((*tl['init'][KID], 0))


def king_pose(t):
    t0, t1 = KING_TIP
    th = 0.0
    if t > 25.0 and t < t0:
        q = (t - 25.0)
        th = math.radians(-3.5 * ss(q / .25) + 1.6 * math.sin(q * 60) * math.exp(-q * 3))
    elif t >= t0:
        tau = (t - t0) / (t1 - t0)
        lead = math.radians(-3.5) * (1 - ss(tau * 4))
        if tau < 1:
            th = lead + (math.radians(91) - lead) * tau ** 2.2
        else:
            dt = t - t1
            th = math.radians(91) - math.radians(7) * abs(math.sin(10 * dt)) * math.exp(-4.5 * dt)
    R = Matrix.Rotation(th, 3, AXIS)
    loc = base_k + PV - R @ PV
    roll = math.radians(22) * ss((t - t1) / 1.2) if t > t1 else 0
    Rm = R @ Matrix.Rotation(roll, 3, 'Z')
    return loc, Rm.to_euler()


frames = list(range(NF))
for pid, o in pieces.items():
    pos = [state(tl, pid, f / FPS) for f in frames]
    rot0 = o.rotation_euler.z
    if pid == KID:
        poses = [king_pose(f / FPS) for f in frames]
        fr, arrs = sparse(frames, [[p[0][0] for p in poses], [p[0][1] for p in poses], [p[0][2] + 0 for p in poses]])
        lin_keys(o, 'location', arrs, fr)
        fr, arrs = sparse(frames, [[p[1][0] for p in poses], [p[1][1] for p in poses], [p[1][2] for p in poses]])
        lin_keys(o, 'rotation_euler', arrs, fr)
    else:
        fr, arrs = sparse(frames, [[p[0] for p in pos], [p[1] for p in pos], [p[2] for p in pos]])
        lin_keys(o, 'location', arrs, fr)
# captured pieces land in the tray with a small yaw
for pid in pieces:
    if tl['segs'][pid] and tl['segs'][pid][-1]['type'] == 'fly':
        pieces[pid].rotation_euler.z += (hash(pid) % 100) / 100 * math.pi

# check ring
rm = bpy.data.materials.new('ring'); rm.use_nodes = True
nt = rm.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
tc = nt.nodes.new('ShaderNodeTexCoord')
vl = nt.nodes.new('ShaderNodeVectorMath'); vl.operation = 'LENGTH'
cr = nt.nodes.new('ShaderNodeValToRGB')
cr.color_ramp.elements[0].position = .5; cr.color_ramp.elements[0].color = (0, 0, 0, 1)
cr.color_ramp.elements[1].position = 1.0; cr.color_ramp.elements[1].color = (0, 0, 0, 1)
e = cr.color_ramp.elements.new(.78); e.color = (1, 1, 1, 1)
sv = nt.nodes.new('ShaderNodeValue'); sv.name = 'S'
mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.use_clamp = True
em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1, .22, .06, 1); em.inputs['Strength'].default_value = 3.5
tr = nt.nodes.new('ShaderNodeBsdfTransparent')
mx = nt.nodes.new('ShaderNodeMixShader')
out = nt.nodes.new('ShaderNodeOutputMaterial')
L = nt.links.new
L(tc.outputs['Object'], vl.inputs[0]); L(vl.outputs['Value'], cr.inputs['Fac'])
L(cr.outputs['Color'], mu.inputs[0]); L(sv.outputs[0], mu.inputs[1])
L(mu.outputs[0], mx.inputs['Fac']); L(tr.outputs[0], mx.inputs[1]); L(em.outputs[0], mx.inputs[2])
L(mx.outputs[0], out.inputs['Surface'])
rm.blend_method = 'BLEND'
try:
    rm.shadow_method = 'NONE'
except Exception:
    pass
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, .012))
ring = bpy.context.active_object
ring.data.materials.append(rm)
ring.scale = (1.2, 1.2, 1)
ring.animation_data_create()
ring.animation_data.action = bpy.data.actions.new('ringA')
KING_SQ = xy((4, 7))
evs = []
for m in tl['moves']:
    if m['check']:
        evs.append((m['e'] * FPS, m['ring_xy'], m['mate']))
S0 = 0.0
sv.outputs[0].default_value = 0.0
sv.outputs[0].keyframe_insert('default_value', frame=0)
ring.keyframe_insert('location', frame=0)
ring.keyframe_insert('scale', frame=0)
for f0, p, mate in evs:
    f0 = int(round(f0))
    ring.location = (p[0], p[1], .012); ring.keyframe_insert('location', frame=f0 - 5)
    ring.scale = (.9, .9, 1); ring.keyframe_insert('scale', frame=f0 - 5)
    sv.outputs[0].default_value = 0; sv.outputs[0].keyframe_insert('default_value', frame=f0 - 5)
    sv.outputs[0].default_value = 1; sv.outputs[0].keyframe_insert('default_value', frame=f0 + 3)
    ring.scale = (1.9, 1.9, 1); ring.keyframe_insert('scale', frame=f0 + 26)
    if mate:
        sv.outputs[0].default_value = .5; sv.outputs[0].keyframe_insert('default_value', frame=f0 + 26)
        sv.outputs[0].default_value = .5; sv.outputs[0].keyframe_insert('default_value', frame=f0 + 85)
        sv.outputs[0].default_value = 0; sv.outputs[0].keyframe_insert('default_value', frame=f0 + 130)
    else:
        sv.outputs[0].default_value = 0; sv.outputs[0].keyframe_insert('default_value', frame=f0 + 28)
for fc in ring.animation_data.action.fcurves:
    if fc.data_path == 'location':
        for kp in fc.keyframe_points:
            kp.interpolation = 'CONSTANT'
if rm.node_tree.animation_data:
    pass

# lights & world
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (.02, .05, .06, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
tgt = bpy.data.objects.new('tgt', None); sc.collection.objects.link(tgt)


def light(name, loc, energy, size, col):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size; l.color = col
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    c = o.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return o


light('key', (-5, -6, 11), 1400, 7, (1, .82, .6))
light('fill', (8, -5, 6), 350, 8, (.7, .85, 1))
light('rim', (1, 9, 5), 900, 5, (.85, .95, 1))

# camera
cam = bpy.data.cameras.new('cam'); cam.lens = 42
cam.dof.use_dof = True; cam.dof.aperture_fstop = 6.0
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
focus = bpy.data.objects.new('focus', None); sc.collection.objects.link(focus)
cam.dof.focus_object = focus
c = co.constraints.new('TRACK_TO'); c.target = focus; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'

DRAMA = {19, 20, 21, 23, 25, 29, 31, 32, 33}
ts = np.arange(NF) / FPS
fx = np.zeros(NF); fy = np.zeros(NF); dist = np.zeros(NF); el = np.zeros(NF); az = np.zeros(NF)
mv = tl['moves']
for i, t in enumerate(ts):
    m = next((m for m in mv if m['s'] <= t < m['e']), mv[-1] if t >= mv[-1]['e'] else mv[0])
    pid = m['id']
    px, py, _ = state(tl, pid, t)
    a, b = xy(m['frm']), xy(m['to'])
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    span = math.hypot(a[0] - b[0], a[1] - b[1])
    X = .45 * mid[0] + .35 * px + .2 * 0
    Y = .45 * mid[1] + .35 * py
    X, Y = X / .8 * .8, Y
    X = X * 1.0; Y = Y * 1.0
    d = min(15, max(8.5, 6.8 + .85 * span + 1.2))
    e_ = 50.0
    if m['n'] in DRAMA:
        d *= .84; e_ = 38.0
    if m['n'] <= 2 or t < .4:
        d = 14.5; e_ = 52
    a_ = 14 * math.sin(t * .4) + (18 if m['color'] == 'b' else -6) * 0.5
    if m['n'] == 33:
        X = .5 * -0.25 + .5 * X; Y = 3.0 + (Y - 3.0) * .5
        d = 8.4; e_ = 32
    fx[i], fy[i], dist[i], el[i], az[i] = X, Y, d, e_, a_
    # end shot: pull back to the full final position
    k = ss((t - 26.3) / 2.6)
    if t > 25.0:
        hold = Vector((-.4, 2.6))
        fx[i] = .5 * fx[i] + .5 * hold.x if t < 26.3 else fx[i]
    fx[i] = fx[i] * (1 - k) + 0.0 * k
    fy[i] = fy[i] * (1 - k) + 0.0 * k
    dist[i] = dist[i] * (1 - k) + 15.5 * k
    el[i] = el[i] * (1 - k) + 56 * k
    az[i] = az[i] * (1 - k) + 0 * k


def smooth(a, s):
    r = int(s * 3)
    kx = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); kx /= kx.sum()
    p = np.pad(a, r, mode='edge')
    return np.convolve(p, kx, mode='valid')


sm = 7
fx, fy, dist, el, az = [smooth(a, sm) for a in (fx, fy, dist, el, az)]
az[-25:] = az[-25]
elr = np.radians(el); azr = np.radians(az)
cx_ = fx + dist * np.sin(azr) * np.cos(elr)
cy_ = fy - dist * np.cos(azr) * np.cos(elr)
cz_ = .3 + dist * np.sin(elr)
lin_keys(co, 'location', [cx_, cy_, cz_], list(range(NF)))
lin_keys(focus, 'location', [fx, fy, np.full(NF, .35)], list(range(NF)))

if '--render' in sys.argv:
    bpy.ops.render.render(animation=True)
else:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'morphy.blend'))
