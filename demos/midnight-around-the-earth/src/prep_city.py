import json,numpy as np,cv2,sys,time
from scipy.spatial import cKDTree
import gsh
Re=6371000.; W16,H16=16384,8192
LG=np.memmap('bin/lights.u8',np.uint8,'r',shape=(H16,W16))
def lgl(lo,la):
    x=np.clip((lo+180)/360*W16-.5,0,W16-2);y=np.clip((90-la)/180*H16-.5,0,H16-2);return x,y
import os,pickle,gc
if not os.path.exists('bin/lines.pkl'):
    rd=[]
    for f in json.load(open('data/ne_10m_roads.geojson'))['features']:
        g=f['geometry']
        if g is None or 'Ferry' in f['properties']['type']: continue
        for l in([g['coordinates']] if g['type']=='LineString' else g['coordinates']): rd.append(np.asarray(l,np.float32)[:,:2])
    ub=[]
    for f in json.load(open('data/ne_10m_urban_areas.geojson'))['features']:
        g=f['geometry']
        for p in([g['coordinates']] if g['type']=='Polygon' else g['coordinates']): ub.append(np.asarray(p[0],np.float32)[:,:2])
    pickle.dump((rd,ub),open('bin/lines.pkl','wb')); del f,g; gc.collect()
ROADS,URB=pickle.load(open('bin/lines.pkl','rb'))
HALF=22500.; LN=4096
def rot(x,y,a): c,s=np.cos(a),np.sin(a); return x*c-y*s,x*s+y*c
class City:
    def __init__(s,name,lat,lon,rng):
        s.name=name;s.lat=lat;s.lon=lon;s.rng=np.random.default_rng(rng);s.P=[];s.Q=[];s.cl=np.cos(np.radians(lat))
    def en(s,la,lo): return (np.asarray(lo)-s.lon)*np.pi/180*Re*s.cl,(np.asarray(la)-s.lat)*np.pi/180*Re
    def masks(s):
        k=HALF/Re*180/np.pi; b=(s.lon-k/s.cl,s.lon+k/s.cl,s.lat-k,s.lat+k)
        m=gsh.raster(gsh.polys(*b),*b,LN,LN).astype(np.float32)/255
        m=cv2.GaussianBlur(m,(0,0),3.2); s.m=np.clip((m-.5)*3.2+.5,0,1)
    def at(s,I,x,y):
        i=np.clip(((x+HALF)/(2*HALF)*LN).astype(int),0,LN-1);j=np.clip(((HALF-y)/(2*HALF)*LN).astype(int),0,LN-1);return I[j,i]
    def dark(s,x,y):
        d=np.ones(len(x),np.float32)
        for (la,lo,a,b,th,v) in s.parks:
            cx,cy=s.en(la,lo);u,w=rot(x-cx,y-cy,-np.radians(th))
            if v<0: k=((np.abs(u)<a)&(np.abs(w)<b)).astype(float)
            else:
                rr=np.sqrt((u/a)**2+(w/b)**2); wob=.16*np.sin(x/(a*.31)+1.3)*np.sin(y/(b*.27)+.4)+.10*np.sin(x/(a*.13)+y/(b*.17)); so=.18 if a<1500 else .75; k=np.clip((1+so*.5+wob-rr)/so,0,1)
            d=np.minimum(d,1-k*(1-abs(v)))
        return d
    warp=0.; lot=(11,17)
    def wp(s,x,y):
        a=s.warp; 
        return (x+a*(np.sin(y/613+.7)+.6*np.sin(x/941+y/377)),y+a*(np.sin(x/587+2.1)+.6*np.sin(y/829-x/411))) if a else (x,y)
    def streets(s,seeds,ang,sa,sb,cellr,lots=True,lotR=7500,hfun=None):
        """seeds Nx2, orientation, street spacings per Voronoi cell -> lamps and building lots"""
        T=cKDTree(seeds); r=s.rng
        for i,(cx,cy) in enumerate(seeds):
            R=cellr[i]; a=ang[i]
            for ax,(sp,step) in enumerate([(sa[i],34.),(sb[i],34.)]):
                n=int(R/sp)+1; m=int(R/step)+1
                art=(np.arange(-n,n+1)%(6 if ax==0 else 4)==0)
                for big in(0,1):
                    ln=np.arange(-n,n+1)[art==bool(big)]*sp; st=step*(.62 if big else 1.); m=int(R/st)+1
                    U,V=np.meshgrid(ln,np.arange(-m,m+1)*st); U=U.ravel();V=V.ravel()
                    U=U+np.where(r.random(len(U))<.5,-1,1)*(9 if big else 5)+r.normal(0,1.2,len(U)); V=V+r.normal(0,2.5,len(V))
                    if ax: U,V=V,U
                    x,y=rot(U,V,a); x+=cx;y+=cy; ok0=T.query(np.stack([x,y],1))[1]==i; x,y=s.wp(x[ok0],y[ok0])
                    k=(np.abs(x)<HALF)&(np.abs(y)<HALF); x,y=x[k],y[k]
                    if not len(x): continue
                    k=s.at(s.m,x,y)>.6; x,y=x[k],y[k]
                    d=s.dark(x,y)*s.den(x,y); k=r.random(len(x))<np.clip(d*1.15,0,1); x,y,d=x[k],y[k],d[k]
                    I=(2.6 if big else 1.)*(.35+.9*r.random(len(x)))*(.45+.55*np.clip(d,0,2))
                    s.P.append(np.stack([x,y,np.full(len(x),11. if big else 7.),I,np.full(len(x),1. if big else 0.)],1))
            if lots and np.hypot(cx-s.fx,cy-s.fy)<lotR+R:
                lu=r.uniform(*s.lot); A,B=sa[i],sb[i]; nu=int(R/A)+1; nv=int(R/B)+1
                per=max(1,int((B-22)/lu)); rows=max(1,int(round((A-22)/(s.lot[1]*1.15)))) 
                gu=(np.arange(-nu,nu+1)[:,None]*A+13+((np.arange(rows)+.5)/rows*(A-26))[None]).ravel()
                gv=(np.arange(-nv,nv+1)[:,None]*B+11+((np.arange(per)+.5)/per*(B-22))[None]).ravel()
                U,V=np.meshgrid(gu,gv); U=U.ravel();V=V.ravel(); x,y=rot(U,V,a); x+=cx;y+=cy; ok0=T.query(np.stack([x,y],1))[1]==i; x,y=s.wp(x[ok0],y[ok0])
                k=np.hypot(x-s.fx,y-s.fy)<lotR; x,y=x[k],y[k]
                if not len(x): continue
                k=s.at(s.m,x,y)>.93; x,y=x[k],y[k]
                d=s.dark(x,y)*np.clip(s.den(x,y),0,1); k=(r.random(len(x))<.86*d)&(~s.blocked(x,y)); x,y=x[k],y[k]
                h=hfun(x,y,r); du=(A-26)/rows*.5*r.uniform(.72,.98,len(x)); dv=(B-22)/per*.5*r.uniform(.8,1.0,len(x))
                s.boxes(x,y,du,dv,a,h)
    def blocked(s,x,y): return np.zeros(len(x),bool)
    def quad(s,p,u,ty,seed): # p: n,4,3  (0,1 bottom, 2,3 top); u wall length
        n=len(p); s.Q.append(np.concatenate([p.reshape(n,12),np.broadcast_to(np.asarray(u,float).reshape(-1,1),(n,1)),np.broadcast_to(np.asarray(ty,float).reshape(-1,1),(n,1)),np.broadcast_to(np.asarray(seed,float).reshape(-1,1),(n,1))],1).astype('<f4'))
    def boxes(s,x,y,du,dv,a,h,z0=0.,ty=0):
        n=len(x); 
        if not n: return
        sd=s.rng.random(n); c=[(-1,-1),(1,-1),(1,1),(-1,1)]
        du=np.broadcast_to(du,n);dv=np.broadcast_to(dv,n);h=np.broadcast_to(h,n);z0=np.broadcast_to(z0,n)
        V=[]
        for (i,j) in c:
            ex,ey=rot(i*du,j*dv,a); V.append((x+ex,y+ey))
        for e in range(4):
            A,B=V[e],V[(e+1)%4]; p=np.stack([np.stack([A[0],A[1],z0],1),np.stack([B[0],B[1],z0],1),np.stack([B[0],B[1],h],1),np.stack([A[0],A[1],h],1)],1)
            s.quad(p,2*(du if e%2==0 else dv),ty,sd+e*.13)
        s.quad(np.stack([np.stack([v[0],v[1],h],1) for v in V],1),0,1,sd)
    def lathe(s,x,y,prof,n,ty):  # floodlit round shapes: [(z,r)...]
        t=np.linspace(0,2*np.pi,n+1); 
        for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
            p=np.stack([np.stack([x+r0*np.cos(t[:-1]),y+r0*np.sin(t[:-1]),np.full(n,z0)],1),np.stack([x+r0*np.cos(t[1:]),y+r0*np.sin(t[1:]),np.full(n,z0)],1),
                        np.stack([x+r1*np.cos(t[1:]),y+r1*np.sin(t[1:]),np.full(n,z1)],1),np.stack([x+r1*np.cos(t[:-1]),y+r1*np.sin(t[:-1]),np.full(n,z1)],1)],1)
            s.quad(p,2*np.pi*r0/n,ty,.5+.5*np.cos((t[:-1]+t[1:])/2-5.2))
    def pts(s,x,y,z,I,k): 
        x=np.atleast_1d(np.asarray(x,float)); s.P.append(np.stack([x]+[np.broadcast_to(np.asarray(v,float),x.shape) for v in(y,z,I,k)],1))
    def deck(s,A,B,z,I=3.,step=22.,k=1.,w=14.,ext=350.):
        A=np.array(A);B=np.array(B);L=np.hypot(*(B-A));d=(B-A)/L;q=np.array([-d[1],d[0]]);t=np.arange(-ext,L+ext,step)
        zz=np.where((t<0)|(t>L),z*np.clip(1-np.maximum(-t,t-L)/max(ext,1)*.8,.15,1),z)
        for sg in(-1,1): p=A+t[:,None]*d+sg*w*q; s.pts(p[:,0],p[:,1],zz+9,I,k)
        c=np.array([A-d*ext+q*w,B+d*ext+q*w,B+d*ext-q*w,A-d*ext-q*w]); 
        a=np.stack([np.r_[A-q*w,z-5],np.r_[B-q*w,z-5],np.r_[B-q*w,z+3],np.r_[A-q*w,z+3]]);b=np.stack([np.r_[A+q*w,z-5],np.r_[B+q*w,z-5],np.r_[B+q*w,z+3],np.r_[A+q*w,z+3]])
        top=np.stack([np.r_[A-q*w,z+1],np.r_[B-q*w,z+1],np.r_[B+q*w,z+1],np.r_[A+q*w,z+1]]); s.quad(np.stack([a,b,top]),0,1,.5); return d,q,L
    def suspension(s,A,B,z,ht,k,I=2.5,side=.42,tw=9.):
        d,q,L=s.deck(A,B,z,ext=L_ if (L_:=np.hypot(B[0]-A[0],B[1]-A[1])*side) else 0); A=np.array(A);B=np.array(B)
        for sg in(-1,1):
            t=np.arange(-L*side,L*(1+side),13.); zz=np.where((t>=0)&(t<=L),z+6+(ht-z-6)*((t/L-.5)*2)**2,np.where(t<0,ht+(ht-z)*t/(L*side),ht-(ht-z)*(t-L)/(L*side)))
            p=A+t[:,None]*d+sg*14*q; s.pts(p[:,0],p[:,1],zz,I,k)
            for C in(A,B): 
                p=C+sg*14*q; s.lathe(p[0],p[1],[(0,tw*.6),(ht,tw*.42)],6,2)
    def finish(s,reg=3.0,RN=6144):
        t=time.time(); r=s.rng
        if s.P:
            for a in ROADS:
                x,y=s.en(a[:,1].astype(float),a[:,0].astype(float))
                if x.max()<-HALF or x.min()>HALF or y.max()<-HALF or y.min()>HALF: continue
                L=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]; q=np.arange(0,L[-1],19.); X=np.interp(q,L,x);Y=np.interp(q,L,y); X=X+60*np.sin(q/700);Y=Y+60*np.cos(q/900)
                k=(np.abs(X)<HALF)&(np.abs(Y)<HALF); X,Y=X[k],Y[k]
                if len(X): k=s.at(s.m,X,Y)>.6; X,Y=X[k],Y[k]; s.pts(X+r.choice([-14,14],len(X)),Y,10,3.0*(.6+.8*r.random(len(X))),1)
            P=np.concatenate(s.P); x0,_=lgl(s.lon-1,0);x1,_=lgl(s.lon+1,0);_,y0=lgl(0,s.lat+1);_,y1=lgl(0,s.lat-1); x0,x1,y0,y1=map(int,(x0,x1,y0,y1)); sub=cv2.GaussianBlur((np.array(LG[y0:y1,x0:x1],np.float32)/255)**2*2.5,(0,0),2.2)
            gx,gy=lgl(s.lon+P[:,0]/(Re*s.cl)*180/np.pi,s.lat+P[:,1]/Re*180/np.pi); nP=len(P); pad=(-nP)%1000; rs=lambda a: np.r_[a,np.zeros(pad)].astype(np.float32).reshape(-1,1000); v=cv2.remap(sub,rs(gx-x0),rs(gy-y0),cv2.INTER_LINEAR).ravel()[:nP]; ref=np.percentile(v,70)
            core=np.clip((9000-np.hypot(P[:,0]-s.fx,P[:,1]-s.fy))/5000,0,1); keep=np.clip((v/ref)**.8*.95+.03,0,1); keep=np.maximum(keep,core); s.P=[P[(P[:,4]>1.5)|(r.random(len(P))<keep)]]
        P=np.concatenate(s.P).astype('<f4') if s.P else np.zeros((0,5),'<f4')
        s.region(reg,RN)
        if len(P):
            g=np.zeros((LN,LN),np.float32); i=((P[:,0]+HALF)/(2*HALF)*LN).astype(int).clip(0,LN-1);j=((HALF-P[:,1])/(2*HALF)*LN).astype(int).clip(0,LN-1); np.add.at(g,(j,i),P[:,3]); ar=(2*HALF/LN)**2
            glow=cv2.GaussianBlur(g,(0,0),1.6)/ar   # intensity per m2
            print(s.name,'points',len(P),'quads',sum(map(len,s.Q)),'mean I/m2 centre',glow[1500:2600,1500:2600].mean(),glow.max())
            np.uint8(np.clip(np.sqrt(glow/.02)*255,0,255)).tofile(f'bin/{s.name}_glow.u8'); np.uint8(s.m*255).tofile(f'bin/{s.name}_mask.u8'); s.glow=glow
            cv2.imwrite(f'/tmp/{s.name}.png',cv2.resize(np.uint8(np.clip(np.stack([glow/.01*.4+.12*(1-s.m),glow/.01*.8,glow/.01],-1),0,1)*255)[1000:3100,1000:3100],(1050,1050),interpolation=cv2.INTER_AREA))
        P.tofile(f'bin/{s.name}_pts.f32'); (np.concatenate(s.Q) if s.Q else np.zeros((0,15),'<f4')).tofile(f'bin/{s.name}_quads.f32'); print(s.name,'done',time.time()-t)
    def region(s,reg,RN):
        b=(s.lon-reg/s.cl,s.lon+reg/s.cl,s.lat-reg,s.lat+reg); r=np.random.default_rng(9)
        m=gsh.raster(gsh.polys(*b),*b,RN,RN); 
        X=(np.arange(RN)+.5)/RN*(b[1]-b[0])+b[0]; Y=b[3]-(np.arange(RN)+.5)/RN*(b[3]-b[2]); gx,_=lgl(X,Y); _,gy=lgl(X,Y)
        mx=np.broadcast_to(gx[None].astype(np.float32),(RN,RN));my=np.broadcast_to(gy[:,None].astype(np.float32),(RN,RN))
        x0,x1,y0,y1=int(gx.min())-3,int(gx.max())+4,int(gy.min())-3,int(gy.max())+4; sub=(np.array(LG[y0:y1,x0:x1],np.float32)/255)**2*2.5
        N=cv2.remap(cv2.GaussianBlur(sub,(0,0),1.1),mx-x0,my-y0,cv2.INTER_CUBIC).clip(0)
        # structure: real urban outlines and roads x street texture
        D=np.zeros((RN,RN),np.uint8)
        def q(a): return np.round(np.stack([(a[:,0]-b[0])/(b[1]-b[0])*RN-.5,(b[3]-a[:,1])/(b[3]-b[2])*RN-.5],1)*16).astype(np.int32)
        def hit(a): return a[:,0].max()>b[0] and a[:,0].min()<b[1] and a[:,1].max()>b[2] and a[:,1].min()<b[3]
        for a in URB:
            if hit(a): cv2.fillPoly(D,[q(a)],255,cv2.LINE_AA,4)
        rd=np.zeros((RN,RN),np.uint8)
        for a in ROADS:
            if hit(a): cv2.polylines(rd,[q(a)],False,255,1,cv2.LINE_AA,4)
        TX=np.load('bin/streettile.npy'); n=TX.shape[0]; tx=np.tile(TX,(RN//n+1,RN//n+1))[:RN,:RN]
        blob=cv2.resize(r.random((RN//8,RN//8),np.float32),(RN,RN),interpolation=cv2.INTER_CUBIC)
        dens=np.clip(D/np.float32(255)*(.5+1.2*blob**2)+.02,0,None); hs=(r.random((RN,RN),np.float32)>.9985)*r.random((RN,RN),np.float32)*8
        vil=cv2.GaussianBlur((r.random((RN//2,RN//2),np.float32)>.9993).astype(np.float32),(0,0),2.2); vil=cv2.resize(vil/vil.max()*1.0,(RN,RN))
        S=(dens+vil)*tx+rd/np.float32(255)*(.6+1.6*r.random((RN,RN),np.float32)**2)*.9+hs*(.15+dens)
        del blob,D,rd,hs,vil,tx,dens,mx,my; gc.collect()
        S*=m/np.float32(255); bl=cv2.GaussianBlur(cv2.resize(S,(RN//8,RN//8),interpolation=cv2.INTER_AREA),(0,0),7); bl=cv2.resize(bl,(RN,RN))
        L=(N*np.minimum(S/(bl+.02),9.)).astype(np.float32); del N,S,bl; gc.collect()
        s.rb=b; 
        if hasattr(s,'m') and s.P:   # inside the detailed area the tile IS the point set, so zooming never pops
            P=np.concatenate(s.P); lo=s.lon+P[:,0]/(Re*s.cl)*180/np.pi; la=s.lat+P[:,1]/Re*180/np.pi
            i=((lo-b[0])/(b[1]-b[0])*RN).astype(int).clip(0,RN-1);j=((b[3]-la)/(b[3]-b[2])*RN).astype(int).clip(0,RN-1); g=np.zeros((RN,RN),np.float32); np.add.at(g,(j,i),P[:,3]); g/=(2*reg/RN*np.pi/180*Re)**2
            px=2*reg/RN*np.pi/180*Re; yy,xx=np.mgrid[0:RN,0:RN].astype(np.float32); e=np.maximum(abs(xx-RN/2),abs(yy-RN/2))*px; w=np.clip((21500-e)/9500,0,1); w=w*w*(3-2*w)
            c=w>.5; gain=L[c].mean()/g[c].mean(); s.gain=gain; print(s.name,'gain tile per I/m2',gain); L=L*(1-w)+w*g*gain
        else: s.gain=100.
        json.dump(dict(name=s.name,lat=s.lat,lon=s.lon,b=b,gain=float(s.gain),local=bool(s.P)),open(f'bin/{s.name}.json','w'))
        np.uint8(np.clip(np.sqrt(L/6.)*255,0,255)).tofile(f'bin/{s.name}_reg.u8'); m.tofile(f'bin/{s.name}_land.u8')
        c=RN//2; k=1000; cv2.imwrite(f'/tmp/{s.name}_reg.png',np.uint8(255*(1-np.exp(-L[c-k:c+k,c-k:c+k]*3)))[::2,::2])

def seeds_uniform(r,n): return r.uniform(-HALF-1500,HALF+1500,(n,2))
def tile():
    r=np.random.default_rng(3); n=2048; px=80.; g=np.zeros((n,n),np.float32); S=r.uniform(0,n,(900,2)); T=cKDTree(S,boxsize=n); yy,xx=np.mgrid[0:n,0:n]; k=T.query(np.stack([xx.ravel(),yy.ravel()],1)+0.0,workers=2)[1]
    a=r.uniform(0,np.pi/2,900)[k]; sp=r.uniform(5,11,900)[k]; ph=r.uniform(0,9,900)[k]; x=xx.ravel();y=yy.ravel(); u=x*np.cos(a)+y*np.sin(a)+ph;v=-x*np.sin(a)+y*np.cos(a)
    l=np.maximum(np.exp(-((u%sp-sp/2)/.55)**2),np.exp(-((v%(sp*1.3)-sp*.65)/.55)**2)); w=r.uniform(.4,1.5,900)[k]
    t=(l*1.6+.22+.5*r.random(n*n)**3)*w*(.4+1.2*r.random(n*n)); np.save('bin/streettile.npy',(t/t.mean()).reshape(n,n).astype(np.float32))
which=sys.argv[1:]
import os
if not os.path.exists('bin/streettile.npy'): tile()

if 'sydney' in which:
    s=City('sydney',-33.8535,151.2160,1); s.warp=48.; s.masks(); r=s.rng
    s.parks=[(-33.8640,151.2175,430,700,0,.04),(-33.8975,151.2340,900,1000,0,.05),(-33.8440,151.2440,330,900,10,.08),(-33.8165,151.2900,900,1700,0,.04),(-33.8330,151.2560,700,900,0,.12),(-33.803,151.262,900,700,0,.1),
             (-33.852,151.268,300,1500,0,.15),(-33.9400,151.1750,900,2200,0,.35),(-33.79,151.18,1200,1200,0,.3),(-33.9,151.22,420,500,0,.1),(-33.72,151.2,4000,3000,0,.1)]
    cbd=[s.en(-33.8655,151.2080),s.en(-33.8390,151.2070),s.en(-33.8625,151.2015)]
    s.fx,s.fy=s.en(-33.8565,151.2130)
    def den(x,y):
        d=np.hypot(x-cbd[0][0],y-cbd[0][1]); return .42+.75*np.exp(-(d/2600)**2)+.25*np.exp(-d/9000)
    s.den=den
    ox,oy=s.en(-33.8568,151.2153)
    def blk(x,y): return (np.hypot(x-ox,y-oy)<170)
    s.blocked=blk
    def hf(x,y,r):
        d=np.hypot((x-cbd[0][0])/420,(y-cbd[0][1])/850); d2=np.hypot(x-cbd[1][0],y-cbd[1][1])/330; h=r.uniform(4.5,9,len(x))+(r.random(len(x))<.22)*r.exponential(9,len(x))
        h+= (r.random(len(x))<.55)*np.exp(-d**2)*r.uniform(40,215,len(x)); h+=(r.random(len(x))<.45)*np.exp(-d2**2)*r.uniform(30,130,len(x)); h+=(r.random(len(x))<.025)*r.uniform(15,45,len(x)); return h
    sd=np.vstack([seeds_uniform(r,520),[cbd[0]],[cbd[1]]]); n=len(sd); an=r.normal(np.radians(8),.45,n); an[-2]=np.radians(-6);an[-1]=0.1
    a=r.uniform(75,130,n);b=r.uniform(130,230,n); a[-2],b[-2]=88,135; a[-1],b[-1]=90,120
    s.streets(sd,an,a,b,np.full(n,2900.),hfun=hf,lotR=5200)
    # named towers
    for la,lo,w,h in[(-33.8610,151.2010,24,271),(-33.8638,151.2016,30,217),(-33.8648,151.2017,30,178),(-33.8628,151.2015,28,168),(-33.8622,151.2110,24,244),(-33.8633,151.2085,26,228),(-33.8650,151.2105,25,240),(-33.8672,151.2095,24,243),(-33.8615,151.2075,22,263),(-33.8640,151.2120,24,206)]:
        x,y=s.en(la,lo); s.boxes(np.array([x]),np.array([y]),w,w*.8,.1,h)
    x,y=s.en(-33.8704,151.2089); s.lathe(x,y,[(0,7),(245,7),(250,20),(272,16),(276,3),(309,1)],12,2); s.pts([x],[y],310,25,4)
    # Harbour Bridge: steel arch 503 m, deck 49 m, crown 134 m
    C=np.array(s.en(-33.8522,151.2106)); th=np.radians(20); d=np.array([np.sin(th),np.cos(th)]);q=np.array([d[1],-d[0]]); A,B=C-d*251,C+d*251; s.bridge=(A,B)
    s.deck(A,B,52,I=3.,w=22,ext=420)
    for sg in(-1,1):
        t=np.linspace(-1,1,90); up=134-(134-68)*t**2; lo=116-(116-9)*t**2
        for zz,I in((up,3.4),(lo,2.6)): p=C+t[:,None]*251*d+sg*22*q; s.pts(p[:,0],p[:,1],zz,I,5)
        T_=np.linspace(-1,1,29); U=134-(134-68)*T_**2; Lw=116-(116-9)*T_**2; p=C+T_[:,None]*251*d+sg*22*q
        w=.0
        for i in range(28):
            for (p0,z0,p1,z1) in((p[i],U[i],p[i+1],U[i+1]),(p[i],Lw[i],p[i+1],Lw[i+1]),(p[i],U[i],p[i+1],Lw[i+1])):
                s.quad(np.array([[np.r_[p0,z0-2.2],np.r_[p1,z1-2.2],np.r_[p1,z1+2.2],np.r_[p0,z0+2.2]]]),0,6,.5)
            s.quad(np.array([[np.r_[p[i]-d*1.2,Lw[i]],np.r_[p[i]+d*1.2,Lw[i]],np.r_[p[i]+d*1.2,U[i]],np.r_[p[i]-d*1.2,U[i]]]]),0,6,.5)
        for e in(A,B): pp=e+sg*30*q; s.boxes(np.array([pp[0]]),np.array([pp[1]]),9,14,-th,89,ty=2); s.Q[-5][:,14]*=.35; s.Q[-4][:,14]*=.35; s.Q[-3][:,14]*=.35; s.Q[-2][:,14]*=.35
    # Opera House: nested floodlit shells
    ax=np.radians(-14)   # axis, towards the north
    for off,sc,ls in((-26,1.,((-38,60),(-2,52),(30,40),(58,26))),(30,.82,((-34,58),(0,48),(30,36)))):
        for yy,h in ls:
            h*=sc; N=9
            for sg in(-1,1):
                f=np.linspace(0,1,N); base=np.stack([0*f,-h*.80+h*1.20*f,2+h*np.sin(f*np.pi/2)**.85],1); tip=np.array([sg*h*.44,h*.02,2.])
                for i in range(N-1):
                    pp=np.array([tip,base[i],base[i+1],tip])+[off,yy,14]; x,y=rot(pp[:,0],pp[:,1],ax); q3=np.stack([x+ox,y+oy,pp[:,2]],1); nn=np.cross(q3[1]-q3[0],q3[2]-q3[0]); nn/=np.linalg.norm(nn)+1e-9; s.quad(q3[None],0,7,abs(nn@np.array([.80,.52,.30]))*(.93 if i%2 else 1.))
    s.boxes(np.array([ox]),np.array([oy]),56,95,ax,13,ty=0)
    a=np.linspace(0,2*np.pi,60); u,v=rot(75*np.cos(a),118*np.sin(a),ax); s.pts(u+ox,v+oy,9,1.6,0)
    # New Year's Eve boats on the harbour
    n=1500; x=r.uniform(-5200,9000,n);y=r.uniform(-3000,3500,n); k=(s.at(cv2.erode(s.m*0+s.m,np.ones((3,3))),x,y)<.02)&(s.at(cv2.dilate(s.m,np.ones((9,9))),x,y)<.98); x,y=x[k][:330],y[k][:330]
    for o in range(3): s.pts(x+r.normal(0,9,len(x)),y+r.normal(0,9,len(x)),4+3*o,r.uniform(.3,1.1,len(x)),3)
    s.finish()
if 'istanbul' in which:
    s=City('istanbul',41.0180,28.9900,2); s.warp=60.; s.lot=(12,18); s.masks(); r=s.rng
    s.parks=[(41.0130,28.9830,290,370,0,.16),(41.0445,29.0160,300,500,20,.1),(41.0400,28.9880,220,350,0,.15),(41.045,28.935,500,600,0,.3),(41.013,29.022,500,900,-30,.2),(41.17,28.95,9000,6000,0,.12),(41.13,29.15,6000,6000,0,.25),(41.105,29.03,900,1300,0,.35),(41.058,29.045,400,600,0,.3),(41.0085,28.9775,260,200,0,.2)]
    s.fx,s.fy=s.en(41.0180,28.9850); O=s.en(41.03,28.98)
    s.den=lambda x,y: .55+.6*np.exp(-(np.hypot(x-O[0],y-O[1])/6000)**2)
    M=[(41.0086,28.9800,16,56,38,4,60),(41.0054,28.9768,12,43,34,6,64),(41.0161,28.9640,14,53,32,4,72),(41.0161,28.9712,9,36,22,2,52),(41.0197,28.9497,13,44,28,2,60),(41.0262,28.9850,6,26,14,1,45),(41.0131,28.9640+.0006,8,30,18,1,45)]
    MX=np.array([s.en(m[0],m[1]) for m in M]); GP=s.en(41.0130,28.9830)
    s.blocked=lambda x,y: (np.min(np.hypot(x[:,None]-MX[None,:,0],y[:,None]-MX[None,:,1]),1)<75)|(np.hypot((x-GP[0])/260,(y-GP[1])/330)<1)
    lv=s.en(41.0800,29.0120); ms=s.en(41.1080,29.0200); sis=s.en(41.0620,28.9900)
    def hf(x,y,r):
        h=r.uniform(10,20,len(x))+r.exponential(3,len(x)); old=(y<s.en(41.017,28.9)[1])&(x<s.en(41,28.985)[0]); h[old]*=.7
        for c,R,H in((lv,700,190),(ms,700,190),(sis,900,110)): h+=(r.random(len(x))<.16)*np.exp(-(np.hypot(x-c[0],y-c[1])/R)**2)*r.uniform(40,H,len(x))
        return h
    sd=seeds_uniform(r,900); n=len(sd); s.streets(sd,r.uniform(0,np.pi,n),r.uniform(58,95,n),r.uniform(80,150,n),np.full(n,2300.),hfun=hf,lotR=6000)
    for (la,lo,dr,H,hw,nm,mh),(x,y) in zip(M,MX):
        s.boxes(np.array([x]),np.array([y]),hw,hw,.35,H*.38,ty=2); a=np.linspace(0,np.pi/2,6); s.lathe(x,y,[(H*.38,dr*1.05),(H*.55,dr*1.05)]+[(H*.55+dr*.88*np.sin(t),dr*max(np.cos(t),.03)) for t in a]+[(H*.55+dr*.88+5,.15)],14,2)
        for q in range(4): ex,ey=rot(*(np.array([(1,0),(0,1),(-1,0),(0,-1)][q])*dr*1.2),.35); s.lathe(x+ex,y+ey,[(H*.30,dr*.8),(H*.42,dr*.7),(H*.52,dr*.35),(H*.55,.2)],10,2)
        co=[(1,1),(-1,1),(-1,-1),(1,-1),(2.,1),(2.,-1)]
        for q in range(nm): ex,ey=rot(co[q][0]*hw*1.12,co[q][1]*hw*1.12,.35); s.lathe(x+ex,y+ey,[(0,2.6),(mh*.8,2.0),(mh*.81,2.8),(mh*.84,1.8),(mh,.2)],7,2)
        s.pts(x+hw*1.3*np.cos(np.arange(12)),y+hw*1.3*np.sin(np.arange(12)),5,2.,0)
    x,y=s.en(41.0256,28.9741); s.lathe(x,y,[(0,9),(45,8.5),(46,9.6),(51,9.6),(52,8),(66,.3)],14,2)
    for A,B in(((41.0474,29.0297),(41.0433,29.0389)),((41.0925,29.0555),(41.0897,29.0668))): s.suspension(s.en(*A),s.en(*B),64,165 if A[0]<41.05 else 170,6,side=.24)
    s.deck(s.en(41.0178,28.9725),s.en(41.0221,28.9738),8,I=2.4,ext=40); s.deck(s.en(41.0205,28.9640),s.en(41.0243,28.9680),13,I=1.8,ext=60); s.deck(s.en(41.0385,28.9380),s.en(41.0425,28.9440),20,I=2.,ext=60)
    x,y=s.en(41.0211,29.0041); s.lathe(x,y,[(0,8),(8,8),(8.5,5),(18,5),(19,3),(24,.3)],8,2) # Maiden's Tower
    n=1500; x=r.uniform(-7000,8000,n);y=r.uniform(-7500,8000,n);k=(s.at(cv2.dilate(s.m,np.ones((7,7))),x,y)<.02); x,y=x[k][:190],y[k][:190]
    for o in range(3): s.pts(x+r.normal(0,14,len(x)),y+r.normal(0,10,len(x)),5+3*o,r.uniform(.3,1.3,len(x)),3)
    s.finish()
if 'newyork' in which:
    s=City('newyork',40.7060,-74.0100,3); s.lot=(15,24); s.masks(); r=s.rng; A29=np.radians(-29)
    cp=s.en(40.7823,-73.9656)
    s.parks=[(40.7823,-73.9656,400,2000,-29,-.03),(40.6893,-74.0168,450,650,30,.25),(40.6605,-73.9690,700,1000,0,.08),(40.6525,-73.9905,700,900,0,.05),(40.6895,-74.1745,900,2400,20,.4),(40.7030,-74.0550,600,1000,30,.15),(40.77,-74.09,2200,5000,25,.12),(40.8,-73.92,300,500,0,.2),(40.6892,-74.0445,200,200,0,.1),(40.6,-74.18,6000,4000,0,.4)]
    s.fx,s.fy=s.en(40.7110,-74.0080)
    mid=s.en(40.7560,-73.9800); dn=s.en(40.7090,-74.0110); bk=s.en(40.6930,-73.9850); jc=s.en(40.7170,-74.0340); lic=s.en(40.7470,-73.9430)
    s.den=lambda x,y: .5+.8*np.exp(-(np.hypot(x-mid[0],y-mid[1])/4200)**2)+.5*np.exp(-(np.hypot(x-dn[0],y-dn[1])/2200)**2)
    B=json.load(open('data/dg_2103.json')); lim=s.en(40.7305,-73.9715)
    cen=np.array([np.mean(np.array(b['polygon'])[:,:2],0) for b in B]); bx,by=s.en(cen[:,1],cen[:,0]); TB=cKDTree(np.stack([bx,by],1))
    s.blocked=lambda x,y: TB.query(np.stack([x,y],1))[0]<34
    def isman(x,y): # between the rivers
        u,v=rot(x-dn[0],y-dn[1],np.radians(29)); return (np.abs(u-300)<1900)&(v>-1200)
    def hf(x,y,r):
        h=r.uniform(8,16,len(x))+r.exponential(4,len(x)); m=isman(x,y); h[m]+=r.exponential(9,m.sum())+6
        for c,Ra,H,p in((mid,1050,230,.75),(dn,650,150,.35),(bk,520,150,.35),(jc,520,190,.4),(lic,450,160,.35)):
            h+=(r.random(len(x))<p)*np.exp(-(np.hypot(x-c[0],y-c[1])/Ra)**2)*r.uniform(25,H,len(x))
        return h
    # Manhattan street grid (29 deg), other boroughs in patches
    man=[]; 
    for v in np.arange(-900,16000,900.):
        for u in(-1000,-100,800,1500): ex,ey=rot(np.array(u+300.),np.array(v),A29); man.append((dn[0]+ex,dn[1]+ey))
    man=np.array(man); k=s.at(s.m,man[:,0],man[:,1])>.5; man=man[k]; oth=seeds_uniform(r,430); d,_=cKDTree(man).query(oth); oth=oth[d>1500]
    sd=np.vstack([man,oth]); n=len(sd); an=np.r_[np.full(len(man),A29),r.choice(np.radians([-29,-10,20,35,51,5]),len(oth))+r.normal(0,.05,len(oth))]
    a=np.r_[np.full(len(man),245.),r.uniform(80,110,len(oth))]; b=np.r_[np.full(len(man),80.),r.uniform(180,240,len(oth))]
    s.streets(sd,an,a,b,np.r_[np.full(len(man),1500.),np.full(len(oth),3200.)],hfun=hf,lotR=7600)
    for b_ in B: # real footprints and heights
        p=np.array(b_['polygon'])[:,:2]; x,y=s.en(p[:,1],p[:,0]); h=float(b_['height']); sdv=r.random(); m=len(x)-1
        if h<4: continue
        i=np.arange(m); q=np.stack([np.stack([x[i],y[i],0*x[i]],1),np.stack([x[i+1],y[i+1],0*x[i]],1),np.stack([x[i+1],y[i+1],0*x[i]+h],1),np.stack([x[i],y[i],0*x[i]+h],1)],1)
        s.quad(q,np.hypot(x[i+1]-x[i],y[i+1]-y[i]),0,sdv+.13*(i%4)); c=np.array([x[:-1].mean(),y[:-1].mean(),h]); s.quad(np.stack([np.tile(c,(m,1)),q[:,3],q[:,2],np.tile(c,(m,1))],1),0,1,sdv)
        if h>190: s.pts([c[0]],[c[1]],h+4,1.6,4)
    tw=[(40.7484,-73.9857,28,320),(40.7516,-73.9755,17,250),(40.7616,-73.9719,14,426),(40.7663,-73.9810,17,472),(40.7647,-73.9777,12,435),(40.7530,-73.9787,25,390),(40.7539,-74.0010,26,387),(40.7555,-73.9845,24,300),(40.7587,-73.9787,26,260),(40.7655,-73.9793,15,306),(40.7614,-73.9776,14,320),(40.7543,-73.9998,24,308),(40.7502,-73.9925,30,229),(40.7450,-73.9880,12,237)]
    for la,lo,w,h in tw: x,y=s.en(la,lo); s.boxes(np.array([x]),np.array([y]),w,w*.8,A29,h); s.pts([x],[y],h+4,2.5,4)
    for la,lo,z0,z1,w,ty in((40.7484,-73.9857,320,381,14,2),(40.7484,-73.9857,381,443,3,2),(40.7516,-73.9755,250,282,9,2),(40.7516,-73.9755,282,319,3,2),(40.7530,-73.9787,390,427,5,2)): x,y=s.en(la,lo); s.boxes(np.array([x]),np.array([y]),w,w,A29,z1,z0=z0,ty=ty)
    i=int(np.argmax([b_['height'] for b_ in B])); print('tallest',B[i]['height'],cen[i])
    for A,Bb,h,z in(((40.7075,-73.9990),(40.7044,-73.9948),84,41),((40.7093,-73.9922),(40.7052,-73.9890),102,41),((40.7148,-73.9750),(40.7118,-73.9695),102,41),((40.6098,-74.0385),(40.6035,-74.0510),211,69)): s.suspension(s.en(*A),s.en(*Bb),z,h,0,I=1.6,side=.4 if h>90 else .55)
    x,y=s.en(40.6892,-74.0445); s.boxes(np.array([x]),np.array([y]),24,24,.4,20,ty=2); s.boxes(np.array([x]),np.array([y]),10,10,.4,47,z0=20,ty=2); s.lathe(x,y,[(47,6),(62,5),(74,4),(80,2.6),(85,2)],8,8); s.lathe(x+4,y,[(76,1.6),(90,1.2)],6,8); s.pts([x+4],[y],93,9,0)
    n=1200; x=r.uniform(-6000,3500,n);y=r.uniform(-9000,4000,n);k=(s.at(cv2.dilate(s.m,np.ones((9,9))),x,y)<.02); x,y=x[k][:110],y[k][:110]
    for o in range(3): s.pts(x+r.normal(0,14,len(x)),y+r.normal(0,10,len(x)),5+3*o,r.uniform(.3,1.3,len(x)),3)
    s.finish()
if 'hawaii' in which:
    s=City('hawaii',20.65,-157.40,4); s.P=[]; s.finish(reg=2.9)
