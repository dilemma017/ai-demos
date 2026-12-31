def palette():
    global foil,bronze,teal,teal2,copper,gold,ink,lining,ivory,blush,lip,glint,iris,iris2,pupil,wick,wick2,wire,brass,pyro,wood,cream,coal
    foil=mat('Antique gold leaf','FFB641',.63,.32,.5)
    bronze=mat('Burnished copper','AD4527',.47,.38,.54)
    teal=mat('Peacock rag paper','08747C',0,.56,1)
    teal2=mat('Folded edge','16A19B',0,.52,1)
    copper=mat('Copper foil cone','DF5A2D',.42,.34,.65)
    gold=mat('Gilt edge','FFDB82',.44,.32,.35)
    ink=mat('Warm black','211728',0,.58)
    lining=mat('Warm kraft','C88449',0,.63,1)
    ivory=mat('Ivory eye','FFF0D0',0,.36,0,.1)
    blush=mat('Cheek printing','F18752',0,.58,.5)
    lip=mat('Gum','C15546',0,.5);cream=mat('Rice paper','FFE3A0',0,.55,.72)
    glint=glow('Sparkle','FFF6CA',3)
    iris=mat('Iris ink','341B22',0,.28)
    iris2=mat('Amber iris','B75A26',.15,.33)
    pupil=mat('Obsidian','0E0A1A',0,.32,0,.05)
    wick=mat('Twine','E5B87F',0,.8,1);wick2=mat('Twine twist','7B4434',0,.8,1)
    wire=mat('Cloth cable','1A1A29',.2,.52)
    brass=mat('Satin brass','9C5C2C',.4,.32)
    pyro=glow('Warm filament','FFAA46',16)
    wood=mat('Birch','BE7447',0,.7,1)
    coal=mat('Spent fuse','271930',0,.94)
def star(g,x,y,z,sz,theta,idx=0,n=4):
    verts=[]
    for i in range(2*n):
        a=i*pi/n;r=sz*(.34 if i%2 else 1);u=r*sin(a)
        verts.append((x+u*cos(theta),y+u*sin(theta),z+r*cos(a)))
    g.add(verts,[tuple(range(2*n))[::-1]],idx)
def printwrap(par,r,lo,hi,seed,n=52):
    rng=random.Random(seed);g=Batch()
    for i in range(n):
        a=rng.uniform(-pi,pi);z=rng.uniform(lo,hi);sz=rng.uniform(.012,.06)
        if (abs(a)<1.02 and z>.53) or .27<z<.545:continue
        star(g,(r+.006)*sin(a),-(r+.006)*cos(a),z,sz,a,i%2,5 if i%3==0 else 4)
    if g.v:g.make('Printed constellations',[gold,foil],par)
def make_eye(par,side,buddy=False):
    pivot=empty('Socket',(side*.207,-.442,1.008),par);pivot.rotation_euler.z=side*.245
    # Back rim, ivory eyeball, rotating iris stack, upper and lower rims
    scl=empty('Eye opening',parent=pivot)
    oval('Eye surround',(0,.028,0),(.222,.102,.256),ink,scl,48)
    oval('Porcelain white',(0,0,0),(.207,.123,.241),ivory,scl,48)
    look=empty('Gaze',parent=scl)
    oval('Limbal ring',(0,-.116,0),(.132,.043,.151),iris,look,40)
    oval('Iris',(0,-.128,-.005),(.119,.038,.143),iris2,look,40)
    oval('Pupil',(0,-.141,.012),(.102,.039,.127),pupil,look,40)
    oval('Window reflection',(-.043,-.18,.067),(.033,.012,.037),glint,look,20)
    oval('Pin light',(.051,-.178,-.031),.012,glint,look,16)
    for sign in [1,-1]:
        pts=[(.213*cos(i*pi/12),-.032-.012*sin(i*pi/12),sign*.236*sin(i*pi/12)) for i in range(13)]
        path('Lid',pts,.017 if sign==1 else .011,ink,scl,False,[.5+sin(i*pi/12)*.62 for i in range(13)])
    crease=path('Shut tight',[(-.19,-.038,.052*side),(0,-.079,-.012),(.18,-.034,-.047*side)],.022,ink,pivot,True,[.35,1,.35])
    brow=path('Brow',[(side*x,-.025,z) for x,z in [(-.129,.0),(-.08,.026),(.057,.013),(.157,-.025)]],.027,ink,pivot,True,[.46,1,.8,.14])
    brow.location=(0,.004,.293)
    return NS(anchor=pivot,scl=scl,look=look,shut=crease,brow=brow,s=side)
