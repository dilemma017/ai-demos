from core import *
from kings import ring
center=(0,0,0)
broken=[]
spare=[]
def splitlayer(m,whole,parts,name,bevel,segments):
    # Clip each individual inlay and each layer of the rail, in board coordinates.
    # Shared fracture samples on the exposed diagonal preserve the two mating edges.
    m.finish(name,whole,bevel=bevel,segments=segments,weighted=True)
    for k,side in enumerate((-1,1)):
        shell=Mesh()
        for i in range(len(m.v)//8):
            low=m.v[8*i][2];high=m.v[8*i+4][2]
            mat=m.surfaces[m.ids[6*i]]
            poly=m.v[8*i:8*i+4]
            pts=[]
            for a,b in zip(poly,poly[1:]+poly[:1]):
                da,db=side*(a[0]-a[1]),side*(b[0]-b[1])
                if da>=-.00001:pts.append((a[0],a[1]))
                if da*db<0 and abs(db)>.00001 and abs(da)>.00001:
                    t=da/(da-db);pts.append((lerp(a[0],b[0],t),lerp(a[1],b[1],t)))
            if len(pts)<3:continue
            outline=[]
            for a,b in zip(pts,pts[1:]+pts[:1]):
                outline.append(a)
                if abs(a[0]-a[1])<.0001 and abs(b[0]-b[1])<.0001 and abs(a[0]-b[0])>.31:
                    steps=1+int(abs(a[0]-b[0])*10)
                    for j in range(1,steps):
                        y=lerp(a[0],b[0],j/steps)
                        off=(sin(y*14.23)*.028+sin(y*51.5)*.021+cos(y*8.331)*.027)*min(1,min(j,steps-j)*.55)
                        outline.append((y+off,y-off))
            n=len(outline)
            faces=chunks(n,2)+[tuple(reversed(range(n))),tuple(range(n,n*2))]
            shell.geo(mat,[(x,y,h) for h in (low,high) for x,y in outline],faces)
        shell.finish('Broken '+name,parts[k],bevel=bevel,segments=segments,weighted=True)
def posefloor(f):
    whole,L,R=broken
    if f<1200 or f>=1318:
        assign(whole,center,center,1.)
        inactive(L);inactive(R)
    else:
        inactive(whole)
        for q,sign in ((L,-1),(R,1)):
            a=sign*gap(where(f))/sqrt(2)
            assign(q,(a,-a,0),center,1.)
def hideextra():
    for o in spare:inactive(o)
def board(fine):
    parent=empty('Inlaid battlefield',e=(0,0,pi/4))
    whole=empty('Unbroken',parent)
    parts=[empty('Torn edge '+k,parent) for k in ('white','black')]
    broken[:]=[whole,*parts]
    m=Mesh();sq=1.8
    for i in range(8):
        for j in range(8):
            c=((i-3.5)*sq,(j-3.5)*sq,-.049)
            m.box(['blackTile','whiteTile'][(i+j)%2],c,(sq-.006,sq-.006,.098))
    splitlayer(m,whole,parts,'Sixty-four slabs',.012,3)
    b=Mesh().box('walnut', (0,0,-.372),(15.61,15.61,.62)).box('bronze',(0,0,-.509),(15.68,15.68,.041))
    b.box('walnut',(0,0,-.713),(15.73,15.73,.19))
    for k in range(4):
        a=k*pi/2
        for y,w,h,top,ma in [(7.211,.022,.09,-.004,'gold'),(7.50,.553,.20,-.009,'walnut'),(7.74,.026,.057,-.004,'gold'),(7.81,.079,.081,-.019,'bronze'),(7.35,.043,.115,-.004,'rose')]:
            b.box(ma,(-sin(a)*y,cos(a)*y,top-h/2),(2*y+w,w,h),(0,0,a))
        for i in range(8):
            x=(i-3.5)*sq
            b.box('brass',(cos(a)*x-sin(a)*7.52,sin(a)*x+cos(a)*7.52,-.012),(.087,.087,.015),(0,0,a+pi/4))
    splitlayer(b,whole,parts,'Laminated walnut rail',.017,2)
    for k,sign in enumerate((-1,1)):
        m=Mesh();rng=random.Random(427+k)
        for i in range(270 if fine else 93):
            v=rng.uniform(-7.77,7.77)
            u=rng.uniform(-.041,.039)*sign
            m.diamond(rng.choice(['bronze','cutB','cutW','walnut','walnut','grit']),(v+u,v-u,rng.uniform(-.20,-.041)),rng.uniform(.016,.14),rng.uniform(.018,.119),rng.random()*tau)
        for j in range(28):
            v=rng.uniform(-7.05,7.05)
            line=[(v,v,.0)]
            for i in range(4):
                t=rng.uniform(.032,.137)
                line.append((line[-1][0]+sign*t,line[-1][1]+rng.uniform(-.126,.113)-sign*t*.51,.002))
            m.tube('fissure' if j%4==0 else 'coal',line,[.014,.011,.008,.004,.001],5)
        m.finish('Fracture debris',parts[k])
    Mesh().box('wood',(0,0,-1.08),(98,73,.53)).finish('Table top',parent)
    backdrop=Mesh()
    for i in range(26):
        a=i*tau/26
        backdrop.box('room',pol(53,a,9),(3.3,3.8,46),(0,0,a))
        backdrop.box('coal',pol(55,a,9),(2,13.43,46),(0,0,a))
    backdrop.finish('Faded paneling',parent)
    if fine:
        # Gaps down the main movement lanes. Chipped grit collects in the seams.
        rng=random.Random(274)
        grit=[Mesh(),Mesh()]
        dust=Mesh()
        for i in range(1600):
            x,y=rng.uniform(-7.17,7.17),rng.uniform(-7.17,7.17)
            if i%2==0:x=round(x/sq)*sq+rng.gauss(0,.034)
            if i%4==0:y=round(y/sq)*sq+rng.gauss(0,.041)
            r=.004+rng.random()**5*.048
            dust=grit[int(x>y)]
            dust.diamond(rng.choice(['bronze','grit','cutW','cutB','chalk']),(x,y,.0),r,r*rng.uniform(.18,.95),rng.random()*pi)
        for idx,u in enumerate(grit):
            u.finish('Grit in the joints',parts[idx])
            u.finish('Grit in the joints',whole)
    return parent
foot=[(.28,-.67),(.339,-.655),(.385,-.631),(.392,-.602),(.39,-.56),(.359,-.532),(.346,-.51),(.347,-.473),(.33,-.44),(.282,-.41),(.291,-.382),(.301,-.36),(.30,-.346),(.286,-.33),(.248,-.31),(.217,-.273)]
def horse(m,k,fine):
    # A carved chess knight. Both the flowing neck and the angular muzzle have closed cross sections.
    n=44 if fine else 18
    def loft(mat,sections):
        v=[]
        for c,r,w,theta in sections:
            X=V((cos(theta),0,sin(theta)))*r
            Y=V((0,w,0))
            v.extend(V(c)+X*cos(tau*j/n)+Y*sin(tau*j/n) for j in range(n))
        top=len(v)-n
        m.geo(mat,v,chunks(n,len(sections)),True)
        m.geo(mat,v[:n]+v[-n:],[tuple(reversed(range(n))),tuple(range(n,n*2))])
    neck=[(-.292,-.280,.259,.224),(-.231,-.298,.241,.205),(-.128,-.273,.201,.18),(.007,-.234,.163,.161),
      (.149,-.207,.083,.15),(.284,-.165,.046,.128),(.396,-.155,.111,.139),(.518,-.137,.202,.149),
      (.584,-.120,.182,.148),(.655,-.081,.167,.123),(.694,-.052,.124,.092),(.719,-.012,.079,.046),(.728,.03,.044,.008)]
    loft(k,[(((a+b)*.5,0,z),(b-a)*.5,w,0.) for z,a,b,w in neck])
    face=[(.033,.567,.115,.134),(.109,.524,.164,.149),(.153,.475,.163,.142),(.2,.438,.137,.129),
          (.255,.392,.113,.111),(.31,.345,.098,.101),(.345,.317,.103,.112),(.381,.286,.103,.107),
          (.402,.265,.085,.092),(.414,.251,.058,.068),(.423,.241,.029,.045)]
    loft(k,[((x,0,z),r,w,.821) for x,z,r,w in face[::-1]])
    m.tube('bronze',[(-.283,0,-.153),(-.239,0,.087),(-.206,0,.314),(-.15,0,.517),(-.115,0,.659)],[.049,.058,.06,.052,.041],10)
    # Alternating leaf-like locks along the profile, cut from the same block.
    for i in range(7):
        x=-.284+.157*i/6;z=-.078+.104*i
        w=.088-.005*i
        loft(k,[((x-.063,0,z-.026),.008,.012,0.),((x-.023,0,z+.022),.059,w*.82,0.),
               ((x+.019,0,z+.091),.066,w,0.),((x+.05,0,z+.14),.036,w*.61,0.),((x+.083,0,z+.169),.008,.019,0.)])
        if fine:
            for a in (-1,1):
                m.tube('gold',[(x-.065,a*w*.28,z-.019),(x-.035,a*w*.85,z+.037),(x+.019,a*w,z+.088),(x+.083,a*w*.33,z+.142)],[.002,.007,.006,.003],6)
    for s in (-1,1):
        loft(k,[((-.016,s*.064,.594),.082,.041,.09),((-.026,s*.078,.662),.073,.048,.22),
            ((-.059,s*.093,.733),.039,.028,.11),((-.096,s*.106,.792),.006,.007,.14)])
        m.tube('bronze',[(-.091,.108*s,.787),(-.043,.125*s,.714),(.011,.118*s,.662)],[.003,.009,.006],6)
        m.oval(k,(.074,.095*s,.441),(.13,.065,.132),16,10,(.11*s,-.41,0))
        m.oval('gold',(.173,.135*s,.523),(.037,.022,.031),13,8,(0,.27,0))
        m.oval('onyx',(.18,.151*s,.525),(.024,.012,.02),10,7)
        m.oval('onyx',(.398,.098*s,.322),(.026,.015,.017),10,7,(0,.44,0))
        m.tube('gold',[(.261,.067*s,.245),(.308,.113*s,.313),(.385,.053*s,.397),(.375,0,.414)],[.009,.014,.014,.009],8)
        m.tube('bronze',[(-.073,.136*s,.543),(-.017,.157*s,.433),(.12,.154*s,.373),(.296,.112*s,.291)],[.012,.013,.013,.011],7)
        if fine:
            m.tube(k,[(.117,.14*s,.547),(.169,.146*s,.568),(.23,.115*s,.53)],[.014,.024,.007],8)
            m.tube('gold',[(.293+.033*cos(i*tau/15),.12*s,.289+.033*sin(i*tau/15)) for i in range(16)],.0068,6)
            m.tube('gold',[(-.151,s*.112,-.119),(-.123,s*.16,.011),(-.081,s*.151,.128),(-.073,s*.133,.24),(-.048,s*.143,.394)],[.003,.011,.008,.006,.002],6)
def man(kind,j,fine,split=0):
    m=Mesh();k=('alabaster','onyx')[j];n=36 if fine else 18
    if split<1:
        m.revolve(k,foot,n)
        ring(m,'gold',.364,-.53,-.497,n)
        m.torus('bronze',.301,-.353,.012,n,6)
    if kind=='N':horse(m,k,fine);return m
    if kind=='R':
        if split<=0:m.revolve(k,[(.216,-.279),(.24,-.20),(.246,-.05),(.257,0)],n)
        if split>=0:
            m.revolve(k,[(.257,0),(.251,.116),(.268,.247),(.331,.293),(.37,.354),(.37,.41),(.362,.441)],n)
            ring(m,'gold',.361,.304,.339,n)
            for i in range(6):
                a=tau*i/6
                m.box(k,pol(.278,a,.512),(.159,.211,.21),(0,0,a))
                m.box('darkgold',pol(.28,a,.622),(.15,.202,.014),(0,0,a))
        if split:m.revolve(('cutW','cutB')[j],[(.253,-.003),(.253,.002)],n)
    elif kind=='B':
        if split<=0:m.revolve(k,[(.216,-.276),(.188,-.181),(.143,-.016),(.14,.099)],n)
        if split>=0:
            m.revolve(k,[(.14,.097),(.153,.228),(.253,.244),(.276,.266),(.276,.309),(.241,.33),(.159,.352),(.128,.41)],n)
            ring(m,'gold',.278,.293,.311,n)
            m.revolve(k,[(.108,.37),(.193,.433),(.231,.562),(.219,.67),(.167,.799),(.063,.942),(.016,1.0)],n)
            m.oval('gold',(0,0,1.026),(.064,.064,.076),n//2,8)
            # Diagonal mitre inlay
            for sign in (-1,1):
                m.tube('bronze',[(.149,sign*.15,.588),(.035,sign*.203,.689),(-.083,sign*.145,.811),(-.123,sign*.046,.864)],.016,6)
    elif kind=='Q':
        m.revolve(k,[(.216,-.276),(.15,.128),(.154,.43),(.289,.475),(.279,.499),(.208,.562),(.24,.631),(.334,.804),(.279,.842),(.133,.905),(.047,.934)],n)
        ring(m,'gold',.292,.48,.501,n)
        for i in range(8):
            m.oval('gold',pol(.32,i*tau/8,.873),(.052,)*3,8,6)
        m.oval(k,(0,0,.958),(.109,.109,.106),14,9)
    else:
        m.revolve(k,[(.221,-.29),(.171,-.23),(.136,-.066),(.147,.049),(.247,.081),(.264,.114),(.257,.143),(.179,.171),(.12,.214)],n)
        ring(m,'gold',.265,.122,.147,n)
        m.oval(k,(0,0,.412),(.281,.281,.281),n,max(n//2,9))
    return m
def jump(f,x,y,id,a=0):
    r=sqrt(x*x+y*y)
    launch=180+3.94*r
    fall=267+(id*17+2)%22
    t=t01(f,launch,fall)
    v=(1.03+((id*31+29)%23)*.067)*4*t*(1-t)
    k=(1-t)*t*(2.61+fastnoise(id+30)*3.2)*(-1 if id%2 else 1)
    if f>fall:
        t2=t01(f,fall,fall+16)
        v=.69*t2*(1-t2)+.18*bump(f,fall+16,fall+20,fall+26)
        k=-.31*bump(f,fall,fall+6,fall+16)
    return t,k,v
def build_army(fine):
    roots=[];templates={};rng=random.Random(890)
    # Authored clusters. A clean central corridor is reserved for the charge.
    layout=[(-5.28,-2.83,'N',0,.19),(-.74,-3.78,'P',1,-.28),(2.07,-3.56,'B',1,1.11),
        (4.07,-3.085,'Q',0,-.63),(-.63,-4.74,'P',0,2.4),(3.43,-5.45,'P',1,.87),(-2.235,-3.17,'R',1,.838),
        (4.72,-3.83,'P',1,.35),(-7.06,-1.598,'P',0,1.33),(-2.01,-5.75,'B',0,2.81),(.31,-6.61,'P',0,.43),
        (5.79,-2.92,'P',1,-.03),(7.22,1.94,'P',0,1.14),
        (-3.87,2.344,'Q',1,.21),(-2.33,3.773,'P',0,2.05),(-1.24,3.823,'P',1,-.66),(1.42,3.13,'N',0,.21),
        (3.88,3.54,'B',1,1.31),(-4.83,3.54,'N',1,2.08),(-6.51,1.50,'P',1,.68),(-1.64,5.173,'P',0,-1.12),
        (4.72,.167,'R',0,.187),(3.34,5.38,'P',0,2.69),(-1.23,6.42,'P',1,-.39),(5.878,2.65,'P',1,-1.73),(5.44,3.77,'P',0,.64)]
    for i,(x,y,kind,j,h) in enumerate(layout):
        key=kind,j
        scale={'Q':1.32,'N':1.19,'R':1.15,'P':.9,'B':1.13}[kind]*rng.uniform(.96,1.04)
        if key in templates:o=clone(templates[key],'Fallen '+kind,center)
        else:
            o=man(kind,j,fine).finish('Fallen '+kind,bevel=.017 if fine and kind in ('N','R') else 0)
            templates[key]=o
        roots.append((o,x,y,h,scale,kind))
    props=[]
    for i,(kind,side) in enumerate([('R',1),('R',0),('B',0),('N',1)]):
        pivot=empty('Moving '+kind)
        children=[]
        for k in ([0] if kind=='N' else [-1,1]):
            children.append(man(kind,side,fine,k).finish('Hero '+kind,pivot,bevel=.014 if fine and kind in ('N','R') else 0))
        props.append((pivot,children))
    spare[:]=[man('R',0,fine,i).finish('Buckler in pieces',bevel=.013 if fine else 0) for i in (-1,1)]
    return roots,props
def prop_base(i):
    return [(.715,-.68,pi/2,0),(-.715,.808,pi/2,0),(.193,2.183,-pi/2,.08),(2.707,-2.578,pi/2,-.18)][i]
def prop_pose(f,i):
    x,y,a,h=prop_base(i)
    ix,iy=[(1.49,-1.754),(-1.53,1.746),(.217,1.451),(.127,-2.373)][i]
    t,k,z=jump(f,ix,iy,28+i)
    size=[1.09,1.09,1.03,1.17][i]
    loc=V((lerp(ix,x,sm(t)),lerp(iy,y,sm(t)),size*.392+z))
    rot=V((a+k,.0,h+1.23*k))
    if i<2:rot.y=-pi/2
    # In the rook shots pitch about x to lie along y. Rotate around the cylinder only.
    if i==0:rot=V((pi*.5+k+.02,.0,k*.81+.532))
    if i==1:rot=V((-pi*.5+k-.02,.0,k*.81+.32))
    if i==2:
        rot=V((.0,a+k-.12,h+k*.45));loc.z-=.066
        if f>544:
            h0=t01(f,544,607)
            loc=V((.193-.113*sm(h0),lerp(2.183,-.01,sm(h0)),.344+.68*h0*(1-h0)))
            rot=V((tau*h0,-pi/2+.102*(1-h0),.09+.61*sin(h0*pi)))
        if f>=642:
            u=t01(f,660,720);c=step(f,642,660)
            loc=V((.08+.83*c-1.446*u,-.01-.18*c-.207*u+.31*bump(f,683,711,719),.342+.682*c+.795*u+.332*bump(f,642,654,660)+1.438*u*(1-u)))
            rot=V((.0,-pi*.5-.12+.27*c-.353*u,.09+.024*u+.25*bump(f,711,716,720)))
    if i==3:
        loc.z-=.139;rot.x+=.198
        if f>=721:
            u=t01(f,750,820)
            loc=V((2.707-2.167*step(f,721,750)-6.04*u,lerp(-2.578,-.406,step(f,721,750))-.21*u-1.87*u*u,.31-.089*step(f,799,820)+.196*step(f,740,750)+11.683*u*(1-u)+.266*bump(f,721,738,750)))
            rot=V((1.765*(1-step(f,749,774))+1.631*step(f,792,819),u*tau-.96*sin(pi*u),-.18+.41*u))
    return loc,rot,size
import numpy as np
@lru_cache(None)
def solid(o):
    v=np.empty(len(o.data.vertices)*3,np.float32)
    o.data.vertices.foreach_get('co',v)
    return v.reshape(-1,3)
def support(o,rot):
    return float(-np.min(solid(o)@np.array(rot[2],np.float32)))
@lru_cache(1024)
def rest(o,rad):
    return support(o,Euler((rad,0,0)).to_matrix())
def regular(f,fixed,props):
    for i,(o,x,y,h,s,kind) in enumerate(fixed):
        t,k,v=jump(f,x,y,i)
        disp=.29*t
        # The lighter head rests on the board with its base.
        r={'P':.109,'B':.134,'N':.222,'Q':.008,'R':.02}[kind]
        z=.001+s*max(rest(o,pi/2+r)+v/s,rest(o,pi/2+r+k))
        assign(o,(x+disp*sin(h),y-disp*cos(h),z),(pi/2+r+k,0,h-.19*sm(t)+k*.41),s)
    for i,(root,ch) in enumerate(props):
        cut=[510,540,720,1800][i]
        p,e,q=prop_pose(min(f,cut),i)
        R=Euler(e).to_matrix()
        floor=.001+max(support(o,R) for o in ch)*q
        if i<2 and f>=320:p.z=floor
        else:p.z=max(floor,p.z)
        assign(root,p,e,q)
        for j,u in enumerate(ch):
            if f<=cut:
                assign(u,(0,0,0),(0,0,0),1.)
                continue
            t=t01(f,cut,cut+54+8*j);side=1 if j else -1
            g=1-(1-t)**1.4
            v=Euler(e).to_matrix().transposed()
            # Each half leaves the blade on a distinct ballistic arc.
            end=V(((1-i*2)*(1.43+j*.84) if i<2 else (-1.22 if j else 1.41),side*(-1 if i==0 else 1)*(2.11+i*.32),.399*q-p.z))
            final_rot=Euler((side*tau,side*pi,side*.79)).to_matrix()
            end.z=.001+q*support(u,R@final_rot)-p.z
            drift=g*.74+step(t,0,.24)*.26
            if i==0:
                if j==0:end.x=-.76;end.y=5.09
                else:end.x=3.375;end.y=-3.953
            if i==1:
                if j==0:end.x=.68;end.y=-3.47
            if i==2:
                drift=g*.57+step(t,0,.132)*.43
                end.y=side*(3.52 if j else 2.76)
                if j:end.x+=1.17
            spin=step(t,.055,.994)
            angles=(side*tau*spin,spin*side*pi,side*spin*.79)
            delta=end*drift+V((0,0,(3.81+1.71*j+(2.36 if i==0 else .0))*t*(1-t)))
            delta.z=max(delta.z,.001+q*support(u,R@Euler(angles).to_matrix())-p.z)
            assign(u,v@delta/q,angles,1.)
# Following the two square directions (-x,-y) then (-x,+y) makes a physical knight's move.
def horse_pose(f):
    v=1.8/sqrt(2)
    if f<=405:
        u=t01(f,360,405)
        p=V((.54-2*v*u,-.406-2*v*u,lerp(.506,1.626,u)+10.12*u*(1-u)))
        e=(1.765*(1-step(u,0,.373)),tau*u-.46*sin(pi*u),-.18+.445*u)
    elif f<=435:
        u=t01(f,405,435)
        p=V((.54-v*(2+u),-.406-v*(2-u),lerp(1.626,1.69,u)+1.97*u*(1-u)))
        e=(.23*step(u,0,.41),tau+.623*u, .265+pi*.51*u)
    else:
        u=t01(f,435,477);d=1-(1-u)**1.48
        p=V((.54-3*v+.426*d,-.406-v-3.05*d,1.69*(1-u)+.337*u+2.82*u*(1-u)))
        e=(.23+1.566*u,tau+.623+u*5.66, .265+pi*.51+u*2.345)
    return p,Euler(e)
def set_army(f,fixed,props):
    posefloor(f)
    # The pressure wave has its own travel time. The armour need not wait for the pawns to land.
    g=old(f)
    if 75<=f<149:g=180+(f-75)*1.71
    if 149<=f<179:g=306.54+(f-149)*(494-306.54)/30
    regular(g,fixed,props)
    # Extra lift on the front rank clears the silhouette as the armour unfolds.
    if 75<=f<149 and not globals().get('lens_test',False):
        for i,k in {2:1.12,6:1.36,9:1.032,10:1.235}.items():
            o,x,y,*_=fixed[i]
            u=jump(g,x,y,i)[0]
            o.location.z+=k*4*u*(1-u)
        u=jump(g,.127,-2.373,31)[0]
        props[3][0].location.x+=.962*4*u*(1-u)
    # Leave both points legible. The same concussion throws these pieces into the chase layout.
    if f<144:
        for i,dx,dy in [(2,-.55,-.25),(3,.80,-.98),(7,1.138,-.59),(21,1.44,.41)]:
            o,x,y,h,s,j=fixed[i]
            u=jump(g,x,y,i)[0]
            o.location.x+=dx*(1-sm(u))
            o.location.y+=dy*(1-sm(u))
    for o in spare:inactive(o)
    dr=gap(where(f))
    o,x,y,h,s,kind=fixed[4]
    if 86<f<=133:
        from camera import lens
        cam,q,m,d=lens(124)
        # One physical pawn flies all the way to the front element.
        target=cam+q@V((.057,-.033,-.508))
        u=(f-86)/38
        p=V((lerp(x,target.x,u),lerp(y,target.y,u),lerp(.34,target.z,u)+7.15*u*(1-u)))
        assign(o,p,(pi*.5+u*5.97,1.35*u,h+3.99*u),s)
    elif f>133:inactive(o)
    if f>405:
        o,x,y,h,s,_=fixed[6]
        v=t01(f,405,430);t=1-(1-v)**1.68
        e=Euler((pi*.5+.02,.0,h-.19-.93*t));e.rotate_axis('Z',t*1.78)
        p=o.location.copy()
        p.x+=.353*t;p.y-=.733*t;p.z=.001+s*support(o,e.to_matrix())+.86*v*(1-v)
        assign(o,p,e,s)
    if f>=360:
        o,ch=props[3]
        p,e=horse_pose(f)
        p.z=max(p.z,.001+1.17*support(ch[0],e.to_matrix()))
        assign(o,p,e,1.17)
    if f>530:
        o,x,y,h,s,_=fixed[21]
        x,y,a=spline([(530,4.774,-.118,-.003),(550,4.728,-.108,-.009),(555,4.618,-.083,-.029),
            (557,4.626,-.083,-.026),(571,5.087,-.070,.128),(587,5.409,-.016,.087),(600,5.484,-.018,.04)],f)
        e=Euler((pi/2+.02,0,a))
        e.rotate_axis('Z',(4.774-x)/.43)
        p=V((x,y,.001+s*support(o,e.to_matrix())+.087*bump(f,555,560,567)))
        if f<=600:assign(o,p,e,s)
        else:
            inactive(o)
            for i,half in enumerate(spare):
                sign=i*2-1;u=t01(f,600,630+i*7)
                t=1-(1-u)**1.71
                r=e.copy();r.rotate_axis('X',u*pi*sign);r.rotate_axis('Z',u*2.61)
                dest=V((5.534-i*.91,-sign*3.51,.001+s*support(half,r.to_matrix())))
                q=p.lerp(dest,t);q.z=max(q.z+4.22*u*(1-u),.001+s*support(half,r.to_matrix()))
                assign(half,q,r,s)
    if dr>0:
        for obj in [o for o,*_ in fixed]+[props[3][0],*spare]:
            obj.location.x+=copysign(dr,obj.location.x)
        for root,children in props[:3]:
            R=root.rotation_euler.to_matrix()
            for u in children:
                p=(R@u.location)*root.scale.x+root.location
                u.location+=R.transposed()@V((copysign(dr,p.x)/root.scale.x,0,0))
