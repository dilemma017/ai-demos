"""An original 120-bpm score for the filmed gestures. Each number is a 60 Hz frame."""
from sources import *
from math import *
import random,sys
rng=random.Random(137)
events=[
    (0,'the fingers let go'),
    (15,'both points catch'),
    (45,'both upright'),
    (75,'crown strike'),
    (90,'the field rises'),
    (105,'white plates lock'),
    (120,'black plates lock'),
    (123,'pawn skims lens'),
    (135,'guard'),
    (165,'first bind'),
    (195,'white splits rook'),
    (210,'black splits rook'),
    (255,'black chips marble'),
    (285,'bishop launched'),
    (330,'bishop shattered'),
    (360,'knight catapult'),
    (390,'duck'),
    (405,'knight banks off rook'),
    (435,'knight hits white'),
    (480,'disarm'),
    (510,'blade skips'),
    (525,'sword in corner'),
    (555,'makeshift shield'),
    (600,'shield breaks'),
    (645,'last feint'),
    (660,'hilt under foot'),
    (675,'surrender'),
    (705,'white lowers guard'),
    (735,'blade revealed'),
    (750,'point braces'),
    (780,'spring'),
    (810,'return thrust'),
    (819,'orbit'),
    (885,'near misses'),
    (960,'steel bind'),
    (990,'white plate breaks'),
    (1005,'black plate breaks'),
    (1035,'double recoil'),
    (1065,'stop in corners'),
    (1080,'launch'),
    (1125,'last drum'),
    (1140,'absolute silence'),
    (1200,'first fracture'),
    (1215,'board breaks'),
    (1245,'halves settle'),
    (1260,'blades release'),
    (1290,'lift'),
    (1365,'felt'),
    (1425,'lid shuts'),
    (1470,'clash inside'),
    (1485,'second clash'),
    (1500,'third clash'),
    (1530,'finger latch')]
data(A/'beats.json',{'bpm':120,'fps':60,'sampleRate':S,'pulseFrames':list(range(0,1560,30)),
    'cues':[dict(frame=f,seconds=f/60,sample=f*800,action=n) for f,n in events]})
N=26*S
buf=lambda:np.zeros((N,2))
music=buf();drum=buf();effects=buf()
notes=[];foley=[]
def fade(a,t):
    return np.sin(np.minimum(1,np.maximum(a,0)/max(t,.00001))*pi*.5)**2
def paste(track,x,pt,gain,pan=0):
    i=round(pt*S)
    if i<0:x=x[-i:];i=0
    x=x[:N-i]
    track[i:i+len(x)]+=x*(gain*np.sqrt([1-pan,1+pan]))
def resamp(src,ratio,n):
    t=np.arange(n)*ratio
    a=np.arange(len(src))
    return np.column_stack([np.interp(t,a,c) for c in src.T])
def voice(track,p,f,d,level,pitch=0,pan=0,rise=.002,fall=.08,slow=False,rev=False,lift=.0,at=None):
    s,x=read(p)
    rate=2**(pitch/12)
    env=eprofile(x,2,s)
    first=max(0,int(np.argmax(env>np.max(env)*(.038 if slow else .085)))*2/1000-.003)
    x=x[int(first*s):]
    n=min(round(S*d),int(len(x)/s*S/rate))
    z=resamp(x,s/S*rate,n)
    t=np.arange(n)/S
    z=z*(fade(t,rise)*fade(t[::-1],fall)*(1-lift*(1-t/d)))[:,None]
    env=eprofile(z,6)
    if rev:z=z[::-1]
    arrival=(int(np.argmax(env>env.max()*.64))*.006 if not slow else .012)
    off=(len(z)/S if rev else min(.064,arrival)) if at is None else at
    z=z/max(float(env.max()),.001)
    paste(track,z,f/60-off,level,pan)
    notes.append(dict(frame=f,seconds=f/60,file=str(p.relative_to(lib)),speed=round(rate,5),level=level,pan=pan,reverse=rev,duration=d))
def instrument(key):
    return orch/('Strings/'+key if not key.startswith('Brass/') else key)
banks={'bass':'Solo Contrabass/SusNV','cut':'Solo Contrabass/Spic','vc':'Cello Section/susvib','st':'Cello Section/spic',
'ct':'Cello Section/trem','va':'Viola Section/trem','vn':'Violin Section/susvib','horn':'Brass/F Horn/sus'}
def midi(s):
    return 12*(int(s[-1])+2)+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[s[0]]+('#' in s)
