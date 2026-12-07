import wave
from pathlib import Path
import numpy as np
from PIL import Image
from atelier import Atelier, paper_texture


ROOT=Path(__file__).resolve().parent


def sky():
    w,h=4608,1200
    rng=np.random.default_rng(452)
    a=np.linspace(-np.pi,np.pi,w,dtype='f4')[None,:]
    z=np.linspace(1.25,-.55,h,dtype='f4')[:,None]
    stops=[-.55,-.04,.015,.115,.27,.49,.78,1.25]
    cols=np.array([[123,138,153],[234,175,154],[255,202,148],[254,190,147],
                   [217,159,161],[156,149,174],[100,139,164],[64,111,140]])
    out=np.broadcast_to(np.stack([np.interp(z,stops,c) for c in cols.T],axis=2),(h,w,3)).copy()
    def noise(nx,ny):
        arr=Image.fromarray(rng.integers(0,256,(ny,nx),dtype='uint8'))
        return np.asarray(arr.resize((w,h),Image.Resampling.BICUBIC),dtype='f4')/255
    structure=.56*noise(24,67)+.26*noise(70,158)+.13*noise(215,280)+.05*noise(472,421)
    cloud=np.clip((structure-.485)*3.5,0,1)**1.32
    cloud*=.42+.34*np.exp(-((z-.25)/.27)**2)
    out=out*(1-cloud[:,:,None])+cloud[:,:,None]*np.array([164,132,157])
    edge=np.maximum(0,cloud-np.roll(cloud,-3,axis=0))
    out+=edge[:,:,None]*np.array([79,51,22])
    dist=np.sqrt((a-.045)**2+(z-.119)**2)
    glow=np.exp(-dist*7)*.57
    out=out*(1-glow[:,:,None])+glow[:,:,None]*[255,212,154]
    disc=np.clip((.027-dist)/.0017,0,1)*(.98-.30*cloud)
    out=out*(1-disc[:,:,None])+disc[:,:,None]*[255,247,207]
    out+=rng.normal(0,.42,(h,w,1))
    Image.fromarray(np.uint8(np.clip(out,0,255))).save(ROOT/'afterglow.jpg',quality=97,subsampling=0)


def score():
    rate=48000
    rng=np.random.default_rng(9412)
    mix=np.zeros((20*rate,2))
    def put(t,w,pan):
        start=round(rate*t)
        w=w[:min(len(w),len(mix)-start)]
        if len(w):
            mix[start:start+len(w)]+=w[:,None]*[np.cos(pan*np.pi/2),np.sin(pan*np.pi/2)]
    def string(start,midi,strength,pan):
        freq=440*2**((midi-69)/12)
        x=np.arange(int(4.2*rate))/rate
        tone=np.zeros(len(x))
        for i,amp in enumerate([1,.35,.18,.095,.068,.027],1):
            phase=2*np.pi*freq*i*(1+i*i*.00009)*x
            tone+=amp*np.exp(-x*(1.35+i*.34))*np.sin(phase+.08*i)
        tone*=strength*(1-np.exp(-x*95))
        put(start,tone,pan)
        for lag,vol in [(.094,.095),(.179,.073),(.287,.042),(.46,.025)]:
            if start+lag<20: put(start+lag,tone*vol,1-pan)
    notes=[(.20,50,.066),(.59,57,.043),(1.46,62,.050),(2.49,64,.039),
           (3.33,54,.047),(3.78,61,.040),(4.60,69,.045),(5.7,66,.036),
           (6.48,47,.059),(6.91,54,.038),(7.75,62,.046),(8.60,64,.036),
           (9.24,57,.046),(9.62,61,.034),(10.03,69,.060),(10.48,74,.038),
           (11.40,71,.044),(12.13,66,.042),(12.82,55,.060),(13.24,62,.048),
           (13.79,69,.040),(14.78,67,.047),(15.72,50,.066),(16.16,57,.047),
           (16.82,66,.047),(17.58,64,.038),(18.05,62,.053)]
    for s,m,g in notes: string(s,m,g,rng.uniform(.27,.72))
    # Each hinge gets a brush, followed by short close-mic fibre ticks at its seat.
    for j,(a,b) in enumerate([(.40,.80),(.84,1.22),(1.24,1.65),(1.69,2.04),(2.05,2.48),
                              (2.54,2.91),(2.94,3.77),(3.77,4.27),(4.28,5.12),(5.12,5.57),
                              (5.53,6.36),(6.36,6.98),(6.96,7.81),(7.68,8.46),(8.39,8.95),(8.79,9.71)]):
        x=np.arange(round((b-a)*rate))/rate
        white=rng.normal(0,1,len(x)+20)
        mid=np.convolve(white,np.ones(6)/6,'valid')[:len(x)]-np.convolve(white,np.ones(19)/19,'valid')[:len(x)]
        env=np.sin(np.pi*x/(b-a))**1.65
        mod=np.interp(x,np.linspace(0,b-a,21),rng.uniform(.21,1,21))
        sound=mid*env*mod*.090
        for _ in range(13):
            pos=rng.uniform(.23,.96)*(b-a); dur=rng.uniform(.001,.007)
            sound+=mid*.085*np.exp(-((x-pos)/dur)**2)
        put(a,sound,.33 if j%3==0 else .58)
    x=np.arange(len(mix))/rate
    for i,(a,b,mids) in enumerate([(0,7,[50,57,64]),(5.6,12.8,[47,54,62]),(10,16.4,[55,62,69]),(14.5,20,[50,57,66])]):
        u=np.clip((x-a)/(b-a),0,1)
        env=np.sin(np.pi*u)**1.4
        for j,m in enumerate(mids):
            f=440*2**((m-69)/12)
            for c in range(2):
                mix[:,c]+=.0068*env*np.sin(2*np.pi*f*(1+.0005*c)*x+.11*np.sin(3.1*x+j)+.6*j)
    mix*=np.minimum(1,np.maximum(0,(20-x)/.67))[:,None]
    with wave.open(str(ROOT/'fold-and-air.wav'),'wb') as out:
        out.setparams((2,2,rate,0,'NONE','not compressed'))
        out.writeframes(np.asarray(np.clip(mix,-.99,.99)*32767,'<i2').tobytes())


if __name__=='__main__':
    np.save(ROOT/'room.npy',Atelier().data)
    Image.fromarray(paper_texture()).save(ROOT/'washi.png')
    sky()
    score()
