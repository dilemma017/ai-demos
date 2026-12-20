# Beyond the Blue Hour

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/beyond-the-blue-hour/Beyond-the-Blue-Hour-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A blue sun and a golden sun joined by a glowing arc above snow-covered peaks, framed by an opening observatory dome](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/beyond-the-blue-hour/Beyond-the-Blue-Hour-4K60.mp4)

The first sun lights up the snow, but the valley still looks like night. I made this 14-second film with GPT 6.3 Astra to see what the second sunrise would look like from inside an observatory.

## Inside the shot

- [film.js](src/film.js) moves the camera past the telescope as the two halves of the dome slide apart. Four layers of mountains hide the lower sun. A shader draws the stars, the arc of plasma between them and the change in light on the snow. The star system is fictional.
- [score.cjs](src/score.cjs) builds the stereo soundtrack from oscillators, filtered noise and delays. Listen for the bell as the dome opens and the lower notes as the second sun comes into view.
- [render.cjs](src/render.cjs) sends frames from a WebGL2 canvas to FFmpeg on the same machine. [assemble.cjs](src/assemble.cjs) joins the video segments without re-encoding the picture, then adds the score.

## Render locally

Use Node.js 24 with npm, Chrome with WebGL2 and GPU acceleration, and FFmpeg with libx264 and ffprobe on your PATH. The original film used Three.js 0.170.0, puppeteer-core 23.11.1 and FFmpeg 9.0.2 on Windows. The npm packages do not include a browser. If needed, set `CHROME_PATH`, `FFMPEG_PATH` or `FFPROBE_PATH` to the corresponding executable.

From this directory, install the two dependencies and try three stills.

```sh
npm install
npm run stills
```

Look in `src/` for the opening, the view at 7 seconds and the last glimpse of the valley at 13.95 seconds. To render all 840 frames at 3840 × 2160 and 60 fps, run

```sh
npm run film
```

The renderer starts a temporary server on the loopback interface and opens headless Chrome. It writes the score, video segments and `Beyond-the-Blue-Hour.mp4` to `src/`. A repeat run can reuse complete segments. Start from a clean copy if you edit the scene, as existing segments will still contain the old artwork. The assembler stops if the final MP4 already exists.

## Verify the film

Run `npm run verify` for the local render. To check the original download instead, put the file in this directory and run

```sh
npm run verify -- Beyond-the-Blue-Hour-4K60.mp4
```

[verify.cjs](src/verify.cjs) checks the format, frame count, timestamps and motion. It measures loudness and writes a contact sheet, a still, a mono listening copy and `validation.json` in `src/`. The listening copy is 9 dB louder for inspection. The original MP4 keeps the quiet stereo mix.

The [SHA-256 checksum](SHA256SUMS.txt) covers the original download. Different GPUs and encoder versions can change a local render.
