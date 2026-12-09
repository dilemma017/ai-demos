import sys
from pathlib import Path
import bpy

start, end = map(int, sys.argv[sys.argv.index("--") + 1:])
out = Path(__file__).resolve().parent / "frames"
sc = bpy.context.scene
assert 113 <= start <= end <= 599
assert all(not (out / f"frame_{i:04}.jpg").exists() for i in range(start, end + 1))
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "CUDA"
prefs.get_devices()
devices = [d for d in prefs.devices if d.type == "CUDA"]
assert devices, "CUDA device unavailable"
for d in prefs.devices:
    d.use = d.type == "CUDA"
sc.cycles.device = "GPU"
sc.render.use_persistent_data = False
sc.render.use_overwrite = False
sc.render.filepath = str(out / "frame_")
sc.frame_start, sc.frame_end = start, end
bpy.ops.render.render(animation=True)
