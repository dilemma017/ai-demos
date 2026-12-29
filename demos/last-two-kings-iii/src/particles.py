from core import *
from impact import HITS
def clock(f):return f-.86*min(132,max(0,f-818))
def flight(f,t0):return (clock(f)-clock(t0))/60
class Scrape:
    """Minute abrasion thrown from the bearing side of a moving base. Its direction is inherited from the skid."""
    def __init__(self,fine):
        rng=random.Random(16822)
        self.strips=[]
        runs=[(43,46,3,2),(56,73,4,2),(92,99,4,2),(150,164,5,2),(174,204,6,1),(213,239,5,1),(241,254,5,1),
              (351,367,6,1),(410,428,5,0),(461,476,4,0),(514,550,6,0),(518,548,5,1),(572,596,6,0),(607,621,7,1),(622,643,5,0),
              (789,810,4,2),(1056,1066,4,2),(1084,1136,5,2)]
        for a,b,stride,who in runs:
            for start in range(a,b+1,stride):
                for j in ([0,1] if who==2 else [who]):
                    p,t=body(start,j);p=V(p)
                    u=V(body(start-2,j)[0]);v=V(body(start+2,j)[0])
                    d=(v-u)/4;d.z=0;speed=d.length
                    if p.z>.154 or (speed<.022 and start>47):continue
                    normal=Euler(t).to_matrix()@V((0,0,1))
                    if normal.z<.812:continue
                    phi=atan2(d.y,d.x)+pi
                    life=rng.uniform(14,22);size=min(1.,.51+speed*3.2)
                    # Distinct clustered trajectories avoid a continuous tyre track.
                    pos=p+pol(.546,phi+rng.choice([-.97,.97]),0)
                    pos.z=.002
                    thrust=pol(.22+speed*1.83,phi+rng.uniform(-.46,.46),0)
                    h=rng.uniform(.069,.17)*size
                    self.strips.append((start,life,pos,thrust,phi,h,size))
        self.pool=[]
        for i in range(15):
            stone=Mesh()
            for j in range(17 if fine else 5):
                x=rng.uniform(-.19,.24);y=rng.uniform(-.188,.189)
                stone.diamond(rng.choice(['chalk','grit','grit','dust','brass']), (x,y,rng.uniform(.12,1.)**2),rng.uniform(.003,.014),rng.uniform(.022,.11),rng.uniform(-pi,pi))
            self.pool.append(stone.finish('Powder at the heel'))
        self.moves=[[] for _ in self.pool]
        for s in sorted(self.strips,key=lambda a:a[0]):
            lane=next(i for i,row in enumerate(self.moves) if not row or row[-1][0]+row[-1][1]+1<s[0])
            self.moves[lane].append(s)
    def pose(self,f):
        t=clock(f)
        for obj,actions in zip(self.pool,self.moves):
            if f>=950:t=f
            for b,d,p,v,a,h,size in actions:
                u=(t-b)/d
                if not 0<=u<1:continue
                k=(1-step(u,.67,1))*(.21+.79*step(u,0,.113))*size
                drift=1-(1-u)**1.56
                assign(obj,p+v*drift,(0,0,a),(.83*k*(1+u),.90*k*(1+u),.004+h*4*u*(1-u)))
                break
            else:inactive(obj)
