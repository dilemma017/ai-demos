import json,numpy as np,cv2,csv,time
t0=time.time(); W,H=16384,8192; rng=np.random.default_rng(5)
def px(lo,la): return (np.asarray(lo)+180)/360*W-.5,(90-np.asarray(la))/180*H-.5
n=cv2.imread('data/earth-night.jpg').astype(np.float32)/255; B,G,R=n[...,0],n[...,1],n[...,2]
N=np.clip(R-.06-.55*np.maximum(B-.12,0),0,None)*np.clip((R-.42*B)/(.25*B+.03),0,1); N[:int(2048*(90-72)/180)]*=.0
N=np.where(N>.012,N,0)
mean_pre=N.mean()
# land mask 8192x4096, anti-aliased, 10 m coastline
def fill(m,geo,val,W,H,S=4):
    for f in json.load(open(geo))['features']:
        g=f['geometry']; 
        if g is None: continue
        P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
        for p in P:
            rs=[]
            for r in p:
                a=np.asarray(r,float)[:,:2]; rs.append(np.round(np.stack([((a[:,0]+180)/360*W-.5),((90-a[:,1])/180*H-.5)],1)*2**S).astype(np.int32))
            cv2.fillPoly(m,rs,val,cv2.LINE_AA,S)
land=np.zeros((H//2,W//2),np.uint8); fill(land,'data/ne_10m_land.geojson',255,W//2,H//2); fill(land,'data/ne_10m_minor_islands.geojson',255,W//2,H//2)
lk=np.zeros_like(land); fill(lk,'data/ne_10m_lakes.geojson',255,W//2,H//2); land=np.minimum(land,255-lk)
cv2.imwrite('bin/land.png',land); land.tofile('bin/land.u8')
# detail layer
D=np.zeros((H,W),np.float32)
u=np.zeros((H,W),np.uint8); fill(u,'data/ne_10m_urban_areas.geojson',255,W,H)
noise=cv2.resize(rng.random((H//2,W//2),np.float32),(W,H),interpolation=cv2.INTER_LINEAR)
D+=u/255.*(.35+1.3*noise**2)
r=np.zeros((H,W),np.uint8)
for f in json.load(open('data/ne_10m_roads.geojson'))['features']:
    g=f['geometry']; ty=f['properties']['type']
    if g is None or 'Ferry' in ty: continue
    v=190 if 'Major' in ty else 110 if 'Secondary' in ty else 70
    for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        a=np.asarray(l,float)[:,:2]; x,y=px(a[:,0],a[:,1]); q=np.round(np.stack([x,y],1)*16).astype(np.int32)
        cv2.polylines(r,[q],False,v,1,cv2.LINE_AA,4)
sp=rng.random((H,W),np.float32)
D+=r/255.*np.where(sp>.55,.55*sp**3,.05)          # beads of light along real roads
# scattered villages follow the measured night light
Nu=cv2.resize(N,(W,H),interpolation=cv2.INTER_CUBIC).clip(0)
s2=rng.random((H,W),np.float32); D+=(s2>1-.02-.10*np.clip(Nu*6,0,1))*(.25+.9*rng.random((H,W),np.float32)**3)
for c in csv.DictReader(open('bin/cities.csv')):
    x,y=px(float(c['lon']),float(c['lat'])); p=float(c['population']); s=np.clip((p/2e5)**.36,.55,7); a=min(1.6,.5+.25*np.log10(p/1e3+1))
    k=int(s*3+2); X=np.arange(int(x)-k,int(x)+k+2); Y=np.arange(max(0,int(y)-k),min(H,int(y)+k+2)); cl=np.cos(np.radians(float(c['lat'])))
    g=a*np.exp(-(((X-x)*cl)[None]**2+(Y-y)[:,None]**2)/(2*s*s)); g*= .5+rng.random(g.shape)
    D[np.ix_(Y,X%W)]+=g
    # guarantee a dim light where the photo misses a real town (small islands)
    Nu[np.ix_(Y,X%W)]=np.maximum(Nu[np.ix_(Y,X%W)],min(.35,.05*np.log10(p+1))*np.exp(-(((X-x)*cl)[None]**2+(Y-y)[:,None]**2)/(2*(s*.8)**2)))
D+=.05
bl=cv2.GaussianBlur(D,(0,0),7); q=np.minimum(D/bl,4.5); del D
L=Nu**1.15*q; L*= .15+.85*cv2.resize(cv2.dilate(land,np.ones((3,3),np.uint8)),(W,H),interpolation=cv2.INTER_LINEAR)/255
L=L.clip(0,2.5); print('L mean',L.mean(),'max',L.max(),'p99.9',np.percentile(L[::4,::4],99.9))
u8=np.round(np.sqrt(L/2.5)*255).astype(np.uint8); u8.tofile('bin/lights.u8')
def crop(lo0,lo1,la1,la0,name):
    x0,y0=px(lo0,la1);x1,y1=px(lo1,la0); cv2.imwrite(name,cv2.resize(np.uint8(255*np.clip(1-np.exp(-L[int(y0):int(y1),int(x0):int(x1)]*4),0,1)),None,fx=1.0,fy=1.0))
crop(-10,40,60,34,'/tmp/eu.png')
# day colours and clouds
d=cv2.imread('data/earth-blue-marble.jpg'); d.tofile('bin/day.u8')
c=cv2.imread('data/clouds.png',-1); (c[...,3] if c[...,3].std()>1 else c[...,0]).tofile('bin/clouds.u8'); print('cloud alpha',c[...,3].mean(),c[...,0].mean())
# tileable fbm
def fbm(n,seed,beta=1.75):
    g=np.random.default_rng(seed); f=np.fft.rfft2(g.standard_normal((n,n))); ky=np.fft.fftfreq(n)[:,None]*n;kx=np.fft.rfftfreq(n)[None]*n;k=np.hypot(kx,ky);k[0,0]=1
    a=np.fft.irfft2(f*k**-beta*(k>=2),s=(n,n)); a=(a-a.mean())/a.std(); return np.uint8(np.clip(128+a*46,0,255))
np.stack([fbm(2048,1),fbm(2048,2,1.35)],-1).tofile('bin/fbm.u8')
# stars with real positions + faint random ones
S=[]
for f in json.load(open('data/stars.6.json'))['features']:
    lo,la=f['geometry']['coordinates']; m=f['properties']['mag']; 
    try: bv=float(f['properties'].get('bv') or .5)
    except: bv=.5
    S.append((np.radians(lo),np.radians(la),m,bv))
k=26000; S=np.array(S); F=np.stack([rng.random(k)*2*np.pi,np.arcsin(rng.random(k)*2-1),6+2.3*rng.random(k)**.5,rng.normal(.6,.4,k)],1)
A=np.vstack([S,F]); v=np.stack([np.cos(A[:,1])*np.cos(A[:,0]),np.cos(A[:,1])*np.sin(A[:,0]),np.sin(A[:,1]),A[:,2],A[:,3]],1).astype('<f4'); v.tofile('bin/stars.f32'); print(len(v),'stars',time.time()-t0)
