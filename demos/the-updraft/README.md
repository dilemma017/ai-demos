# The Updraft

[Download the original 4K60 film](https://github.com/dilemma017/ai-demos/releases/download/the-updraft/The-Updraft.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![The beam of a red and white lighthouse shines through the crest of a curling turquoise wave](preview.jpg)](https://github.com/dilemma017/ai-demos/releases/download/the-updraft/The-Updraft.mp4)

I asked GPT 6.3 Astra to draw a wave big enough to swallow an island. Follow the white foam at the tip of the wave around 0:05. The first few gulls take off there. The lighthouse keeps turning its beam through the flock.

## Inside the film

- [Film.cs](src/Film.cs) draws the sky, water, island and lighthouse on the CPU using C# and GDI+. Each bird begins its flight at a different point along the breaking crest. The birds pass in front of and behind the tower as the sun rises.
- [score.cjs](src/score.cjs) synthesizes wind, surf, wingbeats, bird calls and music at 48 kHz in stereo. There are no external images or audio samples.
- [run.ps1](src/run.ps1) compiles the scene and sends frames to FFmpeg. [colour.ps1](src/colour.ps1) sets the BT.709 tags without re-encoding.
- [check.ps1](src/check.ps1) checks the streams and timing, compares downsampled frames and writes a contact sheet, detail views, loudness measurements and a mono listening copy.

## Run locally on Windows

Use PowerShell 7.7, Node.js 24 and FFmpeg with libx264 and libmp3lame. The original build used FFmpeg 9.0.2. Put ffmpeg.exe and ffprobe.exe on PATH. No npm packages are needed.

From this folder, generate the score and six stills with

```powershell
node ./src/score.cjs
pwsh -NoProfile -File ./src/run.ps1 test '0,1.8,5.8,7.3,8.85,10.5' 1280
```

For the full film, generate the score first, then run

```powershell
pwsh -NoProfile -File ./src/run.ps1 film
pwsh -NoProfile -File ./src/check.ps1
```

The renderer writes `src/The-Updraft.mp4` and refuses to overwrite a finished film. To check the download without rendering it, place the downloaded MP4 in `src/` under that name and run just the check command. The checker replaces earlier reports in that folder. Graphics libraries and encoder versions can affect output bytes.

## Original export

3840 × 2160 at 60 fps · 720 frames · 12 seconds · H.264 BT.709 · stereo AAC · 132,394,274 bytes

SHA-256 `29156d5b86469834f12fc0dcd90eca17d9c6010350a5806c9a5b798a684ebe4b`
