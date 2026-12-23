# Potato

What if Apple launched a potato? I asked Claude Opus 5.6 to give a potato the full treatment of a flagship phone launch. It comes in three colors and runs on a single core.

[Watch the film (19 seconds, 1080p60, 40 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/potato-launch-film/potato_launch_film.mp4) · [Original prompt](prompt.txt) · [Source files](src/)

![The skin, core and flesh of a potato suspended in an exploded view](preview.jpg)

## How it works

The potato is built in [C](src/potato.c) and [Python](src/build.py). Blender Cycles renders the shots. The editor uses optical flow to fill in some frames between renders for the 60 fps export. The purple potato's fall is [simulated](src/topple.py), and the soundtrack uses the timing of the impacts.

Try changing the colors or product copy in [settings.json](settings.json). The [original build notes in Hungarian](BUILD.md) explain how to change the shape.

## Rebuild

Use a Linux environment with Bash, GCC with OpenMP, Python 3 compatible with the Blender Python package, Cairo, Git and FFmpeg. Run these commands from this folder in a fresh Python environment.

```bash
python3 -m pip install numpy bpy opencv-python OpenEXR cairocffi fonttools brotli uharfbuzz soundfile scipy
mkdir -p work out
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC src/potato.c -o work/potato.so -lm
python3 src/build.py all
python3 src/topple.py
bash render_all.sh
python3 src/comp.py video out/picture.mp4
```

The [audio setup script](setup-audio.sh) corresponds to the audio kit referenced in the prompt. It downloads external sound libraries, roughly 1.7 GB according to the original setup notes. Skip this step if you only want the picture.

```bash
bash setup-audio.sh "$PWD/audio-kit"
python3 src/audio.py "$PWD/audio-kit" work/mix.wav
bash finish.sh
```

The finished file is `out/potato_launch_film.mp4`. Package versions were not pinned in the original build notes. The commands have not been retested in a clean environment.

## Credits

The score uses recorded instruments from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE). The effects use Mixkit and CC0 samples from [GFXER's sound library](https://github.com/GFXER/sfx-library). The setup script also downloads [Clipwing's real-sfx tools](https://github.com/Clipwing/skills). The raw recordings are excluded. [Archivo](assets/Archivo-LICENSE.txt) is included under the SIL Open Font License 1.1.

This film is an independent parody.
