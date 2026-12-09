"""Calibre Nocturne. Original geometry, optics and choreography, in Blender units."""
import bpy
import math
import os
import sys
from pathlib import Path
from math import sin, cos, pi, sqrt, atan2, hypot, radians, floor
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT = Path(__file__).resolve().parent
TAU = 2*pi
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def material(name, color, metal, rough, grain=0, circular=False, stripe=False):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    ns, links = m.node_tree.nodes, m.node_tree.links
    bs = ns.get('Principled BSDF')
    def setv(k, v): bs.inputs[k].default_value = v
    setv('Base Color', (*color, 1)); setv('Metallic', metal); setv('Roughness', rough)
    if grain:
        coord = ns.new('ShaderNodeTexCoord')
        scale = ns.new('ShaderNodeVectorMath'); scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = (1,1,1) if circular else (2,72,3)
        links.new(coord.outputs['Object'], scale.inputs[0])
        tex = ns.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = 22 if circular else 4
        tex.inputs['Detail'].default_value = 2
        links.new(scale.outputs[0], tex.inputs[0])
        if circular or stripe:
            w = ns.new('ShaderNodeTexWave')
            w.wave_type = 'RINGS' if circular else 'BANDS'
            if circular: w.rings_direction = 'Z'
            else: w.bands_direction = 'Y'
            w.inputs['Scale'].default_value = 42 if circular else 2.3
            w.inputs['Distortion'].default_value = .18 if circular else .12
            links.new(coord.outputs['Object'], w.inputs[0])
            mix = ns.new('ShaderNodeMixRGB'); mix.inputs[0].default_value = .32 if circular else .64
            links.new(tex.outputs['Fac'],mix.inputs[1]); links.new(w.outputs['Fac'],mix.inputs[2])
            field = mix.outputs[0]
        else: field = tex.outputs['Fac']
        ramp = ns.new('ShaderNodeMapRange')
        ramp.inputs['To Min'].default_value = max(.02,rough-grain)
        ramp.inputs['To Max'].default_value = rough+grain
        links.new(field,ramp.inputs[0]); links.new(ramp.outputs[0],bs.inputs['Roughness'])
        bump = ns.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .105
        bump.inputs['Distance'].default_value = .0017 if metal else .035
        links.new(tex.outputs[0],bump.inputs['Height']); links.new(bump.outputs[0],bs.inputs['Normal'])
    return m


gold=material('Satin gilding | circular graining',(.71,.405,.124),.90,.28,.12,True)
pale=material('Champagne | diamond turned',(.81,.57,.29),.94,.19,.06,True)
polish=material('Bright-cut polished palladium',(.83,.86,.87),.96,.135)
steel=material('Steel | Genevan waves',(.47,.51,.54),.92,.30,.16,False,True)
dark=material('Anthracite | black rhodium',(.074,.092,.104),.84,.32,.11)
base=material('Mainplate | frosted ruthenium',(.16,.175,.17),.82,.39,.12,True)
blue=material('Heat blued steel',(.022,.072,.158),.88,.22,.06,True)
rose=material('Red gold',(.69,.273,.143),.91,.22,.075,True)
teal=material('Vitreous petroleum enamel',(.008,.070,.069),.44,.20,.045,True)
teal.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.45
ink=material('Recess | oxide',(.007,.012,.013),.52,.32)
ivory=material('Opaline',(.86,.79,.59),.23,.26)
ruby=material('Ruby | polished corundum',(.34,.004,.038),.27,.145)
rb=ruby.node_tree.nodes['Principled BSDF']
rb.inputs['Transmission Weight'].default_value=.30; rb.inputs['IOR'].default_value=1.77
rb.inputs['Coat Weight'].default_value=.58
velvet=material('Petrol suede',(.017,.032,.031),.03,.84,.11)
velvet.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.26


