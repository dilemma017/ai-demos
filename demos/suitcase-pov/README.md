# Suitcase POV

I asked Claude Opus 5.6 to show an airport through the eyes of a suitcase. The X-ray finds a garden gnome in sunglasses. Then the suitcase, tagged for Honolulu, lands in Reykjavik.

[Watch the film (21 seconds, 960×540 preview render, 10 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/suitcase-pov/suitcase-pov.mp4) · [Original prompt](prompt.txt) · [Source](src/)

![An airport X-ray of a suitcase with a garden gnome in sunglasses inside](preview.jpg)

## How it was made

Claude wrote Python that builds the whole airport in Blender and renders it with Cycles. No AI video model and no downloaded 3D models were used. It took about 3 hours and 20 minutes of work. The sound is mixed from recorded samples and timed to the scene code.

The video here is a low-resolution preview render. The scripts can also render it in 1920×1080 at 30 fps.

## Render it yourself

You need Windows, Blender 4.1 or newer, a graphics card that Blender supports, and FFmpeg.

1. Download the [src](src/) folder.
2. Start `RENDER.bat`. You can close it any time and start it again later. It continues where it stopped.
3. The finished film is `suitcase_pov.mp4` in the same folder.

To try a single frame on any system:

```bash
blender -b --factory-startup -P src/scene/render.py -- --cpu --w 640 --spp 24 --frames 282 --out frames
```

The airport is built in [shots.py](src/scene/shots.py) and [core.py](src/scene/core.py). The camera look is in [post.py](src/scene/post.py). The [finished soundtrack](src/suitcase_sound.wav) is included, but the script that mixed it is not.
