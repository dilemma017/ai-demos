"""Local recorded library, stereo resampler and envelope. No network or plug-ins."""
from pathlib import Path
import numpy as np
from functools import lru_cache
import wave,os,subprocess as sp, json, re
R=48000
T=24
N=T*R
base=Path(__file__).resolve().parents[1]
OUT=base/'mix'
OUT.mkdir(exist_ok=True)
SOUNDS=Path(os.environ.get('TANGERINE_SOUNDS',base/'sounds'))
VS=SOUNDS/'VSCO-2-CE'
FX=SOUNDS/'SFX-Mixkit-CC0'
def ff(args,buf=None):
    return sp.check_output(['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','2',*map(str,args)],input=buf,creationflags=sp.CREATE_NO_WINDOW)
def ensure():
    if not (VS.is_dir() and FX.is_dir()): raise RuntimeError('Sample libraries not found. Set TANGERINE_SOUNDS, see README.md')
def stereo(y):
    return np.repeat(y.reshape(-1,1),2,axis=1) if y.ndim==1 or y.shape[-1]==1 else y[:,:2]
def sample(x,n):
    m=np.minimum(np.maximum(x,0),len(n)-1.001)
    k=m.astype(np.int32);return n[k]+(n[k+1]-n[k])*(m-k).astype('f')[:,None]
@lru_cache(maxsize=32)
def load(p):
    p=Path(p)
    if p.suffix.lower()=='.wav':
        try:
            with wave.open(str(p)) as w:
                h=w.getframerate();n=w.getnchannels()
                b=w.readframes(w.getnframes());d=w.getsampwidth()
                if d==2:z=np.frombuffer(b,'<i2').astype('f')/32768
                elif d==3:
                    a=np.frombuffer(b,'u1').reshape(-1,3)
                    z=a[:,2].view('i1').astype('f')/128.+a[:,1]/32768.+a[:,0]/8388608.
                elif d==4:z=np.frombuffer(b,'<i4').astype('f')/2147483648.
                else:raise ValueError(d)
                z=stereo(z.reshape(-1,n)).astype('f')
                if h==R:return z
                return sample(np.arange(0,len(z)-1,h/R),z).astype('f')
        except (wave.Error,ValueError):pass
    raw=ff(['-i',p,'-vn','-ar',R,'-ac',2,'-f','f32le','pipe:1'])
    return np.frombuffer(raw,'<f').reshape(-1,2).copy()
def encode(z,path):
    y=np.ascontiguousarray(z,dtype='<f')
    ff(['-f','f32le','-ar',R,'-ac',2,'-i','pipe:0','-c:a','pcm_s24le',path],y.tobytes())
def listen(z,path):
    y=np.ascontiguousarray(z,dtype='<f')
    ff(['-f','f32le','-ar',R,'-ac',2,'-i','pipe:0','-ar',24000,'-ac',1,'-b:a','80k',path],y.tobytes())
def loudness(y,block=960):
    a=np.pad(y,((0,(-len(y))%block),(0,0))).reshape(-1,block,2)
    return np.sqrt(np.mean(a*a,(1,2)))
def gain(db):return 10.**(db*.05)
def eq(y,lo=75,hi=9500):
    # Taper below and above the mix window. Keep a little headroom on either side.
    n=2**int(np.ceil(np.log2(len(y)+2800)))
    a=np.fft.rfft(y,n,axis=0)
    f=np.maximum(1.,np.fft.rfftfreq(n,1./R))
    k=1./np.sqrt((1+(lo/f)**6)*(1+(f/hi)**6))
    return np.fft.irfft(a*k[:,None],n,axis=0)[:len(y)].astype('f')
def room(a,decay=1.6,delay=.024,stereo_mix=.2,seed=711):
    # Early reflections with a short, decorrelated stereo tail.
    n=int(decay*R)
    h=np.random.default_rng(seed).standard_normal((n,2)).astype('f')
    h[:int(delay*R)]=0.
    h*=np.exp(np.arange(n)*(-6./n))[:,None]
    h=eq(h,183,4900)
    h/=np.sqrt((h*h).sum(axis=0))
    h[int(delay*R)+160,0]+=.16
    h[int(delay*R)+411,1]+=.19
    y=np.fft.irfft(np.fft.rfft(a,axis=0)*np.fft.rfft(h,len(a),axis=0),len(a),axis=0)
    return a+y.astype('f')*stereo_mix
def layer(y,snd,t,level,pan,attack=.001,release=.03,block=1440):
    a=np.array(snd,'f',copy=True)
    if len(a)<8:return
    left=min(len(a),max(2,round(attack*R)))
    right=min(len(a),max(2,round(release*R)))
    a[:left]*=np.sin(np.linspace(0,np.pi/2,left))[:,None]**2
    a[-right:]*=np.cos(np.linspace(0,np.pi/2,right))[:,None]**2
    a*=gain(level)/(loudness(a,block).max()+.000001)
    a*=np.sqrt(np.array([1.-pan,1.+pan],'f'))
    off=round(t*R)%len(y)
    j=min(len(a),len(y)-off)
    y[off:off+j]+=a[:j];y[:len(a)-j]+=a[j:]
    return round(float(20*np.log10(max(.0000001,np.max(np.abs(a))))),3)
def fxbank():
    return {f.stem:f for f in sorted(FX.rglob('*')) if f.suffix.lower() in ('.wav','.mp3','.ogg','.flac','.m4a')}
def resolve(bank,end):
    return next(v for k,v in bank.items() if k.endswith(str(end)))
def pack():
    bank=fxbank()
    chosen=['cc0_paper-rip','cc0_paper-crumple',2385,3102,2100,2996,3097,3216,1324,125,156,2826,2834,'cc0_pop-1',1264,1462,1464,1471,163,167]
    out=[]
    for i,tag in enumerate(chosen):
        path=resolve(bank,tag);waveform=load(path)
        v=loudness(waveform,960)
        onset=np.argmax(v>v.max()*.08)*.02
        peak=np.argmax(v)*.02
        start=max(0.,onset-.04)
        if peak>start+1.23:start=peak-.52
        print(i,tag,'duration,first,loudest,start',*(round(x,3) for x in [len(waveform)/R,onset,peak,start]),flush=True)
        a=np.zeros((int(1.45*R),2),'f')
        layer(a,waveform[int(start*R):int((start+1.34)*R)],0,-18,0,release=.03)
        out.append(a)
    for k in range(2):listen(np.vstack(out[10*k:10*k+10]),OUT/('bank%d.mp3'%k))
if __name__=='__main__':ensure();pack()