def gaze(eye,x,y,op,stress=1,converge=.0):
    eye.scl.scale.z=max(.001,op);eye.scl.scale.x=.9+.1*op
    eye.scl.location.y=.16*(1-smooth(.03,.24,op))
    eye.shut.scale=(1,1,1) if op<.15 else (.001,)*3
    eye.look.rotation_euler=(rad(-y*14),0,rad(x*18-eye.s*(17+converge*15)))
    eye.look.location=(.024*x,.013+.012*(x*x+y*y),.04*y)
    eye.brow.location.z=.248+stress*.026-(1-op)*.16
    eye.brow.rotation_euler.y=eye.s*rad(-9+46*stress)
def fin(par,s,bright,dark):
    o=empty('Fin fold',(s*.411,-.04,.542),par)
    verts=[(0,-.045,.036),(.289,-.21,-.243),(.331,-.287,-.523),(.029,-.189,-.443),(.143,-.302,-.336)]
    verts=[(s*x,y,z) for x,y,z in verts]
    ff=[(0,1,4),(1,2,4),(2,3,4),(3,0,4)]
    if s==1:ff=[f[::-1] for f in ff]
    f=mesh('Fluted cardstock',verts,ff,[bright,dark,bronze],o,ids=[0,0,2,1])
    sol=f.modifiers.new('Two ply','SOLIDIFY');sol.thickness=.025
    b=f.modifiers.new('Soft crease','BEVEL');b.width=.009;b.segments=2
    path('Fin gilt',[verts[j] for j in (0,1,2,3)],.012,foil,o,False)
    return o
def make_fuse(par):
    o=empty('Braid',(.44,-.106,.565),par)
    tip=empty('Charred end',(.33,-.224,.366),o)
    def pt(t):
        return Vector((.33*t+.065*sin(pi*t),-.224*t,.366*t-.135*sin(t*tau*.84)+.135*sin(tau*.84)*t))
    for j in range(3):
        points=[]
        for i in range(95):
            t=i/94;a=t*tau*5+j*tau/3;norm=Vector((0,1,0));tang=(pt(t+.001)-pt(t-.001)).normalized()
            b=tang.cross(norm).normalized()
            points.append(pt(t)+.018*(b*cos(a)+tang.cross(b)*sin(a)))
        path('Braided thread',points,.020,[wick,wick2,wick][j],o,False)
    oval('Knot',(0,0,0),(.04,.04,.05),coal,tip,16)
    for j in range(7):
        a=tau*j/7;path('Fray',[(0,0,0),(.025*cos(a),.018*sin(a),.03),(.052*cos(a),.038*sin(a),.065+.017*cos(3*a))],.005,wick if j%2 else coal,tip,True,[1,1,.12])
    return o,tip
