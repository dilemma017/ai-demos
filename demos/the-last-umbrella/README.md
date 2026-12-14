# The Last Umbrella

[![A butterfly formed by hundreds of yellow and orange umbrellas on a rainy street](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-last-umbrella/the-last-umbrella.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/the-last-umbrella/the-last-umbrella.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/) · [Explore all 571 handoffs](contacts.csv)

I made this 14-second animation with GPT 6.3 Astra in Codex. One yellow umbrella passes its color to the next. As the camera pulls back, 572 of the 870 pedestrians form a butterfly.

## Follow one umbrella

Open [contacts.csv](contacts.csv) and find receiver 5. It picks up color from umbrella 0 at frame 55, about 0.92 seconds in. To trace any other umbrella back to the first one, look up its source in the receiver column and repeat until you reach 0. The rows are sorted by receiver ID. Divide the frame number by 60 to get the time in seconds.

[Motion.cs](src/Motion.cs) starts with the butterfly and works backwards to find the walkers’ starting positions. It estimates contact from the distance between umbrella centers and the sum of their radii, with a small tolerance. The painted edges can have tiny gaps or overlaps. The CSV also records the palette index, horizontal position, distance and combined radii. [The score](src/score.cjs) uses the timing and position of selected handoffs to place chimes in the rain.

## Try it locally

Use Windows x64, the .NET Framework 4.x C# compiler, and Node.js (tested with 24). Download this folder and open PowerShell here. No npm dependencies are needed. Set CSC_PATH if your compiler is outside the standard Windows Framework64 folder.

```powershell
node src/test.cjs 1280 546
node src/score.cjs
```

Open `out/still-546.png` to see the butterfly at 9.1 seconds. These commands also build the renderer, regenerate `out/contacts.csv` and synthesize the stereo track in `out/score.f32`.

For the full film, put FFmpeg with libx264 and AAC plus ffprobe on PATH, or set FFMPEG_PATH and FFPROBE_PATH to the full executable paths. The verification script also needs the libmp3lame encoder for a listening sample.

```powershell
node src/render.cjs
node src/verify.cjs
```

The renderer writes `out/The Last Umbrella.mp4` at 3840 × 2160 and 60 fps. It checks BT.709 color tags and refuses to overwrite a previous render. Verification decodes the film, checks the handoff chain and writes measurements, a contact sheet, a detail crop and a mono audio sample to `out/`.

The download above is a smaller 4K60 encode with the original stereo audio. The source keeps the original render settings and uses portable paths. Encoder versions can affect the result.
