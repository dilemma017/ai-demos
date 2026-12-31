"""Render frames of the film with Blender. Finished frames are skipped when you run it again.

python src/render.py work/film 0-1481
python src/render.py work/look 0 120 1100 1300 --percent 40
"""
import argparse,os,shutil,subprocess
from pathlib import Path
from edit import SHOTS,END
ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('folder',type=Path)
ap.add_argument('frames',nargs='+',help='single frames or ranges such as 0-179')
ap.add_argument('--percent',type=int,default=100,help='smaller PNG previews below 100')
ap.add_argument('--device',default=os.environ.get('CYCLES_DEVICE','OPTIX'),help='OPTIX, CUDA or CPU')
ap.add_argument('--blender',default=os.environ.get('BLENDER') or shutil.which('blender'))
a=ap.parse_args()
if not a.blender:ap.error('Blender not found, use --blender or set BLENDER')
ids=[]
for part in a.frames:
    first,_,last=part.partition('-')
    ids.extend(range(int(first),int(last or first)+1))
if not all(0<=f<END for f in ids):ap.error(f'frames go from 0 to {END-1}')
out=a.folder.resolve();out.mkdir(parents=True,exist_ok=True)
ext='.tga' if a.percent==100 else '.png'
env=dict(os.environ,CYCLES_DEVICE=a.device,RENDER_PERCENT=str(a.percent))
for name,start,end,_ in SHOTS:
    todo=[f for f in sorted(set(ids)) if start<=f<end and not (out/f'{f:04d}{ext}').exists()]
    # Short batches keep the command line within the Windows limit.
    for i in range(0,len(todo),200):
        batch=todo[i:i+200]
        print(name,batch[0],'to',batch[-1],flush=True)
        subprocess.run([a.blender,'-b','--factory-startup','--python-exit-code','5','--python',str(Path(__file__).with_name('paint.py')),
            '--',str(out),','.join(map(str,batch))],check=True,env=env)
