# Lanterns Beneath Our Feet

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/lanterns-beneath-our-feet/Lanterns-Beneath-Our-Feet.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A calico cat reaches for a paper lantern on a pier across from a moonlit festival](preview.png)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/lanterns-beneath-our-feet/Lanterns-Beneath-Our-Feet.mp4)

I made this short film with GPT 6.3 Astra. I wanted to follow a lantern all the way through its reflection and see who was celebrating on the other side of the river.

## Three moments to watch

- **0:02** · The lantern slips past the cat’s paw. Listen for the splash as it hits the water.
- **0:05** · The camera passes through the ripples. The [pixel renderer](src/film.cjs) draws the scene on a 480 × 270 grid and scales each pixel to a 4 × 4 block for the 1080p export.
- **0:09.5** · The dragon touches the lantern. The chimes, the splash and the rest of the [stereo score](src/score.cjs) are synthesized in JavaScript.

## Render it locally

I used Node.js 24 and FFmpeg 9.0.2 with ffprobe, libx264 and AAC. Put both executables on your PATH or set `FFMPEG_PATH` and `FFPROBE_PATH` to their full paths. No npm packages or external art or audio files are needed.

Run these commands from this folder. The first one draws three stills so you can check the scene before rendering the full film.

```sh
node src/film.cjs test 0 9.5 14.75
node src/film.cjs render
node src/tag.cjs
node src/check.cjs
```

The renderer writes `score.wav` and `Lanterns-Beneath-Our-Feet.mp4` inside `src/`. The [tagging step](src/tag.cjs) sets and verifies BT.709 metadata without re-encoding. Rerunning these steps replaces the generated files in `src/`. The original MP4 in this folder stays intact.

To inspect the original directly, run `node src/check.cjs ../Lanterns-Beneath-Our-Feet.mp4`. The [checker](src/check.cjs) writes a contact sheet, a still and `measurements.json` in `src/`.

## Original export

16 seconds · 1920 × 1080 · 60 fps · H.264 BT.709 · stereo AAC at 48 kHz · −30.0 LUFS

All 960 frames decoded. Every consecutive pair differed. A fresh render using the published scripts matched the [SHA-256 checksum](SHA256SUMS.txt) of the original MP4 on the same machine. Other encoder builds can produce different bytes.
