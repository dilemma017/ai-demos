# The 12 Days Machine · Day 7

[![Seven white swans wearing tiny crowns glide over blue glass keys and their reflections in the ice](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-07/day-07.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-07/day-07.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/)

## Seven swans a-swimming

Count the swans at 2.2 seconds. There are four in the back row and three in front. To put the other seven in the ice, I used GPT 6.3 Astra to draw a second set of swans upside down.

Look under the ice at 0.2 seconds. A small gold ball taps a glass key, the springs give way and the key lights up. The swans play 23 notes in this verse. When the geese take over at 7.4 seconds, listen for a swan answering them half a second later.

I made this episode in Codex. The original film runs for 1,540 frames at 3840 × 2160 and 60 fps (25.67 seconds), with stereo audio at 48 kHz.

## Try it locally

Use Node.js 22 or newer and Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-132.jpg` to see all seven swans at 2.2 seconds. The score test checks the notes assigned to each swan. Run `npm run check` to check moving parts and all 64 instrument contacts across the full sequence.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Swans.wav` and the film to `out/Swans.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 7 Take2` and `node src/render.cjs movie 7 Take2 3840`.

## How it works

- [swans.mjs](src/swans.mjs) builds the birds and glass keys. Each reflected mesh follows its original across a horizontal mirror plane. A shader adds a slight ripple to the reflection.
- [ballroom-shots.mjs](src/ballroom-shots.mjs) takes the camera below the ice and back up to the seven birds. [orchestra.mjs](src/orchestra.mjs) brings the earlier instruments back into view.
- [parts.mjs](src/parts.mjs) assigns each note to a player. [music.mjs](src/music.mjs) uses the same event list as the animation. One frame spans 800 audio samples.
- [score.mjs](src/score.mjs) follows the seventh verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
