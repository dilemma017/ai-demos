# Redline Mirage

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/redline-mirage/Redline-Mirage-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A red racing coupe kicks up spray on a flooded salt flat at sunset, with its reflection just below the wheels](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/redline-mirage/Redline-Mirage-4K60.mp4)

I asked GPT 6.3 Astra to make a red coupe draw an eclipse on a flooded salt flat. At 0:05 the camera gets close enough to see the spray coming off the rear wheel. Follow the tire tracks as the camera climbs. The circle closes just before 0:11.

## How the shot works

- [coupe.js](src/coupe.js) builds the car and wheels in Three.js. [film.js](src/film.js) controls the slide, the slow motion and the camera cuts.
- [spray.js](src/spray.js) traces the wheels back through time to work out where the droplets started. [stage.js](src/stage.js) draws the sky, reflection and glowing ring.
- [score.cjs](src/score.cjs) synthesizes the engine, spray and music in stereo. The sound and the 3D scene need no external samples or models.

## Render on Windows

Use Node.js 24 with npm, Chrome with WebGL 2, and an NVIDIA GPU with H.264 NVENC support. Put `ffmpeg` and `ffprobe` on PATH. The original render used FFmpeg 9.0.2. If Chrome is installed outside the default location, set `CHROME_PATH` to its executable.

From the directory containing [package.json](package.json), try three full resolution stills first.

```sh
npm install
npm run stills
```

Check the three `src/proof*.jpg` images. To make the 14-second film with sound and check the result, run

```sh
npm run film
npm run verify
```

[render.cjs](src/render.cjs) streams 840 frames to FFmpeg over a local connection. [color.cjs](src/color.cjs) writes BT.709 metadata without re-encoding. The finished file is `src/Redline-Mirage-4K60.mp4`. Start in a fresh copy for each render. The encoder refuses to overwrite an existing movie.

[verify.cjs](src/verify.cjs) checks the picture, timing and loudness and writes `check.json`, `contact.jpg` and `motion.jpg` in `src/`. The release has 3840 × 2160 H.264 video at 60 fps and 48 kHz stereo AAC audio at −30.2 LUFS. The [checksum](SHA256SUMS.txt) applies to the release download. A local render can vary with the hardware, browser and encoder.