def mesh(name, verts, faces, mat, loc=(0,0,0), parent=None, bevel=0, smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    if parent: o.parent=parent
    o.location=loc; me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('Hand broken edges','BEVEL'); b.width=bevel; b.segments=3 if bevel>.025 else 2
        b.limit_method='ANGLE'; b.angle_limit=.35; b.harden_normals=True
        wn=o.modifiers.new('Face-weighted normals','WEIGHTED_NORMAL'); wn.keep_sharp=True
    return o


def axle(name,x,y,z=0):
    o=bpy.data.objects.new(name,None); sc.collection.objects.link(o); o.location=(x,y,z); return o


def turn(name, profile, mat, loc=(0,0,0), parent=None, n=112, smooth=True):
    # Closed section of revolution, traversed up the outside and down the bore.
    vs=[]; fs=[]
    for r,z in profile:
        for i in range(n):
            a=TAU*i/n; vs.append((max(.0001,r)*cos(a),max(.0001,r)*sin(a),z))
    for j in range(len(profile)):
        k=(j+1)%len(profile)
        for i in range(n):
            h=(i+1)%n; fs.append((j*n+i,j*n+h,k*n+h,k*n+i))
    return mesh(name,vs,fs,mat,loc,parent,smooth=smooth)


def ring(name,ro,ri,z,h,mat,xy=(0,0),parent=None,b=.008,n=96):
    b=min(b,h*.36,(ro-ri)*.24)
    return turn(name,[(ri+b,0),(ro-b,0),(ro,b),(ro,h-b),(ro-b,h),(ri+b,h),(ri,h-b),(ri,b)],
                mat,(*xy,z),parent,n)


def pin(name,r,z,h,m,xy=(0,0),p=None):
    return ring(name,r,.001,z,h,m,xy,p,min(.013,r*.12),48)


def slab(name,pts,z,h,m,xy=(0,0),p=None,b=.012):
    pts=list(pts)
    if sum(x*v-u*y for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))<0: pts.reverse()
    n=len(pts)
    vs=[(x,y,k) for k in (0,h) for x,y in pts]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    fs.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return mesh(name,vs,fs,m,(*xy,z),p,b)


def polar(r,a): return (r*cos(a),r*sin(a))
def rot(x,y,a): return (x*cos(a)-y*sin(a),x*sin(a)+y*cos(a))


def path(name,pts,r,mat,parent=None,cyclic=False):
    cv=bpy.data.curves.new(name,'CURVE'); cv.dimensions='3D'; cv.resolution_u=1
    cv.bevel_depth=r; cv.bevel_resolution=3; cv.resolution_u=1
    s=cv.splines.new('POLY'); s.points.add(len(pts)-1)
    for q,v in zip(s.points,pts): q.co=(*v,1)
    s.use_cyclic_u=cyclic
    o=bpy.data.objects.new(name,cv); sc.collection.objects.link(o); cv.materials.append(mat)
    if parent: o.parent=parent
    return o


def oval(name,x,y,z,r,h,mat,parent=None):
    pr=[(r*cos(a),h*sin(a)) for a in [-pi/2+pi*i/14 for i in range(15)]]
    return turn(name,pr,mat,(x,y,z),parent,48)


def capsule(a,b,w,wb=None):
    if wb is None: wb=w
    th=atan2(b[1]-a[1],b[0]-a[0])
    return [(c[0]+r*cos(t),c[1]+r*sin(t)) for c,r,start in [(a,w,th+pi/2),(b,wb,th-pi/2)]
            for t in [start+pi*i/16 for i in range(17)]]


def screw(x,y,z,r=.105,angle=.4,parent=None):
    ring('Countersink / polished lip',r*1.23,r*.90,z-.012,.023,polish,(x,y),parent,.006,48)
    pin('Recessed screw blank',r,z,.043,blue,(x,y),parent)
    # Split the crown into two real circular segments: the driver slot has walls and a floor.
    for s in (0,pi):
        a=.11
        pts=[rot(*polar(r*.96,a+(pi-2*a)*j/28),angle+s) for j in range(29)]
        slab('Slotted blued screw head',pts,z+.039,.036,blue,(x,y),parent,.006)


def jewel(x,y,z,r=.145):
    pin('Setting counterbore',r*1.3,z-.031,.047,ink,(x,y))
    ring('Burnished gold chaton',r*1.16,r*.72,z,.043,pale,(x,y),b=.012,n=64)
    oval('Ruby endstone',x,y,z+.029,r*.76,.042,ruby)
    pin('Polished pivot',r*.22,z+.058,.014,polish,(x,y))


