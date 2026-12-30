"""Minimal Windows OpenGL 3.3 off-screen context for the film renderer.
Uses the installed display driver. No network, plug-ins or third party bindings.
"""
import ctypes as C
from ctypes import c_int as I, c_uint as U, c_void_p as P, c_float as F, c_char_p as Str, c_ssize_t as S
import sys, atexit
import numpy as np
from pathlib import Path
from PIL import Image
BASE=Path(__file__).resolve().parents[1]
def api(lib,name,restype,*args):
    f=getattr(lib,name)
    f.argtypes=args
    f.restype=restype
    return f
win=C.WinDLL('user32')
gdi=C.WinDLL('gdi32')
gl=C.WinDLL('opengl32')
class PFD(C.Structure):
    _fields_=[('size',C.c_ushort),('version',C.c_ushort),('flags',U),
              ('pixel',C.c_ubyte),('color',C.c_ubyte),('channels',C.c_ubyte*13),
              ('depth',C.c_ubyte),('stencil',C.c_ubyte),('aux',C.c_ubyte),
              ('layer',C.c_ubyte),('reserved',C.c_ubyte),('masks',U*3)]
# Define aliases for the native Windows pixel format descriptor.
# The hidden window has no visible surface. Only FBOs are rendered.
handle=api(win,'CreateWindowExW',P,U,C.c_wchar_p,C.c_wchar_p,U,I,I,I,I,P,P,P,P)(0,'STATIC','The Last String / Offscreen',0x80000000,0,0,16,16,None,None,None,None)
assert handle, 'No offscreen window'
dc=api(win,'GetDC',P,P)(handle)
p=PFD()
p.size=C.sizeof(p);p.version=1;p.flags=4|32|1;p.color=32;p.depth=24
pf=api(gdi,'ChoosePixelFormat',I,P,P)(dc,C.byref(p))
assert pf and api(gdi,'SetPixelFormat',I,P,I,P)(dc,pf,C.byref(p))
ctx=api(gl,'wglCreateContext',P,P)(dc)
make_current=api(gl,'wglMakeCurrent',I,P,P)
assert ctx and make_current(dc,ctx)
@atexit.register
def close_window():
    make_current(None,None)
    api(gl,'wglDeleteContext',I,P)(ctx)
    api(win,'ReleaseDC',I,P,P)(handle,dc)
    api(win,'DestroyWindow',I,P)(handle)
proc=api(gl,'wglGetProcAddress',P,Str)
def get(name,restype,*a):
    name='gl'+name
    if hasattr(gl,name):return api(gl,name,restype,*a)
    address=proc(name.encode())
    if not address:raise RuntimeError('OpenGL entry not found: '+name)
    return C.WINFUNCTYPE(restype,*a)(address)
