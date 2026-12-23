"""Blender (bpy) scene: loads the layers built by build.py, makes materials, studio lights and camera."""
import bpy, json, math, os, numpy as np
from mathutils import Vector, Matrix, Euler
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S=json.load(open(f'{R}/settings.json')); L=S['layers']
lin=lambda h:[(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5))]+[1.]
C=None
def reset(w=1920,h=1080,spp=16,denoise=True):
    global C
    bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context.scene;r=C.render;r.engine='CYCLES';r.resolution_x=w;r.resolution_y=h;r.film_transparent=True
    r.fps=60;r.use_persistent_data=True;r.threads_mode='FIXED';r.threads=2
    y=C.cycles;y.device='CPU';y.samples=spp;y.use_adaptive_sampling=True;y.adaptive_threshold=.02;y.adaptive_min_samples=8
    y.use_denoising=denoise;y.denoiser='OPENIMAGEDENOISE';y.denoising_input_passes='RGB_ALBEDO_NORMAL';y.denoising_prefilter='FAST';y.denoising_quality='BALANCED'
    y.max_bounces=5;y.diffuse_bounces=2;y.glossy_bounces=2;y.transmission_bounces=2;y.caustics_reflective=False;y.caustics_refractive=False;y.sample_clamp_indirect=4;y.sample_clamp_direct=0
    y.use_light_tree=False;y.film_exposure=1;r.motion_blur_shutter=.5
    C.view_settings.view_transform='Raw';r.image_settings.file_format='OPEN_EXR';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='16';r.image_settings.exr_codec='DWAA'
    C.world=bpy.data.worlds.new('w');C.world.color=(0,0,0)
    try:C.world.use_nodes=True;C.world.node_tree.nodes['Background'].inputs[1].default_value=0
    except Exception as e:print(e)
    return C
class N:
    def __init__(s,name):s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=next(n for n in s.t.nodes if n.type=='BSDF_PRINCIPLED')
    def n(s,k,**kw):
        n=s.t.nodes.new('ShaderNode'+k)
        for a,v in kw.items():
            if a.startswith('_'):n.inputs[int(a[1:])].default_value=v
            else:setattr(n,a,v)
        return n
    def l(s,a,b):s.t.links.new(a,b)
def skin(i,sss=.10,scale=.05,bump=1.):
    g=N(f'skin{i}');b=g.b;tc=g.n('TexCoord');sp=g.n('SeparateXYZ');g.l(tc.outputs['Object'],sp.inputs[0])
    X,Y,Z=sp.outputs
    a=g.n('Math',operation='ARCTAN2');g.l(Y,a.inputs[0]);g.l(X,a.inputs[1]);u=g.n('Math',operation='MULTIPLY_ADD',_1=1/(2*math.pi),_2=.5);g.l(a.outputs[0],u.inputs[0])
    nv=g.n('VectorMath',operation='NORMALIZE');g.l(tc.outputs['Object'],nv.inputs[0]);s2=g.n('SeparateXYZ');g.l(nv.outputs[0],s2.inputs[0]);e=g.n('Math',operation='ARCSINE');g.l(s2.outputs[2],e.inputs[0])
    v=g.n('Math',operation='MULTIPLY_ADD',_1=1/math.pi,_2=.5);g.l(e.outputs[0],v.inputs[0]);co=g.n('CombineXYZ');g.l(u.outputs[0],co.inputs[0]);g.l(v.outputs[0],co.inputs[1])
    def im(f,cs):
        t=g.n('TexImage');t.image=bpy.data.images.load(f'{R}/work/{f}{i}.png');t.image.colorspace_settings.name=cs;t.extension='REPEAT';g.l(co.outputs[0],t.inputs[0]);return t.outputs[0]
    g.l(im('c','sRGB'),b.inputs['Base Color']);g.l(im('r','Non-Color'),b.inputs['Roughness'])
    bp=g.n('Bump');bp.inputs['Strength'].default_value=1;bp.inputs['Distance'].default_value=.024*bump;g.l(im('h','Non-Color'),bp.inputs['Height']);g.l(bp.outputs[0],b.inputs['Normal'])
    b.inputs['IOR'].default_value=1.45;b.inputs['Specular IOR Level'].default_value=.36;b.subsurface_method='BURLEY';b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.45,.16);b.inputs['Subsurface Scale'].default_value=scale
    return g.m
