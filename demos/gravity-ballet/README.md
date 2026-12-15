# Gravity Ballet

[Watch the 12-second film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/gravity-ballet/gravity-ballet.mp4) · [Read the prompt in English and Hungarian](prompt.txt) · [Browse the source](src/)

[![A ballerina turns on pointe in a dress made of red ribbons](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/gravity-ballet/gravity-ballet.mp4)

I made this short with GPT 6.3 Astra. When the dancer jumps, her skirt lifts two rings of theatre boxes into the air. After she lands, the same hundred ribbons open into twenty petals.

## How it works

- [Ballet.cs](src/Ballet.cs) animates the figure, projects the geometry and rasterizes triangles on the CPU.
- [Silk.cs](src/Silk.cs) gives the ribbons a delayed response to the dancer's movement. Groups of five form each petal. Knee collisions are approximate, and the ribbons can intersect.
- [Stage.cs](src/Stage.cs) draws the distant auditorium as a rotating backdrop and builds the rising balconies in 3D.
- [Score.cjs](src/Score.cjs) synthesizes the music, silk and footfalls in stereo. The leap starts around 3.58 seconds and the landing is at 6.56 seconds.
- [Film.cs](src/Film.cs) sends 720 frames directly to FFmpeg at 3840 × 2160 and 60 fps.

## Run locally

Use 64-bit Windows with PowerShell 7 and the .NET Framework 4.x C# compiler. For the score and film, put Node.js and FFmpeg with libx264 and AAC on PATH. The file check uses ffprobe. No npm packages or external artwork are needed.

Run these commands from this folder. Each mode can run independently.

```powershell
.\Rebuild.ps1 -Mode Preview
.\Rebuild.ps1 -Mode Score
.\Rebuild.ps1 -Mode Film
.\Rebuild.ps1 -Mode Check
```

Preview renders eight small PNGs. Score writes `out/music.wav`. Film builds the score and renders `out/Gravity-Ballet.mp4` from scratch. Allow time for the CPU render. Check inspects the original distributed MP4 and prints its SHA-256 digest.

The included film is the original 4K60 export. For this release the build script uses relative paths, and FFmpeg writes the BT.709 tags during encoding. Rebuilt files may differ across tool versions.

`gravity-ballet.mp4` SHA-256

`c55fb32b0ae72746b2b32fbfd25aaecdfdf4d9433feecf83bb818277753987bd`
