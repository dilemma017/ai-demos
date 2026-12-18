# The 12 Days Machine · Day 6

[![Six wooden geese in red, blue and green scarves above six egg ramps](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-06/day-06.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-06/day-06.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/) · [Day 2](../the-12-days-machine-day-02/) · [Day 3](../the-12-days-machine-day-03/) · [Day 4](../the-12-days-machine-day-04/) · [Day 5](../the-12-days-machine-day-05/)

## Six geese a-laying

Six geese play 20 notes with just six eggs. Follow the first egg as it rolls down the ramp, strikes a metal plate and bounces into a felt cup. The cup lowers and a carrier slides the egg back under the ramp. The first egg plays again at 2.6 seconds.

The two geese in the middle bumped beaks in an early test. The animation now checks the gap between neighboring beaks on every frame. It also checks that each egg clears the latch and touches its plate on the right note.

I built this episode with GPT 6.3 Astra in Codex. The original film runs for 1,432 frames at 3840 × 2160 and 60 fps (23.87 seconds), with stereo audio at 48 kHz.

## Try it locally

Open a terminal in this folder. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to the executable.

```sh
npm install
npm test
npm run still
```

The test checks the score and the notes assigned to each goose. Open `checks/Preview-84.jpg` to see the fourth egg strike its plate at 1.4 seconds. Run `npm run check` to check the moving parts and all 54 contacts across the full sequence.

To synthesize the soundtrack and render the whole film, run these commands in order.

```sh
npm run music
npm run render
```

The soundtrack goes to `checks/Geese.wav` and the video to `out/Geese.mp4`. The renderer uses a temporary loopback server and a local browser. It keeps existing outputs. For a second take, choose a new name in both commands, for example `node src/music.mjs 6 Take2` and `node src/render.cjs movie 6 Take2 3840`.

## How it works

- [The six ramps](src/geese.mjs) each carry [one egg](src/egg.mjs). The first and last eggs play four notes each. The four in the middle play three each.
- [The arrangement](src/parts.mjs) gives the rings eight notes, the pipes seven, the hens and doves five each and the partridge nine. [The synthesizer](src/music.mjs) and [the animation](src/orchestra.mjs) use the same event list. Each frame spans 800 audio samples.
- [The score](src/score.mjs) follows the sixth verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This folder includes the original film and a standalone edition of its source. I adapted the local paths and dependencies so you can run it without the other episodes. A different GPU or encoder may change individual pixels or the file size.
