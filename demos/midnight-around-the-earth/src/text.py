import cairocffi as c,numpy as np,csv,json,timeline as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter
B='/usr/share/fonts/opentype/inter/'; NAMES=['Kiritimati','Sydney','Istanbul','New York','Hawaii']
f1=ImageFont.truetype(B+'InterDisplay-Medium.otf',58);f2=ImageFont.truetype(B+'InterDisplay-SemiBold.otf',50);fu=ImageFont.truetype(B+'InterDisplay-Medium.otf',34)
AH=100;PAD=20;W=2400;im=Image.new('L',(W,AH*3),0);d=ImageDraw.Draw(im);G=[];x=0
dw=max(f1.getlength(ch) for ch in '0123456789')
for ch in '0123456789': d.text((x+PAD+(dw-f1.getlength(ch))/2,78),ch,font=f1,fill=255,anchor='ls');G.append((x,0,int(dw)+2*PAD,int(round(dw))));x+=int(dw)+2*PAD+4
d.text((x+PAD,75),':',font=f1,fill=255,anchor='ls');q=int(f1.getlength(':'));G.append((x,0,q+2*PAD,q));x=0
d.text((x+PAD,AH+78),'UTC',font=fu,fill=235,anchor='ls');q=int(fu.getlength('UTC'));G.append((x,AH,q+2*PAD+12,q));x+=q+2*PAD+30
G[-1]=(G[-1][0],AH,G[-1][2],q)
x=0
for n in NAMES: d.text((x+PAD,2*AH+78),n,font=f2,fill=255,anchor='ls');q=int(f2.getlength(n));G.append((x,2*AH,q+2*PAD,q));x+=q+2*PAD+6
# small gap before UTC
g=list(G[9+0]);
sh=im.filter(ImageFilter.GaussianBlur(7)).point(lambda v:min(255,int(v*2.0)))
np.stack([np.array(im),np.array(sh)],-1).tofile('bin/atlas.u8'); np.array([W,AH]+[v for q in G for v in q],'<i4').tofile('bin/atlas.i32')
t=np.arange(T.NF)/T.FPS;b=t/T.BEAT;o=np.zeros((T.NF,5))
def win(b0,b1,f=.45): return np.clip(np.minimum((b-b0)/f,(b1-b)/f),0,1)
sm=lambda v:v*v*(3-2*v)
for i in range(T.NF):
    l=T.label(t[i]);o[i,0]=int(l[:2]);o[i,1]=int(l[3:])
o[:,2]=np.interp(b,[58.0,59.0],[.92,0])
for k,(b0,b1) in enumerate([(-2,2.4),(8,12.6),(24.5,28.8),(43,47.2),(52.7,54.6)]):
    w=sm(win(b0,b1)); o[w>0,3]=k; o[:,4]=np.maximum(o[:,4],w*.95)
o.astype('<f8').tofile('bin/text.f64')
D=[json.load(open(f'bin/{k}.json')) for k in('sydney','istanbul','newyork','hawaii')]
open('bin/meta.txt','w').write('\n'.join(' '.join(map(str,[d['lat'],d['lon'],*d['b'],d['gain'],int(d['local'])])) for d in D))
C=list(csv.DictReader(open('bin/cities.csv')));la=np.radians([float(c['lat']) for c in C]);lo=np.radians([float(c['lon']) for c in C]);p=np.array([float(c['population']) for c in C])
np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la),np.clip((np.log10(p)-3.2)/2.6,.1,1.8)],1).astype('<f4').tofile('bin/glitter.f32')
