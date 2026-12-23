import numpy as np,cv2,cairocffi as cairo,math
rng=np.random.default_rng(7)
N=512
def spec(beta,lo=1,hi=256,seed=0,aniso=(1,1)):
    r=np.random.default_rng(seed);w=r.standard_normal((N,N));F=np.fft.fft2(w);fx=np.fft.fftfreq(N)*N;fy=fx[:,None];k=np.sqrt((fx*aniso[0])**2+(fy*aniso[1])**2);k[0,0]=1
    F*=k**(-beta)*(k>=lo)*(k<=hi);F[0,0]=0;x=np.fft.ifft2(F).real;return x/x.std()
def n01(x,lo=.5,hi=99.5):
    a,b=np.percentile(x,[lo,hi]);return np.clip((x-a)/(b-a),0,1)
def nrm(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l*.5+.5,-dy/l*.5+.5
def worley(n,seed,k=0):
    r=np.random.default_rng(seed);p=r.random((n,2))*N;P=np.concatenate([p+[a*N,b*N] for a in(-1,0,1) for b in(-1,0,1)])
    from scipy.spatial import cKDTree
    yy,xx=np.mgrid[0:N,0:N];d,i=cKDTree(P).query(np.stack([xx.ravel(),yy.ravel()],1),k=2);return d[:,0].reshape(N,N),d[:,1].reshape(N,N),(i[:,0]%n).reshape(N,N)
def save(n,chs,q=90):
    im=np.stack([np.clip(c*255+.5,0,255).astype('u1') for c in chs],-1);cv2.imwrite(f'../assets/{n}.webp',im[...,[2,1,0]] if im.shape[2]==3 else im[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,q]);cv2.imwrite(f'{n}.png',im[...,:3][...,::-1])
f1=n01(spec(1.7,2,200,1));r=np.abs(spec(1.6,3,120,2));f2=1-n01(r)
save('noise',[f1,f2,n01(spec(0,1,256,3))],92)
# rock: strata + cracks
s=spec(1.7,2,220,5);st=spec(1.5,2,120,6,(3.2,.8));d1,d2,_=worley(46,9);cr=np.clip((d2-d1)/9,0,1)**.6
d3,d4,_=worley(400,10);cr2=np.clip((d4-d3)/4,0,1)**.7
h=n01(s*.8+st*.9)*.62+cr*.26+cr2*.10;a,b=nrm(h,7);save('rock',[a,b,n01(h)],86)
# asphalt aggregate
d1,d2,i=worley(9000,3);sz=np.random.default_rng(4).random(9000)[i];stone=np.clip(1-d1/(2.2+2.2*sz),0,1)**.5*(.35+.65*sz);h=cv2.GaussianBlur(np.tile(stone,(3,3)),(0,0),.6)[N:2*N,N:2*N]+.10*spec(1.5,2,60,8)
a,b=nrm(h,2.2);save('asph',[a,b,n01(h)],82)
# water: directional wave spectrum
w=0
r=np.random.default_rng(12);yy,xx=np.mgrid[0:N,0:N]/N*2*np.pi
h=np.zeros((N,N))
for k in range(130):
    m=2+38*r.random()**1.7;th=r.normal(0,.75);kx,ky=round(m*math.sin(th)),round(m*math.cos(th))
    kk=math.hypot(kx,ky)
    if kk<1:continue
    ph=np.sin(kx*xx+ky*yy+r.random()*6.28);h+=(np.exp(ph*.9)-1.2)*kk**-1.25
h=n01(h,.1,99.9);a,b=nrm(h,9);save('water',[a,b,h],88)
# foliage atlas
S=1024;sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S);c=cairo.Context(sf);r=np.random.default_rng(21)
def leaf(x,y,ang,L,wd,col,bend=0):
    c.save();c.translate(x,y);c.rotate(ang);c.move_to(0,-wd*.25);c.curve_to(L*.3,-wd,L*.7,-wd*.7+bend*.6,L,bend);c.curve_to(L*.7,wd*.7+bend*.6,L*.3,wd,0,wd*.25);c.close_path();c.set_source_rgb(*col);c.fill();c.restore()
