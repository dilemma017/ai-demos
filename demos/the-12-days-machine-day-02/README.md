# The 12 Days Machine · Day 2

[![Two carved turtle doves on a red seesaw above two sets of golden strings](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-02/day-02.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-12-days-machine-day-02/day-02.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [Day 1](../the-12-days-machine-day-01/)

## Two turtle doves

The two birds you saw on the gold disc at the end of Day 1 now sit on opposite ends of a seesaw. When a bird dips, a pick under its perch plucks a string. Listen for the difference between the two sides. Each bird plays nine notes.

At 0:09 the partridge takes over for the last nine notes. Follow the brass rod back to the pear tree, then watch the right edge of the frame for a hint of Day 3.

I built this episode with GPT 6.3 Astra in Codex. The original film runs for 956 frames at 3840 × 2160 and 60 fps (15.93 seconds), with stereo audio at 48 kHz.

## Try it locally

Open a terminal in this folder. Use Node.js 22 or newer and a recent Chrome or Chrome Headless Shell with WebGL 2 and floating-point render targets. Set `CHROME_PATH` to the browser executable. Put FFmpeg with libx264 and AAC on your PATH or set `FFMPEG_PATH` to the executable.

```sh
npm install
npm test
npm run still
```

The test checks the full score against the original. Open `checks/Preview-12.jpg` to see the first pluck at 1280 × 720. To synthesize the soundtrack and render the whole film, run these commands in order.

```sh
npm run music
npm run render
```

The soundtrack goes to `checks/Doves.wav` and the video to `out/Doves.mp4`. The renderer uses a temporary loopback server and a local browser. For a second take, choose a new name in both commands, for example `node src/music.mjs 2 Take2` and `node src/render.cjs movie 2 Take2 3840`.

## How it works

- [The score](src/score.mjs) drives the animation and [synthesizer](src/music.mjs). Each frame spans 800 audio samples. The partridge enters on frame 540 at sample 432,000.
- [The seesaw](src/doves.mjs) moves the picks. [The linkage](src/relay.mjs) connects it to [the pear tree](src/pear.mjs). The [camera](src/stage.mjs) follows that path.
- The arrangement follows the second verse of *The Twelve Days of Christmas*. I used the [London Philharmonic Orchestra melody sheet](https://lpo.org.uk/wp-content/uploads/2022/08/4.-Twelve-Days-of-Christmas-melody-various.pdf) as a reference.

This standalone edition includes the original film and the code for this episode. The local paths and dependencies have been adapted for other machines. Rendering on a different GPU or with a different encoder may change individual pixels or the file size.
