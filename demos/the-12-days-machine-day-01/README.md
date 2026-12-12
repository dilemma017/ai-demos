# The 12 Days Machine · Day 1

[![A wooden partridge and its three pear bells](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-01/day-01.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-01/day-01.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/)

A partridge in a pear tree, built with GPT-6.3 Astra in Codex. Watch the branch turn between notes. It brings a different pear-shaped bell under the beak, and the bird bows after the last note.

The film runs for 13 seconds at 3840 × 2160 and 60 fps. All 21 strikes come from the same [score](src/score.mjs) that drives the animation and the audio. The first strike falls on frame 12, exactly 9,600 samples into the 48 kHz soundtrack.

## Try it locally

Download this folder and open a terminal here. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. For audio and video, put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-584.jpg` for a 1280 × 720 still of the last strike. To render the full film, run these two steps in order.

```sh
npm run music
npm run render
```

This synthesizes `checks/Partridge.wav`, then renders 780 frames to `out/Partridge.mp4`. The rendering process uses a temporary loopback server and a local browser. It can take a while at native 4K. The renderer protects existing output. For another take, use a fresh name in both commands, for example `node src/music.mjs 1 Take2` and `node src/render.cjs movie 1 Take2 3840`.

## How it works

- [The bird](src/birds.mjs) and [the pear mechanism](src/pear.mjs) are built from Three.js geometry. The [stage](src/stage.mjs) coordinates the camera, lighting and motion.
- [The synthesizer](src/music.mjs) generates the bells, backing tones and mechanical sounds. The melody follows the first verse of *The Twelve Days of Christmas* with the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.
- [The renderer](src/render.cjs) reads the browser's frames and feeds them to FFmpeg. Each frame spans 800 audio samples.

This is the standalone Day 1 edition of the production code. It includes the original film, the corresponding scene and the musical arrangement. The paths and dependencies have been made portable and the other episodes are omitted. The original film was rendered on Windows. GPU and encoder differences can affect the exact pixels and output size.