def teeth(n,r,phi=0):
    """25-degree full-depth involute flanks, with root clearance and tip backlash."""
    m=2*r/n; rb=r*cos(radians(25)); rt=r+m; rr=r-1.25*m
    inv=lambda a:math.tan(a)-a
    def half(rad):
        return (.5*pi-.038)/n + inv(radians(25))-inv(math.acos(min(1,rb/rad)))
    start=max(rb,rr+.19*m); h=half(start); step=TAU/n
    one=[(-step*.5,rr),(-h-.12*m/r,rr),(-h-.043*m/r,rr+.055*m)]
    for j in range(7):
        rad=start+(rt-start)*j/6; one.append((-half(rad),rad))
    for j in reversed(range(7)):
        rad=start+(rt-start)*j/6; one.append((half(rad),rad))
    one.extend([(h+.043*m/r,rr+.055*m),(h+.12*m/r,rr)])
    return [polar(rad,phi+i*step+a) for i in range(n) for a,rad in one]


def toothed(name,outline,ri,z,h,m,p,bevel):
    # A matched annular quad strip leaves an open wheel instead of a filled silhouette.
    ins=[polar(ri,atan2(y,x)) for x,y in outline]; n=len(ins)
    vs=[(x,y,k) for k,loop in [(0,outline),(h,outline),(h,ins),(0,ins)] for x,y in loop]
    fs=[]
    for j in range(4):
        k=(j+1)%4
        for i in range(n):
            l=(i+1)%n; fs.append((j*n+i,j*n+l,k*n+l,k*n+i))
    return mesh(name,vs,fs,m,(0,0,z),p,bevel)


def web(r,z,h,p,mat,count=5,phase=0):
    for i in range(count):
        a=i*TAU/count+phase
        pts=[rot(r*x,r*y,a) for x,y in
             [(.08,-.095),(.26,-.087),(.57,-.033),(.80,-.042),(.86,-.10),
              (.86,.109),(.77,.077),(.54,.079),(.25,.048),(.09,.098)]]
        slab('Tapered wheel crossing',pts,z+.007,h-.014,mat,p=p,b=.016*r)
    pin('Turned wheel boss',r*.247,z-.005,h+.017,mat,p=p)


def wheel(name,N,r,z,h,p,mat=gold,phase=0,count=5):
    toothed(name,teeth(N,r,phase),r*.78,z,h,mat,p,min(.004,h*.07))
    web(r,z,h,p,mat,count,phase)
    ring('Bright inner rim',r*.806,r*.783,z+h-.001,.006,pale,parent=p,b=.001)


def arbor(p,r,z):
    pin('Concentric steel arbor',r,.07,z-.07,polish,p=p)
    ring('Hub retaining collar',r*1.53,r*.93,z-.038,.049,pale,parent=p)
    oval('Domed pivot',0,0,z+.014,r*.94,.025,blue,p)


B=(1.78,.38); C=(0,0); T=(-.96,-.92); F=(0,-1.98); E=(-1,-1.84)
axes=[axle(s,*pt) for s,pt in zip(('01 | Barrel drum','02 | Minute arbor','03 | Third arbor',
           '04 | Small seconds arbor','05 | Escape arbor'),(B,C,T,F,E))]
driver=(90,90,96,96); driven=(15,12,12,12); levels=(.36,.49,.62,.75)
for i,(N,n,z) in enumerate(zip(driver,driven,levels)):
    a=(B,C,T,F,E)[i]; b=(B,C,T,F,E)[i+1]
    ang=atan2(b[1]-a[1],b[0]-a[0]); module=2*math.dist(a,b)/(N+n)
    R=module*N/2; rp=module*n/2
    if i:
        wheel('Involute train wheel %dT'%N,N,R,z,.075,axes[i])
    else:
        toothed('Barrel driving rim 90T',teeth(N,R),R*.85,z,.099,gold,axes[0],.006)
        ring('Mainspring barrel wall',R*.965,R*.89,.17,.53,steel,parent=axes[0],b=.018)
        pin('Inside of spring drum',R*.915,.19,.045,dark,p=axes[0])
        # A flat ribbon spring, not a round wire.
        s=[]
        for j in range(940):
            f=j/939; th=f*TAU*6.3; r=.20+(R*.88-.20)*(f**.76)
            s.append((r*cos(th),r*sin(th)))
        vs=[(x,y,k) for x,y in s for k in (.255,.62)]
        o=mesh('Coiled barrel mainspring',vs,[(2*j,2*j+2,2*j+3,2*j+1) for j in range(len(s)-1)],steel,parent=axes[0])
        so=o.modifiers.new('Spring stock','SOLIDIFY'); so.thickness=.025
        ring('Barrel cover | pierced',R*.975,R*.793,.68,.078,pale,parent=axes[0])
        web(R,.68,.078,axes[0],pale,3,.36)
        for j in range(6):
            xx,yy=polar(R*.895,j*TAU/6+.3); screw(xx,yy,.758,.054,j+.6,axes[0])
        ring('Cover engraving',R*.947,R*.941,.757,.003,dark,parent=axes[0],b=0)
    pinphase=ang+pi+(N*ang-pi)/n
    toothed('Matched pinion %d leaves'%n,teeth(n,rp,pinphase),rp*.35,z-.014,.109,polish,axes[i+1],.003)