def make_rocket(i,x,y,size,body,cap,angle):
    hero=(i==0)
    base=empty('Pip' if hero else 'Mate %s'%i,(x,y,0));base.scale=(size,)*3
    par=empty('Roll',parent=base);par.rotation_euler.z=angle
    tube=lathe('Hand rolled tube',[(.001,.109),(.463,.109),(.489,.118),(.497,.132),(.498,.171),(.496,1.353),(.49,1.408),(.01,1.41)],body,par,n=88)
    band('Underlay',.116,.065,.51,bronze,par);band('Bottom foil',.152,.036,.516,foil,par)
    band('Rolled rim',1.334,.056,.509,lining,par);band('Brim gilding',1.361,.042,.521,gold,par)
    band('Stripe',.329,.145,.505,foil,par)
    for z in (.292,.497):band('Fine rule',z,.012,.5,gold,par)
    # A dotted running stitch at the bottom of the label
    dots=Batch()
    for j in range(49):
        a=tau*j/49
        dots.quad([(.507*sin(a+u),-.507*cos(a+u),.346+z) for u,z in [(-.034,0),(.034,0),(.034,.009),(-.034,.009)]])
    dots.make('Label dots',bronze,par)
    printwrap(par,.496,.19,1.305,531+i,95)
    cone=empty('Crooked cap',(0,0,1.392),par);cone.rotation_euler.y=rad(-6 if hero else 1)
    lathe('Curled cone',[(.008,.029),(.574,-.014),(.619,-.017),(.63,.0),(.623,.017),(.557,.106),(.132,.67,-.025),(.049,.769,-.052),(.017,.782,-.057),(.001,.782,-.057)],cap,cone,n=96)
    band('Copper lip',-.016,.028,.634,bronze,cone)
    band('Polished edge',.009,.013,.629,gold,cone)
    lathe('Cone pinstripe',[(.572,.092),(.561,.108)],foil,cone)
    lathe('Tall stripe',[(.191,.597,-.022),(.163,.632,-.023)],foil,cone)
    lathe('Cone tip',[(.093,.719,-.038),(.051,.774,-.05),(.009,.796,-.058)],gold,cone)
    path('Fold line',[(.619*sin(-1.04),-.619*cos(-1.04),.022),(.337*sin(-1.04)-.01,-.337*cos(-1.04),.402),(-.034,-.035,.752)],.006,bronze,cone)
    g=Batch()
    for j in range(15):
        a=(j-7)*tau/15;z=.273+(.099 if j%2==0 else 0)
        r=.563-(z-.106)*.754
        star(g,r*sin(a)-z*.035,-r*cos(a),z,.073 if j%2 else .036,a,0,4)
        g.v=[(x-.754*(zz-z)*sin(a),y+.754*(zz-z)*cos(a),zz) if l>=len(g.v)-8 else (x,y,zz) for l,(x,y,zz) in enumerate(g.v)]
    g.make('Star foil',gold,cone)
    eyes=[make_eye(par,s,not hero) for s in (-1,1)]
    for s in (-1,1):
        for j,(a,z) in enumerate([(.86,.738),(.97,.766),(1.025,.698)]):
            a*=s
            spot=oval('Freckle',(.496*sin(a),-.496*cos(a),z),(.025-j*.004,.007,.02-j*.003),blush,par,16)
            spot.rotation_euler.z=a
    mouth=empty('Breath',(0,-.498,.656),par)
    oval('Little O',(0,0,0),(.063,.021,.057),ink,mouth)
    oval('Tongue',(0,-.017,-.03),(.035,.007,.015),lip,mouth,20)
    smile=path('Grin',[(x,-.503+x*x,.66+1.9*x*x) for x in (-.14,-.098,0,.098,.14)],.017,ink,par,True,[.3,.98,1,.98,.3])
    frown=path('Worry',[(x,-.503+x*x,.678-1.6*x*x) for x in (-.091,-.068,0,.068,.091)],.016,ink,par,True,[.38,.98,1,.98,.38])
    fins=[fin(par,s,teal2 if hero else cap,body) for s in (-1,1)]
    tab=empty('Loose corner',(.286,-.417,.329),par);tab.rotation_euler.z=.605
    verts=[]
    for q in range(13):
        t=q/12
        for h in (0,.145):verts.append((.181*t,-.101*t**2+.005*t,h+.05*t**3))
    flap=mesh('Curl',verts,[(j,j+2,j+3,j+1) for j in range(0,24,2)],foil,tab,smoothFaces=True)
    flap.modifiers.new('Foil thickness','SOLIDIFY').thickness=.004
    fuse,tip=make_fuse(par)
    o=NS(base=base,par=par,eyes=eyes,hat=cone,mouth=mouth,frown=frown,smile=smile,fins=fins,tab=tab,fuse=fuse,tip=tip,x=x,y=y,angle=angle)
    expression(o,0 if hero else 1)
    for e in eyes:gaze(e,0,.88,.84,.04)
    return o
def expression(o,smile,oh=0):
    o.smile.scale=(1,)*3 if smile else (.001,)*3
    o.frown.scale=(1,)*3 if not smile and not oh else (.001,)*3
    o.mouth.scale=(.7+oh*.3,1,oh) if oh else (.001,)*3
