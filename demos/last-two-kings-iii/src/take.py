import sys
from pathlib import Path
src=Path(__file__).absolute().parent
sys.path.insert(0,str(src))
import bpy
if 'core' not in sys.modules:bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *
from kings import King
from stage import board,build_army,set_army,hideextra
from case import Close
from camera import *
import argparse,traceback
a=argparse.ArgumentParser()
a.add_argument("folder");a.add_argument("frames")
a.add_argument("--fine",action="store_true");a.add_argument("--width",type=int,default=640)
a.add_argument("--samples",type=int,default=12);a.add_argument("--force",action="store_true")
a.add_argument("--no-persist",action="store_true")
a.add_argument('--tile',type=int,default=0);a.add_argument('--shutter',type=float,default=.346)
a.add_argument('--threshold',type=float,default=.071);a.add_argument('--bounce',type=int,default=3)
a.add_argument('--denoise',default='OPENIMAGEDENOISE');a.add_argument('--denoise-cpu',action='store_true')
a.add_argument('--prefilter',default='ACCURATE');a.add_argument('--device',default='OPTIX')
a.add_argument('--cover',action='store_true');a.add_argument('--lean',action='store_true');a.add_argument('--depth',action='store_true');a.add_argument('--prepare',action='store_true');a.add_argument('--save',action='store_true')
opt=a.parse_args(sys.argv[sys.argv.index('--')+1:])
fine=opt.fine
width=opt.width
folder=D/'work'/opt.folder;folder.mkdir(parents=True,exist_ok=True)
def parse(s):
    if s=='proof':return proofs
    out=[]
    for q in s.split(','):
        t=list(map(int,q.split('-')))
        out+=list(range(t[0],t[-1]+1))
    return out
