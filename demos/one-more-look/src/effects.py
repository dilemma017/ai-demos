def build_effects(frames):
    global sparks,fxM,fxlight,cloud,night,starfield,fxobj,smokepuffs
    fxM=[glow('Fire',c,g) for c,g in [('FB5822',2),('FF8423',5),('FFC64C',9),('FFEFC0',27),('FFB731',18),('25FBDF',7),('32DACA',3.3),('FA6247',1.8),('FD8D3A',.7)]]
    fxobj=None;smokepuffs=[]
    fxlight=lamp('Glow',(0,0,0),'FF8A28',0,.28)
    starfield=empty('Winter sky')
    if max(frames)>=900:
        rng=random.Random(606)
        g=Batch()
        sky=[glow('Sky',c,l) for c,l in [('88BBFF',1.62),('FFDFAB',1.4),('C8F6FF',3.3)]]
        for j in range(2341):
            x=rng.uniform(-109,109);z=rng.uniform(12,212);r=rng.uniform(.012,.076)
            star(g,x,116,z,r,0,j%3)
        g.make('High stars',sky,starfield)
    m=bpy.data.materials.new('Breeze');m.use_nodes=True;nt=m.node_tree;L=nt.links.new
    geom=shader(m,'ShaderNodeTexCoord',-1200,0);dist=shader(m,'ShaderNodeVectorMath',-920,0);dist.operation='DISTANCE'
    L(geom.outputs['Generated'],dist.inputs[0]);dist.inputs[1].default_value=(.5,.5,.5)
    noise=shader(m,'ShaderNodeTexNoise',-955,-320);noise.inputs['Scale'].default_value=4.5;noise.inputs['Detail'].default_value=4
    L(geom.outputs['Generated'],noise.inputs[0])
    u=shader(m,'ShaderNodeMath',-694,0);u.operation='SUBTRACT';u.inputs[0].default_value=.465;L(dist.outputs['Value'],u.inputs[1]);u.use_clamp=True
    v=shader(m,'ShaderNodeMath',-444,0);v.operation='MULTIPLY';L(u.outputs[0],v.inputs[0]);L(noise.outputs[0],v.inputs[1])
    tr=shader(m,'ShaderNodeBsdfTransparent',-480,-243);em=shader(m,'ShaderNodeEmission',-450,-414);em.inputs[0].default_value=(*col('ADA1AC'),1)
    mixnode=shader(m,'ShaderNodeMixShader',-145,-77);L(v.outputs[0],mixnode.inputs[0]);L(tr.outputs[0],mixnode.inputs[1]);L(em.outputs[0],mixnode.inputs[2])
    L(mixnode.outputs[0],nt.nodes['Material Output'].inputs[0]);m.cycles.emission_sampling='NONE'
    for i in range(21):
        puff=oval('Smoke',(0,0,-12),.04,m,None,14);puff.visible_shadow=False;smokepuffs.append(puff)
def streak(g,a,b,r,c):
    a=Vector(a);b=Vector(b);delta=b-a
    if delta.length<.00001:return
    q=delta.normalized().cross(Vector((0,1,.05))).normalized()*r
    g.quad([a-.6*q,b-q,b+q,a+.6*q],c)
def fleck(g,p,r,i):
    x,y,z=p
    g.quad([(x-r,y,z),(x,y,z-r),(x+r,y,z),(x,y,z+r)],i)
def fountain(g,origin,t,jet,intensity):
    rng=random.Random(47)
    for i in range(228 if jet else 73):
        u=(rng.random()+t*3.3)%1
        a=rng.random()*tau
        vel=Vector((cos(a) if jet else abs(cos(a))-.12,sin(a),rng.uniform(-.7,1.2)))*rng.uniform(.24,1.07)*intensity
        vel.z+=(-1.39 if jet else .43)*intensity
        def pos(q):return origin+vel*(1-exp(-q*2))*.65+Vector((.12*q*q,0,-q*q*(1.9 if jet else .47)))
        c=max(0,3-int(4*u))
        p=pos(u)
        streak(g,pos(max(u-.057,0)),p,.0065*(1.16-u)*intensity,c)
        if i%2==0:fleck(g,p,.008*(1.1-u)*intensity,c)
    for j in range(19):
        a=rng.uniform(0,tau);r=rng.uniform(.002,.035)
        fleck(g,origin+Vector((cos(a)*r,sin(a)*r,.02*cos(j))),.024,3)
    for j,p in enumerate(smokepuffs[:11]):
        u=(j/11+t*1.35)%1
        p.hide_render=False;p.location=origin+Vector((u*(.65+.08*sin(j)),u*.36,(-2.2 if jet else .75)*u))
        p.scale=Vector((.26,.28,.37))*(.22+u)*intensity
    fxlight.location=origin+Vector((0,-.068,0));fxlight.data.energy=17*intensity*(1+.19*sin(87*t))
