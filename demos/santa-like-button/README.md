# Santa Works Behind the Like Button

This week, liking a post about Christmas on X makes a little reindeer pop out of the heart. I asked Claude Opus 5.6 to show who is holding it. Santa is stuck behind the wall with a cardboard reindeer on a stick, and every like drags him away from the presents. By the end he has delivered 0.

[Watch the film (13 seconds, 1080p, 13 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/santa-like-button/santa-like-button.mp4) · [Original prompt](prompt.txt) · [Source](src/)

![Santa with tired eyes looks out of a heart-shaped hole next to a cardboard reindeer](preview.jpg)

## How it was made

Claude wrote C++ and Python that build Santa, the reindeer and the whole room, then rendered the film with its own ray tracer. No AI video model and no downloaded 3D models were used. It took about an hour and a half on two CPU cores.

The film moves like stop motion, with 12 poses a second and nothing blended in between. The sound is mixed from recorded samples and timed to the animation.

The ray tracer started out in [Gift Shake](../gift-shake/).

## Source

- [anim.py](src/anim.py) has the whole performance, pose by pose.
- [models.h](src/models.h) and [mats.h](src/mats.h) have the puppets, the props and their materials.
- [film.cpp](src/film.cpp) and [core.h](src/core.h) have the ray tracer.
- [audio](src/audio/) has the sound mix. The recordings themselves are not included.

The [source notes](src/README.md) explain how to rebuild the film.

## Credits

The music is an original tune played on recorded instruments from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE). The effects use Mixkit and CC0 samples from [GFXER's sound library](https://github.com/GFXER/sfx-library).

This is a fan-made joke and is not connected to X.
