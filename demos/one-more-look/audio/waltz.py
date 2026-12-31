"""Ride the waltz around the sound effects, with a real silence at the top of the flight.

python waltz.py waltz.wav effects.wav soundtrack.wav
"""
import math,re,subprocess,sys,wave
import numpy as np
sr=48000
n=1482*800
hush=972*800
burst=1250*800
t=np.arange(n)/sr
def amp(x):return 10**(np.asarray(x)/20)
def at(s):return min(n,max(0,round(s*sr)))
def segment(y,start,end):return y[at(start):at(end)]
def read(path):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',path,'-ac','2','-ar',str(sr),'-f','f32le','-'])
    y=np.frombuffer(raw,'<f4').reshape(-1,2).astype(float)[:n]
    return np.pad(y,((0,n-len(y)),(0,0)))
def write(path,y):
    with wave.open(path,'wb') as w:
        w.setparams((2,2,sr,0,'NONE','NONE'));w.writeframes(np.rint(y*32767).astype('<i2').tobytes())
def loudness(path):
    log=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-i',path,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr.rsplit('Summary',1)[1]
    return float(re.search(r'I:\s+(-?[\d.]+)',log)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',log)[1])
def curve(points):
    """Raised-cosine transitions between fader positions; constant outside them."""
    assert all(x[0]<y[0] for x,y in zip(points,points[1:]))
    v=np.full(n,points[0][1],dtype=float)
    for (a,start),(b,end) in zip(points,points[1:]):
        if end==start:v[at(a):at(b)]=end;continue
        r=t[at(a):at(b)]
        v[at(a):at(b)]=start+(end-start)*(.5-.5*np.cos(math.pi*(r-a)/(b-a)))
    v[at(points[-1][0]):]=points[-1][1]
    return v

def faders():
    # Keep the first four celesta notes together. Leave a small beat after the first plume.
    # A slight bias towards the stronger channel makes the first, unusually wide ping fold down to mono.
    return dict(
        pickup=.113,
        left=[(0,.93),(.467,.93),(.593,.78),(1.173,.78),(1.326,.34),(1.582,.34),(1.716,.51),
            (2.31,.51),(2.403,.365),(2.735,.41),(2.819,.5),(3.935,.5),(4.068,.3),(4.593,.3),
            (4.791,.396),(6.13,.418),(6.326,.333),(6.90,.32),(7.22,.55),(9.63,.536),(10.53,.633),
            (11.52,.62),(12.338,.50),(13.613,.423),(14.889,.385),(15.965,.485),(20.835,.367),(21.50,.5)],
        width=[(0,.262),(.39,.262),(.584,.513),(1.084,.52),(1.58,.65),(1.848,.774),
            (3.756,.75),(4.115,.55),(4.611,.55),(5.173,.781),(6.0,.789),(6.40,.52),
            (7.2,.72),(9.5,.65),(11.37,.687),(13.219,.788),(15.231,.606),(16.12,.553),
            (20.838,.734),(21.64,.886),(22.812,.914),(24.12,.752)],
        music_db=[
            (0,20.7),(.382,20.7),(.51,13.97),(.887,14.01),(1.09,14.27),(1.322,18.55),
            (1.614,18.55),(1.747,12.41),(2.253,12.62),(2.397,8.64),(2.696,8.84),
            (2.851,8.07),(3.106,9.1),(3.253,11.23),(3.48,10.75),(3.626,9.55),
            (3.875,10.63),(4.093,12.39),(4.524,12.59),(4.813,8.38),(4.97,7.93),
            (5.099,3.98),(5.159,4.435),(5.315,7.18),(5.635,6.52),(5.836,3.44),
            (5.936,3.22),(6.083,5.17),(6.35,8.76),(6.752,9.06),(7.034,9.18),
            (7.483,19.7),(7.936,20.41),(8.387,18.73),(9.431,15.46),(9.705,15.83),
            (10.02,16.79),(10.677,20.11),(10.796,19.83),(11.131,16.28),(11.434,10.77),
            (11.813,12.57),(12.054,11.85),(12.35,5.632),(12.658,2.13),(13.068,1.3),
            (13.319,.65),(13.822,2.95),(14.46,4.87),(15.19,6.25),(15.782,5.91),
            (16.124,1.32),(20.846,1.69),(21.105,1.14),(21.348,-1.16),(21.965,-3.18),
            (22.637,-4.894),(23.057,-5.464),(23.528,-6.673),(23.937,-8.074),
            (24.175,-12.757),(24.297,-12.778),(24.53,-10.435),(24.7,-10.43)],
        effects_db=[
            (0,-1.07),(.313,-1.24),(.611,-1.7),(.975,-1.49),(1.68,-1.59),(1.845,-.31),
            (2.212,-.37),(2.65,-1.867),(3.243,-1.405),(3.689,-1.863),(4.474,-1.727),
            (4.779,-.815),(5.106,.84),(5.305,-.37),(5.854,.057),(6.44,-.22),(7.31,.15),
            (8.008,.06),(8.438,.82),(8.815,1.014),(9.479,.92),(9.635,.57),(10.733,.186),
            (11.736,-.723),(11.983,-1.442),(12.465,-2.576),(13.242,-3.3),(14.19,-3.24),
            (14.916,-2.553),(15.358,-1.778),(15.992,-.08),(20.855,-.12),(21.111,-.48),
            (21.622,-2.714),(22.164,-3.204),(22.943,-2.06),(23.825,-.04),(24.157,1.317),(24.53,1.067)],
        # AAC can spread a transition by a transform block. Keep all music clear of the mandated rest.
        mutes=[(0,0),(.113,0),(.131,1),(8.372,1),(8.656,0),(9.325,0),(9.65,1),
            (15.556,1),(16.087,0),(20.89,0),(21.042,1),(24.305,1),(24.683,0)]
    )

def perform(x,y,d):
    shift=at(d['pickup'])
    bridge=curve([(2.27,0),(2.39,1)])
    delay=np.zeros_like(y);delay[shift:]=y[:-shift]
    score=delay*np.cos(.5*math.pi*bridge[:,None])+y*np.sin(.5*math.pi*bridge[:,None])
    left=curve(d['left'])
    body=left*score[:,0]+(1-left)*score[:,1]
    space=.5*(score[:,0]-score[:,1])*curve(d['width'])
    score=np.column_stack([body+space,body-space])
    score*=(amp(curve(d['music_db']))*curve(d['mutes']))[:,None]
    fx=x*amp(curve(d['effects_db']))[:,None]
    assert np.count_nonzero(score[hush:burst])==np.count_nonzero(fx[hush:burst])==0
    assert np.count_nonzero(segment(score,8.661,9.322))==0
    return score,fx

def envelope(keys,time):
    if time<=keys[0][0]:return keys[0][1]
    if time>=keys[-1][0]:return keys[-1][1]
    for (a,start),(b,end) in zip(keys,keys[1:]):
        if a<=time<b:return start+(end-start)*(.5-.5*math.cos(math.pi*(time-a)/(b-a)))
def ride(keys,change):
    return [(z,round(envelope(keys,z)+envelope(change,z),4)) for z in sorted(set(k for k,v in keys+change))]
def waltz():
    d=faders()
    # Third note just as the POV falls over the roof. Let the clarinet speak in the recoil.
    d['pickup']=.156
    for name in ['left','width','music_db']:
        d[name]=[(round(a+.043,4) if 0<a<=2.22 else a,b) for a,b in d[name]]
    d['mutes'][1:3]=[(.156,0),(.173,1)]
    d['music_db']=ride(d['music_db'],[
        (0,1.51),(.46,1.56),(.83,1.21),(1.24,1.29),(1.523,1.66),(1.778,3.54),(2.256,3.693),
        (2.417,3.44),(2.643,3.93),(2.818,2.38),(3.114,2.63),(3.456,3.1),(3.74,4.076),
        (4.064,4.01),(4.516,3.89),(4.815,2.538),(5.09,.922),(5.422,1.689),(5.787,.91),
        (5.859,.23),(6.06,1.693),(6.832,1.659),(7.564,3.849),(7.963,3.281),(8.382,1.05),
        (9.329,.318),(9.696,3.03),(10.28,3.116),(10.781,2.343),(11.319,2.1),(11.833,2.324),
        (12.437,2.125),(13.26,1.531),(13.914,1.76),(14.937,2.177),(15.537,1.74),(16.084,0),
        (20.88,.124),(21.169,.966),(21.648,1.117),(22.407,.952),(23.113,1.317),(23.806,1.984),
        (24.111,1.535),(24.317,.486),(24.7,0.)])
    d['effects_db']=ride(d['effects_db'],[
        (0,.05),(.242,-.443),(.683,-1.13),(.976,-.65),(1.349,-.805),(1.774,-1.05),(1.967,-1.192),
        (2.32,-.4),(2.667,-1.924),(2.896,-1.89),(3.227,-.04),(3.372,-.027),(3.884,-2.496),
        (4.146,-2.131),(4.707,-.363),(5.036,.361),(5.582,-.11),(5.857,.464),(6.289,.16),
        (6.974,0),(7.386,-1.041),(7.84,-1.045),(8.173,.37),(8.717,.465),(9.106,.439),(9.898,.014),
        (10.681,.13),(10.921,-1.315),(11.472,-1.48),(11.814,.092),(12.187,-.718),(12.773,-1.19),
        (13.925,-1.49),(14.616,-1.525),(15.033,-1.374),(15.705,-.289),(16.18,0.),
        (20.909,.32),(21.307,-.457),(21.992,-1.158),(23.177,-1.114),(23.835,-.598),(24.241,.354),(24.7,0.)])
    return d
if __name__=='__main__':
    music,effects,out=sys.argv[1:]
    score,fx=perform(read(effects),read(music),waltz())
    full=score+fx;gain=0
    for _ in range(3):
        write(out,full*amp(gain));level,peak=loudness(out)
        gain+=-30-level
    print(out,level,'LUFS',peak,'dBTP')
