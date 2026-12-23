exec(open('bake/music.py').read().split("print('load')")[0])
import glob
E=K+'sfx/';cc=lambda n:load(glob.glob(E+f'**/cc0_{n}.flac',recursive=True)[0]);pf=lambda n:load(sorted(glob.glob(I+'Percussion/**/'+n,recursive=True))[0])
nrm=lambda x:x/np.abs(x).max()
def rs(x,r):return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x).astype('f4')
def bp(x,a,b,o=2):return sg.sosfilt(sg.butter(o,[a,b],'band',fs=SR,output='sos'),x).astype('f4')
class T:
    def __init__(s,d):s.b=np.zeros((int(d*SR),2),'f4')
    def a(s,x,t,g=1,p=0):
        i=int(t*SR);n=min(len(x),len(s.b)-i);
        if n<=0:return s
        y=x[:n].copy();y[-min(n,300):]*=np.linspace(1,0,min(n,300));s.b[i:i+n,0]+=y*g*np.cos((p+1)*np.pi/4)*1.3;s.b[i:i+n,1]+=y*g*np.sin((p+1)*np.pi/4)*1.3;return s
def rm(b,sec=.7,wet=.16):
    n=int(sec*1.6*SR);r=np.random.default_rng(3);ir=r.standard_normal((n,2))*np.exp(-6.9*np.arange(n)/SR/sec)[:,None];ir=sg.sosfilt(sg.butter(2,[200,6000],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0));w=np.stack([sg.fftconvolve(b[:,c],ir[:,c])[:len(b)] for c in(0,1)],1);return b+wet*w
def out(n,b,pk,kb=80,mono=False,fade=.08):
    k=int(fade*SR);b=b.copy();b[-k:]*=np.linspace(1,0,k)[:,None] if b.ndim==2 else np.linspace(1,0,k);b*=pk/np.abs(b).max();sf.write('/tmp/x.wav',np.concatenate([b]),SR);subprocess.check_call(['ffmpeg','-v','error','-y','-i','/tmp/x.wav','-c:a','libmp3lame','-b:a',f'{kb}k']+(['-ac','1'] if mono else [])+[OUT+n+'.mp3'])
def loop(n,x,sec,pk,kb=80,xf=.5):
    L=int(sec*SR);X=int(xf*SR);y=x[:L+X].copy();w=np.linspace(0,1,X);y[:X]=y[:X]*np.sqrt(w)+y[L:L+X]*np.sqrt(1-w);y=y[:L];p=int(.1*SR);y=np.concatenate([y[-p:],y,y[:p]]);y*=pk/np.abs(y).max();sf.write('/tmp/x.wav',y,SR);subprocess.check_call(['ffmpeg','-v','error','-y','-i','/tmp/x.wav','-c:a','libmp3lame','-b:a',f'{kb}k','-ac','1',OUT+n+'.mp3'])
R=np.random.default_rng(8);gl=[cc('coins-handful-1'),cc('coins-handful-2'),cc('coin-clink'),cc('coin-drop'),cc('coins-clink-sequence')]
# road roar: recorded air, moved up; engine: slowed ratchet over a cello tremolo
hv=cc('ambience-office-hvac-45s');road=bp(rs(hv[:int(SR*20)],2.6),260,6500);loop('road',road,4,.5)
ra=pf('Ratchet1-Fast*');tr_=load(glob.glob(I+'Cellos/**/trem_C1_v2_1.wav',recursive=True)[0]);print('ratchet',len(ra)/SR,'trem',len(tr_)/SR)
def tile(x,n,xf=.12):
    X=int(xf*SR);x=x[int(.15*SR):-int(.25*SR)];y=x.copy()
    while len(y)<n:y=np.concatenate([y[:-X],y[-X:]*np.linspace(1,0,X)+x[:X]*np.linspace(0,1,X),x[X:]])
    return y[:n]
n=int(4*SR);r1=tile(ra,n*2);en=nrm(bp(rs(r1,.62)[:n],45,900))*.8+nrm(tile(tr_,n))*.55+nrm(bp(rs(r1,1.0)[:n],500,2600))*.10;loop('eng',np.tanh(en*1.2),3,.6)
imp=[cc(f'impact-soft-{i}') for i in(1,2,3)];dt=cc('dry-thud');st=cc('stamp-thud');bd=pf('BDrumNewhit_v4*') if glob.glob(I+'Percussion/BDrumNewhit_v4*') else pf('BDrumNewhit_v3*');brk=pf('BrakeDrum1*');anv=pf('Anvil_Hit1*');scr=pf('susCymb1-scrape1*');crs=pf('cymbal-crashshort*')
for v in range(3):
    t=T(1.7);f=lambda s=.12:1+R.uniform(-s,s)
    t.a(nrm(rs(bd,1.15*f())),0,.95).a(nrm(rs(dt,.62*f())),0,.75,.1).a(nrm(rs(imp[v],.7*f())),.004,.7,-.1).a(nrm(rs(brk,.55*f())),.002,.34,.25).a(nrm(rs(anv,.50*f()))[:int(.35*SR)],.006,.16,-.3).a(nrm(rs(st,.8*f())),.055,.5,.3).a(nrm(rs(crs,.72*f()))[:int(.6*SR)],.0,.16,0)
    for k in range(9):t.a(nrm(rs(gl[R.integers(4)],R.uniform(.8,1.9))),.03+R.random()**1.5*.75,R.uniform(.05,.17),R.uniform(-.8,.8))
    t.a(nrm(rs(scr,1.4*f()))[:int(.8*SR)]*np.linspace(1,0,int(.8*SR))[:len(nrm(rs(scr,1.4))[:int(.8*SR)])] if len(rs(scr,1.4))>SR else nrm(scr),.08,.10,.2)
    out(f'cr{v}',rm(np.tanh(t.b*1.1),.6,.15),.89)
