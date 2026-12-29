from sources import *
from math import *
import sys
rev=int(sys.argv[1]) if len(sys.argv)>1 else 1
dr=A/('pass%d'%rev);dr.mkdir(exist_ok=True)
sfx=np.zeros((26*S,2));cues=[]
def hit(f,name,k,vol,speed=1.,pan=0,st=0,length=1.,role='hit',edge=.001,layer=False,low=0):
    if rev>=2 and f in (195,330,480,555,960,1425,1485) and layer and k in (400,759,2789,2858,3141):return
    p=fx[str(k)]; s,x=read(p)
    x=x[round(st*S):round((st+speed*length)*S)]
    z=np.arange(0,len(x)-1,speed)
    b=np.arange(len(x))
    q=np.array([np.interp(z,b,v) for v in x.T]).T
    if low:
        for i in range(low):
            q=(np.roll(q,1,axis=0)+q*2+np.roll(q,-1,axis=0))*.25
    t=np.arange(len(q))/S
    q*=(np.sin(np.clip(t/edge,0,1)*pi/2)**2*np.sin(np.clip(t[::-1]/min(.12,length*.3),0,1)*pi/2)**2)[:,None]
    prof=eprofile(q,4); pk=np.argmax(prof)
    q=q/max(prof.max(),.00001)
    if f in (1470,1485,1500):vol*=.97
    if f==1530:vol*=1.23
    if f==1200:vol*=1.21
    if f==885:vol*=1.05
    if f==705:vol*=.66
    if f==960:vol*=.90
    if rev>=2 and f in (93,105,139,308,518,794,1260):return
    q*=np.sqrt([1-pan,1+pan])*vol
    offset=(pk*192+96)
    a=int(f*800-offset);i=max(a,0)
    q=q[i-a:][:len(sfx)-i]
    sfx[i:i+len(q)]+=q
    cues.append(dict(t=f/60,frame=f,label=name,file=str(p),source_cut=st,start=i/S,seg=len(q)/S,anchor='peak',role=role,pan=pan,level=vol,pitch=round(12*log2(speed),3),peak_db=20*log10(np.max(abs(q))),gain_applied_db=0,peak_after_db=20*log10(np.max(abs(q))),library='mixkit-cc0',_layer=layer))
def debris(f,k,amp,pan,st,d=.48,sp=.85):
    hit(f,'stone chips' if k!=759 else 'glass tips',k,amp,sp,pan,st,d,'foley',.004,True)
def passby(f,name,k,amp,rate,pan,start=0,l=.61):
    hit(f,name,k,amp,rate,pan,start,l,'whoosh',.025)


hit(4,'the locks release',2858,.08,1.14,.02,.08,.19,'foley')
hit(15,'a double refusal',2794,.215,.93,-.03,.02,.67)
debris(15,1703,.135,.11,.0,.4,.92)
hit(45,'feet down',400,.151,1.08,-.02,2.08,.43)
hit(75,'crown metal',2795,.175,.77,0,.056,1.52)
debris(75,1703,.177,.04,.003,1.15,.82)
debris(75,759,.125,.11,.0,.63,.66)
passby(93,'pressure wave',1471,.072,.63,-.11,0,1.1)
passby(123,'pawn whips past',1490,.107,.89,-.21,.13,.61)
hit(139,'the army falls',400,.091,.93,.19,2.95,.39,'hit',.03)
debris(139,3141,.108,-.35,.007,.55,.76)
hit(105,'ivory hinges',2858,.101,.86,-.33,.02,.4)
debris(105,400,.096,-.37,2.17,.23)
hit(120,'obsidian hinges',2775,.114,.86,.27,.0,.45)
hit(135,'guards lock',2766,.136,.86,0,.18,.61)
hit(165,'first bind',2789,.261,.9,0,.062,.77)
debris(165,400,.058,-.12,1.52,.38)
hit(195,'cut the first rook',2761,.14,.76,.18,.0,.56)
debris(195,1703,.117,.24,.0,.46,.99)
hit(210,'cut the second rook',1693,.24,.95,-.22,.0,.82)
debris(210,756,.119,-.24,.006,.37,1.12)
hit(255,'chip the marble',2765,.206,.84,-.32,.067,.71)
debris(255,400,.163,-.36,2.98,.86,1.07)
hit(285,'bishop launch',2770,.146,.74,.5,.02,.41)
passby(308,'bishop sails',1469,.081,.78,.08,.04,.96)
hit(330,'split the bishop',2794,.265,.83,-.2,.03,.64)
debris(330,759,.152,-.33,.0,.8,.71)
hit(360,'hoof hits steel',833,.114,.67,.4,.046,.53)
passby(390,'knight over the crown',1481,.122,.72,-.34,.0,.97)

