# Checkmate in 30 Seconds

Can you find the mate before the rook lands? GPT 6.2 Sol and Claude Sonnet 5.5 each animated all 33 half-moves of Morphy's Opera Game in Blender. Both had the same score and a cue to land the final move 25 seconds into a 30-second film.

[Watch both boards together](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/checkmate-in-30-seconds/comparison.mp4) · [Original prompt](prompt.txt) · [Shared one-pass instruction](effort-limit.txt)

![Two views of the same chess position](preview.jpg)

| Board | Original 1080p film | Source |
|---|---|---|
| Top · GPT 6.2 Sol | [Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/checkmate-in-30-seconds/gpt-6-2-sol/original.mp4) | [Scene, moves and score](gpt-6-2-sol/) |
| Bottom · Claude Sonnet 5.5 | [Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/checkmate-in-30-seconds/claude-sonnet-5-5/original.mp4) | [Scene, moves and score](claude-sonnet-5-5/) |

The figures above each board are estimated API costs and recorded build times. The asterisk on the Sol estimate marks a partial token log. Sonnet received a follow-up to assemble its existing frames and soundtrack. Sol received a follow-up to report its completed file.

## Render locally

Use Blender 4.1, Python with NumPy, and FFmpeg on your PATH. Run the commands in each model's directory. The films linked above include the generated soundtracks.

**GPT 6.2 Sol**

```sh
blender -b --python-exit-code 1 -P opera.py -- --render
python score.py
ffmpeg -i opera-visual-0000-0899.mp4 -i chamber-mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -t 30 sol-film.mp4
```

**Claude Sonnet 5.5**

```sh
blender -b --python-exit-code 1 -P scene.py -- --render
python audio.py
ffmpeg -framerate 30 -start_number 0 -i frames/f_%04d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -t 30 sonnet-film.mp4
```

**Comparison edit**

From `edit`, use an FFmpeg build with libass and the Segoe UI font for the original headers.

```sh
ffmpeg -i ../gpt-6-2-sol/original.mp4 -i ../claude-sonnet-5-5/original.mp4 -filter_complex_threads 3 -/filter_complex comparison.ffgraph -map "[out]" -map "[a]" -t 30 -c:v libx264 -threads 5 -preset veryfast -crf 18 -maxrate 10M -bufsize 16M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -metadata "title=Checkmate in 30 seconds" comparison-rebuilt.mp4
```
