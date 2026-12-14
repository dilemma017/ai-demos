# Foxfire

[![An orange fox and its reflection as it jumps over a forest stream](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/foxfire/foxfire.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/foxfire/foxfire.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/) · [View the post on X](https://x.com/dilemma017/status/2132441947944239473)

I made this 14.5-second film with GPT 6.3 Astra in Codex. I wanted it to look like a painting come to life. The fox leaves red spider lilies in its tracks as it runs through a bamboo forest.

## How the paws make sound

[The timing code](src/timing.js) tracks when and where each paw lands. [The forest](src/forest.js) uses those moments to light up the flowers. [The score](src/score.cjs) uses the same moments to play a short thump and a rustle. The footsteps fall silent while the fox is in the air, from 3.65 to 6.55 seconds.

At 5.1 seconds, look at the reflection under the fox. The renderer copies the scene above the water and draws it upside down in thin horizontal strips. Shifting each strip sideways by a different amount makes the reflection ripple.

## Try it locally

Download this folder and open a terminal here. I used Node.js 24, npm and Chrome Headless Shell on Windows. Set CHROME_PATH to your Chrome or Chrome Headless Shell executable. Here is a PowerShell example.

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm install
npm run still
npm run score
```

Open `out/proof235.jpg` for a 4K frame just after takeoff and `out/score.wav` for the full stereo soundtrack. JavaScript draws the frames on a Canvas and synthesizes the music and effects without external artwork or audio samples.

To render all 870 frames, put FFmpeg with libx264 and AAC plus ffprobe on PATH, or set FFMPEG_PATH and FFPROBE_PATH to the executable paths. The browser sends the frames to Node over a local WebSocket.

```powershell
npm run render
npm run verify
```

The renderer writes `out/Foxfire.mp4` at 3840 × 2160 and 60 fps. It refuses to overwrite an existing movie. Verification decodes the video, checks frame uniqueness at 480 × 270, compares the audio to the generated WAV and measures loudness. Look in `out/` for three contact sheets, a mono listening copy and `verification.json`.

The [download](foxfire.mp4) is a smaller 4K60 encode with the original stereo audio. The code keeps the original render settings and uses portable paths. Browser and encoder versions can affect the output.