bt=[load(p) for p in sorted(glob.glob(I+'Percussion/BellTree*'))]
t=T(2.0);t.a(nrm(cc('whoosh-long-2s')),0,.55,-.2).a(nrm(cc('downlifter-2s')),0,.30,.1).a(nrm(rs(bd,.8)),0,.7)
for k in range(46):
    u=k/46;t.a(nrm(rs(gl[R.integers(5)][:int(.5*SR)],R.uniform(1.1,2.4)*(1.25-.5*u))),.02+u**1.25*1.35+R.uniform(0,.03),R.uniform(.05,.19)*(1-.45*u),R.uniform(-.9,.9))
t.a(nrm(cc('paper-rip')),.02,.30,-.4).a(nrm(rs(cc('paper-rip'),.75)),.12,.22,.4);out('dn',rm(t.b,1.0,.22),.75,96,fade=.4)
t=T(2.0);t.a(nrm(cc('whoosh-reverse-1s')),0,.40,.1).a(nrm(cc('swell-soft-3s'))[int(.9*SR):],0,.25)
for k in range(34):u=k/34;t.a(nrm(rs(gl[R.integers(4)][:int(.4*SR)],R.uniform(1.2,1.7)*(1+.7*u))),.02+u*.80+R.uniform(0,.03),R.uniform(.04,.13)*(.5+.6*u),R.uniform(-.9,.9))
GLK=sorted(glob.glob(I+'Percussion/**/*lock*',recursive=True));print([os.path.basename(g) for g in GLK][:6]);GLK=[g for g in GLK if g.endswith('.wav')]
hp=Inst(glob.glob(I+'Harp/**/*_mf.wav',recursive=True),g_);
for i,q in enumerate([59,62,66,69,71,74,78,83,86]):t.a(hp.note(q,.9,.5),.10+i*.075,.42+.03*i,-.6+.15*i)
t.a(nrm(pf('Triangle3-HitM_v2*')),.80,.16,.3).a(nrm(pf('susCymb1-hit_mp*')),.80,.22,-.2);out('up',rm(t.b,1.4,.26),.72,96,fade=.5)
for v,(s,r) in enumerate([('whoosh-short',.8),('whoosh-soft',1.15),('whoosh-medium-1s',1.5)]):
    x=nrm(rs(cc(s),r));t=T(len(x)/SR+.15);t.a(x,0,.8);y=nrm(bp(rs(hv[SR*v:SR*v+SR],3.1),300,5200));w=np.hanning(len(y));t.a(y*w,.0,.4);out(f'ps{v}',t.b,.7,64,True)
t=T(.9);t.a(nrm(rs(cc('whoosh-short'),1.2)),0,.6).a(hp.note(78,.4,.3),.03,.5,-.2).a(hp.note(83,.5,.3),.09,.5,.2);out('nm',rm(t.b,.9,.22),.7,64)
t=T(.16);t.a(nrm(cc('tick-soft')),0,.7).a(nrm(rs(cc('click-soft'),1.2)),0,.25);out('tk',t.b,.6,48,True,.03)
t=T(1.6);t.a(nrm(rs(scr,1.0))[:int(1.4*SR)],0,.8);
# --- old machines
def lofi(x,k,b):q=2**(b-1);y=np.round(np.clip(x[::k],-1,1)*q)/q;return np.repeat(y,k)
def rdm(n):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',OUT+n+'.mp3','-f','f32le','-ac','1','-ar',str(SR),'-']),'f4')
for a,b in(('cr1','y_cr'),('dn','y_dn'),('up','y_up'),('ps0','y_ps')):x=lofi(rdm(a),4,7);out(b,np.stack([x,x],1),.75,48,True)
x=lofi(np.tile(rdm('eng')[int(.1*SR):int(3.1*SR)],2),5,6);loop('y_en',x,3,.5,48)
nz=np.random.default_rng(1).choice([-1.,1.],SR*3);sq=lambda f,d=.5:np.where(np.cumsum(f)/SR%1<d,1.,-1.)
def st4(e):return np.round(e*15)/15
def c2(n,x,pk):out(n,np.stack([x,x],1).astype('f4'),pk,48,True,.01)
n=int(.62*SR);h=np.repeat(nz,14)[:n]*st4(np.linspace(1,0,n)**1.4)*.8+sq(np.linspace(150,38,n))*st4(np.linspace(1,0,n)**2)*.5;c2('z_cr',h,.6)
n=int(1.1*SR);i=np.arange(n);f=900*2**(-(i//(SR//24))*3/12);c2('z_dn',sq(np.maximum(f,40.),.25)*st4(np.linspace(1,.1,n)),.42)
f=220*2**(np.array([0,4,7,12,16,19,24,28,31,36,40,43])[np.minimum(i//(SR//16),11)]/12);n2=int(.80*SR);c2('z_up',(sq(f,.25)*st4(np.linspace(1,.2,n)))[:n2],.42)
n=int(.16*SR);c2('z_ps',np.repeat(nz,5)[:n]*st4(np.hanning(n)),.35);n=int(.03*SR);c2('z_tk',sq(np.full(n,1760.),.5)*.7,.28)
n=int(3*SR);i=np.arange(int(3.6*SR));x=sq(np.full(len(i),55.),.25)*.5+sq(np.full(len(i),82.5),.125)*.22+np.repeat(nz,9)[:len(i)]*.10;loop('z_en',x.astype('f4'),3,.4,48,.02)
print('sfx ok')
