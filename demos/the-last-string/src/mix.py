"""Calibrated quiet delivery. No later track gain in the MP4 container."""
from air import *
def measure(path):
    cmd=['ffmpeg','-hide_banner','-nostats','-loglevel','info','-threads','2','-i',str(path),'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-']
    res=sp.run(cmd,stdout=sp.DEVNULL,stderr=sp.PIPE,creationflags=sp.CREATE_NO_WINDOW,check=True)
    b=res.stderr.decode('utf-8','replace').rsplit('Summary:',1)[-1]
    result={}
    for k,j in [('I','LUFS'),('LRA','LU'),('Peak','dBFS')]:
        result[k]=float(re.search(r'\b'+k+r':\s+([\-+.0-9]+)\s+'+j,b)[1])
    return result
def db(a):return float(np.round(20*np.log10(max(.0000001,float(a))),2))
def smooth(x):return .5-.5*np.cos(np.clip(x,0.,1.)*np.pi)
def review(z):
    seg=[]
    for i in range(T):
        a=z[i*R:(i+1)*R]
        seg.append([i,db(np.sqrt((a*a).mean())),db(np.abs(a).max())])
    return seg
def writepreview(y,name):
    g=gain(min(12.,-1.-db(np.abs(y).max())))
    for k in range(2):listen(y[k*R*12:(k+1)*R*12]*g,OUT/(name+str(k)+'.mp3'))
def mixit():
    ensure()
    s=load(OUT/'foley.wav');m=load(OUT/'music.wav')
    assert s.shape==m.shape==(N,2)
    if max(abs(m).max(),abs(s).max())>=.998:raise AssertionError('Stem too hot')
    x=np.arange(N)/R
    # Sparse plucks in front of long strings. Protect the two pith accents.
    lift=smooth((x-11.94)/.81)*(1.-smooth((x-20.32)/1.21))
    sfx_gain=gain(-2.92-1.11*lift)
    music_gain=gain(-4.3-2.27*lift)
    for sec,dur,depth in [(.311,.137,2.4),(1.796,.184,2.1),(9.508,.138,1.9),(21.64,.173,2.3)]:
        music_gain*=gain(-depth*np.exp(-((x-sec)/dur)**2))
    fx=s*sfx_gain[:,None]
    score=m*music_gain[:,None]
    combined=fx+score
    z=eq(combined,31,15430)
    # FFT filtering has a boundary, so retain the continuous wrap at the cut.
    hand=smooth(np.minimum(x,T-x)/.071)
    z=z*hand[:,None]+combined*(1.-hand[:,None])
    target=-30.25
    out=OUT/'sound.wav'
    encode(z,out)
    orig=measure(out)
    g=min(target-orig['I'],-3.3-orig['Peak'])
    z*=gain(g)
    encode(z,out)
    final=measure(out)
    assert -31.3<=final['I']<=-29.4 and final['Peak']< -2.
    report={'foley':measure(OUT/'foley.wav'),'music':measure(OUT/'music.wav'),'gain dB':g,'final':final,'by_second':review(z),
        'wrap jump':db(abs(z[0]-z[-1]).max()),'pause_rms':db(np.sqrt(np.mean(z[round(11.62*R):round(11.887*R)]**2))),
        'peak RMS by second dB':[(i,db(loudness(fx[i*R:i*R+R]).max()),db(loudness(score[i*R:i*R+R]).max())) for i in range(24)]}
    (OUT/'levels.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    writepreview(z,'sound')
    print(report['foley'],report['music'],final,report['wrap jump'],report['pause_rms'],flush=True)
    print(report['by_second'])
if __name__=='__main__':mixit()
