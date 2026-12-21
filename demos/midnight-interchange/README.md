# Midnight Interchange

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/midnight-interchange/Midnight-Interchange-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A red tram climbs the side of a skyscraper between rows of glowing office windows](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/midnight-interchange/Midnight-Interchange-4K60.mp4)

The passengers stay in their seats as the tram turns up the side of a tower. I made this 15-second film with GPT 6.3 Astra and Three.js. Watch the streets below the roofline as the camera pulls back.

## How the city fits together

- At **0.82 seconds**, the windows of the tram reflect in the wet street. [The scene](src/city.js) renders a second camera view for the reflection and distorts it on the road.
- At **6.83 seconds**, the tram is climbing vertically. Two points on the track position its wheel assemblies and set the angle of the carriage.
- At **12.67 seconds**, the camera reveals the half twist in the city. Following the road takes two laps to return to the same side. [The soundtrack](src/score.cjs) synthesizes the bell, motor and music in stereo at 48 kHz.

## Run locally

Use Node.js 24, a WebGL 2 capable Chrome installation, FFmpeg with libx264 and ffprobe. To override the defaults, set `CHROME_PATH`, `FFMPEG_PATH` or `FFPROBE_PATH` to the corresponding executable. Run these commands from the directory containing this README.

```sh
npm install
npm run sample
npm run render
npm run check
```

The sample renders six stills to `src/test*.jpg`. The full render creates the score and writes 900 frames to `src/Midnight-Interchange.mp4`. Move an existing output aside before rendering again. The check decodes the film, checks timing and color, measures audio and writes inspection images, `check.json`, `audio.txt` and a listening copy under `src/`.

To check the downloaded film instead, copy it to `src/Midnight-Interchange.mp4` and run `npm run check`. The [checksum](SHA256SUMS.txt) covers the original download. Chrome, GPU drivers and encoder versions can change the bytes of a fresh render.
