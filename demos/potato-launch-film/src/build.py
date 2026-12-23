"""settings.json -> textures + layer meshes in work/. Run: python3 src/build.py [tex|mesh|all] [texscale]"""
import ctypes, json, sys, os, numpy as np, cv2, time
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S=json.load(open(f'{R}/settings.json')); O=S['object']; L=S['layers']
F=ctypes.c_float
class P(ctypes.Structure):
    _fields_=[(k,F) for k in ('a','b','c','lump','power')]+[('seed',ctypes.c_int),('neyes',ctypes.c_int),('eye',(F*6)*32),('col',(F*3)*8)]+[(k,F) for k in ('net','lent','soil','rough','scab','blushAmt','fine')]
lib=ctypes.CDLL(f'{R}/work/potato.so')
lin=lambda h:[(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5))]
def params(f):
    p=P(O['half_width'],O['half_depth'],O['half_height'],O['lumpiness'],O['squareness'],O['seed'],len(O['eyes']))
    for i,e in enumerate(O['eyes']):
        d=np.array(e[:3]);d=d/np.linalg.norm(d)
        for k,v in enumerate([*d,*e[3:]]):p.eye[i][k]=v
    for i,k in enumerate(['light','dark','russet','lenticel','soil','blush','scar','bud']):
        for j,v in enumerate(lin(f['colors'][k])):p.col[i][j]=v
    p.net,p.lent,p.soil,p.rough,p.scab,p.blushAmt,p.fine=f['net'],f['lenticels'],f['soil'],f['rough'],f['scab'],f['blush'],f['fine'];return p
P0=params(S['finishes'][0]); fp=lambda a:a.ctypes.data_as(ctypes.POINTER(F))
def rad(d,eyes=1):
    d=np.ascontiguousarray(d.reshape(-1,3),np.float32);o=np.empty(len(d),np.float32);lib.radius(ctypes.byref(P0),fp(d),len(d),eyes,fp(o));return o
def tex(scale=1.,only=None):
    for i,f in enumerate(S["finishes"]):
        if only and i not in only:continue
        W,H=[int(v*scale*(1 if i==0 else .5)) for v in O['texture_size']]; h=np.empty((H,W),np.uint16);c=np.empty((H,W,4),np.uint8);t=time.time()
        p=params(f);lib.texture(ctypes.byref(p),W,H,h.ctypes.data_as(ctypes.c_void_p),c.ctypes.data_as(ctypes.c_void_p))
        q=[cv2.IMWRITE_PNG_COMPRESSION,1]
        cv2.imwrite(f'{R}/work/h{i}.png',h,q);cv2.imwrite(f'{R}/work/c{i}.png',cv2.cvtColor(c[:,:,:3],cv2.COLOR_RGB2BGR),q);cv2.imwrite(f'{R}/work/r{i}.png',cv2.resize(c[:,:,3],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),q);print(f['name'],W,H,round(time.time()-t,1),'s',flush=True)
def disc(n): # concentric square->disc map, returns rho,phi grids
    a=np.linspace(-1,1,n);x,y=np.meshgrid(a,a);r=np.where(abs(x)>abs(y),x,y);xx=np.where(x==0,1e-9,x);yy=np.where(y==0,1e-9,y)
    ph=np.where(abs(x)>abs(y),np.pi/4*y/xx,np.pi/2-np.pi/4*x/yy);ph=np.where(r<0,ph+np.pi,ph);return abs(r),ph
def hemi(n,front=True):
    r,ph=disc(n);th=r*np.pi/2;s=-1 if front else 1
    return np.stack([np.sin(th)*np.cos(ph),s*np.cos(th),np.sin(th)*np.sin(ph)],-1).astype(np.float32)
def quads(n,m=None,wrap=False,off=0):
    m=m or n;i=np.arange(n*m).reshape(n,m)
    if wrap:i=np.concatenate([i,i[:,:1]],1)
    return np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)+off
class M: # mesh collector: verts, quads, material index, 'q' = depth value for flesh colour
    def __init__(s):s.v=[];s.f=[];s.m=[];s.q=[];s.n=0
    def add(s,v,f,mat,q=1.,flip=False):
        v=np.asarray(v,np.float32).reshape(-1,3);s.v.append(v);f=np.asarray(f);s.f.append((f[:,::-1] if flip else f)+s.n);s.m.append(np.full(len(f),mat,np.int32))
        s.q.append(np.broadcast_to(np.asarray(q,np.float32).ravel(),len(v)));s.n+=len(v)
    def save(s,name):
        v=np.concatenate(s.v);f=np.concatenate(s.f);used=np.unique(f);re=np.full(len(v),-1,np.int64);re[used]=np.arange(len(used))
        np.savez(f'{R}/work/{name}.npz',v=v[used],f=re[f].astype(np.int32),m=np.concatenate(s.m),q=np.concatenate(s.q)[used]);print(name,len(used),len(f),flush=True)
def smooth_inner(d):return rad(d,0)  # layers under the skin ignore the eyes
E=np.array(O['eyes'][0][:3]);E=E/np.linalg.norm(E);UU=np.cross([0,0,1],E);UU/=np.linalg.norm(UU);VV=np.cross(E,UU);RC=L['eye_module_radius'];T=L['skin_thickness']
SK,IN,FL,CO=0,1,2,3
def r_in(d):return np.minimum(rad(d,1),smooth_inner(d)*1.02)-T
def on_cyl(rho,ph,rf): # surface point at cylinder coords around the eye axis
    base=(UU*np.cos(ph)[...,None]+VV*np.sin(ph)[...,None])*rho[...,None];h=np.full(rho.shape,.5)
    for _ in range(14):
        p=base+E*h[...,None];l=np.linalg.norm(p,axis=-1);h=h+(rf(p/l[...,None]).reshape(rho.shape)-l)*.9
    return base+E*h[...,None]
