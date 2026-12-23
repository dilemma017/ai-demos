# Ten Years Per Hit

Every crash takes ten years off the graphics. You start in 2026 on a wet coastal road at sunset. Keep hitting things and you end up in 1966 with a car made of text.

[Download the game (ZIP, 3 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/ten-years-per-hit/Ten-Years-Per-Hit.zip) · [Watch the run (1080p60 MP4, 92 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/ten-years-per-hit/ten-years-per-hit.mp4) · [Original prompt](prompt.txt)

![The same car half in low-poly 1996 and half in 1986 pixel art as the graphics break apart](preview.jpg)

## Play

Unzip the game and open **ten-years-per-hit.html** in a browser with WebGL 2. It is one file, works offline and makes no network requests.

- Steer with the **arrow keys** or **A** and **D**. The mouse and touch work too.
- Brake with **S**, the **down arrow** or **Space**.
- Hit something and you lose ten years. Drive clean or pass another car closely to earn them back.
- **R** restarts, **M** toggles sound, **F** goes full screen.
- If it runs slowly, add `#q=low` to the end of the address. Phones start with the lighter setting.

## How it was made

Claude Opus 5.6 built and tested the game in about 80 minutes. There is no game engine and no downloaded 3D model. The code draws every era in its own way, and the same melody is arranged seven times, from strings and piano down to two beeps.

The film was recorded from the real game with scripted steering, under the normal rules. The inputs are in [run.json](run.json).

## Rebuild

You need Python 3 with NumPy, SciPy and SoundFile, plus Git and FFmpeg. Run these commands in this folder. The first one downloads about 1.7 GB of free samples.

```sh
bash setup-audio.sh "$PWD/audio-kit"
mkdir -p assets/snd out
python3 bake/music.py
python3 bake/sfx.py
python3 build.py
```

The finished page is written to `out/ten-years-per-hit.html`. The [game source](src/) is plain JavaScript and WebGL 2. To record the film again, install Playwright, copy the page to `out/rec.html` and run `node rec.mjs`.

## Sounds and fonts

The modern eras use CC0 sound effects and instrument samples from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), also CC0. The engine is a slowed-down ratchet over a cello tremolo. The 1986, 1976 and 1966 eras use generated chip sounds. The year counters use digits from Sora, Barlow Condensed, Orbitron and Racing Sans One, all under the SIL Open Font License 1.1.
