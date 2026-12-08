# A Storm Over the City

GPT 6.2 Astra and Claude Opus 5.5 received the same prompt for a 20-second rooftop thunderstorm. Compare the rain, wet rooftops and the main lightning strike across the two skylines.

[Watch the 20-second comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/a-storm-over-the-city/comparison.mp4) · [Original prompt](prompt.txt) · [Shared one-pass instruction](effort-limit.txt)

![Two rain-soaked rooftops above different skylines](preview.jpg)

| View | Model | HTML source | Recorded build time | Estimated API cost |
| --- | --- | --- | --- | --- |
| Left | GPT 6.2 Astra | [Stormwatch](stormwatch.html) | 9m 15s | $2.07–2.69 |
| Right | Claude Opus 5.5 | [Storm](storm-rooftop.html) | 24m 21s | $3.35–4.02 |

Both runs received the same one-pass instruction. Opus also received a [follow-up to open the existing file and check that it started](opus-check.txt). The overlay shows the build times recorded in Devin and estimated API-equivalent costs.

## Quick start

Download either HTML file and open it directly in a modern browser. Both versions run offline. The animation starts on its own. Click or tap the scene to enable the generated rain, wind and thunder. Astra’s version uses WebGL 2.
