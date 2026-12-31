# 2026 in 35 Seconds

20 little films and games I made in December, in 35 seconds.

[![The number 2027 built out of film clips with fireworks behind it and the words thank you for being here](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/2026-in-35-seconds/2026-in-35-seconds.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/2026-in-35-seconds/2026-in-35-seconds.mp4) · [Browse the source](src/)

There isn't one big prompt for this. Every film and game in it has its own, and they're all here.

| Time | Film or game | Made with | Prompt |
| --- | --- | --- | --- |
| 0:00 | [Ten Years Per Hit](../ten-years-per-hit/) | Claude Opus 5.6 | [Read it](../ten-years-per-hit/prompt.txt) |
| 0:02 | [The Last String](../the-last-string/) | GPT 6.3 Astra | [Read it](../the-last-string/prompt.txt) |
| 0:03 | [Skywhale Crossing](../skywhale-crossing/) | GPT 6.3 Astra | [Read it](../skywhale-crossing/prompt.txt) |
| 0:05 | [The Updraft](../the-updraft/) | GPT 6.3 Astra | [Read it](../the-updraft/prompt.txt) |
| 0:06 | [Cathedral of Tides](../cathedral-of-tides/) | GPT 6.3 Astra | [Read it](../cathedral-of-tides/prompt.txt) |
| 0:08 | [Pencil from the Sky](../pencil-from-the-sky/) | Claude Opus 5.6 | [Read it](../pencil-from-the-sky/prompt.txt) |
| 0:09 | [The Rectangle Final](../the-rectangle-final/) | Claude Opus 5.6 | [Read it](../the-rectangle-final/prompt.txt) |
| 0:10 | [The Great Escape](../the-great-escape/) | GPT 6.3 Astra | [Read it](../the-great-escape/prompt.txt) |
| 0:11 | [Last Two Kings III](../last-two-kings-iii/) | GPT 6.3 Astra | [Read it](../last-two-kings-iii/prompt.txt) |
| 0:12 | [The Folded Savannah](../the-folded-savannah/) | GPT 6.3 Astra | [Read it](../the-folded-savannah/prompt.txt) |
| 0:13 | [Gravity Ballet](../gravity-ballet/) | GPT 6.3 Astra | [Read it](../gravity-ballet/prompt.txt) |
| 0:15 | [The Last Umbrella](../the-last-umbrella/) | GPT 6.3 Astra | [Read it](../the-last-umbrella/prompt.txt) |
| 0:17 | [Stone Meadow](../stone-meadow/) | Claude Opus 5.6 | [Read it](../stone-meadow/prompt.txt) |
| 0:20 | [TankJolt](../tankjolt/) | GPT 6.3 Astra | [Read it](../tankjolt/prompt.txt) |
| 0:21 | [The Longest Second](../the-longest-second/) | GPT 6.3 Astra | [Read it](../the-longest-second/prompt.txt) |
| 0:22 | [Ravine Express](../ravine-express/) | GPT 6.3 Astra | [Read it](../ravine-express/prompt.txt) |
| 0:23 | [Inkstorm](../inkstorm/) | GPT 6.3 Astra | [Read it](../inkstorm/prompt.txt) |
| 0:24 | [Blackwater Bloom](../blackwater-bloom/) | GPT 6.3 Astra | [Read it](../blackwater-bloom/prompt.txt) |
| 0:25 | [Redline Mirage](../redline-mirage/) | GPT 6.3 Astra | [Read it](../redline-mirage/prompt.txt) |
| 0:26 | [The 12 Days Machine · Day 12](../the-12-days-machine-day-12/) | GPT 6.3 Astra | [Read it](../the-12-days-machine-day-12/prompt.txt) |

At the end all 20 films build the year together, and the 6 turns over at midnight.

I made the recap with Claude. The camera flies through one sky from sunset to midnight, and the films hand over to each other. A sword cuts the chess scene in half, the mine blows its picture into pieces, and you leave the drift scene through the ring of fire. The fireworks come from [One More Look](../one-more-look/).

The music is a generated instrumental. Most of the hits come from the original films, and the whooshes and fireworks are recorded sounds. The original is 1920 × 1080 at 60 fps. The MP4 here is a smaller 1280 × 720 copy with the same sound.

## Render it again

[flight.py](src/flight.py) is the whole thing: the sky, the camera, the transitions and the number. It runs on a CPU, and the full film took about 35 minutes on two cores.

You need Python 3, FFmpeg and the Bold and Medium files of [Poppins](https://fonts.google.com/specimen/Poppins) in `src/fonts`. Thirteen of the videos are already in this repo. Save the other seven like this:

- [Skywhale Crossing](https://github.com/dilemma017/ai-demos/releases/download/skywhale-crossing/Skywhale-Crossing.mp4) as `src/clips/skywhale-crossing.mp4`
- [The Updraft](https://github.com/dilemma017/ai-demos/releases/download/the-updraft/The-Updraft.mp4) as `src/clips/the-updraft.mp4`
- [The Great Escape](https://github.com/dilemma017/ai-demos/releases/download/the-great-escape/The-Great-Escape.mp4) as `src/clips/the-great-escape.mp4`
- [The Longest Second](https://github.com/dilemma017/ai-demos/releases/download/the-longest-second/The-Longest-Second-4K60.mp4) as `src/clips/the-longest-second.mp4`
- [Ravine Express](https://github.com/dilemma017/ai-demos/releases/download/ravine-express/Ravine-Express-4K60.mp4) as `src/clips/ravine-express.mp4`
- [Blackwater Bloom](https://github.com/dilemma017/ai-demos/releases/download/blackwater-bloom/Blackwater-Bloom-4K60.mp4) as `src/clips/blackwater-bloom.mp4`
- [Redline Mirage](https://github.com/dilemma017/ai-demos/releases/download/redline-mirage/Redline-Mirage-4K60.mp4) as `src/clips/redline-mirage.mp4`

Then run

```sh
pip install numpy scipy pillow opencv-python-headless
cd src
python extract.py
python flight.py still 12.1
python flight.py film
```

`still` draws a single frame to `still.jpg`. `film` writes `rebuilt.mp4` with the soundtrack from the finished film.
