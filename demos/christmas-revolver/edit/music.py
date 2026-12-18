from pathlib import Path
# Six bars at 80 BPM. The edit retimes the 18-second loop.
import numpy as np, wave
SR=48000; DUR=18.0; N=int(SR*DUR); BEAT=60/80
rng=np.random.default_rng(1225)
L=np.zeros(N); R=np.zeros(N)
def mtof(m): return 440*2**((m-69)/12)
def add(sig, t0, gain, pan):
    i0=int(round(t0*SR))%N; idx=(np.arange(len(sig))+i0)%N
    np.add.at(L, idx, sig*gain*np.cos((pan+1)*np.pi/4)); np.add.at(R, idx, sig*gain*np.sin((pan+1)*np.pi/4))
def musicbox(m, dur=2.8):
    t=np.arange(int(dur*SR))/SR; f=mtof(m)
    s=np.sin(2*np.pi*f*t)*np.exp(-t/0.9)+0.35*np.sin(2*np.pi*2*f*t)*np.exp(-t/0.35)+0.12*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/0.08)
    return s*np.minimum(1,t/0.002)
def bell(m, dur=4.0):
    t=np.arange(int(dur*SR))/SR; f=mtof(m); s=0
    for r,a,d in [(1,1,2.2),(2.0,0.45,1.4),(2.76,0.3,0.9),(5.4,0.12,0.35),(8.9,0.05,0.15)]: s=s+a*np.sin(2*np.pi*f*r*t)*np.exp(-t/d)
    return s*np.minimum(1,t/0.003)
def glint(m):
    t=np.arange(int(0.6*SR))/SR; f=mtof(m)
    return (np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*f*3.01*t))*np.exp(-t/0.12)*np.minimum(1,t/0.001)
# F | Dm | Bb | C | Bb | C   (melody: original)
mel=[[(0,81),(1,84),(2,89),(3,88)],[(0,86),(2,84),(3,81)],[(0,82),(1,86),(2,89),(3,86)],
     [(0,88),(2,91),(3,88)],[(0,86),(1,84),(2,82),(3,81)],[(0,79),(2,84),(3,88)]]
chords=[[65,69,72],[62,65,69],[58,62,65],[60,64,67],[58,62,65],[60,65,67]]
for b in range(6):
    bt=b*4*BEAT
    for beat,m in mel[b]: add(musicbox(m), bt+beat*BEAT, 0.30, 0.15)
    ch=chords[b]; arp=[ch[0],ch[1],ch[2],ch[1]+12,ch[2],ch[1],ch[2]+0,ch[0]+12]
    for k,m in enumerate(arp): add(musicbox(m,2.0), bt+k*BEAT/2, 0.13, -0.3)
    add(bell(ch[0]+12), bt, 0.10, 0.0)
    # warm pad: soft detuned sines with slow swell, wraps into next bar
    t=np.arange(int(4*BEAT*SR*1.25))/SR; env=np.sin(np.pi*np.clip(t/(4*BEAT*1.25),0,1))**2
    pad=sum(np.sin(2*np.pi*mtof(m-12)*t*d) for m in ch for d in (0.998,1.002))*env
    add(pad, bt-0.25*BEAT, 0.035, 0.0)
    # twinkle glints following the light chase (head crosses the string once per bar)
    run=[96,98,101,103,105,103,101,98]
    for k,m in enumerate(run): add(glint(m), bt+k*BEAT/2+0.01, 0.035*(1.0 if k==0 else 0.6), np.sin(k)*0.6)
    for k in range(3): add(glint(int(rng.choice([98,101,103,105,108]))), bt+rng.uniform(0,4*BEAT), 0.02, rng.uniform(-0.8,0.8))
# circular convolution reverb (tail wraps -> seamless)
def ir(seed):
    r=np.random.default_rng(seed); t=np.arange(int(2.2*SR))/SR
    h=r.standard_normal(len(t))*np.exp(-t/0.55); h[:int(0.015*SR)]=0
    hh=np.zeros(N); hh[:len(h)]=h; return hh/np.sqrt((h**2).sum())
FL,FR=np.fft.rfft(L),np.fft.rfft(R)
wl=np.fft.irfft(FL*np.fft.rfft(ir(1)),N); wr=np.fft.irfft(FR*np.fft.rfft(ir(2)),N)
outL=L+0.32*wl; outR=R+0.32*wr
# gentle low-cut via FFT (circular, keeps loop)
fr=np.fft.rfftfreq(N,1/SR); hp=1/np.sqrt(1+(60/np.maximum(fr,1))**4)
outL=np.fft.irfft(np.fft.rfft(outL)*hp,N); outR=np.fft.irfft(np.fft.rfft(outR)*hp,N)
x=np.stack([outL,outR],1); x/=np.abs(x).max()*1.05
with wave.open(str(Path(__file__).with_name('music-18.wav')),'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
print('ok')
