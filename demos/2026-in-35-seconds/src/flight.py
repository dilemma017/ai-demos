"""Draw the recap: one camera flight through 20 films.

python extract.py                 # once, reads the clips
python flight.py still 12.1       # one frame as still.jpg
python flight.py film             # everything, needs a few hours of CPU time
"""
import cv2,numpy as np,math,sys,os,functools,json
from scipy.spatial.transform import Rotation as Rot,Slerp
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
HERE=Path(__file__).resolve().parent;os.chdir(HERE/'work')
cv2.setNumThreads(1)
W,H=1920,1080;FPS=60;DUR=35.0;NF=int(DUR*FPS);F=1.2*H;AR=16/9
BOOM=18.6;MID=28.5
ease=lambda x:(lambda u:u*u*u*(u*(6*u-15)+10))(min(1.,max(0.,x)))
eo=lambda x:1-(1-min(1.,max(0.,x)))**3
ei=lambda x:min(1.,max(0.,x))**3
lerp=lambda a,b,u:a+(b-a)*u
# ---------------------------------------------------------------- films
# key, start, time of source frame0 in the extracted set
N0={k:len(os.listdir('h/'+k)) for k in os.listdir('h')}
START=dict(car=0,orange=1.5,whale=3.0,wave=4.5,ray=6.0,pencil=7.5,pong=8.5,moto=9.5,kings=10.5,cat=12.0,ballet=13.0,rain=14.5,mines=16.98,fly=19.5,tank=19.67,ski=20.7,plane=21.5,dragon=22.83,jelly=23.5,drift=24.55,day=25.5)
@functools.lru_cache(90)
def hero(k,i):
    im=cv2.imread(f'h/{k}/{i:04d}.jpg');assert im is not None,(k,i);return im
@functools.lru_cache(400)
def small(k,i):
    im=cv2.imread(f's/{k}/{i:04d}.jpg');assert im is not None,(k,i);return im
def film(k,t):
    i=int(round((t-START[k])*60));return hero(k,min(N0[k]-1,max(0,i)))
def filmB(t):
    # after the mine: the blast itself, then the view from the air
    return film('mines',t) if t<19.5 else film('fly',t)
NS={k:len(os.listdir('s/'+k)) for k in os.listdir('s')}
def mini(k,t):
    return small(k,min(NS[k]-1,max(0,int(round((t-27.2)*60)))))
# ---------------------------------------------------------------- layout of the cards in the sky
ORDER=['car','orange','whale','wave','ray','pencil','pong','moto','kings','cat','ballet','rain','mines','tank','ski','plane','dragon','jelly','drift','day']
P={'car':(0,0,0),'orange':(2.5,.75,.5),'whale':(4.5,-.75,-.3),'wave':(6.9,.35,.7),'ray':(8.6,-1.35,.1),'pencil':(6.6,-2.3,-.6),'pong':(4.3,-2.75,.5),'moto':(2.0,-2.1,-.2),
'kings':(-.3,-2.9,.6),'cat':(-2.3,-1.75,.9),'ballet':(-4.5,-2.7,.1),'rain':(-5.6,-.95,.8),'mines':(-3.2,.05,-.3),'tank':(-2.5,1.75,.7),'ski':(-.2,2.5,-.2),'plane':(2.2,2.55,.6),'dragon':(4.7,2.2,.0),
'jelly':(4.7,2.2,2.6),'drift':(4.7,2.2,5.2),'day':(4.7,2.2,7.9)}
A={'car':(0,0,0),'orange':(14,-6,4),'whale':(-12,7,-3),'wave':(16,-4,3),'ray':(-14,10,-6),'pencil':(12,8,4),'pong':(-14,5,-3),'moto':(10,-5,5),'kings':(-12,4,-4),'cat':(15,3,3),'ballet':(10,6,-4),
'rain':(-16,-5,5),'mines':(0,0,0),'tank':(-13,-7,-3),'ski':(9,-9,4),'plane':(-10,-6,-2),'dragon':(0,0,0),'jelly':(0,0,0),'drift':(0,0,0),'day':(0,0,0)}
R=lambda y,p,r:Rot.from_euler('YXZ',[y,p,r],degrees=True)
CR={k:R(*A[k]) for k in ORDER};CP={k:np.array(P[k],float) for k in ORDER}
_q=np.random.default_rng(21);FILL=[]
FK=['whale','cat','ray','moto','wave','ski','orange','plane','rain','car','pencil','tank','ballet','dragon','kings','pong','drift']
for n in range(74):
    for _ in range(60):
        p=np.array([_q.uniform(-10,13),_q.uniform(-5.2,5.6),_q.uniform(1.9,6.5)])
        if math.hypot(p[0]-4.7,p[1]-2.2)<1.9:continue
        if all(np.linalg.norm((p-f[0])*[1,1.5,.8])>1.75 for f in FILL):
            FILL.append((p,R(_q.uniform(-24,24),_q.uniform(-14,14),_q.uniform(-9,9)),FK[len(FILL)%len(FK)]));break
for n in range(20):
    a=n*2.4;r_=_q.uniform(2.0,3.0);FILL.append((np.array([4.7+1.35*r_*math.cos(a),2.2+.8*r_*math.sin(a),6.6+n*.24]),R(-32*math.cos(a),0,_q.uniform(-10,10)),FK[(n*5)%len(FK)]))
