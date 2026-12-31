# Blender 4.1. All dimensions in stage units. Camera faces along +Y.
import bpy, math, sys, os, time, random, json, argparse
from math import sin, cos, pi, tau, exp, sqrt, radians as rad
from mathutils import Vector
from pathlib import Path
from types import SimpleNamespace as NS
root=Path(__file__).resolve().parents[1]
def clamp(x,a=0,b=1):return min(b,max(a,x))
def mix(a,b,t):return a+(b-a)*t
def smooth(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def k(t,*pairs):
    for (a,y),(b,z) in zip(pairs,pairs[1:]):
        if t<=b:return mix(y,z,smooth(a,b,t))
    return pairs[-1][1]
def col(h):
    if not isinstance(h,str):return h
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
def lightcol(h,g=1):return tuple(x*g for x in col(h))
def new(data,name,p=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o.parent=parent
    o.location=p
    return o
def empty(name,p=(0,0,0),parent=None):return new(None,name,p,parent)
def shader(m,typ,x=0,y=0):
    n=m.node_tree.nodes.new(typ);n.location=(x,y);return n
def mat(name,h,metal=0,rough=.52,tooth=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    c=col(h);bs=m.node_tree.nodes.get('Principled BSDF');L=m.node_tree.links.new
    bs.inputs['Base Color'].default_value=(*c,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Coat Weight'].default_value=coat
    if not metal:bs.inputs['Specular IOR Level'].default_value=.28
    if tooth:
        xyz=shader(m,'ShaderNodeTexCoord',-1280,0)
        noise=shader(m,'ShaderNodeTexNoise',-970,200)
        noise.inputs['Scale'].default_value=86 if tooth<2 else 13
        noise.inputs['Detail'].default_value=3
        noise.inputs['Roughness'].default_value=.75
        L(xyz.outputs['Object'],noise.inputs[0])
        ramp=shader(m,'ShaderNodeValToRGB',-640,300)
        a,b=ramp.color_ramp.elements
        a.position=.24;b.position=.76
        a.color=(*lightcol(c,.62 if tooth<2 else .5),1)
        b.color=(*lightcol(c,1.38 if tooth<2 else 1.65),1)
        L(noise.outputs[0],ramp.inputs[0]);L(ramp.outputs[0],bs.inputs['Base Color'])
        bump=shader(m,'ShaderNodeBump',-380,-150)
        bump.inputs['Strength'].default_value=.26*tooth
        bump.inputs['Distance'].default_value=.006 if tooth<2 else .027
        L(noise.outputs[0],bump.inputs['Height']);L(bump.outputs[0],bs.inputs['Normal'])
    return m
def glow(name,h,g):
    m=bpy.data.materials.new(name);m.use_nodes=True
    e=shader(m,'ShaderNodeEmission',0,340);e.inputs[0].default_value=(*col(h),1);e.inputs[1].default_value=g
    m.node_tree.links.new(e.outputs[0],m.node_tree.nodes.get('Material Output').inputs[0])
    m.cycles.emission_sampling='NONE'
    return m
def emit(m,v):m.node_tree.nodes.get('Emission').inputs[1].default_value=v
def mesh(name,verts,faces,m,parent=None,p=(0,0,0),smoothFaces=False,bev=0,ids=None):
    d=bpy.data.meshes.new(name)
    d.from_pydata(verts,[],faces);d.update()
    o=new(d,name,p,parent)
    for material in (m if isinstance(m,list) else [m]):d.materials.append(material)
    if ids is not None:d.polygons.foreach_set('material_index',ids)
    if smoothFaces:d.polygons.foreach_set('use_smooth',[True]*len(faces))
    if bev:
        b=o.modifiers.new('Rolled edge','BEVEL');b.width=bev;b.segments=3;b.harden_normals=True
        o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return o
cubeFaces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
class Batch:
    def __init__(s):s.v=[];s.f=[];s.idx=[]
    def add(s,verts,faces,i):
        j=len(s.v);s.v.extend(verts);s.f.extend(tuple(v+j for v in face) for face in faces);s.idx.extend([i]*len(faces))
    def box(s,x,y,z,w,l,h,i=0):
        s.add([(x+a*w*.5,y+b*l*.5,z+c*h*.5) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],cubeFaces,i)
    def quad(s,verts,i=0):s.add(verts,[(0,1,2,3)],i)
    def make(s,name,m,parent=None,p=(0,0,0),bev=0):return mesh(name,s.v,s.f,m,parent,p,False,bev,s.idx)
def box(name,p,sz,m,parent=None,bev=0):
    g=Batch();g.box(0,0,0,*sz);return g.make(name,m,parent,p,bev)
def lathe(name,prof,m,par=None,p=(0,0,0),n=64):
    v=[];f=[]
    for j,row in enumerate(prof):
        r,z,dx,dy=(*row,0,0)[:4]
        for i in range(n):
            a=tau*i/n;v.append((r*sin(a)+dx,-r*cos(a)+dy,z))
            if j:
                a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;f.append((a,b,b+n,a+n))
    return mesh(name,v,f,m,par,p,True)
def band(name,z,h,r,m,par):
    q=min(h*.24,.006)
    return lathe(name,[(r-q,z),(r,z+q),(r,z+h-q),(r-q,z+h)],m,par)
unit={}
def oval(name,p,sz,m,par=None,seg=32):
    key=(seg,m)
    if key not in unit:
        o=lathe(name,[(max(.00001,sin(pi*i/(seg//2))),-cos(pi*i/(seg//2))) for i in range(seg//2+1)],m,par,p,seg)
        unit[key]=o.data
    else:o=new(unit[key],name,p,par)
    o.scale=sz if isinstance(sz,tuple) else (sz,)*3;return o
def path(name,pts,r,m,par=None,soft=True,weights=None):
    d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.resolution_u=5;d.bevel_depth=r;d.bevel_resolution=2;d.use_fill_caps=True
    s=d.splines.new('BEZIER' if soft else 'POLY')
    if soft:
        s.bezier_points.add(len(pts)-1)
        for i,(b,p) in enumerate(zip(s.bezier_points,pts)):
            b.co=p;b.handle_left_type=b.handle_right_type='AUTO'
            if weights:b.radius=weights[i]
    else:
        s.points.add(len(pts)-1)
        for i,(b,p) in enumerate(zip(s.points,pts)):
            b.co=(*p,1)
            if weights:b.radius=weights[i]
    d.materials.append(m);return new(d,name,parent=par)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,p,color,power,size,tar=None,parent=None):
    d=bpy.data.lights.new(name,'AREA' if tar is not None else 'POINT');o=new(d,name,p,parent)
    d.energy=power;d.color=col(color)
    if tar is not None:d.shape='DISK';d.size=size;aim(o,tar)
    else:d.shadow_soft_size=size
    return o
def shoot(p,target,focal,focus,stop=2.8,roll=0):
    cam.location=p;aim(cam,target);cam.rotation_euler.rotate_axis('Z',rad(roll));cam.data.lens=focal
    cam.data.dof.focus_distance=(Vector(p)-Vector(focus)).length
    cam.data.dof.aperture_fstop=stop
def start():
    global sc,cam
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.samples=args.spp
    sc.cycles.use_denoising=True;sc.cycles.denoiser='OPTIX' if args.denoise=='gpu' else 'OPENIMAGEDENOISE'
    if args.denoise=='gpu': sc.cycles.denoising_input_passes='RGB'
    sc.cycles.denoising_prefilter='FAST'
    if hasattr(sc.cycles,'denoising_use_gpu'):sc.cycles.denoising_use_gpu=(args.denoise=='gpu')
    sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=2;sc.cycles.transmission_bounces=4
    sc.cycles.transparent_max_bounces=6;sc.cycles.sample_clamp_indirect=3
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.077;sc.cycles.adaptive_min_samples=4
    sc.cycles.use_animated_seed=False
    sc.cycles.blur_glossy=.7;sc.cycles.use_light_tree=True
    if args.device!='CPU':
        pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type=args.device;pr.get_devices()
        for d in pr.devices:d.use=(d.type==args.device)
        sc.cycles.device='GPU'
    sc.render.use_persistent_data=True
    if args.device=='CUDA':
        sc.cycles.use_auto_tile=True
        sc.cycles.tile_size=768
    sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100;sc.render.fps=60
    sc.frame_start=0;sc.frame_end=1499;sc.render.image_settings.file_format='TARGA_RAW';sc.render.image_settings.color_mode='RGB'
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=.28
    cam=new(bpy.data.cameras.new('Cinema 35'),'Camera');sc.camera=cam;cam.data.clip_end=1600
    cam.data.dof.use_dof=True;cam.data.dof.aperture_blades=9;cam.data.dof.aperture_ratio=1.09
    sc.world=bpy.data.worlds.new('Midnight');sc.world.use_nodes=True;sc.world.cycles.sampling_method='NONE'
    w=sc.world.node_tree;v=w.nodes.new('ShaderNodeTexCoord');sep=w.nodes.new('ShaderNodeSeparateXYZ')
    w.links.new(v.outputs['Normal'],sep.inputs[0])
    scale=w.nodes.new('ShaderNodeMath');scale.operation='MULTIPLY_ADD';scale.inputs[1].default_value=-1.38;scale.inputs[2].default_value=.52
    w.links.new(sep.outputs[2],scale.inputs[0])
    grad=w.nodes.new('ShaderNodeValToRGB');r=grad.color_ramp
    r.elements[0].color=(*col('263B70'),1);r.elements[-1].color=(*col('06132F'),1)
    r.elements.new(.42).color=(*col('745675'),1);r.elements.new(.56).color=(*col('374C81'),1);r.elements.new(.75).color=(*col('122C59'),1)
    w.links.new(scale.outputs[0],grad.inputs[0]);w.links.new(grad.outputs[0],w.nodes['Background'].inputs[0])
