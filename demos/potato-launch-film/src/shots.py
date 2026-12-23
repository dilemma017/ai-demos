"""Shots on a 60 fps, 120 BPM grid (30 frames = 1 beat). Usage:
 python3 src/shots.py SHOT [--frames 10,40] [--res .5] [--spp 8] [--out dir]"""
import sys,os,math,time,argparse;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector,Quaternion,Euler,Matrix
rad=math.radians
def cl(x):return max(0.,min(1.,x))
def lerp(a,b,t):return a+(b-a)*t if not isinstance(a,(tuple,list)) else tuple(p+(q-p)*t for p,q in zip(a,b))
def smooth(t):t=cl(t);return t*t*t*(t*(6*t-15)+10)
def out(t,p=4):return 1-(1-cl(t))**p
def spring(t,z=.62,w=17.):  # t seconds, slight overshoot
    if t<=0:return 0.
    d=w*math.sqrt(1-z*z);return 1-math.exp(-z*w*t)*(math.cos(d*t)+z*w/d*math.sin(d*t))
SHOT={}
def shot(name,f0,f1,every):
    def d(fn):SHOT[name]=(fn,f0,f1,every);return fn
    return d
# 'every' = list of (from,to,step): frames really rendered; the rest is flow-interpolated in comp.py
@shot('open',0,150,[(0,76,2),(76,112,1),(112,150,3)])
def _open(s):
    o=s.load('whole',[s.skin(0)]);o.rotation_euler=(rad(4),rad(16),rad(-12));c=s.camera(100,.30,3)
    st=s.light('strip',(.35,1.8),1,(.93,.97,1));k=s.light('key',(2.8,3.4),1);r=s.light('rim',(.7,3.4),1);f=s.light('fill',(3,3),1)
    s.aim(k,(-3.6,-2.4,3.0),(0,0,0));s.aim(r,(3.3,2.0,.9),(0,0,0));s.aim(f,(2.6,-4,-1.4),(0,0,0))
    edge=Vector((-.27,.05,.80))
    def upd(n):
        a=rad(lerp(196,70,smooth((n+40)/134)));s.aim(st,(3.1*math.cos(a),lerp(6.2,4.6,cl(n/80)),3.1*math.sin(a)),(-.2,0,.5))
        open_=smooth((n-74)/20);pull=out((n-78)/52,4) if n>78 else 0
        d=lerp(3.0,11.2,pull)-.0030*n;at=(edge+Vector((.0007*n,0,.0002*n))).lerp(Vector((0,0,0)),pull);drift=.0016*n
        s.aim(c,(at.x-d*(.06-drift*.35),at.y-d*.99,at.z+d*(.03+.03*pull)),at)
        c.data.dof.focus_distance=lerp(d+.02,d-.45,pull);c.data.dof.aperture_fstop=lerp(.62,1.1,pull)
        st.data.energy=lerp(170,40,open_);k.data.energy=410*open_;r.data.energy=300*open_;f.data.energy=16*open_
    return upd
@shot('skin',150,210,[(150,210,2)])
def _skin(s):
    o=s.load('whole',[s.skin(0)]);o.rotation_euler=(0,rad(78),rad(6));c=s.camera(100,.55,2.2)
    k=s.light('key',(.5,2.6),1);r=s.light('rim',(3.,.5),70);f=s.light('fill',(3,3),4);s.aim(f,(0,-5,3),(0,0,0));s.aim(r,(-1.6,3.2,2.2),(0,0,.2))
    def upd(n):
        t=(n-150)/60;x=lerp(-.50,.36,.75*t+.25*out(t,2));k.data.energy=lerp(120,150,t);s.aim(k,(x+lerp(3.0,2.3,t),-.9,1.7),(x*.6,-.35,.25));at=Vector((x,-.44,.27))
        s.aim(c,(x+.55-.4*t,-2.0,1.42-.12*t),at);c.data.dof.focus_distance=(c.location-at).length-.03
    return upd
