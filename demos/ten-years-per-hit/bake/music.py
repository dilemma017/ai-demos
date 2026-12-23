import numpy as np,glob,os,re,subprocess,scipy.signal as sg,soundfile as sf,pickle
K=os.path.abspath('audio-kit')+'/';I=K+'instruments/';SR=44100;BPM=120;BT=60/BPM;BARS=16;N=int(SR*BT*4*BARS);OUT=os.path.abspath('assets/snd')+'/'
R=np.random.default_rng(5)
def load(p,mono=True):
    x,s=sf.read(p,always_2d=True);x=x.mean(1) if mono else x
    if s!=SR:x=sg.resample_poly(x,SR,s,axis=0)
    e=np.abs(x) if x.ndim==1 else np.abs(x).max(1);t=np.argmax(e>e.max()*.02);x=x[max(0,t-60):];return x.astype('f4')
def pitch(x,guess):
    s=int(SR*.12);y=x[s:s+int(SR*.5)];y=y-y.mean();n=len(y);F=np.abs(np.fft.rfft(y*np.hanning(n),n*4));best=None
    for o in(-24,-12,0,12,24):
        f0=440*2**((guess+o-69)/12);sc=0
        if f0<24 or f0>4500:continue
        for c in np.linspace(-.45,.45,19):
            f=f0*2**(c/12);h=np.arange(1,9);w=1/h**.6;ii=(h*f*n*4/SR).astype(int);ii=ii[ii<len(F)-2];m=np.array([F[j-1:j+2].max() for j in ii]);hf=((h-.5)*f*n*4/SR).astype(int);hf=hf[hf<len(F)-2];z=np.array([F[j-1:j+2].max() for j in hf])
            s_=(m*w[:len(m)]).sum()-.9*(z*w[:len(z)]).sum()
            if best is None or s_>best[0]:best=(s_,guess+o+c)
    return best[1]
NM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nn(s):m=re.match(r'([A-G])(#?)(-?\d)',s);return NM[m[1]]+(m[2]=='#')+12*(int(m[3])+1)
class Inst:
    def __init__(s,files,g,expect=None):
        s.z=[]
        for f in sorted(files):
            x=load(f);b=g(f);p=pitch(x,b);s.z.append((p,x/np.abs(x).max()))
        off=[round((p-g(f))/12)*12 for (p,_),f in zip(s.z,sorted(files))];o=max(set(off),key=off.count);s.off=o
        s.z=[(g(f)+o+np.clip(p-g(f)-o,-.5,.5),x) for (p,x),f in zip(s.z,sorted(files))]
    def note(s,m,dur,rel=.12,att=0,one=False):
        p,x=min(s.z,key=lambda q:abs(q[0]-m)) if not one else s.z[one];r=2**((m-p)/12);n=min(int((dur+rel)*SR),int(len(x)/r)-2);t=np.arange(max(n,8))*r;i=np.minimum(t.astype(int),len(x)-2);f=t-i;y=x[i]*(1-f)+x[i+1]*f
        e=np.ones(len(y));a=int(att*SR)
        if a:e[:a]=np.linspace(0,1,min(a,len(e)))[:len(e[:a])]
        k=int(rel*SR);k=min(k,len(y));e[-k:]*=np.linspace(1,0,k)**1.5;return (y*e).astype('f4')
