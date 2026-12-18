# Draw or Die

[![A pencil draws the next step for a stick figure running from a pink eraser](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/draw-or-die/draw-or-die.mp4)

[Watch the film in 4K60](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/draw-or-die/draw-or-die.mp4) · [Read my original prompt](prompt.txt) · [Download the finished HTML](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/draw-or-die/src/Draw%20or%20Die.html)

A pencil draws the ground just ahead of a running stick figure. A pink eraser scrubs it away behind him. How long can the pencil keep up?

I made this 18-second short with Helium in Gemini Canvas. You can compare [Helium’s original HTML](src/original.html) with the [finished version](src/Draw%20or%20Die.html). I used Codex to fix the runner’s footing on the stairs, keep the broken pencil tip in his hands and add [the music](src/score.js).

## Play it offline

Save the finished HTML file, open it in a browser and click **Start**. Press **R** to replay. All the drawings, music and sound effects are in that one file.

## Rebuild the film

The [source folder](src/) includes the original animation, [motion edits](src/visual.json), score and render scripts. To rebuild the HTML, run `node build.cjs` from that folder with Node.js 22 or later. This replaces `Draw or Die.html` with a fresh copy.

For the optional video export, put Chrome Headless Shell, FFmpeg with libx264 and FFprobe on your PATH. You can also set `CHROME_HEADLESS_SHELL` to the executable path. Run these commands in order from the same folder.

```sh
node mix.cjs
node frames.cjs all
node encode.cjs
```

The renderer writes 1,080 frames to a temporary directory listed in `render.json`. Allow a few GB of free space. The encoder writes `Draw or Die - 4K60.mp4` at 3840 × 2160 and 60 fps with stereo audio. It checks the export and saves the results in `verification.json`. Move any previous export aside before encoding again.
