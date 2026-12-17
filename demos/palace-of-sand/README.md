# Palace of Sand

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/palace-of-sand/Palace-of-Sand.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![Gold grains gather over a palace with turquoise domes and a reflecting pool](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/palace-of-sand/Palace-of-Sand.mp4)

I asked GPT 6.3 Astra to build a palace out of sand. Look down at the pool around 0:03. You can already see the arches in the water while the roof is still floating into place. A few seconds later, a gust of wind carries off the entire right wing as a piece of cloth.

## Inside the film

- [film.js](src/film.js) builds the window, courtyard and palace in Three.js. It samples 392,000 grains across the architecture. A second camera looks at the scene from below the waterline to draw the reflection. The flying fabric follows a choreographed 3D surface.
- [score.cjs](src/score.cjs) synthesizes plucked strings, percussion and wind as a continuous 48 kHz stereo track.
- [run.cjs](src/run.cjs) serves the scene on the loopback interface and uses headless Chrome to draw each frame. It sends the pixels to FFmpeg.
- [stitch.cjs](src/stitch.cjs) renders the film in sections, joins the video without re-encoding it and adds the music.
- [audit.cjs](src/audit.cjs) checks the stream properties, timestamps and 840 downsampled frame hashes. It writes contact sheets, a mono listening copy and a loudness report.

## Run locally

Start in this folder with Node.js 24, Chrome with WebGL 2 support, and ffmpeg and ffprobe on PATH. Set `CHROME_PATH` to the full path of the Chrome executable. The original build used FFmpeg 9.0.2 with libx264 and libmp3lame.

To generate the score and six preview frames, run

```sh
npm install --no-save --package-lock=false three@0.170.0 puppeteer-core@23.11.1
node src/score.cjs
node src/run.cjs test 1280 0.75 3.65 7.88 11.4 12.32 13.4
```

For a full render, generate the score first, then run

```sh
node src/stitch.cjs
node src/audit.cjs
```

The output is `src/Palace-of-Sand.mp4`. Start in a fresh copy if you edit the scene. The renderer reuses existing segments and refuses to overwrite a finished film. The original export used segments of 488, 176 and 176 frames. A fresh render uses up to 176 frames per segment. Segment boundaries, GPU, browser and encoder versions can change the output bytes.

To check the download without rendering, put `Palace-of-Sand.mp4` in `src/` and run `node src/audit.cjs`. The checker replaces earlier reports in that folder. The seams sheet shows the two joins in the original download.

## Original export

3840 × 2160 at 60 fps · 840 frames · 14 seconds · H.264 BT.709 · stereo AAC · 153,551,213 bytes

SHA-256 `520c835abb608b2f1e96495d3e4af6b17f5349aed1a3091843c89ed8656afd21`
