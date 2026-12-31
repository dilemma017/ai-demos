"""Stay beside him. The passing air is the fastest object in the shot."""
include('flight')
include('trails')
def prepare():
    global specks,reflection_mats,skySheen,towers,rush,starshell,low_city
    build_flight()
    if unitname=='answer':
        # The light grows through the visible foil. A dark emitter would briefly hide it.
        film=belly.node_tree
        transmit=shader(belly,'ShaderNodeBsdfTransparent',0,170)
        transmit.inputs[0].default_value=(1,1,1,1)
        addlight=shader(belly,'ShaderNodeAddShader',212,275)
        film.links.new(film.nodes.get('Emission').outputs[0],addlight.inputs[0])
        film.links.new(transmit.outputs[0],addlight.inputs[1])
        film.links.new(addlight.outputs[0],film.nodes.get('Material Output').inputs[0])
    edgeLight.data.energy=0;chin.data.energy=0
    # In the upper half of the sky the brightest points are still only fireflies.
    starshell=empty('Winter dust')
    skyMats=[glow('Night air',c,lev) for c,lev in [('6399D7',.855),('78BCE5',1.004),('D2F7FF',2.44),('FCC68A',1.88)]]
    rng=random.Random(631)
    group=Batch()
    for j in range(729):
        x=rng.uniform(-119,76);z=rng.uniform(46,125)
        r=rng.uniform(.016,.099)
        idx=rng.choices(range(4),[6,4,1,1])[0]
        if j%19==0:
            star(group,x,106,z,r*1.52,0,idx)
        else:
            group.quad([(x+u*r,106,z+v*r) for u,v in [(0,-1),(1,0),(0,1),(-1,0)]],idx)
    group.make('Higher stars',skyMats,starshell)
    # The window reflection is actually a tiny curved strand, on the glossy surface of each eye.
    specks=[]
    reflection_mats=[glow('Reflected embankment',h,v) for h,v in [('FFE2A3',3.3),('FF9E31',2.1),('5BFFE8',1.74)]]
    for e in p.eyes:
        holder=empty('Near bank',parent=e.look)
        for i in range(-5,6):
            a=i/5
            px=.072*a
            pz=-.042+.034*a*a-.017*(i==1)
            py=-.141-.039*sqrt(max(.01,1-(px/.102)**2-((pz-.012)/.127)**2))
            r=.0044+.0019*(i%3==0)
            if i==1:r=.0078
            obj=oval('River reflected',(px,py-.00074,pz),(r,r*.48,r*.832),reflection_mats[(2 if i in (-4,4) else 0 if i%2 else 1)],holder,12)
            obj.visible_shadow=False;obj.visible_diffuse=False
        specks.append(holder)
    # A gradient over the city separates every layer, keeping his eyes readable during flight.
    seen=set()
    for obj in streetwalls.children:
        for i,m in enumerate(obj.data.materials):
            if m in seen:continue
            seen.add(m)
            m.node_tree.nodes.get('Emission').inputs[1].default_value*=.68 if i in (6,7,8,10,13) else .838
    if unitname!='climb':return
    # Expose for the sky, with one nearer tower passing to each side.
    windows=[glow('Speeding building',c,e) for c,e in [('101D38',1),('17243F',1),('3D5572',1),('2A4A67',1),
         ('00D8DC',2),('F69C39',2.1),('F7B440',4.3),('8FDFFF',2.24),('314E7B',1.04),('B13B21',2.4)]]
    for side,dep,h in [(-1,8.94,15.92),(1,10.64,24.6)]:
        group=Batch();xc=-.43*dep+side*7.18
        group.box(xc,dep,h-20,5.08,4.36,40,0)
        for j in range(9):
            x=xc+.586*(j-4)
            group.box(x,dep-2.21,h-20,.077,.089,40.076,2)
            if j<8:
                for i in range(31):
                    c=rng.choices([5,6,7,8,1,3],[8,6,4,11,24,16])[0]
                    group.box(x+.289,dep-2.20,h-.48-.851*i,.49,.038,.49,c)
        for i in range(42):
            group.box(xc,dep,h-.847*i,5.16,4.58,.116,2 if i%6 else (6 if side>0 else 4))
        for j in range(8):
            group.box(xc-side*2.554,dep+.54*(j-3.5),h-20,.108,.103,40,3 if j%3 else 2)
        group.box(xc,dep,h+.31,4.79,4.17,.54,1)
        group.box(xc,dep,h+.553,4.823,4.19,.079,4 if side<0 else 6)
        group.box(xc,dep,h+1.702,.15,.15,2.38,2)
        group.box(xc,dep,h+2.876,.197,.193,.227,9)
        ob=group.make('Tower crown',windows,streetwalls)
        ob.visible_shadow=False;ob.visible_diffuse=False
    # Short physical shutter on the rushing street. No frame interpolation.
    sc.render.use_motion_blur=True
    sc.render.motion_blur_shutter=.412
    sc.frame_start=0;sc.frame_end=END-1
    for ob in (streetwalls,cityroot):
        pos=ob.location.copy()
        for f in range(705,975):
            z=rise_height(flightsec(f)-15)
            ob.location.z=pos.z-z
            ob.keyframe_insert('location',index=2,frame=f)
        ob.delta_location.z=0
    sc.frame_set(708)
