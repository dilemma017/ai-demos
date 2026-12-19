# Blackwater Bloom

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/blackwater-bloom/Blackwater-Bloom-4K60.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![Blue, turquoise and gold jellyfish rise above their reflections in black water](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/blackwater-bloom/Blackwater-Bloom-4K60.mp4)

I made this 13-second film with GPT 6.3 Astra. Watch the jellyfish on the edges of the frame as the camera rises. They give away the ending a little sooner than the one in the middle.

## Inside the shot

- [bloom.cjs](src/bloom.cjs) draws the first jellyfish with 448 paths of light and 118 strands around the rim. Each strand trails the pulsing bell. Ripples bend a reflected copy of the scene to make the water.
- [score.cjs](src/score.cjs) synthesizes the stereo soundtrack. At 9.83 seconds, eight notes start to follow the wave of light through the swarm, one ring at a time.

## Render locally

Use Node.js 24 with npm and FFmpeg with libx264 on your PATH. The original film used Node.js 24.19.0 and FFmpeg 9.0.2 on Windows. The renderer runs on the CPU and uses only built-in Node modules. You can skip npm install.

From this folder, try three stills first.

```sh
npm run stills
```

Look for the three study PNGs in `src/`. To generate the music and render all 780 frames at 3840 × 2160, run

```sh
npm run film
```

This writes `src/tide.wav` and `src/Blackwater-Bloom.mp4`, replacing any previous render in that folder.

## Check the result

With PowerShell 7 and ffprobe on your PATH, run `npm run verify`. To check the downloaded film instead, copy it to `src/Blackwater-Bloom.mp4` first.

[check.ps1](src/check.ps1) checks the frame count, dimensions, frame rate and BT.709 tags, measures loudness and writes a contact sheet, two detail crops and a mono listening copy. [scan.cjs](src/scan.cjs) compares the brightness of consecutive frames at 256 × 144 and writes the results to `src/motion.csv`.

The [SHA-256 checksum](SHA256SUMS.txt) covers the original download. Encoder versions can change the bytes of a local render.
