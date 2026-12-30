"""The Last String. Original 12-bar miniature written against the animation.
Studio instruments are individual notes of the local VSCO 2 CE bank.
One beat is half a second. Ambient tails wrap across a 24 second boundary.
"""
from air import *
ensure()
rng=np.random.default_rng(4332)
ALL={p.stem:p for p in VS.rglob('*.wav')}
def midi(k):
    m=re.match('([A-G])(#?)([0-9])',k)
    return 12*(int(m[3])+2)+'C D EF G A B'.index(m[1])+int(m[2]=='#')
tables={
    'wood':('BKCtbss_Pizz_','v1_rr1',36,3100),
    'pluck':('pizzT_','v2_RR1',65,2950),
    'bow':('spic_','v2_RR1',89,3240),
    'cello':('susvib_','v1_1',61,2380),
    'viola':('ViolaEns_susvib_','v1_1',115,3060),
    'violins':('VlnEns_susVib_','v1',129,3380),
    'piano':('Player_dyn1_rr1_','',60,4250),
    'harp':('KSHarp_','mf',90,4310)}
bank={}
for v,(r,t,lo,hi) in tables.items():
    pairs=[((21+2*int(k[len(r):])) if v=='piano' else midi(k[len(r):].split('_')[0])-(12 if v=='harp' else 0),k) for k in sorted(ALL) if k.startswith(r) and (not t or k.endswith('_'+t))]
    assert pairs;bank[v]=pairs
    print(v,min(pairs)[0],max(pairs)[0],len(pairs))
@lru_cache(maxsize=42)
def prep(k,lo,hi,leg):
    a=load(ALL[k])
    if not leg:
        edge=np.argmax(np.max(np.abs(a),axis=1)>.058*np.max(np.abs(a)))
        a=a[max(edge-133,0):]
    return eq(a,lo,hi)
buses=[np.zeros((N,2),'f') for i in range(4)]
events=[]
def note(v,t,pitch,dur,db,pan=0.,atk=None,rel=None):
    if pitch is None:return
    leg=v in ('cello','viola','violins')
    base,k=min(bank[v],key=lambda q:abs(q[0]-pitch));_,_,lo,hi=tables[v]
    rate=2**((pitch-base+rng.uniform(-.021,.021))/12.)
    lead={'cello':.145,'viola':.183,'violins':.238,'pluck':.016,'bow':.022,'wood':.006}.get(v,.004)
    a=prep(k,lo,hi,leg)
    count=min(int((len(a)-2)/rate),round((dur+lead)*R))
    played=sample(np.arange(count)*rate,a)
    if leg:
        x=np.linspace(0,1,count)
        played*=np.array(.62+.52*np.sin(np.pi*x*.883)**1.39,'f')[:,None]
    else:
        played=played*.77+np.mean(played,axis=1,keepdims=True)*.23
    release=rel if rel!=None else min(dur*.46,.532 if leg else .314)
    attack=atk if atk!=None else (.179 if leg else .002)
    bus=1 if leg else (2 if v in ('piano','harp') else 0)
    layer(buses[bus],played,t-lead+rng.uniform(-.004,.004),db+rng.uniform(-.33,.33),pan,attack,release,2400)
    events.append([round(t,4),v,pitch,dur,db,pan,k])
def chord(t,notes,dur,power,roll=.022):
    for i,(v,p,db,pan) in enumerate(zip(('cello','viola','viola','violins','violins'),notes,(0.,-2.,-3.5,-2.1,-3.6),(.2,-.26,.34,-.42,.25))):
        note(v,t+roll*i,p,dur-.018*i,power+db,pan)
def line(voice,keys,db,pan):
    for t,p,d,g in keys:note(voice,t,p,d,db+g,pan)
def drum(k,t,dur,db,rate=1.,hi=2970,lo=33,pan=0.):
    a=prep(k,lo,hi,False)
    u=sample(np.arange(0.,min(len(a)-2,dur*R*rate),rate),a)
    layer(buses[3],u,t-.003,db,pan,.004,.37*dur)
    events.append([round(t,3),'perc',None,dur,db,pan,k])
def sweep(t,dur,pitches,db):
    for i,p in enumerate(pitches):
        x=i/(len(pitches)-1)
        note('harp',t+dur*(x**.837),p,.801-.22*x,db+2.7*x,-.39+.65*x)

# A suspended sixth is pulled back down by an answering pizzicato.
# The opening says very little so the first wet tear reads at low volume.
note('wood',.322,38,.51,-32,.14)
note('pluck',.325,62,.44,-29,-.13)
note('harp',.349,81,1.35,-32,.19)
note('pluck',.66,65,.41,-35,-.3)
note('piano',.957,76,1.17,-34.9,.13)
note('pluck',1.31,57,.37,-32.3,-.17)
note('wood',1.557,45,.54,-34.3,.14)
sweep(1.48,.354,[74,69,65,57,50],-39.)
drum('bdrum_muted_mp_1',1.817,.79,-32.6,.977)
# The spiral winds, gathers, then opens into a circle.
for i,(t,bass,notes) in enumerate([(1.82,38,[57,62,69,65]),(2.82,41,[57,64,69,72]),(3.82,43,[58,62,69,72]),(4.82,34,[62,65,72,69]),(5.82,41,[60,69,67,72]),(6.82,36,[60,64,67,74])]):
    note('wood',t,bass,.731,-31+(i%2),.12)
    note('bow',t,bass+12,.28,-33,-.16)
    note('bow',t+.487,bass+19,.31,-36,.21)
    for j,k in enumerate(notes):
        ofs=(.012,.253,.509,.741)[j]
        note('pluck' if j in (0,1) and i<4 else 'harp',t+ofs,k,.63,-34.62+(1.1,-.82,.48,-2.16)[j],-.27+.16*j)
    if i<4:note('pluck',t+.633,notes[1],.28,-38.1,-.32)
    if i%2:note('piano',t+.127,notes[1]+12,.985,-38.2,.39)
