# Gift Shake

Can you tell what's inside a Christmas present by shaking it? I asked Claude Opus 5.6 to build a machine that tries. It got socks right 200 out of 200 times. With one jingle bell in the box, it got 0.

[Watch the film (22 seconds, 1080p60, 74 MB)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/gift-shake/gift-shake.mp4) · [Original prompt](prompt.txt)

![A machine in a Santa hat shakes a wrapped present under Christmas lights](preview.jpg)

## Results

Each present was tested on 200 simulated shakes the machine had never seen. It was not told how heavy the box was.

| Present | Right guesses out of 200 | Usually mistaken for |
|---|---|---|
| Socks | 200 | |
| Toy bricks | 199 | puzzle |
| Chocolates | 198 | book, puzzle |
| Puzzle | 197 | chocolates |
| Headphones | 157 | book |
| Book | 128 | headphones |
| Candle | 106 | mug |
| Mug | 104 | candle |

Then it tested ways to hide the socks:

| Added to the socks | Still recognized out of 200 |
|---|---|
| More socks | 200 |
| Tissue paper | 199 |
| One loose toy brick | 5 |
| A second box | 1 |
| One jingle bell | 0 |

This is a simulation with estimated weights and materials, so your own presents may behave differently.

## How it was made

Claude wrote a rigid-body simulation in C, trained a small classifier on the shakes, and rendered the film with its own ray tracer built on Embree and Open Image Denoise. The whole thing took about 3 hours. The rattles are recorded samples, timed to the impacts in the simulation.

The source files are not in this folder yet.
