# Last Train

You have 47 seconds to catch the last train home. Follow the tracks to the station or take a detour through the back streets of a fictional Japanese seaside town.

[Download the game (ZIP)](https://github.com/dilemma017/ai-demos/releases/download/last-train/Last-Train.zip) · [Watch the run (4K60 MP4, 481 MB)](https://github.com/dilemma017/ai-demos/releases/download/last-train/Last-Train-4K60.mp4) · [Original prompt](prompt.txt) · [Magyar fordítás](prompt-hu.txt)

![A train passes the crossing as the sun sets over the sea](preview.jpg)

[Original post on X](https://x.com/dilemma017/status/2135163876358463852)

## Play offline

Unzip the game and open **Last Train.html** in a desktop browser with WebGL 2. Everything runs locally, including the music and sound effects.

- Click to start. Walk with **WASD** and look around with the mouse.
- Get onto the platform and walk through an open train door before it closes.
- Press **R** to return to the title screen or **M** to toggle sound.
- Press **D** at the title screen to watch the route in the video. Once you start walking, **D** moves you to the right.

## How it was made

Claude Opus 5.6 built and tested the game in Devin in 39 minutes and 26 seconds. That time excludes the video recording. The video follows the built-in demo route, which has its own boarding and departure times.

## Rebuild

Run `node build.cjs` in this folder to rebuild [Last Train.html](Last%20Train.html). The script bundles the [game source](src/) and the included [Three.js library](vendor/three.module.min.js) into one file. No package installation is required.

Three.js is distributed under the [MIT license](vendor/LICENSE).
