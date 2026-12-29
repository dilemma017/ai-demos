"""Confirm the sample clock, compare cues to the front of the transient, and check the muted hold."""
import wave,numpy as np,sys,json,subprocess as sp,math
from pathlib import Path
D=Path(__file__).resolve().parents[1]
A=D/'audio'
S=48000
def wavefile(p):
    with wave.open(str(p),'rb') as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(S,2,2)
        return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype('f')/32768.
def coefs(x,y,t,k=5500,m=10000):
    a=t-k;b=min(t+k,len(x),len(y));a=max(m,a);b=min(b,len(y)-m)
    # Alignment using the entire transient. A one-sample step measures AAC timing independently of level.
    yy=y[a-m:b+m].mean(1).astype(float);xx=x[a:b].mean(1).astype(float)
    n=2**(len(yy)+len(xx)-2).bit_length()
    c=np.fft.irfft(np.fft.rfft(yy,n)*np.fft.rfft(xx[::-1],n),n)[len(xx)-1:len(yy)]
    e=np.r_[0,np.cumsum(yy*yy)]
    sc=c/np.sqrt((e[len(xx):]-e[:-len(xx)]).clip(1e-14)*max(1e-14,(xx**2).sum()))
    j=int(np.argmax(sc))
    return j-m,round(float(sc[j]),6)
def peak(x,f,k=3):
    i=f*800-k*800
    # 4ms stereo RMS, centred in a symmetric window of three frames each side of the event.
    h=192;u=x[i:i+k*1600];q=np.arange(0,len(u)-h+1,8)
    e=np.r_[0.,np.cumsum(np.mean(u**2,axis=1),dtype='f8')]
    p=(e[q+h]-e[q])/h
    a=int(np.argmax(p))
    return [round((q[a]+h*.5)/800.-k,3),round(10*math.log10(max(1.e-18,p[a])),2)]
def check(folder,film=None):
    fdir=A/folder
    foley=wavefile(fdir/'foley.wav');m=wavefile(fdir/'music.wav');ref=wavefile(fdir/'mix.wav')
    assert len(ref)==len(m)==len(foley)==S*26
    beats=json.loads((A/'beats.json').read_text('utf8'))
    assert all(c['sample']==c['frame']*800 and c['seconds']==c['frame']/60 for c in beats['cues'])
    if film:
        v=sp.check_output(['ffmpeg','-hide_banner','-nostdin','-v','error','-i',str(film),'-map','0:a:0','-ac','2','-ar',str(S),'-f','f32le','-'])
        final=np.frombuffer(v,'<f4').reshape(-1,2)
    else:final=ref
    out=dict(source=folder,file=film.name if film else None,samples=len(final),reference_samples=len(ref))
    out['events']=[]
    print('fr  Foley      MIX        Print      Deltasamples  Match')
    for f in [15,45,75,105,120,135,165,195,210,255,285,330,360,405,435,480,510,525,555,600,660,705,735,750,780,810,960,990,1005,1035,1065,1080,1140,1200,1215,1245,1260,1290,1365,1425,1470,1485,1500,1530]:
        p,q,r=[peak(x,f) for x in (foley,ref,final)]
        shift,c=coefs(ref,final,800*f,4900,2000)
        out['events'].append(dict(f=f,foley=p,mix=q,decode=r,delay_samples=shift,correlation=c))
        print('%04d %7.3f %7.3f %7.3f   %5d   %.4f'%(f,p[0],q[0],r[0],shift,c))
    out['muted']={}
    for t0,t1 in [(19.0,19.92),(19.02,19.90),(19.06,19.89)]:
        x=final[round(t0*S):round(t1*S)]
        peakamp=float(np.max(abs(x)));rms=math.sqrt(np.mean(x*x))
        out['muted'][str(t0)]=dict(end=t1,amplitude=peakamp,rms=rms,nonzero_samples=int(np.count_nonzero(x)))
    print('mid hold',out['muted']['19.02'])
    (D/'checks'/('sync-'+(film.stem if film else folder)+'.json')).write_text(json.dumps(out,indent=2,default=float),encoding='utf8')
    if film:
        folder=D/'checks'/film.stem;folder.mkdir(parents=True,exist_ok=True)
        with open(folder/'beat-check.csv','w',encoding='utf-8-sig') as file:
            print('frame,seconds,action,peak_offset_frames,aac_delta_samples,match',file=file)
            for e in out['events']:
                c=next(b for b in beats['cues'] if b['frame']==e['f'])
                print(c['frame'],round(c['seconds'],5),c['action'],e['foley'][0],e['delay_samples'],e['correlation'],sep=',',file=file)
    return out
if __name__=='__main__':
    check(sys.argv[1],(D/sys.argv[2]) if len(sys.argv)>2 else None)
