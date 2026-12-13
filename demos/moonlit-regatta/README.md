# Moonlit Regatta

[![Red sails climbing a moonlit waterfall toward a floating harbor](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/moonlit-regatta/moonlit-regatta.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/moonlit-regatta/moonlit-regatta.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/)

I made this moving woodblock print with GPT 6.3 Astra in Codex. Look for the winged envelope on the red sails. Every boat in the race carries mail.

The [scene](src/sea.js) follows the curve of the water and tilts each hull to match it. The [soundtrack](src/music.cjs) mixes filtered noise with synthesized strings, chimes and drums. Both run on the same 14 second timeline. The film has 840 frames at 3840 × 2160 and 60 fps.

## Try it locally

Download this folder and open a terminal here. Use Node.js 22 or newer and Chrome or Chrome Headless Shell. Set `CHROME_PATH` to the browser executable. For audio and video, put FFmpeg with libx264 and AAC plus ffprobe on PATH, or set `FFMPEG_PATH` and `FFPROBE_PATH` to those executables.

```sh
npm install
npm run still
```

Open `out/test1280-592.jpg` to see the fleet on the waterfall. To render the full film, run the following in order.

```sh
npm run music
npm run render
npm run tag
npm run check
```

The renderer writes to `out/Moonlit-Regatta.mp4` and refuses to overwrite an existing render. The tag step sets BT.709 color metadata without reencoding the picture or sound. The check step decodes the film and produces an audit, contact sheets and a mono listening copy in `out/`. The original downloadable film stays separate. Rendering all 840 frames on the CPU can take a while.

The drawing and audio code use fixed seeds. Browser and encoder versions can affect the result. The public scripts use portable tool paths and a separate output directory.