g_=lambda f:nn(re.search(r'_([A-G]#?\d)_',os.path.basename(f))[1]);gp=lambda f:21+2*int(re.search(r'_(\d+)\.wav',f)[1])
P=lambda d:Inst([f for f in glob.glob(I+f'Piano/Player_dyn{d}_rr1_*.wav')],gp)
V=lambda k,v:Inst(glob.glob(I+f'Violins/**/VlnEns_{k}_*_v{v}*.wav',recursive=True),g_)
C=lambda k,v:Inst([f for f in glob.glob(I+f'Cellos/**/{k}_*_v{v}*1.wav',recursive=True)],g_)
print('load');pno=P(2);pnoL=P(3) if glob.glob(I+'Piano/Player_dyn3*') else pno;vs=V('susVib',2);vt=V('Trem',2);vp=V('Pizz',2);cs=C('susvib',3);cp=C('spic',2);cz=C('pizzT',2)
hp=glob.glob(I+'Harp/**/*.wav',recursive=True);print('offsets',dict(pno=pno.off,vs=vs.off,vp=vp.off,cs=cs.off,cp=cp.off),[os.path.basename(h) for h in hp[:3]])
hr=Inst(hp,g_) if re.search(r'_([A-G]#?\d)_',os.path.basename(hp[0])) else None
pc=lambda n:[load(f)/1 for f in sorted(glob.glob(I+'Percussion/**/'+n,recursive=True))]
D=dict(bd=pc('BDrumNewhit_v3*')+pc('BDrumNewhit_v4*'),sn=pc('Snare2-HitSN_v6*')+pc('Snare2-HitSN_v7*')+pc('Snare2-HitSN_v5*'),sn9=pc('Snare2-HitSN_v9*'),tap=pc('Snare2-taps_v3*')+pc('Snare2-taps_v2*'),tb=pc('Tamb1-Shake*'),tbh=pc('Tamb1-Hit*'),tm=pc('Tumba-HitN_v3*'),cg=pc('Conga-HitN_v3*'),qt=pc('Quinto-HitN_v3*'),cym=pc('cymbal-crash1_mf*'),cyl=pc('cymbal-crash1_f*'),cre=pc('susCymb1-cresc-Short*'),tim=pc('Timpani2_Hit_v3*'),tri=pc('Triangle3-HitM*'),brk=pc('BrakeDrum1*'),anv=pc('Anvil*'))
D={k:[x/np.abs(x).max() for x in v] for k,v in D.items()};print({k:len(v) for k,v in D.items()})
MEL=[(1.5,'B4'),(.5,'D5'),(1,'F#5'),(1,'E5'),(1.5,'D5'),(.5,'E5'),(1,'D5'),(1,'B4'),(1.5,'A4'),(.5,'D5'),(1,'F#5'),(1,'A5'),(.5,'G5'),(.5,'F#5'),(3,'E5'),
(1.5,'B4'),(.5,'D5'),(1,'F#5'),(1,'B5'),(1.5,'A5'),(.5,'G5'),(1,'F#5'),(1,'D5'),(1,'E5'),(1,'F#5'),(1,'D5'),(1,'A4'),(1.5,'C#5'),(.5,'D5'),(2,'E5'),
(1,'G5'),(.5,'F#5'),(.5,'G5'),(2,'B5'),(1,'A5'),(.5,'G5'),(.5,'A5'),(2,'C#6'),(1.5,'D6'),(.5,'C#6'),(1,'B5'),(1,'A5'),(3,'F#5'),(.5,'E5'),(.5,'D5'),
(1,'B4'),(.5,'D5'),(.5,'G5'),(2,'B5'),(1.5,'A5'),(.5,'G5'),(2,'E5'),(1,'F#5'),(.5,'E5'),(.5,'D5'),(2,'B4'),(1,'C#5'),(1,'E5'),(2,'A5')]
t=0;M=[]
for d,n in MEL:M.append((t,d,nn(n)));t+=d
assert t==64,t
CH=['Bm','G','D','A','Bm','G','D','A','G','A','Bm','D','G','A','Bm','A'];TR=dict(Bm=(35,[47,50,54,59]),G=(31,[43,47,50,55]),D=(38,[45,50,54,57]),A=(33,[45,49,52,57]))
class Mix:
    def __init__(s):s.b=np.zeros((N,2),'f4')
    def add(s,x,beat,g=1,pan=0,hum=.006):
        i=int(beat*BT*SR+R.normal(0,hum)*SR)%N;x=x*g;L=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2;p=0
        while p<len(L):k=min(N-i,len(L)-p);s.b[i:i+k]+=L[p:p+k];p+=k;i=(i+k)%N
    def dr(s,n,beat,g=1,pan=0,rt=1):
        x=D[n][R.integers(len(D[n]))];r=rt*R.uniform(.96,1.04);y=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x);s.add(y[:int(SR*3.2)],beat,g*R.uniform(.85,1.05),pan)
