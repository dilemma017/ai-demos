"""Close-miked lever clicks, a single struck wire gong and the sound of a quiet room."""
from pathlib import Path
import math
import wave
import numpy as np

ROOT=Path(__file__).resolve().parent
SR=48000
rng=np.random.default_rng(82916)
out=np.zeros((20*SR,2))


def put(t,s,pan,level=1):
    start=round(t*SR)
    v=s[:max(0,min(len(s),len(out)-start))]
    if len(v):
        out[start:start+len(v)]+=v[:,None]*np.array([math.cos(pan*math.pi/2),math.sin(pan*math.pi/2)])[None,:]*level


def room_noise():
    n=len(out)
    freq=np.fft.rfftfreq(n,1/SR)
    power=1/(1+(freq/170)**1.3)/(1+(freq/820)**2.3)
    s=np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*power)
    return s/np.std(s)


air=room_noise()
for i in range(2):
    out[:,i]=.00148*(.70*air+.30*room_noise())
tt=np.arange(len(out))/SR
out+=np.sin(2*np.pi*99.94*tt)[:,None]*.00025
events=[]
for k in range(78):
    t=k*.25+(.60 if k>40 else 0)
    if t>=20:break
    events.append(round(t*SR))
    x=np.arange(round(.095*SR))/SR
    # Dry lock, then the smaller rebound of the fork against its banking pin.
    high=k%2==0
    sig=np.zeros(len(x))
    for hz,amp,ms in [(1280 if high else 1020,.62,.009),(2925 if high else 2380,.79,.0048),
                       (4820 if high else 3970,.38,.0036),(720,.22,.019)]:
        sig+=amp*np.sin(2*np.pi*hz*x)*np.exp(-x/ms)
    noise=rng.standard_normal(len(x))
    sig+=.56*(noise-.72*np.roll(noise,1))*np.exp(-x/.0025)
    sig*=1-np.exp(-x/.00020)
    sig[188:]+=.21*sig[:-188].copy()
    dist=np.clip((t-11)/7,0,1)
    level=(.119 if high else .106)*(1-.42*dist)
    if k==40:level*=.61
    put(t,sig,.46+.045*(1 if high else -1),level)
    put(t+.017,sig,.70,.07*level);put(t+.029,sig,.24,.045*level)

x=np.arange(9*SR)/SR
gong=np.zeros_like(x)
for hz,amp,decay,detune in [(734,.83,1.60,1.2),(1492,.39,1.16,2.1),
                              (2023,.24,.78,2.9),(3138,.23,.48,4.2),
                              (4280,.13,.30,5.1),(5973,.075,.18,6.2)]:
    ph=2*np.pi*hz*x
    gong+=amp*np.exp(-x/decay)*(.74*np.sin(ph)+.26*np.sin(ph+2*np.pi*detune*x))
gong*=(1-np.exp(-x/.0014))
gong+=.26*np.exp(-x/.0028)*(1-np.exp(-x/.00016))*rng.standard_normal(len(x))
put(10,gong,.42,.32)
for d,p,l in [(.013,.66,.105),(.028,.26,.083),(.043,.74,.061),(.067,.34,.046),(.109,.56,.034),(.147,.26,.022)]:
    put(10+d,gong,p,.32*l)
out*=np.minimum(1,np.maximum(0,(20-tt)/.14))[:,None]
assert events[40]==480000 and events[41]==520800
print('Strike sample:',events[40],'Next tick:',events[41],'Peak:',np.abs(out).max())
with wave.open(str(ROOT/'Nocturne-stereo.wav'),'wb') as w:
    w.setparams((2,2,SR,0,'NONE','not compressed'))
    w.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
