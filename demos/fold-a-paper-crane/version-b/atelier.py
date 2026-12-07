import math
from pathlib import Path
import numpy as np
from paper import unit, spline, ease


def paper_texture():
    from PIL import Image, ImageDraw
    n=1536
    rng=np.random.default_rng(8314)
    rough=(rng.standard_normal((n,n))*10+128)
    for size,amp in [(12,13),(48,8),(230,6)]:
        small=Image.fromarray(np.uint8(rng.uniform(0,255,(size,size))))
        rough+=(np.array(small.resize((n,n),Image.Resampling.BICUBIC)).astype(float)-127)*amp/100
    rough=Image.fromarray(np.uint8(np.clip(rough,0,255)))
    d=ImageDraw.Draw(rough)
    for _ in range(34000):
        x,y=rng.integers(0,n,2); l=rng.uniform(2,18); a=rng.normal(.34,.9)
        dx,dy=l*np.cos(a),l*np.sin(a)
        d.line([(x,y),(x+dx*.6,y+dy*.6+1),(x+dx,y+dy)],fill=int(rng.uniform(75,178)),width=int(rng.choice([1,1,1,2])))
    foil=Image.new('L',(n,n)); ink=Image.new('L',(n,n))
    f=ImageDraw.Draw(foil); d=ImageDraw.Draw(ink)
    # A hand-blocked seigaiha band dissolves into little islands of metallic ink.
    step=99
    for j in range(-2,34):
        for i in range(-2,19):
            x=(i+.5*(j%2))*step; y=j*step*.46
            k=(y/n-.28-.32*np.sin(x/n*6.2+.36))
            if abs(k)>.25 or rng.uniform()<(max(0,abs(k)-.09)*3.6):
                continue
            for rr in [.48,.365,.253,.139]:
                r=rr*step
                box=(int(x-r),int(y-r),int(x+r),int(y+r))
                d.arc(box,184,356,fill=175,width=3)
                f.arc(box,192,349,fill=int(rng.uniform(130,230)),width=2)
    for _ in range(2700):
        x,y=rng.uniform(0,n,2)
        l=rng.uniform(.7,4.6)
        f.polygon([(x,y),(x+l,y-l*.28),(x+l*.62,y+l*.52)],fill=int(rng.uniform(88,240)))
    # A broken vermilion plum twig, drawn in reserve near the opposite corner.
    def twig(x,y,l,a,w,depth):
        px,py=x,y
        for ii in range(4):
            a+=rng.uniform(-.115,.13)
            x+=l*np.cos(a)/4; y+=l*np.sin(a)/4
            d.line((px,py,x,y),fill=175,width=max(1,int(w*(1-ii*.09))))
            if depth and ii in (1,3):
                twig(x,y,l*rng.uniform(.48,.72),a+(-1 if ii==1 else 1)*rng.uniform(.48,.9),w*.58,depth-1)
            px,py=x,y
        if not depth:
            for _ in range(2):
                xx=x+rng.uniform(-15,14); yy=y+rng.uniform(-14,14); sz=rng.uniform(6,13)
                for j in range(5):
                    aa=j*2*np.pi/5+1
                    cx,cy=xx+sz*.65*np.cos(aa),yy+sz*.65*np.sin(aa)
                    d.ellipse((cx-sz*.46,cy-sz*.46,cx+sz*.46,cy+sz*.46),fill=225)
                f.ellipse((xx-2.5,yy-2.5,xx+2.5,yy+2.5),fill=245)
    twig(-18,.91*n,270,-.35,9,3)
    return np.array(Image.merge('RGB',(rough,foil,ink)))


