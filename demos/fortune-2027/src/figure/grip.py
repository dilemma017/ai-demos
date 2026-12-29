"""The left arm is a constant-length two link chain from the moving clavicle.
The selected card and the pads of the thumb and index share a pinch point."""
def painted(name,skin0,skin1):
    m,n,l,p=newmat(name)
    tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=8.5;tex.inputs['Detail'].default_value=5.1;tex.inputs['Roughness'].default_value=.69
    ramp=n.new('ShaderNodeValToRGB')
    for el,col,pos in zip(ramp.color_ramp.elements,[skin0,skin1],[.14,.91]):
        el.position=pos;el.color=(*rgb(col),1)
    l(tex.outputs['Fac'],ramp.inputs['Fac'])
    vor=n.new('ShaderNodeTexVoronoi');vor.feature='DISTANCE_TO_EDGE';vor.inputs['Scale'].default_value=7
    texcoord=n.new('ShaderNodeTexCoord')
    l(texcoord.outputs['Generated'],vor.inputs['Vector'])
    line=n.new('ShaderNodeValToRGB')
    for el,c,pos in zip(line.color_ramp.elements,[(.62,.35,.3,1),(1,1,1,1)],[.001,.025]):
        el.position=pos;el.color=c
    l(vor.outputs['Distance'],line.inputs[0])
    mx=n.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.57
    l(ramp.outputs[0],mx.inputs[1]);l(line.outputs[0],mx.inputs[2])
    l(mx.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.36;p.inputs['Specular IOR Level'].default_value=.27
    p.inputs['Coat Weight'].default_value=.12;p.inputs['Coat Roughness'].default_value=.26
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.14;b.inputs['Distance'].default_value=.19
    l(line.outputs[0],b.inputs['Height']);l(b.outputs[0],p.inputs['Normal'])
    return m
beech=painted('Satin painted beech','9c492c','d5976b')
tipwood=painted('Warm fingertips','9f4227','db956a')
polish=mat('Oxblood enamel','9f0618',.22,.19)
thread=mat('Antique silk braid','d49955',.42,.37,11,.16)
cord=mat('Silk couching','a46528',.35,.4,20,.14)
purple=mat('Velvet seam','310413',.02,.58,43,.38)
def velvet():
    m,n,l,p=newmat('Silk velvet')
    p.inputs['Roughness'].default_value=.71
    p.inputs['Sheen Weight'].default_value=.082
    p.inputs['Sheen Roughness'].default_value=.58
    p.inputs['Sheen Tint'].default_value=(.24,.015,.035,1)
    p.inputs['Specular IOR Level'].default_value=.072
    tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=13.1;tex.inputs['Detail'].default_value=5;tex.inputs['Roughness'].default_value=.78
    ramp=n.new('ShaderNodeValToRGB')
    for el,col,pos in zip(ramp.color_ramp.elements,['11000b','650018'],[.34,.73]):
        el.position=pos;el.color=(*rgb(col),1)
    l(tex.outputs['Fac'],ramp.inputs[0])
    pile=n.new('ShaderNodeTexNoise');pile.inputs['Scale'].default_value=164;pile.inputs['Roughness'].default_value=.78
    mx=n.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.79
    l(ramp.outputs[0],mx.inputs[1]);l(pile.outputs[0],mx.inputs[2]);l(mx.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.68;b.inputs['Distance'].default_value=2.2
    l(pile.outputs[0],b.inputs['Height']);l(b.outputs[0],p.inputs['Normal'])
    return m
wineVelvet=velvet()
# LEFT hand, palm behind, thumb up and over the side of the card.
palm=obj('Carpus')
ball('Wrist pin',(1,0,-.8),(24,30,19.1),beech,palm)
def palmbuild():
    shape=[(-108,0,10,3,7),(-104,0,8,7.8,25),(-100,-1,7,9,36),(-93,-2.5,4,13.2,45),(-85,-3,1.5,15,48),
      (-65,-3.3,1,16,46),(-43,-3,1.5,18,42),(-34,-2,1.5,18,39),(-19,-1,0,17.1,33),(-7,0,0,17.2,30),(5,0,0,17.4,28)]
    def f(xx,yy,zz,t,j):
        # Curved transverse arches and extensor tendons.
        xx+=3*(abs(yy)/42)**2-.86*cos(yy*.254)*max(0,-cos(t))*ease(-(zz+20)/72)
        return (xx,yy,zz)
    o=loft('Hand-carved palm',shape,beech,palm,60,2,f)
    o.rotation_quaternion=Q(Y,rad(90))
    ball('Thenar pad',(-43,25,-5),(36,19,17),beech,palm,rot(0,-13,-18))
    for j in [-1,1]:
        pts=[]
        for i in range(24):
            t=i/23;pts.append((-25-52*t,j*(5+10*sin(t*pi)+5*t),17.85+.9*sin(t*pi)-t*1.1,sin(pi*t)**.62))
        wire('Inlaid tracery',pts,.57,thread,palm)
palmbuild()
def fingertip(name,r,L,parent,thumb=False):
    # Curved almond nail embedded in the distal bone.
    def nail(u,v):
        t=(u-.5)*2
        k=sin(pi*v)**.36
        x=t*k*r*.64
        y=r*(1.028-.265*t*t*k*k-.33*v**4)
        z=L*(.24+.774*v)
        if thumb:return (y,-x,z)
        return (x,y,z)
    grid(name,14,14,nail,polish,parent,False)
def phalanx(j,i,L,w,thumb=False):
    p=obj('Digit '+str(j+1)+' joint '+str(i+1),None,palm)
    r=w
    if i==2:
        pr=[(-r*.31,0,0,.4*r,.45*r),(0,0,0,.89*r,.94*r),(.23*L,0,0,.99*r,1.01*r),
        (.57*L,0,0,1*r,.94*r),(.8*L,0,0,.89*r,.80*r),(.96*L,0,0,.58*r,.57*r),(L,0,0,r*.18,r*.16)]
        fingertip('Lacquered nail',r,L,p,thumb)
    else:
        pr=[(-.3*r,0,0,.62*r,.65*r),(0,0,0,.99*r,1.01*r),(.16*L,0,0,1.08*r,r*1.03),
           (.5*L,0,0,.97*r,.96*r),(.81*L,0,0,.97*r,.99*r),(.96*L,0,0,r*.85,r*.9),(L,0,0,.74*r,.74*r)]
    loft('Painted segment',pr,tipwood if i==2 else beech,p,28,2)
    if i==0:
        ball('Knuckle',(0,0,0),(1.04*r,1.04*r,1.05*r),beech,p)
    else:
        ball('Joint housing',(0,0,0),(.99*r,.98*r,r),bronze,p)
        ring('Gold joint lip',(0,0,2.1),r*.986,r*.985,.86,gold,p)
        for side in (-1,1):
            ball('Joint rivet',(side*r,0,0),(1.17,r*.38,r*.36),gold,p,N=16)
    if j==2 and i==0:
        for zz,r0 in [(10,.85),(14,2),(18,1.35)]:ring('Signet shank',(0,0,zz),1.04*r,r*1.035,r0,gold,p)
        ball('Signet bezel',(0,r,15),(8.3,4,9.3),gold,p)
        ball('Cabochon',(0,r+3.3,15),(6,3.8,7.2),wine,p)
    return p
fingers=[]
for j,(base,L,r) in enumerate([
    ((-94,32,1),(46,31,26),11.4),((-100,10,3),(48,32,28),12.1),
    ((-94,-13,1),(44,30,26),11.15),((-83,-33,-1.5),(35,25,22),9.38),
    ((-31,25,-5),(55,40,36),14.9)]):
    fingers.append((V(base),L,[phalanx(j,i,ell,r*[1,.90,.80][i],j==4) for i,ell in enumerate(L)]))
# Puff and elbow folds on the same pair of bones as the rigid cuffs.
upper=obj('Upper arm')
lower=obj('Forearm')
opp=obj('Far sleeve',None,spine)
place(opp,B(1274,554,-84),axisq(X,Z,-Y))
L1=292;L2=254
upper.scale.z=L1/290;lower.scale.z=L2/251
def sleeve(which,profile,n,far=False):
    radius=lambda z:hermite(z,profile)
    def surface(t,z,offset=0):
        r=radius(z)
        breadth=.9 if which!=lower else .77
        crest=(sin(n*t+.017*z+.41*sin(t*4+z*.014))+.39*sin(19*t-.014*z)+.27*cos(7*t+z*.025))
        pinch=.04*sin(.107*z+1.6*cos(4*t)+.06*z)*(ease((z-160)/95) if which!=lower else 1)
        rr=r*(1+(.062+.023*cos(z*.051-1))*crest+pinch)+offset
        return V((rr*cos(t),rr*breadth*sin(t),z))
    base,zend=profile[0][0],profile[-1][0]
    def garment(u,v):return surface(tau*u,base+(zend-base)*v)
    grid('Gathered claret velvet',112,65,garment,wineVelvet,which,False,True,1)
    if which==lower:
        trims=[(168,2.4),(177,1.3),(183,2.6)]
        zmid=150;freq=11;amp=12
    else:
        trims=[(74,1.85),(81,2.35),(130,2.0),(136,1.75)]
        zmid=107;freq=14;amp=13
    for z,r in trims:
        wire('Shoulder piping',[surface(k*tau/164,z,.97) for k in range(164)],r,thread,which,True)
    for j in [-1,1]:
        wire('Gold soutache',[surface(a,zmid+amp*cos(freq*a+j*.38)*j,1.26) for a in [tau*i/336 for i in range(336)]],1.42 if j==1 else 1.17,cord if j==1 else thread,which,True)
    for i in range(freq):
        a=tau*i/freq
        m=surface(a,zmid,2.1)
        ball('Gold bead',m,(3.3,3.3,3.3),gold,which,N=12)
        for side in (-1,1):
            wire('Ornamental stitch',[surface(a+side*.029*sin(t*pi),zmid-7+14*t,2.7) for t in (j/10 for j in range(11))],.98,thread,which)
    if which!=lower:
        for i in range(7):
            a=tau*i/7+.16
            wire('Scallops',[surface(a+.18*t,78-69*sin(pi*t)**.67,1.4) for t in [k/30 for k in range(31)]],1.53,thread,which)
            for s in (-1,1):
                wire('Silk rope',[surface(a+.23+s*.09*cos(t*5),129+73*t,2) for t in [i/27 for i in range(28)]],1.36,cord,which)
puff=[(-72,1),(-67,23),(-56,43),(-40,58),(-16,73),(3,79),(28,86),(46,84),(66,77),(78,69),(90,68),(130,66),(141,69),(170,75),(203,72),(230,73),(258,69),(277,70),(292,70),(315,66),(332,58),(346,43),(357,26),(361,1)]
sleeve(upper,puff,12);sleeve(opp,puff,12,True)
sleeve(lower,[(-70,1),(-61,36),(-47,51),(-34,66),(-13,70),(3,75),(28,77),(51,71),(92,74),(123,65),(151,64),(166,57),(181,54),(189,41),(201,34),(214,29),(219,3)],11)
# Enamel bracelet. Its sleeve and armature stay continuous under the brass.
loft('Armature',[(165,0,0,33,33),(202,0,0,30,30),(223,0,0,30,31),(245,0,0,27,22),(253,0,0,27,20)],beech,lower)
loft('Cuff',[(182,0,0,45,43),(187,0,0,47,45),(193,0,0,46,43),(227,0,0,36,35),(234,0,0,34,32)],jade,lower)
for at,r,dr in [(185,47,2.7),(191,46,2.2),(195,44,1.1),(224,37,1.3),(228,36,2.1),(233,34,2.6)]:
    ring('Vermeil',(0,0,at),r,r-2,dr,gold,lower)
for i in range(11):
    t=tau*i/11
    p=V((41.2*cos(t),38.4*sin(t),209.5))
    ball('Setting',p,(4,9,10),gold,lower,Q(Z,t),N=18)
    ball('Bracelet ruby',p+V((3*cos(t),3*sin(t),0)),(3,5.3,6.6),wine,lower,Q(Z,t),N=16)
    for s in [-1,1]:
        wire('Bracelet filigree',[((41.3+2.7*cos(k))*cos(t+k/22),(39.2+2.7*cos(k))*sin(t+k/22),209.5-12*cos(k)) for k in [s*i*pi/19 for i in range(20)]],.95,yellow,lower)
def aim(bone,origin,target,up=Y):
    f=(target-origin).normalized()
    x=up.cross(f).normalized();y=f.cross(x)
    place(bone,origin,axisq(x,y,f))
def sleeveIK(S,W,pole):
    axis=W-S; d=axis.length
    if not abs(L1-L2)<d<L1+L2:raise ValueError(('beyond reach',d,tuple(W)))
    along=axis/d
    mid=(L1**2-L2**2+d*d)/(2*d)
    dev=sqrt(L1**2-mid**2)
    E=S+along*mid+(pole-pole.dot(along)*along).normalized()*dev
    aim(upper,S,E,Z)
    aim(lower,E,W,Z)
    return E

def joint2(a,b,r,s,pole):
    axis=b-a;d=axis.length
    if d>r+s+.002 or d<=abs(r-s):raise ValueError(('finger overtravel',a,b,d,r+s))
    axis=axis.normalized()
    v=(pole-axis.dot(pole)*axis).normalized()
    u=(r*r-s*s+d*d)/(2*d)
    return a+axis*u+v*sqrt(max(0,r*r-u*u))
# Contact plane is behind the four nails and in front of the thumb.
PIN=V((-157,24,-11))
GRAB=V((58,7,0))
def articulate(f,grip,gesture):
    tips=[]
    for j,(root,lengths,chain) in enumerate(fingers):
        L,M,S=lengths
        if j==4:
            end=PIN+V((-1,1,-11.8))
            b=end-S*V((-.988,-.13,.089)).normalized()
            a=joint2(root,b,L,M,V((-.2,1,-1.12)))
            hold=[a-root,b-a,end-b]
        else:
            c=([-.7,4,8],[2,8,11],[5,11,17],[12,21,29])[j]
            # The index and thumb keep the grip. The ring finger and little
            # finger trail the change of direction and resettle as she offers it.
            fan=hermite(f-j*.9,[(0,0),(44,0),(70,.77),(98,.12),(121,.33),(150,1),(182,.58),(216,.4),(234,.79),(271,.02),(359,0)])
            bend=([8,-9,-9],[9,-11,-7],[10,-10,-6],[5,-4,-1])[j]
            hold=[Q(Z,rad(w+fan*(0,0,1.8,8.3)[j]))@Q(Y,rad(bend[i]+fan*(0,0,2.4,8)[j]*(1 if i==0 else .6)))@(-X) for i,w in enumerate(c)]
        pts=[root]
        phase=sin(tau*7*f/360-j*.51)*gesture
        for i,(l,o) in enumerate(zip(lengths,chain)):
            if j<4:
                ang=([-9,-5,1],[0,6,9],[6,11,21],[14,20,30])[j][i]
                ang+=phase*(2+i*3)
                press=hermite(f-j*1.1,[(0,0),(7,.34),(16,1),(23,.9),(32,0),(292,0),(306,1),(320,.9),(337,.24),(348,0),(360,0)])
                ang+=press*([0,2,6,9][j]+i*2.7)
                flex=([15,4,-10],[17,0,-18],[11,-8,-24],[6,-16,-31])[j][i]+phase*6
                ready=Q(Z,rad(ang))@Q(Y,rad(flex))@(-X)
            else:
                ready=[V((-.62,.44,-.64)),V((-.85,.41,-.49)),V((-.98,.07,.29))][i].normalized()
            if j in (0,4):g0=grip
            else:
                recoil=.024*sin(tau*8*f/360-j*1.03)
                g0=clamp(grip*(.973+recoil))
            direction=ready.slerp(hold[i].normalized(),g0).normalized()
            nextp=pts[-1]+l*direction
            if j==4:aim(o,pts[-1],nextp,Y)
            else:aim(o,pts[-1],nextp,Z)
            pts.append(nextp)
        tips.append(pts[-1])
    return tips
seat=V((934,-759,208))
seatQ=rot(-9,6,-3)
def held(f):
    x,y,z,rx,ry,rz=pathAt(f,[
        (0,934,759,208,-9,6,-3),(43,934,759,208,-9,6,-3),
        (48,949,746,227,-8,8,-6),(58,1040,687,258,-10,11,-11),
        (72,1076,589,293,-12,17,-20),(89,1110,536,308,-11,32,-32),
        (106,1137,521,319,-10,49,-34),(116,1128,525,313,-9,48,-31),
        (125,1116,544,319,-1,55,-27),(134,1110,555,330,3,62,-24),
        (146,1113,517,324,0,30,-21),(155,1103,504,317,-5,2,-15),
        (169,1094,507,304,-9,6,-12),(183,1085,507,302,-8,4,-12),
        (199,1092,514,296,-11,8,-18),(216,1111,525,295,-16,11,-20),
        (225,1123,536,307,-17,18,-22),(239,1120,552,318,-12,40,-31),
        (250,1096,577,306,-14,31,-27),(261,1050,611,264,-15,21,-23),
        (272,1039,684,239,-11,15,-14),(289,934,759,208,-9,6,-3),
        (360,934,759,208,-9,6,-3)])
    return V((x,-y,z)),rot(rx,ry,rz)
def gestureAt(f):
    g=hermite(f,[(0,.13),(10,.03),(20,0),(30,.24),(38,.89),(42,1),(291,1),(296,.90),(305,.18),(310,0),(333,.07),(360,.13)])
    if 42<=f<=291:
        C,q=held(f)
        return C+q@(GRAB-PIN),q,C,q,g,0
    p=seat+seatQ@(GRAB-PIN)
    x,y,z,rx,ry,rz,signal=pathAt(f,[
        (0,128,60,30,-18,10,8,.67),(4,137,72,29,-22,12,8,.60),
        (16,104,121,25,-19,8,3,.19),(25,48,104,18,-21,6,2,0),
        (34,11,45,5,-12,6,1,.3),(42,0,0,0,-9,6,-3,0),
        (291,0,0,0,-9,6,-3,0),(300,14,64,10,-16,8,-2,.25),
        (313,70,109,18,-17,8,0,0),(330,154,93,23,-23,10,5,.71),
        (345,147,72,33,-25,11,6,.95),(360,128,60,30,-18,10,8,.67)])
    return p+V((x,y,z)),rot(rx,ry,rz),seat,seatQ,g,signal
def setArm(f):
    W,R,C,QC,g,signal=gestureAt(f)
    place(palm,W,R)
    bend=hermite(f,[(0,.08),(22,.45),(45,1),(74,.37),(118,.32),(158,.51),(185,.62),(220,.35),(285,1),(325,0),(360,.08)])
    shoulder=spine.location+spine.rotation_quaternion@(B(1620+9*bend,548-15*bend,-105+27*bend))
    # Move the elbow across the body as she folds her forearm up.
    flex=hermite(f,[(0,.42),(30,.26),(52,.20),(86,.52),(131,.6),(155,1.25),(217,1.18),(246,.72),(281,.22),(337,.43),(360,.42)])
    E=sleeveIK(shoulder,W,V((.54*flex,-1,.19)))
    tips=articulate(f,g,signal)
    place(card,C,QC)
    def xy(p):return [round(p.x,2),round(-p.y,2),round(p.z,2)]
    return dict(S=xy(shoulder),E=xy(E),W=xy(W),C=xy(C),grip=round(g,3),
        contacts=[xy(QC.inverted()@(W+R@tips[j]-C)) for j in (0,4)],
        lengths=[round((shoulder-E).length,3),round((W-E).length,3)])
