# Inkstorm

[![A white-maned ink dragon rising above black waves in front of a red sun](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/inkstorm/inkstorm.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/inkstorm/inkstorm.mp4) · [Read the production prompt](prompt.txt) · [Browse the source](src/) · [View the post on X](https://x.com/dilemma017/status/2132176762117480581)

I made this 12-second ink animation with GPT 6.3 Astra in Codex. The dragon comes in three times in the score. Its first growl starts at 2.13 seconds, just one hundredth of a second after a plucked string.

The [animation](src/ink.js) draws the dragon around a curved spine. Drawing part of its body behind the rocks and part in front lets it coil around the peaks. The [soundtrack](src/score.cjs) generates the dragon’s voice, the instruments and the sea in JavaScript. The growl and flute share controls for timing, volume and stereo position.

## Try it locally

Download this folder and open a terminal here. Use Node.js 22 or newer and Chrome or Chrome Headless Shell. Set `CHROME_PATH` to the browser executable. For sound and video, put FFmpeg with libx264 and AAC plus ffprobe on PATH, or set `FFMPEG_PATH` and `FFPROBE_PATH` to the executables.

```sh
npm install
npm run still
```

Open `out/test-7.68.jpg` to see the dragon against the sun. For the full film, run these commands in order.

```sh
npm run music
npm run render
npm run tag
npm run check
```

The renderer writes 720 frames at 3840 × 2160 and 60 fps to `out/Inkstorm.mp4`. It refuses to overwrite an existing render. The tag step checks BT.709 color information and fixes it if needed. The check step decodes the film and writes contact sheets, a mono audio preview and `out/verification.json`.

The download here is a smaller 4K60 encode with the original stereo audio. The scripts use the original render settings, with portable paths and a separate output directory. Browser and encoder versions can affect the result.
