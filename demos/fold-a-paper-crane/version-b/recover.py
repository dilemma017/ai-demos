import json
import math
import struct
import subprocess
from pathlib import Path

import numpy as np

from atelier import camera
from paper import Paper

ROOT = Path(__file__).resolve().parent
WORK = ROOT / 'recovery-01'
FRAMES = WORK / 'frames'
BLENDER = 'blender'
FFMPEG = 'ffmpeg'
FINAL = ROOT / 'Tsuru-Recovery-01.mp4'
COUNT = 600
FPS = 30


def bake():
    sheet = Paper()
    views = []
    with (WORK / 'folds.mdd').open('xb') as out:
        for i in range(COUNT):
            t = (i + .5) / FPS
            points = sheet.mesh(t)[:, :3]
            if i == 0:
                out.write(struct.pack('>ii', COUNT, len(points)))
                out.write((np.arange(COUNT) / FPS).astype('>f4').tobytes())
            out.write(points.astype('>f4').tobytes())
            eye, look, fov = camera(t)
            axis = (look - eye) / np.linalg.norm(look - eye)
            focus = (points[:len(sheet.original)].mean(axis=0) - eye) @ axis
            views.append([eye.tolist(), look.tolist(), 12 / math.tan(fov / 2),
                          float(max(.5, focus)), .51 + .32 * np.clip((t-11)/5, 0, 1)])
    (WORK / 'camera.json').write_text(json.dumps(views))


def blender(label, *args):
    log = WORK / (label + '.log')
    with log.open('xb') as stream:
        result = subprocess.run([BLENDER, '-b', *args], stdout=stream, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError(log.read_text(errors='replace')[-4000:])


if __name__ == '__main__':
    if FINAL.exists():
        raise FileExistsError(FINAL)
    WORK.mkdir()
    FRAMES.mkdir()
    bake()
    print('Motion cached. Preparing unchanged scene.', flush=True)
    blender('setup', '--factory-startup', '--python-exit-code', '9', '-P', ROOT / 'recovery_scene.py')
    # Each process owns a finite batch and exits before the next one starts.
    for first in range(0, COUNT, 50):
        last = min(first + 49, COUNT - 1)
        blender(f'frames-{first:04d}', WORK / 'tsuru.blend', '-t', '6',
                '-s', str(first), '-e', str(last), '-a')
        print(f'{last + 1}/{COUNT} frames written', flush=True)
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-n',
                    '-framerate', str(FPS), '-start_number', '0', '-i', FRAMES / 'tsuru_%04d.jpg',
                    '-i', ROOT / 'fold-and-air.wav', '-map', '0:v:0', '-map', '1:a:0',
                    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '17',
                    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                    '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k',
                    '-t', '20', '-movflags', '+faststart', FINAL], check=True)
    print(FINAL, flush=True)
