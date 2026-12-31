"""Runs inside Blender. Builds one shot, poses it and renders the frames you ask for."""
from pathlib import Path
import os,sys,time
began=time.perf_counter()
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from edit import *
dest,ids=sys.argv[sys.argv.index('--')+1:]
dest=Path(dest)
frames=list(map(int,ids.split(',')))
unitname=shot_of(frames[0])
assert all(shot_of(f)==unitname for f in frames)
def include(name):
    source=here/(name+'.py')
    exec(compile(source.read_text('utf8'),str(source),'exec'),globals())
for mod in ['studio','puppet','roof','acting','vista','effects','stage','launch','lids']:
    include(mod)
modules={'spark':'edge','drop':'edge','startle':'edge','friends':'hide','bottles':'hide',
'wick':'wish','climb':'blue','peek':'blue','lights':'river','answer':'blue','willow':'flourish','glow':'home'}
include('photography')
include(modules[unitname])
spp=next(c for n,a,b,c in SHOTS if n==unitname)
device=os.environ.get('CYCLES_DEVICE','OPTIX')
percent=int(os.environ.get('RENDER_PERCENT','100'))
args=NS(spp=spp,device=device,denoise='gpu' if device=='OPTIX' else 'cpu')
start()
sc.render.use_persistent_data=False
sc.render.resolution_percentage=percent
if percent<100:sc.render.image_settings.file_format='PNG'
sc.cycles.adaptive_min_samples=10
sc.cycles.adaptive_threshold=.037
sc.frame_end=END-1
palette();rooftop();skyline()
banks=[virtual(i) for i in frames]
build_vistas(banks)
build_effects(banks)
make_stage()
studio_lights()
prepare()
def note(**info):
    print('FRAMELOG',json.dumps(info),flush=True)
    with (dest/'times.jsonl').open('a') as log:print(json.dumps(info),file=log)
note(setup=time.perf_counter()-began,id=unitname,spp=spp,device=args.device,denoise=args.denoise)
for index,f in enumerate(frames):
    t=f/60
    then=time.perf_counter()
    trace={};g=Batch()
    vf=virtual(f)
    begin_shot(vf)
    play(f,t,g)
    seal(g)
    bpy.context.view_layer.update()
    out=dest/(f'{f:04d}.tga' if percent==100 else f'{f:04d}.png')
    sc.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)
    assert out.is_file()
    note(frame=f,shot=unitname,source=vf,render=time.perf_counter()-then,**trace)