glstr=get('GetString',Str,U)
renderer=glstr(0x1F01).decode()
print('GPU',renderer,glstr(0x1F02).decode(),flush=True)
GenTextures=get('GenTextures',None,I,P)
Bind=get('BindTexture',None,U,U)
Active=get('ActiveTexture',None,U)
Param=get('TexParameteri',None,U,U,I)
TexImage=get('TexImage2D',None,U,I,I,I,I,I,U,U,P)
Mipmap=get('GenerateMipmap',None,U)
GenFBO=get('GenFramebuffers',None,I,P)
SetFBO=get('BindFramebuffer',None,U,U)
Attach=get('FramebufferTexture2D',None,U,U,U,U,I)
Status=get('CheckFramebufferStatus',U,U)
View=get('Viewport',None,I,I,I,I)
Read=get('ReadPixels',None,I,I,I,I,U,U,P)
PixelStore=get('PixelStorei',None,U,I)
Finish=get('Finish',None)
Error=get('GetError',U)
ClearColor=get('ClearColor',None,F,F,F,F)
Clear=get('Clear',None,U)
Enable=get('Enable',None,U)
Disable=get('Disable',None,U)
Blend=get('BlendFunc',None,U,U)
BlendSeparate=get('BlendFuncSeparate',None,U,U,U,U)
GenVa=get('GenVertexArrays',None,I,P)
BindVa=get('BindVertexArray',None,U)
GenBuf=get('GenBuffers',None,I,P)
BindBuf=get('BindBuffer',None,U,U)
Buffer=get('BufferData',None,U,S,P,U)
Attrib=get('VertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)
EnAttrib=get('EnableVertexAttribArray',None,U)
Draw=get('DrawArrays',None,U,I,I)
Indexed=get('DrawElements',None,U,I,U,P)
NewShader=get('CreateShader',U,U)
Source=get('ShaderSource',None,U,I,P,P)
Compile=get('CompileShader',None,U)
GetInfo=get('GetShaderiv',None,U,U,P)
GetLog=get('GetShaderInfoLog',None,U,I,P,P)
NewProgram=get('CreateProgram',U)
AddShader=get('AttachShader',None,U,U)
Link=get('LinkProgram',None,U)
GetStatus=get('GetProgramiv',None,U,U,P)
ProgramLog=get('GetProgramInfoLog',None,U,I,P,P)
Use=get('UseProgram',None,U)
Uniform=get('GetUniformLocation',I,U,Str)
Int=get('Uniform1i',None,I,I)
Float=get('Uniform1f',None,I,F)
Pair=get('Uniform2f',None,I,F,F)
Triple=get('Uniform3f',None,I,F,F,F)
TEX=0x0DE1; FBO=0x8D40; BYTE=0x1401;RGBA=0x1908; RGB=0x1907
ARRAY=0x8892; ELEMENT=0x8893;FLOAT=0x1406;BLEND=0x0BE2
TRI=4; SOURCEALPHA=0x0302; REV=0x0303; COLOR=0x4000
def gen(func):
    v=U();func(1,C.byref(v));return v.value
def check(label):
    fault=Error()
    if fault: raise ValueError(label+' GL error '+hex(fault))
def unit(i,tex):
    Active(0x84C0+i)
    Bind(TEX,tex)
def mip(tex):
    unit(0,tex);Mipmap(TEX)
PixelStore(0x0CF5,1)
PixelStore(0x0D05,1)
Disable(0x0BD0)
blank=gen(GenVa)
BindVa(blank)

class Target:
    def __init__(self,w=1920,h=1080,internal=0x8058,levels=False):
        self.w,self.h=w,h
        self.tex=make_texture(w,h,None,internal,levels)
        self.fbo=gen(GenFBO)
        self.bind()
        Attach(FBO,0x8CE0,TEX,self.tex,0)
        assert Status(FBO)==0x8CD5
    def bind(self,zero=False):
        SetFBO(FBO,self.fbo)
        View(0,0,self.w,self.h)
        if zero:ClearColor(0,0,0,0);Clear(COLOR)
    def rgb(self):
        self.bind()
        a=np.empty((self.h,self.w,3),dtype='u1')
        Read(0,0,self.w,self.h,RGB,BYTE,a.ctypes.data)
        check('readback')
        return a
def make_texture(w,h,pointer,internal=0x8058,levels=True):
    k=gen(GenTextures)
    unit(0,k)
    Param(TEX,0x2801,0x2703 if levels else 0x2601)
    Param(TEX,0x2800,0x2601)
    Param(TEX,0x2802,0x812F);Param(TEX,0x2803,0x812F)
    TexImage(TEX,0,internal,w,h,0,RGBA,BYTE,pointer)
    if levels:Mipmap(TEX)
    check('texture')
    return k
def shader(code,kind):
    sid=NewShader(kind)
    s=Str(('#version 330 core\n'+code).encode())
    Source(sid,1,C.byref(s),None);Compile(sid)
    status=I()
    GetInfo(sid,0x8B81,C.byref(status))
    if status.value==0:
        msg=C.create_string_buffer(4096)
        GetLog(sid,4096,None,msg)
        raise ValueError(msg.value.decode())
    return sid
FULL="""out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""
class Program:
    def __init__(self,frag,vert=FULL):
        self.p=NewProgram()
        AddShader(self.p,shader(vert,0x8B31));AddShader(self.p,shader(frag,0x8B30))
        Link(self.p)
        flag=I()
        GetStatus(self.p,0x8B82,C.byref(flag))
        if not flag.value:
            msg=C.create_string_buffer(4096);ProgramLog(self.p,4096,None,msg)
            raise ValueError(msg.value.decode())
        self.loc={}
    def use(self,**params):
        Use(self.p)
        for k,v in params.items():self.set(k,v)
    def set(self,k,v):
        if k not in self.loc:self.loc[k]=Uniform(self.p,k.encode())
        i=self.loc[k]
        if i<0:return
        if isinstance(v,int):Int(i,v)
        elif isinstance(v,tuple):
            (Pair if len(v)==2 else Triple)(i,*v)
        else:Float(i,float(v))
    def screen(self):
        BindVa(blank);Draw(TRI,0,3)
class Batch:
    def __init__(self,indices,attrs=(3,3,2)):
        self.vao=gen(GenVa);BindVa(self.vao)
        self.buf=gen(GenBuf);self.idx=gen(GenBuf)
        BindBuf(ARRAY,self.buf);BindBuf(ELEMENT,self.idx)
        i=np.ascontiguousarray(indices,dtype='u4')
        Buffer(ELEMENT,i.nbytes,i.ctypes.data,0x88E4)
        self.count=i.size
        off=0
        for j,k in enumerate(attrs):
            EnAttrib(j);Attrib(j,k,FLOAT,0,sum(attrs)*4,P(off*4))
            off+=k
        check('vao')
    def send(self,data):
        d=np.ascontiguousarray(data,dtype='f')
        BindVa(self.vao)
        BindBuf(ARRAY,self.buf);Buffer(ARRAY,d.nbytes,d.ctypes.data,0x88E0)
    def draw(self):
        BindVa(self.vao)
        Indexed(TRI,self.count,0x1405,None)
