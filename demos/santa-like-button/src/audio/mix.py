"""Sound of the film. Event times come from ../events.json (written by the animation), every sound is a recording from the
audio kit (KIT=path), nothing is synthesised. Music: own little tune, pizzicato strings, harp, glockenspiel, xylophone."""
import json,subprocess,os,glob,sys
import numpy as np
from scipy.signal import lfilter,butter,sosfilt
R=os.path.dirname(os.path.abspath(__file__)); K=os.environ.get('KIT','audio-kit'); SR=48000; FPS=12
E=json.load(open(R+'/../events.json')); N=E['n']; L=int(N/FPS*SR); rng=np.random.default_rng(1224); db=lambda d:10**(d/20)
def raw(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
C={}
def smp(n,ms=None,trim=True):
    q=(n,ms)
    if q in C: return C[q]
    f=[p for p in glob.glob(K+'/**/'+glob.escape(n)+'.*',recursive=True) if '/t_' not in p and '/cw/' not in p]
    if not f: raise SystemExit('missing '+n)
    x=raw(f[0]); a=np.abs(x)
    if trim:
        i=int(np.argmax(a>.08*a.max())); x=x[max(0,i-96):]
    if ms: x=x[:int(ms*48)].copy(); m=len(x)//2; x[-m:]*=np.linspace(1,0,m)**2
    C[q]=x/np.abs(x).max(); return C[q]
new=lambda:np.zeros((2,L+SR*4))
def put(b,x,fr,g,pan=0,pit=1.0):
    if pit!=1: x=np.interp(np.arange(0,len(x)-1,pit),np.arange(len(x)),x)
    i=max(0,int(fr/FPS*SR)); n=min(len(x),b.shape[1]-i); t=(np.clip(pan,-1,1)+1)*np.pi/4
    b[0,i:i+n]+=x[:n]*g*np.cos(t)*1.41; b[1,i:i+n]+=x[:n]*g*np.sin(t)*1.41
fx,bells,mus,wind=new(),new(),new(),new(); log=[]
j=lambda a=.10:1+rng.uniform(-a,a)
ch=lambda *a:a[rng.integers(len(a))]
def pan(p,f):  # screen side of a world point
    c=np.array(E['cam'][f]); d=c[3:]-c[:3]; r=np.cross(d,[0,1,0]); r/=np.linalg.norm(r); v=np.array(p)-c[:3]; return float(np.clip(1.7*v@r/max(.5,np.linalg.norm(v)),-.7,.7))
# ---- the bell: always exactly the same
G7=2**((100-96.15)/12); bell=smp('glock_medium_C6',1300); tri=smp('Triangle6-Hit_v2_rr1_Sum',500)
D=[d for d,_ in E['ding']]
for i,d in enumerate(D):
    put(bells,bell,d,.50 if d<106 else .40,-.12,G7); put(bells,tri,d,.05,-.12,1.0)
    put(fx,smp(ch('cc0_click-soft','cc0_click-soft-2'),60),d+.35,.16*j(),-.15,.75*j()); put(fx,smp('cc0_switch-1',50),d+.9,.12*j(),-.15,.8*j()); log.append((d,'ding'))
# ---- boots
def boot(f,g,p,soft=False):
    g*=1.0 if soft else .62
    put(fx,smp('cc0_impact-wood-light'),f,.42*g*j(),p,.62*j()); put(fx,smp('cc0_dry-thud'),f,.50*g*j(),p,1.25*j())
    if not soft: put(fx,smp('mixkit__wood-hard-hit-2182',160),f,.10*g*j(),p,.70*j())
F=E['feet']
for e in('1','-1'):
    for f in range(33,124):   # the tiptoe ending has no steps, only wind and one floorboard
        y0,y=F[f-1][e][1],F[f][e][1]
        if y0-y>.035 and (y<.035 or abs(y-.424)<.03):
            g=min(1.4,.45+2.2*(y0-y)); 
            if f>=123: g=.16
            boot(f,g,pan(F[f][e],f),f>=123); log.append((f,'boot'))
        elif 124<=f<=139 and y0>y+.05: boot(f,.11,pan(F[f][e],f),True); log.append((f,'tiptoe'))
for f in(69,89,98): put(fx,smp('cc0_stamp-thud'),f,.36*j(),-.35,.72*j()); put(fx,smp('mixkit__small-wood-plank-pile-drop-3141',240),f+.1,.12*j(),-.35,.9*j())   # landing on the crate
# ---- cardboard
Y=[d[1] for d in E['deer']]; seen=[*range(0,20),*range(66,75),*range(86,94),*range(101,126)]
put(fx,smp('mixkit__stiff-paper-book-paging-1103',260),0,.30,0,1.05)
for f in range(1,N):
    dy=Y[f]-Y[f-1]
    if f in seen and abs(dy)>.16:
        p=0 if f<20 else -.45; g=min(1,.35+abs(dy)*1.1)*(.75 if 106<f<118 else 1)
        if f>=118: g*=.35
        if f in(17,18): continue
        put(fx,smp(ch('cc0_book-open','mixkit__big-paper-page-turn-1105'),170),f-.3,.30*g*j(),p,(1.15 if dy>0 else .88)*j()); put(fx,smp('mixkit__paper-quick-movement-2380',260),f-.6,.07*g*j(),p,.8*j()); log.append((f,'card'))
for f in(38,74,93,126): put(fx,smp('cc0_impact-wood-light'),f,(.22 if f<120 else .07)*j(),-.5,1.25*j())
# ---- the present
GY=[g[1] for g in E['gift']]
for f in range(2,N):
    if GY[f]<=.21 and GY[f-1]-GY[f]>.06:
        g=min(1.2,.5+1.2*(GY[f-1]-GY[f])); p=pan(E['gift'][f],f); put(fx,smp('cc0_stamp-thud'),f,.42*g*j(),p,.95*j()); put(fx,smp('cc0_drop-item'),f,.30*g*j(),p,.72*j()); put(fx,smp('cc0_paper-handle-1',160),f,.09*g*j(),p,.9*j()); log.append((f,'present'))
put(fx,smp('cc0_stamp-thud'),89,.40,-.3,1.25); put(fx,smp('cc0_drop-item'),89,.22,-.3,1.0); put(fx,smp('mixkit__bed-pillow-hit-the-mattress-1901',220),89,.34,-.3,1.3)
for f in(47,79,95): put(fx,smp(ch('cc0_paper-handle-1','cc0_paper-handle-2'),220),f,.17*j(),.1,j())
put(fx,smp('cc0_paper-handle-2',200),123,.05,-.1,.95)
for f,q in((82,1.1),(102,1.25),(61,1.4)): put(fx,smp('cc0_whoosh-soft'),f,.12*j(),0,q*j())
# ---- cloth and hurry
for f in(27,49,121): put(fx,smp('mixkit__cloth-slide-out-1898',520) if f!=121 else smp('mixkit__bed-pillow-hit-the-mattress-1901',150),f,(.10 if f<100 else .05)*j(),-.3,1.5*j())
for f in(39.5,66.5,73,86.5,96.5): put(fx,smp('cc0_whoosh-short'),f,.10*j(),-.2,.85*j())
put(fx,smp('mixkit__transition-windy-swoosh-1474',2200),14.5,.20,.2,1.35)   # camera swings round the wall
for f in range(106,118): put(fx,smp('mixkit__cloth-slide-out-1898',150,),f,.05*j(),-.3,1.8*j(.2))
# ---- wind from the open door: slowed recordings, overlapped
w=smp('mixkit__transition-windy-swoosh-1474'); w2=smp('mixkit__cinematic-wind-swoosh-1471')
for k,(f,p,g) in enumerate(((16,.40,.10),(40,.33,.05),(64,.42,.05),(90,.36,.05),(104,.38,.07),(122,.30,.070),(133,.41,.045),(143,.34,.034))): put(wind,w,f,g,.35+.2*rng.uniform(-1,1),p)
for f,p,g in((108,.22,.040),(126,.18,.038),(138,.20,.028)): put(wind,w2,f,g,.3,p)
wind=sosfilt(butter(2,[110,1500],'band',fs=SR,output='sos'),wind,axis=1)
# ---- one creaking floorboard: a wooden scraper drawn very slowly (the kit has no real creak)
cr=sosfilt(butter(2,[180,2300],'band',fs=SR,output='sos'),smp('Guiro-Slow_v1_Sum',1250)); CREAK=132; put(fx,cr/np.abs(cr).max(),CREAK,.21,.25,.62); log.append((CREAK,'creak'))
# ---- music
VP={57:'A2',69:'A3',59:'B2',83:'B4',72:'C4',61.8:'D3',86:'D5',76:'E4',66:'F#3',55:'G2'}; CP={57:'A2',47.1:'B1',36.05:'C1',60.1:'C3',50.07:'D2',39.94:'E1',64.04:'E3'}
XY={72.13:'C4',84.18:'C5',67.12:'G3',79.14:'G4',91.19:'G5'}
HP={45:'A2',48:'C3',52:'E3',55:'G3',59:'B3',62:'D4',65:'F4',69:'A4',72:'C5',76:'E5',79:'G5',83:'B5',86:'D6',89:'F6',93:'A6',41:'F2'}; HC={45:-5,48:-3,52:-6,55:-11,59:-14,62:-13,65:-1,69:-9,72:-11,76:-12,79:-5,83:-8,86:-7,89:-6,93:-19,41:-9}
near=lambda T,m:min(T,key=lambda q:abs(q-m))
def vp(m,f,g,ms=420):
    k=near(VP,m); put(mus,smp('VlnEns_Pizz_%s_v2_rr%d'%(VP[k],rng.integers(1,3)),ms),f+rng.uniform(-.03,.03),g*j(.08),-.22,2**((m-k)/12))
def cp(m,f,g,ms=520):
    k=near(CP,m); put(mus,smp('pizzT_%s_v2_RR%d'%(CP[k],rng.integers(1,3)),ms),f+rng.uniform(-.03,.03),g*j(.08),.22,2**((m-k)/12))
def xy(m,f,g,ms=350):
    k=near(XY,m); put(mus,smp('Xylo_Medium_%s_ff_01_far'%XY[k],ms),f,g*j(.08),.1,2**((m-k)/12))
def hp(m,f,g,p=-.1,ms=1100):
    k=near(HP,m); put(mus,smp('KSHarp_%s_mf'%HP[k],ms),f,g*j(.06),p,2**((m-k-HC[k]/100)/12))
mel=[69,0,72,71, 76,0,75,76, 77,74,71,0, 76,72,68,0]; bas=[45,52,45,52, 50,53,52,40]
def tune(a,b,st,tr,g,x=False,i0=0):
    i=0
    while a+i*st<b-.4:
        f=a+i*st; m=mel[(i+i0)%16]
        if m: vp(m+tr,f,g*1.25); (xy(m+tr+12,f,g*.34) if x else None)
        if i%2==0: cp(bas[((i+i0)//2)%8]+tr,f,g*1.05)
        else: vp((60 if (i//4)%2==0 else 62)+tr,f,g*.45,260)
        i+=1
for i,(m,f) in enumerate(((60,2),(64,4),(67,6),(72,8),(71,10),(67,11.5),(72,13))): vp(m+(0 if i<6 else 0),f,.20); (cp(48-(i%2)*5,f,.17) if i%2==0 else None)
for i,m in enumerate([57,60,64,69,72,76,81,84,88,84,81,76,72,69,64]): hp(m,16.5+i*.92,.055+.002*i,-.5+.07*i)
tune(33,60,2.5,0,.165)
vp(80,60.5,.22);cp(41,60.5,.26)
tune(63,82,2.0,1,.175,True)
vp(81,82.5,.22);cp(42,82.5,.26)
tune(84,96,1.6,2,.185,True,4)
vp(82,96.5,.22);cp(43,96.5,.26)
tune(98,99.5,1.25,3,.19,True)
hp(70,99.6,.10);hp(76,100.2,.10)     # the wrong thing in the heart
tune(102,105,1.25,3,.19,True,8)
sc=[69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93]
for i in range(24): f=105+i*.5; vp(sc[i],f,.15+.004*i,220); xy(sc[i]+(12 if i%2 else 0),f,.05+.0015*i,160); (cp([45,52,46,53,47,54,48,55,49,56,50,57][i//2],f,.20) if i%2==0 else None)
CUT=117.75   # stops dead
def gate(b,f,ms):
    i=int(f/FPS*SR); n=int(ms*48); b[:,i:i+n]*=np.linspace(1,0,n)**2; b[:,i+n:]=0
gate(mus,CUT,35); gate(bells,118.4,260)
# ---- one shared small wooden room
def room(b,wet):
    m=b.mean(0); o=np.zeros_like(b)
    for c,ds in enumerate(((.0131,.0197,.0293,.0371),(.0149,.0211,.0277,.0397))):
        for d in ds: n=int(d*SR); a=np.zeros(n+1); a[0]=1; a[n]=-.62; o[c]+=lfilter([0]*n+[1],a,m)
    return b+sosfilt(butter(2,[250,4200],'band',fs=SR,output='sos'),o,axis=1)*wet
mix=room(fx*1.0,.11)+room(bells*1.35,.08)+room(mus*.95,.09)+wind*1.15
mix=mix[:,:L]; n=int(.012*SR); mix[:,-n:]*=np.linspace(1,0,n); mix=sosfilt(butter(2,35,'high',fs=SR,output='sos'),mix,axis=1)
def loud(x):
    open('/tmp/m.raw','wb').write(x.T.astype(np.float32).tobytes()); s=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','/tmp/m.raw','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary:')[1]
    g=lambda k:float([l for l in s.split('\n') if k in l][0].split(k)[1].split()[0]); return g('I:'),g('Peak:')
i,p=loud(mix); g=db(-30-i); x=mix*g; lim=db(-8)
y=np.where(np.abs(x)>lim*.7,np.sign(x)*(lim*.7+lim*.3*np.tanh((np.abs(x)-lim*.7)/(lim*.3))),x); i2,p2=loud(y); y*=db(-30-i2); i3,p3=loud(y)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','/tmp/m.raw','-c:a','pcm_s24le',R+'/mix.wav'])
rm=lambda a,b:20*np.log10(np.sqrt((y[:,int(a/FPS*SR):int(b/FPS*SR)]**2).mean())+1e-9)
B=room(bells*1.35,.08)[:,:L]; print('bell alone vs mix, dB:',' '.join('%d:%.0f/%.0f'%(d,20*np.log10(np.abs(B[:,int(d/FPS*SR):int((d+1)/FPS*SR)]).max()*g*db(-30-i2)+1e-9),20*np.log10(np.abs(y[:,int(d/FPS*SR):int((d+1)/FPS*SR)]).max()+1e-9)) for d in D)); print('level every 2 frames:',' '.join('%d:%.0f'%(a,rm(a,a+2)) for a in range(0,156,2)))
rep='integrated %.1f LUFS, true peak %.1f dBTP, length %.3f s\n'%(i3,p3,y.shape[1]/SR)+''.join('%-26s %.1f dB RMS\n'%(n,rm(a,b)) for n,a,b in(('front 0-1.3 s',0,16),('first try 2.7-5 s',32,60),('round 2 5.2-6.8 s',63,82),('rush 8.8-9.8 s',106,117.7),('silence 10.1-10.9 s',121,131),('creak 11.0-11.4 s',132,136),('shh 12-13 s',144,155.8)))+'events: '+', '.join('%d %s'%(a,b) for a,b in sorted(log))
open(R+'/mix-report.txt','w').write(rep+'\n'); print(rep)