class Effects:
    def __init__(self,fine):
        self.pool=[]
        self.grit=Scrape(fine)
        rng=random.Random(137)
        self.count=52 if fine else 30
        for k in ('white','black','gold'):
            for i in range(self.count):
                m=Mesh();s=6
                rock=[V((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-.28,.55))) for _ in range(6)]
                for l in range(6):
                    a=l*tau/6+rng.uniform(-.25,.25)
                    rock[l]=pol(rng.uniform(.39,1.1),a,rng.uniform(-.09,.19))
                rock.extend([(.31,-.17,rng.uniform(.34,.99)),(-.13,.14,rng.uniform(-.72,-.31))])
                typ=({'white':'ivory','black':'night','gold':'bright'})[k]
                m.geo(typ,rock,[(l,(l+1)%6,6) for l in range(6)]+[((l+1)%6,l,7) for l in range(6)])
                if k!='gold':
                    m.surfaces.append('cutW' if k=='white' else 'cutB')
                    for fi in range(6,11):m.ids[fi]=1
                self.pool.append((m.finish('Piece spall'),k))
        self.scatter=[]
        for i,(t,p,typ,amp) in enumerate(HITS):
            n=int((.32+amp*.78)*self.count)
            a=[]
            for j in range(n):
                stone=('black' if j%2 else 'white') if typ in ('mix','drop') else typ
                if typ in ('steel','fleck','guard') or j%5==1:stone='gold'
                phi=rng.uniform(-pi,pi)
                power=rng.uniform(.8,5.9)*amp
                speed=V((power*cos(phi),power*sin(phi),rng.uniform(-.72 if p[2]>.9 else 1.4,5.1)*sqrt(amp)))
                if typ=='steel':speed.z+=rng.uniform(-2,1.5)
                life=rng.uniform(.055,.327) if stone=='gold' else rng.uniform(.63,.98)
                size=(.006+rng.random()**3*.018)*sqrt(amp) if stone=='gold' else (.012+.118*rng.random()**3)*sqrt(amp)
                if j==0 and typ in ('black','white') and amp>1:
                    size=.179;speed.y=-3.4;speed.z=2.8
                spin=V([rng.uniform(-13,13) for _ in range(3)])
                at=V(p)
                if typ=='guard':at[0]=(-1 if j%2 else 1)*1.79
                if typ=='drop' and t==139:at+=V((rng.uniform(-4,4),rng.uniform(-3,3),.03))
                if typ=='drop' and t==45:at+=V(((1-2*(j%2))*2.02+rng.uniform(-.4,.4),rng.uniform(-.55,.55),.02))
                if t==1215:at.y=rng.uniform(-9.9,9.9);speed.x*=.32
                if t>=1470:
                    speed.y=-abs(speed.y)*.65-.85
                    speed.z=rng.uniform(-.63,2.79);speed.x*=1.87
                    life=rng.uniform(.072,.289);size*=1.08
                lam=rng.uniform(1.05,1.52) if stone=='white' else rng.uniform(1.55,2.6)
                a.append((stone,at,life,size,spin,speed,lam))
            self.scatter.append((t,a))
        # A shard keeps its own mesh for its entire life, including the slow-motion transition.
        stock={k:[o for o,mat in self.pool if mat==k] for k in ('white','black','gold')}
        ends={k:[-10.]*len(l) for k,l in stock.items()}
        for frame,group in self.scatter:
            for j,(k,*path) in enumerate(group):
                lane=next((i for i,end in enumerate(ends[k]) if end<clock(frame)-1),None)
                if lane is None:
                    lane=len(ends[k]);ends[k].append(-10.)
                    ob=clone(stock[k][lane%self.count],'Falling fragment',(0,0,0))
                    stock[k].append(ob);self.pool.append((ob,k))
                ends[k][lane]=clock(frame)+path[1]*60
                group[j]=(k,*path,stock[k][lane])
        self.wave=empty('Annular front')
        m=Mesh()
        for i in range(1180 if fine else 240):
            a=rng.random()*tau
            h=rng.uniform(.001,.043)
            m.diamond(rng.choice(['chalk','grit','dust','brass']),pol(1.-rng.random()**3*.18,a,h),rng.uniform(.0013,.0057),rng.uniform(.001,.021),a)
        m.finish('Concussion grit',self.wave)
    def pose(self,f):
        self.grit.pose(f)
        on=set()
        for t,arr in reversed(self.scatter):
            off=flight(f,t)
            if off<0 or off>=1.:continue
            for stone,p,life,size,spin,speed,lam,o in arr:
                if off>life:continue
                on.add(o)
                r=size*(1-step(off/life,.715,1))*(.38+.62*step(off,0,.03))
                q=p+speed*off
                q.z-=8.3*off*off
                if q.z<r:
                    q.z=r+(r-q.z)*.083*max(0.,1-off/.774)
                if stone=='gold':
                    moveq(o,q,(speed-V((0,0,16.6*off))).to_track_quat('Z','Y'),(r*.58,r*.44,r*4.4))
                else:assign(o,q,spin*off,(r*lam,r,r*.747))
        for o,k in self.pool:
            if o not in on:inactive(o)
        if 75<=f<=103:
            r=.14+(f-75)*.422
            assign(self.wave,(0,0,.014),(0,0,0),(r,r,4.2*(1-step(f,93,104))))
        else:inactive(self.wave)
