# Midnight around the Earth

New Year's Eve seen from space. 7,308 places light up, each one at its own real midnight.

[![Fireworks over Sydney Harbour at midnight with the bridge and the opera house reflected in the water](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/midnight-around-the-earth/midnight-around-the-earth.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/midnight-around-the-earth/midnight-around-the-earth.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/) · [See the time check](src/check/data-check.md)

I made this 32-second film with Claude Opus 5.6 in about 98 minutes. It starts on Kiritimati, dives into Sydney, Istanbul, New York and Hawaii, and follows midnight west until the last islands get it too. There are 37 different midnights in it, including the odd ones in Nepal and on the Chatham Islands, where clocks run at 45 minutes past.

The original is 1920 × 1080 at 60 fps. The MP4 here is a smaller 1280 × 720 copy with the same sound.

## What's real

- Every midnight, from the IANA time zone database
- City positions and populations, coastlines, main roads and the brightness of the city lights
- The positions of the Sun, the Moon and the stars
- The buildings of Lower Manhattan

The fireworks are much bigger than they would look from orbit. The clouds, small streets, boats, landmarks and most other buildings are simplified or made up.

[data-check.md](src/check/data-check.md) compares 23 places with their expected time zones, and [cities.csv](src/check/cities.csv) lists all 7,308 with their midnight in UTC and in the film.

## How it was made

Claude wrote its own renderer in C++ for this, [render.cpp](src/render.cpp), because it only had two CPU cores and no GPU. [cities.py](src/cities.py) works out the midnights, [scene.py](src/scene.py) plans the camera and the fireworks, and [audio.py](src/audio.py) puts the music and the bangs together from recorded samples.

## Rebuild it

You need Linux, Python 3, g++ and FFmpeg. Run everything from `src/`.

1. Run `bash setup-audio.sh "$PWD/audio-kit"` to get the recorded sounds. They are not included here.
2. Put these into `data/`:
   - Natural Earth GeoJSON from `nvkelso/natural-earth-vector`: populated places (simple), 10m land, minor islands, lakes, roads, urban areas and time zones
   - `earth-night.jpg`, `earth-blue-marble.jpg` and `clouds.png` from `vasturiano/three-globe`
   - `stars.6.json` from `ofrohn/d3-celestial`
   - `examples/trips/buildings.json` from `visgl/deck.gl-data`, saved as `dg_2103.json`
   - the `gshhs_f` and `gshhsmeta_f` files from the PyPI package `basemap-data-hires`, in `data/gsh/`
3. Then run

```sh
pip install numpy scipy opencv-python-headless pillow cairocffi soundfile shapely ephem timezonefinder
mkdir -p bin out
python3 cities.py
python3 prep_global.py
python3 wave.py
for c in sydney istanbul newyork hawaii; do python3 prep_city.py $c; done
python3 scene.py
python3 text.py
python3 check_data.py
g++ -O3 -march=native -ffast-math render.cpp -o render
python3 full.py final 2
python3 audio.py
ffmpeg -i final/video.mp4 -i out/sound.wav -c:v copy -c:a aac -b:a 192k midnight.mp4
```

For this release I translated the time check into English. The film was not rendered again from this folder.
