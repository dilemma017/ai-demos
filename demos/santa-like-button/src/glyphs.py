import numpy as np,glob,subprocess
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random
random.seed(4);np.random.seed(4)
P='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
out=[]
for ch in '0123456789':
    g=Image.new('L',(400,300)); d=ImageDraw.Draw(g); f=ImageFont.truetype(P,270); b=d.textbbox((0,0),ch,font=f); d.text((200-(b[0]+b[2])/2,150-(b[1]+b[3])/2),ch,fill=255,font=f)
    out.append(np.asarray(g.crop((104,0,296,300)).resize((96,150),Image.LANCZOS)))
np.stack(out).astype(np.uint8).tofile('glyph.raw')
def save(im,n):
    with open(n,'wb') as o: np.array(im.size,np.int32).tofile(o); np.asarray(im.convert('RGB')).tofile(o)
# chalkboard: letters drawn as shaky chalk strokes
W,H=1000,700; m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
seg={'D':[[(0,0),(0,1)],[(0,0),(.55,.05),(.8,.3),(.8,.7),(.55,.95),(0,1)]],'E':[[(.7,0),(0,0),(0,1),(.75,1)],[(0,.5),(.6,.48)]],'L':[[(0,0),(0,1),(.7,1)]],'I':[[(.2,0),(.2,1)]],'V':[[(0,0),(.4,1),(.8,0)]],'R':[[(0,1),(0,0),(.55,.03),(.72,.25),(.5,.48),(0,.52)],[(.35,.52),(.78,1)]]}
def stroke(pts,x,y,w,h,t):
    q=[]
    for a,b in zip(pts,pts[1:]):
        for k in np.linspace(0,1,24): q.append((x+(a[0]+(b[0]-a[0])*k)*w,y+(a[1]+(b[1]-a[1])*k)*h))
    q=[(a+random.gauss(0,.8),b+random.gauss(0,.8)) for a,b in q]
    d.line(q,fill=255,width=t,joint='curve')
    for a,b in (q[0],q[-1]): d.ellipse([a-t/2,b-t/2,a+t/2,b+t/2],fill=255)
x=48
for i,c in enumerate('DELIVERED'):
    w={'I':30}.get(c,90); stroke_y=70+random.uniform(-7,7)
    for s in seg[c]: stroke(s,x,stroke_y,w,158,19)
    x+=w+(20 if c!='I' else 0)
th=[(np.cos(a),np.sin(a)) for a in np.linspace(-1.9,4.75,60)]
stroke([(a*.5+.5,b*.5+.5) for a,b in th],385,300,235,320,34)
a=np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255
n=np.asarray(Image.fromarray((np.random.rand(H//2,W//2)*255).astype(np.uint8)).resize((W,H),Image.BILINEAR)).astype(float)/255
a=np.clip(a*(1.25-.75*n),0,1)
sm=np.asarray(Image.fromarray((np.random.rand(9,14)*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(float)/255
bg=np.stack([38+26*sm,48+28*sm,46+26*sm],-1); im=bg*(1-a[...,None])+np.array([246,242,228])*a[...,None]
im=Image.fromarray(im.clip(0,255).astype(np.uint8)); save(im,'t0.raw'); im.save('/tmp/chalk.png')
# clock face, no numerals
C=512; im=Image.new('RGB',(C,C),(244,232,204)); d=ImageDraw.Draw(im)
for i in range(60):
    a=i*np.pi/30; r0=.40 if i%5==0 else .445; d.line([(C*(.5+r0*np.sin(a)),C*(.5-r0*np.cos(a))),(C*(.5+.47*np.sin(a)),C*(.5-.47*np.cos(a)))],fill=(60,28,20) if i%15 else (170,22,18),width=15 if i%5==0 else 4)
save(im,'t1.raw')