# ---------------------------------------------------------------- camera: shots relative to a card
# start,end,card,(dist,yaw,pitch,roll,ox,oy) at start and end, whip length into the shot
SH=[(0,2,'car',(1,0,0,0,0,0),(1,0,0,0,0,0),0),
(2,3.5,'orange',(1.20,-13,5,-4,.05,0),(1.10,-5,2,-1.5,0,0),.62),
(3.5,5,'whale',(1.22,11,-7,3,0,.06),(1.08,5,-1,1,0,-.03),.46),
(5,6.5,'wave',(1.16,-14,3,-3,-.05,0),(1.12,-2,0,1,.04,0),.46),
(6.5,8,'ray',(1.10,12,-10,6,0,0),(1.20,-6,4,-5,0,0),.46),
(8,9,'pencil',(1.18,-10,-6,-3,0,.05),(1.10,-3,-2,-1,0,0),.42),
(9,10,'pong',(1.08,12,3,2,0,0),(1.18,6,2,3,.03,0),.42),
(10,11,'moto',(1.16,-11,5,-4,-.06,0),(1.12,4,2,-1,.06,0),.42),
(11,12.5,'kings',(1.22,8,-5,3,0,0),(1.02,0,0,0,0,0),.42),
(12.5,13.5,'cat',(1.18,-15,2,-3,-.08,0),(1.10,-5,0,-1,.06,0),.36),
(13.5,15,'ballet',(1.22,-10,-6,5,0,0),(1.08,6,-2,-3,0,0),.46),
(15,16.5,'rain',(1.0,0,0,-8,0,0),(1.26,8,4,5,0,0),.46),
(16.5,20,'mines',(1.10,0,0,0,0,0),(1.0,0,0,0,0,0),.6),
(20,21,'tank',(1.16,10,4,3,0,0),(1.10,4,2,1,0,0),.34),
(21,22,'ski',(1.14,-8,6,-4,0,0),(1.08,-3,2,2,0,0),.34),
(22,23,'plane',(1.24,9,3,3,0,0),(1.0,0,0,0,0,0),.34),
(23,24,'dragon',(1.02,0,0,0,0,0),(1.0,0,0,0,0,0),.34),
(24,25,'jelly',(1.06,0,0,-12,0,0),(1.0,0,0,8,0,0),.5),
(25,26,'drift',(1.10,0,0,-10,0,0),(1.02,0,0,10,0,0),.5),
(26,27.0,'day',(1.12,0,0,-6,0,0),(1.0,0,0,0,0,0),.5)]
def look(card,v):
    d,y,p,r,ox,oy=v
    q=CR[card]*R(y,p,0)
    c=CP[card]+CR[card].apply([ox,oy,0])
    return c-q.apply([0,0,1.2*d]),q*R(0,0,r)
def shot_pose(i,t):
    a,b,k,u,v,_=SH[i]
    x=(t-a)/(b-a);x=min(1.25,max(-.35,x))
    s=x if k in('car',) else (1-(1-min(1,max(0,x)))**1.7 if x>0 else x*1.7)
    w=[lerp(m,n,s) for m,n in zip(u,v)]
    if k=='car':  # full screen first, then the whole world opens up behind it
        q=ease((t-.95)/1.15);w=[lerp(1,2.05,q),lerp(0,-13,q),lerp(0,6,q),lerp(0,3.5,q),lerp(0,.35,q),lerp(0,.12,q)]
    if k=='mines':
        w=[1.10-.1*ease((t-16.6)/1.6),0,0,0,0,0]
        if t>=BOOM:w=[1.0+.05*math.exp(-(t-BOOM)*3),0,0,2.2*math.sin((t-BOOM)*20)*math.exp(-(t-BOOM)*5),0,0]
    if k=='tank' and t>20.2:
        z=t-20.2;w[0]+=.13*math.exp(-z*7)*math.cos(z*22);w[3]+=3.4*math.exp(-z*6)*math.sin(z*26)
    if k=='ski':w[3]+=360*ease((t-21.16)/.72)
    if k=='pong':
        z=t-9.77
        if z>0:w[3]+=2.4*math.exp(-z*7)*math.sin(z*30);w[0]+=.05*math.exp(-z*8)
    if k in('jelly','drift'):w[0]=lerp(w[0],w[0]*.94,x)
    return look(k,w)
def slerp(a,b,u):return Slerp([0,1],Rot.concatenate([a,b]))(u)
def camera(t):
    if t>=27.0:return finale_cam(t)
    i=max(j for j,s in enumerate(SH) if s[0]<=t+1e-9)
    # a whip is centred just before the beat, so the new film lands on it
    for j in (i,i+1):
        if j==0 or j>=len(SH):continue
        L=SH[j][5];t0=SH[j][0]-L*.72
        if t0<=t<t0+L:
            u=(t-t0)/L;s=ease(u)
            pa,qa=shot_pose(j-1,t);pb,qb=shot_pose(j,t)
            thru=SH[j][2] in('jelly','drift','day')
            if thru:s=ei(u*1.0)*.55+ease(u)*.45
            p=lerp(pa,pb,s);q=slerp(qa,qb,s)
            if not thru:
                gap=np.linalg.norm(CP[SH[j-1][2]]-CP[SH[j][2]])
                p=p+np.array([0,0,-1])*(.36*gap)*math.sin(math.pi*s)
            return p,q
    if i+1<len(SH) and t>=SH[i+1][0]-SH[i+1][5]*.72:i+=1
    return shot_pose(i,t)
