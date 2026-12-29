from core import *
ROYAL=[(.579,.004),(.612,.019),(.644,.041),(.656,.070),(.656,.105),(.645,.137),(.613,.160),(.602,.169),(.595,.198),(.593,.229),(.586,.244),(.558,.274),(.539,.291),(.551,.302),(.58,.314),(.592,.332),(.594,.348),(.59,.362),(.571,.376),(.508,.396),(.474,.419),(.468,.453),(.46,.473),(.427,.494),(.421,.542),(.442,.566),(.448,.587),(.442,.604),(.410,.634),(.397,.662),(.377,.717),(.349,.828),(.317,.976),(.286,1.128),(.266,1.265),(.245,1.458),(.228,1.65),(.228,1.73),(.243,1.777),(.253,1.798),(.281,1.819),(.282,1.842),(.258,1.862),(.252,1.93),(.27,1.969),(.325,1.993),(.412,2.018),(.438,2.041),(.45,2.068),(.449,2.085),(.442,2.101),(.410,2.122),(.369,2.141),(.341,2.165),(.328,2.202),(.343,2.255),(.378,2.309),(.425,2.376),(.472,2.421),(.492,2.471),(.492,2.498),(.481,2.521),(.439,2.555),(.398,2.577),(.316,2.597),(.235,2.622),(.182,2.662),(.157,2.683),(.149,2.722),(.121,2.767),(.111,2.80)]
def ring(m,k,r,b,t,n=96):
    w=min((t-b)*.26,.012)
    m.revolve(k,[(r-w,b),(r,b+w),(r,t-w),(r-w,t)],n)
def facecross(k,fine):
    c=Mesh()
    right=[(.097,2.739),(.086,2.85),(.173,2.842),(.228,2.815),(.223,2.887),(.223,2.971),(.229,3.015),(.156,2.986),(.087,2.977),(.09,3.063),(.121,3.155)]
    outline=right+[(-x,y) for x,y in right[::-1]]
    c.silhouette(k,outline,.157)
    if fine:
        for i in [-1,1]:
            c.silhouette('crest' if k=='night' else 'gold',[(x*.854,2.934+(z-2.934)*.874) for x,z in outline],.009,(0,i*.08,0))
            c.silhouette(k,[(x*.64,2.934+(z-2.934)*.7) for x,z in outline],.009,(0,i*.087,0))
            c.oval('gold',(0,i*.091,2.93),(.035,.013,.035),12,7)
    return c
def diadem(j,a,k,fine):
    mid='gold' if not j else 'copper'
    m=Mesh()
    # Chiselled points curl out from the bowl and catch the first contact.
    poly=[(-.141,2.30),(-.156,2.444),(-.133,2.493),(-.084,2.515),(0,2.621),(.084,2.515),(.133,2.493),(.156,2.444),(.141,2.30),(0,2.251)]
    def disc(poly,k,dr,th):
        n=len(poly);v=[]
        for layer in [-th,0]:
            for y,z in poly:
                r=.40+.42*(z-2.27)+dr+layer
                v.append((sqrt(max(.02,r*r-y*y)),y,z))
        m.geo(k,v,chunks(n,2)+[tuple(reversed(range(n))),tuple(range(n,2*n))],False,True)
    disc(poly,mid,.012,.06)
    disc([(x*.89,2.44+(z-2.44)*.88) for x,z in poly],k,.024,.021)
    if fine:
        for up in (1,-1):
            m.rod(mid,(.487,up*.016,2.36),(.531,up*.011,2.5),.008,6)
        m.oval('gold',(.504,0,2.434),(.039,.048,.052),10,6)
        m.oval(('night','ivory')[j],(.529,0,2.434),(.022,.031,.034),8,6,smooth=False)
    return m
def shell(j,k,fine):
    m=Mesh()
    # Long pointed lamellae, backed by brass, in the coordinates of a low barrel hinge.
    edge=[(-.117,0),(-.13,.34),(-.119,.6),(-.134,.839),(-.106,.905),(-.057,.954),(0,1.041),(.057,.954),(.106,.905),(.134,.839),(.119,.6),(.13,.34),(.117,0),(0,-.116)]
    def coord(y,z,d):
        return V((-.16*min(1,max(.0,z))+.028*z*z+.017-1.10*y*y+d,y,z))
    for k0,sc,offs,w in [('gold' if not j else 'copper',1.,.026,.080),(k,.914,.046,.023)]:
        row=[(y*sc,.46+(z-.46)*sc) for y,z in edge]
        v=[coord(y,z,d) for d in [offs-w,offs] for y,z in row]
        n=len(row)
        m.geo(k0,v,chunks(n,2)+[tuple(reversed(range(n))),tuple(range(n,2*n))],True,True)
    if fine:
        for sy in (1,-1):
            m.tube('gold',[coord(sy*y,z,.049) for y,z in [(0,.18),(.066,.36),(.077,.748),(.011,.916)]],[.003,.009,.009,.004],6)
        m.tube('gold',[coord(0,z,.047) for z in [.21,.73,.941]],[.004,.012,.003],6)
    m.rod('bronze',(.043,-.114,.021),(.043,.114,.021),.052,12)
    m.rod('gold',(.043,-.125,.021),(.043,.125,.021),.032,12)
    for z,b in [(.14,.025),(.807,.026)]:m.oval('gold',coord(0,z,.051),(b*.62,b,b),10,6)
    return m