def room(b,sec,wet,dark=5200,pre=.018):
    n=int(sec*2.2*SR);r=np.random.default_rng(3);ir=r.standard_normal((n,2))*np.exp(-6.9*np.arange(n)/SR/sec)[:,None];ir=sg.sosfilt(sg.butter(2,[180,dark],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0));ir=np.concatenate([np.zeros((int(pre*SR),2)),ir]);
    F=lambda x:np.fft.rfft(x,N,axis=0);k=np.zeros((N,2));k[:len(ir)]=ir;return b+wet*np.fft.irfft(F(b)*F(k),N,axis=0)
def lim(b,rms,peak=.80):
    b=b-b.mean(0);b=b*rms/np.sqrt((b**2).mean());return np.tanh(b/peak)*peak
def save(name,b,kb,sr=44100,mono=False,loop=True):
    if loop:p=int(.3*SR);b=np.concatenate([b[-p:],b,b[:p]])
    if mono and b.ndim==2:b=b.mean(1)
    sf.write('/tmp/x.wav',np.clip(b,-1,1),SR);subprocess.check_call(['ffmpeg','-v','error','-y','-i','/tmp/x.wav','-ar',str(sr),'-c:a','libmp3lame','-b:a',f'{kb}k',OUT+name+'.mp3'])
def bars():
    for b in range(16):r,ch=TR[CH[b]];yield b,r,ch
# --- 2026: strings, piano, real drums in a hall
m=Mix()
for t,d,n in M:
    m.add(vs.note(n,d*BT*1.04,.22,.05),t,.42,-.25);m.add(vs.note(n-12 if t<32 else n-12,d*BT*1.04,.22,.05),t,.25,-.4);m.add(pno.note(n,d*BT+.5,.5),t,.30,.12);
    if t>=32:m.add(vt.note(n+12 if n<76 else n,d*BT,.2,.05),t,.10,-.5)
for b,r,ch in bars():
    m.add(cs.note(r+12 if r<36 else r,4*BT,.25,.06),b*4,.42,.3);m.add(cs.note(ch[2],4*BT,.25,.08),b*4,.20,.45);m.add(vs.note(ch[1]+12,4*BT,.3,.1),b*4,.12,-.1);m.add(vs.note(ch[3]+12,4*BT,.3,.1),b*4,.12,-.6)
    for e in range(8):m.add(cp.note(r+(12 if e%4!=3 else 24),.2,.1),b*4+e*.5,.42 if e%2==0 else .28,.25)
    for e in range(16):
        if b>=4 or e%2==0:m.add(pno.note([ch[0],ch[2],ch[1],ch[3]][e%4]+12+(12 if e%8>3 else 0),.35,.35),b*4+e*.25,.13+.05*(e%4==0),.2)
    m.dr('bd',b*4,.75);m.dr('bd',b*4+2.5,.38);m.dr('sn',b*4+1,.16,.1);m.dr('sn',b*4+3,.19,.1)
    for e in range(8):m.dr('tb',b*4+e*.5,.05 if e%2 else .035,.4)
    if b%4==3:
        for e in range(4):m.dr('tim',b*4+3+e*.25,.25+.08*e,-.1)
    if b in(0,8):m.dr('cym',b*4,.30,-.2)
    if b in(7,15):x=D['cre'][0];m.add(x,b*4+4-len(x)/SR/BT*.62,.20,.2)
