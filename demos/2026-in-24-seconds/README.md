# 2026 in 24 Seconds

20 little films and games I made in December, in 24 seconds.

[![A blue sports car on a wet coastal road at sunset with 2026 written in the sky](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/2026-in-24-seconds/2026-in-24-seconds.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/2026-in-24-seconds/2026-in-24-seconds.mp4) · [Browse the edit](cut.py)

There isn't one big prompt for this. Every film and game in it has its own, and they're all here.

| Time | Film or game | Made with | Prompt |
| --- | --- | --- | --- |
| 0:00 | [Ten Years Per Hit](../ten-years-per-hit/) | Claude Opus 5.6 | [Read it](../ten-years-per-hit/prompt.txt) |
| 0:01 | [The Last String](../the-last-string/) | GPT 6.3 Astra | [Read it](../the-last-string/prompt.txt) |
| 0:03 | [Skywhale Crossing](../skywhale-crossing/) | GPT 6.3 Astra | [Read it](../skywhale-crossing/prompt.txt) |
| 0:04 | [The Updraft](../the-updraft/) | GPT 6.3 Astra | [Read it](../the-updraft/prompt.txt) |
| 0:05 | [Cathedral of Tides](../cathedral-of-tides/) | GPT 6.3 Astra | [Read it](../cathedral-of-tides/prompt.txt) |
| 0:07 | [Pencil from the Sky](../pencil-from-the-sky/) | Claude Opus 5.6 | [Read it](../pencil-from-the-sky/prompt.txt) |
| 0:08 | [The Rectangle Final](../the-rectangle-final/) | Claude Opus 5.6 | [Read it](../the-rectangle-final/prompt.txt) |
| 0:09 | [The Great Escape](../the-great-escape/) | GPT 6.3 Astra | [Read it](../the-great-escape/prompt.txt) |
| 0:10 | [Last Two Kings III](../last-two-kings-iii/) | GPT 6.3 Astra | [Read it](../last-two-kings-iii/prompt.txt) |
| 0:11 | [Stone Meadow](../stone-meadow/) | Claude Opus 5.6 | [Read it](../stone-meadow/prompt.txt) |
| 0:14 | [TankJolt](../tankjolt/) | GPT 6.3 Astra | [Read it](../tankjolt/prompt.txt) |
| 0:14 | [The Longest Second](../the-longest-second/) | GPT 6.3 Astra | [Read it](../the-longest-second/prompt.txt) |
| 0:15 | [The Folded Savannah](../the-folded-savannah/) | GPT 6.3 Astra | [Read it](../the-folded-savannah/prompt.txt) |
| 0:16 | [Ravine Express](../ravine-express/) | GPT 6.3 Astra | [Read it](../ravine-express/prompt.txt) |
| 0:17 | [Inkstorm](../inkstorm/) | GPT 6.3 Astra | [Read it](../inkstorm/prompt.txt) |
| 0:18 | [Blackwater Bloom](../blackwater-bloom/) | GPT 6.3 Astra | [Read it](../blackwater-bloom/prompt.txt) |
| 0:18 | [Redline Mirage](../redline-mirage/) | GPT 6.3 Astra | [Read it](../redline-mirage/prompt.txt) |
| 0:19 | [Gravity Ballet](../gravity-ballet/) | GPT 6.3 Astra | [Read it](../gravity-ballet/prompt.txt) |
| 0:20 | [The Last Umbrella](../the-last-umbrella/) | GPT 6.3 Astra | [Read it](../the-last-umbrella/prompt.txt) |
| 0:21 | [The 12 Days Machine · Day 12](../the-12-days-machine-day-12/) | GPT 6.3 Astra | [Read it](../the-12-days-machine-day-12/prompt.txt) |

The car from Ten Years Per Hit comes back at 0:21, and a moment later the year in the sky changes to 2027.

I edited the recap with Claude. The music is a generated instrumental, and the hits, swords, paws and explosions around it come from the original films. The original is 1920 × 1080 at 60 fps. The MP4 here is a smaller 1280 × 720 copy with the same sound.

## Cut it again

You need Python 3 and FFmpeg. [cut.py](cut.py) has every cut with its source frame. Thirteen of the videos are already in this repo. Save the other seven like this:

- [Skywhale Crossing](https://github.com/dilemma017/ai-demos/releases/download/skywhale-crossing/Skywhale-Crossing.mp4) as `clips/skywhale-crossing.mp4`
- [The Updraft](https://github.com/dilemma017/ai-demos/releases/download/the-updraft/The-Updraft.mp4) as `clips/the-updraft.mp4`
- [The Great Escape](https://github.com/dilemma017/ai-demos/releases/download/the-great-escape/The-Great-Escape.mp4) as `clips/the-great-escape.mp4`
- [The Longest Second](https://github.com/dilemma017/ai-demos/releases/download/the-longest-second/The-Longest-Second-4K60.mp4) as `clips/the-longest-second.mp4`
- [Ravine Express](https://github.com/dilemma017/ai-demos/releases/download/ravine-express/Ravine-Express-4K60.mp4) as `clips/ravine-express.mp4`
- [Blackwater Bloom](https://github.com/dilemma017/ai-demos/releases/download/blackwater-bloom/Blackwater-Bloom-4K60.mp4) as `clips/blackwater-bloom.mp4`
- [Redline Mirage](https://github.com/dilemma017/ai-demos/releases/download/redline-mirage/Redline-Mirage-4K60.mp4) as `clips/redline-mirage.mp4`

Then run `python cut.py` from this folder. It writes `rebuilt.mp4` with the soundtrack from the finished film.
