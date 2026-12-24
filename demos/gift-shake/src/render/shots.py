# 30 frames = 1 beat at 120 bpm. Every guess is judge()'s verdict on the very shake being shown.
def frac(a,b): return f"{a} / {b}"
WIDE=(-.17,.60,1.66,.0,.425,0,30); 
# 1 - the hook
d=dump('bricks','none',305,5.0)
c=cap('t1',[("Can you tell what's inside",92,CREAM),("by shaking it?",92,GOLD)])
shot(name='hook',gift='bricks',n=120,dump=d,t0=.30,v=[1.0],film=0,cam=(-.20,.60,1.56,.0,.405,0,30),cam2=(-.08,.53,1.38,0,.385,0,30),prev='?',guess='?',look=(0,-.55),ease=0,ov=[c(8,112)])
# 2 - the wrapping turns see-through
c=cap('t2',[("You can see inside.",84,CREAM),("The machine can't.",84,GOLD)])
shot(name='reveal',gift='bricks',n=120,dump=d,t0=2.30,v=[.75,.45],film=2,scan=(.078,-.078,8,58),cam=(-.03,.47,1.20,0,.362,0,24),cam2=(.05,.43,1.06,0,.325,0,24),prev='?',guess='?',look=(0,-.7),ov=[c(50,118)])
# 3 - quick cuts
LOW=((.05,.41,1.20,0,.378,0,24.4),(.03,.40,1.15,0,.378,0,24.4)); HIGH=((.04,.68,1.14,0,.372,0,25.6),(.02,.67,1.10,0,.372,0,25.6))
prev='?'
for g,seed,cm,t0,v in [('book',436,LOW,.27,.62),('puzzle',426,HIGH,.37,.62),('headphones',439,LOW,.42,.62),('candle',385,LOW,.42,.70),('chocolates',302,HIGH,.52,.62),('bricks',318,LOW,.40,.66)]:
    w,ok,_=verdict(g,seed); a,b=n200(g)
    c=cap('m_'+g,[(frac(a,b),104,GREEN if a>=.9*b else CREAM),("right guesses, simulated shakes",46,CREAM)])
    s=1 if len(shots)%2 else -1; A,B=[tuple([x[0]*s])+tuple(x[1:]) for x in cm]
    shot(name=g,gift=g,n=60,dump=dump(g,'none',seed),t0=t0,v=[v],film=1,cam=A,cam2=B,prev=prev,guess=w,flip=1,lamp='g' if ok else 'r',lampf=30,look=(0,-.6),ease=0,ov=[c(0,60)]); prev=w
# 4 - easiest
best=max(G,key=lambda g:G[g]['right']); assert best=='socks'
w,ok,_=verdict('socks',485); a,b=n200('socks')
c=cap('easy',[("Easiest: socks",92,CREAM),(frac(a,b)+". Too quiet.",92,GREEN)])
shot(name='easiest',gift='socks',n=120,dump=dump('socks','none',485,2.6),t0=.35,v=[.75],film=1,cam=(-.05,.41,1.20,0,.374,0,24.6),cam2=(.02,.40,1.11,0,.374,0,24.6),prev=prev,guess=w,flip=0,lamp='g' if ok else 'r',lampf=30,look=(0,-.6),ov=[c(14,118)]); prev=w
# 5 - hardest
worst=min(G,key=lambda g:G[g]['right']); assert worst=='mug'
w,ok,_=verdict('mug',336); a,b=n200('mug')
c=cap('hard',[("Hardest: a mug",92,CREAM),(frac(a,b),92,RED)])
shot(name='hardest',gift='mug',n=120,dump=dump('mug','none',336,2.6),t0=.35,v=[.72],film=1,cam=(.06,.41,1.20,0,.374,0,24.6),cam2=(-.01,.40,1.11,0,.374,0,24.6),prev=prev,guess=w,flip=0,lamp='g' if ok else 'r',lampf=30,look=(0,-.6),ov=[c(14,118)]); prev=w
# 6 - the best disguise for the easiest gift
D={k.split('+')[1]:v for k,v in R['disguises'].items() if k.startswith('socks+')}; top=min(D,key=lambda k:D[k]['still_right']); assert top=='jingle_bell' and len(D)==5
dd=dump('socks','jingle_bell',1058,4.4); w,ok,_=verdict('socks',1058,'jingle_bell'); a,b=D[top]['still_right'],D[top]['of']
c=cap('dis1',[("Now add",92,CREAM),("one jingle bell",92,GOLD)])
shot(name='bell',gift='socks_bell',n=120,dump=dd,t0=1.19,v=[.50],film=1,cam=(.02,.42,.92,0,.308,0,22),cam2=(-.03,.40,.82,0,.306,0,22),prev='?',guess='?',look=(0,-.7),ov=[c(8,118)])
c=cap('dis2',[(frac(a,b),150,RED),("socks, perfectly disguised",56,CREAM)])
shot(name='fooled',gift='socks_bell',n=120,dump=dd,t0=2.19,v=[.80],film=1,cam=(-.04,.42,1.22,0,.374,0,25),cam2=(.02,.41,1.14,0,.374,0,25),prev='?',guess=w,flip=6,lamp='g' if ok else 'r',lampf=45,look=(0,-.6),ov=[c(45,118)]); prev=w
# 7 - it keeps guessing, louder and louder, then gives up (these guesses are the real most common ones for socks + bell)
L=[k.upper() for k,_ in sorted(D[top]['guessed_as'].items(),key=lambda q:-q[1])[:3]]; assert L[0]==prev
d7=dump('socks','jingle_bell',1058,1.9); C0=(-.13,.56,1.60,0,.455,0,30.5); C1=(-.03,.52,1.10,0,.515,0,30.5); mixc=lambda u:tuple(round(x+(y-x)*u,5) for x,y in zip(C0,C1)); T=270
def seg(name,a,b,**k): shot(name=name,gift='socks_bell',n=b-a,dump=d7,t0=round(.15+a/60,5),v=[1.0],film=1,cam=mixc(a/T),cam2=mixc(b/T),ease=0,**k)
seg('panic1',0,36,prev=L[0],guess=L[1],flip=0,lamp='r',lampf=0,look=(0,-.6),rattle_db=3)
seg('panic2',36,72,prev=L[1],guess=L[2],flip=0,lamp='r',lampf=0,look=(-.5,-.4),rattle_db=3,same=1)
seg('panic3',72,108,prev=L[2],guess=L[2],lamp='r',lampf=0,look=(0,-.6),rattle_db=3,same=1)
shot(name='stare',gift='socks_bell',n=162,dump=d7,t0=round(.15+108/60,5),v=[1.0],film=1,cam=mixc(108/T),cam2=(0,.535,1.12,0,.552,0,32),prev=L[2],guess='OPEN IT!',flip=48,look=(0,-.6,.0,.10,24),rattle_db=3,same=1,fadeout=8)
BARS=[dict(m='intro',beat=0),dict(m='gliss',beat=4,at=.13)]+[dict(m=m,beat=8+4*i) for i,m in enumerate([0,1,2,4,5,6,7])]+[dict(m='panic',beat=36),dict(m='end',beat=(1152+126)/30,notes=[(0,43),(.03,55),(.06,59),(.09,62),(.12,67),(.14,91)])]
MG=1.0; HUSH=[(1188,1234)]
