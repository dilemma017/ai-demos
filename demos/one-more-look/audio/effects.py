"""Place 88 cuts of recorded paper, wind, glass and fire on the picture. Writes effects.wav."""
import functools,json,os,subprocess,sys,wave
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'src'))
from edit import FPS,HUSH,BLOOM,END
names={c['id']:c['source'] for c in json.loads((here/'cues.json').read_text('utf8'))['cues']}
library=Path(os.environ.get('ONE_MORE_LOOK_SOUNDS',here/'sounds'))
sr=48000;N=END*(sr//FPS)
@functools.cache
def read(i):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(library/names[i]),'-ac','2','-ar',str(sr),'-f','f32le','-'])
    return np.frombuffer(raw,'<f4').reshape(-1,2)
mix=np.zeros((N,2),dtype=np.float64)
placed=0
def amp(db):return 10**(db*.05)
def db(amp):return 20*np.log10(max(1.e-10,float(amp)))
def rms(x):return np.sqrt(np.mean(x*x))
def wav(fn,a):
    with wave.open(str(fn),'wb') as w:
        w.setparams((2,2,sr,0,'NONE','NONE'))
        w.writeframes(a.tobytes())
def measure(fn):
    pr=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-i',str(fn),'-vn','-af','loudnorm=I=-30:TP=-8:LRA=14:print_format=json','-f','null','-'],capture_output=True,check=True)
    obj,_=json.JSONDecoder().raw_decode(pr.stderr.decode('utf8','replace').split('Parsed_loudnorm')[-1].split(']',1)[1].strip())
    return float(obj['input_i']),float(obj['input_tp'])
def add(i,label,at,offset,duration,level,fi,fo,hp,lp,rate=1,pan=0,tailpan=None,reverse=False,tailrate=None,limit=13):
    src=read(i)
    tailrate=rate if tailrate is None else tailrate
    p0=round(sr*at);p1=min(p0+round(sr*duration),N)
    assert 0<=p0<N
    t=np.arange(p1-p0)/sr
    x=(offset+rate*t+.5*(tailrate-rate)*t*t/duration)*sr
    m=x<len(src)-2
    x=x[m];t=t[m];n=len(x)
    if n<128:raise ValueError((label,i,offset,n))
    idx=x.astype(int);w=(x-idx)[:,None]
    data=np.asarray((src[idx]*(1-w)+src[idx+1]*w),dtype='float64')
    if reverse:data=data[::-1].copy()
    # Soft rolloffs, to give distance to the traffic and keep the paper sounds close.
    pad=2048
    ln=1<<int(n+2*pad-1).bit_length()
    freqs=np.maximum(1,np.fft.rfftfreq(ln,1/sr))
    filt=1/np.sqrt((1+(hp/freqs)**4)*(1+(freqs/lp)**8))
    data=np.fft.irfft(np.fft.rfft(np.pad(data,((pad,pad),(0,0))),n=ln,axis=0)*filt[:,None],n=ln,axis=0)[pad:pad+n]
    env=np.sin(np.clip(np.minimum(t/fi,(n/sr-t-1/sr)/fo),0,1)*np.pi*.5)**2
    data*=env[:,None]
    pp=np.linspace(pan,pan if tailpan is None else tailpan,n)
    # Keep the direction apparent even on headphones with wide stereo sources.
    mono=data.mean(1)[:,None]
    data=(mono*.44+data*.56)*np.sqrt(np.column_stack([1-pp,1+pp]))
    data*=amp(level)/max(1e-10,rms(data))
    cap=amp(level+limit)
    data=cap*np.tanh(data/cap)
    mix[p0:p0+n]+=data
    global placed;placed+=1

