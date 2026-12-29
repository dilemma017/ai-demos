"""Local build of the second, self-acting version."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
for src in ('stage.py','costume.py','eyes.py','performance.py','grip.py','theater.py'):
    path=ROOT/src
    if path.exists():exec(compile(path.read_text(encoding="utf-8-sig"),str(path),'exec'))
def draw(f):
    b=time.perf_counter()
    report=act(f)
    if 'setArm' in globals():report.update(setArm(f))
    if 'setStage' in globals():setStage(f)
    bpy.context.view_layer.update()
    sc.render.filepath=str(cache/f'lady{f:03}.png')
    bpy.ops.render.render(write_still=True)
    secs=time.perf_counter()-b
    return dict(f=int(f),seconds=round(secs,4),**report)
print('BOOT',round(time.perf_counter()-start,4),flush=True)
record=dict(settings=config,setup=time.perf_counter()-start,frames=[])
seq=config.get('frames',list(range(config.get('first',0),config.get('last',359)+1)))
for f in seq:
    if config.get('skip') and (cache/f'lady{f:03}.png').is_file():continue
    report=draw(f)
    record['frames'].append(report)
    record['wall']=round(time.perf_counter()-start,4)
    print('POSE',json.dumps(report),flush=True)
    (cache/(config.get('label','timing')+'.json')).write_text(json.dumps(record,indent=2))
print('END',round(time.perf_counter()-start,5),flush=True)