hit(405,'ricochet on the rook',2933,.234,.78,-.42,.0,.41)
debris(405,400,.147,-.37,.59,.32,.88)
hit(435,'second step of the knight',1703,.211,1.01,-.21,0,.79)
debris(435,759,.118,-.27,.0,.62,.75)
hit(480,'rip out the sword',2790,.222,.89,.24,.035,.94)
debris(480,759,.168,.26,.0,1.2,1.11)
hit(480,'locking pin fails',2789,.126,1.1,.19,.003,.6,'hit',.001,True)
hit(510,'first skip',2766,.152,1.16,.52,.09,.46)
hit(518,'grinding over stone',2799,.067,1.11,.63,.081,.56,'foley',.014)
hit(525,'guard hits the rail',2858,.152,.8,.44,.03,.43)
debris(525,2933,.111,.52,0,.24,.96)
hit(555,'rook catches edge',2761,.161,.78,.06,.02,.61)
debris(555,400,.13,.05,2.15,.51,.78)
hit(600,'shield splits',1693,.24,.82,-.03,.0,.84)
debris(600,3141,.157,.18,.016,.68,.88)
hit(660,'hilt snaps home',2775,.064,.98,.44,.0,.55)
debris(660,2858,.109,.42,.0,.36,1.16)
hit(705,'lowered guard',2799,.025,.69,-.32,.14,.53,'foley',.037)
hit(735,'blade unsheathes',2799,.105,1.16,.41,.031,.45,'foley')
hit(750,'point bites',2794,.211,.93,.12,.02,.67)
debris(750,1703,.145,.16,.0,.4,.92)
hit(780,'spring release',400,.151,1.08,.17,2.08,.43)
passby(794,'swerve',1491,.096,.93,-.14,.12,.44)
hit(810,'return thrust',775,.21,.71,-.25,.006,.84)
debris(810,759,.079,-.34,.0,.84,.59)
passby(885,'draw near',1471,.09,.52,.36,.0,1.18)
hit(960,'second bind',775,.267,.82,.04,.0,.63)
hit(990,'ivory plate tears',2775,.17,.68,-.24,.0,.62)
debris(990,400,.159,-.53,2.13,.55,.73)
hit(1005,'obsidian plate tears',759,.218,.91,.35,.0,.81)
debris(1005,2762,.129,.19,.015,.47,1.03)
hit(1035,'forced apart',2795,.249,.97,.05,.06,.94)
debris(1035,1693,.161,.14,.0,.94,.76)
hit(1065,'feet dig in',756,.164,.83,.03,.006,.71,'foley')
hit(1080,'push off',400,.135,.7,-.14,1.49,.77,'foley')
passby(1123,'final charge',1469,.112,.62,.0,.03,1.31)
hit(1139,'edge stops',2766,.067,1.25,0,.24,.3)

hit(1200,'hairline crack',2937,.087,1.04,-.05,.006,.52)
hit(1215,'board breaks',2937,.184,.52,.08,.002,1.07)
debris(1215,1703,.188,-.16,.001,.97,.63)
debris(1215,3141,.088,.26,.013,.78,.62)
hit(1245,'two halves settle',756,.087,.69,.02,.03,.54,'foley',.009,False,4)
hit(1260,'joint yields',2858,.062,.92,.16,.089,.51,'foley',.02)
hit(1290,'lift from board',2933,.047,.75,-.19,0,.42,'foley')
hit(1365,'settle into felt',3141,.068,.68,-.13,.01,.28,'foley',.004,False,14)
hit(1425,'first closure',2182,.171,.91,.01,.0,.33,'hit',.001,False,3)
debris(1425,2858,.043,.05,.16,.19,1.05)
hit(1470,'they are still duelling',2789,.146,.89,-.08,.044,.76,'hit',.001,False,12)
debris(1470,2182,.086,-.06,.0,.26,.71)
hit(1485,'another clash',2766,.119,1.18,.13,.11,.59,'hit',.002,False,10)
debris(1485,3141,.089,.11,.008,.32,1.06)
hit(1500,'one last steel ring',775,.144,1.11,-.04,.0,.49,'hit',.001,False,7)
debris(1500,2182,.069,.0,.0,.22,.93)
hit(1530,'a fingertip on the latch',2182,.193,1.19,.01,.0,.25,'hit',.001,False,2)
debris(1530,2858,.069,.05,.16,.18,1.12)
sfx[1140*800:1200*800-3200]=0
sfx[1140*800-336:1140*800]*=np.linspace(1,0,336)[:,None]
sfx[1200*800-3200:1200*800-2720]*=np.linspace(0,1,480)[:,None]
def measure(p):
    u=sp.run(['ffmpeg','-hide_banner','-nostdin','-i',str(p),'-af','loudnorm=I=-30:TP=-8:LRA=14:print_format=json','-f','null','-'],capture_output=True,check=True)
    t=u.stderr.decode('utf8',errors='ignore')
    return {k:float(v) for k,v in json.loads(t[t.rindex('{'):t.rindex('}')+1]).items() if k.startswith('input_')}
def adjust(p,x):
    gain=.65/max(abs(x).max(),.01)
    wav(p,x*gain)
    v=measure(p)
    gain*=min(10**((-30.05-v['input_i'])/20),10**((-8.6-v['input_tp'])/20))
    wav(p,x*gain)
    return gain,measure(p)
score=read(A/'score.wav')[1]/.45
score+=read(A/'percussion.wav')[1]/.48*.145
mix=score+sfx
gain,v=adjust(dr/'mix.wav',mix)
wav(dr/'foley.wav',sfx*gain)
e=measure(dr/'foley.wav')
wav(dr/'music.wav',score*gain)
mus=measure(dr/'music.wav')
for c in cues:
    c['gain_applied_db']=20*log10(gain)
    c['peak_after_db']+=c['gain_applied_db']
sheet={'cues':cues,'duration':26,'keep_audio':True,'original_audio':str(dr/'music.wav'),'loudness':dict(final=dict(lufs=v['input_i'],true_peak=v['input_tp']),sfx=dict(lufs=e['input_i'],true_peak=e['input_tp'])),'quiet':[[19,19.92],[23,23.61],[24.18,24.38],[25.82,25.99]],'gain':gain,'music':mus,'foley':e,'output':str(dr/'mix.wav'),'measurement':v}
data(dr/'cues.json',sheet)
print('measured',v,'foley',e,'music',mus,'events',len(cues),flush=True)
