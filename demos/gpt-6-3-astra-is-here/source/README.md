# GPT-6.3 Astra is here — v3 (photographic rebuild)

27.000 s, 1920x1080, 60 fps (1620 frames), SFX-only audio. Deterministic: `render_frame(f)` in `render.py` is a pure function of the
frame index (seeded PRNG, `SEED=63`, no clock, no unseeded randomness; physics is precomputed once at a fixed 240 Hz step).
All art is procedural except the 8 attached NASA/ESA/CSA/STScI/JPL photographs (loaded only from local files).

## Host choice
The kit was expected to contain `teaser-source/` (WebGL2) and `v2-source/`; only the v2 source was attached. On the render machine
(2 CPU cores, no GPU) WebGL would run in software, so v3 is a CPU renderer: Python + OpenCV for compositing, a small C core (`fx.c`)
for the hot loops (bilinear/gaussian point splats, coverage-AA discs, sprites, dot physics), PIL/FreeType for type.
The v2 workflow is kept: `drive.cjs` (same flags: `--from/--to`, `--stills`, `--time`, `--hits`), `rawseg.sh`, `encseg.sh`, `sfx.py`.
The teaser worlds (starfield + violet nebula + light streak, 160k-particle spiral galaxy, planet limb with atmosphere, bloom, streaks, grain)
are rebuilt procedurally in `render.py`. Constants (W, H, FPS, NAME, VERSION, ...) are at the top of `render.py`.

## Files
| file | role |
|---|---|
| `render.py` | constants, beat grid, 7 scene generators (DEEP, GALAXY, LIMB, PHOTO, ORBIT, DOTS-LABELS, POINT-WHITE), shared dot physics, type, post stack, `build_hits()`, CLI |
| `fx.c` | C core (built to `fx.so` automatically by `rawseg.sh`: `gcc -O3 -march=native -ffast-math -shared -fPIC fx.c -o fx.so -lm`) |
| `drive.cjs` | CLI front-end: `--from/--to` (one segment per range), `--stills`, `--time`, `--hits`, `--prep` |
| `rawseg.sh` | builds the asset cache once, then renders segments with two workers into `segs/seg_FROM_TO.mkv` (MJPEG q2, 4:4:4) |
| `encseg.sh` | gap-checks and concatenates the segments, single libx264 encode, muxes `sfx.wav` |
| `sfx.py` | synthesizes `sfx.wav` (48 kHz stereo, exactly 27.000 s, true peak <= -14 dBFS) from `hits.json` |
| `hits.json` | beat grid, cuts, scripted events, rain impacts from the physics run (<= 3 per 40 ms) |

Requirements: Node 18+, Python 3 with numpy, scipy, opencv-python, Pillow; gcc; ffmpeg; font **Inter** (`/usr/share/fonts/opentype/inter/Inter-*.otf`,
falls back to DM Sans). Put the 8 photos in `photos/` under their original file names (see PHOTOS) or set `PHOTOS=/path`.

## Full build
```bash
./rawseg.sh                      # builds fx.so + assets/ cache, renders all 8 segments (2 workers)
node drive.cjs --hits hits.json  # beat grid + events + physics impacts
python3 sfx.py hits.json sfx.wav
./encseg.sh                      # -> gpt63_astra_is_here_1920x1080_60fps_sfx.mp4
```
`assets/` (graded photos, star layers, nebula, physics runs) is a cache: it is rebuilt automatically if deleted and is name-independent.

