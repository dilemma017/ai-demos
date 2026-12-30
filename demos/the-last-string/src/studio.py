"""Small offscreen HDR rasterizer. Depth shadows, dielectrics, thin lens,
temporal shutter integration."""
from pathlib import Path
import numpy as np
from botany import *
import glcore as g
import ctypes as C
assert 'NVIDIA' in g.renderer, 'Hardware renderer unavailable'
from glcore import U,I,F,P
src=Path(__file__).parent
DEPTH=0x0B71;DEPTHBIT=0x100
Detach=g.get('DeleteBuffers',None,I,P)
Divisor=g.get('VertexAttribDivisor',None,U,U)
RenderMany=g.get('DrawElementsInstanced',None,U,I,U,P,I)
Blit=g.get('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)
DepthWrite=g.get('DepthMask',None,C.c_ubyte)
Texture3D=g.get('TexImage3D',None,U,I,I,I,I,I,I,U,U,P)
# Geometry is shared by all copies of the part, including the ten segments.
class Mesh:
    def __init__(self,geo):
        self.obj=g.Batch(geo[1]); self.obj.send(geo[0])
        self.ins=g.gen(g.GenBuf)
        g.BindBuf(g.ARRAY,self.ins)
        for k in range(4):
            g.EnAttrib(3+k);g.Attrib(3+k,4,g.FLOAT,0,64,P(k*16));Divisor(3+k,1)
    def instances(self,d):
        a=np.ascontiguousarray(d,dtype='f').reshape(-1,16);self.num=len(a)
        g.BindVa(self.obj.vao)
        g.BindBuf(g.ARRAY,self.ins);g.Buffer(g.ARRAY,a.nbytes,a.ctypes.data,0x88E0)
    def draw(self):
        g.BindVa(self.obj.vao)
        RenderMany(g.TRI,self.obj.count,0x1405,None,self.num)
class DepthTarget(g.Target):
    def __init__(self,w,h,format=0x881A):
        super().__init__(w,h,format,format==0x881A)
        self.z=g.gen(g.GenTextures);g.unit(0,self.z)
        g.Param(g.TEX,0x2801,0x2601);g.Param(g.TEX,0x2800,0x2601)
        g.Param(g.TEX,0x2802,0x812F);g.Param(g.TEX,0x2803,0x812F)
        g.TexImage(g.TEX,0,0x81A6,w,h,0,0x1902,g.FLOAT,None)
        g.Attach(g.FBO,0x8D00,g.TEX,self.z,0)
        assert g.Status(g.FBO)==0x8CD5
    def clear(self):
        self.bind()
        g.ClearColor(0,0,0,0);g.Clear(DEPTHBIT|g.COLOR)
def noisevolume():
    tex=g.gen(g.GenTextures); target=0x806F
    g.Active(0x84C0+4);g.Bind(target,tex)
    for k in [0x2802,0x2803,0x8072]:g.Param(target,k,0x2901)
    g.Param(target,0x2801,0x2703);g.Param(target,0x2800,0x2601)
    a=np.random.default_rng(905).integers(0,256,(64,64,64,4),dtype='u1')
    Texture3D(target,0,0x8058,64,64,64,0,g.RGBA,g.BYTE,a.ctypes.data)
    g.Mipmap(target)
    return tex

def one(p=ZERO,R=ID,seed=0.,aux=0.,h=0.,k=0.):
    return np.array([*p,seed,*R[:,0],aux,*R[:,1],h,*R[:,2],k],dtype='f')
def many(p,rad,seed,aux=0.,h=0.,k=0.):
    a=np.zeros((len(p),16),'f')
    a[:,:3]=p;a[:,3]=seed
    a[:,4]=a[:,9]=a[:,14]=rad
    a[:,7]=aux;a[:,11]=h;a[:,15]=k
    return a
def read(name):return (src/name).read_text(encoding='utf-8')
def program(fs,vs=None,define=''):
    common=define+'\n'+read('base.glsl')+'\n'
    if fs in ('sky.frag','water.frag'):common+=read('space.glsl')+'\n'
    return g.Program(common+read(fs), common+read(vs) if vs else g.FULL)
class Studio:
    def __init__(self,width,high=False):
        self.w=width;self.h=height=width*9//16
        self.noise=noisevolume()
        self.solids=DepthTarget(width,height)
        self.wet=DepthTarget(width,height)
        size=3072 if high else 1792
        self.shadows=DepthTarget(size,size,0x8229)
        self.iris=g.Target(width,height,0x881A,True)
        self.out=g.Target(width,height)
        self.background=program('sky.frag')
        self.shadow=g.Program('out vec4 col;void main(){col=vec4(0.);}',read('base.glsl')+'\n#define DEPTHONLY\n'+read('object.vert'))
        self.shade=program('object.frag','object.vert')
        self.water=program('water.frag','water.vert')
        self.ice=program('ice.frag','object.vert')
        self.lens=program('lens.frag',define='#define TAPS '+('32' if high else '18'))
        self.grade=program('grade.frag')
        self.mesh={}
        self.high=high
        g.check('start')
    def begin(self,time,eye=(0,0,5),look=(0,0,0),roll=0.,slope=.336,focus=4,iris=.022,farblur=.014,light=(-.62,.73,.47),shadeCenter=ZERO,field=3.45,universe=0.,sun=(.25,.25),strength=0.,skyShift=0.,mist=0.,expo=1.,burst=0.):
        self.objects={}
        self.droplets=[]
        self.t=time
        back=unit(A(eye)-A(look));right=unit(np.cross(V(0,1,0),back));up=np.cross(back,right)
        right,up=right*c(roll)+up*s(roll),-right*s(roll)+up*c(roll)
        L=unit(A(light));lx=unit(np.cross(V(0,1,0),L));ly=np.cross(L,lx)
        self.uniforms=dict(sec=float(time),eye=tuple(eye),axisX=tuple(right),axisY=tuple(up),axisZ=tuple(back),slope=float(slope),focal=float(focus),aperture=float(iris),farblur=float(farblur),key=tuple(L),lx=tuple(lx),ly=tuple(ly),shadowOrigin=tuple(shadeCenter),area=float(field),outer=float(universe),sunxy=tuple(sun),fire=float(strength),shift=float(skyShift),mist=float(mist),expo=float(expo),burst=float(burst),size=(self.w,self.h),rngTex=4,shadowTex=2,plate=0,px=1./self.shadows.w)
    def add(self,name,factory,kind,inst,dynamic=False,water=False):
        if name not in self.mesh:
            self.mesh[name]=Mesh(factory())
        elif dynamic:
            arr,idx=factory()
            if len(idx)!=self.mesh[name].obj.count:raise AssertionError(name)
            self.mesh[name].obj.send(arr)
        m=self.mesh[name]
        m.instances(inst)
        if water:self.droplets.append((m,kind))
        else:self.objects[name]=(m,kind)
    def render(self,jitter,weight):
        u=self.uniforms
        u['jitter']=tuple(jitter)
        g.Disable(g.BLEND)
        g.Enable(DEPTH)
        self.shadows.clear()
        self.shadow.use(**u)
        for obj,k in self.objects.values():obj.draw()
        self.solids.clear()
        g.Disable(DEPTH)
        g.unit(2,self.shadows.z)
        self.background.use(**u);self.background.screen()
        g.Enable(DEPTH)
        self.shade.use(**u)
        for obj,k in self.objects.values():
            self.shade.set('kind',k);obj.draw()
        solid=self.solids
        if self.droplets:
            self.wet.bind();g.SetFBO(0x8CA8,self.solids.fbo)
            Blit(0,0,self.w,self.h,0,0,self.w,self.h,DEPTHBIT|g.COLOR,0x2600)
            self.wet.bind()
            g.unit(0,self.solids.tex)
            for obj,k in self.droplets:
                shader=self.ice if k==7 else self.water
                shader.use(**u)
                shader.set('kind',k);obj.draw()
            solid=self.wet
        g.Disable(DEPTH)
        self.iris.bind()
        g.mip(solid.tex)
        self.lens.use(**u,weight=weight)
        g.Enable(g.BLEND);g.Blend(1,1);self.lens.screen();g.Disable(g.BLEND)
        g.check('expose')
    def frame(self,scene,time,samples=1,shutter=.38):
        # Rotated subpixel pattern with stratified, centred shutter times. No previous frame feedback.
        self.iris.bind(True)
        for i in range(samples):
            t=(time+((i+.5)/samples-.5)*shutter/60)%24.
            ang=i*2.39996323+.35
            radius=0. if samples==1 else sqrt((i+.5)/samples)*.63
            subpixel=(radius*c(ang),radius*s(ang))
            if 7.786<t<7.961:
                # Match the tunnel opening to the membranes through the finite shutter.
                from acts import peel
                from macro import macro
                q=sm(7.786,7.961,t)
                peel(self,t);self.render(subpixel,(1.-q)/samples)
                macro(self,t);self.render(subpixel,q/samples)
            else:
                scene(self,t)
                self.render(subpixel,1./samples)
        g.mip(self.iris.tex)
        self.out.bind()
        self.grade.use(plate=0,size=(self.w,self.h),sec=float(time))
        self.grade.screen()
        g.check('final')
        return self.out.rgb()
