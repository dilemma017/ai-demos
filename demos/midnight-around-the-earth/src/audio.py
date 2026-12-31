"""Soundtrack from recorded sounds only. Event times come from the same files the picture uses (orbit.f64, shells.f64, timeline.py)."""
import numpy as np,soundfile as sf,subprocess,io,glob,json,csv,re,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
import timeline as T
SR=48000; N=int((T.DUR+3)*SR); B=T.BEAT; r=np.random.default_rng(31)
def dec(p):
    b=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','wav','-ar',str(SR),'-ac','2','-c:a','pcm_f32le','-'],capture_output=True).stdout; return sf.read(io.BytesIO(b),dtype='float32')[0]
def sfx(k): return dec(glob.glob(f'audio-kit/sfx/**/*{k}*',recursive=True)[0])
def filt(x,f,ty='low',o=2): return sosfilt(butter(o,f,ty,fs=SR,output='sos'),x,axis=0).astype(np.float32)
def rs(x,ratio): # >1 = higher
    n=int(len(x)/ratio); i=np.arange(n)*ratio; j=np.minimum(i.astype(int),len(x)-2); f=(i-j)[:,None].astype(np.float32); return x[j]*(1-f)+x[j+1]*f
class Bus:
    def __init__(s): s.d=np.zeros((N,2),np.float32)
    def add(s,x,t,g=1.,pan=0.):
        i=int(round(t*SR)); 
        if i<0: x=x[-i:]; i=0
        n=min(len(x),N-i)
        if n<=0: return
        a=(pan+1)*np.pi/4; s.d[i:i+n]+=x[:n]*np.array([np.cos(a),np.sin(a)],np.float32)*1.414*g
def env(x,a=.004,rl=.08):
    n=len(x);e=np.ones(n,np.float32);k=min(int(a*SR)+1,n);e[:k]=np.linspace(0,1,k);k=min(int(rl*SR)+1,n);e[-k:]*=np.linspace(1,0,k)**1.5; return x*e[:,None]
curve=lambda b,v: np.interp(np.arange(N)/SR/B,b,v).astype(np.float32)[:,None]
# ------------------------------------------------ picture data
F=np.fromfile('bin/frames.f64','<f8').reshape(T.NF,-1); ft=F[:,0]; C=F[:,2:5]; Rv=F[:,5:8]; Fw=F[:,11:14]; act=F[:,22].astype(int); alt=F[:,23]; rng_=F[:,24]
near=np.clip((26-alt)/20,0,1); near=near*near*(3-2*near)
O=np.fromfile('bin/orbit.f64','<f8').reshape(-1,12); S=np.fromfile('bin/shells.f64','<f8').reshape(-1,11)
# ------------------------------------------------ bangs cut out of recorded fireworks
def slices(k,cuts,ln):
    x=sfx(k); o=[]
    for c,l in zip(cuts,ln): y=env(x[int((c-.02)*SR):int((c-.02+l)*SR)].copy(),.002,min(.35,l*.5)); o.append(y/np.abs(y).max())
    return o
BG=slices('multiple-fireworks-explosions-1689',[.03],[2.4])+slices('clear-firework-explosions-2994',[.11,.55,.75,.94,1.1],[.42,.2,.19,.18,1.1])+slices('firework-rockets-explosions-1722',[.03,.80,1.86],[.75,1.0,1.4])+slices('fireworks-whooshes-and-bangs-524',[.03,3.5,5.15],[.9,1.3,1.4])+slices('fireworks-launch-with-people-976',[.98,2.95],[.95,.95])
DB=slices('distant-explosion-1690',[.03,4.19],[2.2,1.2]); LOW=[filt(filt(x,430),900) for x in BG+DB]; LOW=[x/np.abs(x).max() for x in LOW]
near_b,far_b=Bus(),Bus()
cam=lambda t,k: np.array([np.interp(t,ft,k[:,i]) for i in range(3)])
D=[json.load(open(f'bin/{k}.json')) for k in('sydney','istanbul','newyork')]
def basis(la,lo):
    la,lo=np.radians(la),np.radians(lo); u=np.array([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)]); e=np.array([-np.sin(lo),np.cos(lo),0]); return u,e,np.cross(u,e)
