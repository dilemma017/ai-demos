def studio_lights():
    # Keep the warm key on the paper. A cooler kick separates the fold from the roof.
    global edgeLight,chin,turnLight,glassTint
    key.data.energy=292;key.data.color=col('FFD4AA')
    key.location=(-3.77,-4.75,4.02);aim(key,(-.37,0,1.08))
    fill.data.energy=172;fill.data.color=col('91CFFF')
    rim.data.energy=392;rim.data.color=col('FF9143')
    edgeLight=lamp('Fold light',(3.46,1.49,2.77),'62D7FF',129,.86,(.41,.03,1))
    chin=lamp('Bounce from parapet',(.1,-1.79,.366),'FFAE63',7,1.28,(0,.02,1.21))
    turnLight=lamp('Light of a departing friend',(-1.39,-.605,.329),'FFA84D',0,.54)
    glassTint=[]
    for i,b in enumerate(bottles):
        mat=next(o for o in b.children if o.name.startswith('Blown glass')).data.materials[0]
        bs=mat.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Roughness'].default_value=.103
        bs.inputs['Coat Roughness'].default_value=.088
        bs.inputs['Coat Weight'].default_value=.256
        glassTint.append(bs)
    # City belongs several stops below the practical lamps.
    windowbank=next(ob for ob in cityroot.children if ob.name.startswith('Lighted blocks'))
    for i,m in enumerate(windowbank.data.materials):
        e=m.node_tree.nodes['Emission'].inputs[1]
        e.default_value*=.68 if i<6 else [.53,.54,.67,.59,.63,.78,1.02,.52,.61][i-6]
    for b in bulbs:
        b.rotation_euler.y=.12*sin(b.location.x*3.17)
    # Small shaft of warm light through each mouth of the bottle.
    for i,b in enumerate(bottles):
        a,b1,z=b.location
        lamp('Bottle edge',(a+.05,b1+.66,.59),('73DFFF','FFA852')[i],2.08,.32,parent=brickset)
    # Hand-made highlights and fibre ends along the tube seam.
    for i,m in enumerate([teal,teal2,copper]):
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Sheen Weight'].default_value=(.105,.075,.025)[i]
        bs.inputs['Sheen Roughness'].default_value=.64
    for b in gang:
        for i in range(2):
            a=(-1 if i==0 else 1)
            path('Glued paper edge',[(.497*sin(a*(1.182+.24*q)),-.497*cos(a*(1.182+.24*q)),.53+q*.765) for q in (0,.25,.5,.75,1)],.0029,teal2 if b==p else lining,b.par,True,[.01,.5,.81,.45,.04])
    sc.cycles.glossy_bounces=3
    labels()
def labels():
    # The same printer made the labels for all three "bottles".
    printink=mat('Green ink on copper','14464D',.26,.47,.42)
    def badge(parent,r,z,angle,size):
        g=Batch()
        for d in (-1,1):
            t=angle+.41*d
            star(g,r*sin(t),-r*cos(t),z,.319*size,t,1,4)
        star(g,r*sin(angle),-r*cos(angle),z,size,angle,0,5)
        g.make('Star in the label',[printink,bronze],parent)
    badge(p.par,.509,.407,-.174,.055)
    for i,b in enumerate(bottles):
        z=.262+.013*i
        band('Printed gold wrapper',z,.141,.344,foil,b)
        band('Cambric top edge',z+.153,.011,.345,gold,b)
        band('Cambric bottom edge',z-.019,.011,.345,gold,b)
        band('Band on the neck',1.598,.049,.15,foil,b)
        band('Line on neck',1.573,.012,.15,gold,b)
        g=Batch()
        for j in range(34):
            a=tau*j/34
            g.quad([(.346*sin(a+u),-.346*cos(a+u),z+.017+q) for u,q in [(-.041,0),(.041,0),(.041,.009),(-.041,.009)]])
        g.make('Stitches',bronze,b)
        badge(b,.348,z+.079,.052-.162*i,.049)
    # Keep the clock face off the tip of his cone.
    if unitname in ('friends','bottles','glow','wick'):
        tower=next(q for q in cityroot.children if q.name.startswith('Midnight'))
        tower.location.x={'friends':-.308,'bottles':-5.562,'glow':-5.562,'wick':4.944}[unitname]
        if unitname=='bottles':tower.location.z-=.972
def breathe_garland(t,weight=1):
    for j,b in enumerate(bulbs):
        b.rotation_euler.y=weight*(.106*sin(2.84*t+j*1.41)+.034*sin(t*4.31+j*.57))
        b.rotation_euler.x=.096*cos(2.69*t+j*1.721)
def keepfeet(actor,margin=.01):
    # Ground the lowest of the two fin tips as the paper tube pitches.
    M=actor.par.rotation_euler.to_matrix()
    bottom=min(.12*actor.par.scale.z-.49*abs(sin(actor.par.rotation_euler.x)),.12*actor.par.scale.z-.47*abs(sin(actor.par.rotation_euler.y)))
    for i,h in enumerate(actor.fins):
        for v in [(1 if i else -1)*.331,(1 if i else -1)*.029]:
            pt=h.rotation_euler.to_matrix()@Vector((v,-.287 if abs(v)>.13 else -.189,-.523 if abs(v)>.13 else -.443))+h.location
            bottom=min(bottom,(M@Vector([s*x for s,x in zip(actor.par.scale,pt)])).z)
    actor.base.location.z=margin-bottom*actor.base.scale.z
def reflection_fire(t,power,x):
    turnLight.location=(x,-.717,.32+min(.9,t*4.1))
    turnLight.data.energy=44*power*(1+.094*sin(72*t))
def colour_jet(g,origin,t,amt,drift=1.):
    # Glowing saturated particles with an outer cone of sparks bouncing off the coping.
    if amt<=.001:return
    rng=random.Random(6064)
    for j in range(124):
        period=rng.uniform(.09,.56)
        u=(rng.random()+t/period)%1
        direction=rng.uniform(0,tau)
        reach=rng.uniform(.24,1.04)
        def where(q):
            return origin+Vector((cos(direction)*q*reach*drift,sin(direction)*q*.52,-q*(1.86+.84*reach)-q*q*.87))
        point=where(u)
        if point.z<.02:continue
        point2=where(max(0,u-.037))
        r=amt*(1-.83*u)*rng.uniform(.003,.011)
        streak(g,point2,point,r,4 if u<.26 else 2 if u<.58 else 1)
        if j%3==0:fleck(g,point,1.3*r,3 if u<.23 else 2)
def isolate_fuse(actor):
    for o in actor.fuse.children_recursive:
        if o.type=='CURVE':
            o.material_slots[0].link='OBJECT';o.material_slots[0].material=coal
