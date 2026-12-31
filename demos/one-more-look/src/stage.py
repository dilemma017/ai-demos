# The shooting stage. Coordinates match the approved first look, +Z is up.
def make_stage():
    global p,embers,driftmat,trace,halos,roofmarks,fxhit
    p=pip
    # Extra intensities for the near-field flame and small embers.
    fxM.extend([glow('Tail',h,n) for h,n in [('FFBC42',3.3),('FA450B',1.8),('F8500D',5.8),('FFED9F',45),('EF862E',.5),('FFC751',13),('0BC7B4',2.45),('FFEEB7',6),('FFCC74',.81),('D3430A',.28),('FFA023',2.1)]])
    # Hide the emitter itself on indirect rays. Directly controlled practical lights give the bounce.
    fxhit=lamp('Coal light',(0,0,0),'FF7722',0,.106)
    roofmarks=(key,fill,rim)
    # Smoke is a stack of three-dimensional soft edged billows, thinner as it disperses.
    m=smokepuffs[0].data.materials[0]
    # A true sphere has constant distance from its centre. Fade by the actual ray angle.
    geo=shader(m,'ShaderNodeNewGeometry',-1370,-624)
    dot=shader(m,'ShaderNodeVectorMath',-1090,-624);dot.operation='DOT_PRODUCT'
    ln=m.node_tree.links.new
    ln(geo.outputs['Normal'],dot.inputs[0]);ln(geo.outputs['Incoming'],dot.inputs[1])
    absolute=shader(m,'ShaderNodeMath',-879,-624);absolute.operation='ABSOLUTE'
    ln(dot.outputs['Value'],absolute.inputs[0])
    fade=next(n for n in m.node_tree.nodes if n.type=='MATH' and n.operation=='SUBTRACT')
    fade.operation='POWER'
    for lnk in list(fade.inputs[1].links):m.node_tree.links.remove(lnk)
    ln(absolute.outputs[0],fade.inputs[0]);fade.inputs[1].default_value=2.42
    next(n for n in m.node_tree.nodes if n.type=='BSDF_TRANSPARENT').inputs[0].default_value=(1,1,1,1)
    puffmat=[]
    for j,obj in enumerate(smokepuffs):
        obj.material_slots[0].link='OBJECT';m2=m.copy();obj.material_slots[0].material=m2
        mx=next(n for n in m2.node_tree.nodes if n.type=='MIX_SHADER')
        node=shader(m2,'ShaderNodeMath',-220,60);node.operation='MULTIPLY'
        m2.node_tree.links.new(mx.inputs[0].links[0].from_socket,node.inputs[0])
        m2.node_tree.links.new(node.outputs[0],mx.inputs[0]);node.inputs[1].default_value=1
        puffmat.append((node.inputs[1],next(n for n in m2.node_tree.nodes if n.type=='EMISSION')))
    globals()['puffmat']=puffmat
def begin_shot(f):
    set_stage(f)
    fxhit.data.energy=0
    sc.cycles.transparent_max_bounces=26
    sc.cycles.sample_clamp_direct=0
    family(starfield,not (900<=f<1450))
    family(cityroot,1259<=f<1327 or 1380<=f<1450)
    for i,b in enumerate(gang):
        if i:family(b.base,f>=[0,436,338,246][i])
    # Browser-independent pose checks are recorded alongside actual render times.
def puff(j,origin,r,strength,h='B5A7B6',energy=1.0):
    ob=smokepuffs[j]
    if strength<.001:ob.hide_render=True;return
    ob.hide_render=False;ob.location=origin
    ob.scale=(r,r*.87,r*1.14) if not isinstance(r,tuple) else r
    ob.rotation_euler=(j*3.1,.2*j,j*.37)
    puffmat[j][0].default_value=.263*strength
    emitnode=puffmat[j][1];emitnode.inputs[0].default_value=(*col(h),1);emitnode.inputs[1].default_value=energy
def gait(t,q):return .5+.5*cos(tau*t*q)
def blink(t,center,span=.096):return smooth(.016,span,abs(t-center))
def tw(t,hz=53):return sin(t*hz)+.53*sin(t*hz*1.41+.33)
def coalWhere(r):
    bpy.context.view_layer.update()
    return r.tip.matrix_world.translation.copy()
def setMouth(b,width,bend=0,tilt=0,offset=0):
    # Continuously curve the corners while preserving contact with the cylinder.
    expression(b,True,0)
    for j,a in enumerate((-.98,-.65,0,.65,.98)):
        bp=b.smile.data.splines[0].bezier_points[j]
        x=width*a+offset
        bp.co=(x,-.503+x*x,.659+bend*a*a+tilt*a)
    b.smile.data.bevel_depth=.016
def squash(b,x,y,z):b.par.scale=(x,y,z)
def pipLids(aperture,xx,yy,fear,cross=0):
    if not isinstance(aperture,tuple):aperture=(aperture,)*2
    for op,e in zip(aperture,p.eyes):
        e.scl.scale.y=1.0
        gaze(e,xx,yy,op,fear,cross)
        if op<.15:
            e.scl.scale=(.0001,)*3
            # Hide every part of the iris including its emissive glints.
            e.scl.location.y=.29
    assert all((op<.15 and e.scl.scale.z<.001) or (op>=.15 and e.scl.scale.y>.999 and e.scl.scale.x>.90) for e,op in zip(p.eyes,aperture))
    trace.update(lids=[round(u,4) for u in aperture],gaze=[round(xx,3),round(yy,3)])
def streamer(g,origin,v,age,tail,rad0,colidx,down=2.5):
    def at(q):
        return origin+v*(.68*(1-exp(-1.6*q)))+Vector((.21*q*q,0,-down*q*q))
    a=at(max(0,age-tail));b=at(age)
    streak(g,a,b,rad0,colidx)
    fleck(g,b,1.31*rad0,colidx)
def emberhead(g,tip,r,c=12):
    # Slightly irregular glowing bead with a smaller, hotter center.
    for i in range(9):
        a=tau*i/9
        fleck(g,tip+Vector((cos(a)*r*.58,-.003,sin(a)*r*.71)),r*.78,c)
    fleck(g,tip+Vector((0,-.008,0)),r*.86,3)
def jetcone(g,origin,t,power,r=1.0):
    if power<=.002:return
    rng=random.Random(49447)
    for i in range(221):
        h=rng.uniform(.09,.47)
        u=(rng.random()+t/h)%1
        a=rng.random()*tau+t*.024
        d=rng.uniform(.07,1.05)*r
        c=(3 if u<.26 else 2 if u<.47 else 1 if u<.72 else 0)
        v=Vector((cos(a)*d,sin(a)*d,-rng.uniform(1.7,4.3)*r))
        streamer(g,origin,v*power,u,rng.uniform(.036,.104),rng.uniform(.003,.019)*(1-u*.97)*power,c,1.5*power)
    for j in range(56):
        u=(j/56+t*4)%1
        a=j*7.27
        d=.085*power*(1-u)*r
        pos=origin+Vector((d*cos(a),d*sin(a),-.66*u*power))
        streak(g,pos,pos+Vector((0,0,-.21*power*r)),.032*(1-u)*power,12 if u<.54 else 4)
    for j in range(10):
        u=(j/10+t*2.15)%1
        puff(j,origin+Vector((u*(.65+.08*sin(j)),u*.36,-2.36*u)),(.139+.46*u)*r*power,.83*power*sin(pi*u),'FFCFAD',1.1)
    fxlight.location=origin+Vector((0,-.127,-.157));fxlight.data.energy=49*power*(1+.19*sin(87*t))
