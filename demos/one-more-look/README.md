# One More Look

A little firework is afraid of heights, and it's almost midnight.

[![A red firework takes off next to a small teal one that looks up with his mouth open](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/one-more-look/one-more-look.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/one-more-look/one-more-look.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/) · [Sound cues](audio/cues.json)

I made this 24.7-second short with GPT 6.3 Astra and Blender. He hides between two bottles, blows out his own fuse and goes up with his eyes shut. At the top he opens one.

The prompt is for the first version, which had no music. After seeing that one I asked for a faster opening and then for a waltz. The rest of the story is the same.

## Inside the film

- [edit.py](src/edit.py) has the 12 shots and their timing.
- [puppet.py](src/puppet.py) and [acting.py](src/acting.py) build the rockets and move their eyes, fins and hats.
- [roof.py](src/roof.py), [asphalt.py](src/asphalt.py) and [river.py](src/river.py) are the rooftop, the street far below and the city from the top.
- [flourish.py](src/flourish.py) is the firework itself.
- [effects.py](audio/effects.py) places 88 recorded sounds. [waltz.py](audio/waltz.py) fits the music around them and leaves more than four seconds of complete silence before the burst. The waltz was generated from the description in [score.json](audio/score.json).

Everything on screen is built by the scripts, so there's no .blend file. The final frames took about an hour to render on an NVIDIA GPU. The original is 1920 × 1080 at 60 fps. The MP4 here is a smaller 1280 × 720 copy with the same sound.

## Render it

You need Blender 4.1, Python 3 with NumPy and Pillow, and FFmpeg. Try a few small stills first.

```sh
pip install numpy pillow
python src/render.py work/look 5 520 1090 1310 --percent 25 --blender /path/to/blender
```

Add `--device CPU` if you don't have an NVIDIA RTX card. For the whole film in full size, run

```sh
python src/render.py work/film 0-1481 --blender /path/to/blender
python src/join.py work/film
```

Finished frames are skipped if you start it again. `join.py` adds the color and glow, and uses the soundtrack from the MP4 in this folder.

The raw sounds are not included. If you want to rebuild the mix, put the files named in [cues.json](audio/cues.json) into `audio/sounds` and run `python audio/effects.py`.

For this release I put the scene files in one folder, replaced the local paths and wrote shorter render and join scripts. I tested one small still from each of the 12 shots with Blender 4.2 on a CPU and they matched the film. The full film was not rendered again from this folder.