class Atelier:
    def __init__(self):
        self.v=[]
        self.rng=np.random.default_rng(918)
        # Long planks of blue-black smoked oak; the front has a brass pin line.
        for i in range(13):
            y=-4.6+i*.551
            self.box((-5.8,y,-.32),(5.8,y+.548,0),3,self.rng.uniform(.90,1.06))
        self.box((-5.79,-4.604,-.082),(5.79,-4.598,-.070),6,.7)
        # Deep reveal and two stationary shoji leaves flank an open middle bay.
        for x0,x1 in [(-18,-4.5),(5.2,18)]:
            self.box((x0,4.68,-5),(x1,4.91,9.3),5)
        self.box((-18,4.68,-5),(18,4.91,-.24),5)
        self.box((-18,4.68,5.15),(18,4.91,9.3),5)
        for x in (-4.50,5.11):
            self.box((x,4.46,-.32),(x+.12,4.99,5.20),4)
        for z in (-.27,5.05):
            self.box((-4.57,4.37,z),(5.30,5.08,z+.15),4)
        self.box((-4.60,4.32,-.125),(5.31,5.10,-.085),7)
        for left,right in [(-4.43,-2.72),(3.94,5.17)]:
            self.box((left,4.756,-.12),(right,4.79,5.13),8)
            for x in np.linspace(left,right,6):
                self.box((x-.019,4.67,-.12),(x+.019,4.82,5.13),4,.87)
            for z in np.arange(.2,5.15,.57):
                self.box((left,4.663,z),(right,4.82,z+.029),4,.89)
            for x in (left,right):
                self.box((x-.05,4.61,-.12),(x+.05,4.84,5.13),4,1.17)
        # Thrown stoneware, waterline and a branched cutting on the left.
        x,y=-2.86,1.13
        self.lathe(x,y,[(0,.195),(.035,.256),(.10,.265),(.17,.34),(.33,.376),
                        (.47,.335),(.56,.228),(.625,.107),(.77,.091),(.80,.108),(.835,.105),(.835,.072),(.72,.072)],9)
        self.lathe(x,y,[(.812,.106),(.826,.108)],6,.58)
        self.branch(np.array([x,y,.73]),unit([-.32,.16,1]),.92,.024,3)
        self.branch(np.array([x+.02,y,.74]),unit([.39,.17,1]),.74,.020,3)
        # A small tea bowl with an unglazed foot, celadon lip and dark tea.
        x,y=2.90,1.11
        self.lathe(x,y,[(.012,0),(.012,.25),(.026,.34),(.047,.48),(.07,.53),(.084,.52),(.078,.39),(.061,0)],13)
        self.lathe(x,y,[(.07,.146),(.094,.17),(.15,.16),(.177,.23),(.25,.292),(.35,.33),
                        (.432,.34),(.45,.336),(.45,.31),(.419,.308),(.27,.25),(.21,.14),(.20,0)],9,.94)
        self.lathe(x,y,[(.421,.338),(.431,.341)],6,.78)
        self.lathe(x,y,[(.37,0),(.37,.296),(.374,.303)],14)
        self.terrain()
        self.data=np.asarray(self.v,dtype='f4')

    def tri(self,a,b,c,m,shade=1,norm=None):
        a,b,c=map(np.asarray,(a,b,c))
        n=unit(np.cross(b-a,c-a)) if norm is None else norm
        for p in (a,b,c):
            self.v.append((*p,*n,0,0,m,shade))

    def quad(self,a,b,c,d,m,s=1):
        self.tri(a,b,c,m,s); self.tri(a,c,d,m,s)

    def box(self,lo,hi,m,s=1):
        x,y,z=lo; X,Y,Z=hi
        p=[(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]
        for ids in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            self.quad(*(p[i] for i in ids),m,s)

    def lathe(self,x,y,rings,m,s=1):
        for (z,r),(Z,R) in zip(rings,rings[1:]):
            for i in range(64):
                a=i*np.pi/32; b=(i+1)*np.pi/32
                pts=[(x+r*np.cos(a),y+r*np.sin(a),z),(x+r*np.cos(b),y+r*np.sin(b),z),
                     (x+R*np.cos(b),y+R*np.sin(b),Z),(x+R*np.cos(a),y+R*np.sin(a),Z)]
                self.quad(*pts,m,s)

    def branch(self,p,d,l,r,depth):
        q=p+d*l
        u=unit(np.cross(d,[0,1,0])); v=np.cross(d,u)
        for i in range(7):
            a=i*2*np.pi/7;b=(i+1)*2*np.pi/7
            a=u*np.cos(a)+v*np.sin(a); b=u*np.cos(b)+v*np.sin(b)
            self.quad(p+r*a,p+r*b,q+r*.56*b,q+r*.56*a,10)
        if depth:
            for sign,ratio in [(1,.54),(-1,.92)]:
                delta=np.array([sign*self.rng.uniform(.37,.85),self.rng.uniform(-.6,.6),.1])
                self.branch(p+d*l*ratio,unit(d+delta),l*self.rng.uniform(.51,.75),r*.62,depth-1)
        else:
            for j in range(4):
                root=p+d*l*(.35+j*.19)
                a=self.rng.uniform(0,2*np.pi)
                axis=unit([np.cos(a),np.sin(a),self.rng.uniform(-.6,.4)])
                lateral=unit(np.cross(axis,[.2,.8,1]))
                length=self.rng.uniform(.11,.235); width=length*.20
                end=root+axis*length
                mid=root+axis*length*.45
                self.tri(root,mid+width*lateral,end,11,self.rng.uniform(.8,1.2))
                self.tri(root,end,mid-width*lateral,11,.70)

    def terrain(self):
        # Layered ridgelines with distinct slopes, saddles and wooded silhouettes.
        for j,(y,h,amp) in enumerate([(36,-4.1,2.7),(54,-2.7,3.1),(78,-.9,3.8),(110,1.5,5.0),(168,4.2,6.5)]):
            xs=np.arange(-y*2,y*2,.22+j*.10)
            def ridge(x):
                return h+amp*(.67*np.sin(x/(8+j*2)+j*1.6)+.28*np.sin(x/(3.4+j*.42)+.6*j)+
                              .14*np.cos(x/(1.8+j*.38)+j)+.045*np.sin(x*2.9+j))
            for idx in range(len(xs)-1):
                a,b=xs[idx:idx+2]
                za,zb=ridge(a),ridge(b)
                self.quad((a,y,-22),(b,y,-22),(b,y,zb),(a,y,za),20+j)
                if j<3:
                    zt=za+self.rng.uniform(.15,.53)*(1+.2*j); w=self.rng.uniform(.08,.18)
                    self.tri((a-w,y-.04,za-.09),(a+w,y-.04,za-.09),(a,y-.04,zt),20+j,.97)


CAM=[(0,.40,-5.2,6.80), (2.8,.28,-5.08,6.35),(4.28,.13,-4.38,5.60),
     (6.30,-.38,-3.99,4.38),(8.3,-.98,-4.24,2.56),(10,-1.19,-4.37,1.89),
     (11.7,-1.22,-4.00,2.03),(13.2,-.90,-2.24,2.41),(14.6,-.61,.28,2.63),
     (16,.0,3.7,2.83),(17.4,.98,6.20,3.23),(19,1.95,7.8,3.39),(20,2.0,7.88,3.40)]
LOOK=[(0,0,0,.03),(2.8,0,0,.18),(4.28,0,.04,.23),(6.35,0,.13,.30),
      (8.3,.01,.02,.54),(10,.10,.04,.59),(11.7,1.0,.92,1.98),(13.2,1.82,3.56,2.95),
      (14.6,2.32,6.01,3.51),(16,3.14,9.20,3.64),(17.4,5.0,14,4.13),
      (19,7.0,20.2,4.75),(20,7.12,20.85,4.86)]


def camera(t):
    eye=spline(t,CAM); look=spline(t,LOOK)
    focal=38+4*ease(t,3,6)-5*ease(t,10,14)
    return eye,look,2*np.arctan(24*.5/focal)
