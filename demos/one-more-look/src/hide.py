"""One wink, then the worst bottle impersonation in town."""
include('trails')
def prepare():
    global acknowledge
    build_launch()
    build_lids()
    # The next pair have advanced to the edge of the ledge.
    for i,(b,x,y) in enumerate(zip(gang[1:3],[-1.668,-3.276],[.159,.391])):
        b.x=x;b.y=y
        b.base.scale=(1.018 if not i else .928,)*3
        b.angle=.16+.041*i
    for o in gang[1].par.children_recursive:
        if o.name.startswith('Hand rolled tube'):
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=mat('Blackberry paper','79276D',0,.56,1)
        if o.name.startswith('Curled cone'):
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=mat('Azure cap','1185B9',.33,.36,.66)
    acknowledge=lamp('The last spark',(-1.73,.8,.639),'FF9241',0,.664)
    # The folds of the fins catch the rim light as they turn sideways.
    if unitname=='bottles':
        key.location.x=-.119;aim(key,(1.59,0,1))
        key.data.energy=236;fill.data.energy=143
        rim.location=(3.81,1.914,3.892);aim(rim,(2.122,.38,1.142))
        rim.data.energy=270
        edgeLight.location=(1.97,1.856,2.52);aim(edgeLight,(2.18,.31,1.28))
        edgeLight.data.energy=84
        chin.location=(2.18,-1.47,.473);aim(chin,(2.18,0,1.052))
        sc.cycles.transmission_bounces=6;sc.cycles.max_bounces=6
    else:
        bottles[0].location.x+=.088
        key.location=(-3.84,-3.97,4.858);aim(key,(-1.48,0,1))
        edgeLight.location=(1.18,1.1,2.912)
        edgeLight.data.energy=88
def wink(t,g):
    # The last of the friends reassures him. The blue cone dips on the wink.
    b=gang[1]
    nod=exp(-((t-5.931)/.125)**2)
    meeting=smooth(5.41,5.812,t)*(1-smooth(6.104,6.466,t))
    if t<6.531:
        b.par.rotation_euler.z+=.472*meeting
        b.par.rotation_euler.y+=.148*meeting
        b.par.rotation_euler.x+=.151*nod
        b.hat.rotation_euler.x=.094*nod
        b.hat.rotation_euler.y-=.063*meeting
        for i,e in enumerate(b.eyes):
            op=(.91-.146*meeting)*blink(t,5.421,.089)
            if i==0:op*=smooth(.056,.146,abs(t-5.92))
            gaze(e,.69*meeting,.869-.974*meeting,op,.035)
            if op<.15:e.scl.scale=(.0001,)*3
            else:e.scl.scale.y=1
        setMouth(b,.144+.036*meeting,.04+.024*meeting,.023*meeting)
        if t<6.478:keepfeet(b)
    if 5.175<t<6.564:
        soften=smooth(5.62,6.091,t)*(1-smooth(6.235,6.514,t))
        pipLids(k(t,(5.175,.82),(5.38,.872),(5.838,.945),(6.1,.926),(6.286,.849),(6.54,.844)),k(t,(5.175,-.77),(5.491,-.88),(5.696,-.682),(6.219,-.715),(6.5,-.611)),k(t,(5.175,.42),(5.406,.747),(5.712,.473),(6.227,.38),(6.546,.228)),.98-.451*soften)
        if t>5.47:
            uncertain=smooth(5.842,6.165,t)*(1-smooth(6.224,6.42,t))
            setMouth(p,.092,-.021+.042*uncertain,uncertain*.021)
    trace['wink']=round(nod,3)
def play(f,t,g):
    u=5.04+((f-163)*(6.65-5.04)/68) if f<231 else (f+168)/60
    acknowledge.data.energy=0
    turnLight.data.energy=0
    play_launch(u,virtual(f),g)
    breathe_garland(t)
    if unitname=='friends':
        p.fuse.rotation_euler.z-=.193
        if u<4.88:
            p.par.scale.z+=.011*tw(t,39)
            pipLids(.951,k(u,(4.56,-.92),(4.781,-.71),(4.91,-.781)),k(u,(4.637,.698),(4.95,.36)),1)
        wink(u,g)
        keepfeet(p)
        if u<4.87:keepfeet(gang[2])
        for j,start in enumerate((6.65,5.04)):
            a=u-start
            if -.08<a<.64:
                b=gang[1+j]
                inten=smooth(-.066,.026,a)*(1-smooth(.237,.54,a))
                colour_jet(g,b.base.location+Vector((0,0,.159)),u,inten,1.47)
                reflection_fire(max(a,0),inten,b.x+.415)
                acknowledge.location.x=b.x-.26
                acknowledge.data.energy=104*inten
        # A double with more negative space on the side to which he will flee.
        shoot((-.941,-7.315,1.119),(-1.339,.159,1.328),42.48,(-.715,-.335,1.039),.425,-.87)
    else:
        # Keep the camera absolutely still while he tries to pass for glass.
        # The bottle nearest his hat rocks almost imperceptibly on contact.
        a=t-5.119
        if a>=0:
            b=bottles[0]
            tilt=.055*sin(28.6*a)*exp(-a*5.69)
            b.rotation_euler.y=-tilt;b.location.z=.002+.326*abs(tilt)
        a=t-5.88
        if a>=0:
            b=bottles[1]
            tilt=.042*sin(a*22.39)*exp(-a*6.79)
            b.rotation_euler.y=tilt;b.location.z=.002+.326*abs(tilt)
        if t>5.754:
            lock=smooth(5.754,6.113,t)
            p.tab.rotation_euler=(.054*(1-lock),.066*(1-lock),.54+.088*(1-lock))
        shoot((1.799,-6.514,1.311),(1.637,.329,1.049),45.98,(2.084,-.116,1.051),.599)
    fit_lids()
