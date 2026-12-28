# Stone Meadow

You’re one step from the gate. Two stones are still covered. The sheep is standing on one of them.

[Download the game](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/stone-meadow/stone-meadow.html) · [Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/stone-meadow/stone-meadow-film.mp4) · [Read the prompt](prompt.txt) · [Download the game and source ZIP](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/stone-meadow/stone-meadow-source.zip)

![Eight frames from the film show the numbered stones, a flight above the meadow and the sheep at the gate](preview.svg)

## How to play

Save `stone-meadow.html` and open it in a browser with WebGL 2. The game runs offline. Click in the game to start, then look down at a nearby stone.

Hold the left mouse button to lift your boot. Release to step, or pull back before letting go to change your mind. Right-click to place or remove a flag. Each number counts the mines in the eight surrounding spaces, including diagonals. A blank stone can open a whole stretch of the field.

- **Keyboard** — Turn with A and D. Hold W or Space to lift your foot. Hold S to pull back. F toggles a flag and M toggles sound.
- **Touch** — Drag to look around. Hold a stone and release to step, or slide down to pull back. Tap a covered stone to flag it.

The three fields measure 7 × 9, 9 × 13 and 11 × 17. Reach the far gate on each one. The game saves your best times and flight count locally when browser storage is available.

## Inside the game

Claude Opus 5.6 built the game in JavaScript and WebGL 2. The [original game](stone-meadow.html) contains its own graphics and audio. For this release I split the same HTML into [editable source files](src/). Run `node src/build.cjs` from this folder to rebuild it. No npm packages are needed.

- [Game logic](src/game.js) generates the fields, solves them and controls the player and sheep.
- [Geometry](src/geometry.js) and [meadow rendering](src/meadow.js) draw the stones, grass, boots, wool and mist.
- [Controls](src/controls.js) handle mouse, keyboard and touch input. [Sound](src/sound.js) plays the clips embedded in [assets.js](src/assets.js).

## Making the film

The [prompt](prompt.txt) includes the original request, the follow-ups for the new cut and sound mix, and the [game brief](claude/20-minesweeper-on-foot.md). The brief refers to this [audio setup guide](claude/00-audio-kit.md). You don't need it to play or rebuild the game.

The first version took about 4 hours and 50 minutes according to the original build notes. The new cut and sound mix came later. The final film runs for 26.42 seconds at 1920 × 1080 and 60 fps. The ZIP is a new package of the playable game, its source and prompts. The film is available separately above. The film production scripts are outside this package.