def flesh(name,kind):
    F=L['flesh'];g=N(name);b=g.b;tc=g.n('TexCoord')
    if kind=='inside':col=lin(F['inside_skin']);b.inputs['Base Color'].default_value=col
    elif kind=='core':b.inputs['Base Color'].default_value=lin(F['core'])
    else:
        at=g.n('Attribute');at.attribute_name='q';ns=g.n('TexNoise');ns.inputs['Scale'].default_value=9;ns.inputs['Detail'].default_value=2;g.l(tc.outputs['Object'],ns.inputs[0])
        ad=g.n('Math',operation='MULTIPLY_ADD',_1=.022);g.l(ns.outputs[0],ad.inputs[0]);g.l(at.outputs['Fac'],ad.inputs[2])
        r=g.n('ValToRGB');cr=r.color_ramp;c0,c1=lin(F['color']),lin(F['ring']);co=lin(F['core']);md=[(x+y)/2 for x,y in zip(c0,co)]
        stops=[(0,co),(.50,co),(.56,md),(.70,c0),(.868,c0),(.886,c1),(.900,c1),(.918,c0),(.985,c0),(1.,c1)]
        el=cr.elements
        while len(el)<len(stops):el.new(.5)
        for x,(p,c) in zip(el,stops):x.position=p;x.color=c
        g.l(ad.outputs[0],r.inputs[0])
        n3=g.n('TexNoise');n3.inputs['Scale'].default_value=70;n3.inputs['Detail'].default_value=5;n3.inputs['Roughness'].default_value=.7;g.l(tc.outputs['Object'],n3.inputs[0])
        rg=g.n('ValToRGB');rg.color_ramp.elements[0].position=.32;rg.color_ramp.elements[0].color=(.70,.66,.56,1);rg.color_ramp.elements[1].position=.62;rg.color_ramp.elements[1].color=(1,1,1,1);g.l(n3.outputs[0],rg.inputs[0])
        mx=g.n('MixRGB',blend_type='MULTIPLY',_0=.32);g.l(r.outputs[0],mx.inputs[1]);g.l(rg.outputs[0],mx.inputs[2]);g.l(mx.outputs[0],b.inputs['Base Color'])
    n2=g.n('TexNoise');n2.inputs['Scale'].default_value=60 if kind!='core' else 16;n2.inputs['Detail'].default_value=3;g.l(tc.outputs['Object'],n2.inputs[0])
    bp=g.n('Bump');bp.inputs['Strength'].default_value=1;bp.inputs['Distance'].default_value={'flesh':.009,'core':.012,'inside':.006}[kind];g.l(n2.outputs[0],bp.inputs['Height']);g.l(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Roughness'].default_value={'flesh':.27,'core':.13,'inside':.34}[kind];b.inputs['IOR'].default_value=1.38
    b.subsurface_method='RANDOM_WALK' if kind=='core' else 'BURLEY';b.inputs['Subsurface Weight'].default_value={'flesh':.8,'core':1.,'inside':.5}[kind];b.inputs['Subsurface Radius'].default_value=(1,.62,.22);b.inputs['Subsurface Scale'].default_value={'flesh':.10,'core':.22,'inside':.05}[kind]
    return g.m
def load(name,mats):
    d=np.load(f'{R}/work/{name}.npz');v,f=d['v'],d['f'];me=bpy.data.meshes.new(name);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel())
    me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32));me.polygons.foreach_set('material_index',d['m'])
    for m in mats:me.materials.append(m)
    a=me.attributes.new('q','FLOAT','POINT');a.data.foreach_set('value',d['q']);me.update(calc_edges=True);me.shade_smooth();o=bpy.data.objects.new(name,me);C.collection.objects.link(o);return o
def light(name,size,power,color=(1,1,1),spread=180):
    l=bpy.data.lights.new(name,'AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.energy=power;l.color=color;l.spread=math.radians(spread);o=bpy.data.objects.new(name,l);o.visible_camera=False;C.collection.objects.link(o);o.rotation_mode='QUATERNION';return o
def aim(o,pos,at,roll=0):
    p,a=Vector(pos),Vector(at);o.location=p;o.rotation_mode='QUATERNION';q=(a-p).to_track_quat('-Z','Y');o.rotation_quaternion=q@Euler((0,0,roll)).to_quaternion()
def camera(lens=85,fstop=None,focus=None):
    c=bpy.data.cameras.new('cam');c.lens=lens;c.sensor_width=36;c.clip_start=.01;o=bpy.data.objects.new('cam',c);C.collection.objects.link(o);C.camera=o
    if fstop:c.dof.use_dof=True;c.dof.aperture_fstop=fstop;c.dof.focus_distance=focus or 5
    return o
def shoot(path,frame=None):
    if frame is not None:C.frame_set(frame)
    C.render.filepath=path;bpy.ops.render.render(write_still=True)