chord(2.33,[50,57,65,69],2.08,-38.5)
chord(4.172,[46,57,62,65,72],1.921,-36.3)
sweep(4.35,.72,[53,58,62,65,72,77,81,84],-38.)
chord(5.71,[41,55,60,69,76],1.534,-35.1)
chord(6.94,[48,55,64,72,74],1.238,-36.)
line('violins',[(4.797,74,.86,.61),(5.567,77,.567,-.8),(6.09,76,.795,.12),(6.793,81,.85,-2.)],-34.5,-.17)
sweep(7.01,.74,[84,81,76,72,69,64,60,55,52,48],-37.3)
# Little amber pockets. Leave the last space completely open.
line('piano',[(7.856,38,2.733,.6),(7.868,57,1.77,-2.),(8.308,74,1.629,.4),(8.793,76,1.17,-1.),(9.341,69,.921,-.8),(10.065,81,1.41,.7)],-34.1,.12)
line('harp',[(8.55,65,.87,-.6),(9.05,64,1.22,-.77),(9.595,74,1.03,-.3),(10.416,76,1.,-.6)],-36.,-.29)
chord(8.345,[50,57,65,76],2.53,-39.4)
chord(10.21,[45,57,64,73,81],1.42,-36.)
note('piano',10.901,45,1.232,-31,.05)
# The lens passes into space. Widen into D, an open B minor, the glowing G, and a suspended A.
# Inner lines cross while the high voice answers the catch from the beginning.
drum('BDrumNewhit_v3_rr2_Sum',12.042,2.862,-28.3,.811,1320,27)
drum('susCymb1-hitstick_pp_rr1',12.073,3.8,-39.1,.81,9310,480,.31)
sweep(12.005,.28,[38,45,50,54,57,64,69],-36.5)
chord(12.035,[38,57,62,66,76],2.838,-32.6)
chord(14.469,[47,54,62,69,78],1.953,-32.68)
chord(16.018,[43,57,62,71,78],2.482,-31.82)
chord(18.038,[45,52,62,71,76],1.23,-33.5)
chord(18.943,[50,57,64,69,78],2.733,-32.23)
line('violins',[(12.319,81,1.49,-1.0),(13.554,76,.909,-1.7),(14.296,78,1.326,.81),(15.395,73,.92,-2.),(16.17,74,1.756,.75),(17.67,83,.84,-1.),(18.35,81,.923,.4),(19.153,76,2.552,-.76)],-31.72,-.227)
line('cello',[(12.51,57,1.26,-1.),(13.624,54,1.,.4),(14.46,50,1.98,.8),(16.18,55,1.244,.2),(17.37,57,1.33,.16),(18.62,54,1.391,.8),(19.85,50,1.71,-.906)],-33.,.236)
for i,(at,root,tri) in enumerate([(12.029,38,[64,69,76]),(14.5,35,[62,66,73]),(16.07,31,[62,69,71]),(18.04,33,[62,64,71]),(19.,38,[62,64,69])]):
    note('piano',at,root,2.45,-30.73,.088)
    note('piano',at+.027,root+19,1.96,-35.4,-.14)
    for j,p in enumerate(tri):
        note('harp',at+.236+j*.253,p,1.531,-35.5+.47*j,-.34+.204*j)
    if i in (0,2):note('piano',at+1.314,tri[1]+12,1.481,-37.,.34)
sweep(15.457,.571,[52,57,62,66,71,78,81],-37.2)
sweep(18.467,.571,[57,64,69,71,76,81,83,88],-38.1)
drum('BDrumNewhit_v3_rr2_Sum',16.073,2.18,-30.2,.92,1230,28)
drum('BDrumNewhit_v3_rr2_Sum',19.03,1.73,-30.8,.858,1660,31)
drum('susCymb1-hitstick_pp_rr1',19.032,2.4,-40.7,1.06,8560,340,-.28)
# The halo shrinks to one plucked strand. The answer is the first frame.
line('wood',[(21.326,38,.72,1.63),(22.332,45,.652,-.08),(23.303,33,.67,-.4)],-33.,.2)
line('pluck',[(21.328,62,.47,1.2),(21.64,69,.478,.4),(22.072,66,.431,-2.2),(22.438,57,.67,-.5),(22.821,64,.438,1.3),(23.437,61,.64,-.42)],-32.5,-.163)
line('harp',[(21.346,81,1.12,-.72),(22.752,76,1.,-.32),(23.54,69,.937,.1)],-34.3,.31)
sweep(23.751,.479,[57,61,64,69,73,76],-38.56)
dry=room(buses[0],.933,.019,.212,511)
bow=room(buses[1],3.54,.044,.537,118)
keys=room(buses[2],2.55,.031,.433,718)
kit=room(buses[3],2.18,.043,.295,811)
z=dry+bow+keys+kit
x=np.arange(N)/R
def smooth(u):return .5-.5*np.cos(np.clip(u,0.,1.)*np.pi)
e=1.-smooth((x-11.05)/.469)+smooth((x-11.914)/.131)
z*=e[:,None]
encode(z,OUT/'music.wav')
(OUT/'score.json').write_text(json.dumps(events,indent=1),encoding='utf-8')
print(len(events),'original notes and accents. Peak',round(20*np.log10(abs(z).max()),2))
