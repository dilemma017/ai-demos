"""Launch, falling foil, and recoil. The low bulb and the foil echo the ending."""
include('trails')
include('asphalt')
def prepare():
    global foilstar,glitter,depart,storm,shine
    build_lids()
    # Wind catches the fuse. Keep a little night sky between it and the glass.
    bottles[0].location.x+=.209
    tower=next(q for q in cityroot.children if q.name.startswith('Midnight'))
    tower.location.x=-.308 if unitname!='startle' else -5.965
    # In the close reverse keep the string and its low bulb clear of the copper tip.
    if unitname in ('spark','startle'):garland.location.x=.963
    depart=gang[3]
    depart.base.scale=(.826,)*3
    depart.base.location=(-1.528,.36,.48)
    red=mat('Berry lacquer','D93336',.21,.39,.83)
    for o in depart.par.children_recursive:
        if o.name.startswith('Hand rolled tube'):
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=red
        if o.name.startswith('Curled cone'):
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=foil
    depart.fuse.scale=(.105,)*3
    isolate_fuse(depart)
    storm=lamp('Tangerine backlight',(-1.492,.29,1.14),'FF841D',0,.721)
    shine=glow('Gold leaf underside','FFC246',2.4)
    h=Batch()
    points=[]
    for i in range(10):
        a=tau*i/10;r=.151 if i%2==0 else .071
        points.append((r*sin(a),-.004*cos(2*a),r*cos(a)))
    for i,pt in enumerate(points):
        h.add([pt,points[(i+1)%10],(0,-.029,0)],[(0,1,2)],i%2)
        h.add([points[(i+1)%10],pt,(0,.022,0)],[(0,1,2)],2 if i%3 else 1)
    foilstar=h.make('The loose gold star',[foil,shine,gold],None)
    foilstar.visible_shadow=False
    glitter=random.Random(741)
    if unitname=='drop':deep_street()
def flutter(t,g):
    # A gust lifts one five-point piece of confetti and carries it over the edge.
    a=t-.053
    foilstar.hide_render=a<0 or t>1.655
    if foilstar.hide_render:return
    q=max(0,t-.737)
    x=-1.173-.19*sin(pi*clamp(a/.796))**2+1.293*min(1.05,max(0,a/.812))+.092*sin(a*7)+q*1.41
    y=-.312-.635*a-.169*smooth(.104,.664,t)-8.51*q*q
    z=.05+.618*sin(pi*clamp(a/.924))**.81-.59*q-19.02*q*q
    foilstar.location=(x,y,z)
    foilstar.rotation_euler=(.317-.593*sin(10.49*a)-.942*smooth(.825,.983,t),4.452*a,.328*sin(8*a))
    scale=.94*(.035+.965*smooth(.001,.079,a))
    foilstar.scale=(scale,)*3
    # Keep a bright glint on the edge, including the overhead reverse.
    emit(shine,2.38+1.42*sin(16.33*t))
    trace.update(star=[round(v,3) for v in foilstar.location])
def first_launch(f,t,g):
    u=t+.092
    z=.495+2.557*t+17.54*t*t
    depart.base.location=(-1.528-.191*t-1.621*t*t,.36,z)
    depart.par.rotation_euler=(-.148+.07*sin(8*t),-.119-.232*t,.158)
    depart.par.scale=(.977,.981,1.035+.036*sin(11*t))
    depart.hat.rotation_euler=(.066,-.025-.12*t,0)
    for j,e in enumerate(depart.eyes):
        gaze(e,.045,.749+.168*smooth(.011,.182,t),.957,-.05)
        depart.fins[j].rotation_euler=(.092,(2*j-1)*(-.378+.126*sin(t*16)),.04)
    setMouth(depart,.167,.077,.012)
    family(depart.base,t>.434)
    power=1-smooth(.367,.617,t)
    if t<.617:
        origin=depart.base.location+Vector((0,0,.156))
        jetcone(g,origin,u,power,1.29)
        colour_jet(g,origin,u,power,1.46)
    # Amber spray reaches the wet bricks before his eyes dart down.
    rng=random.Random(4913)
    for i in range(218):
        born=rng.uniform(-.347,.227)
        age=t-born
        life=rng.uniform(.277,.906)
        sign=rng.choice((-1,1))
        vel=Vector((rng.uniform(.19,3.789)*sign,rng.uniform(-1.996,.421),rng.uniform(.97,4.03)))
        r=rng.uniform(.0028,.012)
        if not 0<=age<life:continue
        def at(a):return Vector((-1.527,.125,.055))+a*vel+Vector((.652*a*a,0,-6.658*a*a))
        pos=at(age)
        if pos.z<.028 or (pos.x>-.474 and pos.z>.39):continue
        part=age/life
        size=r*(1-.83*part)
        streak(g,at(max(0,age-.025)),pos,size,3 if part<.17 else 4 if part<.37 else 1)
        fleck(g,pos,1.63*size,4 if part<.66 else 1)
    for j in range(11):
        u=j/10.;age=t+.161-u*.29
        opacity=smooth(-.04,.057,age)*(1-smooth(.123,.62+.31*u,age))
        if opacity<=.001:continue
        pos=Vector((-1.522+.741*age+.156*sin(j*6.86)-.23*u*u,.272+.31*cos(j*2.3)+age*.28,.231+u**1.65*2.92+.84*age))
        puff(10+j,pos,.228+age*.486,1.387*opacity,'FFCCA8' if j%3==0 else 'D1B4BB',1.238)
    reflection_fire(t,.951*(1-smooth(.069,.463,t)),-1.052)
    storm.location.z=1.36+3.46*t
    storm.data.energy=159*(1-smooth(.068,.437,t))