# Behind the action. The distant streets are tucked under the first lift, then drawn into focus.
add(432,'distant taxis',0,8.957,11.925,-44.3,.19,1.56,101,1420,.901,.142)
add(420,'New Year on the next roof',0,.774,3.535,-42.9,.237,1.149,155,1772,.848,-.148)
add(409,'traffic directly below',.564,3.963,1.602,-36.4,.487,.475,117,1815,.972,-.31,.37)
add(420,'another rooftop',2.335,.25,3.861,-43.05,.637,.841,202,1652,.782,.195)
add(123,'a gust past the chimney',.342,.111,3.114,-42.38,.476,.79,119,2593,.726,.168,-.287)
add(123,'wind meets the glass',3.042,.294,4.031,-45.14,.873,.648,111,2507,.663,-.37,.334)
add(123,'even the breeze falls quiet',6.996,.058,4.849,-47.6,1.154,1.42,120,1874,.552,.146,-.075)
# A lift in progress, opening on a shower of sparks. Allow phone playback to start softly.
add(103,'tangerine flash',0,.482,.724,-32.393,.085,.299,114,4481,1.146,-.372,-.21)
add(846,'bright motor',.028,.002,.384,-35.341,.058,.131,137,4363,.996,-.414,-.27)
add(185,'off past the lens',.042,.008,.791,-39.173,.095,.379,502,4448,1.061,-.427,-.092,False,.712)
add(421,'first sparks on the brick',.013,1.136,.772,-37.4,.053,.503,571,8149,1.123,-.34,.056)
add(36,'flatten',.064,.154,.298,-36.449,.019,.146,227,5670,1.082,.182)
add(62,'foil lets go',.253,.437,.34,-40.63,.042,.164,495,6971,1.282,.107)
add(30,'the edge of the star catches the light',.333,.223,.879,-44.29,.063,.436,480,4410,1.27,-.162,.125)
add(27,'a fin grips the brick',.518,.518,.396,-38.24,.037,.119,310,5171,1.063,.131,.118)
add(192,'a long way down',.631,0,1.282,-34.53,.357,.376,126,2872,1.127,.263,-.231,False,.814)
add(118,'flutter into the gap',.926,.267,.68,-40.469,.19,.317,535,4959,1.037,.203,-.171,False,.686)
add(605,'sharp little intake',1.567,1.106,.371,-41.38,.091,.156,741,4774,1.842,.171,.064,True)
add(24,'recoil',1.727,.296,.336,-33.738,.027,.175,183,6616,1.307,.087)
add(61,'cap falls back',1.941,.091,.325,-37.446,.021,.134,246,5352,1.061,.12)
add(62,'the corner rattles',2.114,1.164,.464,-43.72,.035,.157,921,7138,1.141,.135)
# The friends. Separate source takes, a little nod between them.
for j,(when,pitch,pan) in enumerate([(163/60,1.286,-.602),(231/60,1.006,-.145)]):
    add(421,'short fuse',when-.28,[4.141,1.059][j],.38,-37.8+j*.921,.067,.067,823,8106,pitch,pan)
    add(103 if not j else 128,'kick',when-.163,.453 if not j else .701,.77,-32.66+j*.81,.18,.454,114,4771,pitch,pan,pan*.59)
    add(846,'lift past his hat',when-.018,0,.309,-34.317+j*.75,.021,.166,119,3578,1.207-.226*j,pan)
    add(846,'climbing whistle',when+.069,.339,.873,-35.286+j*.211,.067,.366,396,6873,pitch,pan,pan*.22,False,pitch*.728)
    add(421,'trail of embers',when+.123,6.69-j*.778,.642,-41.13+j*.225,.04,.389,662,7891,1.28,pan*.81)
    add(61 if not j else 36,'a smaller flinch',when-.007,[.124,.142][j],.296,-36.48+j*.86,.019,.112,184,5913,1.193,.31)
    add(62,'foil relaxes',when+.15,1.76-j*.46,.278,-42.24,.051,.131,411,6949,.998,.283)
add(27,'a conspiratorial wink',3.224,2.351,.18,-42.539,.019,.089,738,6491,1.311,-.163)
add(128,'wake of the last one',3.777,1.275,.813,-36.519,.151,.586,94,1520,.931,-.241,.229)
# The nearest bottle moves only a few degrees. Leave room for his sideways glance.
for j,pos in enumerate((4.432,4.669,4.938,5.188,5.442,5.626,5.788)):
    pan=-.346+j*.103
    add([36,61,24,36,61,36,24][j],'a shuffle on brick',pos,.147,.196,-38.16+(j%3)*.51,.018,.081,230,4535,1.106+j*.045,pan)
add(59,'skid behind the bottle',4.582,.686,1.204,-42.507,.136,.285,189,3611,.834,-.313,.243)
add(52,'fin taps the green bottle',5.111,.007,.219,-36.783,.014,.118,225,5546,.867,-.053)
add(27,'straighten foil',5.71,.518,.411,-39.06,.027,.183,433,7362,1.105,.271)
add(30,'amber glass sings back',5.841,.076,1.239,-36.697,.047,.55,255,4887,.947,.421,.281)
add(421,'falling ember',6.902,3.103,.388,-39.633,.121,.073,1456,7477,.991,.407,.196)
# His face and the ember fill the frame. Retain the mechanics of the original breath.
def wick(i,role,t,*other,**kw):
    d=2.8 if t<13 else 3.2
    add(i,role,round(t-d,6),*other,**kw)
