# The Glass Orchard

[![A glass hummingbird hovering over a drop of gold nectar](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-glass-orchard/the-glass-orchard.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-glass-orchard/the-glass-orchard.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/)

I made this 12-second short with GPT 6.3 Astra in Codex. The hummingbird touches a drop of nectar on a pink flower. For the next few seconds the camera takes you inside the drop.

## How the wings sound

Each wing has three rows of glass feathers, with 13 in the first row, 11 in the second and 8 in the third. [The animation](src/film.js) swings them around the shoulder and twists the wing as it changes direction. [The soundtrack](src/score.cjs) uses the same wingbeat rhythm to shape a soft rustling sound. The high chime at 2.57 seconds marks the touch.

When the bird returns, 100 buds open across the garden. Each takes 0.68 seconds to bloom. The start time depends on the flower's position, with a little variation so the petals don't all move in lockstep.

## Try it locally

I used Windows, Node.js 24 and Google Chrome with hardware WebGL 2. Open PowerShell in this folder. If Chrome is installed outside its default Windows location, set `CHROME_PATH` to the executable.

```powershell
npm install
npm run preview
npm run score
```

Open `out/t0.9.png`, `out/t3.8.png`, `out/t5.2.png` and `out/t8.7.png` to see the bird, the drop, the kaleidoscope and the garden. The previews are 1280 × 720. Play `out/score.wav` for the stereo soundtrack.

## Render the full film

Put FFmpeg and ffprobe on PATH or set `FFMPEG_PATH` and `FFPROBE_PATH` to the executables. Use a build with libx264, AAC and h264_metadata. Save any previous render outside `out/` before running again.

```powershell
npm run render
npm run check
```

[The renderer](src/render.cjs) draws 720 frames at 3840 × 2160 and 60 fps. [The tagging step](src/tag.cjs) sets BT.709 color metadata. [The checker](src/verify.cjs) inspects `out/The Glass Orchard.mp4`, measures loudness and writes contact sheets, a frame comparison and a mono listening copy to `out/`.

The [download](the-glass-orchard.mp4) is a smaller 4K60 encode with the original stereo audio. Browser, GPU and encoder versions can affect the output.
