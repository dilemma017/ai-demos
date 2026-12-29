from pathlib import Path
import numpy as np, wave, re, subprocess as sp, functools, json, os
R=Path(__file__).resolve().parents[1]
A=R/'audio'
S=48000
lib=Path(os.environ.get("KINGS_SOUNDS", R/"sounds"))
orch=lib/'VSCO-2-CE'
fx={p.stem.split('-')[-1] if p.name.startswith('mixkit__') else p.stem:p for p in (lib/'SFX-Mixkit-CC0').rglob('*.flac')}
def ff(*args):
    return sp.check_output(['ffmpeg','-nostdin','-v','error',*map(str,args)])
@functools.lru_cache(maxsize=62)
def read(p):
    p=Path(p)
    if p.suffix=='.wav':
        with wave.open(str(p),'rb') as w:
            rate=w.getframerate()
            n=w.getnchannels()
            width=w.getsampwidth()
            a=w.readframes(w.getnframes())
        if width==3:
            u=np.frombuffer(a,'u1').reshape(-1,3).astype('i4')
            x=(((u[:,2]<<24)+(u[:,1]<<16)+(u[:,0]<<8))/2147483648.).reshape(-1,n)
        else:x=np.frombuffer(a,'<i'+str(width)).reshape(-1,n)/(2.**(width*8-1))
        if n==1:x=np.repeat(x,2,axis=1)
    else:
        rate=S
        x=np.frombuffer(ff('-i',p,'-ac','2','-ar',S,'-f','f32le','-'),'<f4').reshape(-1,2).astype(float)
    if np.max(abs(x.mean(axis=1)))<.3*np.max(abs(x)):x=np.repeat(x[:,:1],2,axis=1)
    return rate,x
def eprofile(x,ms=5,s=S):
    step=int(s*(ms/1000))
    return np.sqrt(np.mean(x[:(len(x)//step)*step].reshape(-1,step*2)**2,axis=1))
def wav(p,x):
    with wave.open(str(p),'wb') as w:
        w.setparams((2,2,S,0,'NONE','not compressed'))
        w.writeframes((x*32767).round().clip(-32767,32767).astype('<i2').tobytes())
def data(p,doc):p.write_text(json.dumps(doc,ensure_ascii=False,indent=2),encoding='utf8')
