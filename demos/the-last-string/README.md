# The Last String

A tangerine turns into a planet and the little white string still won't let go.

[![A tangerine with a green leaf floats in front of a nebula with rings of ice around it](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-last-string/the-last-string.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-last-string/the-last-string.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/) · [Sound cues](audio/cues.json)

I made this 24-second loop with GPT 6.3 Astra. The slice that swings at you in the first second is the same one that comes back around the planet at the end, still tied to the fruit.

## Inside the shot

- [botany.py](src/botany.py) builds the peel, slices, leaf and white threads as geometry. [acts.py](src/acts.py) moves them and the camera.
- [macro.py](src/macro.py) is the flight through the pulp. One of the juice sacs swells into a drop, and [cosmos.py](src/cosmos.py) takes over once the camera is inside.
- [studio.py](src/studio.py) and the shaders next to it draw the picture with OpenGL. Each frame blends at least eight moments for motion blur and depth of field.
- [music.py](src/music.py) places 235 notes and accents from recorded instruments. [foley.py](src/foley.py) adds 35 effects timed to the fruit.

The film was rendered at 3840 × 2160 and 60 fps in about six and a half minutes on a GPU, plus a short fix. The MP4 here is a 1920 × 1080 copy with the same sound.

## Render locally

You need Windows, an NVIDIA GPU, Python 3.11 or newer with NumPy and Pillow, and FFmpeg with libx264 and ffprobe on your PATH. From this folder, try three stills first.

```sh
pip install numpy pillow
python src/render.py look 1280 8 test 0 4.7 20.3
```

They land in `look/test/`. To render all 1440 frames in 4K and join them with the soundtrack, run

```sh
python src/render.py film release 8
python src/join.py release
```

This writes `the-last-string-4k.mp4`. The renderer works one second at a time and skips finished seconds when you run it again. If you change the scene, use a new name instead of `release`.

`python src/geometry_check.py` checks the shapes, the path of the slice and the loop without a GPU.

## Rebuild the sound

The finished soundtrack is in the MP4. The raw samples are not included. Put VSCO 2 Community Edition and the effects named in [cues.json](audio/cues.json) in `sounds/VSCO-2-CE` and `sounds/SFX-Mixkit-CC0`, or point `TANGERINE_SOUNDS` to the folder that holds both.

```sh
python src/music.py
python src/foley.py
python src/mix.py
```

For this release I replaced local paths with settings, simplified the joining step and left out intermediate renders and review scripts. The geometry check passes with this copy. The film was not rendered again from this folder.
