import numpy as np, pathlib as pl, wave, math, sys, json, os
from functools import lru_cache
library = pl.Path(os.environ.get('FORTUNE_SOUNDS') or pl.Path(__file__).resolve().parent.parent/'sounds')/'VSCO-2-CE'
@lru_cache(maxsize=180)
def readwave(path, seconds=4):
    with wave.open(str(path),'rb') as w:
        rate=w.getframerate()
        b=w.readframes(int(rate*seconds))
        width=w.getsampwidth()
        if width==3:
            u=np.frombuffer(b,dtype=np.uint8).reshape(-1,3)
            x=(u[:,2].astype(np.int32)<<24 | u[:,1].astype(np.int32)<<16 | u[:,0].astype(np.int32)<<8)/2147483648
        elif width==2: x=np.frombuffer(b,dtype='<i2')/32768
        else: raise ValueError(width)
        return rate,x.reshape(-1,w.getnchannels())
def mag(x): return float(np.sqrt(np.mean(x*x))+1e-14)
def dB(x): return round(float(20*np.log10(x+1e-14)),3)
from subprocess import run, PIPE
from collections import defaultdict
import os, time
os.chdir(pl.Path(__file__).resolve().parent)
ff = os.environ.get('FFMPEG','ffmpeg')
rate = 48000
duration = 12
N = duration*rate
audition = 'work'
start = time.perf_counter()
source = pl.Path('../figure/fortune-sfx.wav')
sf, sfx = readwave(source, duration)
assert sf == rate and sfx.shape == (N,2)
pl.Path('work').mkdir(exist_ok=True)
def ffprocess(snd, *filters):
    data = np.ascontiguousarray(snd, dtype='<f4').tobytes()
    p=run([ff,'-nostdin','-hide_banner','-nostats','-loglevel','error','-f','f32le','-ar',str(rate),'-ac','2','-i','-',*filters],input=data,stdout=PIPE,check=True)
    return p.stdout
def meter(snd):
    data=np.ascontiguousarray(snd,dtype='<f4').tobytes()
    p=run([ff,'-hide_banner','-nostats','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-filter:a','loudnorm=I=-30:TP=-8:LRA=7:print_format=json','-f','null','-'],input=data,stderr=PIPE,check=True)
    r=p.stderr.decode('utf-8','replace')
    info=json.loads(r[r.rindex('{'):r.rindex('}')+1])
    return {k:float(info['input_'+k]) for k in ('i','tp','lra')}
def norm(snd, target):
    return snd * 10**((target-meter(snd)['i'])/20)
def midi(note):
    return (int(note[-1])+1)*12 + dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)[note[0]] + note.count('#') - note.count('b')
def softstep(t):
    x=np.clip(t,0.,1.)
    return x*x*(3-2*x)
sources=defaultdict(list)
# VSCO labels use different octave conventions in different sessions.
def register(part,folder,mask,index,extra):
    for wav in sorted((library/folder).glob(mask)):
        tag=wav.stem.split('_')[index]
        sources[part].append((midi(tag)+extra,wav))