for p,r,zt in zip(axes,(.14,.115,.091,.071,.057),(.86,1.0,.895,1.03,1.03)): arbor(p,r,zt)

# Escape wheel and lever: two alternating lock positions per 24-degree tooth pitch.
u=Vector((-.42,.9075)); u.normalize(); ex=Vector((u.y,-u.x))
Evec=Vector(E); P=Evec+.70*u; A=P+.88*u
dirx=atan2(ex.y,ex.x)
outline=[]
for j in range(15):
    # The long, forward-leaning addendum ends at the locking corner.
    for f,r in [(0,.375),(.24,.377),(.49,.422),(.78,.523),(.85,.54),(.94,.536),(.86,.44),(.98,.38)]:
        outline.append(polar(r,dirx+radians(60)+(j+f-.94)*TAU/15))
toothed('Club-tooth escape wheel 15T',outline,.302,.918,.071,pale,axes[4],.003)
web(.39,.92,.068,axes[4],pale,4,dirx)
fork=axle('06 | Jewelled double-roller lever',P.x,P.y,.93)
def lp(x,y): return rot(x,y,dirx)
def forkarm(a,b,w,w2=None):
    slab('Polished anchor arm',[lp(x,y) for x,y in capsule(a,b,w,w2)],0,.064,blue,p=fork,b=.012)
for s in (-1,1):
    forkarm((0,.03),(s*.30,-.19),.087,.048)
    slab('Pallet stone',[lp(x,y) for x,y in [(s*.35,-.19),(s*.255,-.208),(s*.218,-.294),(s*.314,-.28)]],
         .001,.072,ruby,p=fork,b=.009)
forkarm((0,0),(0,.52),.068,.039)
for s in (-1,1): forkarm((0,.485),(s*.083,.68),.047,.026)
pin('Pallet staff',.058,-.72,.82,polish,p=fork)
bal=axle('07 | Free sprung balance',A.x,A.y)
R=.813
ring('Balance felloe | cut beryllium bronze',R,R-.085,1.147,.102,pale,parent=bal,b=.018)
for j in range(3):
    a=j*TAU/3+.28
    slab('Curved balance spoke',[rot(x,y,a) for x,y in [(.04,-.050),(.35,-.075),(.63,-.013),
         (.77,-.069),(.77,.067),(.62,.070),(.32,.013),(.05,.051)]],1.166,.061,pale,p=bal,b=.014)
for j in range(12):
    x,y=polar(.775,j*TAU/12+.1)
    pin('Timing weight',.040,1.242,.021,rose,(x,y),bal)
pin('Double roller',.225,1.03,.07,blue,p=bal)
jx,jy=lp(0,-.20); oval('Impulse jewel',jx,jy,1.020,.047,.061,ruby,bal)
arbor(bal,.080,1.374)
# Hairspring: rotate material near the collet, with a smooth taper to a fixed outer stud.
coilvs=[]; moving=[]
for j in range(561):
    f=j/560; a=TAU*5.35*f+.23; r=.087+.510*f
    moving.append((f,a,r))
    for dz in (0,.027): coilvs.append((r*cos(a),r*sin(a),dz))
coil=mesh('Breathing flat spiral hairspring',coilvs,[(2*j,2*j+2,2*j+3,2*j+1) for j in range(560)],
          blue,(A.x,A.y,1.286))
so=coil.modifiers.new('Rolled hairspring ribbon','SOLIDIFY'); so.thickness=.012
coil.shape_key_add(name='Unloaded')
springkeys=[]
for k in range(1,17):
    key=coil.shape_key_add(name='Elastic state %02d'%k)
    amp=radians(209)*sin(TAU*k/16)
    for j,(f,a,r) in enumerate(moving):
        q=a+amp*(1-f)**1.40
        for l in (0,1): key.data[2*j+l].co=(r*cos(q),r*sin(q),l*.027)
    springkeys.append(key)
