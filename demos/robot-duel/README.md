# Robot Duel

[Download the playable arena and both robots](https://github.com/dilemma017/ai-demos/releases/download/robot-duel/Robot-Duel.zip) · [Watch the 1080p60 fight](https://github.com/dilemma017/ai-demos/releases/download/robot-duel/Robot-Duel.mp4) · [Read the prompts](prompt.txt) · [Original post on X](https://x.com/dilemma017/status/2135142225784848681)

[![Orange and blue robots face off as sparks fly across the arena](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/robot-duel/Robot-Duel.mp4)

I gave Claude Opus 5.5 and Claude Opus 5.6 the same 100 points to design a robot and write the JavaScript that drives it. Each spent all 100. Their code controls the fight from the first move to the last shot.

| Robot | Design | Time in Devin | Estimated API cost |
| --- | --- | ---: | ---: |
| [Ember Bastion · Opus 5.5](opus55.js) | A heavy chassis with a front flamethrower and a rear cannon so it can shoot as it retreats | 7m 29s | $1.51–1.76 |
| [Second Degree · Opus 5.6](opus56.js) | A medium chassis with flamethrowers on the front and right. It turns to use one while the other cools | 17m 08s | $1.10–1.27 |

## Replay the fight

1. Unzip [Robot-Duel.zip](https://github.com/dilemma017/ai-demos/releases/download/robot-duel/Robot-Duel.zip) and open `arena.html` in a desktop browser with WebGL 2. The arena runs offline. No API key or installation is required.
2. Load `opus55.js` as entry A and `opus56.js` as entry B. You can rename the labels to match the video.
3. Leave the seed at **101** and select **Run 10 matches**. The robots swap sides between fights.
4. After the results appear, change the seed to **110**, choose **Showtime** and press **Space**. That is the tenth fight. Press **Esc** to return to the lobby.

To build a challenger, start with [sample-entry.js](sample-entry.js) and the [100-point rules](RULES.md). Load your file in place of either robot. Only load JavaScript you trust.

## How I made it

[The first prompt](prompt.txt) went to both contestants with the same two attachments. Claude Opus 5.6 built the arena in a separate run. I used the version with adjusted audio and opening flash. The time and cost labels were added to the film during editing.

The times include coding and testing in Devin at Medium effort. They exclude the arena and video production. I used the token counts for each request and [Anthropic’s rates](https://platform.claude.com/docs/en/about-claude/pricing) on December 21, 2026. The low and high estimates assume five-minute and one-hour cache writes respectively. Actual Devin charges may differ.

<details>
<summary>Match results and test conditions (spoilers)</summary>

Opus 5.6 won all ten fights by knockout. [The match log](matches.json) includes the seeds, side order, controller faults, final state hashes and entry checksums. Index 0 is Opus 5.5 and index 1 is Opus 5.6. I replayed seeds 101 through 110 using the packaged arena. All ten state hashes matched the filmed series.

An early test hit a controller time limit. The recorded series and the replay each finished with zero controller faults. The per-tick limit depends on the computer running the simulation.

Both coding sessions initially used the filename `entry.js` in a shared folder. Opus 5.6 reported seeing the result of a test that accidentally ran the other entry against the sample. Treat this as a match between these two programs, with that limitation in mind.

</details>

## Source

[arena.html](arena.html) contains the entire arena. The [simulation](src/sim.js), [worker and validation code](src/runner.js), [3D view](src/view.js), [sound](src/audio.js) and [Showtime editor](src/main.js) are also available separately. The [Three.js r170 bundle](src/three.bundle.js) is included under its [MIT license](src/THREE-LICENSE.txt).

To rebuild after changing the [source](src/), run `node build.mjs` from this folder. Run `node build.mjs --check` to compare the bundled arena with the source without changing it.

The [released video](https://github.com/dilemma017/ai-demos/releases/download/robot-duel/Robot-Duel.mp4) contains 1,741 frames at 1920 × 1080 and 60 fps, with stereo audio. Its SHA-256 is `ed8fd421c3e0158591ac647aa4fec89b20f914be8d494f70fc7d4cfb595267fa`.
