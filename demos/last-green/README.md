# Last Green

A golf game with one hole, and the hole is on a tiny island in the ocean. You get one ball.

[Download the game (one HTML file, 3 MB)](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/last-green/last-green.html) · [Watch the gameplay](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/last-green/last-green.mp4) · [Read the prompt](prompt.txt) · [Browse the source](game/)

[![A golf ball on a grassy cliff with a tiny green island far out in the ocean](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/last-green/last-green.mp4)

I wanted a golf game with no second chances, so I asked GPT 6.3 Astra to make one. You stand on a cliff 60 meters up and the flag is 155 meters away across open water.

## Play

Download **last-green.html** and open it in a browser. It works offline and makes no network requests.

1. Hold the left mouse button or touch the screen. Move sideways to aim, into the wind.
2. Pull back to about 100%.
3. Swing forward through the starting point. The ball leaves as you cross it. If you let go earlier, the shot is cancelled.

Click, tap or press **R** to try again. The left and right arrows fine-tune your aim and **M** mutes the sound. Phones get lighter graphics. I haven't tried it on a real phone yet.

## Try this first

Look at the wind in the top right corner. Sometimes the best line points at empty water.

Landing on the island isn't enough either. The green slopes, and a slow ball can still roll off the edge.

## How it was made

GPT 6.3 Astra built and tested the game in 4 hours and 12 minutes, with 21 rounds of fixes. It uses Three.js for drawing. The swing, wind, spin, bounces and roll are its own code.

The video is real gameplay. The inputs were scripted and played back in the game under the normal rules. The music was generated separately and is only in the video.

## Source

The [game](game/) folder has the editable version. Open `game/index.html` with the files next to it. There is no build step. Three.js is included under the [MIT license](game/THREE-LICENSE.txt). The sky and rock textures are from [Poly Haven](https://polyhaven.com/license) (CC0) and the sound effects are edited CC0 recordings.