PH=np.linspace(0,2*np.pi,512,endpoint=False)
def holed(d,rf): # grid of dirs with a circular hole snapped to the module cylinder
    n=d.shape[0];p=d*rf(d).reshape(n,n)[...,None];ax=p@E;perp=p-ax[...,None]*E;rr=np.linalg.norm(perp,axis=-1);ins=(rr<RC)&(ax>0)
    out=~ins;k=cv2.dilate(out.astype(np.uint8),np.ones((3,3)))>0;snap=ins&k;ph=np.arctan2(perp@VV,perp@UU)[snap];p[snap]=on_cyl(np.full(ph.shape,RC),ph,rf)
    q=quads(n);keep=out.reshape(-1)[q].any(1);return p,q[keep]
def strip(a,b):return np.stack([a,b]),quads(2,len(a),True)
def rim(n):t=np.linspace(0,2*np.pi,4*(n-1),endpoint=False);return np.stack([np.cos(t),0*t,np.sin(t)],-1).astype(np.float32)
def eq_core(t):return smooth_inner(t)*L['core_scale']*(1+.05*np.cos(5*np.arctan2(t[...,2],t[...,0])+.6).ravel()+.03*np.cos(3*np.arctan2(t[...,2],t[...,0])).ravel())
def r_core(d):
    a=np.arctan2(d[...,2],d[...,0]).ravel();w=(1-d[...,1].ravel()**2);return smooth_inner(d)*L['core_scale']*(1+w*(.05*np.cos(5*a+.6)+.03*np.cos(3*a)))
def mesh():
    n=820
    whole=M()
    for fr in (1,0):
        d=hemi(n,fr);whole.add(d*rad(d).reshape(n,n,1),quads(n),SK,1.,flip=not fr)
    whole.save('whole')
    for name,fr in (('skin_front',1),('skin_back',0)):
        m=M();d=hemi(n,fr);e=rim(n)
        if fr:
            p,q=holed(d,lambda x:rad(x));m.add(p,q,SK);p2,q2=holed(d,r_in);m.add(p2,q2,IN,flip=True)
            a=on_cyl(np.full(512,RC),PH,lambda x:rad(x));b=on_cyl(np.full(512,RC),PH,r_in);m.add(*strip(a,b),IN)
        else:
            m.add(d*rad(d).reshape(n,n,1),quads(n),SK,flip=True);dd=hemi(n//2,fr);m.add(dd*r_in(dd).reshape(n//2,n//2,1),quads(n//2),IN)
        m.add(*strip(e*rad(e)[:,None],e*r_in(e)[:,None]),IN);m.save(name)
    g=.004
    for name,fr in (('flesh_front',1),('flesh_back',0)):
        k=500;m=M();d=hemi(k,fr);rf=lambda x:r_in(x)-g
        if fr:
            p,q=holed(d,rf);m.add(p,q,FL,.99);a=on_cyl(np.full(512,RC),PH,rf);D=np.linspace(0,1,40)[:,None,None];w=a[None]-E*D*(L['eye_module_depth']+.01);m.add(w,quads(40,512,True),FL,.9-.25*np.broadcast_to(D[...,0],(40,512)))
            c=w[-1].mean(0);s=np.linspace(1,0,12)[:,None,None];m.add(c+(w[-1][None]-c)*s,quads(12,512,True),FL,.64)
        else:m.add(d*rf(d).reshape(k,k,1),quads(k),FL,.99,flip=True)
        t=np.linspace(0,2*np.pi,1600,endpoint=False);e=np.stack([np.cos(t),0*t,np.sin(t)],-1).astype(np.float32);ro=rf(e);ri=r_core(e)+.006
        s=np.linspace(0,1,420)[:,None];rr=ri*(1-s)+ro*s;bev=.010*np.exp(-(1-s)*ro/.012);y=(-1 if fr else 1)*bev
        v=e[None]*rr[...,None];v[...,1]+=y;m.add(v,quads(420,1600,True),FL,rr/ro,flip=bool(fr))
        d=hemi(260,fr);m.add(d*(r_core(d)+.006).reshape(260,260,1),quads(260),FL,.47,flip=bool(fr));m.save(name)
    m=M()
    for fr in (1,0):d=hemi(420,fr);m.add(d*r_core(d).reshape(420,420,1),quads(420),CO,.3,flip=not fr)
    m.save('core')
    m=M();rh,ph=disc(420);rr=RC-.004;top=on_cyl(rh*rr,ph,lambda x:rad(x));m.add(top,quads(420),SK)
    a=on_cyl(np.full(512,rr),PH,lambda x:rad(x));b=on_cyl(np.full(512,rr),PH,r_in);s=np.linspace(0,1,8)[:,None,None];m.add(a+(b-a)*s,quads(8,512,True),IN)
    D=np.linspace(0,1,60)[:,None,None];w=b[None]-E*D*(L['eye_module_depth']-T);m.add(w,quads(60,512,True),FL,.98-.35*np.broadcast_to(D[...,0],(60,512)))
    c=w[-1].mean(0);s=np.linspace(1,0,60)[:,None,None];m.add(c+(w[-1][None]-c)*s,quads(60,512,True),FL,.6);m.save('eye')
if __name__=='__main__':
    w=sys.argv[1] if len(sys.argv)>1 else 'all'
    if w in('mesh','all'):mesh()
    if w in('tex','all'):tex(float(sys.argv[2]) if len(sys.argv)>2 else 1)
