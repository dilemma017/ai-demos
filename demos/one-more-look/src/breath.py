# A single close-up. The fuse and the mouth never leave the frame.
if 'pose_bottle' not in globals():include('launch')
include('lids')
def build_breath():
    global cheeks,coals
    build_lids()
    cheeks=[]
    # Circular patches on the same rough paper cylinder. Bow them out on the inhale.
    for sign in (-1,1):
        vv=[];ff=[];data=[]
        for j in range(17):
            v=2*j/16-1
            for i in range(23):
                u=2*i/22-1
                a=sign*(.469+.426*u);z=.66+.162*v
                amt=max(0,1-v*v-u*u)
                radius=.481+.014*amt
                data.append((a,z,radius,amt**1.5))
                vv.append((sin(a)*radius,-cos(a)*radius,z))
                ix=23*j+i
                if i*j:
                    face=(ix-24,ix-23,ix,ix-1)
                    ff.append(face if sign==1 else face[::-1])
        cheek=mesh('Paper fills with air',vv,ff,teal,p.par,smoothFaces=True)
        cheek.shape_key_add(name='Rest')
        full=cheek.shape_key_add(name='Breath')
        for q,(a,z,r,v) in zip(full.data,data):
            radius=r+.082*v;q.co=(sin(a)*radius,-cos(a)*radius,z)
        cheeks.append(full)
    coals=glow('Kindling','E14209',.17)
    fxM.append(coals)
def flame(g,t,tip,power,bend):
    # Three nested, wind-bent surfaces. The tip follows the preceding motion.
    if power<=.002:return
    rootpt=tip+Vector((0,-.014,.016))
    rng=random.Random(384)
    length=(.217+.033*tw(t,36))*power
    def line(u):
        z=length*u*(1-.793*bend)-u*u*.034*bend
        return rootpt+Vector((length*(.23*u+.13*u*u*sin(t*49-4*u)+1.4*bend*u**1.5),-.017*u,z))
    for j in range(3):
        m=[11,2,12][j]
        end=(1,.76,.53)[j]
        last=None
        for i in range(16):
            u=i/15
            pos=line(u*end);pos.y-=j*.019
            rr=((.53+.47*sin(pi*u**.49))*(1-u**2))*(.054-j*.011)*power*(1-.25*bend)
            axis=Vector((cos(bend*1.05),0,-sin(bend*1.05)))
            points=[pos+axis*(cos(.125*tau*a)*rr)+Vector((0,sin(.125*tau*a)*rr*.63,0)) for a in range(8)]
            if last:
                for a in range(8):g.quad([last[a-1],last[a],points[a],points[a-1]],m)
            last=points
    emberhead(g,tip+Vector((0,-.033,.026)),.032*power,4)
    for i in range(76):
        life=rng.uniform(.135,.43)
        u=(rng.random()+t/life)%1
        a=rng.uniform(-1.0,1)
        v=Vector((rng.uniform(-.13,.97)+1.19*bend,a*.47,rng.uniform(-.09,1.37)*(1-.73*bend)))*power
        c=3 if u<.24 else 2 if u<.46 else 1 if u<.73 else 0
        streamer(g,rootpt,v,u,rng.uniform(.028,.073),rng.uniform(.0028,.0095)*(1-u*.77)*power,c,.72*power)
    fxlight.location=tip+Vector((.037,-.143,.106))
    fxlight.data.energy=(8.6+1.94*tw(t,51))*power
    fxhit.location=tip+Vector((-.006,-.066,.062));fxhit.data.energy=1.5*power
    for i in range(9):
        u=(i/9+t*1.95)%1
        shift=Vector((.14*u+.026*sin(i+6*t)+.47*u*bend,.015*u,.51*u+.092))
        puff(i,tip+shift,(.033+.079*u)*power,.57*power*sin(pi*u),'FFAF70',1.45)
def thread_smoke(t,tip):
    a=t-11.79
    if a<0 or a>1.82:return
    for i in range(21):
        u=i/21
        age=.93*u;born=a-age
        opacity=smooth(0,.086,born)*(1-smooth(.25,.91,born))*(1-smooth(.42,.93,age))
        if opacity<=.002:continue
        r=.022+.097*u
        shift=Vector((.174*u+.074*u*sin(17*u-t*5)+.22*u*exp(-born*7),-.033+.072*u,.046+.653*u))
        puff(i,tip+shift,(r,r,r*1.67),opacity*(1.056-.32*u),'D1C9CC',1.7)
def puff_of_air(t,start,stop):
    front=smooth(11.504,11.704,t)
    if not 11.50<t<11.947:return
    delta=stop-start
    for j in range(12):
        u=j/11
        s=(.06+u*.927)
        op=smooth(s-.18,s+.02,front)*(1-smooth(11.616+.156*u,11.717+.222*u,t))
        pos=start+delta*s+Vector((.009*sin(j*4),-.097-.031*sin(pi*u),.023*u*sin(7*u+27*t)))
        puff(j+9,pos,(.104,.052,.016+.058*u),op*(.325+.075*u),'FFF3EB',1.48)
        smokepuffs[j+9].rotation_euler=(.025*sin(j),-.14*cos(7*u+27*t),.12)