def bloom(g,t):
    # A three-dimensional shell with longer willow tails and turquoise tips.
    rng=random.Random(768)
    center=Vector((0,0,82));age=max(.0001,t-23)
    for i in range(234):
        a=i*2.39996323
        z=1-2*(i+.5)/234
        v=Vector((cos(a)*sqrt(1-z*z),sin(a)*sqrt(1-z*z),z))
        primary=i%5!=0
        v*=rng.uniform(16.2,20.2) if primary else rng.uniform(5.3,12)
        age1=age*rng.uniform(.97,1.03)
        def pos(q):
            return center+v*((1-exp(-1.68*q))*.653)+Vector((.97*q*q+.076*q*sin(i+q*7),0,-3.93*q*q))
        pr=pos(age1);r=rng.uniform(.016,.047)
        for j in range(1,28):
            u=j/28;q=age1*(1-.86*u);p=pos(q)
            if rng.random()>.48*u:
                streak(g,p,pr,r*(1-u)**1.17,5 if j<3 and primary else (4 if j<6 else 2 if j<10 else 1 if j<18 else 8))
            for _ in range(3):
                delta=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1)))*(.23*u+.04)
                pp=p+delta;pp.z-=.62*u*u
                if rng.random()>.6*u:fleck(g,pp,r*rng.uniform(.23,1)*1.04,6 if j<4 and primary else rng.choice([8,1,2,4,0]))
            pr=p
        fleck(g,pos(age1),r*1.99,5 if primary else 3)
    for _ in range(890):
        a=rng.random()*tau;r=rng.uniform(.07,3)*(1-exp(-3*age))
        fleck(g,center+Vector((r*sin(a),rng.uniform(-2,2),r*cos(a)-1.9*age*age)),rng.uniform(.006,.036),rng.choice([0,2,3,4,8]))
    for j,p in enumerate(smokepuffs):
        a=tau*j/21;p.location=center+Vector((cos(a),.83,sin(a)))*age*3.7;p.scale=(age*3.4,)*3;p.hide_render=False
def set_fx(f):
    global fxobj
    if fxobj:
        old=fxobj.data;bpy.data.objects.remove(fxobj,do_unlink=True);bpy.data.meshes.remove(old);fxobj=None
    for p in smokepuffs:p.hide_render=True
    fxlight.data.energy=0
    family(starfield,f<900 or f>=1450)
    family(garland,900<=f<1450)
    family(brickset,900<=f<1450)
    family(cityroot,1259<=f<1327 or 1380<=f<1450)
    for i,p in enumerate(gang):
        family(p.base,(i>0 and f>[0,438,335,240][i]) or i==0 and (1259<=f<1327 or f>=1380))
def seal(g):
    global fxobj
    if g.v:
        sc.cycles.transparent_max_bounces=56
        fxobj=g.make('Embers',fxM)
        fxobj.visible_shadow=False;fxobj.visible_diffuse=False

