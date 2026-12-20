# The 12 Days Machine · Day 8

[![Eight milkmaids in two rows tip silver milk cans toward red felt mallets in a snowy shop window](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-08/day-08.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-08/day-08.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/) · [Day 7](../the-12-days-machine-day-07/)

## Eight maids a-milking

Follow the red stripe on the first milk can. At 0.2 seconds the milkmaid tips it against a felt mallet. The other three in her row follow from left to right. The back row answers from right to left.

At 7.4 seconds the camera is back on the swans. Listen for three low notes under the glass keys. The two milkmaids at either end of the front row and the one at the far right in the back play them at 7.4, 8.0 and 8.6 seconds, in that order.

I made this episode with GPT 6.3 Astra in Codex. The original film runs for 1,648 frames at 3840 × 2160 and 60 fps (27.47 seconds), with stereo audio at 48 kHz.

## Try it locally

Use Node.js 22 or newer and Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-336.jpg` to see both rows of milkmaids at 5.6 seconds. The score test checks the notes assigned to each milkmaid and the three bass notes under the swans. Run `npm run check` to check moving parts and all 74 instrument contacts across the full sequence.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Milkmaids.wav` and the film to `out/Milkmaids.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 8 Take2` and `node src/render.cjs movie 8 Take2 3840`.

## How it works

- [milkmaids.mjs](src/milkmaids.mjs) moves each can, its handle and the hands together. [figures.mjs](src/figures.mjs) builds the wooden figures.
- [ballroom-shots.mjs](src/ballroom-shots.mjs) follows the two rows and dips below the cans to show the levers.
- [parts.mjs](src/parts.mjs) assigns the notes. [music.mjs](src/music.mjs) and the animation use the same event list. Each frame spans 800 audio samples.
- [score.mjs](src/score.mjs) follows the eighth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
