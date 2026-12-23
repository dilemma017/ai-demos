"""Original score + sound design from recorded samples only. Event times come from the edit grid (60 fps frames) and from the topple simulation.
python3 src/audio.py KIT_DIR out.wav"""
import sys,os,json,numpy as np,soundfile as sf,functools
from scipy.signal import butter,sosfilt,lfilter,resample_poly
K=sys.argv[1];R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SR=48000;END=1140;N=int(END/60*SR);rng=np.random.default_rng(6)
@functools.lru_cache(None)
def smp(p):
    x,sr=sf.read(f'{K}/{p}',always_2d=True);x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1);x=x[:sr*16]
    if sr!=SR:
        from math import gcd;g=gcd(sr,SR);x=resample_poly(x,SR//g,sr//g,axis=0)
    return x.astype(np.float32)
def onset(x,th=.25):
    m=abs(x).max(1);w=np.convolve(m,np.ones(96)/96,'same');return int(np.argmax(w>w.max()*th))
def rate(x,r): # varispeed
    if abs(r-1)<1e-4:return x
    i=np.arange(0,len(x)-1,r);j=i.astype(int);f=(i-j)[:,None];return (x[j]*(1-f)+x[np.minimum(j+1,len(x)-1)]*f).astype(np.float32)
bus={k:np.zeros((N+SR*4,2),np.float32) for k in('music','fx')}
def add(b,x,t,g=1.,pan=0.,fin=0.,fout=.02,dur=None):
    """x placed so that sample 0 is at t seconds"""
    if dur:x=x[:int(dur*SR)]
    x=x.copy();n=len(x);a=int(fin*SR);z=min(n,int(fout*SR))
    if a:x[:a]*=np.linspace(0,1,a)[:,None]**1.5
    if z:x[n-z:]*=np.linspace(1,0,z)[:,None]**1.3
    x*=g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)],np.float32)*1.414
    s=int(t*SR)
    if s<0:x=x[-s:];s=0
    e=min(s+len(x),len(bus[b]));bus[b][s:e]+=x[:e-s]
def norm(x):return x/(abs(x).max()+1e-9)
def fx(p,f,db,align='on',r=1.,pan=0.,dur=None,fout=.05,jit=True,lp=None,hp=None,fin=0.):
    """effect with its onset ('on'), loudest point ('pk') or start on frame f"""
    x=norm(smp('sfx/'+p) if not p.startswith('instr') else smp(p));r*=1+(rng.uniform(-.04,.04) if jit else 0);x=rate(x,r)
    if lp:x=sosfilt(butter(2,lp,'low',fs=SR,output='sos'),x,axis=0)
    if hp:x=sosfilt(butter(2,hp,'high',fs=SR,output='sos'),x,axis=0)
    m=np.convolve(abs(x).max(1),np.ones(480)/480,'same');o={'on':onset(x),'pk':int(m.argmax()),'start':0}[align]
    if align=='on':x=x[max(0,o-96):];o=min(o,96)
    add('fx',x,f/60-o/SR,10**(db/20),pan,fout=fout,dur=dur,fin=fin)
C='instruments/Cellos/';NOTE={'C1':36,'E1':40,'G1':43,'B1':47,'D2':50,'F2':53,'A2':57,'C3':60,'E3':64,'G3':67,'B3':71,'D4':74} # real pitch (files are named an octave low)
cents=json.load(open(f'{R}/src/pitch.json'))
def near(m,ks):return min(ks,key=lambda k:abs(NOTE[k]-m))
rr=0
def cel(kind,m,f,db,dur,v='v2',pan=-.12,fin=0.,fout=.12):
    global rr;rr+=1;k=near(m,[k for k in NOTE])
    p={'spic':f'{C}spic/spic_{k}_{v}_RR{rr%2+1}.wav','susvib':f'{C}susvib/susvib_{k}_{v}_1.wav','trem':f'{C}trem/trem_{k}_{v}_1.wav'}[kind]
    if kind=='trem' and k=='B1':p=f'{C}trem/trem_B2_v2_1.wav'
    mi=cents.get(p.split('/')[-1],NOTE[k]);x=smp(p);x=rate(x,2**((m-mi+rng.uniform(-.04,.04))/12));o=onset(x,.12)
    add('music',norm(x[max(0,o-200):int(o+(dur+.4)*SR)]),f/60-200/SR+rng.uniform(-.004,.004),10**((db+rng.uniform(-1,1))/20),pan+rng.uniform(-.06,.06),fin=fin,fout=fout,dur=dur+fout)
PC='instruments/Percussion/'
def drum(p,f,db,r=1.,pan=0.,dur=2.2,lp=None):
    x=rate(smp(PC+p),r*(1+rng.uniform(-.012,.012)))
    if lp:x=sosfilt(butter(2,lp,'low',fs=SR,output='sos'),x,axis=0)
    o=onset(x,.2);add('music',norm(x[max(0,o-60):]),f/60-60/SR,10**((db+rng.uniform(-.8,.8))/20),pan,dur=dur,fout=.5)
