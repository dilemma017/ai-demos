from core import *
center=(0,0,0)
def fingertip(name,par,control,radii,norm,fine,thumb=False):
    # A continuous tapered surface from knuckle to pad. Nail vertices lie on the curved distal phalanx.
    C=list(map(V,control));m=Mesh()
    def sample(P,x):
        j=min(int(x),len(P)-2);u=x-j
        a,b,c,d=P[max(j-1,0)],P[j],P[j+1],P[min(j+2,len(P)-1)]
        return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-a-3*c+d)))
    def spot(t,angle,h=0):
        c=sample(C,t);r=sample(radii,t)
        direction=unit(sample(C,min(t+.018,len(C)-1))-sample(C,max(.0,t-.018)))
        side=unit(V(norm).cross(direction));up=direction.cross(side)
        # The bed of a nail flattens towards the tip. Pad and extensor side have different profiles.
        near=step(t,len(C)-8,len(C)-5)*(1-step(t,len(C)-2.7,len(C)-1.05))
        dorsal=max(0.,cos(angle))
        d=.029*r*near*dorsal**5
        a=.018*near*sin(angle*2.0)+.012*near*sin(angle+4.05)
        # Small paired folds give the joint relief at grazing angles.
        joint=5.28 if name=='Thumb' else (8.248 if name=='Player' else 5.86)
        crease=t-joint-.28*sin(angle)**2-.032*sin(angle*6)
        k=.018*dorsal**2*exp(-9*crease*crease)*(1+.681*cos(29*crease))
        return c+side*(sin(angle)*(r+h+a-k)*1.01)+up*(cos(angle)*(r+h-k)*.923-d)
    rows=9 if fine else 4
    n=68 if fine else 30
    count=(len(C)-1)*rows+1
    v=[spot(i/rows,tau*j/n) for i in range(count) for j in range(n)]
    m.geo('skin',v,chunks(n,count),True,True)
    base=len(C)-(6.78 if name=='Player' else (6.22 if name=='Thumb' else 5.85))
    if fine:
        for i in ([5.02] if thumb else [3.18,5.89,8.06] if name=='Player' else [3.18,5.72]):
            for l in range(3):
                path=[]
                for b in range(23):
                    a=(b-11)/11
                    path.append(spot(i-.093+l*.116+.231*a*a+.019*sin(a*6+l)+.009*sin(a*11.5+l*3),a*(.53+.09*l),.00031))
                m.tube('crease',path,[.0005+.0024*sin(pi*j/22) for j in range(23)],5)
    nv=31;length=21
    def nail(u,w):
        t=base-.236+.46*w*w+.153*w**8+u*((3.57 if name=='Player' else (3.17 if name=='Thumb' else 3.28))-.69*w*w-.35*w**8)
        return spot(t,w*(.748-.103*(u*2-1)**4),.004+.017*sin(u*pi)**.72+.009*(1-w*w))
    for section,mat_ in [((0,.916),'nail'),((.916,1.),'nailtip')]:
        v=[nail(lerp(*section,q/(length-1)),2*j/(nv-1)-1) for q in range(length) for j in range(nv)]
        m.geo(mat_,v,[(i,i+nv,i+nv+1,i+1) for i in range(nv*(length-1)) if (i+1)%nv],True)
    if fine:
        m.tube('skin',[nail(.013,j/11) for j in range(-11,12)],.014,7)
        m.tube('nailtip',[nail(.997,j/18) for j in range(-18,19)],.0082,7)
        for side in (-1,1):
            m.tube('skin',[nail(i/16,side*.995) for i in range(17)],[.011+.005*sin(pi*i/16) for i in range(17)],8)
    return m.finish(name,par)
def playerfinger(fine,turn):
    # Fingertip lies at z=0. Subtle curvature at the distal joint replaces a straight cylinder.
    ctrl=[(1.47,1.81,7.77),(1.17,1.32,6.14),(.91,.97,4.876),(.64,.62,3.994),
          (.44,.49,3.474),(.31,.339,2.966),(.204,.226,2.412),(.143,.153,2.014),
          (.087,.09,1.636),(.03,.036,1.224),(.011,.013,.911),(.003,.004,.666),
          (0,0,.409),(0,0,.191),(0,0,.065),(0,0,.002)]
    return fingertip('Player',None,[(x*turn,y,z) for x,y,z in ctrl],[.82,.786,.72,.69,.663,.64,.663,.644,.635,.649,.658,.649,.598,.464,.301,.02],(turn*.17,-.982,.002),fine)
