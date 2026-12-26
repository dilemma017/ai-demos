# Pencil from the Sky

A little traveler in a red scarf needs to get home. Draw a ridge across the gap, fill a hollow with water and let his boat do the rest.

[Download the game](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/pencil-from-the-sky/pencil-from-the-sky.html) · [Watch the video](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/pencil-from-the-sky/pencil-from-the-sky.mp4) · [Read the prompt](prompt.txt) · [Open the source](src/)

[Download the complete ZIP](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/pencil-from-the-sky/pencil-from-the-sky.zip) · [Original cover](pencil-from-the-sky-cover.png) · [Production notes](REPORT.txt)

![A giant red pencil draws a mountain above a tiny traveler in a red scarf](preview.jpg)

## How to play

Save `pencil-from-the-sky.html` and open it in a browser with WebGL 2. Everything you need to play is inside that file. No installation or server is required.

Drag to draw. Press **Space** to go from the paper to the valley and back. You can draw from either view. The traveler starts walking as soon as he can find a route.

| Pencil | What it does |
| --- | --- |
| 1 · Grey | Raise the ground. Hold Shift while drawing to make a steeper ridge. |
| 2 · Blue | Add water and float the boat. |
| 3 · Green | Grow trees to shelter the traveler from the wind. |
| 4 · Yellow | Light the path after dark. |

Each page adds a pencil. Press **R** to start the page over and **M** to toggle sound. Choose **Pages → An empty page** to draw freely and use **WASD** to walk inside your landscape.

## In the video

At 0:05, the red pencil traces a mountain ridge. At 0:13, the camera pulls back to reveal the sheet of paper on the desk. By 0:28, the traveler is walking among the houses. Then the eraser shows up.

Made with Claude Opus 5.6. The video follows a scripted path through the scene. The original recording runs for 33.2 seconds at 1920 × 1080 and 60 fps, with sound.

## Prompt and files

- [Original messages and full game brief](prompt.txt), [brief as supplied](claude/16-pencil-from-the-sky.md) and [audio guide](claude/00-audio-kit.md). The guide describes the production setup. You can skip it when playing or editing the game.
- [Original single-file game](original/pencil-from-the-sky.html). The main download initializes pressure and speed on a fresh pencil so the audio loop keeps running after a page change.
- [Editable JavaScript](src/game.js) and [page template](src/page.html), unpacked and formatted from the game. The variable names come from the bundled version. Run `node src/build.cjs` from this folder to produce `pencil-local.html`. Keep the original HTML in place as the source of the embedded textures, sounds and font.
- The [ZIP](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/pencil-from-the-sky/pencil-from-the-sky.zip) was assembled for this release from the files here. The notes describe this build.

Reenie Beanie is included under the [SIL Open Font License](OFL.txt).
