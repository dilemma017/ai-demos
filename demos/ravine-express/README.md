# Ravine Express

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/ravine-express/Ravine-Express-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/) · [See 30 frames](story.jpg)

[![A yellow biplane with a red nose and a pilot in a red scarf flies past a waterfall](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/ravine-express/Ravine-Express-4K60.mp4)

I made this 14-second animation with GPT 6.3 Astra. At 0:03 the camera drops behind the plane. Four seconds later, the waterfall fills the screen. Watch for the first balloon as the mist clears.

## Inside the flight

- [scene.js](src/scene.js) sets up the Three.js renderer, the sky and the flight path. [aircraft.js](src/aircraft.js) builds the plane, down to the wing wires and the pilot’s scarf.
- [gorge.js](src/gorge.js) draws the canyon, rock arch and waterfalls. [valley.js](src/valley.js) fills the valley with flowers, terraces and 17 hot air balloons.
- [camera.js](src/camera.js) banks the camera with the plane and adds spray to the lens. The flight follows a fixed path. To change it, start with the path in scene.js.
- [sound.cjs](src/sound.cjs) synthesizes the engine, wind, water and music in stereo. There are no external models or audio samples.

## Render on Windows

Use Node.js 24 with npm, Chrome with WebGL 2, and FFmpeg with libx264. Put both `ffmpeg` and `ffprobe` on PATH. The original film used Three.js 0.170.0, Puppeteer Core 23.11.1 and FFmpeg 9.0.2. If Chrome is installed outside its default Windows location, set `CHROME_PATH` to the executable.

From the folder containing [package.json](package.json), try six stills first.

```sh
npm install
npm run stills
```

Open the `src/test*.jpg` images to check the flight. To render all 840 frames with sound and check the result, run

```sh
npm run film
npm run verify
```

[render.cjs](src/render.cjs) sends frames to FFmpeg at 60 fps. [color.cjs](src/color.cjs) adds the BT.709 tags and checks the packet data and timing. The finished file is `src/Ravine-Express-4K60.mp4`. Work in a fresh copy since the scripts overwrite generated outputs in `src/`.

[verify.cjs](src/verify.cjs) checks the streams, decodes all frames and writes a contact sheet, detail frames and a report. It also makes a louder mono listening copy for review. The original MP4 has 3840 × 2160 H.264 video and 48 kHz stereo AAC audio at −30.3 LUFS. The [checksum](SHA256SUMS.txt) applies to the release download. A local render may vary with the GPU, browser or encoder.
