# 20 · The old mine puzzle, but you have to walk

First read `claude/00-audio-kit.md` in this project and start its setup in the background.

Build a browser game: the puzzle that came with every old computer, at full size, in first person. A misty green meadow at sunrise, a field of large stone slabs, numbers carved into the stone. You are standing on it. Every guess is now a step.

**The feeling:** the rules are known, so nobody needs a tutorial. What is new is your own foot. Standing in front of a slab and thinking for ten seconds must be exciting.

## Rules of play
- The field is a grid of slabs, about 2 m each. You start on the near side, a stone gate with warm light stands on the far side. Reach it.
- You can only step onto a neighbouring slab, diagonals included. Hold to lift your foot over a slab, release forward to step, pull back to change your mind. This hesitation is the heart of the game, so make it feel perfect.
- A safe slab sinks a little under your weight, turns over and shows its number: how many of the eight neighbours are mined. A slab with zero opens its neighbours in a wave of turning stone that runs away through the mist.
- You can plant a small flag on a slab you do not trust. You cannot step on a flagged slab.
- **Never unfair:** every field is checked by a solver, so it can always be crossed by logic alone, without guessing. The first step is always safe.
- **A wrong step:** a click under your foot. One full second of silence in which you know it. Then the ground throws you high into the air, spinning, with earth and grass, no blood, no injury. From up there you see the whole field from above, and for the first time all the mines are visible. You see exactly what you got wrong. You land in soft mud at the start. New try within three seconds.
- Three fields: 7×9, 9×13 and 11×17, each with a new place in the meadow and denser mist. Best time and number of flights are remembered on this device.

## The sheep
One sheep lives on the field. It walks wherever it likes, stops to graze, and nothing ever happens to it. It only ever stands on safe slabs, so a clever player learns to watch it. Never explain this. It looks at you while you think.
It needs believable wool, weight and legs. If it looks cheap, keep it further away in the mist and fix it before adding any other feature.

## Look
- A photograph of a real meadow at sunrise: low sun through mist, wet grass, dew, spider webs, old stone with moss, worn carved numbers. Compare with real landscape photographs, not with browser demos.
- Your own boots are visible when you look down. The foot you lift casts a shadow on the next slab.
- The numbers are readable at a glance, also on a phone. Carved, with a slight trace of old paint in a different colour for each number.
- No war, no soldiers, no weapons, no warning signs with skulls. It is an old, strange garden.
- Almost no interface: a small flag counter and nothing else. Do not write the name of the old game anywhere in the picture or the page.

## Sound
Very quiet, so every step counts: wet grass, birds, far wind, your own breath only when you lift the foot. Stone grinds when a slab turns. The wave of opening slabs runs away from you like dominoes. The click is tiny and terrible. In the page embed only `cc0_` files and VSCO samples. The film may use the whole kit. If a sound is missing, leave the moment quiet and say so. If no fitting sheep recording exists, the sheep stays silent.

## The film, 28–35 seconds, recorded from the real game
1. **0–3 s.** Looking across the bright, misty field from eye height, numbers in the stone, our own boots at the lower edge. Anyone who used an old computer understands it in one second. The first step is already happening: the slab turns, a 1.
2. **3–10 s.** A zero. The wave of turning slabs runs across half the field. Beautiful.
3. **10–18 s.** A hard spot. 2, 3, 2. The foot goes out over one slab, hovers, goes back. Over the other one. Back. A flag is planted. Total silence.
4. **18–22 s.** We decide. The foot comes down. The slab holds. Breath out.
5. **22–28 s.** The sheep walks past us, straight across the whole unopened field, one slab after the other, and out through the gate. It stops and looks back.
6. **28–33 s.** We follow with one confident step. *Click.* One second of silence, looking down at our boot. Then we fly, and the whole board lies below us with every mine visible. The sheep looks up. Cut.

## Technique
- One self-contained HTML file, no network requests, no login. Smooth at 1080p60 on an RTX 4060, with a lighter setting for phones and laptops chosen automatically. Mouse and keyboard, and touch.
- You have 2 CPU cores and no GPU. Record the film from the real game, deterministically, frame by frame, with scripted inputs under its normal rules. Test a few frames first and choose a technique for grass and mist that finishes in reasonable time. Say honestly that frame rates were not measured on a real graphics card.
- Use procedural materials or CC0 textures only. You may download these and open-source packages without asking me.
- Test the solver on at least 1000 fields of each size, and play all three fields through with scripted runs, including flags, a wrong step, restart and touch.

## Order of work
1. Grey boxes: the three fields, the hovering foot, the click, the flight. It has to be exciting with ugly graphics. **Do not make anything beautiful before that.** If it is not exciting, change the design and tell me what you changed.
2. One finished still of the first film frame. Fix it until it could pass as a photograph for a moment.
3. Send me the grey-box version as a playable HTML and the still, then continue without waiting. If I answer, my remarks come first.
4. The sheep, the full look, sound, the film, one contact sheet, only the necessary fixes.

## The bar
This is a portfolio piece. Somebody who hires people to make AI games should want to send the link to a colleague. One idea, finished, beats many features.

## Delivery
- The game as one HTML file.
- The film as MP4: 1920x1080, 60 fps, H.264 with AAC 192k, under 95 MB, about -30 LUFS, peak below -7 dBTP. The first 2 seconds are bright, sharp and readable in every frame, because X takes the cover from there.
- A 1920x1080 PNG cover: the boot hovering over a slab, with the sheep watching.
- A zip under 100 MB with all of the above, the source, this prompt and a short `REPORT.txt`, without raw sound files, personal names or local paths.

**Cut list if time runs out, in this order:** the third field, spider webs, best times. Never cut: the hovering foot, the wave, the second of silence, the flight over the board, the sheep.

## Working rules
- Talk to me in Hungarian, briefly. Work alone, without extra agents. Start right away and do not wait for approvals.
- If you are not Claude Opus 5.6, stop and ask me to switch the model.
- Keep a short `PROGRESS.md`. If the work stops at a usage limit, I will write "folytasd". Then go on from there without starting over.
- Verify with one contact sheet of key frames instead of separate screenshots. For later fixes, edit only the affected parts and render only the changed frames again.
- No model names on screen. Do not publish or upload anything. Do not change project files.
- At the end report: what is good, what is still weak, total time from first build to last fix, number of fix rounds, and the estimated API cost in USD only if real token usage is visible. Otherwise UNKNOWN. Never guess.