sx,sy=polar(.597,moving[-1][1])
pin('Hairspring outer stud',.057,1.12,.222,rose,(A.x+sx,A.y+sy))

# Three bridge forms, supported by posts, with gold jewel seats and slotted screws.
def bridge(name,anchor,pivot,za,w=.25):
    a=Vector(anchor); b=Vector(pivot); d=b-a; an=atan2(d.y,d.x); L=d.length
    pin('Bridge pillar',w*.78,.03,za-.03,steel,anchor)
    pts=capsule((0,0),(L,0),w,w*.52)
    slab(name,[rot(x,y,an) for x,y in pts],za,.102,steel,anchor,b=.029)
    screw(*anchor,za+.1,w*.52,an-.5); jewel(*pivot,za+.1,w*.55)
bridge('Finger bridge / train',(-1.38,-.29),T,.962,.235)
bridge('Finger bridge / escape',(-1.53,-2.63),E,1.04,.189)
bridge('Barrel cock',(2.96,1.38),B,.91,.31)
bridge('Swan balance cock',(-2.08,.98),A,1.415,.245)
bridge('Pallet cock',(-.91,-.94),P,1.045,.129)

# Pocket-watch architecture. The camera is initially inside the raised chapter ring.
pin('Milled mainplate',3.67,-.19,.32,base)
ring('Peripheral plate | damascened land',3.68,3.13,.125,.063,steel,b=.018,n=240)
for j in range(3):
    ring('Machined race',3.23+j*.13,3.218+j*.13,.188,.006,dark,b=.001,n=256)
for j in range(12):
    x,y=polar(3.34,j*TAU/12+.14); screw(x,y,.192,.105,j*.73)
turn('Heavy case middle',[(3.68,-.58),(4.12,-.59),(4.36,-.47),(4.47,-.30),(4.535,-.10),
     (4.55,.64),(4.52,.90),(4.48,1.12),(4.34,1.27),(4.18,1.31),(3.77,1.27),(3.70,1.12)],
     steel,n=320)
for z,r,mat,h in [(-.26,4.50,pale,.059),(.68,4.54,pale,.07),(.84,4.52,dark,.042),(1.12,4.42,polish,.085)]:
    ring('Case decorative fillet',r,r-.12,z,h,mat,b=.024,n=288)
turn('Polished stepped bezel',[(4.0,1.22),(4.35,1.2),(4.47,1.31),(4.48,1.40),(4.43,1.48),
     (4.37,1.51),(4.35,1.57),(4.29,1.64),(4.19,1.67),(4.12,1.61),(4.08,1.51)],polish,n=320)
ring('Bezel gold reveal',4.39,4.36,1.513,.026,pale,b=.008,n=320)
turn('Enamel chapter flange',[(3.20,1.26),(4.21,1.28),(4.20,1.52),(3.25,1.52),(3.20,1.49)],
     teal,n=320)
for r,w,m in [(3.223,.028,pale),(3.292,.013,pale),(3.386,.009,steel),(4.127,.014,pale),(4.170,.019,pale)]:
    ring('Dial concentric filet',r,r-w,1.524,.011,m,b=.002,n=320)


def index(angle,r0,r1,w,z,mat,faceted=False):
    L=r1-r0; a=angle
    if faceted:
        pts=[(r0,0),(r0+L*.22,-w*.64),(r1-L*.1,-w),(r1,0),(r1-L*.1,w),(r0+L*.22,w*.64)]
        vs=[(*rot(x,y,a),0) for x,y in pts]+[(*rot(r0+.24*L,0,a),.047),(*rot(r1-.13*L,0,a),.06)]
        fs=[(0,1,6),(1,2,7,6),(2,3,7),(3,4,7),(4,5,6,7),(5,0,6)]
        mesh('Faceted dart applique',vs,fs,mat,(0,0,z))
    else:
        slab('Minute chemin de fer',[rot(x,y,a) for x,y in [(r0,-w),(r1,-w),(r1,w),(r0,w)]],z,.009,mat,b=.002)
