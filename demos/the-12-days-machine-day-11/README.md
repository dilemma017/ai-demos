# The 12 Days Machine · Day 11

[![Eleven wooden pipers in two rows above red bellows, with a snowy village behind them](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-11/day-11.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-11/day-11.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/) · [Day 7](../the-12-days-machine-day-07/) · [Day 8](../the-12-days-machine-day-08/) · [Day 9](../the-12-days-machine-day-09/) · [Day 10](../the-12-days-machine-day-10/)

## Eleven pipers piping

Follow the little red ribbon from the end of Day 10. As the bellows open, all eleven pipers straighten up. A glint of light travels along the brass tubing to the next player.

Watch the fingers at 3.2 seconds. At 5 seconds the birds answer the pipers. Stay for the wooden tap at the end.

I made this episode with GPT 6.3 Astra in Codex. The original film runs for 1,972 frames at 3840 × 2160 and 60 fps (32.87 seconds), with stereo audio at 48 kHz.

## Try it locally

Use Node.js 22 or newer and Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-336.jpg` to see both rows of pipers at 5.6 seconds. The score test checks the order of the players, the birds' reply and the full score against the original. Run `npm run check` to check clearances and all 117 note events across the film.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Pipers.wav` and the film to `out/Pipers.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 11 Take2` and `node src/render.cjs movie 11 Take2 3840`.

## How it works

- [pipers.mjs](src/pipers.mjs) moves the bellows, traces the air supply and animates the players' fingers.
- [instruments.mjs](src/instruments.mjs) adds a short breath of noise to the start of each pipe note.
- [wind-shots.mjs](src/wind-shots.mjs) follows the melody between the pipers and the birds and brings the drumsticks together at frame 1921.
- [parts.mjs](src/parts.mjs) assigns each note to a figure. The animation and [soundtrack](src/music.mjs) share the same score, with 800 audio samples per frame.
- [score.mjs](src/score.mjs) follows the eleventh verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
