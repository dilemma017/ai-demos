"""Field foley, cut to the motion of the fruit, with peaks aligned at 48 kHz.
The program never exports the individual library recordings.
"""
from air import *
ensure()
bank=fxbank()
y=np.zeros((N,2),'f')
space=np.zeros_like(y)
cues=[]
def hit(name,time,key,start,end,rate,db,pan=0.,tone=(105,10400),early=.0,at=.004,tail=.065,hall=False):
    p=resolve(bank,key)
    z=load(p)
    u=sample(np.arange(max(0.,start)*R,min(end*R,len(z)-2),rate),z)
    u=eq(u,*tone)
    lg=loudness(u,240)
    peak=.005*np.argmax(lg)
    attack=.005*np.argmax(lg>lg.max()*.22)
    offset=time-(peak if early is None else attack+early)
    dry_peak=layer(space if hall else y,u,offset,db,pan,at,tail)
    cues.append(dict(moment=name,source=p.name,at=round(time,4),take=[start,end],rate=rate,
                gain_dB=db,dry_peak_db=dry_peak,start=round(offset,4),attack=round(offset+attack,4),accent=round(offset+peak,4),release=tail,pan=pan,room=hall))
# An air ramp beginning in the last frames, and a short catch. The quieter release follows.
hit('close pass',.241,1471,.12,1.,1.4,-30,.17,(100,6800),None,.083,.176)
hit('taut pith',.318,3102,.33,.655,1.08,-25.1,-.12,(210,8800),None,.005,.084)
hit('juice flick',.336,3216,.171,.565,1.45,-28,.24,(135,7700),None,.012,.081)

hit('droplets drift off',.719,2399,5.405,6.097,1.35,-39.8,.31,(510,13200),None,.082,.211)
hit('gather',1.281,2384,.04,.348,.888,-38.7,.15,(238,5800),None,.034,.081)
hit('return',1.669,1462,.0,.409,.78,-31.6,-.26,(93,3300),None,.028,.162)
hit('skin rebounds',1.817,3216,.277,.958,.93,-24.6,-.19,(84,9200),None,.032,.18)
hit('first break',1.846,'cc0_paper-rip',.01,.5,1.17,-26.3,-.23,(190,9250),None,.019,.053)
hit('stem comes free',2.185,2996,.121,.502,1.21,-33.5,-.4,(280,7500))
hit('spiral I',2.401,2382,.145,.673,.915,-33.1,.11,(222,7400),None,.043,.115)
hit('peel oils',2.64,1264,1.78,2.77,.82,-35,-.3,(310,10400),.0,.07,.159)
hit('spiral II',3.015,2385,1.32,2.21,1.18,-30.8,-.25,(148,8060),.0,.032,.114)
hit('spiral III',3.503,2387,.524,1.29,.94,-31.2,.28,(171,7900),None,.073,.154)
hit('last fold',4.006,2389,.627,1.116,.963,-31.1,-.22,(198,7440),None,.057,.086)
hit('rind sails past',4.34,1491,.166,.782,.72,-30.8,.27,(91,6400),None,.055,.23,True)
hit('petals open',4.755,1489,.373,1.762,.793,-36.8,-.18,(161,6800),None,.171,.481,True)
hit('individual beads',5.31,125,.025,.225,1.28,-40.2,.39,(570,7900),None,.007,.041,True)
hit('slipstream',6.951,2604,.024,1.856,.899,-32.3,.13,(56,4120),None,.296,.45,True)
hit('gorge lip',7.834,1474,.629,1.986,1.478,-31.6,.077,(180,6230),None,.125,.256)
hit('wet wall left',8.185,156,.21,1.279,.963,-36.8,-.45,(113,8700),.0,.121,.241)
hit('wet wall right',8.616,2826,1.418,1.976,1.32,-38.7,.49,(102,7700),.0,.043,.131)
hit('stretch',9.186,'cc0_paper-crumple',.408,.762,.76,-36.8,-.21,(355,8200),None,.036,.091)
hit('vesicle opens',9.489,3167,.084,.783,1.16,-28.61,-.04,(201,7590),None,.06,.153)
hit('juice pearls',9.521,'cc0_pop-1',.0,.184,.871,-38.4,.13,(270,7340),None,.004,.094)
hit('liquid hangs',9.964,2833,1.238,1.662,1.326,-37.9,-.1,(112,5970),.0,.005,.146,True)
hit('through the meniscus',11.081,1324,1.52,2.411,.712,-34.9,.0,(50,1770),None,.287,.381,True)
hit('prism left',12.357,2834,.004,.482,.68,-36.1,-.42,(605,7240),None,.018,.263,True)
hit('prism right',13.681,2836,.11,.953,.925,-42.2,.41,(851,7200),None,.016,.294,True)

hit('skim the surface',16.27,2605,.007,1.267,.571,-35.1,-.26,(69,4500),None,.227,.45,True)
hit('dew field',16.38,156,3.96,5.536,.724,-38.7,.32,(272,8800),.0,.241,.49,True)
hit('escaping orbit',18.507,163,.548,1.79,.587,-36.1,.17,(69,3170),None,.161,.44,True)
hit('satellite',20.916,154,.008,.484,.919,-37.4,.26,(406,7200),None,.028,.101,True)
hit('familiar thread',21.601,3102,.322,.592,.76,-34.5,.19,(202,7300),None,.021,.086)
hit('orbit tightens',22.861,2380,.245,.691,.959,-40.2,.27,(203,6802),None,.078,.099)
hit('wind to zero',23.796,1492,.33,1.32,.951,-37.2,.19,(115,4610),None,.281,.17,True)
y=room(y,.71,.011,.147)+room(space,2.65,.042,.447)
def fade(x):
    return .5-.5*np.cos(np.clip(x,0.,1.)*np.pi)
t=np.arange(N)/R
y*=(1.-fade((t-11.206)/.367)+fade((t-11.996)/.244))[:,None]
encode(y,OUT/'foley.wav')
(OUT/'cues.json').write_text(json.dumps(cues,ensure_ascii=False,indent=1),encoding='utf-8')
print(len(cues),'timed layers, span seconds',len(y)/R,'peak dB',20*np.log10(abs(y).max()),flush=True)