def swordmesh(j,fine):
    M=Mesh();k=('steel','blued')[j]
    rings=[(.0,.109,.032),(.105,.12,.038),(.172,.092,.032),(.257,.128,.034),(.417,.121,.032),(1.72,.079,.026),(1.985,.071,.019),(2.269,.0005,.0005)]
    # An eight-plane diamond cross section and a warmer spine.
    for side in (-1,1):
        for i in (-1,1):
            for a,b,kk in [(0,.13,'gold' if j else 'bronze'),(.13,.755,k),(.755,1.,'edge')]:
                def v(x,r,h,t):return (x,side*(h*(1-.76*t) if t<1 else .0007),i*r*t)
                pts=[v(*p,t) for p in rings for t in (a,b)]
                M.geo(kk,pts,[(l,l+1,l+3,l+2) for l in range(0,len(pts)-2,2)],False,side*i<0)
    if fine:
        for sg in (-1,1):
            for i in range(5):
                x=.32+i*.095
                M.rod('gold',(x,sg*.034,-.012),(x+.035,sg*.033,.013),.004,6)
    return M
def guardmesh(j,fine):
    m=Mesh();k=('gold','copper')[j]
    m.rod('bronze',(-.34,0,0),(.025,0,0),.059,16)
    for i in range(5):m.rod(k,(-.29+i*.043,0,0),(-.277+i*.043,0,0),.065,12)
    m.oval(k,(-.304,0,0),(.091,.077,.077),16,10)
    m.oval(k,(-.034,0,0),(.12,.077,.141),16,12)
    for sign in (-1,1):
        m.oval('bronze',(-.036,sign*.066,0),(.073,.035,.073),16,9)
        m.oval('gold',(-.036,sign*.088,0),(.049,.024,.049),12,7)
        m.silhouette(k,[(-.095,0),(-.151,.24),(-.118,.327),(-.026,.36),(-.055,.287),(.028,.093),(.024,0)],.084,e=(pi if sign<0 else 0,0,0))
        m.oval(('night','ivory')[j],(-.052,sign*.107,0),(.025,.013,.025),12,7)
    return m
def wound(p,side,grade):
        x,y,z=p
        sg=1-2*side
        a=atan2(y,sg*x)
        r=hypot(x,y)
        # A vein deflects the break. Different conchoidal profiles for the two minerals.
        phase=side*1.831
        sh=max(bump(z,.497,1.103,1.8),bump(z,2.139,2.398,2.71))
        zz=z+.014*sin(17*a+29*z+phase)+.008*sin(59*z)
        zz+=sh*(.072*sin(4*a+9*z+phase)+.04*sin(8*a+13.4*z)+.021*sin(a*22-24*z+phase))
        d=abs(a+.54-.282*sin(zz*6.66)-.124*sin(zz*13.11))
        cr=.035*sin(a*22+z*13+phase)+.024*sin(z*31-a*34+phase)
        cr+=sh*(.031*sin(9*a+z*17)+.019*sin(39*a+z*64+phase))
        hole=max(bump(zz,.736,1.311,1.75)*(.94+.08*cos(14*z)),
                 .87*bump(zz,2.053,2.464,2.748),
                 .57*bump(zz,.065,.37,.565))
        chipped=(.21+.326*grade)*(.032+hole)*sat((.61*grade+.265+cr*3-d)*5)
        if grade==1:chipped*=.36*step(zz,1.002,1.372)
        if grade==2:
            whole=(.82-.14*sin(zz*8))*step(zz,2.163,2.348)*(1-step(zz,2.49,2.687))*sat((.87-d+cr*2)*4)
            chipped=max(chipped,whole)
        # Keep a clean edge around the neck band so the last point has a physical stop.
        cut=sat(chipped+cr*step(chipped,.018,.12))
        if grade==2 and sh>0:
            run=abs(a+.757+.43*side-.29*sin(z*8.91+phase)+.17*sin(z*17.82))
            cut=max(cut,sh*sat((.434+cr*2.7-run)*8)*(.74+cr))
        if z>2.732:cut=0
        return V((x*(1-.43*cut),y*(1-.414*cut),z+cr*.38*cut)),cut
