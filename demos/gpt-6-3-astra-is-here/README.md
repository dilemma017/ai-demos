# GPT-6.3 Astra Is Here

A 27-second fan film by @dilemma017 for the Astra announcement. A light streak crosses a violet nebula, the camera dives into a galaxy, and 720 falling dots gather into the title. Eight space photographs appear between the animated scenes. This is an independent fan production.

[Watch the posted cut on X](https://x.com/dilemma017/status/2131467235726180367) · [Download the film with sound effects](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/gpt-6-3-astra-is-here/astra-is-here.mp4) · [Original brief](original-prompt.txt) · [Photographic rebuild prompt](prompt.txt) · [Browse the renderer](source/)

![The opening title in a violet starfield](preview.jpg)

## Rebuild

The source archive is labeled v3. The downloadable 1080p60 film is the v3.1 export with synthesized effects. The music mix is available in the X post.

On Linux, install Node.js 18+, Python 3, GCC, FFmpeg and the Inter OpenType fonts. The renderer expects the Inter files under `/usr/share/fonts/opentype/inter/`. From this demo folder, run:

```bash
cd source
python3 -m pip install numpy scipy opencv-python Pillow
bash rawseg.sh
node drive.cjs --hits hits.json
python3 sfx.py hits.json sfx.wav
bash encseg.sh
```

The eight input images are in [source/photos](source/photos/). The [render notes](source/README.md) map each photograph to its shot and explain how to render selected frame ranges.

## Photography

- Webb's Cosmic Cliffs, Pillars of Creation and First Deep Field — NASA, ESA, CSA and STScI. [Cosmic Cliffs](https://esawebb.org/images/weic2205b/) · [First Deep Field](https://science.nasa.gov/asset/webb/webbs-first-deep-field-unveiled-nircam-image/)
- Sombrero Galaxy — ESA/Hubble & NASA, K. Noll. [Image and credit](https://esahubble.org/images/heic2506a/)
- Saturn, PIA14934 — NASA/JPL-Caltech/Space Science Institute. [A Splendor Seldom Seen](https://science.nasa.gov/resource/a-splendor-seldom-seen/)
- Earth from orbit — NASA, ISS crew Earth observations. Frames ISS070-E-1178, ISS030-E-110900 and ISS070-E-75895.