@shot('eye',270,330,[(270,330,2)])
def _eye(s):
    import build
    o=s.load('whole',[s.skin(0)]);c=s.camera(100,.50,2.2);e=np.array(s.S['object']['eyes'][0][:3]);e=e/np.linalg.norm(e);P=Vector(e*float(build.rad(e[None])[0]));e=Vector(e)
    k=s.light('key',(.8,1.8),120);r=s.light('rim',(.6,3.),110);f=s.light('fill',(3,3),5);s.aim(f,(2,-5,0),(0,0,0));s.aim(r,(3.2,.6,1.2),P)
    def upd(n):
        t=(n-270)/60;s.aim(k,(lerp(-2.9,-1.9,t),-1.3,2.6),P);d=lerp(2.7,1.62,out(t,3));off=Vector((lerp(.50,.16,out(t,2)),0,lerp(.05,.22,t)));s.aim(c,P+(e+off).normalized()*d,P+Vector((.0,0,-.01)),rad(lerp(-9,-2,out(t,2))))
        c.data.dof.focus_distance=d+lerp(.35,.0,out(t*2.4,3))
    return upd
def hero_lights(s):
    k=s.light('key',(2.4,3.6),420,(1,.96,.90));s.aim(k,(-3.6,-2.2,3.0),(0,0,0));r=s.light('rim',(.7,4),230,(.95,.97,1));s.aim(r,(3.4,2.0,.8),(0,0,0))
    l=s.light('rimL',(.5,3.6),110);s.aim(l,(-3.0,2.6,.4),(0,0,0));f=s.light('fill',(3,3),14);s.aim(f,(2.5,-4,-1),(0,0,0));return k,r,l,f
YAW0=-14;YAW1=14
@shot('hero',390,600,[(390,444,1),(444,600,3)])
def _hero(s):
    o=s.load('whole',[s.skin(0)]);o.rotation_mode='XYZ';c=s.camera(85,2.2,9);hero_lights(s)
    def upd(n):
        t=(n-390)/60;y=-760*math.exp(-6.2*max(t,0))*(1-.0*t);y+=YAW0-5*(1-cl((n-444)/126))*1.0+0
        drop=spring((n-390)/60,.7,11);o.location=(0,0,lerp(1.5,0,drop));o.rotation_euler=(rad(lerp(16,0,drop)),rad(lerp(-20,0,drop)),rad(y))
        d=lerp(11.4,10.6,cl((n-420)/180));s.aim(c,(0,-d,0),(0,0,0));c.data.dof.focus_distance=d-.5
    return upd
def parts(s):
    sk=s.skin(0);i=s.flesh('inside','inside');f=s.flesh('flesh','flesh');k=s.flesh('core','core');m=[sk,i,f,k];return {n:s.load(n,m) for n in ('eye','skin_front','flesh_front','core','flesh_back','skin_back')}