def fractured(source,side,grade):
    # Re-cut the silhouette, including the chased bands. Face selection follows the wound.
    import copy
    out=copy.deepcopy(source)
    sg=1-2*side
    dent=[]
    for i,(x,y,z) in enumerate(out.v):
        out.v[i],cut=wound((x,y,z),side,grade)
        dent.append(cut)
    for k in [('cutW','cutB')[side],'fissure']:
        if k not in out.surfaces:out.surfaces.append(k)
    for i,f in enumerate(out.faces):
        lo=min(dent[t] for t in f);hi=max(dent[t] for t in f)
        if hi>(.17 if grade==1 else .277+.036*sin(1.165*i)):
            out.ss[i]=False
            out.ids[i]=out.surfaces.index('fissure' if (hi-lo>.678 or (hi-lo>.34 and i%19==2)) else ['cutW','cutB'][side])
    return out
class King:
    def __init__(self,j,fine):
        self.j=j
        self.sign=1-2*j
        self.obj=empty(('Ivory','Obsidian')[j]);self.panels=[];self.teeth=[];self.damage=[]
        k=('ivory','night')[j];self.k=k
        n=128 if fine else 48
        profile=[]
        for (r,z),(r2,z2) in zip(ROYAL,ROYAL[1:]):
            div=max(1,ceil((z2-z)/(.026 if fine else .055)))
            profile.extend((lerp(r,r2,i/div),lerp(z,z2,i/div)) for i in range(div))
        profile.append(ROYAL[-1])
        main=Mesh().revolve(k,profile,n)
        for radius,b,t in [(.652,.059,.093),(.617,.168,.193),(.599,.212,.231),(.590,.324,.351),(.473,.437,.462),(.455,.565,.601),(.288,1.816,1.839),(.263,1.877,1.891),(.332,1.987,2.002),(.454,2.064,2.088),(.351,2.17,2.209),(.245,2.612,2.635),(.159,2.7,2.733)]:
            ring(main,'gold',radius,b,t,n)
        ring(main,'bronze',.608,.188,.217,n)
        for ri,h,c,w in [(.559,.297,'gold',.009),(.456,.592,'bronze',.009),(.415,2.023,'bronze',.009),(.156,2.745,'gold',.012)]:
            main.torus(c,ri,h,w,n,7)
        if fine:
            for a in [i*tau/44 for i in range(44)]:
                main.oval('gold',pol(.608,a,.201),(.012,.012,.012),7,5)
            for i in range(24):
                a=tau*i/24
                main.tube('darkgold',[pol(r,a,z) for r,z in [(.539,.396),(.474,.42),(.459,.466),(.433,.51),(.431,.55),(.445,.572)]],[.004,.01,.012,.013,.012,.006],6)
                main.oval('gold',pol(.354,a,2.188),(.014,.014,.014),8,5)
            for d in range(12):
                a=tau*(d+.5)/12
                main.tube('bronze',[pol(r+.001,a,z) for r,z in ROYAL[28:41]],.007,6)
        self.bodies=[main.finish('Turned royal stone',self.obj)]
        for i in [1,2]:self.bodies.append(fractured(main,j,i).finish('Chipped stone '+str(i),self.obj))
        facecross(k,fine).finish('Cross pattée',self.obj,bevel=.012,segments=3,weighted=True)
        for i in range(10):
            a=tau*i/10
            tooth=diadem(j,a,k,fine).finish('Coronet leaf',self.obj,e=(0,0,a),bevel=.004 if fine else 0)
            self.teeth.append(tooth)
        for i in range(10):
            a=i*tau/10
            plate=shell(j,k,fine).finish('Carved scale',self.obj,p=pol(.391,a,.658),e=(0,0,a),bevel=.004 if fine else 0)
            self.panels.append(plate)
        self.weapon=empty('Blade carriage')
        self.guard=guardmesh(j,fine).finish('Crossguard',self.weapon,bevel=.007)
        self.edge=swordmesh(j,fine).finish('Double edge',self.weapon)
        self.links=[]
        for i in (0,1):
            m=Mesh()
            m.revolve('bronze',[(.052,0),(.060,.10),(.061,.9),(.048,1)],12)
            ring(m,'gold',.071,.058,.19,12);ring(m,'gold',.067,.78,.891,12)
            m.revolve(k,[(.061,.20),(.069,.26),(.068,.72),(.061,.779)],10,s=False)
            self.links.append(m.finish('Articulated scabbard'))
        self.pin=Mesh().oval('gold',(0,0,0),(.097,.097,.097),16,10).finish('Floating hinge')
        # Gold revealed below broken plates, not light painted over the silhouette.
        for group in range(2):
            rng=random.Random(144+group*211+j)
            l=Mesh()
            for a0 in range(5+group*8):
                an=(pi if j else 0)+rng.uniform(-1.3,1.3)
                if a0%2:an=-pi/2+rng.uniform(-1,1)
                start=rng.choice([9,15,32,34,41,46,54,57])
                i0=max(0,start-rng.randint(3,8));i1=min(65,start+rng.randint(5,14))
                path=[]
                for i in range(i0,i1):
                    r,z=ROYAL[i]
                    an+=rng.uniform(-.135,.135)
                    path.append(wound(pol(r+.005,an,z),j,1+group)[0])
                l.tube('fissure',path,[.0016+.0088*abs(sin(pi*i/(len(path)-1)))*rng.uniform(.43,1.3) for i in range(len(path))],5)
            self.damage.append(l.finish('Gold seam',self.obj))
    def pose(self,t):
        tm=where(t)
        f=old(t)
        j=self.j;sg=self.sign
        if f<1532:
            p,e=body(t,j);assign(self.obj,p,e)
        else:
            p,e=case_pose(f,j);assign(self.obj,p,e)
        first=[600,840][j];second=[1110,1140][j]
        attack=step(f,first,first+3)
        broken=step(f,second,second+4)
        for idx,o in enumerate(self.bodies):
            visible=idx==int(f>first)+int(f>second)
            if visible:assign(o,(0,0,0),(0,0,0),1.)
            else:inactive(o)
        for idx,u in enumerate(self.damage):
            q=attack*(1-broken) if idx==0 else broken
            if q<.1:inactive(u)
            else:assign(u,(0,0,0),(0,0,0),1.)
        snap=300+j*30
        for i,m in enumerate(self.panels):
            a=i*tau/10
            u=(240+(t-75)*2.0) if t<125 else max(340,f)
            u+=(i%3)*1.5
            open=step(u,snap-31,snap)*.274+.094*bump(u,snap-11,snap-2,snap+5)
            if f>1455:open*=1-step(f,1462,1488)
            # The inside sector tears away first. Alternating flanks are lost on the second strike.
            idx=i if not j else (5-i)%10
            cut=first if idx in [0,9] else second if idx in [1,8,7,5] else 9000
            if f>cut or (j==0 and i==8 and 435<t):
                inactive(m)
            else:
                fold=step(u,snap-34,snap-5)
                assign(m,pol(.341+.05*fold,a,.658),(0,open,a),(.54+.46*fold,.84+.16*fold,.79+.21*fold))
        for i,tooth in enumerate(self.teeth):
            idx=i if not j else (5-i)%10
            tooth.scale=(.001,)*3 if (idx==9 and f>first or (j==0 and i==8 and 435<t)) or (idx in [0,6,7,8] and f>second) else (1,)*3
        if (f<348 or f>=1483) and t>=45 or (j and 665<=t<725):
            for o in [self.weapon,self.pin,*self.links]:inactive(o)
            return
        loc,Q,v,tip=sword(t,j)
        q=max(.001,step(f,348,364)*(1-step(f,1469,1483)))
        if t<45:q=step(t,-4,5)*(1-step(t,38,44))
        if j==1:
            if 650<=t<665:q*=1-step(t,656,665)
            if 725<=t<735:q*=step(t,725,733)
        moveq(self.weapon,loc,Q,1.)
        self.edge.scale=(max(.001,v),q,q);self.guard.scale=(q,)*3
        anch=to_scene(self.obj,(sg*.22,-sg*.19,lerp(.24,1.122,step(f,369,408))-.75*step(f,1459,1483)))
        if j==1 and 631<=tm<848:
            for o in [self.pin,*self.links]:inactive(o)
            return
        if t<45:anch=to_scene(self.obj,((2*j-1)*.178,-.192,.264))
        base=loc+Q@V((-.205,0,0))
        if j==1 and 848<=tm<856:
            base=anch.lerp(base,.025+.975*step(tm,848,856))
        joint=anch.lerp(base,.56)+V((.042*sg,-sg*.18,-.21))*q
        joint.z=max(.104,joint.z)
        assign(self.pin,joint,(0,0,0),q)
        capsule(self.links[0],anch,joint);capsule(self.links[1],joint,base)
        for o in self.links:o.scale.x=o.scale.y=q
def case_pose(f,j):
    # Continuity cut on the lifting wrist. The longitudinal axis ends up parallel to the lining.
    u=step(f,1538,1589);a=-pi*.5*u
    x=(2*j-1)*(.657+.178*step(f,1583,1592))
    t=step(f,1577+j,1591+j)
    a-=.049*t-.009*bump(f,1591+j,1595+j,1602+j)
    yaw=(.038 if j else -.036)*t
    return (x,-1.45*u,.655+3.46*(1-step(f,1532,1590))+.36*bump(f,1532,1557,1590)),(a,0,yaw)
