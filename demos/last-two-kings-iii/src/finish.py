"""Camera-space finishing. Depth-limited aerial light, photographed grain scale and world-space dust."""
from pathlib import Path
import math,os,time,json,sys,random
from impact import HITS
import numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageChops
from functools import lru_cache
from math import sin,cos,pi,sqrt,tau,exp
R=Path(__file__).resolve().parents[1]
def clamp(x):return max(0,min(1,x))
def step(t,a,b):
    x=clamp((t-a)/(b-a))
    return x*x*(3-2*x)
def sstep(x,a,b):
    z=np.clip((x-a)/(b-a),0,1)
    return z*z*(3-2*z)
def readframe(dr,n):
    return dr/(str(n).zfill(4)+'.bmp')
def vec(x):return np.array(x,np.float32)
def gray(x):
    return Image.fromarray(np.minimum(255,np.maximum(0,x+.5)).astype('u1'))
def tint(img,c):
    return Image.merge('RGB',tuple(img.point([min(255,round(a*i)) for i in range(256)]) for a in c))
def half(im,d):return im.resize((im.width//d,im.height//d),Image.Resampling.BOX)
@lru_cache(maxsize=4)
def coords(w,h):
    y,x=np.mgrid[0:h,0:w].astype(np.float32)
    return (x+.5)/w-.5,.5-(y+.5)/h
def aerial(w,h,pos,axes,lens,focus,frame,z_img):
    # March along camera rays through a slatted shaft. Signed distance limits the integral to visible air.
    W=w//5;H=h//5
    x,y=coords(W,H)
    dx=x*36./lens;dy=y*20.25/lens
    axis1,axis2,back=axes
    ax=lambda i:axis1[i]*dx+axis2[i]*dy-back[i]
    rx,ry,rz=ax(0),ax(1),ax(2)
    if z_img is not None:
        z=np.asarray(z_img.resize((W,H),Image.Resampling.BILINEAR),np.float32)*64/255
        far=np.minimum(z/np.sqrt(1+dx*dx+dy*dy),focus+9.1)
    else:
        far=focus+6.01+6*y
    near=max(0,focus-6.1)
    dl=np.clip(far-near,0,15.2)/16
    light=np.zeros_like(y)
    for k in range(16):
        t=near+dl*(k+.5)
        px=pos[0]+rx*t;py=pos[1]+ry*t;pz=pos[2]+rz*t
        # The fall of this beam matches the hard key. Two soft penumbras in the same window.
        a=px+.72*pz-.86
        b=py-.39*pz-.22
        cone=1.0/(1.+(.16*b*b+.031*a*a)**2)
        strip=(sstep(a,-3.1,-2.14)-sstep(a,1.,2.34))*(.17+.42*sstep(a,-1.03,-.74))+.77*(sstep(a,-2.61,-2.34)-sstep(a,-1.83,-1.37))
        light+=cone*strip*sstep(pz,-.3,1.8)
    lit=light*dl*(15.72 if frame<1318 else 4.38)
    haze=sstep(far-focus,-4,8)*(22.8 if frame<1318 else 7.)
    return Image.merge('RGB',tuple(gray(lit*r+haze*g).resize((w,h),Image.Resampling.BILINEAR) for r,g in [(1,.52),(.79,.734),(.519,1.)]))
@lru_cache(maxsize=1)
def motes(count=5680):
    rng=np.random.default_rng(3498)
    b=rng.random((count,8),dtype=np.float32)
    return b
def dust(w,h,L,frame,Z):
    b=motes()
    pos=vec(L['pos']);axes=vec(L['back'])
    focal=L['lens']*w/36;focus=L['focus']
    sec=frame/60
    t=sec-1.865*clamp((frame-819)/131)
    X=(b[:,0]-.5)*18
    Y=(b[:,1]-.5)*16
    Z0=(b[:,2]*8-t*(.033+.189*b[:,3]))%8-.06
    ph=b[:,6]*6.283
    X+=.21*np.cos(ph+.84*t)
    Y+=.217*np.sin(ph+.97*t)
    fil=np.sqrt(X*X+Y*Y)
    wave=sstep(frame-1.05*fil,75,96)
    delta=wave/(fil+.23)*(.51+1.84*b[:,3])*np.exp(-.32*Z0)
    X+=X*delta;Y+=Y*delta
    Z0+=np.maximum(0.,2.91*(1-(frame-109)**2/1278))*b[:,1]*b[:,3]*np.exp(-.714*Z0)
    # The falling dust is the only movement allowed after the mutual check.
    if frame>1100:
        Z0-=step(frame,1135,1244)*(.54+b[:,6]*.42)
    xyz=np.column_stack([X,Y,Z0])
    pix=(xyz-pos)@axes.T
    z=-pix[:,2]
    inv=focal/np.maximum(z,.02)
    xx=pix[:,0]*inv+w*.5; yy=h*.5-pix[:,1]*inv
    idx=(z>.2)&(xx>1)&(xx<w-1)&(yy>1)&(yy<h-1)&(Z0>.032)
    if Z is not None:
        dist=Z[yy.clip(0,h-1).astype(int),xx.clip(0,w-1).astype(int)]
        idx&=(z+.037<=dist)
    q=np.flatnonzero(idx)
    if frame>=1318:q=q[::4]
    diff=L['lens']*.001/L['fstop']
    coc=(np.abs(z[q]-focus)/focus*inv[q]*diff)*.5
    radii=(.0011+.0057*b[q,5]**4)*inv[q]
    spot=1/(1+((X[q]+.72*Z0[q]-.86)**2*.112+.065*Y[q]**2)**2)
    density=np.minimum(.829,((radii+.59)/(coc+.53))**1.25)
    bright=(.156+.84*spot)*(.32+.68*np.square(np.sin(ph[q]+sec*2.7)))*density
    bright*=(.87+.28*step(frame,1130,1192))
    sky=Image.new('L',(w,h))
    dr=ImageDraw.Draw(sky)
    for xx0,yy0,rr,j in zip(xx[q],yy[q],np.maximum(.3,radii+coc*.80),bright):
        v=int(min(218,256*j))
        if v<4:continue
        dr.ellipse((xx0-rr,yy0-rr,xx0+rr,yy0+rr),v)
    return tint(sky.filter(ImageFilter.GaussianBlur(.78*w/1920)),(1.,.809,.55))
def project(L,p,w,h):
    u=vec(L['back'])@(vec(p)-vec(L['pos']))
    dep=max(.01,-u[2]);ratio=w*L['lens']/36/dep
    return float(w*.5+u[0]*ratio),float(h*.5-u[1]*ratio),float(ratio),float(dep)
def shock(w,h,L,f,Z):
    lay=Image.new('L',(w,h));grid=ImageDraw.Draw(lay)
    if 75<=f<=103:
        # A dense annulus of disturbed chalk follows the concussion over the grain of the inlay.
        rng=random.Random(236)
        radius=.14+.422*(f-75)
        for i in range(4764):
            a=rng.uniform(-pi,pi);d=max(.11,radius-rng.expovariate(3.43))
            z=.033+.24*rng.random()**3
            x,y,r,dp=project(L,(d*cos(a),d*sin(a),z),w,h)
            if 0<x<w and 0<y<h and (Z is None or Z[int(y),int(x)]+.19>dp):
                sz=min(11,r*.018)
                grid.ellipse((x-sz,y-sz,x+sz,y+sz),int((1-step(f,93,104))*rng.uniform(38,171)))
        lay=lay.filter(ImageFilter.GaussianBlur(2.27*w/1920))
    return lay
def glints(w,h,L,f):
    layer=Image.new('L',(w,h))
    impacts=[(n,p,a*(.48 if n>=1470 else .60 if t in ('white','black') else .34 if n==1215 else .84))
             for n,p,t,a in HITS if t not in ('drop','guard') and n!=525]
    for k,p,s in impacts:
        t=f-k
        if t<0 or t>15:continue
        x,y,r,d=project(L,p,w,h)
        power=exp(-t/2.5)*s
        a=min(w*.193,r*.64);rad=int(a)
        if rad<1 or d<.4 or not (-rad<=x<w+rad and -rad<=y<h+rad):continue
        yy,xx=np.mgrid[-rad:rad+1,-rad:rad+1].astype(np.float32)/rad
        v=xx*xx+yy*yy
        z=power*(128*np.exp(-v*5.12)+182*np.exp(-v*181)+135*np.exp(-962*(yy+.042*xx)**2-3.78*xx**2))
        layer.paste(gray(z),(int(x)-rad,int(y)-rad))
        if k not in (105,120,360,405,435,1215):
            ln=ImageDraw.Draw(layer)
            rnd=random.Random(k+int(190*p[0]))
            for i in range(24 if k<1460 else 13):
                theta=rnd.random()*tau
                j=rnd.uniform(.33,1.4)*r*s
                tm=rnd.uniform(4.6,15)
                dx,dy=cos(theta)*j,sin(theta)*j*.62
                if t>tm:continue
                a0=t*.106;a1=a0+rnd.uniform(.017,.108)
                ln.line((x+a0*dx,y+a0*dy+t*t*.0014*r,x+a1*dx,y+a1*dy+t*t*.0014*r),fill=int(rnd.randrange(179,256)*(1-step(t,0,tm))),width=max(1,int(s*w*.00153*rnd.uniform(.4,1.24))))
    return layer
@lru_cache(maxsize=3)
def shade(w,h):
    x,y=coords(w,h)
    vign=(x*1.94)**2+(y*1.88)**2
    return gray(255*(1.-np.minimum(.42,.10*vign+.065*vign**2)))
def finish(dr,n,save,gr=.71):
    t0=time.perf_counter()
    img=Image.open(readframe(dr,n)).convert('RGB')
    w,h=img.size
    L=json.loads((dr/'lens'/('%04d.json'%n)).read_text())
    pos=vec(L['pos']);axes=vec(L['back'])
    dp=dr/'depth'/('%04d.png'%n)
    zimg=Image.open(dp).convert('L') if dp.is_file() else None
    depth=np.asarray(zimg,dtype=np.float32)*64/255 if zimg is not None else None
    haze=aerial(w,h,pos,axes,L['lens'],L['focus'],n,zimg)
    particles=dust(w,h,L,n,depth)
    gleam=glints(w,h,L,n)
    # Retain sharp silhouette edges while taming isolated one-pixel fireflies in the gold.
    fine=img.filter(ImageFilter.GaussianBlur(.685))
    guide=ImageChops.difference(img,fine).convert('L').filter(ImageFilter.GaussianBlur(1.13))
    weight=guide.point([int(183-123*step(x,10,38)) for x in range(256)])
    img=Image.composite(fine,img,weight)
    # A filmic rolloff confined to actual light sources and hot speculars.
    br=half(img,4).convert('L').point([min(255,max(0,round((x-161)*1.59))) for x in range(256)])
    glow=Image.blend(br.filter(ImageFilter.GaussianBlur(2.08)),br.filter(ImageFilter.GaussianBlur(9.8)),.54)
    warm=tint(glow,(.31,.248,.197)).resize((w,h),Image.Resampling.BILINEAR)
    img=ImageChops.screen(img,haze)
    img=ImageChops.screen(img,warm)
    img=ImageChops.screen(img,particles)
    if 75<=n<=103:
        chalk=shock(w,h,L,n,depth)
        img=ImageChops.screen(img,tint(chalk,(1.,.844,.63)))
    if gleam.getbbox():
        glow=gleam.filter(ImageFilter.GaussianBlur(6*w/1920))
        img=ImageChops.screen(img,tint(glow,(.95,.653,.261)))
        img=ImageChops.screen(img,tint(gleam,(1.,.845,.512)))
    vign=shade(w,h)
    img=ImageChops.multiply(img,Image.merge('RGB',(vign,vign,vign)))
    # Subtle density correction. Extra saturation is greatest around midtones.
    v=np.arange(256)/255
    fn=lambda u:np.clip(np.round(u*255),0,255).astype('u1').tolist()
    a=v-.013*np.sin(2*pi*v)
    img=img.point(fn(a+.009*v)+fn(a-.002*v)+fn(a+.014*(1-v)**3-.012*v))
    img=img.filter(ImageFilter.UnsharpMask(radius=1.61,percent=27,threshold=8))
    if gr:
        rng=np.random.default_rng(864+n)
        vals=rng.standard_normal((h//2,w//2),dtype=np.float32)*gr
        grain=gray(127.+vals).resize((w,h),Image.Resampling.BILINEAR)
        img=ImageChops.add(img,Image.merge('RGB',(grain,grain,grain)),1.,-127)
    save.parent.mkdir(exist_ok=True,parents=True)
    job=save.with_suffix('.partial'+save.suffix)
    img.save(job,compress_level=2,quality=96,subsampling=0)
    os.replace(job,save)
    return time.perf_counter()-t0
def selection(s):
    out=[]
    for q in s.split(','):
        t=list(map(int,q.split('-')))
        out+=list(range(t[0],t[-1]+1))
    return out
if __name__=='__main__':
    dr=R/'work'/sys.argv[1]
    dst=R/'work'/sys.argv[2]
    li=selection(sys.argv[3]) if len(sys.argv)>3 else [int(f.stem) for f in sorted(dr.glob('????.bmp'))]
    for n in li:
        out=dst/('%04d.bmp'%n)
        if out.exists() and '--overwrite' not in sys.argv:continue
        dt=finish(dr,n,out)
        with open(dst/'times.jsonl','a') as log:print(json.dumps(dict(frame=n,seconds=dt,utc=time.time())),file=log)
        print(n,round(dt,3),flush=True)