BS=[basis(d['lat'],d['lon']) for d in D]; log=[]
for q,s in enumerate(S):
    t,ci,x,y,z,Rr,ty=s[:7]; ci=int(ci); u,e,n=BS[ci]; P=u*(6371+z/1000)+e*x/1000+n*y/1000; c=cam(t,C); d=np.linalg.norm(P-c)*1000; pan=np.clip(np.dot((P-c)*1000/d,cam(t,Rv))*1.5,-.85,.85); nw=np.interp(t,ft,near)
    if nw<.02 or t>T.DUR: continue
    delay=d/343*.10                                  # real delay would be 4-9 s; kept in proportion at one tenth
    g=np.clip(1700/d,.12,1.5)*nw*(Rr/172)*(.35 if ty==9 else 1); i=r.integers(len(BG)); y_=rs(BG[i],r.uniform(.86,1.06)*(172/Rr)**.35); y_=filt(y_,np.clip(9000*(1500/d)**1.1,900,15000))
    near_b.add(y_,t+delay,.5*g*r.uniform(.75,1.15),pan)
    if ty!=9 and r.random()<.55: near_b.add(rs(DB[0],r.uniform(.8,1.0)),t+delay,.22*g,pan*.5)
    log.append((t,d,g))
# orbit: the biggest visible bursts, at most ~11 per second
lat,lon=np.radians(O[:,1]),np.radians(O[:,2]); U=np.stack([np.cos(lat)*np.cos(lon),np.cos(lat)*np.sin(lon),np.sin(lat)],1); w=O[:,3]*O[:,5]; used=[]
for a in np.arange(-.5,T.DUR,.25):
    k=np.where((O[:,0]>=a)&(O[:,0]<a+.25)&(O[:,0]<T.DUR))[0]
    if not len(k): continue
    c=cam(max(a,0),C);f=cam(max(a,0),Fw);v=U[k]*6371-c; ds=np.linalg.norm(v,axis=1); vis=((U[k]*6371)@(c)>6371**2)&((v@f)/ds>np.cos(np.radians(36))); k=k[vis]
    if not len(k): continue
    m=min(len(k),1+int(2.2*np.log10(1+len(k)))); p=w[k]**2;p/=p.sum(); 
    for j in r.choice(k,min(m,len(k)),replace=False,p=p): used.append(j)
for j in used:
    t=O[j,0]; c=cam(max(t,0),C); v=U[j]*6371-c; d=np.linalg.norm(v); pan=np.clip(np.dot(v/d,cam(max(t,0),Rv))*1.6,-.9,.9); far_b.add(rs(LOW[r.integers(len(LOW))],r.uniform(.72,1.1)),t+.22+.22*min(d/9000,1.4),.34*np.clip(w[j]/9,.18,1.3)*r.uniform(.7,1.1)*(1-.8*np.interp(t,ft,near))*(2200/max(d,600))**.18,pan)
# ------------------------------------------------ crowds, city, air
amb=Bus(); nw=np.interp(np.arange(N)/SR,ft,near,right=0).astype(np.float32)
for k,off,b0,g,ci in(('cheering-crowd-loud-whistle-610',.4,8,1.6,0),('stadium-joy-shouting-crowd-3022',1.0,24.5,.55,1),('male-crowd-cheering-and-whistling-457',11.0,43,.62,2)):
    x=sfx(k)[int(off*SR):][:int(4.4*SR)]; x=filt(filt(x,5200),180,'high'); amb.add(env(x,.10,1.2),b0*B-.05,g*.40)
x=sfx('city-traffic-background-ambience-2930')
for b0,o in((7.2,6),(23.7,22),(42.2,44)): amb.add(env(filt(x[int(o*SR):int((o+4.2)*SR)],2600),.5,.8),b0*B,.55)
amb.d*=(nw**.7)[:,None]
air=Bus(); W=sfx('transition-windy-swoosh-1474'); lr=np.gradient(np.log(rng_),ft)
for a,b,g,p in((3.0,8.4,.42,.62),(12,15.2,.34,.56),(21.5,25.2,.40,.60),(28.2,31,.30,.54),(40.4,43.8,.42,.62),(46.6,49.6,.32,.55),(51.2,53,.16,.7)):
    k=(ft/B>=a)&(ft/B<=b); tp=ft[k][np.argmax(np.abs(lr[k]))]; y=filt(rs(W,p),1900); pk=np.argmax(np.convolve(np.abs(y).mean(1),np.ones(2400)/2400,'same'))/SR; air.add(y,tp-pk,g*.55)
