# GPT-6.3 Astra · Fan Teaser

A fan-made concept teaser by @dilemma017, built with Claude Opus 5.5. A cursor types “GPT-6.3” into a starfield, a galaxy blooms and dives into its core, and a prompt bar types “build me a world.” A wireframe sphere compiles into a planet, the sun rises over its night side, and the title reads “GPT-6.3 Astra / is coming”. The last frame leads straight back into the first, so the clip loops cleanly.

[Watch the 11-second video](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/gpt-6-3-astra-fan-teaser/gpt-6-3-astra-fan-teaser.mp4) · [Original prompt](prompt.txt) · [Polish prompt](polish-prompt.txt) · [Renderer source](source/render.html)

![The GPT-6.3 Astra title above a planet at sunrise](preview.jpg)

## About this cut

OpenAI has not announced a model called GPT-6.3 Astra. This is a fan concept and uses no OpenAI logos or interface copies.

The video is 11.000 seconds at 1920 × 1080 and 60 fps, 660 frames. The first cut was 30 fps. The [polish prompt](polish-prompt.txt) keeps the story and re-renders it at 60 fps with a stronger opening second, new title typography, a diffuse galaxy, a thinner wireframe, softer clouds and city lights, and less dead time between 4–6 s and 8.5–9.3 s.

The download has the synthesized sound effects only. The brief gives the hit times of a music track that was mixed under the posted version, and that music is not included here. The MP4 in this folder is re-encoded for the repository (H.264, CRF 22, about 19 MB).

## Files

| File | Role |
| --- | --- |
| [`prompt.txt`](prompt.txt) · [`polish-prompt.txt`](polish-prompt.txt) | The two briefs, word for word |
| [`source/render.html`](source/render.html) | The whole renderer: the `HITS` timing table, scenes, post-processing and a deterministic `renderFrame(t)` |
| [`source/drive.cjs`](source/drive.cjs) | Playwright driver with `raw`, `png`, `seg` and `export` modes |
| [`source/rawseg.sh`](source/rawseg.sh) · [`source/encseg.sh`](source/encseg.sh) · [`source/sheetraw.py`](source/sheetraw.py) | Render a frame range in two shards, encode one segment, and make a segment contact sheet |
| [`source/sfx.py`](source/sfx.py) · [`source/hits.json`](source/hits.json) | Synthesize the sound-effects track from the exported hit times |
| [`source/add_swell.py`](source/add_swell.py) | Adds the soft riser between 0.20 s and 1.23 s |
| [`source/build_v2.sh`](source/build_v2.sh) | Full rebuild: frames, audio, one-pass encode, mux |
| [`source/qa_v2.py`](source/qa_v2.py) | Quality checks: frame-difference scan, loop seam, contact sheet and banding crops |

## Rebuild locally

You need Google Chrome, Playwright, FFmpeg with libx264, Python 3 with NumPy, SciPy and Pillow, and the Inter font installed. `drive.cjs` expects Chrome at `/usr/bin/google-chrome` and Playwright at `/opt/npm-tools/node_modules/playwright`, so change those two paths at the top and near line 19 if yours differ. From the `source` folder, run:

```sh
./build_v2.sh
```

The script renders all 660 frames, builds the sound effects, encodes the video in one pass and writes `gptastra63_1920x1080_60fps_sfx_v2.mp4`.
