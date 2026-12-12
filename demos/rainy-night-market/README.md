# Rainy Night Market

I gave GPT-6.3 Astra and Gemini 4 Neon the same prompt for a single camera move through a rainy night market. Watch how the neon signs reflect in the puddles as the camera passes the umbrellas. Both versions generate their own rain, crowd noise and music in the browser.

[Watch the comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/rainy-night-market/comparison.mp4) · [Read the original prompt](prompt.txt)

![Two takes on the same market in the rain](preview.jpg)

| Panel | Original HTML | Estimated API cost | Devin run time |
| --- | --- | --- | --- |
| Top | [GPT-6.3 Astra High](gpt-6-3-astra-high.html) | $3.58–4.44 | 17m 38s |
| Bottom | [Gemini 4 Neon High](gemini-4-neon-high.html) | $2.10 | 16m 45s |

## Play either scene

Download an HTML file and open it in Chrome with WebGL enabled and an internet connection. Each file loads Three.js from jsDelivr. Click to start with sound. Press **R** to replay the 35-second shot.

The comparison starts 0.5 seconds into both shots, after the opening fade. They play at the same speed. The speaker icon shows which soundtrack you hear. It switches from Astra to Gemini halfway through, with a short crossfade. Both tracks are quieter in the edit. [Video labels](edit/labels.ass)

## How I measured it

Times run from the initial prompt to the final response in Devin, including checks and fixes. Both runs took place on December 11, 2026. The cost estimates use standard API prices and count each model request ID once. They describe what the tokens would cost at public rates. Actual Devin billing can differ.

| Model | Requests | Input excluding cache | Cache reads | Cache writes | Output |
| --- | ---: | ---: | ---: | ---: | ---: |
| Astra | 42 | 126 | 2,632,646 | 86,215 | 41,600 |
| Neon | 17 | 139,277 | 1,525,693 | 0 | 96,763 |

Astra's range covers the 30-minute and 12-hour cache write rates because the log does not specify retention. All requests were below the long-context threshold. Pricing checked December 12, 2026. [OpenAI pricing](https://developers.openai.com/api/docs/models/gpt-6.3-astra) · [Google pricing](https://aistudio.google.com/docs/pricing#gemini-4-neon)
