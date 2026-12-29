"""Fortune | physical puppet stage. Units are exactly the illustrator's viewbox.
Vectors use right/up/towards viewer. Body, neck and head live on different pivots."""
import bpy, math, sys, os, time, json, random
from math import sin,cos,pi,sqrt,exp,atan2,asin,acos,tan,radians as rad
from mathutils import Vector as V, Euler, Quaternion as Q, Matrix
from pathlib import Path
import numpy as np
start=time.perf_counter()
ROOT=Path(__file__).resolve().parent
BASE=ROOT.parent
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
tau=pi*2
argv=sys.argv[sys.argv.index('--')+1:]
config=json.loads((ROOT/argv[0]).read_text(encoding="utf-8-sig"))
cache=ROOT/config['folder']; cache.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
if config.get('accelerator'):
    # Per-process only. Keep an existing renderer on a busy GPU undisturbed.
    import subprocess
    status=subprocess.check_output(['nvidia-smi','--query-gpu=memory.free,utilization.gpu','--format=csv,noheader,nounits']).decode().splitlines()[0]
    free,usage=[int(a.strip()) for a in status.split(',')]
    print('GPU status',free,usage,flush=True)
    if free>=config.get('minVram',2050) and usage<65:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type=config['accelerator']
        prefs.get_devices()
        for d in prefs.devices:
            d.use=(d.type==config['accelerator'])
            print('Device',d.name,d.type,d.use)
        if any(d.use for d in prefs.devices):sc.cycles.device='GPU'
print('DEVICE',sc.cycles.device,flush=True)
sc.cycles.samples=config.get("samples",8)
sc.cycles.use_denoising=True
sc.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_min_samples=3
sc.cycles.adaptive_threshold=.055
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.transparent_max_bounces=4
sc.cycles.glossy_bounces=2
sc.cycles.seed=405
sc.cycles.sample_clamp_indirect=2
sc.render.use_persistent_data=True
sc.render.threads_mode='FIXED'
sc.render.threads=config.get('threads',10)
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.compression=11
sc.render.resolution_percentage=100
roi=config.get('roi',[760,0,1620,860])
x0,y0,x1,y1=roi
px=config.get('scale',1.25)
sc.render.resolution_x=round((x1-x0)*px)
sc.render.resolution_y=round((y1-y0)*px)
sc.view_settings.view_transform='Standard'
sc.view_settings.exposure=0
cam=bpy.data.cameras.new('Glass window')
cam.type='ORTHO'
cam.ortho_scale=max(sc.render.resolution_x,sc.render.resolution_y)/px
cam.clip_end=5000
camera=bpy.data.objects.new('Hero camera',cam);sc.collection.objects.link(camera)
camera.location=((x0+x1)/2,-(y0+y1)/2,2550);sc.camera=camera
sc.world=bpy.data.worlds.new('Window')
sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.235,.133,.085,1)
bg.inputs[1].default_value=.65
def light(name,xyz,col,size,power,at,h=None):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power*1000000;data.color=col
    data.shape='RECTANGLE';data.size=size;data.size_y=h or size
    ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob)
    ob.location=xyz;ob.rotation_euler=(V(at)-V(xyz)).to_track_quat('-Z','Y').to_euler()
light('Ivory softbox',(938,-14,837),(1,.81,.62),640,15,(1310,-445,0),510)
light('Under marquee',(830,-476,335),(1,.57,.29),560,1.2,(1330,-730,0),55)
light('Pier light',(1675,-248,405),(.47,.73,1),250,1.87,(1230,-456,0),60)
light('Warm edge',(1000,16,-246),(1,.48,.21),670,6,(1280,-650,0),95)
light('Strip reflection',(1140,-1020,760),(1,.57,.38),630,1.4,(1270,-540,90),78)
light('Right column',(1670,-355,210),(1,.67,.40),78,1.19,(1310,-482,50),675)
light('Velvet sky',(1350,60,130),(1,.71,.4),120,2.45,(1310,-482,50),490)
plate=bpy.data.images.load(str(BASE/'cabinet.png'))
def obj(name,data=None,parent=None):
    o=bpy.data.objects.new(name,data);sc.collection.objects.link(o)
    if parent:o.parent=parent
    o.rotation_mode='QUATERNION'
    return o
