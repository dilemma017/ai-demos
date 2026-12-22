# The 12 Days Machine · Day 10

[![Ten painted lords in top hats stand on gold springs in two rows of five](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-10/day-10.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-10/day-10.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/) · [Day 7](../the-12-days-machine-day-07/) · [Day 8](../the-12-days-machine-day-08/) · [Day 9](../the-12-days-machine-day-09/)

## Ten lords a-leaping

Watch the top hat at the far right of the back row. At 7.10 seconds the lord lands on both feet. His hat catches up 11 frames later, with a tiny click.

The ten lords play 25 notes. The first ten landings run across the front row and back along the second. At 5.6 seconds the two rows start playing in pairs. Listen for two more thumps at 7.4 and 8.6 seconds as the dancers take over.

I made this episode with GPT 6.3 Astra in Codex. The original film runs for 1,864 frames at 3840 × 2160 and 60 fps (31.07 seconds), with stereo audio at 48 kHz.

## Try it locally

Use Node.js 22 or newer and Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-336.jpg` to see all ten lords at 5.6 seconds. The score test checks the order of the jumps and each figure's notes. Run `npm run check` to check moving parts and all 98 instrument contacts across the full sequence.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Lords.wav` and the film to `out/Lords.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 10 Take2` and `node src/render.cjs movie 10 Take2 3840`.

## How it works

- [lords.mjs](src/lords.mjs) compresses each spring, moves the boots and checks the landing. The last lord's hat stays in the air a little longer.
- [instruments.mjs](src/instruments.mjs) gives the landing its pitch and adds the soft click when the hat settles.
- [ballroom-shots.mjs](src/ballroom-shots.mjs) follows the jumps and cuts to a close-up of the last hat.
- [parts.mjs](src/parts.mjs) assigns each note to a figure. The animation and [soundtrack](src/music.mjs) share the same score, with 800 audio samples per frame.
- [score.mjs](src/score.mjs) follows the tenth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
