import bpy, os, math, numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
D = np.load(os.path.join(HERE, 'crane_geom.npz'))
OUT = os.path.join(HERE, 'frames')
os.makedirs(OUT, exist_ok=True)
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


def paper_mat(name, col, tcol, dark):
    m, N, L = new_mat(name)
    out = N.new('ShaderNodeOutputMaterial')
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (14, 220, 1)
    mp.inputs['Rotation'].default_value = (0, 0, 0.6)
    L.new(tc.outputs['UV'], mp.inputs['Vector'])
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3.0; n1.inputs['Detail'].default_value = 5.0
    L.new(mp.outputs['Vector'], n1.inputs['Vector'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60.0; n2.inputs['Detail'].default_value = 3.0
    L.new(tc.outputs['UV'], n2.inputs['Vector'])
    m1 = N.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; m1.inputs[1].default_value = 0.6
    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 0.4
    L.new(n1.outputs[0], m1.inputs[0]); L.new(n2.outputs[0], m2.inputs[0])
    ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'
    L.new(m1.outputs[0], ad.inputs[0]); L.new(m2.outputs[0], ad.inputs[1])
    ramp = N.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position = 0.3; e[0].color = (col[0] * 0.78 * dark, col[1] * 0.78 * dark, col[2] * 0.78 * dark, 1)
    e[1].position = 0.7; e[1].color = (col[0] * dark, col[1] * dark, col[2] * dark, 1)
    L.new(ad.outputs[0], ramp.inputs[0])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.4; bump.inputs['Distance'].default_value = 0.004
    L.new(ad.outputs[0], bump.inputs['Height'])
    dif = N.new('ShaderNodeBsdfDiffuse'); dif.inputs['Roughness'].default_value = 0.9
    L.new(ramp.outputs[0], dif.inputs['Color']); L.new(bump.outputs['Normal'], dif.inputs['Normal'])
    tr = N.new('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (tcol[0] * dark, tcol[1] * dark, tcol[2] * dark, 1)
    L.new(bump.outputs['Normal'], tr.inputs['Normal'])
    mix = N.new('ShaderNodeMixShader'); mix.inputs[0].default_value = 0.42
    L.new(dif.outputs[0], mix.inputs[1]); L.new(tr.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs['Surface'])
    return m


def principled(name, col, rough, wood=False):
    m, N, L = new_mat(name)
    out = N.new('ShaderNodeOutputMaterial')
    p = N.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (col[0], col[1], col[2], 1)
    p.inputs['Roughness'].default_value = rough
    if wood:
        tc = N.new('ShaderNodeTexCoord')
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.5, 9, 9)
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 6.0
        L.new(mp.outputs['Vector'], n.inputs['Vector'])
        ramp = N.new('ShaderNodeValToRGB')
        e = ramp.color_ramp.elements
        e[0].position = 0.3; e[0].color = (0.03, 0.015, 0.008, 1)
        e[1].position = 0.75; e[1].color = (0.15, 0.075, 0.035, 1)
        L.new(n.outputs[0], ramp.inputs[0]); L.new(ramp.outputs[0], p.inputs['Base Color'])
        bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.15
        L.new(n.outputs[0], bump.inputs['Height']); L.new(bump.outputs['Normal'], p.inputs['Normal'])
    L.new(p.outputs[0], out.inputs['Surface'])
    return m


def box(name, x0, x1, y0, y1, z0, z1, mat):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); me.materials.append(mat)
    return ob


# ---------------------------------------------------------------- paper
V = D['verts']
lt = D['loop_total']; lv = D['loop_verts']; mat_base = D['mat']; birth = D['birth']
faces = []
k = 0
for n in lt:
    faces.append([int(x) for x in lv[k:k + n]]); k += n
mesh = bpy.data.meshes.new('paper')
mesh.from_pydata([tuple(map(float, p)) for p in V[0]], [], faces)
mesh.update()
uv = mesh.uv_layers.new(name='UVMap')
uv.data.foreach_set('uv', D['uvs'].astype(np.float32).ravel())
white = (0.90, 0.86, 0.78); red = (0.70, 0.10, 0.06)
for m in (paper_mat('white', white, (0.95, 0.62, 0.42), 1.0), paper_mat('red', red, (0.85, 0.16, 0.07), 1.0),
          paper_mat('white_c', white, (0.95, 0.62, 0.42), 0.72), paper_mat('red_c', red, (0.85, 0.16, 0.07), 0.72)):
    mesh.materials.append(m)
paper = bpy.data.objects.new('paper', mesh)
scene.collection.objects.link(paper)

# ---------------------------------------------------------------- room
wood = principled('wood', (0.1, 0.05, 0.03), 0.38, wood=True)
wall = principled('wall', (0.2, 0.19, 0.175), 0.95)
frame = principled('frame', (0.08, 0.05, 0.03), 0.6)
box('table', -6, 6, -4, 4.4, -0.22, 0, wood)
box('floor', -14, 14, -10, 6.4, -4.2, -4, wall)
box('ceil', -14, 14, -10, 6.4, 9, 9.2, wall)
box('back', -14, 14, -10.2, -10, -4, 9, wall)
box('sideL', -14.2, -14, -10, 6.4, -4, 9, wall)
box('sideR', 14, 14.2, -10, 6.4, -4, 9, wall)
box('wL', -14, -2.4, 6, 6.35, -4, 9, wall)
box('wR', 2.4, 14, 6, 6.35, -4, 9, wall)
box('wB', -2.4, 2.4, 6, 6.35, -4, 0.6, wall)
box('wT', -2.4, 2.4, 6, 6.35, 4.6, 9, wall)
box('jL', -2.4, -2.25, 5.9, 6.45, 0.6, 4.6, frame)
box('jR', 2.25, 2.4, 5.9, 6.45, 0.6, 4.6, frame)
box('jT', -2.4, 2.4, 5.9, 6.45, 4.45, 4.6, frame)
box('sill', -2.6, 2.6, 5.7, 6.5, 0.5, 0.6, frame)
em, N, L = new_mat('fill')
o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission')
e.inputs['Color'].default_value = (1.0, 0.82, 0.66, 1); e.inputs['Strength'].default_value = 1.0
L.new(e.outputs[0], o.inputs['Surface'])
fill = box('fill', -4, 4, -3, 3, 6.5, 6.52, em)
fill.visible_camera = False

sdir = Vector((0.22, 1.0, 0.26)).normalized()
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.5; sun.color = (1.0, 0.62, 0.36); sun.angle = math.radians(2.5)
so = bpy.data.objects.new('sun', sun); scene.collection.objects.link(so)
so.rotation_mode = 'QUATERNION'
so.rotation_quaternion = (-sdir).to_track_quat('-Z', 'Y')
so.visible_camera = False

# ---------------------------------------------------------------- world (evening sky)
world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
N = world.node_tree.nodes; L = world.node_tree.links; N.clear()
wo = N.new('ShaderNodeOutputWorld')
tc = N.new('ShaderNodeTexCoord')
sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = 0.5; ma.inputs[2].default_value = 0.5
L.new(sep.outputs[2], ma.inputs[0])
ramp = N.new('ShaderNodeValToRGB'); el = ramp.color_ramp.elements
el[0].position = 0.485; el[0].color = (0.03, 0.035, 0.06, 1)
el[1].position = 0.5; el[1].color = (1.0, 0.52, 0.28, 1)
for pos, c in ((0.56, (0.95, 0.5, 0.45, 1)), (0.68, (0.42, 0.36, 0.6, 1)), (1.0, (0.08, 0.12, 0.3, 1))):
    x = el.new(pos); x.color = c
L.new(ma.outputs[0], ramp.inputs[0])
bg1 = N.new('ShaderNodeBackground'); L.new(ramp.outputs[0], bg1.inputs['Color']); bg1.inputs['Strength'].default_value = 1.0
dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
L.new(tc.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = (sdir.x, sdir.y, sdir.z)
mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; mx.inputs[1].default_value = 0.0; L.new(dot.outputs['Value'], mx.inputs[0])
pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 30.0; L.new(mx.outputs[0], pw.inputs[0])
ms = N.new('ShaderNodeMath'); ms.operation = 'MULTIPLY'; ms.inputs[1].default_value = 2.2; L.new(pw.outputs[0], ms.inputs[0])
bg2 = N.new('ShaderNodeBackground'); bg2.inputs['Color'].default_value = (1.0, 0.5, 0.22, 1); L.new(ms.outputs[0], bg2.inputs['Strength'])
mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.5, 1.5, 9.0); L.new(tc.outputs['Generated'], mp.inputs['Vector'])
cn = N.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = 2.0; cn.inputs['Detail'].default_value = 5.0
L.new(mp.outputs['Vector'], cn.inputs['Vector'])
c1 = N.new('ShaderNodeMath'); c1.operation = 'SUBTRACT'; c1.inputs[1].default_value = 0.52; L.new(cn.outputs[0], c1.inputs[0])
c2 = N.new('ShaderNodeMath'); c2.operation = 'MULTIPLY'; c2.inputs[1].default_value = 3.0; c2.use_clamp = True; L.new(c1.outputs[0], c2.inputs[0])
band = N.new('ShaderNodeValToRGB'); be = band.color_ramp.elements
be[0].position = 0.5; be[0].color = (0, 0, 0, 1); be[1].position = 0.58; be[1].color = (1, 1, 1, 1)
x = be.new(0.8); x.color = (0, 0, 0, 1)
L.new(ma.outputs[0], band.inputs[0])
c3 = N.new('ShaderNodeMath'); c3.operation = 'MULTIPLY'; L.new(c2.outputs[0], c3.inputs[0]); L.new(band.outputs[0], c3.inputs[1])
c4 = N.new('ShaderNodeMath'); c4.operation = 'MULTIPLY'; c4.inputs[1].default_value = 0.45; L.new(c3.outputs[0], c4.inputs[0])
bg3 = N.new('ShaderNodeBackground'); bg3.inputs['Color'].default_value = (1.0, 0.55, 0.5, 1); L.new(c4.outputs[0], bg3.inputs['Strength'])
a1 = N.new('ShaderNodeAddShader'); a2 = N.new('ShaderNodeAddShader')
L.new(bg1.outputs[0], a1.inputs[0]); L.new(bg2.outputs[0], a1.inputs[1])
L.new(a1.outputs[0], a2.inputs[0]); L.new(bg3.outputs[0], a2.inputs[1])
L.new(a2.outputs[0], wo.inputs['Surface'])

# ---------------------------------------------------------------- camera + render settings
cd = bpy.data.cameras.new('cam'); cd.lens = 50; cd.sensor_width = 36; cd.clip_start = 0.05; cd.clip_end = 500
cd.dof.use_dof = True; cd.dof.aperture_fstop = 0.85
camo = bpy.data.objects.new('cam', cd); scene.collection.objects.link(camo); scene.camera = camo

r = scene.render
r.engine = 'CYCLES'
r.resolution_x = 1920; r.resolution_y = 1080; r.resolution_percentage = 100; r.fps = FPS
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 20
r.use_persistent_data = True
c = scene.cycles
c.samples = 72; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
c.use_denoising = True
c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 4
c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6.0
for attr, val in (('denoiser', 'OPENIMAGEDENOISE'), ('denoising_use_gpu', True)):
    try:
        setattr(c, attr, val)
    except Exception as ex:
        print('skip', attr, ex)
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as ex:
    print('view', ex)
scene.view_settings.exposure = 0.5
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for dt in ('OPTIX', 'CUDA'):
        prefs.compute_device_type = dt
        prefs.get_devices()
        devs = [d for d in prefs.devices if d.type == dt]
        if devs:
            for d in prefs.devices:
                d.use = (d.type == dt)
            c.device = 'GPU'
            print('GPU', dt, [d.name for d in devs])
            break
except Exception as ex:
    print('gpu setup failed', ex)

cam = D['cam'].astype(float); tgt = D['tgt'].astype(float)
up = np.array([0, 0, 1.0])
for i in range(V.shape[0]):
    path = os.path.join(OUT, 'f_%04d.png' % i)
    if os.path.exists(path):
        continue
    t = i / FPS
    mesh.vertices.foreach_set('co', V[i].astype(np.float32).ravel())
    mi = np.where(birth <= t, mat_base + 2, mat_base).astype(np.int32)
    mesh.polygons.foreach_set('material_index', mi)
    mesh.update()
    f = tgt[i] - cam[i]; dist = float(np.linalg.norm(f)); f = f / dist
    rr = np.cross(f, up); rr /= np.linalg.norm(rr); uu = np.cross(rr, f)
    M = Matrix(((rr[0], uu[0], -f[0], cam[i][0]), (rr[1], uu[1], -f[1], cam[i][1]),
                (rr[2], uu[2], -f[2], cam[i][2]), (0, 0, 0, 1)))
    camo.matrix_world = M
    cd.dof.focus_distance = dist
    bpy.context.view_layer.update()
    r.filepath = path
    bpy.ops.render.render(write_still=True)
    print('DONE frame', i, flush=True)
print('ALL FRAMES DONE', flush=True)
