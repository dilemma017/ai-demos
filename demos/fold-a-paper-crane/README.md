# Fold a Paper Crane

Two models received the same prompt to animate a square of paper folding into a crane and flying through a window. Watch the top and bottom versions together and guess who made A. Both names appear 17 seconds into the 20-second film.

![Two folded paper cranes lifting off beside windows](preview.jpg)

[Watch the comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/fold-a-paper-crane/comparison.mp4) · [Original prompt](prompt.txt) · [Shared follow-up limiting the build to one pass](effort-limit.txt)

| | Original 1080p film | Source |
|---|---|---|
| A · top | [Watch A](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/fold-a-paper-crane/version-a/original.mp4) | [Version A scripts](version-a/) |
| B · bottom | [Watch B](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/fold-a-paper-crane/version-b/original.mp4) | [Version B scripts](version-b/) |

<details>
<summary>Reveal the models and build notes</summary>

A is Claude Fable 5.2. Devin recorded 66m 17s. The estimated API cost shown in the film is $10.86–12.49.

B is GPT 6.2 Astra. Its first render did not produce a playable film. A separate recovery pass used the existing scene and soundtrack. The displayed 17m 21s includes recovery. The $2.87–4.04 estimate is based on a partial token log.

</details>

## Render the source

The films above are ready to play. To render locally, use Blender 4.1, Python with NumPy and Pillow, and FFmpeg on your PATH. Run the commands in the indicated directories. The scripts generate the paper geometry, textures, animation and sound. Machine-specific executable paths have been replaced with command names.

**Version A.** Run these commands in `version-a`. Blender writes 600 numbered PNG frames.

```sh
python crane_geom.py
python crane_audio.py
blender -b --python-exit-code 1 -P crane_render.py
ffmpeg -framerate 30 -start_number 0 -i frames/f_%04d.png -i crane_audio.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -t 20 version-a-render.mp4
```

**Version B.** Run these commands in a fresh copy of `version-b`. The recovery script creates its own work directory, renders in batches and writes `Tsuru-Recovery-01.mp4`.

```sh
python prepare.py
python recover.py
```

**Comparison edit.** From `edit`, use the two included original films and an FFmpeg build with libass. The filter graph stacks the pictures, applies the timed headers and mixes both soundtracks. The original headers use Segoe UI.

```sh
ffmpeg -i ../version-a/original.mp4 -i ../version-b/original.mp4 -filter_complex_threads 3 -/filter_complex comparison.ffgraph -map "[out]" -map "[a]" -t 20 -c:v libx264 -threads 5 -preset veryfast -crf 18 -maxrate 10M -bufsize 16M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -metadata "title=Fold a paper crane" comparison-rebuilt.mp4
```