x=filt(sfx('distant-sea-humming-ambiance-1191'),420); air.add(env(x[int(9*SR):int(14.6*SR)],1.2,2.),-.4,.16); air.add(env(x[int(20*SR):int(27*SR)],1.5,1.6),52*B,.13)
# ------------------------------------------------ music: sampled strings, harp, glockenspiel
PT=json.load(open('bin/pitch.json')); NN='C C# D D# E F F# G G# A A# B'.split()
def bank(pat,octv):
    L=[]
    for f,v in PT.items():
        if not re.search(pat,f): continue
        m=re.search(r'_([A-G]#?)(\d)',f); nm=NN.index(m[1])+12*(int(m[2])+1)+octv; L.append((nm+((v[0]-nm+6)%12-6),v[1],f))   # name gives the octave, measurement the cents
    return L
glk=bank('Glock',0); real=[PT[g[2]][0] for g in glk]; print('glock measured',[round(x,1) for x in real]); glk=[(PT[g[2]][0],g[1],g[2]) for g in glk]
BK=dict(harp=bank('Harp/',0),vl=bank('Violins/susVib/.*_v[123]',12),vlsp=bank('Violins/Spic/.*_v2',12),pz=bank('Violins/Pizz/.*_v2',12),vc=bank('Cellos/susvib/',12),vcsp=bank('Cellos/spic/.*_v2',12),gl=glk)
cache={}
def smp(f):
    if f not in cache:
        x,sr=sf.read(f,dtype='float32',always_2d=True); x=np.repeat(x,2,1) if x.shape[1]==1 else x[:,:2]; x=resample_poly(x,SR,sr,axis=0).astype(np.float32) if sr!=SR else x; o=int(max(0,PT[f][1]-.006)*SR); cache[f]=x[o:]/np.abs(x).max()
    return cache[f]
mus={k:Bus() for k in BK}; notes=0
def note(ins,m,b,dur,v,pan=0,atk=None,rel=None,hum=.008):
    global notes; notes+=1
    c=sorted(BK[ins],key=lambda q:abs(q[0]-m)); c=[q for q in c if abs(q[0]-m)<=abs(c[0][0]-m)+.6]; q=c[r.integers(len(c))]; x=rs(smp(q[2]),2**((m-q[0])/12)); 
    if dur is not None: x=x[:int((dur*B+(rel or .35))*SR)]
    x=env(x.copy(),atk or .002,rel or .35); mus[ins].add(x,b*B+r.normal(0,hum),v*r.uniform(.92,1.06),pan)
CH=[(0,4,38,[62,64,66,69]),(4,8,47,[59,62,66,69]),(8,11,43,[59,62,67,71]),(11,14.4,42,[57,62,66,69]),(14.4,15.9,40,[59,64,67,71]),(15.9,18.6,43,[59,62,67,71]),(18.6,20.8,47,[59,62,66,71]),(20.8,22.9,45,[57,61,64,69]),(22.9,24.5,45,[57,62,64,69]),
 (24.5,27,38,[57,62,66,69]),(27,29.2,47,[59,62,67,71]),(29.2,30.4,40,[59,64,67,71]),(30.4,32,45,[57,61,64,69]),(32,34,38,[62,66,69,74]),(34,35.6,43,[59,62,67,71]),
 (39.2,40.8,47,[59,62,66,69]),(40.8,43,43,[59,62,64,69]),(43,45.3,38,[57,62,66,69]),(45.3,47.4,37,[57,61,64,69]),(47.4,48.6,47,[59,62,66,71]),(48.6,50,43,[59,62,67,71]),(50,51.2,40,[59,64,67,71]),(51.2,53.5,45,[57,61,64,69]),(53.5,55.5,42,[57,62,66,69]),(55.5,57,43,[59,62,67,71]),(57,58.4,38,[62,66,69,74])]
# loudness of the music follows the number of cities celebrating at that moment
ct=np.array([float(c['screen_t']) for c in csv.DictReader(open('bin/cities.csv'))]); tt=np.arange(0,T.DUR,.05); n=np.array([((ct<=t)&(ct>t-1.3)).sum() for t in tt]); I=np.log10(1+n)/3; I=np.convolve(np.pad(I,10,'edge'),np.ones(21)/21,'valid')
def inten(b): return float(np.clip(np.interp(b*B,tt,I),.12,1))
MEL=[(8,1.5,74),(9.5,.5,76),(10,1,78),(11,2,81),(13,1.4,78),(14.4,1.5,76),(15.9,1.3,79),(17.2,1.4,78),(18.6,1.4,83),(20,.8,81),(20.8,.8,81),(21.6,1.3,83),(22.9,1.6,85),(24.5,2.5,86),(27,1,83),(28,1.2,81),(29.2,1.2,79),(30.4,1.6,81),(32,2,90),(34,1.4,86),
 (39.2,1.6,78),(40.8,1.1,79),(41.9,1.1,81),(43,2.3,86),(45.3,1,85),(46.3,1.1,81),(47.4,1.2,78),(48.6,1.4,83),(50,1.2,79),(51.2,1.1,76),(52.3,1.2,81),(53.5,2,78),(55.5,1.5,83),(57,1.5,81)]