save('m0',lim(room(m.b,2.1,.42),.115),112)
# --- 2016: big drums, plucked strings, wide and compressed
m=Mix()
for t,d,n in M:
    m.add(vp.note(n,.6,.3),t,.55,-.2);m.add(pnoL.note(n,d*BT+.3,.4),t,.42,.05);m.add(pnoL.note(n+12,d*BT+.2,.3),t,.14,.1);m.add(vt.note(n-12,d*BT,.15,.04),t,.16,.3)
for b,r,ch in bars():
    m.add(cs.note(r+12 if r<36 else r,4*BT,.15,.03),b*4,.42,0);m.add(vt.note(ch[2]+12,4*BT,.2,.1),b*4,.11,-.6);m.add(vt.note(ch[3]+12,4*BT,.2,.1),b*4,.11,.6)
    for e in range(4):m.dr('bd',b*4+e,.95);m.dr('tm',b*4+e+.5,.30,-.3);m.dr('cg',b*4+e+.75,.22,.35)
    for e in(1,3):m.dr('sn9',b*4+e,.22);m.dr('tbh',b*4+e,.12,.1)
    for e in range(8):m.add(cz.note(r+(12 if e%2==0 else 24),.3,.15),b*4+e*.5,.40,.1)
    if b in(0,8):m.dr('cyl' if D['cyl'] else 'cym',b*4,.22)
save('m1',lim(room(m.b,.9,.20,7000),.150,.62),96)
# --- 2006: grim ostinato, crunched and band-limited
m=Mix()
for t,d,n in M:m.add(cs.note(n-12,d*BT*1.02,.1,.02),t,.50,-.1);m.add(vs.note(n,d*BT,.1,.03),t,.26,.25)
for b,r,ch in bars():
    for e in range(16):m.add(cp.note([r+12,r+12,r+24,r+12,r+19,r+12,r+24,r+22 if CH[b]=='Bm' else r+19][e%8],.12,.06),b*4+e*.25,.62 if e%4==0 else .40,-.3+.6*(e%2))
    m.dr('bd',b*4,1.0);m.dr('bd',b*4+1.5,.6);m.dr('bd',b*4+2,.8);m.dr('sn9',b*4+1,.55);m.dr('sn9',b*4+3,.55);m.dr('brk',b*4+2.5,.16,.4)
    for e in range(4):m.dr('tim',b*4+3+e*.25,.22)
b_=room(m.b,1.3,.25,3600);b_=np.tanh(lim(b_,.30,.7)*2.2)*.42;b_=sg.sosfilt(sg.butter(4,[70,7200],'band',fs=SR,output='sos'),np.tile(b_,(2,1)),axis=0)[N:]
save('m2',lim(b_,.135,.6),64,32000)
# --- 1996: a tracker module: few 8-bit samples, stretched over the keyboard
def lo(b,sr,bits,cut=None):
    k=int(round(SR/sr));x=b if b.ndim==2 else b[:,None];h=x[::k];q=2**(bits-1);h=np.round(np.clip(h*q,-q,q-1))/q;return np.repeat(h,k,axis=0)[:len(b)]
m=Mix()
def one(inst,at):return min(range(len(inst.z)),key=lambda i:abs(inst.z[i][0]-at))
sv,sp,sc,szz=one(vs,71),one(pno,62),one(cz,45),one(vs,59)
for t,d,n in M:m.add(vs.note(n,d*BT*.95,.05,.01,one=sv),t,.42,-.2,0);m.add(vs.note(n,d*BT*.9,.05,.01,one=sv),t+.375,.13,.5,0)
for b,r,ch in bars():
    for e in range(8):m.add(cz.note(r+12+(12 if e%4==3 else 0),.24,.03,one=sc),b*4+e*.5,.62,0,0)
    for e in(0,1.5,3):
        for q in ch[1:]:m.add(pno.note(q+12,.42,.05,one=sp),b*4+e,.20,.25,0)
    for e,k in enumerate('k.h.s.hk.hk.s.hh'):
        if k=='k':m.add(D['bd'][0][:9000]*np.linspace(1,0,9000),b*4+e*.25,.9,0,0)
        if k=='s':m.add(D['sn9'][0][:9000]*np.linspace(1,0,9000),b*4+e*.25,.5,.05,0)
        if k!='.':m.add(D['tbh'][0][:2600]*np.linspace(1,0,2600),b*4+e*.25,.14,.3,0)
