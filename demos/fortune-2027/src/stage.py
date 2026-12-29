"""Fortune | an articulated carved hand, clockwork swallow and brass contact.
Run with Blender 4.1 in background mode.
Scene units are millimetres. Project the arm onto the lower stage only."""
import bpy, math, sys, os, time, json
from math import sin,cos,pi,radians as rad
from mathutils import Vector as V, Euler, Quaternion
from pathlib import Path
BASE=Path(__file__).resolve().parent
cache=BASE/'stage'
cache.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=8
sc.cycles.use_denoising=True
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=2
sc.cycles.seed=2027
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.compression=18
sc.render.resolution_percentage=100
sc.render.resolution_x=1584
sc.render.resolution_y=492
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-0.16
cam=bpy.data.cameras.new('Proscenium')
cam.type='ORTHO'
cam.ortho_scale=1320
cam.clip_end=5000
camera=bpy.data.objects.new('Stage',cam)
sc.collection.objects.link(camera)
# Crop in the physical set: 200..1520 x 480..890
camera.location=(860,-685,1400)
sc.camera=camera
sc.world=bpy.data.worlds.new('Window')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.129,.072,1)
def light(name,xyz,col,size,power,at=(970,-730,0),h=None):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power*1000000
    data.color=col
    data.shape='RECTANGLE'
    data.size=size
    data.size_y=h or size
    ob=bpy.data.objects.new(name,data)
    sc.collection.objects.link(ob)
    ob.location=xyz
    ob.rotation_euler=(V(at)-V(xyz)).to_track_quat('-Z','Y').to_euler()