for j in range(60):
    a=pi/2-j*TAU/60
    index(a,4.007 if j%5 else 3.955,4.097,.017 if j%5 else .029,1.534,ivory)
    if j%5==0:
        if j==0:
            for d in (-.022,.022): index(a+d,3.43,3.91,.050,1.535,pale,True)
        else: index(a,3.44,3.91,.075,1.535,pale,True)
        x,y=polar(3.354,a); oval('Pearled index',x,y,1.542,.034,.017,pale)

# Independent small-seconds chapter, directly above the fourth wheel.
ring('Suspended seconds chapter',.792,.600,1.352,.088,teal,F,b=.018,n=160)
for r in (.606,.791): ring('Seconds chapter gold lip',r+.010,r-.008,1.436,.012,pale,F,b=.003,n=128)
for j in range(60):
    a=j*TAU/60
    pts=[rot(x,y,a) for x,y in [(.65 if j%5==0 else .70,-.008),(.755,-.008),(.755,.008),(.65 if j%5==0 else .70,.008)]]
    slab('Seconds graduation',pts,1.446,.006,ivory,F,b=0)
for a in (.42,2.49,4.58):
    x,y=polar(.695,a); pin('Seconds chapter standoff',.044,.12,1.24,steel,(F[0]+x,F[1]+y))
second=axle('08 | Fourth wheel hand',*F)
slab('Long red-gold seconds needle',[(-.041,-.185),(.041,-.185),(.022,.05),(.009,.714),(0,.77),(-.012,.715),(-.021,.05)],
     1.53,.035,rose,p=second,b=.006)
ring('Seconds counterpoise',.086,.046,1.529,.035,rose,(0,-.18),second)
pin('Fourth wheel extension',.039,.98,.57,polish,F); pin('Seconds hand cap',.074,1.563,.044,pale,F)


def hand(name,L,w,z,m,angle):
    o=axle(name,0,0); o.rotation_euler.z=angle
    pts=[(0,L),(-w*.96,L*.66),(-w*.42,L*.27),(-w*.60,.13),(-w*.56,-.14),
         (0,-.23),(w*.56,-.14),(w*.60,.13),(w*.42,L*.27),(w*.96,L*.66)]
    slab(name+' | beveled perimeter',pts,z,.049,pale,p=o,b=.015)
    pts=[(0,L-.08),(-w*.73,L*.655),(0,.22),(w*.73,L*.655)]
    vs=[(x,y,0) for x,y in pts]+[(0,L*.65,.065)]
    mesh('Dauphine | two polished planes',vs,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],m,(0,0,z+.048),o)
    return o
hour=hand('Hours',2.47,.170,1.66,blue,radians(54.8))
minute=hand('Minutes',3.62,.130,1.80,polish,-radians(56))
pin('Cannon pinion',.118,.90,.94,polish)
ring('Hand collet | red gold',.203,.066,1.85,.073,pale,b=.022)
oval('Capped centre stone',0,0,1.92,.092,.048,blue)

# Single-turn gong and the striking hammer share an elevation and a true tangent contact.
G=3.50; hit=radians(186)
gongpts=[(*polar(G,hit-.28+(TAU-.58)*j/300),1.04) for j in range(301)]
path('09 | Hardened circular wire gong',gongpts,.043,blue)
g0=gongpts[0]; pin('Gong heel',.135,.15,.91,steel,g0[:2]); screw(*g0[:2],1.068,.075)
H=(-2.69,.76); hammer=axle('10 | Striking hammer',*H)
unit=Vector(polar(1,hit)); tang=Vector((-unit.y,unit.x))
head=(G-.043-.108)*unit; v=head-Vector(H)
slab('Hammer arm | brushed steel',capsule((0,0),tuple(v),.116,.079),.972,.131,steel,p=hammer,b=.027)
poly=[tuple(v+unit*x+tang*y) for x,y in [(-.16,-.21),(.065,-.21),(.108,-.151),(.108,.154),(.052,.219),(-.15,.198)]]
slab('Hammer shoe | polished chamfer',poly,.905,.264,polish,p=hammer,b=.026)
slab('Hammer spine inlay',capsule((0,0),tuple(v*.79),.028,.019),1.103,.011,pale,p=hammer,b=.004)
pin('Hammer pivot post',.126,.135,1.03,steel,H); screw(*H,1.12,.098,-.76)
for i in range(2):
    pts=[(-2.91+.085*sin(j*pi/45)+i*.043,1.76-j*.020, .85) for j in range(48)]
    path('Hammer return leaf',pts,.017,pale)
