"""Only the 17 new poses between the arm's last cycle and frame 0."""
from pathlib import Path
import math, sys, importlib.util, time, json
start=time.perf_counter()
base=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('doll',base/'stage.py')
s=importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)
out=base/'return'
out.mkdir(exist_ok=True)
s.sc.render.use_persistent_data=True
def pose(f):
    # Frame 342 has zero angular velocity and exactly the pose at 69.
    # The unseen frame 360 reaches frame 0. No repeated endpoint.
    r=s.ease((f-342)/18)
    s.animate(69)
    p=s.V((1080+112*r,-692-33*r,118-18*r))
    q=s.turn(8+r)@s.Quaternion((1,0,0),s.rad(33-4*r))
    s.place(s.hand,p,q)
    e=s.V((1430,-874,-62))
    u=(e-p).to_track_quat('X','Z')
    for o in (s.cuff,s.sleeve):s.place(o,p,u)
    s.sleeve.scale.x=(e-p).length/524
    # Hold the phalange angles at the relaxed values shared by both endpoints.
    for j,(root,chain) in enumerate(s.fingers):
        at=p+q@root
        rot=q
        for i,(g,L) in enumerate(chain):
            bend=([0,5,14] if j==0 else [5+j*3,26+j*6,14+j*3])[i]
            if i==0:rot=rot@s.Quaternion((0,1,0),s.rad((j-1.6)*2.5))
            rot=rot@s.turn(bend)
            s.place(g,at,rot)
            at+=rot@s.V((-L,0,0))
    settle=s.ease((f-357)/3)
    s.place(s.bird,(304,-562,24),s.turn([-14,6,12][f%3]*(1-settle)))
    s.bpy.context.view_layer.update()
def check(first,last):
    s.animate(first)
    refs={o.name:o.matrix_world.copy() for o in s.sc.objects}
    pose(last)
    delta=max(max(abs(z) for row in (o.matrix_world-refs[o.name]) for z in row) for o in s.sc.objects)
    print('POSE MAX ERROR',first,last,delta,flush=True)
    assert delta<0.003
    return delta
errors=[check(69,342),check(0,360)]
times={}
for f in range(343,360):
    path=out/f'rig{f:03}.png'
    t=time.perf_counter()
    pose(f)
    s.sc.render.filepath=str(path)
    s.bpy.ops.render.render(write_still=True)
    times[f]=round(time.perf_counter()-t,4)
    print('CLOSURE',f,times[f],flush=True)
record=dict(rigEndpointError=errors,seconds=times,wall=time.perf_counter()-start)
(out/'time.json').write_text(json.dumps(record,indent=2))
print('TOTAL CLOSURE',record['wall'],flush=True)
