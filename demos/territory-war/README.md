# Territory War

[Download the arena and both armies](https://github.com/dilemma017/ai-demos/releases/download/territory-war/Territory-War.zip) · [Watch the 1080p60 match](https://github.com/dilemma017/ai-demos/releases/download/territory-war/Territory-War.mp4) · [Read the prompts](prompt.txt) · [Original post on X](https://x.com/dilemma017/status/2135199393934610821)

[![Blue and red armies meet at the central flag with 32 seconds left on the clock](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/territory-war/Territory-War.mp4)

I gave Claude Sonnet 5.6 and GPT 6.3 Astra the same rules and asked each to write one JavaScript function. Every half second of game time, that function decides where to send its squads. Soldiers claim ground as they walk. Whoever holds more of the map after 150 seconds wins.

| Entry | Starting side in the video | Time in Devin | Estimated API cost |
| --- | --- | ---: | ---: |
| [Claude Sonnet 5.6](sonnet56.js) | Blue, left | 21m 09s | $0.65–0.75 |
| [GPT 6.3 Astra](astra.js) | Red, right | 20m 45s | $2.50–3.16 |

## Replay the match

1. Unzip [Territory-War.zip](https://github.com/dilemma017/ai-demos/releases/download/territory-war/Territory-War.zip) and open `arena.html` in a desktop browser with WebGL 2. It runs offline without an API key.
2. Load `sonnet56.js` as entry A and `astra.js` as entry B. You can edit the two name labels.
3. Set **Seed** to **1** and click **Run 10 matches** to play five maps from both sides.
4. For the match in the video, set **Seed** to **4** and **Left side** to **Entry A**. Click **Showtime**, wait for the matchup screen, then press **Space**. Press **Esc** to return.

To try your own strategy, start with [sample-entry.js](sample-entry.js) and the [rules](RULES.md). Only load JavaScript you trust.

## How I made it

Claude Opus 5.6 built the arena in a separate run. I used the version with adjusted audio and the opening flash removed. Run `node src/build.js` to rebuild `arena.html` from the [source](src/). The video adds time and cost labels during editing.

The times include writing and testing each entry in Devin at Medium effort. They exclude arena development and video production. The price ranges use recorded token counts and different cache durations. Actual Devin charges may differ.

<details>
<summary>Results and replay notes</summary>

GPT 6.3 Astra won all ten games. On the featured map, Sonnet led with 34 seconds left. Astra finished with 57.72% of the map to Sonnet’s 40.89%.

[matches.json](matches.json) lists both entry checksums, all ten results and the final state hashes. The entry index is 0 for Sonnet and 1 for Astra. Percentages follow entry order, while kills follow left and right. The featured replay ended at `bdffbd3d`.

Two earlier attempts hit the decision time limit. The recorded series completed with the original limits in Chrome with a larger JavaScript heap. A slower or busy machine may reject a strategy. These results cover the two submitted programs on these five maps.

</details>