class Close:
    def __init__(self,fine):
        self.starts=[playerfinger(fine,-1),playerfinger(fine,1)]
        self.index=playerfinger(fine,1)
        self.grip=empty('One casual grip')
        self.boxgrip=empty('Lowering into velvet')
        self.palm=empty('Metacarpals',self.grip)
        m=Mesh()
        m.oval('skin',(-.12,.18,5.38),(2.57,1.301,2.38),36,23,(.37,-.25,0))
        m.oval('skin',(-1.39,-.315,4.87),(1.304,1.15,1.88),32,23,(.11,-.18,.06))
        m.tube('skin',[(-.74,-.45,5.7),(-1.02,-.64,6.63),(-1.74,-1.23,9.21),(-2.87,-1.81,12.88)],[1.83,1.75,1.73,2.03],24)
        m.finish('Heel of the hand',self.palm)
        self.thumb=fingertip('Thumb',self.grip,[(-2.12,-.319,5.27),(-2.33,-.591,4.33),(-2.19,-.981,3.54),(-1.83,-1.255,2.98),(-1.43,-1.25,2.623),(-1.02,-1.21,2.369),(-.744,-1.18,2.265),(-.286,-1.15,2.161),(.187,-1.106,2.114),(.644,-1.104,2.111),(.929,-1.101,2.121),(1.062,-1.098,2.13),(1.176,-1.096,2.151),(1.22,-1.092,2.164)],[.89,.831,.794,.73,.697,.648,.645,.681,.691,.631,.511,.367,.192,.005],(.06,-.992,.216),fine,True)
        self.back=[]
        for i,(x,reach,r) in enumerate([(-1.553,1.493,.592),(-.417,1.32,.587),(.742,1.47,.556),(1.786,1.832,.501)]):
            path=[(x*.87,.23,5.26),(x*.98,.876,4.78),(x,1.264,4.235),(x,1.451,3.92),(x,1.437,3.395),(x,1.291,3.11),(x*.99,1.191,2.848),(x*.962,1.11,2.56),(x*.93,1.045,2.3),(x*.89,.996,reach+.43),(x*.865,.984,reach+.234),(x*.85,.973,reach+.115),(x*.83,.966,reach+.035),(x*.827,.965,reach)]
            obj=fingertip('Finger '+str(i),self.grip,path,[k*r for k in (1.4,1.24,1.135,1.12,1.,1.014,.996,.968,.965,.932,.821,.622,.353,.011)],(0,1,.13),fine)
            self.back.append(obj)
        self.hold=[]
        for s in (-1,1):
            x=1.682*s
            p=[(x*.52,2.24,6.99),(x*.93,1.69,5.86),(x*1.14,1.21,4.46),(x*1.21,.69,3.627),(x*1.22,.456,3.119),(x*1.18,.39,2.724),(x*1.117,.361,2.438),(x*1.04,.399,2.148),(x*1.01,.429,1.838),(x*.998,.449,1.46),(x*.968,.451,1.171),(x*.959,.448,1.024),(x*.953,.446,.924),(x*.946,.444,.894)]
            tip=fingertip('Opposing grip',self.boxgrip,p,[k*(.654 if s<0 else .569) for k in (1.39,1.21,1.12,1.04,.987,1.,.952,.981,.982,.941,.814,.597,.322,.02)],(s*.759,-.722,-.007),fine,s==-1)
            self.hold.append(tip)
        self.case=empty('Walnut casket')
        # In the third rattle the same diamond-section swords meet just beyond the clasp.
        from kings import swordmesh
        self.last=[]
        for j in (0,1):
            metal='gold' if not j else 'copper'
            g=Mesh()
            g.tube(metal,[(0,.445,-.371),(0,.346,-.163),(0,.247,-.147),(0,.009,0)],.046,12)
            g.oval(metal,(0,.244,-.149),(.083,.084,.085),14,10)
            g.rod(metal,(-.203,0,.026),(.203,0,.026),.043,12)
            for x in (-.208,.208):g.oval('gold',(x,0,.026),(.064,.061,.061),12,8)
            self.last.append((swordmesh(j,fine).finish('One last argument',self.case),g.finish('Hinged quillon',self.case)))
        self.table=Mesh().box('wood',(0,0,-.8),(43,42,.56),(.0,.0,-.13)).finish('Library table',None)
        self.lid=empty('Hinge',self.case,(0,2.204,1.26))
        m=Mesh();br=Mesh();felt=Mesh()
        m.box('walnut',(0,0,-.344),(5.14,4.52,.352))
        for s in (-1,1):
            m.box('walnut',(0,s*2.114,.487),(5.146,.291,1.511))
            m.box('walnutY',(s*2.425,0,.487),(.298,3.94,1.511))
            felt.box('lining',(0,s*1.904,.503),(4.641,.13,1.254))
            felt.box('lining',(s*2.236,0,.503),(.12,3.773,1.254))
            br.box('gold',(0,s*2.177,1.244),(5.089,.061,.027))
            br.box('gold',(s*2.492,0,1.244),(.061,4.33,.028))
            br.box('bronze',(0,s*2.265,-.213),(5.118,.029,.045))
            br.box('brass',(0,s*2.264,1.182),(5.11,.02,.031))
            br.rod('brass',(s*1.582,2.245,1.26),(s*1.873,2.245,1.26),.072,15)
            for i in range(5):
                m.box('walnutY',(s*2.434,-2.262,-.12+i*.289),(.269,.009,.121))
        br.box('brass',(0,-2.291,1.12),(.72,.074,.275))
        br.box('bronze',(0,-2.338,1.17),(.424,.031,.179))
        for s in (-1,1):br.oval('gold',(.268*s,-2.333,1.113),(.026,.017,.027),12,8)
        m.finish('Dovetailed drawer',self.case,bevel=.049,segments=4,weighted=True)
        br.finish('Case hardware',self.case,bevel=.009,weighted=True)
        felt.box('velvet',(0,0,-.102),(4.583,3.989,.207))
        felt.box('lining',(0,0,.047),(.148,3.55,.292))
        for s in (-1,1):
            felt.box('velvet',(1.864*s,0,.17),(.619,3.843,.70))
        felt.finish('Burgundy lining',self.case,bevel=.082,segments=5,weighted=True)
        # Black walnut lid with an engraved double rhombus marquetry.
        leaf=Mesh()
        # Recess the lid above the two wide feet. Only the rim touches the front rail.
        leaf.box('walnut',(0,-2.204,.268),(5.158,4.541,.321))
        for sg in (-1,1):
            leaf.box('walnut',(0,-2.204+sg*2.137,.061),(5.158,.265,.11))
            leaf.box('walnutY',(sg*2.442,-2.204,.061),(.274,4.012,.11))
        leaf.box('walnut',(0,-2.204,.441),(4.884,4.291,.118))
        leaf.box('lining',(0,-2.204,.099),(4.596,3.994,.038))
        leaf.finish('Lid',self.lid,bevel=.063,segments=4,weighted=True)
        finework=Mesh()
        for d in (-1,1):
            for m1,w,dx,dy in [('gold',.021,2.251,1.961),('bronze',.049,2.21,1.92),('gold',.013,2.154,1.864)]:
                finework.box(m1,(d*dx,-2.204,.503),(w,2*dy,.008))
                finework.box(m1,(0,-2.204+d*dy,.503),(dx*2,w,.008))
            finework.box('brass',(0,-2.204+d*2.273,.055),(5.109,.021,.036))
        finework.box('brass',(0,-4.497,.035),(.347,.07,.39))
        finework.box('gold',(0,-4.536,-.052),(.268,.024,.135))
        for q in (-1,1):
            c=V((q*.309,-2.18,.511))
            for r in (.644,.611):
                for i in range(4):
                    a=i*pi/2
                    finework.rod('gold' if r>.62 else 'darkgold',c+pol(r,a,0),c+pol(r,a+pi/2,0),.011 if r>.62 else .007,8)
            finework.box('gold',c,(.093,.093,.017),(0,0,pi/4))
        for x in (-1,1):
            for y in (-1,1):finework.box('brass',(2.147*x,-2.204+y*1.867,.51),(.104,.104,.018),(0,0,pi*.25))
        finework.finish('Two inlaid signets',self.lid,bevel=.004)
    def reprise(self,t):
        out=step(t,1498.36,1500.68)*(1-step(t,1521.55,1525.46))
        rise=step(t,1497.68,1499.36)*(1-step(t,1525.2,1526.9))
        # Both blades touch along the same oblique plane without sharing the same volume.
        tilt=.465+.014*bump(t,1503,1510,1519)
        N=V((0.,-sin(tilt),cos(tilt)))
        along=V((0.,-cos(tilt),-sin(tilt)))
        for j,(edge,hilt) in enumerate(self.last):
            if rise<.002:inactive(edge);inactive(hilt);continue
            s=2*j-1
            base=V((s*.818,-1.948,1.172+.38*rise))+N*(s*.02647)
            assign(hilt,base,(0.,0.,0.),rise)
            x=.652-.072*step(t,1500,1509)+.057*step(t,1512,1520)
            tangent=V((-s*x,0.,0.))+along*sqrt(1-x*x)
            side=tangent.cross(N)
            arc=Matrix((tangent,N,side)).transposed().to_quaternion()
            moveq(edge,base,arc,(max(.0001,out),rise,rise))
    def pose(self,t):
        f=old(t)
        for j,o in enumerate(self.starts):
            if t<24:
                p,a=body(t,j)
                s=j*2-1;u=step(t,3,20)
                c=V(p)+Euler(a).to_matrix()@V((-.103*s,0,3.156))
                # Contact, release, withdraw. The last half of the fall is the kings' own momentum.
                c.x-=s*(.158+1.013*u)
                c.z+=-.051+4.633*u
                assign(o,c,(.001,0,-s*.13),1.08)
            else:inactive(o)
        if t>=1502:
            z=spline([(1502,7.1),(1511,5.454),(1523,3.263),(1528,2.238),(1530,1.737),(1534,1.728),(1545,1.747),(1560,1.745)],t)[0]
            assign(self.index,(.051+.61*(1-step(t,1511,1530)),-.788-.504*step(t,1508,1531),z),(.015,.058,-.12), (1.162,1.162,1.13-.076*bump(t,1529,1534,1546)))
        else:inactive(self.index)
        if t>=1249 and f<1532:
            descent=step(t,1247,1269)
            approach=step(t,1256,1270)
            x,_,lift=body(t,1)[0]
            open=t01(x,.93,2.35)
            grip=1-open
            assign(self.grip,(-.041*(1-grip)+.011*lift,.0,5.6*(1-descent)+lift),(.0,.0,.013*(1-grip)),1.)
            self.grip.scale.x=1+.286*open
            self.thumb.location=(.087+.356*open,-.493*(1-approach)+.179*approach-.134*open,-.29+.463*open)
            for i,o in enumerate(self.back):
                dx=[-.843,-.27,.298,.735][i]*open
                dy=[-.215,-.09,-.166,-.361][i]*open-[.186,.151,.117,.123][i]*grip+.375*(1-approach)
                if i==3:dy-=.096*bump(t,1276,1283,1290)
                o.location=(dx,dy,.024*(i-1)*open)
        else:inactive(self.grip)
        if f>=1532:
            assign(self.table,center,center,1)
            assign(self.case,center,center,1)
            self.reprise(t)
            self.lid.rotation_euler.x=-1.928*(1-step(f,1627,1665))-.028*bump(f,1665,1668,1672)
            if t>=1468:
                h0=bump(t,1469,1474,1483)
                h1=bump(t,1484,1488,1495)
                h2=bump(t,1497,1502,1513)
                stay=step(t,1497,1502)*(1-step(t,1524,1530))
                self.lid.rotation_euler.x=-.113*h0-.088*h1-.102*h2-.108*stay
                a=.035*h0-.026*h1+.042*h2
                b=-.052*h0+.044*h1-.057*h2
                y=.032*h0-.021*h1+.018*h2
                z=2.57*abs(b)+2.25*abs(a)+.082*(h0+h2)
                assign(self.case,(.066*h0-.056*h1+.091*h2,-.08*(h0+h1+h2),z),(a,b,y))
            v=step(f,1580,1607)
            z=case_position(f)[2]
            assign(self.boxgrip,(-v*.6,-.478+.426*step(f,1543,1586)+.16*v,z-.316-.277*step(f,1544,1578)+5.23*v),(0,0,-.05*v),1)
            for i,o in enumerate(self.hold):
                # Maintain contact on the outer flanks as the pair tips into the two felt channels.
                squeeze=spline([(1532,-.102),(1548,-.102),(1552,-.096),(1558,-.105),(1566,-.147),(1572,-.188),(1576,-.256),(1580,-.331)],f)[0]
                o.location.x=(2*i-1)*(1.113*step(f,1580,1599)+squeeze-.064*i)
        else:
            inactive(self.table);inactive(self.case);inactive(self.boxgrip)
def case_position(f):
    return (0,0,.655+3.46*(1-step(f,1532,1590))+.36*bump(f,1532,1557,1590))
