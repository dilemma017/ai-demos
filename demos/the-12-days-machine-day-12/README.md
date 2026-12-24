# The 12 Days Machine · Day 12

[![A Christmas clock seen from above, with twelve groups of figures lit up around the dial](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-12/day-12.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-12/day-12.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/) · [Day 6](../the-12-days-machine-day-06/) · [Day 7](../the-12-days-machine-day-07/) · [Day 8](../the-12-days-machine-day-08/) · [Day 9](../the-12-days-machine-day-09/) · [Day 10](../the-12-days-machine-day-10/) · [Day 11](../the-12-days-machine-day-11/)

## Twelve drummers drumming

For eleven days you only saw this music box up close. Here is the whole thing. It is a clock, and each hour holds one gift from the song. Counting the five golden rings, there are 78 of them.

The drummers start. The hand then walks back from 12 to 1 while each group plays its line. At 31.4 seconds all 12 instruments play together, and again at 32.6. The first bird gets the last note.

I made this episode with GPT 6.3 Astra in Codex. The original film runs for 2,374 frames at 3840 × 2160 and 60 fps (39.57 seconds), with stereo audio at 48 kHz. The copy here has the same resolution and frame rate. I compressed the picture a little more so it fits under GitHub's 100 MB file limit.

## Try it locally

Use Node.js 22 or newer and Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to its executable.

Open a terminal in this folder and run

```sh
npm install
npm test
npm run still
```

Open `checks/Preview-1884.jpg` to see the full clock at 31.4 seconds. The score test checks the order of the gifts, both moments when all 12 instruments play and the full score against the original. Run `npm run check` to check clearances and all 212 note events across the film.

To make the soundtrack and render the full film, run

```sh
npm run music
npm run render
```

The audio goes to `checks/Finale.wav` and the film to `out/Finale.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For another take, use a fresh name in both commands, for example `node src/music.mjs 12 Take2` and `node src/render.cjs movie 12 Take2 3840`.

## How it works

- [regiment.mjs](src/regiment.mjs) builds the twelve drummers and moves their sticks.
- [finale-parts.mjs](src/finale-parts.mjs) arranges the drum roll and the two chords for all 12 instruments.
- [finale-shots.mjs](src/finale-shots.mjs) lifts the camera from a single drum to the whole clock.
- [census.mjs](src/census.mjs) counts all 78 gifts and checks that the hand points to the right hour.
- [chapter.mjs](src/chapter.mjs) lights up the hour that is playing.
- [score.mjs](src/score.mjs) follows the twelfth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes a standalone edition of the source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
