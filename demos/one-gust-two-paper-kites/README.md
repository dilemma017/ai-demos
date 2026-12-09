# One Gust, Two Paper Kites

Both models received the same opening prompt: animate a paper kite above a grassy hill at sunset, with a gust at the midpoint of a 20-second loop. Watch the kite, the string and the grass around the ten-second mark.

[Watch the 20-second comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/one-gust-two-paper-kites/comparison.mp4) · [Shared original prompt](prompt.txt)

![Two paper kites flying over grassy hills at sunset](preview.jpg)

| View | Model | Original HTML | Estimated API cost | Devin work time |
| --- | --- | --- | --- | --- |
| Left | Claude Fable 5.2 | [Paper Kite at Sunset](claude-fable-5-2.html) | $7.43–8.43 | 23m 22s |
| Right | GPT 6.2 Astra | [The Sunbird](gpt-6-2-astra.html) | $1.84–2.43 | 8m 06s |

Fable also received a [one-pass follow-up](fable-effort-limit.txt). The wind heard in the comparison was synthesized during editing. Both original animations are silent.

## Quick start

Download either HTML file and open it directly in a modern browser. Both animations start automatically and loop offline.

The [video overlay](edit/kite.ass) and [wind generator](edit/wind.cjs) are also included. Run the following to reproduce the unprocessed stereo wind track:

```sh
node edit/wind.cjs > wind.s16
ffmpeg -f s16le -ar 48000 -ac 2 -i wind.s16 wind.wav
```