pin('Spring block',.13,.13,.76,dark,(-2.89,1.75)); screw(-2.89,1.75,.91,.07)

# Fluted onion crown, neck, and an elliptical suspension bow in the dial plane.
def crown_turn(name,pr,mat,origin,n=128):
    o=turn(name,pr,mat,origin,n=n); o.rotation_euler.x=-pi/2; return o
crown_turn('Pendant foot',[(.02,0),(.34,0),(.34,.14),(.23,.22),(.21,.41),(.26,.48),(.02,.48)],pale,(0,4.38,.42))
pr=[(.03,0),(.24,0),(.30,.045),(.40,.16),(.447,.26),(.425,.37),(.35,.47),(.24,.54),(.06,.55)]
n=320; vs=[];fs=[]
for r,z in pr:
    for i in range(n):
        a=TAU*i/n; rr=r*(.965+.035*cos(a*40)); vs.append((rr*cos(a),rr*sin(a),z))
for j in range(len(pr)-1):
    for i in range(n): fs.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
o=mesh('Fluted onion winding crown',vs,fs,pale,(0,4.77,.42),smooth=True); o.rotation_euler.x=-pi/2
oval('Crown sapphire',0,5.31,.42,.158,.122,blue)
pts=[]
for j in range(165):
    a=radians(-65)+radians(310)*j/164
    pts.append((.83*cos(a),5.31+.68*sin(a),.41+.07*sin(a)))
path('Solid suspension bow',pts,.089,polish)
for s in (-1,1): oval('Bow hinge',s*.36,4.69,.41,.145,.14,pale)

# Studio reflection cards and a matte continuous sweep; no textures or HDRI files.
slab('Midnight suede sweep',[(-120,-120),(120,-120),(120,120),(-120,120)],-.90,.265,velvet,b=0)
world=bpy.data.worlds.new('Photographic studio'); sc.world=world; world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.40,.48,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.30
def area(name,pos,power,color,sx,sy,target=(0,0,.6)):
    lamp=bpy.data.lights.new(name,'AREA'); lamp.shape='RECTANGLE'; lamp.size=sx; lamp.size_y=sy
    lamp.energy=power; lamp.color=color
    o=bpy.data.objects.new(name,lamp); sc.collection.objects.link(o); o.location=pos
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Long silk | warm key',(-5,3,8.1),1080,(1,.86,.71),7.2,3.0)
area('Cold strip | right edge',(5.5,1.7,5.6),820,(.68,.85,1),2.0,7.5)
area('White card | overhead',(0,-.7,9.4),610,(1,.98,.91),2.5,6.0)
area('Low rim | amber',(-3.8,6.2,3.4),475,(1,.64,.37),5.5,1.7)
area('Frontal book light',(-.5,-7,4.0),410,(.73,.89,1),6.5,2.4)

camdata=bpy.data.cameras.new('Floating macro probe'); cam=bpy.data.objects.new('Camera',camdata)
sc.collection.objects.link(cam); sc.camera=cam
camdata.clip_start=.016;camdata.clip_end=300;camdata.dof.use_dof=True
camdata.dof.aperture_blades=9


def sm(x): x=max(0,min(1,x));return x*x*(3-2*x)
def machine(t): return t if t<=10 else (10 if t<=10.6 else t-.6)
def beat(t):
    v=4*t; i=floor(v+1e-9)
    return i+sm((v-i-.83)/.17)


# Smooth piecewise cubic trajectory. End tangents and the chime hold are zero.
shots=[
    (0,(.88,.23,.69),(.40,-2.29,1.31),35,-.09,.32),
    (3.0,(.02,-.28,.65),(.18,-2.36,1.49),34,-.06,.34),
    (5.8,(-.98,-1.02,.90),(.90,-2.23,1.31),32,.005,.34),
    (7.8,(-1.65,-.79,1.08),(1.04,-2.28,1.23),32,.065,.36),
    (9.55,(-2.56,-.41,1.04),(1.12,-2.37,1.25),32,.105,.45),
    (10.6,(-2.56,-.41,1.04),(1.12,-2.37,1.25),32,.105,.45),
    (12.5,(-2.03,-.37,1.04),(1.47,-2.78,2.85),35,.155,.55),
    (15.3,(-.38,.12,.92),(1.92,-4.20,9.75),40,.30,1.45),
    (18.65,(0,.51,.62),(1.12,-4.68,17.68),38,.31,3.50),
    (20,(0,.51,.62),(1.12,-4.68,17.68),38,.31,3.50)]
