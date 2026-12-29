"""Refine the separate percussion by 9 to 15 ms without retiming the strings.
PCM edits only. Original recordings and the two earlier passes are untouched.
"""
from soundcheck import *
from sources import wav
beats=[15,45,75,105,120,135,165,195,210,255,285,330,360,405,435,480,510,525,555,600,660,705,735,750,780,810,960,990,1005,1035,1065,1080,1140,1200,1215,1245,1260,1290,1365,1425,1470,1485,1500,1530]
af=A/'pass2';m=wavefile(af/'music.wav');fx=wavefile(af/'foley.wav');ref=wavefile(af/'mix.wav');gain=json.loads((af/'cues.json').read_text())['gain']
dr=wavefile(A/'percussion.wav')*(1.145/.48*gain)
def prehit(mu,f,offset):
    center=f*800;w=800*5
    k=center-w;l=center+w
    d=int(offset*800)
    mask=np.minimum(1,np.maximum(0,(1-np.abs(np.arange(-w,w)/w))*2.5))[:,None]
    mu[k:l]+=mask*(dr[k+d:l+d]-dr[k:l])
adjustments=[(15,.90),(555,.55),(660,.55),(750,.90),(810,.90),(960,.90),(1065,.90)]
for f,advance in adjustments:prehit(m,f,advance)
original=fx.copy()
def hinge(at,source,rate,amp,pan):
    offset=np.arange(-1810,4100)
    x=original[source*800-4000:source*800+5200]
    db=amp*10**(-34/20)/max(1e-6,max(np.abs(x).max(),.00001))
    w=np.interp(offset,[-1810,-1360,460,4100],[0,1,1,0])
    for j in (0,1):
        fx[at*800+offset,j]+=np.interp(offset*rate+4000,np.arange(len(x)),x[:,j])*w*db*math.sqrt(1+(2*j-1)*pan)
hinge(105,135,.91,1.08,-.32)
hinge(1260,660,.81,.61,.12)
result=m+fx
print('levels',float(np.max(abs(result))),float(10*math.log10(np.mean(result**2)/np.mean(ref**2))))
for f in beats:
 p,q=map(lambda x:peak(x,f,3),[fx,result])
 if f in (15,750,105,1260,555,660,810,960,1065) or abs(p[0])>1.3 or abs(q[0])>1.3:print(f,*map(float,p+q))
pd=A/'pass3';pd.mkdir(exist_ok=True)
report={'from':'pass2','gain_db_difference':float(10*math.log10(np.mean(result**2)/np.mean(ref**2))),'percussion':adjustments,
        'percussion_unit':'frames advanced, cosine-free linear crossfade. Acoustic attacks, not clock offsets.',
        'latches':[[105,'guard at 135',.91],[1260,'pin at 660',.81]],
        'changes':'Hinge sounds are compact sections of the same recorded sound-effects stem.'}
for name,x in [('foley',fx),('music',m),('mix',result)]:wav(pd/(name+'.wav'),x)
assert float(np.max(np.abs(result[1140*800:1195*800])))==0
report['contacts']=dict((f,[float(peak(x,f,3)[0]) for x in (fx,result)]) for f in beats)
assert max(abs(u) for pair in report['contacts'].values() for u in pair)<=2
(pd/'edits.json').write_text(json.dumps(report,indent=2))
