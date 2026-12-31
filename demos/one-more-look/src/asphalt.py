"""Layers below the coping. Haze increases with distance. Pools of light travel with the cars."""
def pools(name,c,hot,axis,bleed):
    m=glow(name,c,hot)
    fn=m.node_tree;link=fn.links.new
    tc=shader(m,'ShaderNodeTexCoord',-1260,7)
    sub=shader(m,'ShaderNodeVectorMath',-1000,7)
    sub.operation='SUBTRACT';sub.inputs[1].default_value=axis
    link(tc.outputs['Generated'],sub.inputs[0])
    dist=shader(m,'ShaderNodeVectorMath',-800,7)
    plane=shader(m,'ShaderNodeVectorMath',-884,-168);plane.operation='MULTIPLY'
    plane.inputs[1].default_value=(1,1,0);link(sub.outputs[0],plane.inputs[0])
    dist.operation='LENGTH';link(plane.outputs[0],dist.inputs[0])
    ramp=shader(m,'ShaderNodeValToRGB',-617,7);link(dist.outputs['Value'],ramp.inputs[0])
    ramp.color_ramp.interpolation='EASE'
    a,b=ramp.color_ramp.elements;a.position=0;b.position=bleed
    a.color=(1,1,1,1);b.color=(0,0,0,1)
    transparent=shader(m,'ShaderNodeBsdfTransparent',-290,-113)
    mx=shader(m,'ShaderNodeMixShader',19,14)
    out=fn.nodes['Material Output'];out.location=(242,18)
    link(ramp.outputs[0],mx.inputs[0]);link(transparent.outputs[0],mx.inputs[1])
    link(fn.nodes['Emission'].outputs[0],mx.inputs[2]);link(mx.outputs[0],out.inputs[0])
    return m
def deep_street():
    blocks=next(ob for ob in streets.children if ob.name.startswith('Streets below'))
    ms=list(blocks.data.materials)
    # A quivering film of light on the pavement and darker, cooler distant windows.
    for i,c in [(0,'0E1728'),(1,'21354E'),(2,'2F425D'),(3,'5D6981'),(4,'F0AE5B'),(5,'121528'),(6,'192338'),(7,'191D30'),(8,'F8A529'),(9,'FFD698'),(11,'73BCF0'),(12,'F3AB51'),(13,'FF963D')]:
        m=ms[i];tree=m.node_tree;link=tree.links.new
        em=tree.nodes['Emission'];em.inputs[0].default_value=(*col(c),1)
        if i==0 or i in (2,3,5,6,7,11,12,13):
            pos=shader(m,'ShaderNodeNewGeometry',-1440,260)
            noise=shader(m,'ShaderNodeTexNoise',-1150,260)
            noise.inputs['Scale'].default_value=1.81 if i==0 else .236
            noise.inputs['Detail'].default_value=4.2
            link(pos.outputs['Position'],noise.inputs[0])
            strength=shader(m,'ShaderNodeMath',-850,260);strength.operation='MULTIPLY_ADD'
            gain=em.inputs[1].default_value
            strength.inputs[1].default_value=gain*(2.15 if i==0 else 1.29)
            strength.inputs[2].default_value=gain*(.24 if i==0 else .173)
            link(noise.outputs[0],strength.inputs[0]);link(strength.outputs[0],em.inputs[1])
        if i in (2,5,6,7):
            camd=shader(m,'ShaderNodeCameraData',-1210,63)
            mixnode=shader(m,'ShaderNodeMath',-951,-86);mixnode.operation='MULTIPLY_ADD'
            mixnode.inputs[1].default_value=.00761;mixnode.inputs[2].default_value=-.212
            mixnode.use_clamp=True
            light=shader(m,'ShaderNodeMixRGB',-703,-75)
            light.inputs[1].default_value=(*col(c),1)
            light.inputs[2].default_value=(*col('455180'),1)
            link(camd.outputs['View Distance'],mixnode.inputs[0]);link(mixnode.outputs[0],light.inputs[0])
            link(light.outputs[0],em.inputs[0])
    beam=pools('Wet pavement','FFCA82',1.88,(.011,.5,.5),.577)
    tail=pools('Brake light on asphalt','FF2827',.96,(.84,.5,.5),.52)
    shadow=pools('Tyre contact','090B21',.44,(.5,.5,.5),.616)
    def patch(parent,m,x,y,z,w,h,near=.5):
        g=Batch()
        g.quad([(x-w,y-h*near,z),(x+w,y-h,z),(x+w,y+h,z),(x-w,y+h*near,z)],0)
        ob=g.make('Rain sheen',m,parent)
        ob.visible_shadow=ob.visible_diffuse=False
    for car,x,v in cars:
        # Use the actual emitting lamps at the bumper. The old opaque stripes hid the shadow.
        for poly in car.data.polygons:
            if all(abs(car.data.vertices[k].co.z-.1)<.01 for k in poly.vertices):
                for k in poly.vertices:car.data.vertices[k].co.z=-.44
        patch(car,shadow,0,0,.138,2.38,1.19,1)
        for sign in (-1,1):
            patch(car,beam,3.911,sign*.468,.152,2.44,1.02,.148)
            patch(car,tail,-2.62,sign*.468,.151,1.237,.426,1)
            oval('Headlamp',(1.706,sign*.46,.65),(.144,.17,.127),ms[9],car,12)
            oval('Tail light',(-1.688,sign*.46,.668),(.185,.2,.16),ms[10],car,12)
    # Warmer, interrupted side streets, with a different scale of tiny paired vehicle lamps.
    rng=random.Random(27723);group=Batch()
    lamp_colour=pools('Amber from above','FF8935',.521,(.5,.5,.5),.502)
    for j in range(24):
        y=-5.4-3*j
        if -26<y<-10 or -57<y<-41:continue
        for sign in (-1,1):
            x=6+sign*5.61
            if j%2==0:
                patch(streets,lamp_colour,x,y,-73.838,3.07,3.758,1)
                group.box(x,y,-72.29,.061,.061,3.47,6)
                group.box(x,y,-70.59,.23,.39,.175,8)
            if j%4==0 or j%5==1:
                x=6+sign*rng.choice([1.37,4.11])
                z=-73.82
                group.box(x,y,z+.51,1.48,3.42,.823,6)
                group.box(x,y,z+.932,1.198,2.215,.361,rng.choice([1,4,7,12]))
                group.box(x,y+.053,z+1.179,1.25,1.235,.19,1)
                for side in (-1,1):
                    group.box(x+side*.49,y+sign*1.766,z+.651,.33,.31,.22,9)
                    group.box(x+side*.49,y-sign*1.766,z+.651,.33,.31,.22,10)
    group.make('Parked cars',ms,streets)
    # Gloss on the tar and two colours of beacon for the upper stories.
    for i in range(7):
        x=rng.choice([.484,11.44]);y=-17+rng.choice([-1,1])*rng.uniform(5.41,7.87)
        patch(streets,lamp_colour,x,y,-73.83,1.72,1.79,1)
