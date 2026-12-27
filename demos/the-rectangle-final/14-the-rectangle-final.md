# 14 · The oldest video game, played as a real tennis final

First read `claude/00-audio-kit.md` in this project and start its setup in the background.

Everybody knows the very first video game: two white rectangles, a square ball, a dotted line. Build it as if it were the biggest tennis final of the year, shown live on TV. A packed stadium, real sunlight, slow-motion replays, unbearable tension. And the two athletes are plain white rectangles. Nobody in the stadium finds this strange.

**The joke rule:** everything around the players is completely serious and looks real. Never wink, no funny faces, no cartoon eyes or arms on the rectangles. They act only by moving, leaning, tipping and being still.

## The film, 28–35 seconds
It has to be clear without sound, and funny to somebody who does not care about AI at all.

1. **0–3 s, in the middle of a rally.** Broadcast camera, high and side-on, so the court lies left to right and anyone recognises the old game in one second: a tall white rectangle at each end, a square ball, the net as a dotted white line. Bright afternoon, full stands, thousands of heads turning left, right, left with the ball. Frame 1 already shows all of this, sharp and bright.
2. **3–10 s, the rally builds.** Faster hits, longer slides, puffs of dust from the court, the shadows of the rectangles racing beside them. One low camera behind a player at the baseline, one close view from the net as the square ball spins past.
3. **10–17 s, the drama.** A super slow-motion return at full stretch. Then the changeover: a rectangle stands on its bench, a tiny towel over its top edge, beads of water running down a perfectly flat white face. A small white square, the ball kid, brings it a bottle and hurries away.
4. **17–24 s, the challenge.** Match point. The ball lands near the line. Official review: a clean computer animation of the bounce, the camera dives closer and closer, and the mark on the court is a small square. The verdict: OUT BY 1 PIXEL. The stadium explodes.
5. **24–32 s, the end.** The winner tips over backwards and lies flat on the court in happiness. The loser stands completely still for one second too long. Then both glide to the net, lean over it and gently touch corners. Hold it. Cut.

You may improve any beat if you find something funnier. Keep: the instantly readable side view in frame 1, the heads turning, the towel, OUT BY 1 PIXEL, the handshake.

## It is also a game
The side view is a real playable match in the browser, not a video.
- You are the left rectangle. Up and down with keys, mouse or touch. First to 5. Where you hit the ball decides the angle, as in the old game, and rallies get faster.
- Between points the TV direction takes over for two or three seconds: crowd, replay, towel. Any key skips it.
- No menu before the first playable second. R restarts.
- Build the match first and make it feel good. The direction comes on top of it. If time gets short, the film matters more than extra game features.

## Look
- A live sports broadcast, not a game trailer: long lens, slight haze, natural grade, tiny camera corrections as an operator follows the ball. Compare your frames with real broadcast stills from big finals.
- One bold court colour with a lighter surround. Worn baseline, ball marks, seams, soft reflections, long clean shadows.
- The rectangles are real objects: matte white, softly rounded edges, a few scuffs, dusty at the bottom, correct contact shadows. About two and a half metres tall. The ball is a fuzzy white cube.
- The crowd carries the realism. Thousands of varied instanced people with different clothes, heights, hats, phones and idle movement, turning their heads with small individual delays. Close people stay slightly out of focus. If they look like pawns, fix that before adding anything else.
- Lower-third graphics in your own simple design: score, set, serve speed. The players are called L and R. Blocky old digits on the stadium scoreboard only.
- Your own stadium. No real tournament, sponsor, brand, logo or athlete. Do not write the name of the old game anywhere in the picture or the page.

## Sound
Event times come from the match itself. Heavy, dry hits, quick shoe-like squeaks when a rectangle brakes, a huge soft crowd that breathes with the rally, holds its breath before match point and explodes after the verdict. No commentator, no voice, almost no music. One tiny old-fashioned blip is allowed exactly once: at the very end when the corners touch, and only if a recorded sound fits. In the playable page embed only `cc0_` files and VSCO samples. The film may use the whole kit. If a sound is missing, leave the moment quiet and say so.

## Delivery
- One self-contained HTML file, no network requests, smooth at 1080p60 on an RTX 4060, with a lighter setting for phones.
- The film as MP4: 1920x1080, 60 fps, H.264 with AAC. The rally is recorded from the real game with scripted inputs. You have no GPU, so render deterministically, frame by frame, and choose the crowd and shadow technique so that all frames finish in reasonable time.
- The first 2 seconds are bright, sharp and readable in every frame, because X takes the cover from there.
- A separate 1920x1080 PNG cover: the towel close-up or the side view, whichever is funnier as a still.
- A zip with the source and this prompt, without raw sound files.

## Order of work
1. Playable side view with simple shapes and final timing.
2. One finished still of the side view with the full stadium. Fix it until it could pass as a TV frame for a moment.
3. The whole film as a rough small version. It has to be funny here already.
4. Send me the still and the rough version, then continue without waiting.
5. Final render, sound, one contact sheet, only the necessary fixes.

**Cut list if time runs out, in this order:** phone setting, net camera, ball kid, serve speed. Never cut: frame 1, the turning heads, the towel, the pixel verdict.

## Working rules
- Talk to me in Hungarian, briefly. Work alone, without extra agents.
- If you are not Claude Opus 5.6, stop and ask me to switch the model.
- Save a working first version early, then improve it. Fix the weakest thing first.
- Verify with one contact sheet of key frames instead of separate screenshots. For later fixes, edit only the affected parts instead of rewriting the whole file, and render only the changed frames again.
- No model names on screen. Do not publish or upload anything. Do not change project files.
- At the end report: what is good, what is still weak, total time from first build to last fix, number of fix rounds, and the estimated API cost in USD only if real token usage is visible. Otherwise UNKNOWN. Never guess.
