# Rise through three separate depths of skyline toward stillness.
include('lids')
def build_flight():
    global streetwalls,aura,lower,belly,comet,eyelight,paperlight
    streetwalls=empty('Passing towers')
    ms=[glow('Night',h,n) for h,n in [('101D37',1),('182743',1),('202C50',1),('394461',1),('223558',1),('223E62',1),('FFB357',2.94),('FFD285',5),('FFC08A',1.68),('FFD598',.47),('8FDFFF',2.95),('5274A5',1.31),('D84321',3),('FFCB78',14),('3D536D',1)]]
    rng=random.Random(8788)
    for layer in range(3):
        g=Batch()
        dep=[12.27,35.65,68.26][layer]
        pitch=[3.35,6.51,10.33][layer]
        for j in range(-9,6):
            w=pitch*rng.uniform(.65,.94);x=j*pitch+.47*layer
            y=dep+rng.uniform(-1.6,1.6)
            h=rng.uniform(3.21,17.4)+14.46*layer
            if (j+layer)%4==2:h+=5.82
            if abs(x+dep*.47)<.149*dep:h-=6
            depth=w*.75
            i=rng.choice([0,1,1,2])+layer
            g.box(x,y,h-29,w,depth,58,i)
            g.box(x,y,h+.12,w+.153,depth+.135,.198,14)
            if j%2==0:
                g.box(x,y,h+.525,w*.62,depth*.72,.76,2)
                g.box(x+.389,y,h+1.53,.048,.048,2.4,5)
                g.box(x+.389,y,h+2.759,.112,.112,.159,12)
            if j%4==1:
                for i in range(3):g.box(x,y,h-i*.367-.09,w+.047,depth+.037,.057,7 if j%3 else 10)
            count=rng.randint(6,14);px=w/(count+1);gap=rng.uniform(.5,.8)*(1+.45*layer)
            for k1 in range(int(min(51,(h+8)/gap))):
                z=h-.69-k1*gap
                if z<-4:continue
                occ=rng.uniform(.18,.84)
                for k2 in range(count):
                    dx=px*(k2-(count-1)*.5)
                    for side in range(2):
                        if rng.random()>occ:continue
                        c=rng.choices([6,7,8,9,10,11,13,14],[18,10,8,21,6,14,2,12])[0]
                        if not side:g.quad([(x+dx+u*px*.33,y-depth*.5-.013,z+v*gap*.278) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],c)
                        else:g.quad([(x+w*.501+.015,y+dx*.75+u*px*.208,z+v*gap*.278) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],c)
        obj=g.make('Farther and farther',ms,streetwalls)
        obj.visible_shadow=False;obj.visible_diffuse=False
    lower=lamp('City below',(0,0,0),'FF8D40',0,2,(0,0,1))
    aura=lamp('The first light',(0,0,0),'FFB74E',0,.273)
    eyelight=glow('Reflected window','FF9F2B',4.2)
    # Amber catches in the pupil. Keep the second tiny light very faint.
    for e in p.eyes:
        for obj in e.look.children:
            if obj.name.startswith('Window reflection'):
                obj.material_slots[0].link='OBJECT';obj.material_slots[0].material=eyelight
                obj.location=(-.037,-.182,.040)
            if obj.name.startswith('Pin light'):obj.scale=(.0001,)*3; e.dot=obj
    build_lids()
    for ob in p.fuse.children_recursive:
        if ob.type=='CURVE':
            ob.material_slots[0].link='OBJECT';ob.material_slots[0].material=coal
    belly=glow('From within','FFB43C',0)
    band('Translucent thread',.325,.157,.510,belly,p.par)
    comet=next(o for o in p.par.children if o.name.startswith('Translucent thread'))
    paperlight=[]
    for m in (teal,teal2,copper,gold,foil):
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=(*col('FFB963'),1)
        paperlight.append(bs.inputs['Emission Strength'])
def rise_height(v):
    # Constant acceleration, powered flight and then a ballistic coast to zero velocity.
    u=clamp(v,0,5);a=.916;c=1.938
    distance=u-a*.5 if u>=a else u*u/(2*a)
    distance-=max(0,u-(5-c))**2/(2*c)
    return 81*distance/(5-.5*(a+c))