def play(k,f,n,beats,level,pan=0,sw=.0,attack=None):
    v={'bass':3,'cut':3,'vc':3,'st':2,'ct':2,'va':2,'vn':2,'horn':3}[k]
    paths=list(instrument(banks[k]).glob('*.wav'))
    candidates=[]
    for p in paths:
        m=re.search(r'_([A-G]#?\d)_v(\d)',p.name)
        if not m:continue
        tune=n-midi(m[1])
        candidates.append((abs(tune)+abs(int(m[2])-v)*.9+rng.random()*.5,tune,p))
    _,tun,p=min(candidates)
    short=k in ('cut','st')
    voice(music,p,f,beats/2,level,tun+rng.uniform(-.041,.041),pan,attack if attack is not None else (.0025 if short else .045),min(beats*.16,.028 if short else .14),not short,lift=sw)
def drumbeat(f,l,w=0,mut=False):
    st=('muted_fff_'+str(1+int(f//15)%2)) if mut else ['fff_1','ff_1','fff_2','f_1'][w%4]
    voice(drum,orch/('VSCO 1 Percussion/drums/bass/bdrum_'+st+'.wav'),f,.49 if mut else 1.28,l,[1.45,-1,.1,2.1][w%4],.03,.001,.11)
    if not mut:
        voice(drum,orch/('Percussion/Timpani/Timpani'+str([2,4,3,5][w%4])+'_Hit_v4_rr'+str(w%2+1)+'_Sum.wav'),f,.93,l*.45,-3-w%3,-.24,.001,.12)
def gong(f,amp,d,reverse=False):
    voice(drum,orch/'VSCO 1 Percussion/varMetal/Gong/gong_hit_ff_hard.wav',f,d,amp,-5,.09,.003,.19,rev=reverse)
def knock(f,strength,seg,pan):
    p=fx['400'];s,x=read(p)
    tm=[.62,1.61,2.27,3.10,.78][seg%5]
    x=x[round((tm-.017)*s):round((tm+.115)*s)]
    rate=[.64,.77,.71,.83,.94][seg%5]
    z=resamp(x,rate,int(len(x)/rate))
    t=np.arange(len(z))/S
    z=z*(fade(t,.003)*fade(t[::-1],.058))[:,None]
    paste(drum,z/max(eprofile(z).max(),.00001),f/60-.017/rate,strength,pan)
    notes.append(dict(frame=f,seconds=f/60,file=p.name,material="stone",slice=tm,speed=rate,level=strength))


# A three-gesture call. D down to A then Eb under the crown. Repeat with the roles reversed at the second catch.
def refusal(f,half=False):
    for j,k in enumerate([f,f+30,f+60]):
        if half and j==2:break
        drumbeat(k,[.31,.24,.50][j],(2+j)%4,j==1)
        knock(k,.084 if j==0 else .058,2-j,[-.3,.32,.11][j])
        play('cut',k,[38,33,27][j],.94,.18,-.21)
        play('st',k,[50,45,51][j],.81,.116,.22)
    play('ct',f+2,57,1.82,.083,-.18,.78,.062)
    play('st',f+44,52,.56,.091,.31)
    knock(f+44,.063,3,.37)
    gong(f+60,.10,.72,True)
play('bass',0,38,2.52,.111,.16,.19,.012)
play('vc',0,50,1.14,.074,-.39,.24,.014)
knock(0,.067,3,-.24)
refusal(15)
gong(75,.138,1.7)
play('horn',75,51,2.45,.128,-.24)
play('bass',75,27,2.92,.17,.03)
play('vc',81,58,1.87,.095,.34,.38,.07)
play('vn',88,74,1.91,.039,.41,.76,.14)
# Paired strokes, straight bass underneath a displaced, falling cello line.
for i,f in enumerate((105,120,135,165,195,210,240,255,285,315,330,360,405,435,465,480)):
    drumbeat(f,[.14,.17,.285,.44,.33,.32,.14,.419,.303,.146,.4,.292,.256,.43,.115,.484][i],i,i in (0,1,4,6,9,11,12,14))
for i,n in enumerate([38,38,41,38,36,35,34,33,36,38,37,35]):
    f=120+i*30
    play('cut',f,n,.92,.176 if i%2==0 else .144,-.26)
    play('st',f,n+12,.77,.114 if i%2==0 else .093,-.25)
    if i%4!=3:
        play('st',f+15,n+12+(7 if i%3==0 else 0),.43,.094,.36)
        knock(f+15,.061 if i%3==0 else .042,i,.43)
    if i%4==1:knock(f+22,.041,i+2,-.44)
for f,n,b in [(129,38,2.23),(194,29,1.95),(255,35,2.45),(329,33,2.67),(411,35,2.36)]:
    play('bass',f,n,b,.148,.11,.14)
for f,n,b in [(128,57,1.21),(166,58,1.11),(200,53,1.25),(243,52,1.35),(288,51,1.24),(331,56,1.23),(379,55,.82),(410,59,.9),(439,60,1.33)]:
    play('vc',f,n,b,.113,.39)
for f,n,d in [(133,50,1.9),(204,53,1.72),(254,52,2.10),(329,45,2.01),(405,47,2.42)]:
    play('va',f,n+12,d,.056,.47,.45)
    play('horn',f,n,d,.092,-.35,.17)
gong(480,.086,.79,True)
# Pull the upper strings back for the skipping sword. Draw out the descent to the corner.
play('bass',480,26,3.98,.202,.07)
play('horn',480,50,2.04,.129,-.18)
play('vc',484,62,1.51,.053,.41,.43,.063)
for i,f in enumerate([510,525,540,555,570,585,600,615,630,645,652,660]):
    knock(f,[.093,.092,.032,.066,.029,.031,.083,.05,.058,.068,.07,.092][i],i,(.58 if i<2 else .41*(-1)**i))
    if i>1:play('st',f,[50,50,50,50,57,50,53,50,50,57,59,57][i],.44,.102,.28)
for i,(f,n) in enumerate([(525,38),(540,38),(555,33),(570,38),(600,36),(630,36),(645,35),(660,31)]):
    play('cut',f,n,.79,.146,-.23)
    if f in (525,555,600,645):drumbeat(f,.23 if i%2 else .285,i,f!=600)
play('ct',540,51,4.03,.094,.23,.69,.27)
play('bass',596,36,2.2,.142,-.11,.16)
play('vc',598,55,1.99,.076,.39,.61,.12)
play('vc',660,50,1.42,.091,.23,.0,.051)
play('bass',660,31,1.34,.116,-.1)
play('va',663,63,1.33,.038,.36,.15,.1)
# The catch we already know, followed this time by the orbit.
refusal(750,True)
drumbeat(810,.47,2)
for k,n,l,p in [('bass',34,.187,.1),('vc',53,.113,-.31),('vn',69,.067,.2),('horn',50,.118,-.42)]:
    play(k,810,n,2.81,l,p,.0,.067)
play('ct',834,57,4.2,.083,-.52,.54,.24)
play('va',857,65,3.6,.063,.48,.7,.33)
for k,n,l,p in [('bass',33,.209,.03),('vc',52,.12,.29),('vn',70,.089,-.24),('horn',49,.126,-.47)]:
    play(k,885,n,2.73,l,p,.57,.13)
play('vn',894,76,2.41,.054,.5,.75,.19)
gong(960,.101,1.14,True)
for i,f in enumerate((960,990,1005,1035,1065,1080,1100,1110,1125)):
    drumbeat(f,[.426,.32,.39,.517,.29,.26,.17,.192,.45][i],i+2,i in [1,4,6,7])
    n=[38,41,39,38,34,33,37,37,38][i]
    play('cut',f,n,.83,.198,.04)
    play('st',f,n+12,.67,.129,-.32)
    if i in (0,2,3,5):
        play('st',f+15,n+19,.5,.085,.34)
        knock(f+15,.068,i,.37)
for f,n,d in [(960,38,2.46),(1035,34,1.56),(1080,33,1.51),(1125,26,1.03)]:
    play('bass',f,n,d,.184,.09)
    play('horn',f,n+12,d,.133,-.19)
    play('va',f,n+24,d,.064,.39,.33)
play('ct',1059,52,2.96,.104,.29,.84)
play('vn',1064,70,2.78,.061,-.4,.85,.138)
gong(1140,.126,.98,True)
def hall(x):
    # Diffuse short room taps applied to the recordings.
    out=x.copy()
    for i in range(24):
        tm=int((.018+(.013*i)**1.15+rng.random()*.008)*S)
        out[tm:] += (.055*exp(-i/10))*x[:-tm,::(-1 if i%2 else 1)]
    return out
def stop(x):
    x[1140*800:1200*800]=0
    x[1140*800-480:1140*800]*=fade(np.arange(480)[::-1]/S,.010)[:,None]
    return x
score=stop(hall(music+drum))
score[1140*800:]=0
score[711*800:744*800]=0
(A/'beats.tsv').write_text('time_s\tframe60\tsample48k\tcue\n'+''.join(f'{f/60:0.4f}\t{f}\t{f*800}\t{n}\n' for f,n in events),encoding='utf8')
data(A/'orchestration.json',sorted(notes,key=lambda x:x['frame']))
wav(A/'score.wav',score*.45)
wav(A/'percussion.wav',stop(drum)*.48)
print("score",len(notes),"peak",np.max(abs(score))*.45,flush=True)
