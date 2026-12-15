# The 12 Days Machine · Day 3

[![Three carved hens on brass springs, the right one tapping a wooden xylophone bar with her beak](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-03/day-03.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-03/day-03.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/)

## Three French hens

My Christmas music box needed a xylophone, so I hired three French hens. The wooden bars are the ones that popped up at the end of Day 2. Watch the little brass cranks under the birds as they pass the tune from left to right.

At 0:09 the turtle doves take over on strings. If you keep an eye on the hens, you’ll catch them sneaking in three more notes, one each. The partridge finishes the verse at the pear tree. The last shot is a clue for tomorrow.

I built this episode with GPT 6.3 Astra in Codex. The original film runs for 1,088 frames at 3840 × 2160 and 60 fps (18.13 seconds), with stereo audio at 48 kHz.

## Try it locally

Open a terminal in this folder. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to the executable.

```sh
npm install
npm test
npm run still
```

The test checks the arrangement against the original score. Open `checks/Preview-408.jpg` to see the third hen strike her bar at 0:06.8. Run `npm run check` to check the moving parts and all 33 contacts across the full sequence.

To synthesize the soundtrack and render the whole film, run these commands in order.

```sh
npm run music
npm run render
```

The soundtrack goes to `checks/Hens.wav` and the video to `out/Hens.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For a second take, choose a new name in both commands, for example `node src/music.mjs 3 Take2` and `node src/render.cjs movie 3 Take2 3840`.

## How it works

- [The arrangement](src/parts.mjs) assigns each note to a bird. [The synthesizer](src/music.mjs) and [the animation](src/orchestra.mjs) read the same list. Each frame spans 800 audio samples.
- [The hens](src/hens.mjs) play 20 notes, [the doves](src/doves.mjs) play four and [the partridge](src/pear.mjs) plays nine. The doves enter on frame 540 and the partridge on frame 672. [The camera](src/shots.mjs) follows the melody.
- [The score](src/score.mjs) follows the third verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