@shot('explode',600,840,[(600,636,1),(636,808,3),(808,840,1)])
def _explode(s):
    P=parts(s);X=s.L['explode'];c=s.camera(85,1.6,11);k,r,l,f=hero_lights(s);tp=s.light('top',(5.,.7),1);s.aim(tp,(0,1.2,3.6),(0,-.2,0));wk=s.light('back',(.7,3.6),1);s.aim(wk,(4.6,-1.2,.6),(0,.4,0));sh=s.light('sheen',(1.5,2.2),1);s.aim(sh,(-5.2,-2.6,.2),(0,.9,0))
    Q=Quaternion((0,0,1),rad(YAW1))   # studio turns with the camera so the cut from 'hero' is invisible
    for q in (k,r,l,f):q.location=Q@q.location;q.rotation_quaternion=Q@q.rotation_quaternion
    order=list(X)
    def upd(n):
        z=1-smooth((n-808)/24)**1.6 if n>808 else 1;b=out((n-600)/70,4)*(1-smooth((n-806)/26));w=(n-600)/240
        k.data.energy=lerp(420,250,b);r.data.energy=lerp(230,90,b);l.data.energy=lerp(110,60,b);f.data.energy=lerp(14,10,b);tp.data.energy=150*b;wk.data.energy=170*b;sh.data.energy=170*b
        for i,m in enumerate(order):
            q=spring((n-600)/60-.012*abs(i-3),.60,11.5)*z*(1+.05*cl((n-630)/180));P[m].location=(0,X[m]*q,0);P[m].rotation_euler=(0,0,0)
        e=P['eye'];g=out((n-606)/60,3)*z;e.rotation_euler=(rad(10*g),0,rad(30*g));e.location=Vector((-.1*g,X['eye']*q*1.0,.10*g))
        yaw=lerp(YAW1,54+8*w,b);d=lerp(10.6,15.2-.6*w,b);el=lerp(0,9,b);at=Vector((0,lerp(0,-.14,b),lerp(0,-.24,b)));p=Vector((math.sin(rad(yaw))*math.cos(rad(el)),-math.cos(rad(yaw))*math.cos(rad(el)),math.sin(rad(el))))*d
        s.aim(c,at+p,at);c.data.dof.focus_distance=d-.35
    return upd
LX=(-2.05,-.28,1.5);LSC=((1,1,1),(-.95,.95,.93),(.90,.92,.96));LYAW=(-14,-62,150)
@shot('lineup',840,1140,[(1012,1082,1),(1082,1108,2),(1108,1140,4)])
def _lineup(s,topple=None):
    """three finishes upright on black lacquer; pose of the last one comes from topple.py"""
    import build,topple as T
    pose=T.poses();c=s.camera(85,2.6,16);s.aim(c,(0,-18.8,1.60),(0,0,1.36));c.data.dof.focus_distance=18.2
    fl=s.N('floor');fl.b.inputs['Base Color'].default_value=(.004,.004,.005,1);fl.b.inputs['Roughness'].default_value=.16;fl.b.inputs['Specular IOR Level'].default_value=.42
    bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(fl.m);bpy.context.object.name='floor'
    O=[];G=[]
    for i in range(3):
        o=s.load('whole',[s.skin(i)]);o.name=f'p{i}';x=LX[i];O.append(o)
        k=s.light(f'k{i}',(1.2,2.6),(92,92,150)[i],(1,.96,.90));s.aim(k,(x-2.6,-2.6,3.6),(x,0,1));r=s.light(f'r{i}',(.35,2.8),62,(.95,.97,1));s.aim(r,(x+2.0,1.9,1.7),(x,0,1));l=s.light(f'l{i}',(.35,2.8),30,(.95,.97,1));s.aim(l,(x-1.9,2.1,1.6),(x,0,1));G.append((k,r,l))
    kb=s.light('k3',(1.6,1.6),75,(1,.96,.90));s.aim(kb,(LX[2]+.9,-2.6,3.4),(LX[2]+1.7,0,.5));G[2]+=(kb,)
    s.GROUPS=G
    col=bpy.data.collections.new('lit')   # studio lights only light the potatoes, so the floor stays clean black and mirrors them
    for o in O:col.objects.link(o)
    for g in G:
        for l in g:l.light_linking.receiver_collection=col
    def upd(n):
        for i,o in enumerate(O):
            (x,z,a)=pose(i,n);o.rotation_mode='QUATERNION';o.scale=LSC[i];o.location=(LX[i]+x,0,z);o.rotation_quaternion=Euler((0,a,0)).to_quaternion()@Euler((0,0,rad(LYAW[i]))).to_quaternion()
    return upd
