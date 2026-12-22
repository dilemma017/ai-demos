# Turtle Town

Turn the red crank to make a wooden turtle walk. The same crank sends a tram around the village on its shell and turns the sails of the windmill.

[Download Turtle Town (ZIP)](https://github.com/dilemma017/ai-demos/releases/download/turtle-town/Turtle-Town.zip) · [Watch the 66-second film (4K60 MP4, 644 MB)](https://github.com/dilemma017/ai-demos/releases/download/turtle-town/Turtle-Town-4K60.mp4) · [Original prompt](prompt.txt) · [Magyar fordítás](prompt-hu.txt) · [Source](src/)

![A small tram and a windmill ride on the shell of a wooden turtle with exposed gears and a red crank](preview.jpg)

## Try it offline

Unzip the download and open **Turtle Town.html** in a desktop browser with WebGL 2. The scene and audio run locally.

- Choose **Try it** to watch the walk and see the gears up close.
- Choose **Open the workshop** to rotate the model, drag the crank by hand or let it turn on its own.
- Uncheck **Show shell** to look inside. Move **Take apart** to separate the parts. Click a colour to export that group as STL files.

## About the model

Claude Opus 5.6 built and tested the scene in Devin in 31 minutes and 43 seconds. I recorded the video separately.

The ZIP includes 85 STL files. They are experimental. A [collision check](check/collisions.txt) found no overlaps between moving links in 390 sampled poses. The [balance estimate](check/report.txt) put the centre of mass outside the support area for 42.2% of the cycle. The turtle could tip. Walking and fit have not been verified on a physical build.

## Rebuild

With Node.js 24 and npm, run these commands from this folder.

```sh
npm install
npm run build
npm run export
```

The build produces `Turtle Town.html`. The export writes the STL files to `stl/`, plus the poses and balance report to `check/`. To repeat the mesh check with Blender, run `blender -b -P check/collide.py` after the export.

[Three.js license](THREE-LICENSE.txt)