def play_flight(t,f,g):
    v=max(0,t-15);u=clamp(v/5)
    z=rise_height(v);fr=z/81
    arm=smooth(22.177,22.706,t)
    smile=smooth(22.332,22.651,t)
    exhale=smooth(19.2,20.07,t)
    calm=smooth(20.475,20.87,t)
    trem=(1-.92*exhale)*(1-calm)
    thought=smooth(20.5,20.94,t)
    # No vertical bob at the top. Let his change of mind be the only motion.
    x=2.218*(1-fr)+.217*sin(1.59*v)*sin(pi*fr)
    y=.362*(1-fr)
    p.base.location=(x,y,z-.02)
    lean=k(t,(15,-.025),(15.356,.034),(17.371,.053),(19.967,.004),(20.49,.004),(20.95,.067),(22.128,.087),(22.702,.375),(22.868,.361),(23,.364))
    shake=.012*tw(t,66)*trem
    p.par.rotation_euler=(lean+shake,.023*sin(5*t)*(1-calm)+.53*shake-.071*arm,.267+.105*sin(u*pi)+.026*arm)
    p.par.scale=(.952+.048*smooth(15,15.58,t),.952+.048*smooth(15,15.58,t),k(t,(15,.853),(15.173,1.037),(15.417,.96),(16.42,.97),(19.633,.931),(20.5,.949),(22.388,.972),(22.781,1.024)))
    p.fuse.location=(.446,-.215,.563)
    p.fuse.rotation_euler=(.018+shake*2,0,-.8)
    p.fuse.scale=(.182,)*3
    p.hat.rotation_euler=(-.047+.056*exhale-.013*arm+shake*.81,-.078+.032*sin(9*t)*trem-.049*arm,0)
    p.tab.rotation_euler=(.127*trem,.17*trem,.611+.218*trem*tw(t,49))
    for j,h in enumerate(p.fins):
        h.rotation_euler=(.02+.098*arm,(2*j-1)*(.685*(1-arm)-.18*arm),.03*shake)
    first=k(t,(15,0),(20.5,0),(20.641,.368),(20.704,.34),(20.912,.863),(21.583,.925),(22.238,.916),(22.721,.973),(23,.932))
    both=k(t,(15,0),(22.095,0),(22.376,.929),(22.731,.973),(23,.932))
    pipLids((first,both),-.118+.329*arm,-.436-.223*thought+.244*arm,.926-.344*thought-.589*arm)
    # A single warm window catches before we see what he sees.
    for e in p.eyes:
        emit(e.window,1.23+2.18*smooth(20.57,20.84,t)+2.22*smooth(22.116,22.386,t))
        e.dot.scale=(.0001+.006*smooth(22.125,22.354,t),)*3
    if t<20.65:setMouth(p,.091,-.019)
    elif t<22.318:expression(p,False,k(t,(20.65,.135),(20.944,.678),(22.105,.633),(22.318,.067)))
    else:setMouth(p,.055+.115*smile,-.002+.052*smile,smile*.005)
    # Layered street canyons recede. The frame stays close until he dares to look.
    # Keep each layer alive until its last projected corner is below frame,
    # including camera roll, the low bulb and the height of the roof aerials.
    family(streetwalls,f>=1166)
    family(garland,f>=950);family(brickset,f>=977)
    target=p.base.location+Vector((0,-.17,1.035))
    for light,offset in [(key,(-3.13,-4.13,3.98)),(fill,(3.73,-1.7,3.91)),(rim,(1.6,2.44,4.30))]:
        light.location=Vector(offset)+p.base.location;aim(light,target)
    key.data.energy=172+87*thought+52*arm+120*(1-smooth(15,15.55,t))
    fill.data.energy=218+42*thought
    rim.data.energy=449-71*thought
    key.data.color=col('FFD4AA');rim.data.color=col('81DBFF')
    lower.location=p.base.location+Vector((.11,-1.624,-1.833));aim(lower,target)
    lower.data.energy=39+28*(1-exhale)+63*thought+108*arm
    aura.location=p.base.location+Vector((-.328,-1.156,.583))
    aura.data.energy=3.71*smooth(20.578,20.788,t)+1.08*arm
    thrust=(1-smooth(18.61,19.476,t))*(.842+.158*smooth(15,15.133,t))
    if thrust>.001:
        jetcone(g,p.base.location+Vector((0,0,.107)),t,thrust,1.14)
        # Some sparks overtake the tracking camera in the outer third.
        for j in range(62):
            u1=(j*.6180339+v*.897)%1
            r=1.595+.821*sin(j*4.6)
            q=p.base.location+Vector((r*cos(j*2.7),.68+r*sin(j*2.7),3.12-4.817*u1))
            if abs(q.x-x)<.774:continue
            val=.0034*(1+.44*cos(j*7.9))*thrust*sin(u1*pi)
            streak(g,q,q-Vector((.012,0,.068*thrust)),val,1 if j%3 else 9)
    # Camera settles at the same instant as the sound drops out.
    if f<1327:
        close=smooth(19.156,20.032,t)
        dist=5.478+.83*smooth(15.191,16.54,t)-.488*smooth(17.026,18.954,t)
        eye=Vector((x+mix(2.375+.42*sin(pi*u),1.534,close),y-mix(dist,4.479,close),z+mix(1.381+sin(u*pi)*.43,1.02,close)))
        anchor=(x+.017,y-.183,z+mix(.791+.135*smooth(18.41,19.48,t),.977,close))
        shoot(eye,anchor,43+21.4*close,(x+.137,y-.543,z+.982),1.03+.74*smooth(17.25,18.86,t)+close*.69,7.88*sin(pi*u)*(1-u*.763))
    else:
        # Match the first fearful lean. This time he goes towards the drop on purpose.
        a=smooth(22.121,23.07,t)
        shoot((x+1.412+.457*a,y-5.652-.694*a,z+1.295+.984*a),(x+.034,y-.248-.183*a,z+.93-.047*a),52.3-2.1*a,(x+.105,y-.576-.262*a,z+.944),2.22,-1.51*(1-a))
    fit_lids()
    light=smooth(22.851,23.003,t)
    comet.hide_render=light<.0001
    emit(belly,light*19.2)
    for channel in paperlight:channel.default_value=(light**3)*1.31
    if light>0:
        aura.location=p.base.location+Vector((.202,-.932,.339))
        aura.data.energy=4+38*light*light
        if t>=22.965:
            for j in range(43):
                a=j*2.39996;u1=(t-22.961)*18
                local=Vector((.561*sin(a),-.56*cos(a),.404))
                q=local*(1+u1*(.162+.169*cos(j*8.15)))
                q.z=.387+.61*u1*sin(j*1.95)
                bpy.context.view_layer.update() if j==0 else None
                streak(g,p.par.matrix_world@local,p.par.matrix_world@q,.005,4)
    trace.update(z=round(z,3),lean=round(lean,4),smile=round(smile,3),light=round(light,3),thrust=round(thrust,3))
