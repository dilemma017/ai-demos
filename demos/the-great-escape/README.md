# The Great Escape

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/the-great-escape/The-Great-Escape.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A courier in a red scarf rides a blue motorbike through a torn comic panel](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/the-great-escape/The-Great-Escape.mp4)

I asked GPT 6.3 Astra to give a tiny mail carrier a shortcut through a comic book. Pause at 6.8 seconds to see the whole spread. Around the nine-second mark, the dots that shade the page turn into the road under his wheels.

## How it works

- [ink.js](src/ink.js) draws the city, paper, bike and courier on a canvas. It keeps the axles a fixed distance apart as the road bends up a wall.
- [score.cjs](src/score.cjs) synthesizes the music, engine, braking and paper sounds in stereo at 48 kHz.
- [render.cjs](src/render.cjs) draws 840 frames in headless Chrome and sends the pixels to FFmpeg over a local pipeline. The artwork and soundtrack need no external assets.

## Rebuild

Run these commands from this folder with Node.js, Chrome, FFmpeg and ffprobe installed. The original environment used Node.js 24 and puppeteer-core 23.11.1. Put FFmpeg and ffprobe on PATH. Set CHROME_PATH to your Chrome executable if it differs from the default Windows location in the renderer.

```sh
npm install --no-save --package-lock=false puppeteer-core@23.11.1
node src/score.cjs
node src/render.cjs proof 960 0 1.65 6.12 9.14 12.4
```

The preview command writes five JPEGs to the src folder. To make the full 14-second film, run the following commands. Use a fresh copy since these commands overwrite generated files in src.

```sh
node src/render.cjs master
node src/tag.cjs
node src/check.cjs
```

The output is `src/The-Great-Escape.mp4`. The checker writes contact sheets, frame hashes and audio measurements. The original export used a patched final camera move that is already in the source. Chrome and encoder versions can change the exact pixels and output bytes.

## Original export

3840 × 2160 at 60 fps · H.264 BT.709 · stereo AAC · 14 seconds · 151,707,316 bytes

SHA-256 `2704afe630bb2f90a548214760c58ee05bd6cabf543b87c7323decf6c93e5a89`