def play_breath(t,f,g):
    pose_bottle()
    start=smooth(10.03,10.122,t)
    panic=smooth(10.027,10.228,t)
    blow=smooth(11.47,11.629,t)*(1-smooth(11.797,11.966,t))
    breath=k(t,(10,0),(10.796,0),(11.208,1),(11.499,1),(11.763,0),(14.205,0),(14.556,1),(14.785,1),(14.971,.034))
    slump=k(t,(10,0),(12.085,0),(12.421,1),(12.617,.865),(12.819,.941),(13.81,.938),(14.117,0))
    ignition=smooth(13.822,14.01,t)
    last=smooth(14.765,14.976,t)
    scared=k(t,(10,.903),(10.154,1),(10.93,.978),(11.461,.385),(11.73,.218),(12.041,1),(12.448,.0),(13.811,.01),(14.14,1))
    shake=(.008*tw(t)+.003*tw(t,82))*scared*panic
    bob=exp(-((t-10.22)/.096)**2)*.072
    p.par.scale=(.947+.015*slump+.014*breath,.947,.865+.135*panic+bob+.061*breath-.155*slump-.068*blow-.126*last)
    lean=-.018+.083*panic+.139*blow+.029*slump-.095*breath-.066*last
    p.par.rotation_euler=(lean+shake,-.048*panic+.133*blow+.054*slump+shake,.098+.097*panic+.164*blow)
    p.hat.rotation_euler=(.017-.037*slump+.074*blow,-.052-.048*panic+.124*slump+shake*1.66,0)
    # The loose paper and the braid trail his movement by several frames.
    settle=k(t,(10,0),(10.22,.93),(11.761,1),(12.304,.65),(12.724,0),(13.87,0),(14.118,1))
    p.tab.rotation_euler=(.084*settle*sin(t*44),.13*settle*sin(t*34),.54+settle*(.119+.288*tw(t,38)))
    p.fuse.rotation_euler=(.018+.042*tw(t,47)*settle,.045*panic+.424*blow,-.8+.31*blow-.031*settle*tw(t))
    burn=smooth(14.383,14.989,t)
    p.fuse.scale=(1-.81*burn,1-.81*burn,1-.81*burn)
    for j,b in enumerate(cheeks):b.value=breath
    op=k(t,(10,.955),(10.177,1),(10.7,.967),(11.217,.819),(11.45,.78),(11.66,.308),(11.79,.325),(11.948,.987),(12.156,.932),(12.408,.026),(13.85,.012),(13.999,.233),(14.12,1),(14.537,.912),(14.701,1),(14.862,0))
    op*=blink(t,10.18,.071)
    xx=k(t,(10,.59),(10.076,.973),(10.442,.452),(11.627,.539),(12.123,.514),(12.36,.13),(13.81,.032),(14.106,.788),(14.567,.43))
    yy=k(t,(10,.055),(10.13,-.45),(10.761,-.588),(11.261,-.77),(12.22,-.532),(13.381,-.2),(14.06,-.6),(14.562,-.62))
    pipLids(op,xx,yy,scared,(1.017*panic-.272*blow)*(1-slump))
    if t<10.104:setMouth(p,.107,-.013*smooth(10.027,10.1,t))
    elif 11.993<=t<14.035:
        s=smooth(12.175,12.58,t)*(1-smooth(13.847,14.025,t))
        setMouth(p,.066+.103*s,-.011+.057*s)
    else:
        o=k(t,(10,.03),(10.252,1.39),(10.619,.496),(10.919,1.174),(11.253,.183),(11.454,.125),(11.529,.837),(11.696,.603),(11.953,.107),(14,.156),(14.184,1.213),(14.536,.142),(14.794,.207),(14.981,.605))
        expression(p,False,o)
        p.mouth.scale.x=.75+.21*o-.24*blow
        p.mouth.location=(.058*blow,-.499-.025*blow,.656+.027*blow)
        p.mouth.rotation_euler.z=.686*blow
    tip=coalWhere(p)
    if t<10.035:stray(t,g,tip)
    power=start*(1-smooth(11.666,11.814,t))
    relight=smooth(13.978,14.096,t)*(1-smooth(14.802,14.967,t))
    power+=relight*1.04
    if power>0:flame(g,t,tip,power,smooth(11.51,11.694,t)*(1-smooth(11.84,12.05,t)))
    if 11.79<t<13.63:thread_smoke(t,tip)
    puff_of_air(t,p.mouth.matrix_world.translation.copy(),tip)
    if 13.814<=t<14.13:
        a=smooth(13.814,14.02,t)
        dot=tip+Vector((-.014*(1-a),-.043,-.056+.079*a))
        emit(coals,.3+a*8)
        fleck(g,dot,.009+.019*a,len(fxM)-1)
        fxhit.location=dot+Vector((0,-.04,0));fxhit.data.energy=.92*a
    if t>=14.87:
        y=smooth(14.867,15,t)
        practical.location=(2.18,-.045,.14);practical.data.energy=y*24
    trace.update(wick=round(max(power,.01 if 13.814<=t<=14 else 0),4),cheeks=round(breath,4),puff=round(blow,4))
    shoot((3.301,-4.18,1.246),(2.376,.043,.958),63,(2.497,-.246,1.042),3.12)
    fit_lids()