register('piano','Keys/Upright Nr1','*_pp_RR1.wav',1,0)
register('harp','Strings/Harp','*_mf.wav',1,0)
register('cello','Strings/Cello Section/pizzT','*_v1_RR1.wav',1,12)
register('violin','Strings/Violin Section/Pizz','*_v1_rr1.wav',2,12)
tracks={key:np.zeros((N,2)) for key in sources}
events=[]
alignments={}
@lru_cache(maxsize=125)
def pitched(part,note,take):
    target=midi(note)
    root,file=min(sources[part],key=lambda pair:abs(pair[0]-target))
    if take==2 and part in ('cello','violin'):
        variant=file.with_name(file.name.replace('RR1','RR2').replace('rr1','rr2'))
        if variant.is_file(): file=variant
    fs,a=readwave(file,4)
    # A spaced stereo pair can cancel the fundamental on a single phone speaker.
    # Align only the anticorrelated piano and harp attacks (max 1.5 ms).
    # Slice the earlier channel from the matching offset, never wrap a sample.
    if part in ('piano','harp') and str(file.relative_to(library)) not in alignments:
        ref=a[:round(.34*fs)]
        w=round(.0015*fs)
        left=ref[w:-w,0]
        def similarity(k):
            right=ref[w+k:w+k+len(left),1]
            return float(np.mean(left*right)/(mag(left)*mag(right)))
        before=similarity(0)
        lag=0
        if before<-.10:
            candidate=max(range(-w,w+1),key=lambda k:similarity(k)-.00095*abs(k))
            if similarity(candidate)>.40 and similarity(candidate)>before+.35:
                lag=candidate
        alignments[str(file.relative_to(library))]=dict(lag=lag,rate=fs,before=round(before,5),after=round(similarity(lag),5))
    if part in ('piano','harp'):
        shift=alignments[str(file.relative_to(library))]['lag']
        if shift:
            n=len(a)-abs(shift)
            l,r=max(-shift,0),max(shift,0)
            a=np.column_stack((a[l:l+n,0],a[r:r+n,1]))
    detune={'piano':0.,'cello':.014,'violin':.05,'harp':.078}[part]
    speed=2**((target-root+detune)/12)
    # Polyphase sinc interpolation via the local resampler, with the original stereo decay.
    hp,lp={'piano':(102,5300),'violin':(164,4400),'cello':(64,2150),'harp':(137,6100)}[part]
    filt=f'asetrate={round(fs*speed)},aresample={rate}:filter_size=48:cutoff=0.96,highpass=f={hp},lowpass=f={lp}'
    b=ffprocess(a,'-af',filt,'-f','f32le','-')
    x=np.frombuffer(b,dtype='<f4').reshape(-1,2).astype(float)
    mon=np.mean(x,axis=1)
    peak=np.max(abs(mon[:rate//4]))
    onset=int(np.argmax(abs(mon)>peak*.055))
    x=x[max(0,onset-216):]
    impulse=mag(np.mean(x[:int(.140*rate)],axis=1))
    # Preserve the left/right microphone differences without losing the lead on a phone.
    m=x.mean(axis=1,keepdims=True)
    x=m+(x-m)*dict(piano=.62,harp=.68,violin=.46,cello=.40)[part]
    return (x/impulse,str(file.relative_to(library)),round(speed,6))
def note(part,at,name,hold,strength,pan,take=1):
    raw,path,ratio=pitched(part,name,take)
    count=min(len(raw),round(rate*hold))
    t=np.arange(count)/rate
    attack=dict(piano=.005,harp=.004,cello=.008,violin=.006)[part]
    release=min(.45*hold,dict(piano=.32,harp=.49,cello=.24,violin=.17)[part])
    env=softstep(t/attack)*softstep((t[-1]-t)/release)
    x=raw[:count]*(strength*env[:,None])*np.array([math.sqrt(1-pan),math.sqrt(1+pan)])
    tracks[part][(np.arange(count)+round(at*rate))%N]+=x
    events.append(dict(t=at,instrument=part,note=name,duration=round(count/rate,5),velocity=strength,pan=pan,ratio=ratio,sample=path))
# The cabinet at dusk. Eight bars of 3/4, one quarter to each clock tick.
# Gently stagger the keys under the hand, leaving the first F# to the existing bell.
for at,key,hold,vel in [
    (.082,'F#4',.83,.64),(.556,'C#5',.44,.59),(.806,'D5',.73,.78),(1.188,'A4',.46,.42),
    (2.062,'A4',.78,.56),(2.553,'F#5',.59,.66),(2.809,'E5',.46,.48),
    (3.055,'B4',1.18,.79),(3.818,'D5',.68,.56),(4.191,'A4',.45,.42),
    (4.541,'E5',.93,.70),(5.037,'G5',.61,.62),(5.434,'F#5',.45,.47),(5.709,'E5',.46,.48),
    (6.062,'D5',1.01,.84),(6.813,'F#5',.53,.55),(7.057,'A5',.78,.53),
    (7.588,'D5',.85,.56),(8.068,'Bb4',.59,.64),(8.456,'A4',.46,.48),(8.699,'G4',.61,.47),
    (9.057,'F#4',.62,.50),(9.344,'G4',.50,.50),(9.638,'B4',1.05,.70),
    (10.566,'C#5',.89,.67),(11.307,'A#4',.62,.50),(11.795,'C#5',.42,.39)]:
    note('piano',at,key,hold,vel,-.035)
# The harp answers the piano in short arcs, underlining the catch, glint and wink.
for at,key,hold,vel in [
    (.039,'B3',1.62,.50),(.284,'D4',1.38,.40),(1.024,'F#4',.64,.25),
    (1.516,'D4',1.52,.40),(1.801,'A4',1.10,.33),(2.012,'C#5',1.2,.39),
    (3.066,'G3',1.68,.43),(3.334,'D4',1.31,.35),(3.572,'A4',1.12,.39),
    (4.555,'A3',1.42,.47),(4.813,'E4',1.28,.37),(5.016,'A4',1.11,.34),(5.171,'C#5',.87,.42),(5.308,'E5',.75,.39),
    (6.044,'D4',1.68,.51),(6.285,'F#4',1.27,.39),(6.518,'A4',1.15,.42),
    (7.563,'G3',1.54,.41),(7.843,'D4',1.27,.37),(8.104,'E4',1.00,.31),
    (9.06,'E3',1.53,.43),(9.364,'B3',1.21,.36),(9.65,'D4',1.08,.41),(10.047,'F#4',.97,.31),
    (10.549,'F#3',1.45,.47),(11.058,'C#4',1.18,.36),(11.562,'E4',.8,.32),(11.812,'F#4',.72,.23)]:
    note('harp',at,key,hold,vel,.22)
# Pizzicato seesaw. The second answer in each pair deliberately changes.
for bar,(root,other,chord,answer) in enumerate([
    ('B2',None,('D4','A4'),'F#4'), ('F#2','A2',('F#4','D4'),'A4'),
    ('G2','D3',('B3','F#4'),'D4'), ('A2',None,('G4','C#4'),'E4'),
    ('D3','A2',('F#4','A4'),'D5'), ('Bb2','D3',('G4','D4'),'E4'),
    ('E2',None,('G4','D4'),'B3'), ('F#2','C#3',('A#3','E4'),'C#4')]):
    b=bar*1.5
    note('cello',b+.022,root,.87,.61 if bar!=1 else .49,-.13,1+bar%2)
    if other: note('cello',b+1.031,other,.45,.28,-.15,2-bar%2)
    for i,k in enumerate(chord):
        note('violin',b+.527+i*.014,k,.44,.205 if bar==0 else .24,-.26+i*.16,1+(i+bar)%2)
    if bar not in (1,3,7):
        note('violin',b+1.049,answer,.42,.24,-.19,1+bar%2)
# All tails, send delays and room reflections cross the loop boundary.
dry=sum(tracks.values())
room=np.zeros_like(dry)
for lag,g in [(.031,.085),(.047,.063),(.077,.059),(.108,.045),(.156,.034),(.217,.020)]:
    room+=np.roll(dry[:,::-1],round(lag*rate),axis=0)*g
def listen(track,filename):
    ffprocess(track,'-y','-ar','24000','-ac','1','-af','volume=9dB','-c:a','libmp3lame','-b:a','112k',filename)
def write(snd,filename):
    ffprocess(snd,'-y','-c:a','pcm_s24le',filename)
idx=np.arange(N)/rate
motion=1-.28*np.exp(-((idx-1.54)/.237)**2)-.09*np.exp(-((idx-9.62)/.12)**2)
music=(dry+room)*motion[:,None]
# Gentle headroom for the mechanism. No compressor or extra clock.
score=norm(music,-33.5)
base=norm(sfx,-32.4)
combined=base+score
balance=meter(combined)
ratio=10**((-30.0-balance['i'])/20)
mix=combined*ratio
score*=ratio
base*=ratio
checks={}
for name,arr in [('music',score),('effects',base),('mix',mix)]:
    mono=arr.mean(axis=1)
    crit=dict(level=meter(arr),mono_dB=dB(mag(mono)/mag(arr)),seamStep=float(np.max(abs(arr[-1]-arr[0]))),
              halfSec=[round(dB(mag(z)),2) for z in np.array_split(mono,24)],rms_dB=dB(mag(arr)))
    assert crit['mono_dB'] > -3.5 and crit['seamStep'] < .012, (name,crit)
    checks[name]=crit
assert abs(checks['mix']['level']['i']+30)<.35 and checks['mix']['level']['tp']<-7.5
write(score,'music.wav')
write(mix,'mix.wav')
listen(mix,'work/listen-mix.mp3')
listen(score,'work/listen-music.mp3')
notes=sorted(events,key=lambda e:e['t'])
report=dict(library='VSCO-2-CE · 440300901dfe9275fd84e0b7763af1f8443ae62e',meter='3/4',bpm=120,frames=360,
            clockEvery=.50,sourceFx=str(source),fxGain=dB(mag(base)/mag(sfx)),checks=checks,
            micAlignment=alignments,seconds=time.perf_counter()-start,nSamples=len(set(e['sample'] for e in events)),events=notes)
pl.Path('score.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps(dict(samples=report['nSamples'],notes=len(notes),seconds=report['seconds'],checks=checks)))
