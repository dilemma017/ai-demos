# Sixteen Swallows

Through the viewing hood, one brass swallow beats its wings. Pull back and you can see all sixteen birds fixed to a walnut turntable, each holding a different pose. I built this optical sculpture with GPT 6.2 Astra and Three.js.

[Download the interactive sculpture](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/sixteen-swallows/sixteen-swallows.zip) · [Watch the 22-second Gallery cut](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/sixteen-swallows/gallery.mp4) · [Read the original prompt](prompt.txt)

![One brass swallow in the viewing hood and the ring of individual birds behind it](preview.jpg)

## Try the sculpture

Extract the ZIP and open **index.html** in a browser with WebGL enabled. Three.js and its [license](core/THREE-LICENSE.txt) are included for offline use. Drag the wooden crank with a mouse or finger, choose **Look through hood** to see a single wingbeat, or choose **Play film** for the animated camera sequence. The MP4 includes the recorded crank motion, score and mechanical sounds.

## Film sources

The [film directory](film/) contains the recorded crank motion, camera capture, sound generators, final AAC soundtrack and export script. The camera and sculpture code used by the interactive exhibit is included alongside [index.html](index.html).

To render the Gallery cut on Windows, install Node.js, Chrome Headless Shell and FFmpeg with libx264 and drawtext. Make Segoe UI Regular and Bold available in the Windows Fonts directory. Set CHROME_BIN and FFMPEG_BIN to the full executable paths, then run these commands from the film directory.

~~~sh
node capture.mjs render --gpu
node encode.mjs
~~~

The output is **gallery-rebuilt.mp4**. To synthesize the audio separately, run **node bearing.mjs** followed by **node music.mjs**. This writes the score, mechanical effects, stereo mix and **rebuilt-soundtrack.m4a**. The video encoder uses the included **soundtrack.m4a** by default.

The header reports an estimated $8.98, 23m 58s and five revisions for the original two cuts. Later Gallery edits are outside that estimate.
