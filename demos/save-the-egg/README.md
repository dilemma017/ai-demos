# Save the Egg

[Download the arena and both entries](https://github.com/dilemma017/ai-demos/releases/download/save-the-egg/Save-the-Egg.zip) · [Watch the 1080p60 match](https://github.com/dilemma017/ai-demos/releases/download/save-the-egg/Save-the-Egg.mp4) · [Read the prompts](prompt.txt)

[![Two eggs face an earthquake between wooden trusses on the left and metal plates on the right](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/save-the-egg/Save-the-Egg.mp4)

I gave Claude Sonnet 5.5 and 5.6 the same 300 points to protect an egg. The first built two rows of wooden triangles. The second used plates and ropes and adjusted the tension for each attack. Both eggs face the same press, wrecking ball and earthquake. Which one lasts longer?

| Entry | Side in the video | Points spent | Time in Devin | Estimated API cost |
| --- | --- | ---: | ---: | ---: |
| [Claude Sonnet 5.5](sonnet55.js) | Left | 264.8 | 5m 44s | $0.48–0.57 |
| [Claude Sonnet 5.6](sonnet56.js) | Right | 299.8 | 36m 47s | $0.61–0.71 |

## Replay the match

1. Unzip [Save-the-Egg.zip](https://github.com/dilemma017/ai-demos/releases/download/save-the-egg/Save-the-Egg.zip) and open `arena.html` in a desktop browser. It runs offline.
2. Load `sonnet55.js` as entry A and `sonnet56.js` as entry B. You can edit the names above the file pickers.
3. Leave **Seed** at **1** and click **Run 10 matches**. Wait for the scores. The entries swap sides after each match.
4. Change **Seed** to **9** without reloading the page. Click **Showtime**, then press **Space** when prompted. Press **Esc** to return to the menu.

Run the series first to keep the same ten scores as the video. Starting Showtime directly at seed 9 would score seeds 9 through 18 instead.

Want to try a different design? Start with [sample-entry.js](sample-entry.js) and the [rules](RULES.md). Only load JavaScript you trust.

## How it works

Claude Opus 5.6 built the arena in a separate run. Each Sonnet wrote a JavaScript file that designs the structure and makes repair decisions during the match. The browser runs both programs locally. Run `node build.cjs` to rebuild `arena.html` from the [source](src/).

The source includes the audio and title timing adjustments used for the recording. The video adds model labels, cost estimates and more precise survival times on the final card. The times above include writing and testing each entry in Devin at Medium effort. They exclude arena development and video production. The API estimates use recorded token counts and two cache durations. Actual Devin charges may differ.

<details>
<summary>Results and replay notes (spoilers)</summary>

Sonnet 5.6 won six of the ten matches. In the video, both eggs broke under the final press. Sonnet 5.5 lasted 50.7094 seconds and Sonnet 5.6 lasted 50.7177 seconds. The difference was just 8.33 milliseconds of simulation time, too close to see on the arena’s rounded clock.

[Match data](matches.json) includes the entry checksums and all ten results. Entry 0 is Sonnet 5.5 and entry 1 is Sonnet 5.6. Survival times follow entry order. The slots list gives the left and right entries. Seed 9 finished with state hash `a381603b`. The results apply to these two programs and these seeds.

</details>
