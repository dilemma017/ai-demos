# The 12 Days Machine · Day 5

[![Five gold rings and three little hammers striking together in a snowy shop window](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-05/day-05.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-05/day-05.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/)

## Five golden rings

Watch the first, third and fourth rings from the left at 0:08. Three hammers land on the same frame. The camera holds still long enough to see the hammers fall away while the rings keep swinging.

Two rings came too close in an early test, so we adjusted their starting angles and how far they swing. The renderer now checks the gap between each pair of neighbors on every frame. That works out to 5,296 checks for this verse.

I built this episode with GPT 6.3 Astra in Codex. The original film runs for 1,324 frames at 3840 × 2160 and 60 fps (22.07 seconds), with stereo audio at 48 kHz.

## Try it locally

Open a terminal in this folder. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to the executable.

```sh
npm install
npm test
npm run still
```

The test checks the arrangement against the original score. Open `checks/Preview-480.jpg` to see the three hammers at 0:08. Run `npm run check` to check the moving parts and all 45 contacts across the full sequence.

To synthesize the soundtrack and render the whole film, run these commands in order.

```sh
npm run music
npm run render
```

The soundtrack goes to `checks/Rings.wav` and the video to `out/Rings.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For a second take, choose a new name in both commands, for example `node src/music.mjs 5 Take2` and `node src/render.cjs movie 5 Take2 3840`.

## How it works

- [The arrangement](src/parts.mjs) assigns each note to a player. [The synthesizer](src/music.mjs) and [the animation](src/orchestra.mjs) read the same list. Each frame spans 800 audio samples.
- [Five rings](src/rings.mjs) play 19 notes. [The pipes](src/pipes.mjs) play seven, [the hens](src/hens.mjs) and [the doves](src/doves.mjs) play five each and [the partridge](src/pear.mjs) plays nine. [The camera](src/shots.mjs) returns to the rings for a glimpse of tomorrow’s instrument.
- [The score](src/score.mjs) follows the fifth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
