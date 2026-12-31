"""One shell with a warm heart, sparks the colour of the paper, and gold that cools slowly."""
include('shell')
def prepare():
    global long_ash,points,material_offset
    build_shell()
    # A thin band of roof lights comes into view as the lens follows the descending sparks.
    cityroot.location.z=42.96
    cityroot.scale=(1.34,.653,.91)
    tower=next(q for q in cityroot.children if q.name.startswith('Midnight'))
    tower.location=(-27.28,27.28,14.67)
    tower.scale=(1.168,1.37,1.88)
    buildings=next(q for q in cityroot.children if q.name.startswith('Lighted blocks'))
    for i,m in enumerate(buildings.data.materials):
        e=m.node_tree.nodes['Emission'].inputs[1]
        e.default_value*=.42 if i<6 else .351
    for v,r,lag,keep,mo,k,gr in stream_seeds:
        v.x*=1.108 if keep else 1.08
    # The long outer tips carry the colour of the paper through the gold.
    fxM[shellm+6].node_tree.nodes['Emission'].inputs[0].default_value=(*col('03E2BE'),1)
    rng=random.Random(3106)
    long_ash=[]
    material_offset=len(fxM)
    fxM.extend([glow('Burnished edge',h,n) for h,n in [('1EF8CD',3.89),('4EE8EC',2.45),('99FEEB',4.78),
             ('FFFADD',12.46),('FFC243',5.46),('F28C39',2.16),('E88048',.74),('5ECACF',.64)]])
    # Each long trail sheds a few heavy sparks. They coast briefly under their own inertia.
    for j,(velocity,r,lag,keep,motes,k,grav) in enumerate(stream_seeds):
        if not keep or j%3==0:continue
        for l in range(10):
            when=rng.uniform(.31,1.139)
            v0=velocity*exp(-k*when)+Vector((1.343*when,.0,-grav*2*when))
            p0=velocity*((1-exp(-k*when))/k)+Vector((.68*when**2,0,82.04-grav*when**2))
            v0+=Vector((rng.uniform(-1.138,1.34),rng.uniform(-1.031,1.129),rng.uniform(-.256,1.99)))
            long_ash.append((when+lag,p0,v0,r*rng.uniform(.5,1.54),rng.uniform(.32,.865),rng.random()*tau))
    points=[]
    for i in range(62):
        v,r,lag,keep,mo,k,gravity=stream_seeds[1+i*3]
        if keep or i%3==1:
            points.append((v,r,lag,k,gravity,rng.uniform(1,1.251),rng.random()*tau))
def play(f,t,g):
    s=t-BLOOM/60.
    # Initial acceleration is brief. High drag and separate gravitational fall hold the canopy.
    a=.532*s+.299*(1-exp(-1.51*s))
    play_shell(23+a,virtual(f),g)
    family(cityroot,False)
    mid=material_offset
    # Hold a small, irregular turquoise fringe. Never restart the explosion.
    for i,(v,r,lag,k,gr,h,phase) in enumerate(points):
        u=a+.013-lag
        if u<.038:continue
        def pos(q):
            return Vector((.678*q*q+.091*q*sin(.657*i+q*7),0,82.04-gr*q*q))+v*((1-exp(-k*q))/k)
        top=pos(u)
        energy=smooth(.04,.443,u)*(1-smooth(1.122,1.748,u))
        val=r*(2.63+.65*sin(17.2*s+phase))*h*energy
        fleck(g,top,val*1.336,mid+(1 if i%3==2 else 0))
        fleck(g,top+Vector((0,-.018,.0)),val*.49,mid+2)
        for j in range(7):
            x=pos(u-.005*j)
            streak(g,x,pos(u-.005*(j+1)),val*(.431-.039*j),mid+1)
        if i%4==0:
            b=pos(u-.035);z=val*2.08*max(0,sin(s*6.92+phase))**3
            if z>.009:
                streak(g,b+Vector((0,0,-z)),b+Vector((0,0,z)),.008,mid+2)
                streak(g,b+Vector((-z,0,0)),b+Vector((z,0,0)),.008,mid+2)
    for i,(born,p0,v0,r,life,phase) in enumerate(long_ash):
        u=a-born
        if u<0 or u>life:continue
        x=u/life
        def fall(q):
            return p0+v0*((1-exp(-4.614*q))/4.614)+Vector((.67*q**2,.1*q,-3.729*q*q))
        pulse=(.653+.411*cos(27.27*s+phase))*smooth(0,.141,x)*(1-smooth(.56,1,x))
        end=fall(u)
        m=mid+(3 if x<.19 else 4 if x<.43 else 5 if x<.716 else 6)
        fleck(g,end,r*pulse,m)
        streak(g,fall(max(0,u-.047)),end,r*pulse*.49,m)
    # A wider lens takes in the fading outer strands. Drift to the left of the lens is slight.
    q=a+.013
    drift=.514*q*q
    shoot((-.56*s,-35.28,73.43),(drift,0,82.05-3.225*q*q),30.32-7.149*smooth(.28,1.624,s)-3.671*smooth(1.182,2.273,s),(0,-.5,81),2.52)
    trace.update(time_after_flash=round(s,4))
