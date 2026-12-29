"""Blender construction primitives. Coordinates baked into parts, rigid motion kept on the pivots."""
from motion import *
import bpy,bmesh,sys,time,os
from mathutils.geometry import tessellate_polygon
from mathutils import Matrix
from collections import defaultdict
scene=bpy.context.scene
start=time.perf_counter()
def empty(name,parent=None,p=(0,0,0),e=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    o.parent=parent;o.location=p;o.rotation_euler=e
    return o
def assign(o,p,e,s=None):
    o.location=p;o.rotation_euler=e
    if s!=None:o.scale=(s,s,s) if type(s) in (float,int) else s
def moveq(o,p,q,scale=None):
    o.rotation_mode='QUATERNION'
    o.location=p;o.rotation_quaternion=q
    if scale!=None:o.scale=(scale,scale,scale) if type(scale) in (int,float) else scale
def inactive(o):
    o.scale=(.00001,)*3;o.location=(0,0,-12)
def basis(a,b,r=V((0,0,1))):
    a=V(a);b=V(b);z=unit(b-a)
    if abs(z.dot(r))>.999:r=V((0,1,0))
    x=unit(r.cross(z));y=z.cross(x)
    return x,y,z
def section(a,b):return (V(b)-V(a)).to_track_quat('Z','Y')
def pol(r,angle,z):return V((r*cos(angle),r*sin(angle),z))
def parts_for(name):
    return [o for o in scene.objects if o.name.startswith(name)]
palette={'ivory':.78,'night':.098,'alabaster':.655,'onyx':.128,'crest':.56,'gold':.44,'copper':.28,'bronze':.175,
'steel':.69,'blued':.25,'edge':.915,'bright':.78,'cutW':.52,'cutB':.159,'fissure':.51,
'whiteTile':.517,'blackTile':.21,'walnut':.253,'walnutY':.294,'rose':.136,'lining':.109,
'wood':.225,'skin':.535,'nail':.626,'nailtip':.69,'crease':.34,'velvet':.129,'grit':.213,'void':.064,
'coal':.057,'black':.043,'room':.08,'chalk':.558,'dust':.527,'darkgold':.32,'brass':.344}
mats={}
def material(k):
    if k not in mats:
        m=bpy.data.materials.new(k)
        m.diffuse_color=(palette[k],)*3+(1.,)
        mats[k]=m
    return mats[k]
def blend(x,y,t):
    return V(x).lerp(V(y),t)
def chunks(n,m,offset=0):
    return [tuple(offset+a for a in (i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)) for i in range(m-1) for j in range(n)]
class Mesh:
    def __init__(self):
        self.v=[];self.faces=[];self.ids=[];self.ss=[];self.surfaces=[]
    def geo(self,mat,v,faces,s=False,rev=False):
        o=len(self.v)
        self.v.extend(v)
        if mat not in self.surfaces:self.surfaces.append(mat)
        slot=self.surfaces.index(mat)
        for f in faces:
            self.faces.append(tuple(k+o for k in (f[::-1] if rev else f)))
            self.ids.append(slot);self.ss.append(s)
        return self
    def merge(self,obj,loc=(0,0,0),e=(0,0,0),scale=(1,1,1)):
        m=Matrix.LocRotScale(V(loc),Euler(e).to_quaternion(),V(scale))
        ids=[]
        for k in obj.surfaces:
            if k not in self.surfaces:self.surfaces.append(k)
            ids.append(self.surfaces.index(k))
        q=len(self.v)
        self.v.extend(m@V(u) for u in obj.v);self.faces.extend(tuple(q+i for i in f) for f in obj.faces)
        self.ids.extend(ids[m] for m in obj.ids);self.ss.extend(obj.ss)
        return self
    def finish(self,name,parent=None,p=(0,0,0),e=(0,0,0),bevel=0,segments=2,weighted=False,share=None):
        d=bpy.data.meshes.new(name)
        d.from_pydata(self.v,[],self.faces);d.update()
        for k in self.surfaces:d.materials.append(material(k))
        d.polygons.foreach_set('material_index',self.ids)
        d.polygons.foreach_set('use_smooth',self.ss)
        o=bpy.data.objects.new(name,d);scene.collection.objects.link(o)
        o.location=p;o.rotation_euler=e;o.parent=parent
        if bevel:
            mod=o.modifiers.new('Edge break','BEVEL');mod.width=bevel;mod.segments=segments;mod.limit_method='ANGLE';mod.angle_limit=.49
            mod.harden_normals=True
            if weighted:
                mod=o.modifiers.new('Polished flats','WEIGHTED_NORMAL');mod.keep_sharp=True
        return o
    def revolve(self,k,prof,n=56,p=(0,0,0),s=True,phase=0,warp=None,seal=True):
        # outward-wound profile, bottom to top
        P=V(p)
        v=[]
        for i,(r,z) in enumerate(prof):
            for j in range(n):
                a=j*tau/n+phase
                v.append(P+(pol(r,a,z) if not warp else warp(r,a,z,i,j)))
        faces=chunks(n,len(prof))
        self.geo(k,v,faces,s)
        if seal:
            self.geo(k,v[:n]+v[-n:],[tuple(reversed(range(n))),tuple(range(n,2*n))])
        return self
    def torus(self,k,r,z,b,n=56,q=8,center=(0,0,0)):
        prof=[(r+b*cos(tau*i/q),z+b*sin(tau*i/q)) for i in range(q+1)]
        return self.revolve(k,prof,n,center,seal=False)
    def oval(self,k,center,size,n=16,sides=12,rot=(0,0,0),smooth=True):
        p=V(center);m=Euler(rot).to_matrix();a,b,h=size
        v=[]
        for l in range(sides+1):
            t=(l/sides-.5)*(pi-.00015)
            for i in range(n):
                u=tau*i/n
                v.append(p+m@V((a*cos(t)*cos(u),b*cos(t)*sin(u),h*sin(t))))
        return self.geo(k,v,chunks(n,sides+1),smooth)
    def tube(self,k,route,radii,n=10,smooth=True,up=(0,0,1),ell=1,caps=True):
        v=[]
        P=[V(x) for x in route]
        if isinstance(radii,(float,int)):radii=[radii]*len(P)
        ref=V(up)
        for i,p in enumerate(P):
            x,y,z=basis(P[max(i-1,0)],P[min(i+1,len(P)-1)],ref)
            ref=y
            v.extend(p+(x*cos(tau*j/n)+y*ell*sin(tau*j/n))*radii[i] for j in range(n))
        self.geo(k,v,chunks(n,len(P)),smooth)
        if caps:self.geo(k,v[:n]+v[-n:],[tuple(reversed(range(n))),tuple(range(n,2*n))])
        return self
    def rod(self,k,a,b,r,n=10,smooth=True):
        return self.tube(k,[a,b],r,n,smooth)
    def box(self,k,c,size,e=(0,0,0)):
        x,y,z=[a/2 for a in size]
        m=Euler(e).to_matrix()
        p=V(c)
        v=[p+m@V((a,b,h)) for h in (-z,z) for a,b in ((-x,-y),(x,-y),(x,y),(-x,y))]
        return self.geo(k,v,chunks(4,2)+[(3,2,1,0),(4,5,6,7)])
    def silhouette(self,k,outline,thickness,c=(0,0,0),e=(0,0,0)):
        # counterclockwise in the x,z plane
        m=Euler(e).to_matrix();p=V(c)
        if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(outline,outline[1:]+outline[:1]))<0:outline=outline[::-1]
        v=[p+m@V((x,y,z)) for y in [thickness/2,-thickness/2] for x,z in outline];n=len(outline)
        return self.geo(k,v,chunks(n,2)+[tuple(reversed(range(n))),tuple(range(n,n*2))])
    def diamond(self,k,base,rad,height,angle=0):
        p=V(base); v=[p+pol(rad,angle+tau*i/5,0) for i in range(5)]+[p+V((.15*rad,-.14*rad,height)),p+V((0,0,-rad*.61))]
        return self.geo(k,v,[(i,(i+1)%5,5) for i in range(5)]+[((i+1)%5,i,6) for i in range(5)])
def clone(src,name,p,e=(0,0,0),scale=1,parent=None):
    o=src.copy();o.name=name;scene.collection.objects.link(o);o.parent=parent;assign(o,p,e,scale)
    return o
def fastnoise(i):return (sin(7283.535*i+1045.15)*92743.3)%1.
def capsule(obj,a,b):
    v=V(b)-V(a);moveq(obj,a,v.to_track_quat('Z','Y'),(1,1,max(.001,v.length)))
def quadratic(a,b,c,n=8):
    a,b,c=map(V,(a,b,c))
    return [(1-t)**2*a+2*t*(1-t)*b+t*t*c for t in (i/n for i in range(n+1))]
def to_scene(o,v):
    p=V(v)
    while o:
        q=o.rotation_quaternion if o.rotation_mode=='QUATERNION' else o.rotation_euler.to_quaternion()
        p=o.location+q@V((p.x*o.scale.x,p.y*o.scale.y,p.z*o.scale.z))
        o=o.parent
    return p
