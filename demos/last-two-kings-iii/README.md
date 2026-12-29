# Last Two Kings III

Both players agree to a draw. The two kings have other plans.

[![The two kings cross swords](preview.png)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/last-two-kings-iii/last-two-kings-iii.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/last-two-kings-iii/last-two-kings-iii.mp4) · [Production prompt](prompt.txt) · [Python source](src/) · [Cue sheet](audio/beats.tsv)

I made this third cut with GPT 6.3 Astra. It builds on two earlier versions. The prompt describes the direction for this cut. The scene, timing changes and finishing work are in the code.

## How the fight works

The kings catch themselves on their swords a quarter of a second in. Watch the black king's base at 11 seconds. The same move comes back with a different purpose.

The film runs for 26 seconds at 1920 × 1080 and 60 fps. Blender builds the pieces, board, hands, case, materials and camera from Python. [Motion](src/motion.py) and the score share a [timeline](audio/beats.json). Each frame corresponds to 800 stereo sample pairs at 48 kHz. The [contact log](checks/contacts.csv) covers 21 points of contact, and the [sound checks](checks/beat-check.csv) cover 44 accents in the final mix.

## Render a frame

Run these commands from this folder. Use Blender 4.1 on your PATH, or replace blender with its executable path. The scene uses Blender's bundled Python. A separate Python 3 environment with NumPy and Pillow is needed for the finishing pass. The preview below uses the CPU and a small sample count.

~~~sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P src/take.py -- demo 165 --fine --device CPU --denoise-cpu --width 640 --samples 4 --depth
python src/finish.py demo demo-print 165
~~~

Open work/demo-print/0165.bmp. Frame 165 is the first sword clash. You can also try 15, 750 or 1140. Choose a new output folder when changing render settings because the scripts skip completed frames.

## Render the sequence

The production render used Cycles with OptiX, motion blur and OpenImageDenoise. Allow tens of GB for the intermediate images. For a CPU render replace --device OPTIX with --device CPU --denoise-cpu. Use FFmpeg with libx264 to combine your images with the soundtrack in the included MP4.

~~~sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P src/take.py -- full 0-1559 --fine --device OPTIX --width 1920 --samples 44 --bounce 3 --threshold .039 --prefilter ACCURATE --denoise OPENIMAGEDENOISE --shutter .325 --depth
python src/finish.py full full-print 0-1559
ffmpeg -framerate 60 -start_number 0 -i work/full-print/%04d.bmp -i last-two-kings-iii.mp4 -map 0:v:0 -map 1:a:0 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset slow -crf 15 -c:a copy -t 26 -movflags +faststart rebuilt.mp4
~~~

These commands give a standalone rebuild. The original ran in six sections and reused test frames. Different devices, denoisers and encoding settings can change the result. The preview image uses a separate camera framing for the same clash.

## Sound

The finished soundtrack is in the MP4. To explore the original score and mix, see [score.py](src/score.py), [mix.py](src/mix.py), [punch.py](src/punch.py) and [pausemix.py](src/pausemix.py). The last stage protects the silence from 19.00 to 19.92 seconds.

Rebuilding the audio separately requires the original VSCO 2 Community Edition instrument recordings and [these Mixkit effects](audio/effects.txt). The raw sample libraries are external. Set KINGS_SOUNDS to a folder containing VSCO-2-CE and SFX-Mixkit-CC0 with the expected sample layout, or put those folders under sounds/. With FFmpeg on PATH, run the following in a working copy. The score script regenerates the cue files.

~~~sh
python src/score.py
python src/mix.py 2
python src/punch.py
python src/pausemix.py
~~~

The release keeps the scene and animation code, replaces the studio sound path with an environment variable and uses the selected audio settings directly. Local queue scripts, intermediate renders and earlier cuts are omitted.