def place(o,pt=(0,0,0),ori=None):
    o.location=pt
    if ori is not None:o.rotation_quaternion=ori
    return o
def axisq(a,b,c):
    return Matrix((a,b,c)).transposed().to_quaternion()
def rot(a=0,b=0,c=0):return Q(Z,rad(c))@Q(Y,rad(b))@Q(X,rad(a))
def clamp(t,a=0,b=1):return min(b,max(a,t))
def ease(t):return (lambda u: u*u*(3-2*u))(clamp(t))
def rgb(hexs):
    return tuple((int(hexs[j:j+2],16)/255)**2.2 for j in (0,2,4))
def interp(x,ks):
    if x<=ks[0][0]:return ks[0][1]
    for (a,l),(b,r) in zip(ks,ks[1:]):
        if x<=b:return l+(r-l)*(x-a)/(b-a)
    return ks[-1][1]
def easeKeys(x,ks):
    if x<=ks[0][0]:return ks[0][1]
    for (a,l),(b,r) in zip(ks,ks[1:]):
        if x<=b:return l+(r-l)*ease((x-a)/(b-a))
    return ks[-1][1]
def hermite(t,knots,anticipate=1.0):
    # Shape preserving Hermite curves. The cam eases to a full stop at reversals.
    if t<knots[0][0]:return knots[0][1]
    if t>=knots[-1][0]:return knots[-1][1]
    def d(i):
        if i<=0 or i>=len(knots)-1:return 0
        a,b,c=knots[i-1:i+2]
        s=(b[1]-a[1])/(b[0]-a[0]);v=(c[1]-b[1])/(c[0]-b[0])
        return (2*s*v/(s+v))*anticipate if s*v>0 else 0
    for i,((a,l),(b,r)) in enumerate(zip(knots,knots[1:])):
        if t<=b:
            f=(t-a)/(b-a)
            return l+(r-l)*ease(f)+(b-a)*f*(1-f)*((1-f)*d(i)-f*d(i+1))
def pathAt(f,points):return [hermite(f,[(k[0],k[i]) for k in points]) for i in range(1,len(points[0]))]
def newmat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nd=m.node_tree.nodes;lk=m.node_tree.links.new
    return m,nd,lk,nd.get('Principled BSDF')
