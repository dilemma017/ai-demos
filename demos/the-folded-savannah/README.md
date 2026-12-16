# The Folded Savannah

[Watch the 12-second film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-folded-savannah/the-folded-savannah.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A spotted paper cheetah leaps across a ravine with paper cranes behind it](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-folded-savannah/the-folded-savannah.mp4)

I asked GPT 6.3 Astra to make a cheetah out of folded paper. Watch the space between its shoulders and hips around 0:02. As the back arches, the legs tuck underneath. A moment later the whole cat stretches out again.

## Inside the film

- [savannah.js](src/savannah.js) draws the cheetah and landscape in Canvas 2D. It moves the shoulders and hips, bends the spine and times each paw against the moving ground. During the jump, scraps of paper fold into thirteen cranes.
- [score.cjs](src/score.cjs) synthesizes the strings, percussion, wind and rustling paper in stereo. Listen for the landing at 8.15 seconds.
- [render.cjs](src/render.cjs) draws 720 frames in Chrome Headless Shell and pipes them to FFmpeg.
- [check.cjs](src/check.cjs) decodes the film and writes contact sheets, a motion report and audio measurements.

## Run locally

Start in this folder. The original build used Node.js 24, puppeteer-core 23.11.1, Chrome Headless Shell and FFmpeg 9.0.2 with libx264. Put ffmpeg and ffprobe on PATH and set CHROME_PATH to the full path of Chrome Headless Shell.

Generate the stereo score and five preview images, then check the included film.

```sh
npm install --no-save --package-lock=false puppeteer-core@23.11.1
node src/score.cjs
node src/render.cjs 704 0 166 381 496 719
node src/check.cjs
```

To render all 12 seconds, run these commands after generating the score. The second command sets the BT.709 tags without re-encoding. Run in a fresh copy since the encoder refuses to overwrite an existing export.

```sh
node src/render.cjs final -9.2
ffmpeg -n -i src/The-Folded-Savannah.mp4 -map 0 -c copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +write_colr+faststart src/The-Folded-Savannah-4K60.mp4
node src/check.cjs src/The-Folded-Savannah-4K60.mp4
```

Generated files go into src. The checker replaces its earlier reports and previews. Browser and encoder versions may affect the exact output.

## Original export

3840 × 2160 · 60 fps · H.264 BT.709 · stereo AAC at 48 kHz · 87,187,238 bytes

SHA-256 `a72d9004873370409e8be6df925239cb583a437585bdfeb008e2438994a41133`