def play(f,t,g):
    family(gang[1].base,True);family(gang[2].base,True)
    if unitname=='spark':first_launch(f,t,g)
    else:family(depart.base,True)
    breathe_garland(t,1.31)
    flutter(t,g)
    # The eyes get there first. The cardboard and copper are slower to recover.
    shake=.59*tw(t,63)+.33*tw(t,84)
    launch=exp(-((t-.18)/.093)**2)
    grip=smooth(.37,.855,t)*(1-smooth(1.733,1.937,t))
    recoil=exp(-((t-1.859)/.113)**2)
    lean=k(t,(0,-.066),(.179,-.21),(.39,-.029),(.65,.142),(.962,.361),(1.65,.397),(1.718,.392),(1.917,-.348),(2.043,-.102),(2.174,-.177),(2.401,-.182))
    height=k(t,(0,.956),(.162,.723),(.292,.91),(.446,.871),(.85,.935),(1.65,1.027),(1.78,.926),(1.86,.753),(2.029,1.048),(2.145,.863),(2.342,.932))
    p.base.location=(.017*shake+.064*launch+.033*grip,.01-.162*grip+.217*recoil,-.011)
    p.par.scale=(1+.051*launch,1+.013*launch,height)
    spin=k(t,(0,-.193),(.344,-.265),(.746,-.045),(1.11,.013),(1.72,.05),(1.93,-.083),(2.413,-.118))
    p.par.rotation_euler=(lean+.015*shake,.057+.016*shake+.187*launch+.108*recoil-.038*grip,spin)
    p.hat.rotation_euler=(.131*launch+.072*recoil+.028*shake,-.097+.041*shake+.113*launch+.164*exp(-((t-1.99)/.119)**2),0)
    p.hat.location.z=1.392+.057*exp(-((t-.265)/.052)**2)+.087*exp(-((t-2.03)/.069)**2)
    p.fuse.rotation_euler=(.073*shake+.269*launch,.039*shake,-.189+.07*tw(t,34))
    p.tab.rotation_euler=(.115*sin(t*33),.14*shake,.711+.211*tw(t,42))
    for j,h in enumerate(p.fins):
        s=2*j-1
        h.rotation_euler=(rad(-7-20*grip+5*shake),s*rad(-2-19*launch-15*grip+.97*shake),-s*rad(8*grip))
    keepfeet(p)
    p.base.location.z+=.084*recoil
    side=k(t,(0,-1.069),(.28,-.97),(.385,-.968),(.693,-.514),(.936,.216),(1.731,.261),(1.908,.18),(2.119,-.011),(2.276,-.589),(2.45,-.828))
    up=k(t,(0,.29),(.157,.788),(.30,.912),(.423,-.29),(.764,-.911),(1.735,-1),(1.965,-.423),(2.087,-.546),(2.244,.705),(2.4,.789))
    fear=k(t,(0,1.052),(.5,.75),(.881,1),(1.752,1.04),(2.2,.994),(2.45,1.012))
    op=k(t,(0,.992),(.096,.96),(.178,0),(.254,.949),(.427,.881),(.867,1),(1.739,1),(1.842,0),(1.932,1),(2.124,.93),(2.358,.978))
    pipLids(op,side,up,fear)
    oh=k(t,(0,1.134),(.159,.06),(.325,.477),(.615,.167),(.967,.714),(1.738,.936),(1.836,1.31),(2.025,1.197),(2.16,.332),(2.418,.579))
    if .11<=t<.236:setMouth(p,.096,-.039)
    else:
        expression(p,False,oh)
        p.mouth.scale.x=.78+.274*oh
    if unitname=='spark':
        u=smooth(.038,1.146,t)
        shoot((-1.021+.97*u,-5.343+1.182*u,1.192+1.479*u),
              (-.502+.469*u,0,1.148-.232*u),41.326+3.798*u,(-.041,-.486-.34*grip,1.184-.32*grip),.487+.452*u,1.77*(1-u))
    elif unitname=='drop':
        u=(f-57)/43
        for ob,x,v in cars:ob.location.x=x+v*(t-1.278)
        # From his shoulder over the very edge. Near brick moves much faster than the cars.
        v=1-(1-u)**1.51
        shoot((.893-.141*v,-.499-.453*v,3.383-.522*v),(4.381+.71*v,-21.559-2.484*v,-73.43),27.8-4.178*v,(0,-17,-74),7.78,8.48+6.11*v)
    else:
        v=smooth(1.72,2.52,t)
        shoot((.569-.971*v,-4.556-.27*v,1.49-.74*v),(-.012-.161*v,0,1.161-.137*grip+.078*v),50.46-4.2*v,
              (.025,-.507-lean,.768+.265*height),.728+.279*v,-2.62*(1-v))
    fit_lids()
    trace.update(lean=round(lean,4),height=round(height,3),grip=round(grip,3))
