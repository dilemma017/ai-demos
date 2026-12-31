"""The fuse stays on the near side of the silhouette, across from his mouth."""
include('breath')
def build_breath():
    # One continuous shape target across the cylinder, including both cheeks.
    global cheeks,coals
    build_lids()
    old=next(o for o in p.par.children if o.name.startswith('Hand rolled tube'))
    old.hide_render=True
    profile=[(.001,.109),(.463,.109),(.489,.118),(.497,.132),(.498,.171)]
    for j in range(51):
        z=.419+.0123*j
        profile.append((.498-.002*(z-.171)/1.182,z))
    profile.extend([(.496,1.353),(.49,1.408),(.01,1.41)])
    tube=lathe('The paper takes a breath',profile,teal,p.par,n=168)
    tube.shape_key_add(name='Rest')
    air=tube.shape_key_add(name='Full cheeks')
    for q in air.data:
        x,y,z=q.co
        a=math.atan2(x,-y)
        gain=exp(-((abs(a)-.471)/.344)**2-((z-.663)/.124)**2)
        gain*=smooth(.061,.244,abs(a))*smooth(.491,.577,z)*(1-smooth(.798,.969,z))
        # The little freckles are printed above the fold. Ease the bulge to zero at their seam.
        gain*=1-smooth(.544,.801,abs(a))
        q.co+=Vector((sin(a),-cos(a),.039))*(.089*gain)
    cheeks=[air]
    coals=glow('Kindling','E14209',.17)
    fxM.append(coals)
def prepare():
    build_breath()
    bottles[1].location.x+=.109
    key.location=(.383,-3.66,3.994);key.data.energy=202;aim(key,(2.288,.521,.957))
    fill.location=(4.626,-2.17,3.617);fill.data.energy=117;aim(fill,(2.383,.382,1.12))
    rim.location=(2.257,2.47,3.43);rim.data.energy=257;aim(rim,(2.2,.263,.93))
    edgeLight.location=(3.344,1.324,2.093);edgeLight.data.energy=56;aim(edgeLight,(2.113,.138,1.12))
    chin.location=(2.328,-1.561,.482);aim(chin,(2.2,.26,1))
    chin.data.energy=6
    sc.cycles.max_bounces=6;sc.cycles.transmission_bounces=6
    bs=coal.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*col('181526'),1)
def play(f,t,g):
    u=wicksec(f)
    breathe_garland(t)
    play_breath(u,virtual(f),g)
    # The char stays black until the orange glow works its way back up.
    blow=trace['puff'];wick=trace['wick']
    turnLight.location=p.tip.matrix_world.translation+Vector((.124,-.295,.183))
    turnLight.data.energy=2.68*wick
    fxlight.data.energy*=.86
    if 11.81<=u<13.81:
        for i in range(10):
            a=u-11.78-i*.012
            if not 0<a<.47:continue
            pos=p.tip.matrix_world.translation+Vector((a*(.622+i*.096),-.029-i*.013,.038+.23*sin(i*7)*a-2.161*a*a))
            fleck(g,pos,.008*(1-a/.47),18)
    # A slow dolly builds pressure immediately before his first puff.
    # Stay close for the false relief. The cut to launch provides the release.
    dep=smooth(10.023,11.51,u)
    air=smooth(11.48,11.86,u)*(1-smooth(12.05,12.611,u))
    slump=smooth(12.077,12.763,u)*(1-smooth(13.806,14.14,u))
    o=Vector((3.27-.18*dep,-4.417+.24*dep-.077*air,1.267-.083*slump))
    aimAt=Vector((2.352+.048*air,.042,.974+.046*dep-.128*slump-.033*blow))
    fp=Vector((2.382,-.311-.089*blow,1.037-.114*slump))
    shoot(o,aimAt,61.75+1.79*dep,fp,2.47)
    # Update aperture orientation in the final camera without applying lid motion twice.
    for e in p.eyes:
        op=e.scl.scale.z
        if op>.14:e.look.location.z/=.38+.62*op
    fit_lids()