def reflections(t,f):
    age=(f-1144)/60
    for j,(e,h) in enumerate(zip(p.eyes,specks)):
        progress=smooth(.038+.329*j,.439+.288*j,age)
        visible=(e.scl.scale.z>.645 and f>=1144)
        family(h,not visible)
        e.look.hide_render=False
        h.scale=(.96,.996,max(progress,.001))
        h.location=(.004*sin(age*4),-.002-.002*progress,.004*sin(age*5.2+.63))
        for ob in h.children:ob.hide_render=not visible
        if age>=0:
            for ob in e.look.children:
                if ob.name.startswith('Window reflection'):
                    r=1-.18*progress
                    ob.scale=(.033*r,.012,.037*r)
def play(f,t,g):
    if unitname=='climb':
        u=flightsec(f)
        sc.frame_set(f)
        # Recenter for this exposure, leaving the true subframe blur on the set.
        for ob in (streetwalls,cityroot):ob.delta_location.z=rise_height(u-15)
    elif unitname=='peek':
        u=20+(f-HUSH)/60
    else:
        z=(f-1144)/106
        u=22.1166666667+.8833333333*(z+.035*sin(2*tau*z))
    play_flight(u,virtual(f),g)
    # Roll the smouldered end in towards the seam before the close-up.
    p.fuse.scale*=(1-.947*smooth(15.06,15.653,u))
    reflections(u,f)
    if unitname=='climb':
        cam.data.dof.aperture_fstop=.524+.248*smooth(17,18.678,u)+1.579*smooth(18.64,20.0,u)
        if trace['thrust']>.001:
            colour_jet(g,p.base.location+Vector((0,.027,.093)),t,trace['thrust']*.624,1.18)
        # Alternating ribbons of amber and blue as lit windows slip past.
        key.data.energy*=.905
        passage=.957*exp(-((u-15.846)/.161)**2)+.871*exp(-((u-16.606)/.156)**2)+.457*exp(-((u-17.234)/.255)**2)
        turnLight.location=p.base.location+Vector((-1.021,-.825,1.078))
        turnLight.data.energy=41*passage
        edgeLight.location=p.base.location+Vector((1.879,.132,1.325));aim(edgeLight,p.base.location+Vector((0,0,.958)))
        edgeLight.data.energy=65*exp(-((u-16.28)/.298)**2)+47*exp(-((u-17.074)/.253)**2)
    if unitname=='answer':
        a=(f-1144)/60
        cam.data.lens*=.883+.117*smooth(.163,1.321,a)
        # First he leans, then he catches himself. This time he chooses to lean farther.
        hesitate=.072*exp(-((a-.765)/.14)**2)
        more=smooth(.853,1.362,a)
        p.par.rotation_euler.x+=.052*more-hesitate
        p.par.rotation_euler.y-=.036*sin(a*3.23)
        p.hat.rotation_euler.x+=.041*sin(a*5.86)*smooth(.141,.719,a)
        p.hat.rotation_euler.y+=.034*sin(a*4.881)
        for i,fl in enumerate(p.fins):
            fl.rotation_euler.y-=(2*i-1)*(.093*exp(-((a-1.228-i*.086)/.172)**2))
        trace['lean']=round(p.par.rotation_euler.x,4)
        trace['second_look']=round(more,3)
        if u<22.848:
            lower.data.energy*=.85+.11*more
    if unitname in ('answer','peek'):
        # The gentle colour change comes from the river far below.
        rim.data.color=col('86EDFF')
        lower.data.color=col('FFA637')
        low=.65+.35*smooth(20.556,20.932,u)
        fill.data.energy*=.964
        if u<22.851:lower.data.energy*=low