def later(t):
    global fxobj
    f=round(t*60)
    p=pip;g=Batch()
    drift=.011*sin(47*t)+.006*sin(65*t)
    if f<900:
        for i,b in enumerate(gang[1:]):
            kick=[6.65,5.04,3.54][i];u=t-kick
            b.base.location=(b.x,b.y,max(u,0)**2*45-.046)
            b.par.rotation_euler=(-.08,.054*sin(8*t+i),b.angle)
            b.par.scale.z=1-.19*exp(-((u+.074)/.081)**2)+.051*exp(-((u-.12)/.12)**2)
            if -.085<u<.65:
                fountain(g,Vector((b.x,b.y,max(u,0)**2*45)),t,True,1.34)
        x=k(t,(3,0),(6.66,0),(7.22,.1),(7.94,.97),(8.62,2.25),(8.83,2.185),(15,2.185))
        isBottle=smooth(7.5,8.74,t)
        p.base.location=(x,.016+.667*sin(isBottle*pi)+.31*isBottle,-.01+.03*sin(31*t)*sin(pi*isBottle))
        lean=k(t,(3,-.24),(4,.024),(5.15,.064),(6.77,.27),(8.56,-.008),(10.21,.0),(10.74,.092),(11.64,.238),(12.48,.041),(13.88,.083),(14.6,.01))
        p.par.rotation_euler=(lean,drift-.121*sin(isBottle*tau),.082+.14*smooth(10.03,10.781,t))
        p.par.scale.z=k(t,(3,.984),(3.5,1.01),(3.71,.86),(4.39,.928),(5.26,.714),(6.5,.792),(6.89,.608),(7.54,.776),(8.76,.881),(10.3,.882),(10.55,1.036),(12,.911),(12.8,.824),(13.83,.842),(14.61,1.014))
        for j,h in enumerate(p.fins):h.rotation_euler.y=(2*j-1)*isBottle*.714
        for e in p.eyes:
            gaze(e,k(t,(3,-.13),(3.67,-.79),(5.38,-.6),(6.82,-.67),(7.13,.91),(8.6,.0),(9.05,.0),(9.18,-.97),(9.48,-.97),(9.627,.94),(10.5,.53),(11.573,.482),(12.8,.11),(14,.07),(14.4,.74)),k(t,(3,.86),(5.04,.64),(7.1,-.33),(8.825,0),(10.15,0),(10.57,-.549),(12.66,-.42),(14.61,-.48)),k(t,(3,1),(3.82,.8),(6.86,.703),(8.562,.97),(10.4,1),(11.57,.733),(12.606,.13),(13.65,.14),(14.096,1),(14.79,1),(14.967,0)),.87,.56*smooth(10,10.53,t))
        p.tab.rotation_euler.z=.67+drift*14
        expression(p,12.377<t<13.827,.92 if 10.321<t<12.14 or t>14.1 else 0)
        p.fuse.rotation_euler.z=-.898*smooth(8.35,9.52,t)
        p.fuse.location.y=-.106-.143*smooth(8.35,9.52,t)
        if t<10:
            shoot((1.77,-9.41,1.27),(-.22,.2,1.36),39.5,(x,0,1.1),1.2)
        else:
            shoot((x+1.07,-4.23,1.283),(x+.152,0,1.004),65,(x+.401,-.392,1.02),2.688)
            if 10.04<t<11.804 or t>13.844:
                bpy.context.view_layer.update()
                fountain(g,p.tip.matrix_world.translation,t,False,.755)
    elif f<1380:
        u=clamp((t-15)/5);v=(1-(1-u)**1.85)*smooth(0,.15,u)
        z=v*81
        p.base.location=(2.18*(1-v),.3*(1-v),z)
        look=smooth(22.11,22.72,t)
        p.par.rotation_euler=(.041+.015*sin(7*t)+.259*look,drift*(1-look),.206)
        p.par.scale.z=1-.071*(1-look)
        p.tab.rotation_euler=(.1,.37+.05*sin(t*52),.87+drift*10)
        for j,h in enumerate(p.fins):h.rotation_euler.y=(2*j-1)*.612*(1-look)
        for j,e in enumerate(p.eyes):gaze(e,.19,-.66,smooth(20.5+1.51*j,20.97+1.54*j,t),.92-.81*look)
        expression(p,t>22.57,.57 if 20.82<t<22.5 else 0)
        if 1259<=f<1327:
            shoot((-14+6*(t-21),394,139),(2,532,0),33,(0,518,0),3.7,-8)
        else:
            x=p.base.location.x
            for light,offset in [(key,(-3,-4.13,3.18)),(fill,(3.73,-1.7,3.91)),(rim,(1.6,2.44,4.30))]:
                light.location=Vector(offset)+p.base.location;aim(light,p.base.location+Vector((0,0,1)))
            key.data.energy=108+175*look;fill.data.energy=195;rim.data.energy=334
            key.data.color=col('FFBF79');rim.data.color=col('69B6FF')
            if t<19.97:
                if t<19.43:fountain(g,p.base.location+Vector((0,0,.052)),t,True,1.54*(1-smooth(18.64,19.5,t)))
                shoot((x+2.318,-5.511,z+1.43),(x,0,z+.846),44,(x,-.4,z+1.08),1.8,rad(14)*30*(1-u))
            else:
                shoot((x+1.48,-4.24,z+.667),(x,0,z+1.001),65,(x+.076,-.50,z+1),2.28)
    elif f<1450:
        bloom(g,t)
        shoot((0,-34,71),(0,0,79.7),30,(0,0,81),2.4)
    else:
        shoot((1.75,-8.972,1.42),(-.181,0,1.187),40,(1.05,-.2,1.035),.66)
        practical.location=(2.26,1.77,3.16)
        practical.data.energy=871*(1-.685*smooth(24.26,25,t))
    seal(g)