## RENAME (swap the name in minutes)
1. Edit the constants at the top of `render.py`: `NAME`, `VERSION`, `PRODUCT`, `TAIL`, `LABELS_A`, `LABELS_B`
   (the last character of `LABELS_B[1]` is drawn by the digit drum, which locks on `VERSION`'s last digit).
2. Re-render ONLY the name-bearing ranges (old overlapping segments are replaced automatically) and re-encode once:
```bash
./rawseg.sh 57:156 527:650 749:1045 1441:1620
node drive.cjs --hits hits.json && rm -f sfx.wav   # only needed if VERSION's last digit changed (drum ticks)
./encseg.sh
```
| frames `[from,to)` | seconds | content |
|---|---|---|
| 57–156 | 0.952–2.599 | H1 hook title, weight steps, implosion into the point |
| 527–650 | 8.776–10.835 | inhale into the NAME dot-matrix, H2 drop, solid title + TAIL |
| 749–1045 | 12.482–17.424 | DOTS-LABELS A and B, digit drum, H3 climax |
| 1441–1620 | 24.012–27.000 | H4 closing title, dust into the centre, loop back to frame 0 |

Everything else is name-independent and is reused from the existing `segs/`: the whole rain (6.305–8.776) uses a fixed count and seed, and dots
are coloured by their x-rank at 8.776; rank k is mapped to the k-th dot-matrix target sorted by x, so the same rain feeds any name
(targets: NAME's mask sampled on a jittered grid, pitch bisected until there are exactly 720 targets). Long names shrink to the 5 % safe margins.

## PHOTOS (which photo is used where)
| id | file | used |
|---|---|---|
| P1 Webb "Cosmic Cliffs" | `weic2205b.jpg` | 4.246–6.305 quiet awe shot (wide pan + push-in, flare at 5.893) |
| P2 Webb "Pillars of Creation" | `pillarsofcreation_composite.jpg` | barrage 11.247 |
| P3 Hubble "Sombrero" | `Hubble_Sombrero_Large_heic2506a.jpg` | barrage 11.658 |
| P4 Webb first deep field | `webb-first-deep-field.jpg` | barrage 12.070, collapses into the point |
| P5 ISS orbital sunrise | `ISS070-E-1178.jpg` | montage 19.895 (sun burst grows) |
| P6 Earth limb + crescent moon | **not attached** → nearest attached photo: `iss030e110900_lrg.jpg` (ISS Earth limb with aurora, station hardware cropped out of frame) | montage 21.542 |
| P7 ISS "Europe at Night" | `iss070e075895.jpg` (burned-in caption labels and N arrow removed by feathered patch transfer; nothing else changed) | montage 18.248 (twinkling city lights) |
| P8 Cassini backlit Saturn | `jpegPIA14934.width-1600.jpg` | barrage 10.835 |

Credits for the post text (not on screen): NASA, ESA, CSA, STScI, JPL-Caltech, Space Science Institute, ISS crew Earth observations.

## Technical notes
- **Antialiasing: analytic edges** (no 2x supersampling): exact-coverage discs (`splat_disc`), FreeType-AA glyphs blitted with bilinear warps,
  bilinear/gaussian point splats, `LINE_AA` ellipses; photos are pre-scaled to 1.25x cover size so every camera warp downsamples.
- **Motion blur:** temporal supersampling over a 180° shutter, sub-frames placed from the frame time forward (a cut never mixes two scenes):
  8 inside H1 57–156, H2 527–650, H3 922–1045, H4 1441–1608; 4 on the 6 frames after every cut, burst, collapse, snap, lock and bloom; 1 otherwise.
- **Photo treatment:** one grade for all photos (S-curve, saturation x1.1, shadows to ink-violet, highlights to warm white-gold, black lifted to #0B0A1F),
  push-in 1.00→1.15 with eased pan, 2.5D: stars separated by high-pass + threshold into their own layer; on top of the shared pan/zoom the star layer
  gets an orbit offset 1.5x as large as the base layer's and opposite in direction. 4-point twinkles on the 12 brightest stars, <= 260 dust glints.
- **Light:** bloom (threshold + 3 blur levels at quarter res, stronger pump on barrage cuts), soft highlight shoulder, 4-point spikes,
  anamorphic streaks; L3 hits: 2-frame flash (white 35 % dark / POINT BLUE 18 % light) and 1–2 px chromatic offset for 4 frames.
- **Finish:** grain re-seeded at 12 Hz (<= 1.2 %, none on white), vignette 6 % dark / 3.5 % white scenes, triangular ±1 LSB dither before 8-bit.
- **Beat pump:** 120 ms ease-out, +0.8 % (L2 x2, L3 x3) on every beat.
- **Physics:** 240 Hz, circle-circle collisions with a spatial hash, gravity 2400 px/s², restitution 0.45, floor = the LIMB circle
  (centre (960, 3090), R 2300 in world px) for the rain and the closing confetti, a flat floor for the white confetti.
- **Watermark:** `@dilemma017`, Inter Medium 19 px, 55 % opacity, colour from the luminance under it, every frame.
- **Loop:** from frame 1608 (26.800 s) the output is frame 0 itself; frames 1589–1607 blend the dust/limb into frame 0's scene.
- **Colour:** MJPEG intermediates are full-range BT.601; `encseg.sh` converts to limited-range BT.709 and tags bt709.
