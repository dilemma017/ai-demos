# Cathedral of Tides

[![A manta ray gliding past the rose window of a submerged cathedral](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/cathedral-of-tides/cathedral-of-tides.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/cathedral-of-tides/cathedral-of-tides.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/)

I made this 14-second film with GPT 6.3 Astra in Codex. Follow the stained glass as the camera turns under the manta ray. Around seven seconds in, the window pattern slides across its belly.

## Where did 21 fish go?

[The scene](src/ocean.js) starts with 394 fish. Before drawing the first frame, `window.audit` checks their paths against the moving camera at all 840 frame times. It excludes any fish that comes too close in front of the lens. That leaves 373 fish in the shot.

The same file draws the rose window on a canvas and uses that texture in a Three.js shader. The pattern is projected in world space, so the manta swims through it. [The soundtrack](src/score.cjs) mixes sustained chords with bell tones, filtered noise and two bursts of bubbles. JavaScript synthesizes the whole track.

## Try it locally

I used Windows, Node.js 24 and Google Chrome with WebGL 2. Download this folder, open PowerShell here and run the following commands. If Chrome is installed outside its default Windows location, set `CHROME_PATH` to the executable first.

```powershell
npm install
npm run preview
npm run score
```

Open `out/p222.jpg`, `out/p399.jpg`, `out/p480.jpg` and `out/p762.jpg` to follow the camera through the cathedral. The previews are 1280 × 720. Play `out/score.wav` for the stereo soundtrack.

## Render and check the full film

The original 4K renderer requires an NVIDIA GPU with NVENC and FFmpeg with `h264_nvenc`, `h264_metadata` and AAC support. The checker uses ffprobe and an MP3 encoder. Put FFmpeg and ffprobe on PATH or set `FFMPEG_PATH` and `FFPROBE_PATH` to their full executable paths.

```powershell
npm run render
npm run check
```

[The renderer](src/render.cjs) draws 840 frames at 3840 × 2160. [The final step](src/colour.cjs) sets the BT.709 color tags without re-encoding. Use `out/Cathedral-of-Tides-4K60.mp4` as the finished file. Move both MP4s out of `out/` before rendering again.

[The checker](src/check.cjs) verifies timing, counts distinct downsampled frames and measures loudness. It writes `out/verification.json`, two contact sheets and a mono listening copy. The [GitHub download](cathedral-of-tides.mp4) is a smaller 4K60 encode with the original stereo audio. Browser, GPU and encoder versions can affect the rendered output.
