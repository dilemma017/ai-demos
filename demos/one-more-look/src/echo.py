# Back at rocket eye level. The two empty soda bottles catch the last fall of sparks.
def build_echo():
    global aurum,wash,bottle_lights,endTrails,tailmat
    global glasses,lightsInBottles
    sc.cycles.max_bounces=8;sc.cycles.transmission_bounces=8
    lightsInBottles=glow('Trapped gleams','FFB335',1)
    glasses=[]
    for b in bottles:
        glass=next(o for o in b.children if o.name.startswith('Blown glass'))
        matG=glass.data.materials[0]
        bs=matG.node_tree.nodes.get('Principled BSDF')
        glasses.append((bs,tuple(bs.inputs['Base Color'].default_value[:3])))
        bs.inputs['Emission Color'].default_value=(*col('FF870D'),1)
        bs.inputs['Roughness'].default_value=.092
        bs.inputs['Coat Roughness'].default_value=.083
        bs.inputs['Coat Weight'].default_value=.221
        bs.inputs['Transmission Weight'].default_value=.94
        # Pinstriped reflections on the inner back curve of the glass.
        for j in range(7):
            a=.68+j*.327
            pts=[(x*cos(a),x*sin(a),h) for x,h in [(.261,.153),(.283,.211),(.294,.852),(.282,.963),(.234,1.072),(.13,1.246),(.098,1.39),(.094,1.593)]]
            path('Internal gleam',pts,.009 if j%3 else .018,lightsInBottles,b,True,[.04,.562,.69,.965,.361,.268,.141,.02])
        band('Golden lower rim',.115,.018,.28,lightsInBottles,b)
    # Keep the source of the glints off camera. Its warm and cool trails are
    # reflected by the curvature of the two thin glass walls.
    global glass_sparks
    glass_sparks=empty('Trails in glass')
    spark_g=glow('Gold reflection','FFAB26',36)
    spark_w=glow('Incandescent reflection','FFF0BE',52)
    spark_t=glow('Teal reflection','67F6CE',8)
    for i in range(19):
        pts=[];ang=(i+.5)*tau/19
        for j in range(23):
            u=j/22
            dist=(.5+3.558*u)*(.81+.19*cos(i*27.15))
            pts.append((dist*cos(ang),0,.87*dist*sin(ang)-1.51*u**2))
        ob=path('Arc reflected',pts,.031+.021*(i%3==2),spark_g if i%3 else spark_w,glass_sparks,True,[.18+.82*(j/22) for j in range(23)])
        ob.visible_camera=False;ob.visible_shadow=False;ob.visible_diffuse=False
        tip=oval('Teal falloff',pts[-1],.097,spark_t,glass_sparks,9)
        tip.visible_camera=False;tip.visible_shadow=False;tip.visible_diffuse=False
    wash=lamp('Golden sweep',(-1,1,1),'FFB446',0,1.31,(2.21,.36,.19))
    aurum=lamp('The gap',(2.21,.46,1.7),'FFAD3A',0,.749,(2.21,.28,.22))
    bottle_lights=[]
    for b in bottles:
        x,y,z=b.location
        bottle_lights.append(lamp('Glow through glass',(x,y+.557,1.06),'FFB236',0,.349))
    tailmat=len(fxM)
    fxM.extend([glow('Motes',h,n) for h,n in [('FF982D',4.2),('FFBB42',6.9),('FFDB8F',9.6),('06DBC1',1.74),('F08020',.51),('FFC167',1.47)]])
    rng=random.Random(1449);endTrails=[]
    for i in range(67):
        x=rng.uniform(-17.2,12.4);d=rng.uniform(12.1,22.64)
        born=rng.uniform(-.33,.266)
        endTrails.append((x,d,born,rng.uniform(3.26,7.88),rng.uniform(1.16,4.57),rng.uniform(.009,.025),rng.uniform(-1,1)))
def play_echo(t,f,g):
    a=t-1450/60
    u=a/(50/60)
    # Low, distant remnants, mostly against the empty sky above the parapet.
    for j,(x,d,delay,z,v,r,k) in enumerate(endTrails):
        age=a-delay
        if age<0:continue
        cool=1-smooth(.15,.64+.35*(.5+.5*k),age)
        if cool<.016:continue
        def at(q):
            return Vector((x+.716*q+1.86*k*q-.412*k*q*q,d+q*k,z-v*q-2.927*q*q))
        head=at(age)
        if head.z<.4:continue
        prev=head
        for i in range(16):
            p1=i/16
            pos=at(age-.22*p1)
            if sin(i*14.19+j*.871+t*7.4)>-.656:
                streak(g,pos,prev,r*cool*(1-p1),tailmat+(2 if i<2 else 1 if i<6 else 0 if i<11 else 4))
            pos.x+=p1*.067*sin(j+8.8*i)
            fleck(g,pos,r*(1.376-.781*p1)*cool,tailmat+(1 if i%3==1 else 5))
            prev=pos
        fleck(g,head,r*2.29*cool,tailmat+(3 if j%3==1 else 2))
    warmth=.78+.22*cos(6.6*a)+.026*sin(33.1*t)
    key.data.energy=113;fill.data.energy=94;rim.data.energy=136
    progress=smooth(-.015,.605,a)
    glass_sparks.location=(1.833+1.471*u,-4.349,3.575-2.484*u)
    wash.location=(-2.379+6.84*progress,-.164+.535*progress,3.728-.33*u)
    aim(wash,(-3.23+5.416*progress,.32,0))
    wash.data.energy=(650+742*sin(pi*progress))*(1-.59*u)
    aurum.data.energy=104+132*progress+21*sin(13.6*a)
    practical.location=(2.18+.236*sin(5.33*a),1.32,1.219+.295*sin(5.83*a))
    practical.data.energy=(74+53*progress)*warmth
    emit(lightsInBottles,.22+1.23*progress*warmth)
    for i,b in enumerate(bottles):
        bs,c=glasses[i]
        br=.17+.83*smooth(.061+.06*i,.54+.026*i,a)
        bs.inputs['Base Color'].default_value=(*(mix(k,v,.498*br) for k,v in zip(c,col('FFB94F'))),1)
        bs.inputs['Emission Strength'].default_value=.001+br*.029
        lt=bottle_lights[i]
        lt.location=(b.location.x+.217-.427*progress,b.location.y+.522,.927+.224*sin(t*7.291+i*.472))
        lt.data.energy=(5+11*progress)*warmth
    # Return to the first lens position, sliding gently toward his spot.
    z=smooth(.008,.701,a)
    for j in range(4):
        puff(j,(2.21+.195*sin(1.71*j+a*3),.817,.174+.106*j),(.54,.487,.525+.24*j),(.087+.242*z),'FFB146',1.34)
    for j in range(8):
        v=(j*.481+a*.754)%1
        pos=Vector((2.231+.472*sin(j*12.881+v*.762),.6+.26*sin(j*17.366),.086+.852*v))
        fleck(g,pos,.0084*abs(sin(pi*v))*(.4+.73*z),tailmat+(2 if j%3==0 else 0))
    shoot((1.75+.373*z,-8.972+.872*z,1.42-.14*z),(-.181+1.984*z,0,1.187-.114*z),40+7.82*z,(1.6,.142,1.029),.71)
    trace.update(echo=True,light=round(aurum.data.energy,4))
