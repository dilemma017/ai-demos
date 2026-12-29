# Fortune 2027

Pause the video. The card you land on is your 2027.

[![A mechanical fortune teller in a green turban sits beside a sign that says Pause for your 2027](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/fortune-2027/fortune-2027.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/fortune-2027/fortune-2027.mp4) · [Original prompt](prompt.txt) · [All 105 fortunes](fortunes.md) · [Source](src/)

I made this 12-second loop with GPT 6.3 Astra. There are 105 cards, and each one stays on screen for a tenth of a second. They all get the same three frames, so no card is more likely than another.

The cards are based on fortunes people reported getting from arcade fortune machines and fortune cookies. Some are shortened or translated. The [full list](fortunes.md) gives away every card, so pause the film first.

## What changed after the prompt

The prompt describes the first version. Later I asked for a fortune teller who moves her whole upper body, then for music and a new set of fortunes based on real ones. The film here is that third version.

## How it was made

The empty cabinet started as an [AI-generated image](src/cabinet.png), made from [this description](src/cabinet-prompt.txt). Blender turns the painted figure into a jointed puppet and renders the brass swallow. A Node.js script adds the cards, lettering and lights and puts the frames together. The final figure took about 1 hour and 45 minutes to render on a CPU.

The film is 1920 × 1080 at 30 fps. The music is played from recorded piano, harp, violin and cello samples, with a ticking clock and a paper sound for every card.

## Rebuild the picture

You need Blender 4.1, Node.js, Python 3 with NumPy, and FFmpeg. The film uses the Windows fonts Georgia Bold, Book Antiqua and Franklin Gothic Medium. On another system, set `FORTUNE_FONTS` to a folder with `georgiab.ttf`, `ANTQUAB.TTF` and `FRAMDCN.TTF`. Set `FFMPEG` if it isn't on your PATH.

Run these from the `src` folder in Bash. The first command renders the swallow for the opening, the second closes the loop and the third renders the fortune teller.

~~~sh
npm install @napi-rs/canvas
blender -b --factory-startup --python-exit-code 1 -P stage.py -- $(seq 0 89)
blender -b --factory-startup --python-exit-code 1 -P return.py --
blender -b --factory-startup --python-exit-code 1 -P figure/shoot.py -- render.json
node film/film.cjs test x 180
~~~

The last command saves one finished frame to `film/work/full180.jpg`.

## Rebuild the sound and film

The finished soundtrack is in the MP4. The raw samples are not included. To rebuild it, put VSCO 2 Community Edition and the CC0 sound effects named in [sound.cjs](src/figure/sound.cjs) in `src/sounds/VSCO-2-CE` and `src/sounds/SFX-Mixkit-CC0`, or point `FORTUNE_SOUNDS` to the folder that holds both.

~~~sh
node figure/sound.cjs
python film/score.py
node film/film.cjs film
~~~

For this release I replaced local paths with settings and left out intermediate frames, earlier cuts and checking scripts. Frame 180 was rebuilt from the saved render layers with this code, using substitute fonts. The full film was not rendered again from this folder.