i_bd=0
def bd(f,db):
    global i_bd;i_bd+=1;drum(f'BDrumNewhit_v{7 if db>-9 else 6}_rr{i_bd%2+1}_Sum.wav',f,db)
def timp(f,db,note='D'):
    global i_bd;i_bd+=1;p,r=(('Timpani3',2**(54/1200)),('Timpani5',2**(-50/1200)))[note=='A'];drum(f'Timpani/{p}_Hit_v{4 if db>-12 else 3}_rr{i_bd%2+1}_Sum.wav',f,db,r,.15,2.6)
def tom(f,db,hi=0):
    global i_bd;i_bd+=1;n=('Tumba','Conga','Quinto')[hi];drum(f'{n}-HitN_v{3 if db>-16 else 2}_rr{i_bd%2+1}_Sum.wav',f,db,.74,(-.35,.3,.45)[hi],.9)
D2,A2,D3,F3,A3=38,45,50,53,57
# ---------- 0-150 the edge
cel('susvib',D2,0,-10,2.6,'v3',fin=.45,fout=.6);cel('susvib',A2,14,-14,2.3,'v1',.1,fin=.8,fout=.6)
cel('trem',D3,38,-20,1.0,'v2',.1,fin=.85,fout=.15)
fx('risers/mixkit__dark-cinematic-room-tone-3081.flac',0,-24,'start',dur=2.5,fin=.1,fout=.4,jit=False)
fx('whooshes_swells/mixkit__slow-sweeping-swoosh-163.flac',44,-17,'pk',r=1.5,pan=-.25,lp=5000)
x=smp(PC+'susCymb1-cresc-Short_v1.wav');m=np.convolve(abs(x).max(1),np.ones(960)/960,'same');o=m.argmax();q=norm(x[:o]);q=q[-int(1.3*SR):];add('music',q,90/60-len(q)/SR,10**(-22/20),fin=.9,fout=.03)
fx('impacts/mixkit__drum-deep-impact-563.flac',90,-5);bd(90,-5);timp(90,-9)
for n,d in((D2,-9),(A2,-12),(D3,-13),(F3,-15)):cel('susvib',n,90,d,.95,'v3',fout=.25)
# ---------- grid of the score
def ost(f0,f1,root,db,step=15,oct16=False):
    k=0
    for f in np.arange(f0,f1,step/2 if oct16 else step):
        beat=(f-150)%30==0;half=(f-150)%15==0
        cel('spic',root if (k%4!=3) else root+12,f,db+(3 if beat else 0 if half else -4),.24,'v2',fout=.08)
        if beat:cel('spic',root+12,f,db-3,.26,'v2',.2)
        k+=1
ost(150,270,D2,-13);ost(270,390,34+12-12+0,-13);ost(390,480,31+12,-12,oct16=True);ost(480,570,33,-11,oct16=True)
for f in range(150,570,30):
    strong=(f-150)%60==0;bd(f,-9 if strong else -14)
    tom(f+15,-19);tom(f+22.5,-24,1)
    if f>=390:tom(f+7.5,-23,2);tom(f+15,-17,1)