# ---------------------------------------------------------------- finale: the films build the year
FC=CP['day'];PW=5.2;TW=PW/5;TH=TW/AR
def finale_cam(t):
    p0,q0=shot_pose(len(SH)-1,27.0)
    s=ease((t-27.0)/1.05)
    d=lerp(1.2,4.75,s)-.38*max(0,t-28.05)/7*1.6
    yaw=lerp(0,-15,s)+13.5*ease((t-27.95)/4.6);pit=lerp(0,5,s)-3.6*ease((t-28)/4)
    kick=.10*math.exp(-(t-MID)*5)*math.cos((t-MID)*24) if t>MID else 0
    q=R(yaw,pit,0);c=FC+np.array([0,lerp(0,.15,s)+.16*ease((t-28.7)/3.2)*0,0])
    return c-q.apply([0,0,d+kick]),q
TILE={}
TO=['whale','tank','ray','cat','moto','orange','wave','day','plane','pencil','ski','kings','drift','jelly','rain','pong','dragon','ballet','mines','car']
for n,k in enumerate(TO):TILE[k]=np.array([(n%5-2)*TW,(1.5-n//5)*TH,0])
def card_state(k,t):
    """position, rotation, scale of a card"""
    if t<26.9:return CP[k],CR[k],1.
    n=TO.index(k)
    if k=='day':
        s=ease((t-27.15)/.85);return lerp(CP[k],FC+TILE[k],s),CR[k],lerp(1,TW/AR,s)
    a0=n*2.39996;u=min(1,max(0,(t-26.95-.017*n)/.74))
    rad=lerp(5.4,0,ease(u)**.8);ang=a0+5.2*(1-u)**1.4
    swirl=FC+np.array([rad*1.25*math.cos(ang),rad*.72*math.sin(ang),lerp(-1.7+.23*(n%7),0,ease(u))])
    s=ease((u-.38)/.62)
    pos=lerp(swirl,FC+TILE[k],s)
    q=slerp(R(50*math.cos(ang),30*math.sin(ang),40*math.sin(a0*3)),R(0,0,0),ease((u-.3)/.7))
    return pos,q,lerp(.62,TW/AR,s)
# ---------------------------------------------------------------- drawing
def proj(pts,cam):
    p,q=cam;v=q.inv().apply(pts-p)
    return v
def corners(pos,q,sc,w=AR,h=1.):
    c=np.array([[-w/2,h/2,0],[w/2,h/2,0],[w/2,-h/2,0],[-w/2,-h/2,0]])*sc
    return pos+q.apply(c)
def homog(quad,cam,tw,th,scale=1.):
    v=proj(quad,cam)
    if (v[:,2]<.04).any():return None
    s=np.stack([v[:,0]/v[:,2]*F+W/2,H/2-v[:,1]/v[:,2]*F],1).astype(np.float32)*scale
    return s
def clip_quad(quad,cam,tw,th):
    """homography even when a corner is behind the lens (built from the plane itself)"""
    p,q=cam;M=q.inv().as_matrix()
    o=quad[0];ex=(quad[1]-quad[0])/tw;ey=(quad[3]-quad[0])/th
    G=np.stack([M@ex,M@ey,M@(o-p)],1)
    K=np.array([[F,0,W/2],[0,-F,H/2],[0,0,1.]])
    return K@G
def mask_round(w,h,r):
    m=Image.new('L',(w*2,h*2),0);ImageDraw.Draw(m).rounded_rectangle((0,0,2*w-1,2*h-1),r*2,fill=255)
    return np.asarray(m.resize((w,h),Image.LANCZOS))
ROUND=mask_round(1920,1080,34)
E1=ROUND.astype(np.float32)-cv2.erode(ROUND,np.ones((7,7)),iterations=1,borderType=cv2.BORDER_CONSTANT,borderValue=0)
EDGE=cv2.GaussianBlur(E1,(0,0),1.2)/255*np.linspace(1.05,.25,1080,dtype=np.float32)[:,None]
ROUNDf=ROUND.astype(np.float32)/255
def warp(canvas,tex,alpha,quad,cam,op=1.,add=False,edge=None,blur=0,bias=(0,0,0)):
    th,tw=tex.shape[:2]
    v=proj(quad,cam)
    if v[:,2].max()<.05:return
    Hm=clip_quad(quad,cam,tw,th)
    near=v[:,2].min()<.05
    if near:x0,y0,x1,y1=0,0,W,H
    else:
        s=np.stack([v[:,0]/v[:,2]*F+W/2,H/2-v[:,1]/v[:,2]*F],1)
        x0,y0=np.floor(s.min(0)-2-3*blur);x1,y1=np.ceil(s.max(0)+2+3*blur)
        area=cv2.contourArea(s.astype(np.float32))
        x0,y0,x1,y1=int(max(0,x0)),int(max(0,y0)),int(min(W,x1)),int(min(H,y1))
        if x1-x0<3 or y1-y0<3:return
        sc=math.sqrt(max(area,1)/(tw*th))
        if sc<.55: # shrink first, avoids shimmer
            f=max(sc*1.25,.05);nw,nh=max(8,int(tw*f)),max(8,int(th*f))
            tex=cv2.resize(tex,(nw,nh),interpolation=cv2.INTER_AREA);alpha=cv2.resize(alpha,(nw,nh),interpolation=cv2.INTER_AREA)
            if edge is not None:edge=cv2.resize(edge,(nw,nh),interpolation=cv2.INTER_AREA)
            Hm=Hm@np.diag([tw/nw,th/nh,1]);tw,th=nw,nh
    T=np.array([[1,0,-x0],[0,1,-y0],[0,0,1.]])@Hm
    size=(x1-x0,y1-y0)
    if near: # drop everything behind the lens
        pass
    c=cv2.warpPerspective(tex,T,size,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE if not add else cv2.BORDER_CONSTANT).astype(np.float32)
    a=cv2.warpPerspective(alpha,T,size,flags=cv2.INTER_LINEAR)
    if near:
        inv=np.linalg.inv(T);yy=np.arange(size[1])[:,None];xx=np.arange(size[0])[None]
        a=a*((inv[2,0]*xx+inv[2,1]*yy+inv[2,2])*np.sign(np.linalg.det(inv)) !=0)
    if bias!=(0,0,0):c+=np.array(bias,np.float32)
    if edge is not None:
        e=cv2.warpPerspective(edge,T,size,flags=cv2.INTER_LINEAR);c+=e[...,None]*np.array([235,225,215],np.float32)*.75
    if blur>.6:
        c=cv2.GaussianBlur(c*a[...,None],(0,0),blur);a=cv2.GaussianBlur(a,(0,0),blur);roi=canvas[y0:y1,x0:x1]
        roi*=(1-a*op)[...,None];roi+=c*op;return
    roi=canvas[y0:y1,x0:x1]
    if add:roi+=c*(a*op)[...,None]
    else:
        a=(a*op)[...,None];roi*=(1-a);roi+=c*a
# glow sprite of a card
gy,gx=np.mgrid[-1:1:90j,-1:1:160j];GLOW=np.clip(1-np.maximum(np.abs(gx),np.abs(gy)),0,1)**1.6
GLOW=cv2.GaussianBlur(GLOW.astype(np.float32),(0,0),6)
# ---- sky
rng=np.random.default_rng(2027)
ST=rng.normal(size=(5200,3));ST/=np.linalg.norm(ST,axis=1)[:,None];ST=ST[ST[:,1]>-.10]
SB=rng.pareto(2.3,len(ST))*.55+.18;SB=np.minimum(SB,3.2)
SC=np.stack([rng.uniform(.85,1.1,len(ST)),rng.uniform(.82,.95,len(ST)),rng.uniform(.7,1.05,len(ST))],1)
def fbm(n,seed):
    r=np.random.default_rng(seed);o=np.zeros((n,n),np.float32);a=1
    for k in (4,8,16,32,64,128,256):
        g=r.random((k,k),dtype=np.float32);g=np.pad(g,2,mode='wrap')
        z=cv2.resize(g,None,fx=n/k,fy=n/k,interpolation=cv2.INTER_CUBIC);m=2*n//k;o+=a*z[m:m+n,m:m+n];a*=.55
    o-=o.min();return o/o.max()
CL=fbm(1024,5);CL2=fbm(1024,9)
_l=np.clip((CL-.40)*2.4,0,1);_g=cv2.Sobel(cv2.GaussianBlur(CL,(0,0),4),cv2.CV_32F,0,1,ksize=3)
CT=np.clip(.55*_l+.22+_g*7,0,1.25).astype(np.float32)
def pal(t):
    # last evening of the year: sunset at the start, midnight at the end. BGR
    k=ease((t-1)/17.5)
    top=lerp(np.array([92,46,40.]),np.array([40,17,9.]),k);mid=lerp(np.array([128,88,150.]),np.array([86,46,30.]),k);hor=lerp(np.array([96,150,252.]),np.array([122,82,66.]),k)
    cl=lerp(np.array([138,142,232.]),np.array([122,84,62.]),k)
    return top,mid,hor,cl,k
Yg,Xg=np.mgrid[0:270,0:480].astype(np.float32);DX=(Xg+.5)*4-W/2;DY=H/2-(Yg+.5)*4
def sky(t,cam,flash):
    p,q=cam;M=q.as_matrix()
    x=M[0,0]*DX+M[0,1]*DY+M[0,2]*F;y=M[1,0]*DX+M[1,1]*DY+M[1,2]*F;z=M[2,0]*DX+M[2,1]*DY+M[2,2]*F
    n=np.sqrt(x*x+y*y+z*z);el=y/n
    top,mid,hor,cl,k=pal(t)
    a=np.clip(el/.16,0,1)[...,None]**.7;b=np.clip((el-.1)/.62,0,1)[...,None]
    c=hor*(1-a)+mid*a;c=c*(1-b)+top*b
    sun=np.exp(-((x/n-.12)**2+(el-.01)**2)/.09)*(z>0);c=c+sun[...,None]*np.array([60,120,235.])*(1-k)*.8
    # sea of clouds
    down=el<-.004
    hgt=(p[1]+6.2);tt=np.where(down,-hgt/np.minimum(y,-1e-3),0)
    u=(p[0]+x*tt)*26+t*5;v=(p[2]+z*tt)*26
    m=cv2.remap(CT,np.mod(u,1023).astype(np.float32),np.mod(v,1023).astype(np.float32),cv2.INTER_LINEAR)
    m2=cv2.remap(CL2,np.mod(u*.23,1023).astype(np.float32),np.mod(v*.23,1023).astype(np.float32),cv2.INTER_LINEAR)
    dist=np.clip(tt*F/60/14,0,1);m=lerp(m*(.55+.9*m2),.62,np.clip(-1/np.minimum(el,-1e-4)/26,0,1)**.8)
    sea=cl*(m[...,None]*1.15)
    f=np.clip((-el)/.10,0,1)[...,None]**.8;sea=hor*.92*(1-f)+sea*f
    c=np.where(down[...,None],sea,c)
    if flash is not None:c=c*(1+0)+flash*(.35+.65*np.where(down,m,.35*(1-np.clip(el,0,1))))[...,None]
    c=cv2.GaussianBlur(c.astype(np.float32),(0,0),1.1)
    out=cv2.resize(c,(W,H),interpolation=cv2.INTER_CUBIC)
    # stars
    op=.18+.82*k
    v=ST@M;ok=v[:,2]>.05;sx=v[ok,0]/v[ok,2]*F+W/2;sy=H/2-v[ok,1]/v[ok,2]*F;g=(sx>1)&(sx<W-3)&(sy>1)&(sy<H-3)
    sx,sy=sx[g],sy[g];br=SB[ok][g]*op*np.clip((ST[ok][g][:,1]+.02)/.25,0,1)*(.8+.2*np.sin(t*3+sx*.7));co=SC[ok][g]
    ix=sx.astype(int);iy=sy.astype(int);fx=sx-ix;fy=sy-iy
    lay=np.zeros((H,W,3),np.float32)
    for dx,dy,w_ in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
        np.add.at(lay,(iy+dy,ix+dx),(w_*br)[:,None]*co*210)
    out+=lay
    return out
# ---- shards of the mine card
def tri_mesh():
    r=np.random.default_rng(4);c=np.array([.52,.60]);pts=[(0,0),(1,0),(1,1),(0,1)]
    for q in np.linspace(0,1,8)[1:-1]:pts+=[(q,0),(q,1)]
    for q in np.linspace(0,1,5)[1:-1]:pts+=[(0,q),(1,q)]
    for rad,n in((.10,7),(.22,11),(.37,13)):
        for j in range(n):
            a=2*math.pi*(j+r.uniform(-.25,.25))/n;x=c+rad*np.array([math.cos(a),math.sin(a)*1.3])*r.uniform(.85,1.15)
            if .03<x[0]<.97 and .03<x[1]<.97:pts.append(tuple(x))
    sd=cv2.Subdiv2D((-1,-1,1923,1083))
    P2=[(float(np.clip(x*1920,0,1919.5)),float(np.clip(y*1080,0,1079.5))) for x,y in pts]
    for q in P2:sd.insert(q)
    out=[]
    for tr in sd.getTriangleList():
        z=tr.reshape(3,2)
        if (z>=-.5).all() and (z[:,0]<=1920).all() and (z[:,1]<=1080).all():out.append(z)
    return out,c*np.array([1920,1080])
TRI,TC=tri_mesh()
SHM=[]
_r=np.random.default_rng(11)
for z in TRI:
    m=np.zeros((1080,1920),np.uint8);cv2.fillConvexPoly(m,np.round(z*16).astype(np.int32),255,cv2.LINE_AA,4)
    x0,y0=np.maximum(np.floor(z.min(0)).astype(int)-2,0);x1,y1=np.minimum(np.ceil(z.max(0)).astype(int)+3,[1920,1080])
    c=z.mean(0);d=(c-TC)/1080;L=np.linalg.norm(d)+.05
    SHM.append((x0,y0,x1,y1,m[y0:y1,x0:x1].astype(np.float32)/255,c,np.array([d[0]/L,-d[1]/L,0])*_r.uniform(1.1,2.3)+np.array([0,.35,-_r.uniform(1.0,3.4)/(.6+L)]),_r.uniform(-1,1,3)*_r.uniform(3,9)))
def shards(canvas,tex,t,cam):
    z=t-BOOM;pos,q,sc=card_state('mines',t);items=[]
    for x0,y0,x1,y1,m,c,vel,spin in SHM:
        cen=np.array([(c[0]-960)/1080,(540-c[1])/1080,0])
        e=(1-math.exp(-z*2.6))/2.6
        o=pos+cen+vel*e*1.25+np.array([0,-1.6*z*z,0])
        rot=Rot.from_rotvec(spin*z)
        quad=np.array([[(x0-c[0]),(c[1]-y0),0],[(x1-c[0]),(c[1]-y0),0],[(x1-c[0]),(c[1]-y1),0],[(x0-c[0]),(c[1]-y1),0]])/1080
        items.append((proj((o)[None],cam)[0,2],x0,y0,x1,y1,m,o+rot.apply(quad),rot.apply([0,0,1])))
    op=1-ease((z-.55)/.45)
    for dep,x0,y0,x1,y1,m,quad,nn in sorted(items,key=lambda a:-a[0]):
        if dep<.12:continue
        li=float(45*(abs(nn[2])-.8)+60*max(0,nn[1]))*min(1,z*6)
        warp(canvas,tex[y0:y1,x0:x1],m,quad,cam,op=op*min(1,(dep-.12)/.25),bias=(li,li,li))
# ---- sword cut of the kings card
SLASH=12.02
def cut_masks():
    yy,xx=np.mgrid[0:1080,0:1920].astype(np.float32);d=(xx-960)*.42+(yy-540)*.907
    a=np.clip(.5-d,0,1);return ROUNDf*a,ROUNDf*(1-a),d
CA,CB,CD=cut_masks();CEDGE=np.exp(-(CD/5)**2)*ROUNDf
def sliced(canvas,tex,t,cam):
    z=t-SLASH;pos,q,sc=card_state('kings',t);e=eo(z/.55)*.10+ei((z-.16)/.42)*1.5
    n=np.array([.42,-.907,0]);al=np.array([.907,.42,0])
    for m,s in((CA,-1),(CB,1)):
        off=q.apply(n*s*e*.62+al*s*e*.55+np.array([0,0,-.35*e]))
        rr=q*Rot.from_rotvec(np.array([.35*s,.25*s,-.5*s])*e)
        warp(canvas,tex,m,corners(pos+off,rr,sc),cam,edge=EDGE)
        if z<.4:warp(canvas,np.full((1080,1920,3),255,np.uint8),(CEDGE*m).astype(np.float32),corners(pos+off,rr,sc),cam,op=2.2*math.exp(-z*7),add=True)
    if z<.16: # the blade itself
        u=z/.09;c0=pos+q.apply(-al*1.25+np.array([0,0,-.02]));c1=pos+q.apply(al*1.25+np.array([0,0,-.02]))
        v=proj(np.stack([lerp(c0,c1,max(0,u-.8)),lerp(c0,c1,min(1,u))]),cam);s=[(int((a[0]/a[2]*F+W/2)*8),int((H/2-a[1]/a[2]*F)*8)) for a in v]
        l=np.zeros((H,W,3),np.uint8);cv2.line(l,s[0],s[1],(255,250,240),7,cv2.LINE_AA,3)
        lf=l.astype(np.float32);canvas+=(lf+cv2.GaussianBlur(lf,(0,0),14)*3)*(1-ei(z/.16))
# ---- numbers
def glyphs(txt,w=1920,h=864):
    f=ImageFont.truetype(str(HERE/'fonts/Poppins-Bold.ttf'),800)
    im=Image.new('L',(w*2,h*2),0);d=ImageDraw.Draw(im);bb=[]
    adv=[f.getbbox(c) for c in txt];tw=sum(b[2]-b[0] for b in adv)+3*44;sc=1
    f=ImageFont.truetype(str(HERE/'fonts/Poppins-Bold.ttf'),1560)
    b2=[f.getbbox(c) for c in txt];cell=max(b[2]-b[0] for b in b2);tot=4*cell+3*14;x=(w*2-tot)//2;out=[]
    yo=h-(b2[1][1]+b2[1][3])/2
    for c,b in zip(txt,b2):
        im=Image.new('L',(w*2,h*2),0);ImageDraw.Draw(im).text((x+(cell-(b[2]-b[0]))/2-b[0],yo),c,font=f,fill=255)
        out.append((np.asarray(im.resize((w,h),Image.LANCZOS)).astype(np.float32)/255,(x/2,(x+cell)/2)));x+=cell+14
    return out
G6=glyphs('2026');G7=glyphs('2027');PH=PW*864/1920
def rim(m):
    e=np.clip(m-cv2.erode(m,np.ones((5,5))),0,1);return cv2.GaussianBlur(e,(0,0),.9)*np.linspace(1.5,.5,m.shape[0],dtype=np.float32)[:,None]
def mosaic(t):
    o=np.zeros((864,1920,3),np.uint8)
    for n,k in enumerate(TO):
        i,j=n%5,n//5;o[j*216:j*216+216,i*384:i*384+384]=cv2.resize(mini(k,t),(384,216),interpolation=cv2.INTER_AREA)
    return o
BASE=np.max([g[0] for g in G6[:3]],0);RB=rim(BASE);R6=rim(G6[3][0]);R7=rim(G7[3][0])
@functools.lru_cache(4)
def _mos(i):return mosaic(i/60)
def number(canvas,t,cam,light):
    tex=_mos(int(round(t*60)));s=ease((t-28.02)/.26)
    tex=cv2.convertScaleAbs(tex,alpha=1.08+.22*light,beta=16+20*light);tex=np.maximum(tex,np.array([62,48,44],np.uint8))
    I=R(0,0,0);dep=.24*s
    def plate(m,rm,quadf,op=1.):
        for z in np.linspace(1,.12,7):
            warp(canvas,np.full((432,960,3),(66*(1-z)+34,44*(1-z)+20,38*(1-z)+14),np.uint8),cv2.resize(m,(480,216),interpolation=cv2.INTER_AREA) if 0 else m[::2,::2],quadf(z*dep),cam,op=op) if s>0 else None
        warp(canvas,tex,m,quadf(0),cam,op=op,edge=rm*(1.5+1.2*light))
    def flat(z):return corners(FC+np.array([0,0,z]),I,1,PW,PH)
    full=1-s
    if full>0:
        warp(canvas,tex,np.ones((864,1920),np.float32),flat(0),cam,op=full)
    plate(BASE,RB,flat)
    # last digit turns over at midnight
    a=(t-(MID-.16))/.34
    if a<=0:plate(G6[3][0],R6,flat);return
    ang=180*(ease(a)+(.05*math.sin(max(0,t-MID-.18)*22)*math.exp(-max(0,t-MID-.18)*7) if a>1 else 0))
    first=ang<90;m,rm=(G6[3][0],R6) if first else (G7[3][0],R7)
    th=math.radians(ang if first else ang-180)
    def turned(z):
        c=corners(np.array([0,0,z]),I,1,PW,PH);q=Rot.from_rotvec([th,0,0]);return FC+q.apply(c)
    plate(m,rm,turned)
# ---- fireworks: the real burst from One More Look, sky removed
_b=cv2.resize(cv2.imread('h/fw/0100.jpg').astype(np.float32),(960,540));FBG=cv2.GaussianBlur(cv2.erode(_b,np.ones((25,25))),(0,0),30)
@functools.lru_cache(150)
def burst(i):
    im=cv2.imread(f'h/fw/{i:04d}.jpg').astype(np.float32)
    im=cv2.resize(im,(960,540),interpolation=cv2.INTER_AREA)
    d=np.clip(im-FBG-26,0,255)*1.4;d=np.clip(d-cv2.GaussianBlur(cv2.erode(d,np.ones((13,13))),(0,0),9)*.9*min(1,(i/45)**2),0,255);d*=np.clip((d.max(2,keepdims=True)-14)/40,0,1);yy,xx=np.mgrid[-1:1:540j,-1:1:960j];r=np.sqrt((xx*.98)**2+(yy*.98)**2)
    return (d*np.clip((.97-r)/.2,0,1)[...,None]).astype(np.float32)
TINT=[(1,1,1),(1.9,.95,.6),(.55,.72,1.35),(1.3,.55,1.25),(.75,1.25,.7),(1.7,1.25,.55)]
_f=np.random.default_rng(8);FW=[(MID,.2,2.25,7.5,7.4,0,0)]
for j,(tt) in enumerate([28.98,29.25,29.5,29.98,30.24,30.5,30.98,31.24,31.5,31.98,32.4,32.75,33.1,33.5,33.9,29.75,30.75,31.75,32.1]):
    side=-1 if j%2 else 1
    FW.append((tt,side*_f.uniform(1.5,6.4),_f.uniform(1.5,3.9),_f.uniform(8.5,12.5),_f.uniform(4.2,7.6),1+j%5,_f.uniform(0,360)))
def fireworks(canvas,t,cam):
    fl=np.zeros(3)
    for tt,x,y,z,size,c,rot in FW:
        g=t-tt
        if -.62<g<0: # rising spark
            u=1+g/.62
            pts=[FC+np.array([x*.94+.1*math.sin(9*w),lerp(-5.5,y,1-(1-w)**1.8),z]) for w in np.linspace(max(0,u-.16),u,9)]
            v=proj(np.array(pts),cam)
            for a in range(8):
                p1,p2=[(int((q[0]/q[2]*F+W/2)*8),int((H/2-q[1]/q[2]*F)*8)) for q in (v[a],v[a+1])]
                lay=(a+1)/8;cv2.line(canvas,p1,p2,(120*lay+60,190*lay+30,255*lay),1+a//4,cv2.LINE_AA,3)
        i=int(g*60)
        if g>=0 and i<136:
            b=burst(i)*np.array(TINT[c],np.float32);tail=1-ease((g-1.7)/.56)
            quad=corners(FC+np.array([x,y,z]),cam[1]*R(0,0,rot),size)
            warp(canvas,b,np.ones((540,960),np.float32),quad,cam,op=lerp(1.35,.72,ease(g/.55))*tail,add=True)
        if g>=0:fl+=np.array(TINT[c])*np.array([60,130,220])*math.exp(-g*5)*(1.0 if c==0 else .16)
    return fl
def flash_at(t):
    fl=np.zeros(3)
    for tt,x,y,z,size,c,rot in FW:
        g=t-tt
        if g>=0:fl+=np.array(TINT[c])*np.array([60,130,220])*math.exp(-g*5)*(1.0 if c==0 else .16)
    return fl if fl.sum()>1 else None
# ---- closing words
def words():
    im=Image.new('L',(1920,200),0);d=ImageDraw.Draw(im);f=ImageFont.truetype(str(HERE/'fonts/Poppins-Medium.ttf'),70)
    s='thank you for being here';w=d.textlength(s,font=f);x=(1920-w)/2;pos=[]
    for ch in s:pos.append(x);d.text((x,50),ch,font=f,fill=255);x+=d.textlength(ch,font=f)
    return np.asarray(im).astype(np.float32)/255,(1920-w)/2,(1920+w)/2
WD,WX0,WX1=words();WXX=np.arange(1920,dtype=np.float32)[None]
ADD={'jelly','drift'}
def tex_of(k,t):
    if t>=27.2:return mini(k,t)
    if k=='mines' and t>=BOOM:return filmB(t)
    return film(k,t)
HT=dict((s[2],(s[0],s[1])) for s in SH)
def scene(t):
    cam=camera(t);fl=flash_at(t) if t>=MID else None
    c=sky(t,cam,fl)
    if t>=27.8:fireworks(c,t,cam)
    if t>=28.03:
        number(c,t,cam,math.exp(-(t-MID)*3.2) if t>MID else 0)
    else:
        items=[]
        for k in ORDER:
            pos,q,sc=card_state(k,t)
            # the last four sit one behind the other and only exist while we fly through them
            if k in('jelly','drift','day') and t<{'jelly':23.4,'drift':24.4,'day':25.4}[k]:continue
            if 23.45<t<26.9 and k not in('dragon','jelly','drift','day'):continue
            if k in('dragon','jelly','drift') and t>{'dragon':24.12,'jelly':25.12,'drift':26.12}[k] and t<26.9:continue
            if t>=26.9 and k!='day' and t<27.0:continue
            v=proj(pos[None],cam)[0]
            if v[2]<-.9:continue
            items.append((np.linalg.norm(v),k,pos,q,sc))
        if t<26.95:
            for n,(pos,q,k) in enumerate(FILL):
                v=proj(pos[None],cam)[0]
                if v[2]<.7 or abs(v[0])>v[2]*1.5+1 or abs(v[1])>v[2]*1.1+1:continue
                items.append((np.linalg.norm(v),'#'+k,pos,q,.92))
        items.sort(key=lambda a:-a[0])
        hero_d=min([i[0] for i in items]+[9])
        for d,k,pos,q,sc in items:
            if k[0]=='#':
                tun=pos[2]>6.55
                if tun and t<24.8:continue
                k=k[1:];im=small(k,int((t*60+97*len(k))%460));fade=1/(1+max(0,d-3)*.10)
                warp(c,im,RS,corners(pos,q,sc),cam,op=.95*ease((d-.7)/.8)*(ease((t-24.8)/.25) if tun else 1),blur=min(7,max(0,(d-3.2)*.55)),edge=ES*.6);continue
            tex=tex_of(k,t);quad=corners(pos,q,sc);add=k in ADD and t<26.9
            op=1.
            if t>=27.0 and k!='day':op=ease((t-27.0)/.14)
            if k in('jelly','drift','day') and t<26.9:
                t0={'jelly':23.4,'drift':24.4,'day':25.4}[k];op=ease((t-t0)/.35)
            blur=0
            if t<26.9 and d>2.6:blur=min(9.,(d-2.6)*1.5)
            if d<.62 and add:op*=max(0,(d-.12)/.5)
            if k=='dragon' and 23.7<t<26: # dive into the pupil
                op*=1-ease((t-23.80)/.25)
            if not add and sc>.3:
                m=tex[::120,::120].reshape(-1,3).mean(0) if tex.shape[0]>500 else tex[::30,::30].reshape(-1,3).mean(0)
                warp(c,np.broadcast_to(np.float32(m),(90,160,3)).copy(),GLOW,corners(pos+q.apply([0,0,.12]),q,sc*1.55),cam,op=.55*op,add=True)
            al,ed=(ROUNDf,EDGE) if tex.shape[0]==1080 else (RS,ES)
            if add:al,ed=FULLA,None
            if k=='kings' and SLASH<=t<26:
                sliced(c,tex,t,cam);continue
            if k=='mines' and t>=BOOM:tex=cv2.convertScaleAbs(tex,alpha=1-.42*math.exp(-(t-BOOM)*3))
            warp(c,tex,al,quad,cam,op=op,add=add,edge=None if (k in('mines','dragon') and t>16.5) else ed,blur=blur)
            if k=='mines' and BOOM<=t<BOOM+1.05:shards(c,hero('mines',96),t,cam)
    if t>=30.2:
        g=ease((t-30.2)/1.6);xx=(WXX-WX0)/(WX1-WX0);m=WD*np.clip((g*1.35-xx)/.35,0,1);y0=int(868-14*(1-ease((t-30.2)/1.4)))
        soft=cv2.GaussianBlur(m,(0,0),9);roi=c[y0:y0+200]
        roi*=(1-.55*np.clip(cv2.GaussianBlur(m,(0,0),16)*2,0,1))[...,None];roi*=(1-m)[...,None];roi+=m[...,None]*np.array([246,250,255],np.float32)+soft[...,None]*np.array([40,60,80],np.float32)
    return c
RS=cv2.resize(ROUNDf,(480,270),interpolation=cv2.INTER_AREA);ES=cv2.resize(EDGE,(480,270),interpolation=cv2.INTER_AREA)*1.3
_v=np.ones((1080,1920),np.float32)
_yy,_xx=np.mgrid[-1:1:1080j,-1:1:1920j];FULLA=np.clip((1-np.maximum(np.abs(_xx),np.abs(_yy)))/.10,0,1).astype(np.float32);VIG=(1-.17*(_xx**2*.7+_yy**2*.6)**1.3).astype(np.float32)[...,None]
def speed(t):
    a,b=camera(max(0,t-.25/60)),camera(t+.25/60)
    ang=(a[1].inv()*b[1]).magnitude();dp=np.linalg.norm(a[0]-b[0])
    s=(ang*F+dp*F/1.6)*1.0
    if 26.95<t<28.05:s=max(s,34)
    if MID-.18<t<MID+.22:s=max(s,26)
    if BOOM<t<BOOM+.5 or SLASH<t<SLASH+.5:s=max(s,18)
    return s
def frame(i,sub=None):
    t=i/60;n=sub or int(min(10,max(1,round(speed(t)/8))))
    acc=None
    for j in range(n):
        tt=t+((j+.5)/n-.5)*(.5/60) if n>1 else t
        x=scene(max(0,tt));acc=x if acc is None else acc+x
    c=acc/n
    # bloom and film finish
    if 0<=t-BOOM<.12:c+=np.array([150,205,245])*(1-(t-BOOM)/.12)*.5
    if 0<=t-MID<.2:c+=np.array([150,205,255])*(1-(t-MID)/.2)**2*.42
    b=cv2.resize(np.clip(c-198,0,400),(480,270),interpolation=cv2.INTER_AREA);b=cv2.GaussianBlur(b,(0,0),5)*.5+cv2.GaussianBlur(b,(0,0),18)*.5
    k=ease((t-1.0)/.6)
    if t<27:k*=.45
    c=c+cv2.resize(b,(W,H),interpolation=cv2.INTER_LINEAR)*.55*k
    c*=1-(1-VIG)*k
    if t>DUR-.7:c*=1-ease((t-(DUR-.7))/.66)
    c+=np.random.default_rng(i).normal(0,.9,(H,W,1)).astype(np.float32)
    return np.clip(c+.5,0,255).astype(np.uint8)
def part(job):
    import subprocess
    a,b,out=job
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1920x1080','-r','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','ultrafast','-qp','8',out],stdin=subprocess.PIPE)
    for i in range(a,b):p.stdin.write(frame(i).tobytes())
    p.stdin.close()
    if p.wait():raise RuntimeError(out)
    print(out,flush=True);return out
if __name__=='__main__':
    import subprocess
    from multiprocessing import Pool
    if sys.argv[1:2]==['still']:
        cv2.imwrite(str(HERE/'still.jpg'),frame(round(float(sys.argv[2])*FPS)));print('still.jpg');sys.exit()
    if sys.argv[1:2]!=['film']:sys.exit(__doc__)
    with Pool() as pool:names=pool.map(part,[(a,min(NF,a+60),f'part{a:04d}.mkv') for a in range(0,NF,60)],chunksize=1)
    Path('parts.txt').write_text(''.join(f"file '{n}'\n" for n in names))
    out=HERE.parent/'rebuilt.mp4'
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i','parts.txt','-i',str(HERE.parent/'2026-in-35-seconds.mp4'),'-map','0:v','-map','1:a',
        '-c:v','libx264','-preset','medium','-crf','15','-maxrate','24M','-bufsize','30M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','copy','-movflags','+faststart',str(out)],check=True)
    print(out)