frames=parse(opt.frames)
def committed(i):
    n='%04d'%i
    bmp=folder/(n+'.bmp')
    return bmp.is_file() and bmp.stat().st_size>=54+width*(width*9//16)*3 and (folder/'lens'/(n+'.json')).is_file() and (not opt.depth or (folder/'depth'/(n+'.png')).is_file())
if not opt.force:frames=[f for f in frames if not committed(f)]
if not frames:print('already complete');sys.exit(0)
b=board(fine)
army=build_army(fine)
for o,x,y,h,s,k in army[0]:o.parent=None
kings=[King(i,fine) for i in [0,1]]
end=Close(fine)
from particles import Effects
fx=Effects(fine)
c=makecam()
scene.render.resolution_x=width;scene.render.resolution_y=width*9//16;scene.render.resolution_percentage=100
scene.render.fps=60;scene.render.image_settings.file_format='BMP';scene.render.image_settings.color_mode='RGB'
scene.frame_start=0;scene.frame_end=1559
scene.world=bpy.data.worlds.new('The silence')
scene.world.color=(.042,.042,.042)
scene.render.film_transparent=False
scene.render.use_file_extension=True
if not fine:
    scene.render.engine='BLENDER_WORKBENCH'
    scene.display.render_aa='FXAA'
    scene.display.shading.light='STUDIO'
    scene.display.shading.color_type='MATERIAL'
    scene.display.shading.show_shadows=False
    scene.display.shading.show_cavity=True
    scene.display.shading.cavity_type='WORLD'
    scene.display.shading.show_specular_highlight=True
    scene.display.shading.background_type='WORLD'
    scene.view_settings.view_transform='Standard'
else:
    from lighting import setup,edge_fill
    setup(scene,opt)
print('SCENE READY',time.perf_counter()-start,len(scene.objects),flush=True)
def pose(f):
    for k in kings:k.pose(f)
    if f<1318:
        b.location=(0,0,0);set_army(f,*army)
    else:
        b.location.z=-.62;hideextra()
        for o,*_ in army[0]:inactive(o)
        for o,*_ in army[1]:inactive(o)
    end.pose(f);point(c,f);fx.pose(f)
    if f>=1468:
        # Keep the lining and both kings together as the casket rocks.
        for k in kings:
            k.obj.location=end.case.matrix_basis@k.obj.location
            k.obj.rotation_euler=(end.case.rotation_euler.to_matrix()@k.obj.rotation_euler.to_matrix()).to_euler()
    if fine and opt.cover and 165<=f<=169:
        # Keep both bases and every point of the crowns within the cover's safe area.
        aim=V((0,-.015,1.552))
        az,el=map(radians,(-2.2,8.35))
        offset=V((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
        d=6.985*70/36
        moveq(c,aim+offset*d,(-offset).to_track_quat('-Z','Y'))
        c.data.lens=70;c.data.dof.focus_distance=d;c.data.dof.aperture_fstop=.62
# Expose the moving rigid parts only within this setup. No streaks across a splice.
moving=[o for o in scene.objects if o.type in ('MESH','EMPTY','CAMERA')]
keyed=[]
def clear():
    for o in keyed:
        if o.animation_data:
            action=o.animation_data.action;o.animation_data_clear()
            if action and not action.users:bpy.data.actions.remove(action)
    keyed.clear()
def expose(f):
    clear()
    scene.frame_set(f)
    active=fine and opt.shutter>.001 and f not in allcuts and f+1 not in allcuts and f not in (1199,1200) and (0<f<1141 or 1199<=f<1532)
    scene.render.use_motion_blur=active
    if not active:
        pose(f)
        return
    scene.render.motion_blur_shutter=opt.shutter
    def capture(t):
        pose(t)
        return [(o.location.copy(),o.rotation_quaternion.copy() if o.rotation_mode=='QUATERNION' else o.rotation_euler.copy(),o.scale.copy()) for o in moving]
    a=capture(f-.43);b=capture(f+.43);m=capture(f)
    for o,left,right,mid in zip(moving,a,b,m):
        if left==right==mid:continue
        if max((mid[0]-left[0]).length,(mid[0]-right[0]).length)>2.35:continue
        if type(mid[1])!=type(left[1]) or type(mid[1])!=type(right[1]):continue
        rotpath='rotation_quaternion' if o.rotation_mode=='QUATERNION' else 'rotation_euler'
        if rotpath=='rotation_quaternion':
            for key in (left[1],right[1]):
                if key.dot(mid[1])<0:key.negate()
        keyed.append(o)
        for t,(p,r,s) in ((-.43,left),(.43,right),(0,mid)):
            o.location=p;setattr(o,rotpath,r);o.scale=s
            for k,channel in enumerate(('location',rotpath,'scale')):
                if left[k]!=right[k] or left[k]!=mid[k]:o.keyframe_insert(data_path=channel,frame=f+t)
        if o.animation_data:
            for fc in o.animation_data.action.fcurves:
                for pt in fc.keyframe_points:pt.interpolation='LINEAR'
    bpy.context.view_layer.update()
def cull():
    # Cycles builds an accelerator even for actors stored under the floor. Remove only fully retired geometry.
    hidden={}
    def off(o):
        if o in hidden:return hidden[o]
        v=max(o.scale)<.00014 or (o.parent is not None and off(o.parent))
        hidden[o]=v
        return v
    for o in moving:
        if o.type=='MESH':
            v=off(o)
            if o.hide_render!=v:o.hide_render=v
def camera_record(f):
    cam=c.data
    return dict(frame=f,cut=shotid(f),pos=list(c.location),lens=cam.lens,focus=cam.dof.focus_distance,fstop=cam.dof.aperture_fstop,
        back=[list(v) for v in c.rotation_quaternion.to_matrix().transposed()],bodies=[list(k.obj.location) for k in kings],
        weapons=[[list(sword(f,j)[0]),list(sword(f,j)[3])] for j in [0,1]])
if opt.prepare:
    for f in proofs:expose(f)
    print('model and animation preflight OK',time.perf_counter()-start)
    clear();sys.exit(0)
(folder/'lens').mkdir(exist_ok=True)
for f in frames:
    if (folder/'pause.after.frame').exists():print('paused at',f,flush=True);break
    print('BEGIN',f,flush=True)
    t=time.perf_counter()
    expose(f)
    if opt.lean:cull()
    if fine:edge_fill(f)
    if f==frames[0] and opt.save:bpy.ops.wm.save_as_mainfile(filepath=str(folder/'look.blend'),compress=True,copy=True)
    (folder/'lens'/('%04d.json'%f)).write_text(json.dumps(camera_record(f)))
    ready=time.perf_counter()
    name=folder/('%04d.bmp'%f)
    tmp=folder/('%04d.partial.bmp'%f)
    scene.render.filepath=str(tmp)
    bpy.ops.render.render(write_still=True)
    if tmp.stat().st_size<width*(width*9//16)*3:raise IOError('incomplete frame')
    if opt.depth and not (folder/'depth'/('%04d.png'%f)).exists():raise RuntimeError('No distance pass')
    os.replace(tmp,name)
    dt=time.perf_counter()-t
    with open(folder/'times.jsonl','a') as log:print(json.dumps(dict(frame=f,shot=shotid(f),seconds=dt,pose=ready-t,elapsed=time.perf_counter()-start,utc=time.time(),samples=opt.samples,width=width,settings={k:v for k,v in vars(opt).items() if k!='frames'})),file=log)
    print('FRAME',f,'OK',round(dt,3),flush=True)
