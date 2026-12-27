# Film sound: recorded library sounds placed on event times exported by the simulation.
import json,glob,sys,numpy as np,subprocess
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
sys.path.insert(0,'tools');from an import load
SR=48000;D=json.load(open('out/events.json'));TOT=D['total'];N=int(round(TOT*SR));rng=np.random.default_rng(14)
K='audio-kit/sfx/';C={}
def snd(q,trim=True):
    if q in C:return C[q]
    p=glob.glob(f'{K}**/*{q}*',recursive=True);assert p,q
    a=load(p[0],SR,2).copy();
    if trim:
        m=np.abs(a).max(1);o=np.argmax(m>m.max()*.08);a=a[max(0,o-96):];e=len(m)-np.argmax(m[::-1]>m.max()*.004);a=a[:max(2000,e-o+600)];f=min(400,len(a)//4);a[-f:]*=np.linspace(1,0,f)[:,None]
    a=a/(np.abs(a).max()+1e-9);C[q]=a;return a
def pitch(a,r):
    n=int(len(a)/r);x=np.linspace(0,len(a)-1.001,n);i=x.astype(int);f=(x-i)[:,None];return a[i]*(1-f)+a[i+1]*f
def filt(a,lo=None,hi=None,o=2):
    if lo:a=sosfilt(butter(o,lo,'highpass',fs=SR,output='sos'),a,axis=0)
    if hi:a=sosfilt(butter(o,hi,'lowpass',fs=SR,output='sos'),a,axis=0)
    return a
dry=np.zeros((N+SR*4,2));send=np.zeros_like(dry);bed=np.zeros_like(dry);log=[];last={}
def put(t,q,db,pan=0,r=1,rv=.25,hi=None,lo=None,vary=.09,why=''):
    if isinstance(q,(list,tuple)):
        c=[x for x in q if x!=last.get(tuple(q))];s=c[rng.integers(len(c))];last[tuple(q)]=s
    else:s=q
    rr=r*(1+rng.uniform(-vary,vary));a=pitch(snd(s),rr)
    if hi or lo:a=filt(a,lo,hi)
    g=10**((db+rng.uniform(-1.2,1.2)*(vary>0))/20);pan=np.clip(pan+rng.uniform(-.06,.06),-.85,.85);th=(pan+1)*np.pi/4;m=a.mean(1);w=.55
    st=np.stack([(a[:,0]*w+m*(1-w))*np.cos(th),(a[:,1]*w+m*(1-w))*np.sin(th)],1)*1.41*g
    i=int(round(t*SR));e=min(len(dry),i+len(st));dry[i:e]+=st[:e-i];send[i:e]+=st[:e-i]*rv;log.append((round(t,3),s,round(db,1),why))
def env(pts):
    t=np.arange(len(dry))/SR;x,y=zip(*pts);return 10**(np.interp(t,x,y)/20)[:,None]
def layer(q,start,off,e,hi=None,lo=None,r=1):
    a=snd(q,False);a=pitch(a,r) if r!=1 else a;a=a[int(off*SR):]
    if hi or lo:a=filt(a,lo,hi)
    i=int(start*SR);L=min(len(a),len(dry)-i);b=np.zeros_like(dry);b[i:i+L]=a[:L];f=int(.05*SR);b[i:i+f]*=np.linspace(0,1,f)[:,None];return b*env(e)
S={n:(s,d) for n,s,d in D['shots']};at=lambda n:S[n][0]
HIT=['sports-ball-hit-2082','ball-hard-hit-2093','receiving-a-basketball-2090','quick-hit-of-a-basketball-2087','basketball-ball-hit-2091'];LOW=['soccer-ball-quick-kick-2108','hitting-the-basketball-ball-2096'];BNC=['ball-bouncing-2085','ball-tap-2092','quick-hit-of-a-basketball-2087'];SLD=['cc0_slide-2','cc0_slide-1','paper-slide-1530']
hits=[]
for e in D['ev']:
    t,ty,x=e['t'],e['type'],e['x'];sh=e['shot'];pan=np.clip(x/22,-.6,.6);close=0
    if sh=='rally4.95':pan=(-.1 if x<0 else .05);close=5 if x<0 else -4
    if sh=='rally8.3':close=1;pan*=.6
    if ty=='hit':
        k=(e['v']-23)/20;put(t,HIT,-9+2.5*k+close,pan,.86+.05*k,why='hit');put(t,LOW,-10+2*k+close,pan,.9,why='hit body');hits.append((t,k))
    elif ty=='bounce':put(t,BNC,(-17 if not e.get('out') else -11)+close*.6,pan,1.1,why='bounce');
    elif ty=='squeak':put(t-.02,SLD,-21+close*.7,pan,.95,.3,why='slide')
    elif ty=='wall':put(t,BNC,-15,pan,.8,why='wall')
    elif ty=='slowhit':
        put(t,'soccer-ball-quick-kick-2108',-6,-.15,.42,.5,vary=0,why='slow hit');put(t,'sports-ball-hit-2082',-7,-.15,.40,.5,vary=0,why='slow hit');put(t,'gym-ball-hitting',-11,-.1,.7,.5,vary=0,why='slow hit low')
    elif ty=='slowslide':put(t+.1,'cloth-slide-out-1898',-15,.3,.62,.3,vary=0,why='slow slide')
    elif ty=='kidslide':put(t+(.0 if t<13 else .02),'cc0_drag-item',-25,-.4,.9,.2,hi=5000,why='ball kid')
    elif ty=='kidstop':put(t,'cc0_impact-soft-3',-24,-.3,1.2,.2,why='ball kid stops')
    elif ty=='bottle':put(t,'plastic-hit-3204',-19,-.2,.85,.2,vary=0,why='bottle')
    elif ty=='revbounce':put(t,'ball-bouncing-2085',-11,0,.75,.5,vary=0,why='review bounce')
    elif ty=='dive':put(t-.1,'fast-air-sweep-transition-168',-21,0,.55,.4,vary=0,hi=3500,why='camera dive')
    elif ty=='bracket':put(t+.03,'cc0_click-soft.',-20,0,.8,.3,vary=0,why='bracket')
    elif ty=='verdict':put(t,'cc0_stamp-thud',-8,0,.72,.4,vary=0,why='verdict');put(t,'cc0_dry-thud',-11,0,.7,.3,vary=0,why='verdict')
    elif ty=='thud':
        put(t,'gym-ball-hitting',-5,.15,.62,.6,vary=0,why='fall');put(t,'body-impact-falling-into-the-sand',-6,.15,.68,.5,vary=0,why='fall');put(t,'soccer-ball-quick-kick-2108',-6,.15,.6,.5,vary=0,why='fall')
    elif ty=='thud2':put(t,'hitting-the-basketball-ball-2096',-15,.15,.6,.4,vary=0,why='fall bounce')
    elif ty=='glide':put(t+.1,'cc0_drag-item',-27,-.2,.7,.2,hi=3500,why='glide');put(t+.35,'cc0_drag-item',-28,.2,.62,.2,hi=3500,why='glide')
    elif ty=='touch':put(t,'modern-click-box-check-1120',-9.5,0,1,.55,vary=0,why='the one blip')
st,tw,sw,mp,rv,ex,tp,ls,nt=[at(k) for k in('stretch','towel','sweat','matchpoint','review','explode','topple','loser','net')];vd=rv+2.62;touch=nt+2.38
# crowd : breathes with the rally (a small lift after every hit), holds its breath, explodes
rl=[(0,-15)]
for t,k in hits:
    if t<st:rl+=[(t-.02,-16+3*k),(t+.22,-12.5+4*k)]
rl=sorted(rl)+[(st-.01,-10),(st+.12,-60)]
b=layer('sports-crowd-ambience-background-450',0,0.2,rl,hi=5200,lo=90)
b+=layer('sports-crowd-ambience-background-450',st-.05,6,[(st-.05,-60),(st+.15,-17),(st+1.2,-20),(st+1.5,-11),(st+2.6,-14),(st+2.75,-60)],hi=1100,r=.62)
b+=layer('walking-big-crowd-indoor-356',tw-.05,3,[(tw-.05,-60),(tw+.1,-15),(sw,-16),(sw+2,-19),(mp+.5,-30),(mp+.75,-50),(rv,-60)],hi=3000,lo=110)
b+=layer('sports-crowd-ambience-background-450',mp-.3,9,[(mp-.3,-60),(mp,-24),(mp+.25,-30),(mp+.62,-25),(mp+1.0,-36),(mp+1.75,-46),(mp+1.95,-27),(mp+2.5,-34),(rv+.3,-46),(rv+2.2,-58),(vd,-60)],hi=2600,lo=110)
b+=layer('stadium-joy-shouting-crowd-3022',vd+.16,.75,[(vd+.16,-40),(vd+.45,-13),(ex+.02,-5),(ex+1.6,-6),(tp+1.6,-10),(ls,-10),(ls+.9,-13),(ls+2.4,-15),(nt,-20),(nt+1.8,-32),(nt+2.4,-60)],hi=7000,lo=80)
b+=layer('male-crowd-cheering-and-whistling-457',ex-.3,20,[(ex-.3,-60),(ex+.1,-12),(tp+1,-13),(ls+1,-15),(nt+.3,-23),(nt+1.6,-60)],hi=6500,lo=100)
b+=layer('itorium-moderate-applause-and-cheering-502',tp,2,[(tp,-60),(tp+2,-14),(ls+2,-12),(nt+.6,-12),(touch-.7,-20),(touch-.1,-31),(touch+.40,-28),(touch+.85,-7),(TOT-.35,-5),(TOT-.02,-9)],hi=7500,lo=120)
# a stadium-sized room from the clap decay of a real hit is not in the kit : use a short exponential impulse of the crowd recording itself
ir=snd('stadium-joy-shouting-crowd-3022',False)[5*SR:int(6.3*SR)].copy();ir=filt(ir,200,4200);ir*=np.exp(-np.arange(len(ir))/SR*5.2)[:,None];ir[:int(.018*SR)]=0;ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:len(dry)] for c in(0,1)],1)
mix=dry+wet*.55+b;mix=mix[:N];f=int(.06*SR);mix[-f:]*=np.linspace(1,0,f)[:,None]
def write(x,p):subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s24le',p],input=x.astype(np.float32).tobytes(),check=True)
def meas(p):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;o=o[o.rindex('Summary'):];g=lambda k:float(o.split(k)[1].split()[0]);return g('I:'),g('Peak:')
write(mix*.25,'out/pre.wav');I,P=meas('out/pre.wav');g=10**((-30-I)/20)*.25;y=mix*g
lim=10**(-8.2/20);pk=np.abs(y).max(1);need=np.minimum(1,lim/np.maximum(pk,1e-9));from scipy.ndimage import minimum_filter1d,uniform_filter1d
gr=uniform_filter1d(minimum_filter1d(need,480),480);y=y*gr[:,None];write(y,'out/film_sfx.wav');I,P=meas('out/film_sfx.wav');print('LUFS',I,'peak',P,'max limiter dB',round(20*np.log10(gr.min()),1))
r=lambda a,b:round(20*np.log10(np.sqrt((y[int(a*SR):int(b*SR)]**2).mean())+1e-9),1)
for n,a,b_ in[('rally',0,st),('slow',st,tw),('towel',tw,mp),('match point last breath',mp+1.1,mp+1.7),('review before verdict',rv+1.6,vd-.05),('verdict..',vd,ex),('explode',ex,tp),('topple',tp,ls),('loser',ls,nt),('net before touch',nt+1.6,touch-.03),('touch',touch,touch+.12),('after',touch+.6,TOT-.05)]:print(f'{n:26s}{r(a,b_)} dB')
json.dump(log,open('out/soundlog.json','w'),indent=0)