def mat(name,color,metal=0,rough=.38,noise=0,depth=.03,strength=.19):
    m,n,l,p=newmat(name)
    if type(color)==str:color=rgb(color)
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if noise:
        nn=n.new('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=noise;nn.inputs['Detail'].default_value=3.0
        b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=depth
        l(nn.outputs['Fac'],b.inputs['Height']);l(b.outputs['Normal'],p.inputs['Normal'])
    return m
def photo(name,emit=.86,diff=.12,spec=.04,rough=.43,image=None,noise=0):
    m,n,l,p=newmat(name)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Specular IOR Level'].default_value=spec
    tex=n.new('ShaderNodeTexImage');tex.image=image or plate;tex.interpolation='Linear'
    tex.extension='EXTEND'
    l(tex.outputs[0],p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value=emit
    mx=n.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
    mx.inputs[2].default_value=(diff,diff,diff,1);l(tex.outputs[0],mx.inputs[1]);l(mx.outputs[0],p.inputs[0])
    if noise:
        nn=n.new('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=noise
        b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.25;b.inputs['Distance'].default_value=.28
        l(nn.outputs['Fac'],b.inputs['Height']);l(b.outputs[0],p.inputs['Normal'])
    return m
def mesh(name,verts,faces,m,parent=None,uv=None,smooth=True,sub=0):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.materials.append(m)
    if smooth:geo.polygons.foreach_set('use_smooth',np.ones(len(geo.polygons),dtype=bool))
    if uv is not None:
        layer=geo.uv_layers.new(name='Surface')
        idx=np.empty(len(geo.loops),dtype=np.int32)
        geo.loops.foreach_get('vertex_index',idx)
        values=np.array(uv,dtype=np.float32)[idx]
        layer.data.foreach_set('uv',values.ravel())
    geo.update()
    o=obj(name,geo,parent)
    if sub:
        mod=o.modifiers.new('Polish','SUBSURF');mod.levels=mod.render_levels=sub
    return o
def grid(name,nx,ny,fn,mat,parent,hasUV=True,flip=False,sub=0):
    v=[];uv=[];faces=[]
    for j in range(ny+1):
        for i in range(nx+1):
            t=fn(i/nx,j/ny)
            if hasUV:
                loc,(x,y)=t
                v.append(loc);uv.append((x/1672,1-y/941))
            else:v.append(t)
            if i*j:
                a=len(v)-nx-3;b=a+1;d=len(v)-2;c=d+1
                faces.append((a,b,c,d) if flip else (a,d,c,b))
    return mesh(name,v,faces,mat,parent,uv if hasUV else None,sub=sub)
def setverts(o,v):
    o.data.vertices.foreach_set('co',np.asarray(v,dtype=np.float32).ravel())
    o.data.update()
def wire(name,pts,r,m,parent,loop=False,bevel=2):
    d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.resolution_u=1
    d.bevel_depth=r;d.bevel_resolution=bevel
    sp=d.splines.new('POLY');sp.points.add(len(pts)-1)
    for t,p in zip(sp.points,pts):
        t.co=(*p[:3],1)
        if len(p)==4:t.radius=p[3]
    sp.use_cyclic_u=loop;d.use_fill_caps=True
    o=obj(name,d,parent);d.materials.append(m)
    return o
balls={}
def ball(name,p,s,m,parent,q=None,N=24):
    key=(m.name,N)
    if key not in balls:
        # Unit sphere shared between similar beads. U follows longitude.
        o=grid(name,N,N//2,lambda u,v:(sin(pi*v)*cos(u*tau),sin(pi*v)*sin(u*tau),cos(pi*v)),m,parent,False)
        balls[key]=o.data
    else:o=obj(name,balls[key],parent)
    o.scale=s
    return place(o,p,q)
def ring(name,p,a,b,r,m,parent,normal='Z',scale=1):
    def item(t):
        j=sin(t);i=cos(t)
        return V(p)+V((a*i,b*j,0) if normal=='Z' else (a*i,0,b*j) if normal=='Y' else (0,a*i,b*j))
    return wire(name,[item(tau*k/56) for k in range(56)],r,m,parent,True)
def loft(name,profile,m,parent,N=48,sub=1,fn=None):
    verts=[];faces=[]
    for j,(zz,xx,yy,rx,ry) in enumerate(profile):
        for i in range(N):
            t=tau*i/N
            x,y,z=xx+rx*cos(t),yy+ry*sin(t),zz
            if fn:x,y,z=fn(x,y,z,t,j)
            verts.append((x,y,z))
            if j:
                a=(j-1)*N+i;b=(j-1)*N+(i+1)%N
                faces.append((a,b,b+N,a+N))
    faces.extend([tuple(reversed(range(N))),tuple(range(len(verts)-N,len(verts)))])
    return mesh(name,verts,faces,m,parent,sub=sub)
gold=mat('Antique gold','eaa44f',.82,.30,14,.18)
yellow=mat('Filigree','f8c46f',.73,.32,38,.04)
ochre=mat('Ochre','b16722',.60,.36,20)
bronze=mat('Bronze','6a3015',.83,.34)
wine=mat('Ruby','a9031e',.24,.15)
jade=mat('Peacock enamel','05535f',.34,.2)
onyx=mat('Jet','1f0a08',.2,.23)
shadow=mat('Inside','1e080d',0,.66)
ebony=mat('Hair','1b0e0b',.15,.42,43,.23)
ink=mat('Lash','11050b',.12,.41)
skinPhoto=photo('Crackle glaze',.77,.19,.076,.39,noise=90)
clothPhoto=photo('Velvet, braid and beads',.72,.23,.04,.5,noise=100)
hairPhoto=photo('Carved hair',.69,.2,.08,.36)
turbanPhoto=photo('Silk turban',.76,.18,.044,.45,noise=65)
