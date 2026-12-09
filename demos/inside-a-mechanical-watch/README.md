# Inside a Mechanical Watch

GPT 6.2 Astra and Claude Opus 5.5 each animated the movement of a mechanical watch from the same prompt. Both films move from a macro view of the ticking escapement toward a reveal of the full dial.

[Watch the 20-second comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/inside-a-mechanical-watch/comparison.mp4) · [Original prompt](prompt.txt) · [Shared one-pass instruction](effort-limit.txt)

![The balance wheels and hairsprings in the two watch movements](preview.jpg)

| View | Model | Original 1080p film | Blender scene, scripts and audio | Build time | Estimated API cost |
| --- | --- | --- | --- | --- | --- |
| Top | GPT 6.2 Astra | [Download](https://github.com/dilemma017/ai-demos/releases/download/inside-a-mechanical-watch/astra-original.mp4) | [Calibre Nocturne](astra/) | 49m 14s | $2.49–3.60* |
| Bottom | Claude Opus 5.5 | [Download](https://github.com/dilemma017/ai-demos/releases/download/inside-a-mechanical-watch/opus-original.mp4) | [Mechanical Watch](opus/) | 37m 42s | $3.04–3.46 |

The figures are recorded Devin work times and estimated API-equivalent costs. The asterisk marks a partial token log. Astra’s time includes a [separate render recovery](astra/recovery-prompt.txt) from frame 113. Opus received a [continuation request](opus/continuation-prompt.txt) for its original run.

## Open the Blender scenes

Open [Nocturne.blend](astra/Nocturne.blend) or [watch.blend](opus/watch.blend) in Blender 4.1.1. Both scenes contain their own geometry and materials. The WAV files are the matching soundtracks.

The [Astra scene generator](astra/movement.py) uses Cycles with OptiX. Its [sound generator](astra/sound.py) uses Python with NumPy. The [recovery scripts](astra/recovery/) document the separate CUDA render and can resume from a complete set of the first 113 frames. The [Opus generator](opus/watch.py) creates the Eevee scene and soundtrack. Create a frames directory beside it before running a full render with Blender. The published Opus and recovery scripts use portable output and executable paths.

## Rebuild the comparison

Download both original MP4s into the edit directory. Use an FFmpeg build with libass and the Segoe UI font for the original headers. From that directory:

```sh
ffmpeg -i astra-original.mp4 -i opus-original.mp4 -filter_complex_threads 3 -/filter_complex comparison.ffgraph -map "[out]" -map "[a]" -t 20 -c:v libx264 -threads 5 -preset veryfast -crf 18 -maxrate 10M -bufsize 16M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -metadata "title=Inside a mechanical watch" comparison-rebuilt.mp4
```