light('Ivory softbox',(620,-245,530),(1,.79,.51),520,11,h=265)
light('Warm rim',(950,-420,-220),(1,.58,.24),730,12,h=75)
light('Pier light',(1400,-575,340),(.47,.76,1),325,4,h=42)
light('Glass',(690,-1190,240),(1,.54,.32),640,2.1,h=115)
light('Left bulbs',(62,-565,215),(1,.74,.34),90,2,(290,-580,20),490)
def mat(name,color,metal=0,rough=.33,texture=0,velvet=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nd=m.node_tree.nodes
    bs=nd.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if velvet:
        bs.inputs['Sheen Weight'].default_value=.17
        bs.inputs['Sheen Tint'].default_value=(.42,.022,.07,1)
    if texture:
        n=nd.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=texture
        n.inputs['Detail'].default_value=4
        n.inputs['Roughness'].default_value=.78
        a=nd.new('ShaderNodeValToRGB')
        a.color_ramp.elements[0].position=.24
        a.color_ramp.elements[1].position=.78
        a.color_ramp.elements[0].color=(*[x*(.28 if velvet else .59) for x in color],1)
        a.color_ramp.elements[1].color=(*[x*1.1 for x in color],1)
        l=m.node_tree.links
        l.new(n.outputs['Fac'],a.inputs[0]);l.new(a.outputs[0],bs.inputs['Base Color'])
        b=nd.new('ShaderNodeBump')
        b.inputs['Strength'].default_value=.55 if velvet else .12
        b.inputs['Distance'].default_value=1.13 if velvet else .53
        l.new(n.outputs['Fac'],b.inputs['Height']);l.new(b.outputs['Normal'],bs.inputs['Normal'])
    return m
gold=mat('Burnished brass',(.83,.43,.086),.89,.25,17)
bright=mat('Wire',(.96,.62,.22),.78,.22)
dark=mat('Bronze',(.18,.059,.02),.81,.3)
wood=mat('Honey lacquer',(.60,.245,.097),.09,.32,10)
nail=mat('Wine red nails',(.35,.008,.021),.21,.2)
ruby=mat('Garnet',(.32,.002,.014),.32,.14,6)
teal=mat('Enamel',(.003,.128,.131),.26,.19,7)
cloth=mat('Velvet',(.13,.0018,.013),0,.72,206,True)
black=mat('Onyx',(.009,.002,.002),.2,.15)
def mesh(name,verts,faces,m):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.materials.append(m)
    for p in geo.polygons:p.use_smooth=True
    o=bpy.data.objects.new(name,geo)
    sc.collection.objects.link(o)
    return o
def ball(p,s,m,ang=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16,location=p)
    o=bpy.context.object
    o.scale=s
    o.rotation_euler[2]=rad(ang)
    o.data.materials.append(m)
    for poly in o.data.polygons:poly.use_smooth=True
    return o
def tube(ps,r,m,loop=False):
    d=bpy.data.curves.new('Wire','CURVE');d.dimensions='3D';d.resolution_u=1
    d.bevel_depth=r;d.bevel_resolution=3
    sp=d.splines.new('POLY');sp.points.add(len(ps)-1)
    for v,p in zip(sp.points,ps):v.co=(*p,1)
    sp.use_cyclic_u=loop;d.use_fill_caps=True
    o=bpy.data.objects.new('Wire',d);sc.collection.objects.link(o);o.data.materials.append(m)
    return o
def hoop(p,a,b,r,m,face=False):
    tube([V(p)+V((a*cos(t),b*sin(t),0) if face else (0,a*cos(t),b*sin(t))) for t in (2*pi*i/56 for i in range(56))],r,m,True)
def loft(profile,m,flute=0):
    pts=[];faces=[];N=64
    for j,(x,y,z,ry,rz) in enumerate(profile):
        for i in range(N):
            t=2*pi*i/N
            r=1+flute*(sin(11*t+.014*x)+.47*sin(17*t-.041*x)+.62*cos(6*t+.012*x))
            pts.append((x,y+ry*r*cos(t),z+rz*r*sin(t)))
            if j:
                a=(j-1)*N+i;b=(j-1)*N+(i+1)%N
                faces.append((a,b,b+N,a+N))
    faces.extend([tuple(reversed(range(N))),tuple(range(len(pts)-N,len(pts)))])
    o=mesh('Turned',pts,faces,m)
    sub=o.modifiers.new('Polish','SUBSURF');sub.levels=1;sub.render_levels=1
    return o
def pin(p,r):
    ball(p,(r,r,r*.44),dark)
    ball(V(p)+V((0,0,r*.23)),(r*.79,r*.79,r*.31),bright)
    tube([V(p)+V((x,x*.55,r*.54)) for x in (-r*.45,r*.45)],r*.08,dark)
def group(p=(0,0,0),q=None):
    o=bpy.data.objects.new('Hinge',None)
    sc.collection.objects.link(o)
    o.location=p
    if q is not None:o.rotation_mode='QUATERNION';o.rotation_quaternion=q
    return o
def attach(g,old):
    for o in list(sc.objects):
        if o not in old and o!=g and o.parent==None:o.parent=g
def turn(a):return Quaternion((0,0,1),rad(a))
def place(g,p,q):
    g.rotation_mode='QUATERNION';g.rotation_quaternion=q;g.location=p

# Brass tenons at the wrist and hand-carved knuckles
base=set(sc.objects)
loft([(-125,-6,0,8,29),(-119,0,0,20,47),(-100,5,0,26,57),(-64,8,0,30,51),(-34,6,0,26,40),(-21,0,0,25,34),(-12,0,0,23,34)],wood)
ball((0,0,0),(26,26,33),gold)
pin((0,0,32),12)
# Thumb folds under the far side of the palm
ball((-66,-7,-34),(43,22,18),wood,25)
ball((-98,-26,-39),(14,14,14),dark)
ball((-119,-35,-42),(30,14,13),wood,20)
ball((-153,-40,-40),(22,11,11),wood,0)
hoop((-136,-41,-40),11,11,2,bright)
# Inlaid filigree on the hand
for k in range(2):
    tube([(-25-t*65,13+10*sin(t*pi)+k*4,32+t*12-k*3) for t in (i/20 for i in range(21))],1.3,bright)
hand=group();attach(hand,base)
# Separate phalanges. Index extends, ring and little finger follow the cam.
fingers=[]
for j,(x,y,z,sz) in enumerate([(-110,6,-39,1),(-114,6,-12,1.03),(-110,4,15,.93),(-98,0,39,.81)]):
    chain=[]
    for i,L in enumerate((55,39,32)):
        base=set(sc.objects)
        length=L*sz;r=(14.2-i*1.7)*sz
        ball((0,0,0),(r*.96,r*.93,r*.97),dark)
        pin((0,0,r*.78),r*.59)
        loft([(-length+ (1 if i==2 else 5),0,0,r*(.2 if i==2 else .59),r*.66),
              (-length+8,0,0,r*.93,r*.93),(-length*.48,1,0,r*.97,r*.92),
              (-10,0,0,r,r),(-4,0,0,r*.74,r*.89)],wood)
        hoop((-9,0,0),r*.91,r*.95,1.22,gold)
        if i==2:ball((-length*.63,r*.82,3),(length*.32,r*.21,r*.56),nail,6)
        if j==2 and i==0:
            for a in range(4):hoop((-16-a*2.7,0,0),r,r,1.98,bright)
            ball((-20,13,6),(12,6,11),gold)
            ball((-20,17,7),(9,6,8),ruby)
        g=group();attach(g,base)
        chain.append((g,length))
    fingers.append((V((x,y,z)),chain))
# Gauntlet, chased cuff, and velvet folds
base=set(sc.objects)
loft([(8,0,0,28,33),(40,0,0,32,38),(120,0,0,46,48)],wood)
loft([(20,0,0,40,44),(25,0,0,43,47),(79,0,0,52,55),(85,0,0,53,55)],teal)
for x,r,w in [(20,40,4),(27,41,2),(36,43,1),(67,49,1),(76,51,2),(84,53,5)]:
    hoop((x,0,0),r,r+4,w,gold if w>2 else bright)
for i in range(14):
    a=2*pi*i/14
    y=cos(a);z=sin(a)
    ball((51,47*y,50*z),(13,6,6),gold)
    ball((51,51*y,54*z),(8,4,4),ruby)
for i in range(40):
    a=2*pi*i/40
    ball((31,42*cos(a),46*sin(a)),(3,3,3),bright)
for j in range(2):
    tube([(51+(10-j*3)*cos(14*a),48*cos(a),53*sin(a)) for a in (2*pi*i/240 for i in range(240))],1.2,bright,True)
cuff=group();attach(cuff,base)
base=set(sc.objects)
loft([(68,0,0,40,41),(94,0,0,63,64),(109,-3,0,69,67),(125,0,0,60,64),
      (162,6,0,73,71),(202,0,0,68,71),(238,1,0,83,81),(275,0,0,76,80),
      (320,0,0,84,86),(400,0,0,100,99),(480,0,0,94,105),(552,0,0,79,79),(566,0,0,42,42),(575,0,0,2,2)],cloth,.063)
# Corded hems around the sleeve, sitting on the cloth's flutes
for dx,R in [(0,67),(6,68),(12,68)]:
    x=99+dx
    def rim(t):
        return R*(1+.061*(sin(11*t+.014*x)+.47*sin(17*t-.041*x)+.62*cos(6*t+.012*x)))
    tube([(x,-1+rim(t)*cos(t),rim(t)*sin(t)) for t in (2*pi*i/100 for i in range(100))],1.7 if dx!=6 else 2.4,gold,True)
sleeve=group();attach(sleeve,base)
# Swallow, face left? beak aimed toward the enamel sign
base=set(sc.objects)
ball((0,0,0),(32,15,12),gold,12)
ball((19,10,3),(14,13,12),bright)
ball((25,14,13),(3,3,3),black)
ball((26,15,15),(1,1,1),bright)
def feather(ps,m,z=0):
    a=mesh('Chased feather',[(x,y,z) for x,y in ps],[tuple(range(len(ps)))],m)
    sol=a.modifiers.new('Sheet','SOLIDIFY');sol.thickness=3
    bev=a.modifiers.new('Rim','BEVEL');bev.width=.8;bev.segments=3
feather([(28,12),(48,4),(29,5)],gold,6)
feather([(-12,-7),(-62,9),(-39,-9),(-64,-30),(-12,-12)],gold,5)
feather([(-4,1),(-19,31),(-52,46),(-31,11),(-14,-3)],gold,-3)
ball((0,-2,11),(20,10,6),teal,21)
feather([(8,2),(-10,26),(-62,32),(-30,4),(-4,-6)],bright,18)
for i in range(4):tube([(5-i*2,-i,19),(-14,18-i*4,20),(-54+i*8,29-i*6,20)],1.8,gold if i%2 else dark)
pin((0,-3,20),6)
bird=group();attach(bird,base)
tube([(304,-599,-32),(304,-562,0)],6,gold)
ball((304,-594,0),(24,6,8),gold)
# A spring-loaded jewel on the cards
ball((658,-766,0),(25,9,12),dark)
ball((658,-763,2),(23,8,14),bright)
ball((658,-761,3),(19,7,17),teal)
base=set(sc.objects)
ball((0,0,0),(13,13,13),gold)
ball((0,4,9),(10,9,9),ruby)
button=group();attach(button,base)
def ease(x):return (lambda t:t*t*(3-2*t))(min(1,max(0,x)))
def interp(f,ks):
    for (a,x),(b,y) in zip(ks,ks[1:]):
        if f<=b:return x+(y-x)*ease((f-a)/(b-a))
    return ks[-1][1]
def animate(f):
    a=2*pi*(f-69)/21
    tap=ease((f-37)/7)-ease((f-45)/8)
    x=interp(f,[(0,1192),(32,859),(44,878),(69,1080)])+ (9*(1-cos(a)) if f>=69 else 0)
    y=interp(f,[(0,725),(19,667),(36,690),(44,714),(69,692)])+ (4*(cos(a)-1) if f>=69 else 0)
    z=interp(f,[(0,100),(24,139),(44,76),(65,118)])
    wrist=V((x,-y,z))
    ang=interp(f,[(0,9),(16,-1),(32,6),(44,2),(69,8)])+ (1.7*(1-cos(a)) if f>=69 else 0)
    q=turn(ang)@Quaternion((1,0,0),rad(29+4*sin(f/9) if f<69 else 33))
    place(hand,wrist,q)
    elbow=V((1430,-874,-62))
    u=(elbow-wrist).to_track_quat('X','Z')
    place(cuff,wrist,u)
    place(sleeve,wrist,u)
    sleeve.scale.x=(elbow-wrist).length/524
    for j,(p,chain) in enumerate(fingers):
        at=wrist+q@p
        rot=q
        flex=interp(f-j*1.4,[(0,1),(24,.32),(38,.89),(45,1.03),(65,1)]) if f<69 else 1+.08*(cos(a)-1)
        for i,(g,L) in enumerate(chain):
            bend=([0,5,14] if j==0 else [5+j*3,26+j*6,14+j*3])[i]*flex
            if j==0:bend+=[12,11,5][i]*tap
            if i==0:rot=rot@Quaternion((0,1,0),rad((j-1.6)*2.5))
            rot=rot@turn(bend)
            place(g,at,rot)
            at+=rot@V((-L,0,0))
        if not j:print('TIP',f,tuple(round(x) for x in at),flush=True)
    place(button,(658,-747-8*tap,0),turn(0))
    place(bird,(304,-562,24),turn(6*sin(f*.22) if f<45 else [ -14,6,12][(f-45)%3]))
    bpy.context.view_layer.update()
if __name__=='__main__':
    times={}
    for f in map(int,sys.argv[sys.argv.index('--')+1:]):
        assert 0<=f<90
        t=time.perf_counter()
        animate(f)
        sc.render.filepath=str(cache/f'rig{f:03}.png')
        bpy.ops.render.render(write_still=True)
        times[f]=round(time.perf_counter()-t,4)
        print('TIMES',f,times[f],flush=True)
    with (BASE/('timings-%d.json'%time.time_ns())).open('w') as fp:json.dump(times,fp)