for f in (150,270,330,360,420,480):fx('impacts/mixkit__deep-heartbeat-impact-498.flac',f,-11 if f in(330,360) else -13,dur=1.0,fout=.3)
for f in (210,240,435):fx('impacts/cc0_impact-soft-2.flac',f,-10,r=.8);timp(f,-13,'D')
timp(270,-11,'A');timp(330,-11);timp(360,-11,'A');timp(390,-10);timp(480,-6,'A')
fx('impacts/mixkit__drum-deep-impact-563.flac',480,-7)
for n,d in((33,-10),(45,-13),(52,-14),(57,-16)):cel('trem',n,480,d,1.5,'v2',fin=.02,fout=.02)
# cuts and moves: tight air, loudest just on the picture's fastest frame
W='whooshes_swells/mixkit__'
fx(W+'quick-swoosh-1462.flac',150,-19,'pk',pan=.3);fx(W+'fast-air-sweep-transition-168.flac',178,-27,'pk',pan=.1,lp=6000);fx(W+'quick-swoosh-accent-1464.flac',270,-19,'pk',pan=-.3)
fx(W+'flying-fast-swoosh-1469.flac',397,-13,'pk',pan=-.1)
for f,g,r,p in((407,-18,1.15,.3),(418,-22,.98,-.3)):fx(W+'quick-swoosh-1462.flac',f,g,'pk',r=r,pan=p,dur=.4)
CL='clicks/'
fx(CL+'mixkit__gear-fast-lock-tap-2857.flac',444,-23,dur=.25)
# ---------- 570-600 silence, 600 it comes apart
fx('impacts/mixkit__space-impact-774.flac',600,-3,dur=2.4,fout=1.2);fx('impacts/mixkit__drum-deep-impact-563.flac',600,-3);bd(600,-3);timp(600,-6)
fx(W+'powerful-air-whooshes-3220.flac',603,-10,'pk');drum('cymbal-crash1_mf_rr1.wav',600,-19,dur=2.5)
for n,d in((D2,-8),(A2,-11),(D3,-12),(F3,-14),(A3,-16)):cel('susvib',n,600,d,1.9,'v3',fout=.5)
ost(630,720,D2,-15,oct16=True);ost(720,780,34,-14,oct16=True);ost(780,836,36,-12,oct16=True)
for f in range(630,840,30):
    bd(f,-10 if (f//30)%2 else -14);tom(f+15,-18);tom(f+22.5,-22,1);tom(f+7.5,-24,2)
for n,f,d in((46,720,1.0),(53,720,1.0),(48,780,.9),(55,780,.9)):cel('trem',n,f,-17,d,'v2',fin=.15,fout=.05)
for i,(f,c,r) in enumerate(((660,'classic-click-1117',1.),(690,'hard-typewriter-click-1119',.94),(720,'classic-click-1117',1.08),(750,'single-classic-click-1116',.8))):
    fx(CL+f'mixkit__{c}.flac',f,-19,r=r,pan=(-.35,.3,.05,-.7)[i],dur=.2);fx('impacts/cc0_impact-soft-1.flac',f,-19,r=1.3)
fx('whooshes_swells/cc0_whoosh-reverse-1s.flac',829,-15,'pk');fx(CL+'mixkit__gear-metallic-lock-sound-2858.flac',832,-17,'pk',r=.8,dur=.4)
# ---------- 840 finishes, 960 the name
for i,(f,n,s) in enumerate(((840,34,'clicks/mixkit__on-or-off-light-switch-tap-2585.flac'),(870,36,'paper_foley/mixkit__light-switch-sound-2579.flac'),(900,33,'clicks/mixkit__on-or-off-light-switch-tap-2585.flac'))):
    p=(-.45,-.05,.35)[i];fx(s,f,-13,r=(1,.95,.88)[i],pan=p,dur=.3);fx('impacts/mixkit__deep-heartbeat-impact-498.flac',f,-9,pan=p*.4,dur=.9,fout=.4);bd(f,-7)
    for m,d in((n,-10),(n+12,-12),(n+19,-14)):cel('susvib',m,f,d,.46 if i<2 else .95,'v3',fout=.12)
timp(840,-9);timp(900,-9,'A');timp(930,-12,'A');timp(945,-10,'A');tom(930,-15);tom(937.5,-15,1);tom(945,-13);tom(952.5,-12,1)
cel('trem',45,915,-13,.72,'v2',fin=.5,fout=.03)
fx('impacts/mixkit__drum-deep-impact-563.flac',960,-3);fx('impacts/mixkit__cinematic-impact-echo-780.flac',960,-10,dur=.9,fout=.7);bd(960,-3);timp(960,-6)
for n,d in((D2,-8),(A2,-11),(D3,-12),(54,-14),(A3,-15),(62,-17)):cel('susvib',n,960,d,.55,'v3',fout=.42)
# ---------- the fall: contacts from the rigid body simulation
hits=json.load(open(f'{R}/work/hits.json'));v0=hits[0][1]
for i,(f,v) in enumerate(hits):
    if f>=END-4:break
    g=20*np.log10(v/v0)*2.2;pan=(.52,.62,.58)[min(i,2)]
    fx('impacts/cc0_impact-wood-light.flac',f,-4.5+g,r=(.86,.95,1.04)[min(i,2)],pan=pan);fx('impacts/cc0_dry-thud.flac',f,-9+g,r=(1.15,1.3,1.4)[min(i,2)],pan=pan)
    if i==0:fx('ambience/mixkit__chopping-food-on-the-table-134.flac',f,-15,pan=pan,dur=.09,fout=.05,lp=3500,r=.8)
# ---------- one small shared room, choke, level
def room(x,wet,t=.9):
    y=np.zeros_like(x);inp=sosfilt(butter(1,[180,5200],'band',fs=SR,output='sos'),x,axis=0)
    for ch in(0,1):
        s=np.zeros(len(x))
        for d in np.array([1423,1597,1811,1999,2221,2411])+ch*37:
            a=np.zeros(d+1);a[0]=1;a[d]=-10**(-3*d/SR/t);b=np.zeros(d+1);b[d]=1;s+=lfilter(b,a,inp[:,ch])
        for d in(337,113):
            b=np.zeros(d+1);a=np.zeros(d+1);b[0]=-.6;b[d]=1;a[0]=1;a[d]=-.6;s=lfilter(b,a,s)
        y[:,ch]=s/6
    return x+wet*y
m=room(bus['music'],.30,1.2);f=room(bus['fx'],.13,.7);t=np.arange(len(m))/SR*60
def gate(a,b):return np.clip(np.maximum((a+2.2-t)/2.2,(t-b)*80),0,1)[:,None] # hard choke
g=gate(570,599.9);fade=np.clip((1016-t)/34,0,1)[:,None]**1.4
mix=(m*g*np.where(t[:,None]<1040,fade,0)+f*g*np.where((t[:,None]>985)&(t[:,None]<1050),fade,1))[:N]
mix[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None]
sf.write(sys.argv[2],mix/abs(mix).max()*.5,SR,subtype='PCM_24')
