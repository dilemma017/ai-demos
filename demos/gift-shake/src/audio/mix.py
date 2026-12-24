"""Builds the sound of the film. Impact times and strengths are read from the saved simulation; every sound is a recording
from the audio kit (paths only, no audio is stored here). Music: Jingle Bells (J. Pierpont, 1857, public domain), own arrangement."""
import json,csv,subprocess,sys,os,glob,struct
import numpy as np
from scipy.signal import lfilter,butter,sosfilt
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K=os.environ.get('KIT','audio-kit'); SR=48000
S=json.load(open(R+'/render/story.json')); N=sum(s['n'] for s in S['shots']); L=int((N/60+.02)*SR)
rng=np.random.default_rng(2412)
def raw(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(b,np.float32).astype(np.float64).copy()
    if not len(x): raise SystemExit('missing sound '+f)
    return x
C={}
def smp(name,ms=None,pre=2.0):
    """one-shot, trimmed to its attack, peak 1"""
    k=(name,ms)
    if k in C: return C[k]
    f=[p for p in glob.glob(K+'/**/'+name+'.*',recursive=True) if '/t_' not in p and p.endswith(('.wav','.flac','.mp3'))]
    if not f: raise SystemExit('no sound '+name)
    x=raw(f[0]); a=np.abs(x); p=np.argmax(a); i=p
    while i>0 and a[max(0,i-240):i+1].max()>.06*a[p]: i-=60
    x=x[max(0,i-int(pre*48)):]
    if ms: n=int(ms*48); x=x[:n].copy(); q=min(len(x),n)//2; x[-q:]*=np.linspace(1,0,q)**2
    x=x/np.abs(x).max(); C[k]=x; return x
def put(b,x,t,g,pan=0,pit=1.0):
    i=int(t*SR)
    if i<0 or i>=len(b[0]): return
    if pit!=1: x=np.interp(np.arange(0,len(x)-1,pit),np.arange(len(x)),x)
    n=min(len(x),len(b[0])-i); th=(pan+1)*np.pi/4
    b[0][i:i+n]+=x[:n]*g*np.cos(th)*1.414; b[1][i:i+n]+=x[:n]*g*np.sin(th)*1.414
new=lambda: np.zeros((2,L))
db=lambda d:10**(d/20)
CARD,CLOTH,PAPER,CERAMIC,PUZZLE,ABS_,RUBBER,WAX,CHOC,TISSUE,BRASS=range(11)
# recipe: (names, gain dB, pitch, length ms); every hit stacks one random take from each layer
def recipe(ma,mb,ka,kb):
    m={ma,mb}; k={ka,kb}
    if BRASS in m: return [(['Sleighbells_Hit_v1_rr1_Mid','Sleighbells_Hit_v1_rr2_Mid'],9,1.25,330),(['cc0_coin-clink','cc0_coin-drop'],-5,1.5,90)]
    if TISSUE in m: return [(['cc0_paper-handle-1','cc0_paper-handle-2','cc0_paper-crumple'],-10,1.0,70)]
    if CLOTH in m: return [(['cc0_impact-soft-1','cc0_impact-soft-2','cc0_impact-soft-3'],0,1.15,160),(['mixkit__bed-pillow-hit-the-mattress-1901'],-3,1.7,170),(['cc0_paper-handle-1'],-24,.7,60)]
    if 3 in k and 4 not in k or 10 in k and 11 not in k: return [(['cc0_drop-item','cc0_stamp-thud'],-5,1.05,110),(['cc0_impact-soft-3'],-8,1.2,90)]
    if PAPER in m: return [(['cc0_book-close','cc0_stamp-thud'],0,.86,190),(['cc0_dry-thud','cc0_impact-soft-3'],-3,1.0,170)]
    if CERAMIC in m: return [(['mixkit__dish-placed-in-a-wood-table-2933'],0,1.0,210),(['mixkit__plate-over-a-plate-2935'],-11,.82,280),(['cc0_dry-thud'],-9,1.2,90)]
    if PUZZLE in m: return [(['cc0_click-soft','cc0_key-press','cc0_tap','mixkit__light-switch-sound-2579'],-3,.95,28),(['cc0_book-open'],-9,1.8,40)]
    if ABS_ in m and not (k&{7,8}): return [(['mixkit__plastic-hit-3204'],0,1.35,75),(['cc0_tap','cc0_click-sharp','cc0_mouse-release'],-6,.75,35),(['cc0_impact-wood-light'],-12,2.0,40)]
    if 7 in k and 8 not in k: return [(['mixkit__plastic-hit-3204'],-1,.60,170),(['cc0_toggle','cc0_switch-1'],-9,.8,120),(['cc0_impact-soft-3'],-5,1.3,100)]
    if 8 in k: return [(['cc0_impact-soft-3','cc0_drop-item'],-6,1.5,80),(['cc0_toggle'],-13,1.1,60)]
    if WAX in m: return [(['cc0_impact-wood-light','mixkit__wood-hard-hit-2182'],0,.72,150),(['cc0_stamp-thud'],-5,.75,130)]
    if CHOC in m: return [(['cc0_impact-wood-light'],-2,1.75,45),(['cc0_drop-item'],-6,1.7,50),(['cc0_page-turn'],-26,1.4,25)]
    return [(['cc0_drop-item'],-3,1,90)]
LEVEL=dict(socks_bell=-3,socks=-9,book=0,mug=0,puzzle=-2,bricks=0,headphones=-1,candle=-1,chocolates=-2)
def simt(s,f): return s['t0']+(s['v'][0]*f+(s['v'][-1]-s['v'][0])*f*f/s['n']*.5)/60
nbell=0
rat,mac,sfx,mus=new(),new(),new(),new(); log=[]
st=0; hits=0
for s in S['shots']:
    T0=st/60; f=np.arange(0,s['n']+1,.25); tt=simt(s,f); ev=[]
    for r in csv.DictReader(open(R+'/render/'+s['dump']+'.events.csv')): ev.append((float(r['t']),float(r['energy_J']),int(r['mat_a']),int(r['mat_b']),int(r['kind_a']),int(r['kind_b']),int(r['layer']),float(r['x']),float(r['freq_Hz'])))
    ev=[e for e in ev if tt[0]<=e[0]<tt[-1]]; bus=new(); win={}
    for e in ev:
        t=float(np.interp(e[0],tt,f))/60; g=(max(e[1],1e-7)/1e-3)**.32*.6**e[6]; w=int(t/.010); win.setdefault(w,[]).append((g,t,e))
    ng=0
    for w in win:
        for g,t,e in sorted(win[w],key=lambda q:-q[0])[:3]:
            if g<.05: continue
            slow=s['v'][0]<.6
            if s['gift']=='socks_bell' and BRASS not in e[2:4]: g*=.22 # keep the socks as quiet as they are
            if BRASS in e[2:4]: nbell+=1
            for names,gd,p,ms in recipe(*e[2:6]):
                put(bus,smp(names[rng.integers(len(names))],ms),T0+t,min(g,3.2)*db(gd)*rng.uniform(.82,1.12),np.clip(e[7]*4.5,-.7,.7)+rng.uniform(-.08,.08),p*rng.uniform(.9,1.1)*(.86 if slow else 1))
            ng+=1; hits+=1
    sos=butter(2,5200 if s['film']==0 else 11000,'low',fs=SR,output='sos'); bus=sosfilt(sos,bus,axis=1)
    a,b=int(T0*SR),int((T0+s['n']/60)*SR); seg=bus[:,a:b]; pw=np.sqrt(np.mean(np.sort((seg**2).sum(0))[-max(1,int(.35*(b-a))):])+1e-12)
    pw=lastpw if s.get('same') else pw; lastpw=pw
    bus*=.17*db(LEVEL[s['gift']]+s.get('rattle_db',0))/max(pw,2e-3)
    q=int(.012*SR); m=np.zeros(L); e_=min(L,b+int(.10*SR)); m[a:e_]=1; m[a:a+q]=np.linspace(0,1,q); m[b:e_]=np.linspace(1,0,e_-b); rat+=bus*m
    log.append((s['name'],ng))
    # machine: a knock at every turning point of the shake, air when it moves fastest
    d=np.fromfile(R+'/render/'+s['dump'],np.float32,offset=0); hd=np.fromfile(R+'/render/'+s['dump'],np.int32,4); nb,nn,hz=hd[1],hd[2],hd[3]; off=4+nb*6; P=d[off:].reshape(nn,(nb+1),7)[:,0,:3]
    v=np.linalg.norm(np.gradient(P,1/hz,axis=0),axis=1); ts=np.arange(nn)/hz
    for i in range(3,nn-3):
        if ts[i]<tt[0] or ts[i]>=tt[-1]: continue
        t=T0+float(np.interp(ts[i],tt,f))/60
        if v[i]==v[i-3:i+4].min() and v[max(0,i-40):i+40].max()>.25: put(mac,smp('mixkit__gear-fast-lock-tap-2857',120),t,.10*min(1.5,v[max(0,i-40):i+40].max())*rng.uniform(.8,1.1),rng.uniform(-.3,.3),.62*rng.uniform(.93,1.07)); put(mac,smp('cc0_dry-thud',150),t,.16*min(1.5,v[max(0,i-40):i+40].max()),0,.8*rng.uniform(.93,1.07))
        if v[i]==v[i-3:i+4].max() and v[i]>.3: put(mac,smp('cc0_slide-1',170),t-.05,.035*min(2,v[i])*rng.uniform(.8,1.1),rng.uniform(-.4,.4),.75*rng.uniform(.9,1.1))
    if s.get('flip',-1)>=0:
        for c in range(10):
            for k in range(3+c*4//10):
                put(sfx,smp(['cc0_click-soft-2','cc0_key-press','cc0_tap'][rng.integers(3)],30),T0+(s['flip']+c*.6+(k+.75)*2.6)/60,.040*rng.uniform(.6,1),(c-4.5)/9,rng.uniform(.62,.85))
    if s.get('lamp','n')=='r': put(sfx,smp('mixkit__wrong-answer-bass-buzzer-948',420),T0+s['lampf']/60,.085,0,1.12)
    if s['name']=='easiest': mac[:,a:b]*=db(-6)
    st+=s['n']
# ---- music ----
B=S['beat']/60
GL={'G5':79.08,'C6':84.12,'G6':91.12,'C7':96.15,'G7':103.16,'C8':108.24}; GF={'G5':'glock_medium_G4','C6':'glock_medium_C5','G6':'glock_medium_G5','C7':'glock_medium_C6','G7':'glock_medium_G6','C8':'glock_medium_C7'}
HP={'A2':(45,-5),'C3':(48,-3),'E3':(52,-6),'G3':(55,-11),'B3':(59,-14),'D4':(62,-13),'F4':(65,-1),'A4':(69,-9),'C5':(72,-11),'E5':(76,-12),'G5':(79,-5),'B5':(83,-8),'D6':(86,-7),'F6':(89,-6),'A6':(93,-19),'F2':(41,-9)}
def glock(m,t,g,pan=.12):
    k=min(GL,key=lambda q:abs(GL[q]-m)); put(mus,smp(GF[k],1700,4),t+rng.uniform(-.004,.004),g*rng.uniform(.9,1.05),pan,2**((m-GL[k])/12))
def harp(m,t,g,pan=-.18,ms=1500):
    k=min(HP,key=lambda q:abs(HP[q][0]-m)); put(mus,smp('KSHarp_'+k+'_mf',ms,4),t+rng.uniform(-.005,.005),g*rng.uniform(.88,1.06),pan,2**((m-HP[k][0]-HP[k][1]/100)/12))
def sleigh(t,g): put(mus,smp(f"Sleighbells_Hit_v1_rr{rng.integers(1,3)}_Mid",420),t,g*rng.uniform(.85,1.1),rng.uniform(-.25,.25),rng.uniform(.96,1.05))
G=.105
mel={0:[(0,83,1),(1,83,1),(2,83,2)],1:[(0,83,1),(1,83,1),(2,83,2)],2:[(0,83,1),(1,86,1),(2,79,1.5),(3.5,81,.5)],3:[(0,83,4)],4:[(0,84,1),(1,84,1),(2,84,1.5),(3.5,84,.5)],5:[(0,84,1),(1,83,1),(2,83,1),(3,83,.5),(3.5,83,.5)],6:[(0,83,1),(1,81,1),(2,81,1),(3,83,1)],7:[(0,81,2),(2,86,2)]}
ch={0:(55,[59,62,67]),1:(55,[59,62,67]),2:(55,[59,62,67]),3:(55,[59,62,65]),4:(48,[60,64,67]),5:(55,[59,62,67]),6:(57,[61,64,67]),7:(50,[60,62,66])}
for bar in S['bars']:
    t=bar['beat']*B; k=bar['m']
    if k=='intro':
        for i in range(8): sleigh(t+i*B/2,.055 if i%2==0 else .032)
        for i,m in enumerate([43,55,59,62,43,55,59,62]): harp(m+0,t+i*B/2,.085)
    elif k=='gliss':
        for i in range(8): sleigh(t+i*B/2,.05 if i%2==0 else .03)
        sc=[55,59,62,64,67,71,74,76,79,83,86,88,91]
        for i,m in enumerate(sc): harp(m,t+bar.get('at',0)+i*.052,.05+.003*i,-.4+.06*i,900)
        for i,m in enumerate([50,57,60,62]): harp(m,t+(2+i/2)*B,.08)
        for i,m in enumerate([79,81]): glock(m,t+(3+i/2)*B,G*.8)
    elif k=='panic':
        for i in range(14):
            sleigh(t+i*B/4,.030+.003*i); harp([50,57,60,62][i%4]+(12 if i>7 else 0),t+i*B/4,.05+.003*i,-.18,500)
    elif k=='end':
        for o,m in bar['notes']: (glock if m>76 else harp)(m,t+o*B,G*1.0 if m>76 else .10)
    else:
        for b,m,d in mel[k]: glock(m,t+b*B,G)
        ba,c=ch[k]
        for i in range(8):
            sleigh(t+i*B/2,.050 if i%4==0 else .036 if i%2==0 else .022)
            harp([ba-12 if ba-12>=41 else ba,c[0],c[1],c[2],ba,c[1],c[2],c[1]][i],t+i*B/2,.085 if i%4==0 else .055)
st=0
for s in S['shots']:
    if s.get('lamp','n')=='g':
        t=(st+s['lampf'])/60
        for i,m in enumerate((91,98)): glock(m,t+i*.075,G*.62,.3)
    st+=s['n']
for h in S.get('hush',[]): # silence before the punchline
    a,b=[int(x/60*SR) for x in h]; q=int(.06*SR)
    for x in (mus,mac,sfx): e=np.ones(L); e[a:b]=0; e[a:a+q]=np.linspace(1,0,q); x*=e
mac*=db(-6.5); mus*=db(1.5)
# shared room: one small feedback network for everything
def room(x):
    o=np.zeros_like(x)
    for ch_ in range(2):
        for j,(d,g) in enumerate([(1231,.70),(1499,.68),(1693,.66),(1931,.64)]):
            a=np.zeros(d+j*17+ch_*23+1); a[0]=1; a[-1]=-g; o[ch_]+=lfilter([1],a,x[ch_])
        for d,g in [(241,.6),(83,.6)]:
            b_=np.zeros(d+1); b_[0]=-g; b_[-1]=1; a_=np.zeros(d+1); a_[0]=1; a_[-1]=-g; o[ch_]=lfilter(b_,a_,o[ch_])
    return sosfilt(butter(1,[250,4800],'band',fs=SR,output='sos'),o,axis=1)*.25
dry=rat+mac+sfx+mus; mix=dry+room(rat*.16+mac*.14+sfx*.14+mus*.22)
e=int(.25*SR); mix[:,-e:]*=np.linspace(1,0,e)
def wav(p,x):
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_f32le',p],input=x.T.astype(np.float32).tobytes(),check=True)
def meas(p):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; r=r[r.rindex('Summary'):]
    g=lambda k:float(r.split(k)[1].split()[0]); return g('I:'),g('LRA:'),g('Peak:')
O=R+'/out'; wav(O+'/m0.wav',mix); I,_,P_=meas(O+'/m0.wav'); mix*=db(-30-I)
lim=db(-8.2); env=np.abs(mix).max(0)
from scipy.ndimage import maximum_filter1d,uniform_filter1d
gr=np.minimum(1,lim/np.maximum(maximum_filter1d(env,481),1e-9)); gr=uniform_filter1d(gr,481); mix*=gr
wav(O+'/mix.wav',mix); print('LUFS %.1f LRA %.1f peak %.1f dBTP'%meas(O+'/mix.wav'),'min limiter gain %.1f dB'%(20*np.log10(gr.min())),'impacts played',hits,'of them bell',nbell); print(log)
def rms(x): return [round(float(20*np.log10(np.sqrt(np.mean(x[:,int(i*SR):int((i+1)*SR)]**2))+1e-9)),1) for i in range(int(N/60))]
for n,x in (('rattle',rat),('machine',mac),('sfx',sfx),('music',mus)): print(f'{n:8s}',*rms(x))
