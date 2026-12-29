"""Prepare the final hold and encode the selected AAC mix."""
import json,csv,math,sys,os,subprocess as sp,hashlib,time,wave
from pathlib import Path
import numpy as np
from sources import R,A,S,ff
from soundcheck import wavefile,coefs,peak,check

C=R/'checks'


path=A/'pass4'
IN=1140*800
OUT=round(19.92*S)
assert (IN,OUT)==(912000,956160)
def readjson(f):return json.loads(f.read_text(encoding="utf-8-sig"))
def writejson(file,value):
    temp=file.with_suffix('.writing')
    temp.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')
    os.replace(temp,file)
def pcm(filename,array):
    tmp=filename.with_suffix('.building.wav')
    with wave.open(str(tmp),'wb') as file:
        file.setparams((2,2,S,0,'NONE','not compressed'))
        file.writeframes(np.rint(array*32768).clip(-32768,32767).astype('<i2').tobytes())
    os.replace(tmp,filename)
def blend(u):
    return (.5-.5*np.cos(math.pi*np.clip(u,0,1)))[:,None]
def guard(folder,before=1030,after=1926,advance=635,accent=0.):
    # Align a long MDCT frame boundary with the instant the points stop.
    # An additional zero block on either side keeps the overlap/add tails outside the silence.
    # Retain bit-identical master PCM everywhere except the two short transition regions.
    folder.mkdir(exist_ok=True,parents=True)
    fx,music,master=(wavefile(A/'pass3'/(key+'.wav')).astype(float) for key in ('foley','music','mix'))
    t=np.arange(IN-4400,IN)
    adjust=blend((t-(IN-4400))/1700)
    old=fx[t].copy()
    fx[t]+=adjust*(fx[t+advance]-fx[t])
    master[t]+=fx[t]-old
    drop=blend((IN-before-t)/264.)
    rise=blend((np.arange(OUT,OUT+2600)-OUT-after)/460.)
    # Retain the last 4 ms of the braking transient when an alternate transform grid needs extra taper.
    drop*=1+accent*np.exp(-((t-IN+1373)/239.)**2)[:,None]
    for k,data in [('mix',master),('music',music),('foley',fx)]:
        data[t]*=drop
        data[IN:OUT]=0
        data[OUT:OUT+2600]*=rise
        pcm(folder/(k+'.wav'),data)
    report=dict(cut_sample=IN,return_sample=OUT,guard_before=before,guard_after=after,edge_stop_advance=advance,peak_trim=accent)
    writejson(folder/'adjustment.json',report)
    return wavefile(folder/'mix.wav')
def read_pcm(file):
    return np.frombuffer(ff('-i',file,'-vn','-sn','-dn','-map','0:a:0','-ac',2,'-ar',48000,'-f','f32le','-'),'<f4').reshape(-1,2)
def run(*a):
    sp.run(['ffmpeg','-hide_banner','-nostdin','-v','error','-y','-xerror',*map(str,a)],check=True)
def segment(data):
    q=np.flatnonzero(np.max(np.abs(data),axis=1)>0)
    return [int(q[q<930000][-1]+1),int(q[q>930000][0])]
def test(ref,audio):
    d=read_pcm(audio)
    start,stop=segment(d)
    events=[int(r['frame']) for r in csv.DictReader((C/'beat-check.csv').read_text(encoding='utf-8-sig').splitlines())]
    lag=[coefs(ref,d,t*800,4900,2000)[0] for t in events]
    values=[(t,peak(d,t)[0]) for t in events]
    worst=max(values,key=lambda v:abs(v[1]))
    ok=start<=IN and stop>=OUT and max(map(abs,lag))<=1 and abs(worst[1])<=2
    return dict(passed=bool(ok),samples=len(d),silence_samples=[start,stop],max_delay_samples=max(map(abs,lag)),worst=worst,stop=peak(d,1140),returning=peak(d,1200))
def generate(folder,ref,pad,rate):
    padded=folder/('pad%d.wav'%pad)
    pcm(padded,np.pad(ref,((pad,0),(0,0))))
    aac=folder/('check-%d-%d.m4a'%(pad,rate))
    run('-i',padded,'-map','0:a:0','-af','asettb=expr=1/48000,asetpts=N-%d'%pad,'-vn','-map_metadata','-1','-c:a','aac','-b:a',str(rate)+'k','-ac',2,'-ar',48000,'-avoid_negative_ts','disabled','-movie_timescale',48000,'-movflags','+faststart',aac)
    return aac
def mux(src,temp,aac):
    run('-i',src,'-i',aac,'-map','0:v:0','-map','1:a:0','-map_metadata','-1','-c','copy','-video_track_timescale',60000,'-movie_timescale',48000,'-t',26,'-avoid_negative_ts','disabled','-movflags','+faststart',temp)

if __name__ == '__main__':
    ref = guard(path)
    track = generate(path, ref, 384, 256)
    result = test(ref, track)
    print(result)
    if not result['passed']:
        raise RuntimeError('Check the AAC timing before using this mix')
