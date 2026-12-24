"""Turns results.json into the film: which saved shakes are shown, the real guess for each, captions, cuts on the beat.
No number is typed in by hand: counts and guesses are looked up in results/results.json."""
import json,os,subprocess,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); R=json.load(open(H+'/../results/results.json')); FT='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
os.makedirs(H+'/traj',exist_ok=True); os.makedirs(H+'/ov',exist_ok=True)
G=R['gifts']; n200=lambda g:(G[g]['right'],G[g]['of'])
sys.path.insert(0,H+'/../results'); from guesser import judge
ROW={}
def dump(g,t,seed,T=1.6):
    """films one shake. The guess shown is the trained guesser's verdict on exactly this filmed motion (standard 1.6 s);
    a longer shot is the same shake kept up for longer."""
    f=f'traj/{g}_{t}_{seed}_{T}.traj'; b=f'traj/{g}_{t}_{seed}_1.6.traj'
    for q,TT in ((b,1.6),(f,T)):
        if not os.path.exists(H+'/'+q):
            o=subprocess.run([H+'/../sim/shake_film','film',g,t,str(seed),H+'/'+q,str(TT)],check=True,capture_output=True,text=True).stdout
            open(H+'/'+q+'.row','w').write(o)
    ROW[g,t,seed]=[float(x) for x in open(H+'/'+b+'.row').read().strip().split(',')[4:]]
    return f
def verdict(g,seed,t='none'):
    dump(g,t,seed); p,c=judge(ROW[g,t,seed]); return p.upper(),p==g,c
def cap(name,lines,y=None):
    """lines: (text,size,color); centred, soft shadow, returns timeline snippet"""
    W=1920; im=Image.new('L',(W,520)); hh=0; pos=[]
    for tx,sz,co in lines:
        f=ImageFont.truetype(FT,sz); pos.append((tx,f,hh,co)); hh+=int(sz*1.16)
    M=60; w=max(int(f.getlength(t)) for t,f,_,_ in pos)+2*M+8; h=hh+2*M
    sh=Image.new('L',(w,h)); d=ImageDraw.Draw(sh)
    for t,f,yy,co in pos: d.text((w/2,M+yy),t,font=f,fill=255,anchor='ma',stroke_width=5,stroke_fill=255)
    a=np.asarray(sh.filter(ImageFilter.GaussianBlur(16)),float)/255*.95+np.asarray(sh.filter(ImageFilter.GaussianBlur(5)),float)/255*.55; a=np.minimum(a,.86)
    rgb=np.zeros((h,w,3)); 
    for t,f,yy,co in pos:
        m=Image.new('L',(w,h)); ImageDraw.Draw(m).text((w/2,M+yy),t,font=f,fill=255,anchor='ma'); m=np.asarray(m,float)/255
        rgb=rgb*(1-m[...,None])+np.array(co)[None,None]*m[...,None]; a=a*(1-m)+m
    o=np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8); o.tofile(f'{H}/ov/{name}.raw')
    y0=(1080-60-hh if y is None else y)-M
    return lambda i,o_: f"ov=ov/{name}.raw:{(1920-w)//2}:{y0}:{w}:{h}:{i}:{o_}"
CREAM=(255,246,226); GOLD=(255,206,110); GREEN=(150,240,165); RED=(255,140,120)
shots=[]
def shot(**k): shots.append(k)
exec(open(H+'/shots.py').read())
def line(s):
    p=['shot',f"n={s['n']}",f"dump={s['dump']}",f"t0={s['t0']}","v="+','.join(map(str,s['v'])),f"film={s['film']}"]
    for k in ('scan','cam','cam2','look'):
        if k in s: p.append(k+'='+','.join(str(x) for x in s[k]))
    for k in ('prev','guess'): p.append(f"{k}={s.get(k,'_').replace(' ','_')}")
    for k in ('flip','lamp','lampf','ease','hand','fadein','fadeout'):
        if k in s: p.append(f"{k}={s[k]}")
    return ' '.join(p+s.get('ov',[]))
open(H+'/timeline.txt','w').write('\n'.join(map(line,shots))+'\n')
json.dump(dict(beat=30,shots=shots,bars=BARS,hush=HUSH,music_gain=MG),open(H+'/story.json','w'),indent=1)
print(sum(s['n'] for s in shots),'frames',sum(s['n'] for s in shots)/60,'s')