def run(name,frames=None,res=1.,spp=8,outd=None,track=False):
    import scene as s
    fn,f0,f1,ev=SHOT[name];s.reset(int(1920*res),int(1080*res),spp);upd=fn(s);C=s.C;C.frame_start=f0-1;C.frame_end=f1+1
    import bpy
    cam=C.camera;L=[o for o in C.objects if o.type=='LIGHT'];M=[o for o in C.objects if o.type=='MESH']
    for n in range(f0-1,f1+2):
        upd(n)
        for o in C.objects:
            o.keyframe_insert('location',frame=n);o.keyframe_insert('rotation_quaternion' if o.rotation_mode=='QUATERNION' else 'rotation_euler',frame=n)
        for o in L:o.data.keyframe_insert('energy',frame=n)
        if cam.data.dof.use_dof:cam.data.dof.keyframe_insert('focus_distance',frame=n);cam.data.dof.keyframe_insert('aperture_fstop',frame=n)
    bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
    C.render.use_motion_blur=True
    if track:
        import json;from bpy_extras.object_utils import world_to_camera_view as W;D={};V={}
        for n in range(f0,f1):
            C.frame_set(n);D[n]={o.name:[[v.x*1920,(1-v.y)*1080] for v in [W(C,cam,o.matrix_world@Vector(q)) for q in ((0,0,0),(0,-.3,-1.0),(0,-.3,1.0))]] for o in M}
            if 'eye' in D[n]:
                import build;e=np.array(s.S['object']['eyes'][0][:3]);e=e/np.linalg.norm(e)*.6;v=W(C,cam,bpy.data.objects['eye'].matrix_world@Vector(e));D[n]['eye']=[[v.x*1920,(1-v.y)*1080]]*3
                v=W(C,cam,bpy.data.objects['core'].matrix_world@Vector((0,0,-.45)));D[n]['core'][1]=[v.x*1920,(1-v.y)*1080]
            for k in ('skin_front','flesh_back'):   # lowest visible point of the part, for the label line
                if k not in D[n]:continue
                o=bpy.data.objects[k]
                if k not in V:q=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',q);V[k]=np.c_[q.reshape(-1,3)[::53],np.ones(len(q.reshape(-1,3)[::53]))]
                m=np.array(cam.matrix_world.inverted()@o.matrix_world);c=V[k]@m.T;f=cam.data.lens/36;y=540-c[:,1]/-c[:,2]*f*1920;x=960+c[:,0]/-c[:,2]*f*1920;j=y>y.max()-5;D[n][k]=[[float(x[j].mean()),float(y.max())]]*3
        json.dump(D,open(f'{s.R}/work/track_{name}.json','w'));return
    outd=outd or f'{s.R}/work/fr/{name}';os.makedirs(outd,exist_ok=True)
    if frames is None:frames=[n for a,b,k in ev for n in range(a,b,k)]+[f1-1]
    if name=='lineup' and not os.path.exists(f'{s.R}/work/fr/lineup_g/2.exr') and res==1:
        os.makedirs(f'{s.R}/work/fr/lineup_g',exist_ok=True);C.cycles.samples=32
        for i in range(3):
            for j,g in enumerate(s.GROUPS):
                for l in g:l.hide_render=i!=j
            s.shoot(f'{s.R}/work/fr/lineup_g/{i:04d}.exr',900);print('TIME group',i,flush=True)
        for g in s.GROUPS:
            for l in g:l.hide_render=False
        C.cycles.samples=12
    if name=='lineup' and res==1:C.render.use_border=True;C.render.border_min_x=.56;C.render.border_max_x=1;C.render.border_min_y=0;C.render.border_max_y=.72
    for n in dict.fromkeys(frames):
        p=f'{outd}/{n:04d}.exr'
        if os.path.exists(p) and not os.environ.get('FORCE'):continue
        t=time.time();s.shoot(f'{outd}/tmp.exr',n);os.replace(f'{outd}/tmp.exr',p);print('TIME',name,n,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('shot');a.add_argument('--frames');a.add_argument('--res',type=float,default=1);a.add_argument('--spp',type=int,default=8);a.add_argument('--out');a.add_argument('--track',action='store_true');a=a.parse_args()
    run(a.shot,[int(x) for x in a.frames.split(',')] if a.frames else None,a.res,a.spp,a.out,a.track)
