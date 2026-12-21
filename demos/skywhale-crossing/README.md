# Skywhale Crossing

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/skywhale-crossing/Skywhale-Crossing.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A white humpback whale glides between floating villages above sunlit clouds](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/skywhale-crossing/Skywhale-Crossing.mp4)

I asked GPT 6.3 Astra to bring a whale close enough to a balcony for its eye to pass the railing. Astra put a cat there. About seven seconds in, the cat tilts its head and the whale blinks.

## Inside the film

- **2.4 seconds** · Wisps of cloud drift past the whale’s chin. [The Three.js scene](src/scene.js) builds the body from cross sections and shapes the grooves along the throat.
- **6.9 seconds** · The whale blinks as the cat looks up. Search for `catMove` in the scene to follow the cat’s gaze and the swing of its tail.
- **10.55 seconds** · The flukes cross the sun. [The score](src/score.cjs) combines synthesized whale calls, wind, fluttering fabric and music in 48 kHz stereo.

## Run locally

The original render used Windows, Node.js 24, Chrome with WebGL 2, an NVIDIA GPU and FFmpeg with the `h264_nvenc` encoder. Put FFmpeg and ffprobe on PATH. Set `CHROME_PATH`, `FFMPEG_PATH` or `FFPROBE_PATH` to override the executable locations. Chrome defaults to its standard Windows installation.

From this folder, run the following commands.

```sh
npm install
npm run sample
npm run render
npm run check
```

The sample renders four stills under `src/`. The full render synthesizes the score, renders the animation in segments and writes `src/Skywhale-Crossing.mp4`. Start in a clean folder for a new render. The script reuses completed segments and stops if the final MP4 already exists.

To check the downloaded film without rendering it again, place it at `src/Skywhale-Crossing.mp4` and run `npm run check`. The check writes a timing and audio report, contact sheets and an audio sample under `src/`.

The release contains 840 frames at 3840 × 2160 and 60 fps, with a running time of 14 seconds. The scene and score use fixed random seeds. Drivers and encoders can affect the exact output.

Original MP4 SHA-256

```text
45435c1d0c0679af1a2727f09bce4cd4c2019130e6c6f4893e0e27b2463ba1cc
```
