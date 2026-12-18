# Christmas Revolver

[![A Santa hat and a string of lights on a red and green revolver skin](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/christmas-revolver/christmas-revolver.mp4)

[Watch the 16.5-second video](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/christmas-revolver/christmas-revolver.mp4) · [Read the original prompt and three revisions](prompt.txt) · [Explore the Three.js scene](src/scene3.js)

I made this Christmas skin with Claude Opus 5.5. The camera moves in close to the hat about six seconds into the video. Look for the white pom-pom swinging as the model turns.

## Watch the original animation

Download [index.html](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/christmas-revolver/index.html) and open it locally in a WebGL 2 browser. The file contains the whole 18-second silent loop, including [Three.js r170](THREE-LICENSE.txt). The snow, lights, hat and model are generated in code.

## Make the video cut

The [MP4](christmas-revolver.mp4) opens on the finished skin, then wipes from a plain gray model to the Christmas colors. It uses 495 frames at 1920 × 1080 and 30 fps. I retimed the music box and bells to fit the shorter edit.

For the editable scene, use [scene3.js](src/scene3.js). The [original v5 archive](original-v5.zip) preserves the earlier build and revision scripts. The steps below use the portable scripts in this folder.

1. With Node.js 22 or newer, run `npm install` and `npm run build` here. Open `rebuilt.html` to see your changes.
2. Set `CHROME_PATH` to your Chrome executable. Run `node edit/capture.cjs --test` for six sample frames in memory. Add `--rebuilt` to use your own build.
3. Run `node edit/capture.cjs` to capture the original scene or `node edit/capture.cjs --rebuilt` for your build. Start with empty frame folders. The capture script keeps the snowy background visible during the plain pass.
4. With Python 3, NumPy, Pillow and FFmpeg on your PATH, run `python edit/music.py` and then `python edit/assemble.py`. The output is `edit/recreated.mp4`. Chrome, GPU and encoder versions can affect the result.
