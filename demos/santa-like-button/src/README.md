# Source notes

- `anim.py`: the performance, 12 poses a second. Writes `frames.txt` for the picture and `events.json` for the sound.
- `geom.h`, `models.h`, `mats.h`: puppets, props, set and materials.
- `core.h`, `film.cpp`: ray tracer on Embree 4.3.3 and Open Image Denoise 2.3.3. CPU only.
- `glyphs.py`: chalkboard, clock face and counter digits.
- `cover.py`: the pose of the cover picture.
- `audio/mix.py`: sound and music from recorded samples, placed on the event times.
- `draft.sh`, `still.sh`: a small version of the whole film, or a sheet of single frames.

## Rebuild

You need Linux with GCC, FFmpeg and Python 3 (numpy, scipy, Pillow). Unpack the official Embree 4.3.3 and Open Image Denoise 2.3.3 releases into `embree/` and `oidn/` in one folder. The sound library comes from [setup-audio.sh](../../gift-shake/src/audio/setup-audio.sh) in the Gift Shake demo. The digits use Poppins Bold from Google Fonts; its path is set in `glyphs.py`.

    python3 glyphs.py && python3 anim.py
    DL=<folder with embree/ and oidn/> bash build.sh
    mkdir -p out && ./film frames.txt 0 156 1 1920 1080 8 > out/film.raw
    KIT=<audio kit> python3 audio/mix.py
    bash finish.sh

The cover picture:

    python3 cover.py && ./film cover.txt 0 1 1 1920 1080 32 > cover.raw

A finished 1920×1080 frame takes about 20 seconds on two CPU cores, and `film.raw` needs about 1 GB.
