# The Rectangle Final

Two white rectangles meet in the fifth set. One takes a towel break. A tiny square brings the water.

[Download the game](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/the-rectangle-final/the-rectangle-final.html) · [Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-rectangle-final/the-rectangle-final.mp4) · [Read the prompt](prompt.txt) · [Open the source](src/)

![A white rectangle with an orange towel on its head takes a break while a tiny square brings water](preview.jpg)

## Play a match

Save `the-rectangle-final.html` and open it in a browser with WebGL 2. The match starts right away and works offline.

You play **L**, the rectangle on the left. Move up and down with the arrow keys, W and S, your mouse or a finger. The first player to five points wins.

Press Space to skip a cutaway or R to restart. Watch the line call at match point if you want to spot a difference between the game and the film.

## How it was made

Claude Opus 5.6 built the game and the film with JavaScript and WebGL 2. The film uses scripted play and TV camera cuts. At 0:13 the camera catches the towel break. At 0:22 the line judge has to make a call down to a single pixel.

The [prompt](prompt.txt) includes the original request, the follow-up and the [project brief](14-the-rectangle-final.md). The brief refers to this [audio setup guide](00-audio-kit.md). The game includes CC0 effects and VSCO 2 CE samples. The film also uses mixed sound effects from the production library. Raw recordings are excluded. [Barlow Condensed license](src/OFL-Barlow-Condensed.txt).

## Source and timing

- [Match physics](src/sim.js), [controls](src/game.js), [stadium](src/world.js), [camera shots](src/shots.js) and [film timeline](src/film.js).
- The [original source ZIP](the-rectangle-final-source.zip) contains the source for the first cut and the build instructions. Its timeline runs for 2,050 frames.
- For this release, the film timeline in the expanded source and the standalone HTML holds the final review frame for an extra 46 frames. The [event list](out/events.json) follows that cut. The playable match keeps its original timing.
- The MP4 is a smaller encode of the final cut at 1920 × 1080, 60 fps, 2,096 frames (34.93 seconds), with the original AAC audio. The archive predates the final audio edit.

To rebuild the page, run `python3 tools/build.py` from this folder. The crowd textures are already in `out/`. For a build with sound, first prepare the audio kit and run `python3 tools/gamesnd.py`. The [standalone game](the-rectangle-final.html) already includes the sounds.