for b,d,m in MEL:
    v=.34+.62*inten(b+.6); note('vl',m,b-.10,d+.12,v,-.22,.09,.45)
    if inten(b+.6)>.62: note('vl',m-12,b-.10,d+.12,v*.65,-.35,.10,.45)
for (b0,b1,ba,ch) in CH:
    i=inten((b0+b1)/2); q=b0>=8
    if q:
        note('vc',ba if ba>=36 else ba+12,b0-.12,b1-b0+.15,.30+.55*i,.28,.12,.5)
        for k,m in enumerate(ch[:3]): note('vc' if m<66 else 'vl',m,b0-.12,b1-b0+.15,(.14+.30*i),.15 if k%2 else -.1,.16,.5)
    # harp
    st=.5 if i<.66 else .25; seq=[ba+12 if ba<45 else ba]+ch+[x+12 for x in ch]; seq=seq+seq[-2:0:-1]
    if not q: st=1.0
    if b0>=55.5: st=.5
    for k,b in enumerate(np.arange(b0,b1-.05,st)): note('harp',seq[k%len(seq)],b,None,(.30+.42*i)*(1.25 if k==0 else r.uniform(.7,.95)),.25-.5*((k%7)/7))
    # pulse
    if 14<=b0<24 or 30<=b0<34 or 43<=b0<52:
        for k,b in enumerate(np.arange(b0,b1-.05,.5)): note('vcsp',[ba if ba>=36 else ba+12,ch[0],ch[1],ch[0]][k%4],b,None,(.20+.42*i)*(1.2 if k%2==0 else .8),.3); 
        if i>.6:
            for k,b in enumerate(np.arange(b0+.25,b1-.05,.5)): note('vlsp',ch[(k*2)%4]+12,b,None,.16+.26*i,-.3)
# glockenspiel: one stroke for every midnight, pitch from the chord, at the exact time the zone reaches 00:00
hrs=sorted({round(float(c['midnight_utc_h']),4) for c in csv.DictReader(open('bin/cities.csv'))}); gc=[]
for h in hrs:
    b=float(T.t_of_utc(h))/B
    if b<-1 or b>58 or 35.7<b<39: 
        if not(35.7<b<39): continue
    ch=next((c for c in CH if c[0]-.01<=b<c[1]),CH[0] if b<1 else None)
    if ch is None: continue
    m=ch[3][len(gc)%4]+24; note('gl',m,max(b,.02),None,.50+.3*inten(b+.4),.1,hum=0); gc.append(h)
    if inten(b+.4)>.6: note('gl',ch[3][(len(gc)+1)%4]+24,b+.25,None,.34,-.15,hum=0)
for t in(.42,.98,1.7): note('gl',[90,86,93][int(t*1.3)%3],(float(T.t_of_utc(10))+t)/B,None,.30,.25,hum=0)     # Kiritimati's own bursts
for k,b in enumerate(np.arange(56.3,58.3,.125)): note('gl',[86,90,93,98,81,90,86,95][k%8],b,None,.30*np.exp(-((b-57)/.75)**2)+.04,r.uniform(-.6,.6))
for k,b in enumerate(np.arange(56.2,57.0,.0833)): note('harp',[62,64,66,69,71,74,76,78,81,83,86,88][min(k,11)],b,None,.34,-.4+.08*k)
G=dict(harp=.17,vl=.78,vlsp=.34,pz=.3,vc=.66,vcsp=.46,gl=.95); print('notes',notes,'zones struck',len(gc),'of',len(hrs))
music=sum(mus[k].d*G[k] for k in mus)
# shared room: sparse decaying echoes, no noise source
def ir(sec,seed,lp):
    q=np.random.default_rng(seed); L=int(sec*SR); y=np.zeros((L,2),np.float32); k=q.integers(int(.012*SR),L,5200); y[k,q.integers(0,2,5200)]=q.choice([-1,1],5200)*np.exp(-k/SR*6.0/sec); y=filt(y,lp); return y/np.sqrt((y**2).sum(0)).mean()
