import math
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from paper import Paper
from atelier import camera


def rgb(hexcode):
    s=[int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    return [v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in s]+[1]


class Shader:
    def __init__(self,name):
        self.m=bpy.data.materials.new(name)
        self.m.use_nodes=True
        self.nodes=self.m.node_tree.nodes
        self.links=self.m.node_tree.links
        self.bs=self.nodes.get('Principled BSDF')
        self.out=self.nodes.get('Material Output')
    def node(self,t):
        return self.nodes.new('ShaderNode'+t)
    def wire(self,v,sock):
        if isinstance(v,bpy.types.NodeSocket): self.links.new(v,sock)
        else: sock.default_value=v
    def op(self,oper,a,b=0):
        n=self.node('Math'); n.operation=oper
        self.wire(a,n.inputs[0]); self.wire(b,n.inputs[1])
        return n.outputs[0]
    def mix(self,w,a,b):
        n=self.node('MixRGB')
        for i,v in enumerate([w,a,b]): self.wire(v,n.inputs[i])
        return n.outputs[0]
    def noise(self,vec,scale,detail=3):
        n=self.node('TexNoise'); self.wire(vec,n.inputs['Vector'])
        n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail
        return n.outputs['Fac']
    def scaled(self,v,s):
        n=self.node('VectorMath'); n.operation='MULTIPLY'
        self.wire(v,n.inputs[0]); self.wire(s,n.inputs[1]); return n.outputs['Vector']
    def paint(self,c,rough=.60,metal=0):
        self.wire(c,self.bs.inputs['Base Color'])
        self.wire(rough,self.bs.inputs['Roughness'])
        self.wire(metal,self.bs.inputs['Metallic'])
    def bump(self,h,dist,strength):
        n=self.node('Bump'); self.wire(h,n.inputs['Height']); self.wire(dist,n.inputs['Distance'])
        self.wire(strength,n.inputs['Strength']); self.wire(n.outputs[0],self.bs.inputs['Normal'])
    def image(self,path,raw=False):
        n=self.node('TexImage'); n.image=bpy.data.images.load(str(ROOT/path))
        if raw: n.image.colorspace_settings.name='Non-Color'
        return n.outputs[0]
    def emission(self,c,strength=1):
        n=self.node('Emission');self.wire(c,n.inputs[0]);self.wire(strength,n.inputs[1]);self.wire(n.outputs[0],self.out.inputs[0])


def washi():
    s=Shader('Beni | kozo, mica and gold')
    maps=s.node('SeparateColor'); s.wire(s.image('washi.png',True),maps.inputs[0])
    fiber,foil,ink=maps.outputs[0],maps.outputs[1],maps.outputs[2]
    front=s.mix(fiber,rgb('a43229'),rgb('f3704f'))
    back=s.mix(fiber,rgb('d3a582'),rgb('ffe8c1'))
    side=s.node('NewGeometry').outputs['Backfacing']
    base=s.mix(side,front,back)
    base=s.mix(s.op('MULTIPLY',ink,.47),base,s.mix(side,rgb('792c30'),rgb('b87557')))
    base=s.mix(s.op('MULTIPLY',foil,.91),base,rgb('fbd089'))
    uv=s.node('SeparateXYZ'); s.wire(s.node('TexCoord').outputs['UV'],uv.inputs[0])
    u,v=uv.outputs[0],uv.outputs[1]
    for j,(line,fa,fb) in enumerate([(s.op('SUBTRACT',u,v),13,27),(s.op('SUBTRACT',s.op('ADD',u,v),1),38,51),
                                      (s.op('SUBTRACT',u,.5),63,76)]):
        mask=s.op('MAXIMUM',0,s.op('SUBTRACT',1,s.op('MULTIPLY',s.op('ABSOLUTE',line),420)))
        driver=s.node('Value').outputs[0]
        driver.default_value=0;driver.keyframe_insert('default_value',frame=fa)
        driver.default_value=.25;driver.keyframe_insert('default_value',frame=fb)
        base=s.mix(s.op('MULTIPLY',mask,driver),base,rgb('ffe4b4'))
    s.paint(base,.71,s.op('MULTIPLY',foil,.28));s.bump(fiber,.0038,.24)
    tr=s.node('BsdfTranslucent'); s.wire(s.mix(.26,base,rgb('ffd6aa')),tr.inputs[0])
    mix=s.node('MixShader');s.wire(.22,mix.inputs[0]);s.wire(s.bs.outputs[0],mix.inputs[1])
    s.wire(tr.outputs[0],mix.inputs[2]);s.wire(mix.outputs[0],s.out.inputs[0])
    return s.m


def material(mid):
    specs={2:('Cut fibre','e8bd92','fff0cb',.79),3:('Fumed oak','302c2c','78604e',.40),
           4:('Hinoki frames','412e2b','aa7950',.44),5:('Limewash','848274','cbc5ac',.92),
           6:('Worn brass','765739','ceab69',.33),7:('Sill','433433','806747',.43),
           8:('Shoji','dfc49e','f5e1b9',.83),9:('Tenmoku glaze','153a3a','537371',.25),
           10:('Twigs','37282b','644a34',.73),11:('Maple leaves','82342f','d3794b',.58),
           13:('Iron slip','46312c','7d5d42',.42),14:('Tea','3e2019','83502d',.15)}
    if mid>=20:
        s=Shader('Foothills '+str(mid-19))
        c=['52656b','72808a','94949a','b5a6a7','d2b5ad'][mid-20]
        p=s.node('NewGeometry').outputs['Position']; tex=s.noise(s.scaled(p,(.4,.7,.7)),1.2,3)
        low=np.array(rgb(c));high=low.copy();low[:3]*=.90;high[:3]*=1.10
        s.emission(s.mix(tex,tuple(low),tuple(high)),1)
        return s.m
    name,low,high,rough=specs[mid];s=Shader(name)
    p=s.node('NewGeometry').outputs['Position']
    if mid in (3,4,7):
        v=s.scaled(p,(.52,16,9) if mid==3 else (3.5,9,2.1))
        tex=s.noise(v,2.2,4)
        vein=s.noise(v,6,2)
        tex=s.op('ADD',s.op('MULTIPLY',tex,.78),s.op('MULTIPLY',vein,.22))
        s.bump(vein,.006,.20)
    else:
        tex=s.noise(p,13 if mid==9 else 5,3)
        if mid==9: s.bump(s.noise(p,140,2),.002,.16)
    color=s.mix(tex,rgb(low),rgb(high))
    s.paint(color,rough,.61 if mid==6 else .0)
    if mid==8:
        s.wire(color,s.bs.inputs['Emission Color']);s.wire(.47,s.bs.inputs['Emission Strength'])
    return s.m


def mesh_obj(name,coords,faces):
    me=bpy.data.meshes.new(name);me.from_pydata(coords,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    return ob


def uv_map(me,uv):
    layer=me.uv_layers.new(name='Sheet coordinates')
    layer.data.foreach_set('uv',np.ascontiguousarray(uv,dtype='f4').ravel())


def light(name,typ,loc,power,color,target,size):
    ld=bpy.data.lights.new(name,typ);o=bpy.data.objects.new(name,ld)
    bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    ld.color=color;ld.energy=power
    if typ=='SUN': ld.angle=size
    else: ld.shape='DISK';ld.size=size
    if hasattr(ld,'use_contact_shadow'):
        ld.use_contact_shadow=True;ld.contact_shadow_distance=.8;ld.contact_shadow_bias=.008
    return ld


bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
scene.render.fps=30;scene.frame_start=0;scene.frame_end=599
scene.render.use_persistent_data=True
scene.eevee.taa_render_samples=12
scene.eevee.use_gtao=True;scene.eevee.gtao_distance=.55;scene.eevee.gtao_factor=1.2
scene.eevee.use_soft_shadows=True
scene.view_settings.view_transform='AgX'
world=bpy.data.worlds.new('Evening air');scene.world=world;world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.46,.51,.62,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.60
room=np.load(ROOT/'room.npy')
materials={i:material(i) for i in sorted(set(room[:,8].astype(int))|{2})}
room_obj=mesh_obj('Atelier | wood, clay, saplings and distant ridges',room[:,:3].tolist(),
                  np.arange(len(room)).reshape(-1,3).tolist())
used=sorted(set(room[:,8].astype(int)))
for i in used:room_obj.data.materials.append(materials[i])
room_obj.data.polygons.foreach_set('material_index',np.array([used.index(i) for i in room[::3,8]],dtype='i4'))

sky=Shader('Afterglow | painted atmosphere')
sky.emission(sky.image('afterglow.jpg'),1.22)
pos=[];uv=[]
for i in range(256):
    for j,z in [(i,-.55),(i+1,-.55),(i+1,1.25),(i,-.55),(i+1,1.25),(i,1.25)]:
        u=j/256;a=(u*2-1)*np.pi
        pos.append([255*np.sin(a),255*np.cos(a),z*255]);uv.append([u,(z+.55)/1.80])
bg=mesh_obj('Evening horizon',pos,np.arange(len(pos)).reshape(-1,3).tolist())
bg.data.materials.append(sky.m);uv_map(bg.data,uv)
sky.m.shadow_method='NONE'
light('Through the open window','SUN',(1.6,7.3,4.0),2.85,(1,.78,.55),(0,0,0),.115)
light('Sky from the open bay','AREA',(-2.8,3.55,4.8),530,(1,.86,.73),(0,0,.2),5.5)
light('Blue wall return','AREA',(-1.5,-3.2,5.3),410,(.77,.86,1),(0,0,.22),6)
light('Sidelight on the cut edges','AREA',(4.4,.5,3.2),165,(1,.68,.47),(0,0,.3),3.4)

sheet=Paper()
geom=sheet.mesh(0)
bird=mesh_obj('Tsuru | one uncut square',geom[:,:3].tolist(),np.arange(len(geom)).reshape(-1,3).tolist())
bird.data.materials.append(washi());bird.data.materials.append(materials[2])
bird.data.polygons.foreach_set('material_index',np.array(geom[::3,8]-1,dtype='i4'))
uv_map(bird.data,geom[:,6:8])
cam=bpy.data.cameras.new('Portrait lens');cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.clip_end=430;cam.clip_start=.035
cam.dof.use_dof=True;cam.dof.aperture_blades=8
eye=bpy.data.objects.new('Camera',cam);bpy.context.collection.objects.link(eye);scene.camera=eye


def animate(sc,*_):
    t=(sc.frame_current+.5)/30
    g=sheet.mesh(t)
    bird.data.vertices.foreach_set('co',np.ascontiguousarray(g[:,:3]).ravel());bird.data.update()
    loc,target,fov=camera(t);eye.location=loc
    look=Vector(target-loc);eye.rotation_euler=look.to_track_quat('-Z','Y').to_euler()
    cam.lens=12/math.tan(fov/2)
    cam.dof.focus_distance=max(.5,float((np.mean(g[:len(sheet.original),:3],axis=0)-loc)@np.array(look.normalized())))
    cam.dof.aperture_fstop=.51+.32*min(1,max(0,(t-11)/5))


if __name__=='__main__':
    bpy.app.handlers.frame_change_pre.append(animate)
    scene.frame_set(0)
    scene.render.image_settings.file_format='FFMPEG';scene.render.ffmpeg.format='MPEG4'
    scene.render.ffmpeg.codec='H264';scene.render.ffmpeg.constant_rate_factor='HIGH'
    scene.render.ffmpeg.ffmpeg_preset='GOOD'
    scene.render.filepath=str(ROOT/'take-one.mp4')
    bpy.ops.render.render(animation=True)
