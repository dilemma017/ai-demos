# Claude Opus 5.6 · Fan Trailer

A fan-made concept film by @dilemma017. The camera moves from a planet at dawn to a constellation, then cuts through “think”, “plan”, “build” and “finish”. The final title looks out over Earth at night.

[Download the silent film (1080p MP4)](https://github.com/dilemma017/ai-demos/releases/download/opus-5-6-fan-trailer/opus-5-6-fan-trailer.mp4) · [Original prompt](prompt.txt) · [Revision prompt](revision.txt) · [Python renderer](opus.py)

![Claude Opus 5.6 above a globe lit from the horizon](preview.jpg)

## About this cut

The original brief called for 26.75 seconds. The revision ends at 26.40 seconds after a fade to black. The download contains the final 792 frames at 1920 × 1080 and 30 fps. It has no audio track. The music reference in the brief provides the timing grid.

## Render locally

Use Python with NumPy, OpenCV and Pillow, and put FFmpeg on your PATH. From this directory, run:

```sh
python render.py opus-5-6.mp4
```

`opus.py` contains the procedural scenes, animation, typography and post-processing from the Claude session, with local font paths adjusted for this folder. `render.py` encodes its RGB frames into a silent H.264 MP4. The bundled fonts and their licenses are in `fonts/`.
