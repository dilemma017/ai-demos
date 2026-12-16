# The 12 Days Machine · Day 4

[![Four carved songbirds perched on organ pipes above a shared set of red bellows](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-04/day-04.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-04/day-04.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/)

## Four calling birds

My Christmas music box can breathe now. Watch the red bellows at the bottom of the organ. They supply all four pipes. The two birds with yellow chests sing the first two notes and the middle pair answer.

At 0:06.8 you can hear one of yesterday’s hens tapping along while the camera is still on the organ. A second hen joins in before the xylophone takes over at 0:09. The doves and the partridge finish the verse.

I built this episode with GPT 6.3 Astra in Codex. The original film runs for 1,220 frames at 3840 × 2160 and 60 fps (20.33 seconds), with stereo audio at 48 kHz.

## Try it locally

Open a terminal in this folder. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to the executable.

```sh
npm install
npm test
npm run still
```

The test checks the arrangement against the original score. Open `checks/Preview-408.jpg` to see all four birds and the bellows at 0:06.8. Run `npm run check` to check the moving parts and all 36 contacts across the full sequence.

To synthesize the soundtrack and render the whole film, run these commands in order.

```sh
npm run music
npm run render
```

The soundtrack goes to `checks/Birds.wav` and the video to `out/Birds.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For a second take, choose a new name in both commands, for example `node src/music.mjs 4 Take2` and `node src/render.cjs movie 4 Take2 3840`.

## How it works

- [The arrangement](src/parts.mjs) assigns each note to a bird. [The synthesizer](src/music.mjs) and [the animation](src/orchestra.mjs) read the same list. Each frame spans 800 audio samples.
- [The four pipes](src/pipes.mjs) play 17 notes. [The hens](src/hens.mjs) play six, [the doves](src/doves.mjs) play four and [the partridge](src/pear.mjs) plays nine. Two xylophone notes coincide with organ notes on frames 408 and 496. [The camera](src/shots.mjs) follows the melody.
- [The score](src/score.mjs) follows the fourth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
