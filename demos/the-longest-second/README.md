# The Longest Second

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/the-longest-second/The-Longest-Second-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A skier in a red jacket grabs a ski as an upside-down town glows above him and the northern lights sweep below](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/the-longest-second/The-Longest-Second-4K60.mp4)

I wanted to see how long a ski jump could last before it felt like the skier was floating. In this 12-second film I made with GPT 6.3 Astra, the camera rolls with him until the town is overhead. The first spray of powder brings everything back up to speed.

## Inside the jump

- At **1.56 seconds**, the skier leaves the lip. [film.js](src/film.js) projects his joints and ski tips from 3D space onto a Canvas 2D drawing. The slope, trees, roofs and aurora are drawn in separate layers.
- At **5.87 seconds**, a bright note lands on the glint in his goggles. [score.cjs](src/score.cjs) builds the stereo track from oscillators, delays and filtered noise.
- At **9.85 seconds**, the skis touch down. Watch the knees bend as the snow rises behind him. [motion.cjs](src/motion.cjs) checks the projected pose and camera margins across all 720 frames.

## Run locally

Use Node.js 24, Chrome or Chrome Headless Shell, and FFmpeg with libx264 and ffprobe. The renderer uses Puppeteer Core. It uses the installed Chrome by default. To choose specific binaries, set `CHROME_PATH`, `FFMPEG_PATH` or `FFPROBE_PATH`.

From this folder, install the dependency and check the motion and five small stills.

```sh
npm install
npm run motion
npm run stills
```

For a quick test of the full 3840 × 2160 pipeline, run `npm run sample`. It encodes frames 351–353 with the opening 50 ms of the score in `src/jump-test.mp4`. Use the full film to judge audio timing.

```sh
npm run film
npm run verify
```

[render.cjs](src/render.cjs) opens a temporary loopback server and sends 720 RGBA frames to FFmpeg at 60 fps. The original software render took about 92 minutes. Both sample and full runs protect existing MP4s, so start with a clean output folder. The full render produces `src/The-Longest-Second.mp4`. Browser and encoder versions can change the bytes.

To verify a downloaded copy, run `node src/verify.cjs /path/to/The-Longest-Second-4K60.mp4`. The [verifier](src/verify.cjs) checks format, frame timing and motion, measures loudness and writes a contact sheet, a still, a mono listening copy with 9 dB of added gain and a JSON report in `src/`. The [SHA-256 checksum](SHA256SUMS.txt) applies to the original download.