def camera_values(t):
    vals=[(*s[1],*s[2],*s[3:]) for s in shots]
    i=next((i for i in range(len(shots)-1) if shots[i+1][0]>=t),len(shots)-2)
    dt=shots[i+1][0]-shots[i][0]; f=(t-shots[i][0])/dt
    def tangent(k,c):
        if k==0 or k==len(shots)-1:return 0
        a,b,v=vals[k-1][c],vals[k+1][c],vals[k][c]
        if (v-a)*(b-v)<=0:return 0
        return 2/((shots[k][0]-shots[k-1][0])/(v-a)+(shots[k+1][0]-shots[k][0])/(b-v))
    return [(1-sm(f))*a+sm(f)*b+(f**3-2*f*f+f)*dt*tangent(i,c)+(f**3-f*f)*dt*tangent(i+1,c)
            for c,(a,b) in enumerate(zip(vals[i],vals[i+1]))]


def key(o,prop,val,f):
    setattr(o,prop,val); o.keyframe_insert(data_path=prop,frame=f)
def anglekey(o,a,f):
    o.rotation_euler.z=a; o.keyframe_insert(data_path='rotation_euler',index=2,frame=f)
for f in range(600):
    t=f/30; tm=machine(t); ticks=beat(tm); esc=ticks*pi/15
    for p,angle in zip(axes,(esc/(8*8*7.5*6),-esc/(8*8*7.5),esc/(8*8),-esc/8,esc)):
        anglekey(p,angle,f)
    phase=tm*2
    anglekey(bal,radians(209)*sin(TAU*phase),f)
    pos=(phase%1)*16
    for j,sk in enumerate(springkeys):
        d=abs(pos-(j+1)%16); sk.value=max(0,1-min(d,16-d)); sk.keyframe_insert(data_path='value',frame=f)
    i=floor(4*tm+1e-9); trans=sm(((4*tm-i)-.83)/.17)
    anglekey(fork,(-1)**i*radians(4.5)*(1-2*trans),f)
    anglekey(second,radians(35)-esc/8,f)
    anglekey(minute,-radians(56)-esc/(8*8*7.5),f)
    anglekey(hour,radians(54.8)-esc/(8*8*7.5*12),f)
    h=.19+.30*sm((t-8.15)/1.54)
    if t>=9.69: h=.49*(1-sm((t-9.69)/.31))
    if t>10.6: h=.19*sm((t-10.6)/.34)
    anglekey(hammer,h,f)
    q=camera_values(t); target=Vector(q[:3]); off=Vector(q[3:6])
    cam.location=target+off; cam.rotation_euler=(-off).to_track_quat('-Z','Y').to_euler()
    cam.rotation_euler.rotate_axis('Z',q[7])
    cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f)
    key(camdata,'lens',q[6],f);key(camdata.dof,'focus_distance',off.length,f);key(camdata.dof,'aperture_fstop',q[8],f)

sc.frame_start=0;sc.frame_end=599;sc.render.fps=30
sc.render.engine='CYCLES'
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX';prefs.get_devices()
for d in prefs.devices: d.use=(d.type=='OPTIX')
print('RENDER DEVICES',[(d.name,d.type,d.use) for d in prefs.devices],flush=True)
sc.cycles.device='GPU';sc.cycles.samples=12;sc.cycles.use_denoising=True
sc.cycles.denoiser='OPTIX';sc.render.use_persistent_data=True
sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=3
sc.cycles.sample_clamp_indirect=2
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=96
sc.render.filepath=str(ROOT/'frames'/'frame_')
sc.frame_set(0)
if os.getenv('NOCTURNE_MODE','preview')=='preview':
    sc.render.resolution_percentage=55;sc.cycles.samples=8
    dest=ROOT/'proof';dest.mkdir(exist_ok=True)
    for f in [0,96,172,226,291,300,360,434,522,599]:
        sc.frame_set(f);sc.render.filepath=str(dest/('p%03d.jpg'%f));bpy.ops.render.render(write_still=True)
else:
    (ROOT/'frames').mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Nocturne.blend'))
    bpy.ops.render.render(animation=True)