# frond: x 0..384 , y 0(tip)..1024(base)
cx=192
for t in np.linspace(0.02,.93,78):
    y=1010-t*990;prof=math.sin(min(1,(t+.10)*1.25)*math.pi/2)*(1-max(0,t-.62)/.42)**.8
    for sg in(-1,1):
        L=184*max(.12,prof)*r.uniform(.88,1.04);a=-math.pi/2+sg*(1.12-.55*t+r.normal(0,.05));g=r.uniform(.75,1.12);dry=r.random()<.06
        col=(.36*g,.30*g,.13*g) if dry else (.155*g,.26*g,.075*g)
        leaf(cx,y,a,L,5.2,col,bend=sg*L*.10);
        leaf(cx,y,a,L*.97,1.6,tuple(v*1.35 for v in col),bend=sg*L*.10)
c.set_source_rgb(.34,.33,.13);c.move_to(cx-6,1024);c.line_to(cx-1,20);c.line_to(cx+1,20);c.line_to(cx+6,1024);c.fill()
# bush card: 384..1024 x 0..560
def bush(x0,y0,w,h,n,base,sz):
    cl=[(x0+w*(.5+.34*math.sin(k*2.4)*(.35+.65*r.random())),y0+h*(.62-.40*(k%5)/5*(.6+.4*r.random())),w*r.uniform(.13,.23)) for k in range(17)]
    L=[]
    for k in range(n):
        q=cl[r.integers(len(cl))];a=r.random()*6.28;rad=abs(r.normal(0,.55));bx=q[0]+math.cos(a)*rad*q[2]*1.15;by=q[1]+math.sin(a)*rad*q[2]*.95;lit=1-(by-y0)/h;L.append((rad+r.normal(0,.3),bx,by,(.40+.75*lit+r.normal(0,.10))*(.72+.28*min(rad,1.3)),a))
    L.sort(key=lambda q:-q[0]*.3+q[3])
    for _,bx,by,g,a in L:
        if not(x0+8<bx<x0+w-8 and y0+4<by<y0+h):continue
        leaf(bx,by,a+r.normal(0,.7),sz*r.uniform(.55,1.25),sz*.2,(base[0]*g*r.uniform(.85,1.2),base[1]*g,base[2]*g))
c.set_source_rgb(.10,.075,.05);c.set_line_width(5)
for k in range(9):
    c.move_to(704,556);c.curve_to(704+r.normal(0,40),430,704+r.normal(0,150),380,704+r.normal(0,190),200+r.random()*160);c.stroke()
bush(400,6,610,540,5200,(.20,.25,.095),21)
# grass 384..1024 x 580..1024
for k in range(420):
    x=704+r.normal(0,120);t=(x-704)/300;L=r.uniform(170,425)*(1-.5*abs(t));dry=r.random()<.55;g=r.uniform(.6,1.2);col=(.42*g,.34*g,.16*g) if dry else (.21*g,.27*g,.09*g)
    leaf(x,1022,-math.pi/2+t*1.1+r.normal(0,.16),L,3.6,col,bend=r.normal(0,60))
im=np.frombuffer(sf.get_data(),'u1').reshape(S,S,4).astype('f4');al=im[...,3:]/255;rgb=np.where(al>0,im[...,:3]/np.maximum(al,1e-3),0)
# bleed colours outwards
m=(al>.5).astype('f4');acc=rgb*m;ww=m.copy()
for s_ in(3,9,27,81):
    b=cv2.GaussianBlur(acc,(0,0),s_);bw=cv2.GaussianBlur(ww,(0,0),s_)
    if bw.ndim==2:bw=bw[...,None]
    fill=b/np.maximum(bw,1e-4);rgb=np.where((ww>.5),rgb,np.where(bw>1e-3,fill,rgb)) if s_==3 else np.where(ww+(rgb.sum(-1,keepdims=True)>0)>0,rgb,fill)
o=np.concatenate([np.clip(rgb,0,255),al*255],-1).astype('u1');cv2.imwrite('../assets/leaf.webp',o,[cv2.IMWRITE_WEBP_QUALITY,84]);
bgd=np.full((S,S,3),200.,'f4');cv2.imwrite('leaf.png',(rgb*al+bgd*(1-al)).astype('u1'))
P=[cv2.imread(f'{n}.png') for n in('noise','rock','asph','water')]+[cv2.resize(cv2.imread('leaf.png'),(512,512))];cv2.imwrite('tex_sheet.png',np.concatenate(P,1))