def rev(x,h): return np.stack([fftconvolve(x[:,c],h[:,c])[:N] for c in(0,1)],1).astype(np.float32)
H=ir(2.6,1,4200)
music=music*curve([0,7,8.5,13,16,24,25,29,31.5,34.4,35.9,36.2,39,39.2,42.5,43.5,47,49,53,58.2,60],[.75,.75,.85,.85,1,1.05,.85,.9,1.3,1.3,.0,0,0,.75,.8,.9,.95,1.15,.95,.9,.0]); music+=rev(music,H)*.30
far=far_b.d*curve([0,6,8,34.6,36,38.9,39.4,58,59.6],[2.0,2.0,1,1,.55,.55,1,1,0]); far+=rev(far,H)*.45
nr=near_b.d; nr=nr+rev(nr,H)*.16
st=dict(music=music*.95,far=far*.42,near=nr*.66,crowd=(amb.d+rev(amb.d,H)*.10)*1.05,air=air.d*.8)
for k,v in st.items(): a=v[:int(T.DUR*SR)]; print(k,'peak %.1f dB rms %.1f dB'%(20*np.log10(np.abs(a).max()+1e-9),20*np.log10(np.sqrt((a**2).mean())+1e-9)))
SEG=[('open',0,3),('syd',4.4,6.8),('asia',8,12),('ist',13.2,15.5),('eur',16.5,18.8),('atl',19.2,20.7),('ny',23,25.2),('usa',26,28),('end',28.6,31)]
for k,v in st.items(): print('%6s'%k,' '.join('%s %d'%(n,20*np.log10(np.sqrt((v[int(a*SR):int(b*SR)]**2).mean())+1e-9)) for n,a,b in SEG))
for k in mus: print('%6s'%k,' '.join('%s %d'%(n,20*np.log10(np.sqrt(((mus[k].d*G[k])[int(a*SR):int(b*SR)]**2).mean())+1e-9)) for n,a,b in SEG))
mix=sum(st.values())[:int(T.DUR*SR)]; e=np.ones(len(mix),np.float32); k=int(.5*SR); e[-k:]=np.linspace(1,0,k)**2; k=int(.012*SR); e[:k]=np.linspace(0,1,k); mix*=e[:,None]
# gentle bus compression, then level to target
def lufs(x):
    sf.write('/tmp/m.wav',x,SR,subtype='FLOAT'); o=subprocess.run('ffmpeg -hide_banner -i /tmp/m.wav -af ebur128=peak=true -f null -'.split(),capture_output=True,text=True).stderr; s=o[o.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',s)[1])
p=np.sqrt(np.convolve((mix**2).mean(1),np.ones(2400)/2400,'same'))+1e-6; th=np.percentile(p,93); g=np.minimum(1,(th/p)**.35); g=np.minimum.accumulate(np.lib.stride_tricks.sliding_window_view(np.pad(g,(480,0),'edge'),481)[:,::48].min(1)[None])[0]*0+np.convolve(np.pad(g,(2400,2399),'edge'),np.ones(4800)/4800,'valid')[:len(g)]
mix=mix*g[:,None]; I_,P_,_=lufs(mix); mix*=10**((-30-I_)/20); I_,P_,LR=lufs(mix)
if P_>-7.5: c=10**(-8.2/20); a=np.abs(mix).max(1); q=np.minimum(1,c/np.maximum(np.lib.stride_tricks.sliding_window_view(np.pad(a,(240,240)),481)[:, ::16].max(1),1e-9)); q=np.convolve(np.pad(q,(240,240),'edge'),np.ones(481)/481,'valid'); mix*=q[:,None]; I_,P_,LR=lufs(mix)
print('FINAL LUFS %.1f  true peak %.1f dBTP  LRA %.1f'%(I_,P_,LR)); sf.write('out/sound.wav',mix,SR,subtype='PCM_24')
m=mix.mean(1); print('level per second (dB):',[int(20*np.log10(np.sqrt((m[i*SR:(i+1)*SR]**2).mean())+1e-9)) for i in range(int(T.DUR))])
json.dump(dict(near_events=len(log),far_events=len(used),midnight_strokes=len(gc),notes=notes,lufs=I_,true_peak=P_,lra=LR),open('bin/audio_report.json','w'))
