import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from film import bird, cam, eye, scene

WORK = ROOT / 'recovery-01'
frames = json.loads((WORK / 'camera.json').read_text())

# Native point-cache evaluation avoids mutating the render mesh in a callback.
cache = bird.modifiers.new('Baked folds | same source times', 'MESH_CACHE')
cache.cache_format = 'MDD'
cache.filepath = str(WORK / 'folds.mdd')
cache.forward_axis = 'POS_Y'
cache.up_axis = 'POS_Z'
cache.play_mode = 'CUSTOM'
cache.time_mode = 'FRAME'
for frame in (0, len(frames) - 1):
    cache.eval_frame = float(frame)
    cache.keyframe_insert(data_path='eval_frame', frame=frame)
for fc in bird.animation_data.action.fcurves:
    for k in fc.keyframe_points:
        k.interpolation = 'LINEAR'

eye.rotation_mode = 'QUATERNION'
previous = None
for i, (loc, target, lens, focus, aperture) in enumerate(frames):
    eye.location = loc
    q = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y')
    if previous is not None:
        q.make_compatible(previous)
    previous = q.copy()
    eye.rotation_quaternion = q
    eye.keyframe_insert('location', frame=i)
    eye.keyframe_insert('rotation_quaternion', frame=i)
    cam.lens = lens
    cam.dof.focus_distance = focus
    cam.dof.aperture_fstop = aperture
    cam.keyframe_insert('lens', frame=i)
    cam.keyframe_insert('dof.focus_distance', frame=i)
    cam.keyframe_insert('dof.aperture_fstop', frame=i)

scene.render.use_persistent_data = False
scene.render.use_lock_interface = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 6
scene.eevee.taa_render_samples = 8
scene.eevee.shadow_cube_size = '512'
scene.eevee.shadow_cascade_size = '1024'
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.quality = 96
scene.render.filepath = str(WORK / 'frames' / 'tsuru_####')
scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(WORK / 'tsuru.blend'))