wick(421,'spark catches',10.012,1.243,.562,-34.06,.023,.285,470,7915,1.258,.286)
wick(421,'burning braid',10.068,1.657,1.744,-34.04,.071,.016,853,8299,1.018,.244)
wick(211,'dry fuse hiss',10.079,.342,1.735,-40.37,.052,.016,1210,6680,1.19,.274)
wick(24,'startled by his own fuse',10.104,.241,.413,-38.28,.025,.166,237,5871,1.187,.027)
wick(605,'short intake of breath',10.834,1.173,.453,-41.618,.087,.164,982,6584,1.632,-.11,.011,True)
wick(118,'inhale air',10.843,.195,.417,-37.138,.157,.128,582,4687,1.035,-.054,.02,True)
wick(62,'filling the paper',11.046,.28,.302,-43.717,.049,.105,699,7042,.99,.063)
wick(605,'the smallest puff',11.482,1.326,.433,-42.812,.032,.225,723,5444,1.683,-.024,.226)
wick(110,'a puff crosses frame',11.506,.037,.348,-31.879,.022,.143,244,4428,.829,.022,.28)
wick(192,'close breath',11.464,.543,.427,-39.22,.085,.261,218,4290,1.344,.036,.326)
wick(421,'a single little spit',11.733,1.239,.091,-40.124,.009,.014,1076,6767,1.082,.27)
wick(61,'fold in on himself',12.192,.076,.373,-38.37,.035,.186,233,4975,.984,.01)
wick(605,'breath out in relief',12.282,1.139,.692,-37.29,.113,.312,627,4964,1.549,0)
wick(27,'the tab settles',12.659,.613,.23,-47.412,.029,.094,728,5820,.939,.195)
wick(421,'tip glows once',13.856,1.245,.194,-39.62,.023,.085,815,7272,1.25,.278)
wick(211,'it starts again',13.973,1.436,.963,-36.52,.039,.037,958,7826,1.53,.273,.129)
wick(421,'twine burning down',14.002,4.322,.936,-34.36,.033,.062,603,8463,1.418,.235,.087)
wick(605,'a second intake',14.218,1.326,.331,-42.029,.064,.117,803,5361,1.914,-.097,.012,True)
wick(118,'another quick swallow of air',14.224,.317,.307,-35.64,.075,.123,484,5078,1.3,-.162,.032,True)
wick(62,'eyes clamp shut',14.694,.49,.332,-36.617,.037,.157,311,6094,1.157,.016)

# Air thins as the city falls below. All sources end ahead of the codec's overlap.
add(188,'ignition',11.576,.743,1.23,-30.37,.161,.591,122,5636,.988,.109)
add(846,'his own lift',11.782,0,.359,-31.85,.023,.163,147,3251,.883,.063)
add(97,'pressure wave',11.77,.362,3.538,-35.46,.21,1.685,104,3111,.969,.051,.129)
add(421,'exhaust',11.833,7.073,3.622,-43.771,.241,.836,711,7391,1.059,.064)
add(317,'thrust',11.939,1.35,3.5,-47.936,.406,.845,96,912,1.061,-.113,.09)
add(87,'first tower',12.364,.135,.817,-38.261,.107,.383,162,1831,1.106,-.685,.317)
add(189,'lift',11.91,.121,2.646,-36.116,.278,.533,84,2524,1.086,-.091,.39)
add(192,'a tower passes',12.926,.276,1.243,-38.661,.166,.418,103,2387,.947,.762,-.358)
add(123,'the last of the air',13.223,.01,2.895,-33.707,.228,.11,121,3932,.89,-.48,.319,True)
add(189,'leave the wind behind',13.483,.367,2.664,-36.394,.503,.072,103,2789,.993,.31,-.246,True)
add(30,'the high thin note of the wind',14.074,.44,2.018,-46.177,.724,.139,310,1521,.823,-.069,.043,True)
# No room, hiss or reverb survives his very first look at the city.
B=BLOOM/FPS
add(596,'one warm report',B+.046,.016,3.544,-28.613,.049,.963,48,3557,1.053,-.013,limit=11.4)
add(826,'its distance',B+.093,1.076,3.758,-32.641,.158,1.308,65,1614,.984,.034,limit=11)
add(840,'the outer skin opens',B+.047,.02,.496,-35.416,.028,.228,117,4185,.796,.015)
add(421,'cinders descend',B+.346,2.539,2.974,-41.794,.422,.796,958,7371,.918,-.289,.416)
add(420,'far below, the city answers',B+1.142,.194,2.67,-41.672,.787,1.327,228,1737,.781,-.229,.042)
add(432,'back on the parapet',B+2.151,10.72,1.695,-49.522,.436,.543,153,1519,.834,.11)
add(61,'one last fold of paper',24.119,.104,.352,-40.394,.016,.147,387,6043,1.266,.024)
add(30,'a glimmer in the glass',24.163,.086,.537,-35.826,.034,.365,328,4278,1.176,.062)
assert np.all(mix[HUSH*800:BLOOM*800]==0)
fn=here/'effects.wav'
gain=0
for _ in range(3):
    body=mix*amp(gain)
    assert np.abs(body).max()<.66
    samples=np.int16(np.rint(32767*body))
    wav(fn,samples)
    measured,peak=measure(fn)
    if abs(measured+30.08)<.105 and peak<-8.64:break
    gain+=min(-30.08-measured,-9.41-peak)
assert -30.62<=measured<=-29.4 and peak<-7.68
print(fn.name,placed,'sounds',measured,'LUFS',peak,'dBTP')