x=lim(m.b,.16,.7);save('m3',lo(x,14700,8),64,32000)
# --- chips: generated on purpose
def osc(kind,f,n,duty=.5,vib=0):
    t=np.arange(n)/SR;ph=np.cumsum(f*(1+vib*np.sin(2*np.pi*5.6*t)*np.minimum(t*4,1)))/SR%1
    return {'sq':np.where(ph<duty,1.,-1.),'tri':np.round((4*np.abs(ph-.5)-1)*7.5)/7.5,'sin':np.sin(2*np.pi*ph)}[kind]
hz=lambda n:440*2**((n-69)/12)
def env(n,a,d,s,r):e=np.ones(n)*s;A=max(1,int(a*SR));Dd=int(d*SR);e[:A]=np.linspace(0,1,A)[:len(e[:A])];k=e[A:A+Dd];k[:]=np.linspace(1,s,Dd)[:len(k)];q=min(n,int(r*SR));e[-q:]*=np.linspace(1,0,q);return np.round(e*15)/15
m=Mix();nz=np.random.default_rng(1).choice([-1.,1.],SR)
def noise(n,k):return np.repeat(nz,k)[:n]
for t,d,n in M:
    k=int(d*BT*.94*SR);m.add(osc('sq',hz(n),k,.25,.006)*env(k,.004,.12,.62,.03),t,.24,0,0);m.add(osc('sq',hz(n)*1.004,k,.125,.006)*env(k,.004,.1,.4,.03),t+.5,.075,.3,0)
for b,r,ch in bars():
    for e in range(16):k=int(.25*BT*SR*.9);m.add(osc('sq',hz([ch[0],ch[1],ch[2],ch[3]][e%4]+12),k,.5)*env(k,.002,.05,.3,.02),b*4+e*.25,.085,-.3,0)
    for e in range(8):k=int(.5*BT*SR*.8);m.add(osc('tri',hz(r+12+(12 if e%2 else 0)),k)*env(k,.002,.1,.8,.02),b*4+e*.5,.42,0,0)
    for e,q in enumerate('k.h.s.h.k.k.s.hh'):
        if q=='k':k=int(.11*SR);f=np.linspace(170,42,k);m.add(osc('tri',f,k)*np.linspace(1,0,k),b*4+e*.25,.62,0,0)
        if q=='s':k=int(.13*SR);m.add(noise(k,5)*np.linspace(1,0,k)**2,b*4+e*.25,.20,0,0)
        if q=='h':k=int(.03*SR);m.add(noise(k,2)*np.linspace(1,0,k),b*4+e*.25,.07,0,0)
save('m4',lim(m.b,.105,.7),64,44100,True)
m=Mix() # 1976: two beeps, high and low
for i,(t,d,n) in enumerate(M):
    k=int(.095*SR);m.add(osc('sq',hz(n),k)*env(k,.001,.01,1,.004),t,.30,0,0)
    if d>=1:m.add(osc('sq',hz(n-12),k)*env(k,.001,.01,1,.004),t+.5,.22,0,0)
save('m5',lim(m.b,.062,.7),40,22050,True)
m=Mix() # the terminal: one relay and one tone
for i,(t,d,n) in enumerate(M):
    if d<1 :continue
    k=int(.07*SR);m.add(osc('sin',hz(n),k)*env(k,.002,.02,.8,.01),t,.30,0,0)
save('m6',lim(m.b,.040,.7),40,22050,True)
print('music ok');pickle.dump(None,open('/tmp/ok','wb'))
