"""He sees the city in one sweep. The bridge echoes the low bulb."""
include('riverlight')
include('districts')
def prepare():
    global wavelets,tender,m_i,windows
    build_riverlight()
    edgeLight.data.energy=0;chin.data.energy=0
    base=next(ob for ob in river.children if ob.name.startswith('Gold thread'))
    # Twilight settles into the more distant streets. Preserve light on the quays.
    for idx,material in enumerate(base.data.materials):
        if idx==4 or 7<=idx<=15:continue
        tree=material.node_tree
        em=tree.nodes['Emission']
        haze=shader(material,'ShaderNodeCameraData',-1215,0)
        fade=shader(material,'ShaderNodeMath',-917,0);fade.operation='MULTIPLY_ADD'
        fade.inputs[1].default_value=.003351
        fade.inputs[2].default_value=-.556
        fade.use_clamp=True
        tint=shader(material,'ShaderNodeMixRGB',-732,0)
        tint.inputs[1].default_value=tuple(em.inputs[0].default_value)
        tint.inputs[2].default_value=(*col('425477'),1)
        tree.links.new(haze.outputs['View Distance'],fade.inputs[0])
        tree.links.new(fade.outputs[0],tint.inputs[0])
        tree.links.new(tint.outputs[0],em.inputs[0])
    # The dark river and its blue hour reflections complement the bright lamps.
    water=base.data.materials[4].node_tree.nodes['Emission']
    water.inputs[0].default_value=(*col('092441'),1)
    rng=random.Random(137612)
    g=Batch()
    windows=[glow('Embankment',c,n) for c,n in [('0C1C3B',1),('102C48',1),('143A58',1),
          ('285674',1),('2D95A1',1.33),('89DDD9',1.26),('FFB64C',9),('FFE897',15),
          ('D68636',1.95),('FA9029',.85),('40546C',1.22),('913F24',1.14),
          ('F5C783',2.24),('43ECDE',3.76),('226C82',1.01),('FFB340',4.72)]]
    m_i=len(fxM);fxM.extend(windows)
    wavelets=[]
    for i in range(7500):
        y=rng.uniform(76,272)
        sign=rng.choice((-1,1))
        w=widthAt(y);j=rng.random()
        inward=w*j**1.65
        x=middle(y)+sign*(w-inward)
        frac=1-inward/w
        z=rng.uniform(.028,.11)
        idx=rng.choices([1,2,3,14,4,8,11],[8,8,3,1,.28,.7*frac**5,.85*frac**4])[0]
        half=rng.uniform(.044,.371)*(.52+.48*frac)
        dot2(g,x,y,z,half,idx,.39)
        if i%7==0 and j<.655:
            wavelets.append((x,y,rng.uniform(.061,.244),rng.choice([4,8,9,11,12,15]),rng.random()*tau))
    # Bridge towers, suspended lamps, golden glints on the water downstream.
    for y in (78,136,208):
        x=middle(y);w=widthAt(y)+3.36
        for sign in (-1,1):
            p1=x+w*sign
            for b in (-1,1):
                g.box(p1,y+1.673*b,4.35,.831,.692,8.48,1)
                for off in (-.277,.277):
                    g.box(p1+off,y+1.673*b-.373,4.38,.09,.08,7.86,15)
                for z in [2,6.42,8.17]:
                    g.box(p1,y+1.673*b,z,.939,.81,.189,12)
                g.box(p1,y+1.673*b,8.92,.441,.401,.776,10)
                g.box(p1,y+1.673*b,9.384,.227,.345,.333,6)
            g.box(p1,y,7.712,.75,3.588,.643,1)
            g.box(p1,y,8.036,.76,3.615,.096,6)
            for i in range(57):
                a=i/28-1
                xx=x+a*w
                zz=3.384+4.539*a*a
                g.box(xx,y+sign*1.633,zz,.136,.128,.145,7 if i%4==0 else 6)
                if i%4==0:
                    g.box(xx,y+sign*1.636,(zz+1.536)*.5,.067,.054,zz-1.536,8)
                for _ in range(3):
                    d=rng.random()**1.486
                    dot2(g,xx+rng.uniform(-.24,.24),y-1.85-4.25*d,.186,rng.uniform(.056,.241),rng.choice([8,9,11,3,10,14]),.34)
        for i in range(13):
            u=i/6-1
            xx=x+w*u*.93;zz=3.384+4.539*(u*.93)**2
            span=1.285 if i==7 else .263
            g.box(xx,y-1.71,zz-span/2,.055,.05,span,8)
            g.box(xx,y-1.776,zz-span,.313,.302,.325,7)
    # A thin copper rim on a few rooftops. No large, unrelated fireworks.
    g.make('Light in the current',windows,river)
    tender=empty('Last ferry',parent=river)
    b=Batch()
    b.box(0,0,.236,1.58,4.85,.49,0)
    b.box(0,0,.504,1.53,4.56,.047,13)
    b.box(0,-.013,.701,1.284,3.631,.374,6)
    b.box(0,-.019,.929,1.354,3.677,.149,2)
    b.box(0,.866,1.17,.878,1.3,.387,12)
    b.box(0,.9,1.415,.879,1.334,.115,1)
    b.box(0,-.257,1.49,.082,.09,.949,10)
    b.box(0,-.257,2,.172,.177,.146,7)
    for s in (-1,1):
        for i in range(9):b.box(.704*s,i*.409-1.61,.709,.096,.112,.45,1)
    b.make('Upper deck',windows,tender)
def play(f,t,g):
    v=(f-1039)/105
    u=.29*v+.71*(1-(1-v)**1.729)
    play_riverlight(21.46+(v-.5)*1.779,virtual(f),g)
    for x,y,r,i,phase in wavelets:
        a=.57+.43*sin(phase+u*7.31)
        dot2(g,x+.07*a,y+385,.202,r*a,m_i+i,.41)
    # Small V-shaped wake. It follows the bend, rather than scrolling a painted map.
    y0=161.56+4.276*v
    tender.location=(middle(y0)+.94,y0,.149)
    angle=-math.atan((middle(y0+.1)-middle(y0-.1))/.20)
    tender.rotation_euler.z=angle
    for i in range(166):
        a=(i/166+.386*v)%1
        dist=a*4.82+.152
        for s in (-1,1):
            px=middle(y0-dist)+.94+s*(1.106+dist*.723)+.147*sin(i*8.371+v*3.761)
            py=385+y0-dist-s*(.276+dist*.153)
            dot2(g,px,py,.152,(.164+.071*cos(i*4.382))*(1-a),m_i+(13 if a<.28 else 5 if i%6 else 3),.564)
    # Start on the nearer bend as our eye reacquires focus. The skyline opens out.
    shoot((-22.34+14.96*u,390.36+6.164*u,136.82+6.14*u),(-6.34+7.61*u,524.38+10.27*u,.61),37.61-6.46*u,(0,518.32,0),.087,-6.14+3.41*u)
    trace.update(boat_y=round(y0,3))
