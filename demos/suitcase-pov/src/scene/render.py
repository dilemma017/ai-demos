# usage: blender -b --python-exit-code 3 -P render.py -- [--w 1920] [--spp 160] [--frames 10,40-60] [--out DIR] [--cpu]
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, argparse, math
import core, shots, post
ap = argparse.ArgumentParser(); ap.add_argument('--w', type=int, default=1920); ap.add_argument('--spp', type=int, default=160); ap.add_argument('--frames', default='')
ap.add_argument('--out', default='frames'); ap.add_argument('--cpu', action='store_true'); ap.add_argument('--limit', type=float, default=0); ap.add_argument('--raw', action='store_true'); ap.add_argument('--force', action='store_true'); ap.add_argument('--save', default=''); ap.add_argument('--audio-events', default='')
a = ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
want = []
for p in filter(None, a.frames.split(',')):
    q = p.split('-'); want += range(int(q[0]), int(q[-1])+1)
want = want or list(range(0, shots.TOTAL)); out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)

def setup(s):
    r = s.render; r.engine = 'CYCLES'; r.resolution_x = a.w; r.resolution_y = a.w*9//16; r.resolution_percentage = 100; c = s.cycles
    c.samples = a.spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 24; c.volume_bounces = 0; c.use_light_tree = False
    c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1.; c.time_limit = a.limit
    r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True
    try: c.rolling_shutter_type = 'TOP'; c.rolling_shutter_duration = .35
    except Exception: pass
    if not a.cpu:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for dev in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
            try:
                pr.compute_device_type = dev; pr.get_devices(); on = [d for d in pr.devices if d.type == dev]
                if on:
                    for d in pr.devices: d.use = d.type == dev
                    c.device = 'GPU'; print('GPU:', dev, on[0].name); break
            except Exception: pass
        if c.device != 'GPU': print('\nERROR: Blender found no usable graphics card (OptiX/CUDA). Update the NVIDIA driver and try again.\n', flush=True); sys.exit(4)
    try: c.denoiser = 'OPTIX' if c.device == 'GPU' and dev == 'OPTIX' else 'OPENIMAGEDENOISE'
    except TypeError: c.denoiser = 'OPENIMAGEDENOISE'
    i = r.image_settings; i.file_format = 'OPEN_EXR'; i.color_depth = '16'; i.color_mode = 'RGB'
    v = s.view_settings; v.view_transform = 'AgX'
    try: v.look = 'AgX - Medium High Contrast'
    except Exception: pass
def missing(f): return not os.path.exists(os.path.join(out, '%04d.jpg' % f))
inside = lambda f: any(q[1] <= f < q[2] for q in shots.SHOTS)
for f in want:      # the dark moments between two places
    if not inside(f) and missing(f):
        im = bpy.data.images.new('black', a.w, a.w*9//16, alpha=False); im.file_format = 'JPEG'; im.filepath_raw = os.path.join(out, '%04d.jpg' % f); im.save(); bpy.data.images.remove(im)
for f in os.listdir(out):   # leftovers of an interrupted run
    if f.startswith('_tmp_') or f.endswith('.part.jpg'): os.remove(os.path.join(out, f))
todo = [f for f in want if missing(f) or a.force]; print('%d of %d frames to render' % (len(todo), len(want)), flush=True)
done, t0 = 0, 0
for name, f0, f1, build, look in shots.SHOTS:
    fr = [f for f in want if f0 <= f < f1 and (a.force or not os.path.exists(os.path.join(out, '%04d.jpg' % f)))]
    if not fr: continue
    tb = time.time(); s = core.reset(); setup(s); build(f0, f1); s = bpy.context.scene; print('shot', name, 'built in %.1fs' % (time.time()-tb), flush=True)
    if a.save: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.save))
    for f in fr:
        if not t0: t0 = time.time()
        t1 = time.time(); s.frame_set(f); exr = os.path.join(out, '_tmp_%04d.exr' % f); s.render.filepath = exr; bpy.ops.render.render(write_still=True); t2 = time.time()
        post.run(exr, os.path.join(out, '%04d.jpg' % f), f, **look(f/core.FPS)); 
        if not a.raw: os.remove(exr)
        done += 1; print('frame %d  render %.1fs post %.1fs' % (f, t2-t1, time.time()-t2), flush=True)
        if done == 10: e = (time.time()-t0)/10; left = len([x for x in want if missing(x)]); print('\n*** %.1f s per frame, estimated time left: %.0f minutes ***\n' % (e, left*e/60), flush=True)
left = [x for x in want if missing(x)]
if left: print('ERROR: %d frames are missing, first: %d' % (len(left), left[0])); sys.exit(5)
print('ALL FRAMES READY', flush=True)
