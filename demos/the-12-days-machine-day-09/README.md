# The 12 Days Machine · Day 9

[![Nine painted dancers in three rows of red, green and violet skirts with tiny golden harps](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-09/day-09.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-09/day-09.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/) · [Day 7](../the-12-days-machine-day-07/) · [Day 8](../the-12-days-machine-day-08/) · [Original post on X](https://x.com/dilemma017/status/2135226824753811922)

## Nine ladies dancing

Watch the little white pick under the middle dancer in the front row. At 0.20 seconds it catches a harp string. Each turn starts 22 frames before the note, so the first dancer is already moving when the film begins.

The dancers play 25 notes. The last three come after the camera leaves them. Listen at 7.7, 8.3 and 8.9 seconds while the milkmaids tip their cans.

I made this episode with GPT 6.3 Astra in Codex. The original film runs for 1,756 frames at 3840 × 2160 and 60 fps (29.27 seconds), with stereo audio at 48 kHz.

## Try it locally

Use Node.js 22 or newer and Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-336.jpg` to see all nine dancers at 5.6 seconds. The score test checks the notes assigned to each dancer and the three plucks under the milkmaids. Run `npm run check` to check moving parts and all 86 instrument contacts across the full sequence.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Dancers.wav` and the film to `out/Dancers.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 9 Take2` and `node src/render.cjs movie 9 Take2 3840`.

## How it works

- [dancers.mjs](src/dancers.mjs) turns the figures, moves the picks and checks the distance to each string. The middle row spins the other way.
- [ballroom-shots.mjs](src/ballroom-shots.mjs) follows one dancer before pulling back to show all three rows.
- [parts.mjs](src/parts.mjs) assigns each note to a figure. The animation and [soundtrack](src/music.mjs) share the same score, with 800 audio samples per frame.
- [score.mjs](src/score.mjs) follows the ninth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
