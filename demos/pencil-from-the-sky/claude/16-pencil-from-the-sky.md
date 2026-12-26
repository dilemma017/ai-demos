# 16 · The pencil from the sky

Build a browser game with one unforgettable picture: you stand in a real, sunlit valley, and a pencil as tall as a mountain comes down through the clouds, touches the ground, and where it drags its tip a mountain range rises.

**The idea:** the whole world is a drawing on a sheet of paper on somebody's desk. You are the one who draws, and a tiny traveller lives in what you draw. **Draw them a way home.**

## Rules of play
- **Two views of the same living world.** On the desk you look down at the paper and draw. In the world you stand behind the traveller, and the pencil you move is the giant one in the sky. One key switches with a single unbroken camera move of about 1.5 seconds. You can draw in both.
- The traveller, small, red scarf, no face needed, starts in one corner of the page. In the other corner stands a house with one lit window. They walk by themselves whenever a way is open, stop when it is not, look around and look up at you.
- **Four pencils, each with one clear physical meaning:**
  - Grey: land. A light stroke makes a hill you can walk over, pressing or repeating makes a cliff.
  - Blue: water. It really runs downhill, fills hollows and carries the traveller's little boat.
  - Green: forest. It grows in seconds and stops the wind.
  - Yellow: lights. At night the traveller only dares to walk from light to light.
- **Pencils get shorter with every line.** You see it on the desk and you see it in the sky. Running out means finding a smarter drawing, so short, clever solutions beat big ones.
- **The eraser.** From page two on it slowly wipes the world from the far edge. Behind it there is only blank white paper. Stay ahead of it.
- R restarts the page at once. No tutorial text: page one teaches grey and blue by its shape alone.

## Pages
1. **The gap.** A canyon, a boat, a dry hollow. Grey and blue.
2. **The wind.** A storm blows over open land and the eraser is awake. Adds green.
3. **The night.** Everything together, dusk to darkness, the eraser close. Adds yellow. When the traveller gets home, the window light spreads through the whole drawing, the camera pulls back to the desk, and the finished page is yours.
4. **An empty page.** No goal. Draw anything and walk into it.

Every page needs at least two really different solutions. Test this with scripted drawings.

**Send it to a friend:** the strokes are stored compressed in the link. The friend walks through your drawing. No server needed.

## The moment that decides everything
A shaky child-like line has to become believable nature **while it is being drawn**, within a third of a second, and stay exactly where it was drawn. The world must feel as if it had always been there: slopes with rock, scree and grass by height and steepness, water that finds its way, trees that avoid cliffs. From the desk you still recognise your own doodle.
This is geometry and simulation, not an AI service. No network calls.

In the world, small signs give the truth away: the sun is a desk lamp, the horizon ends in a paper edge, the finest grass shows a little paper grain. Do not explain it.

When a pencil is sharpened, wooden shavings the size of houses drift down over the valley.

## Look
In the world: a photograph of real landscape in clear morning light, long lens haze, moving cloud shadows, birds leaving when the pencil lands. The pencil is painted wood with a graphite tip, slightly worn, so big that its upper end disappears in the haze. Dust and small stones where it touches the ground.
On the desk: warm lamp light, wood, a few pencils, paper with real fibres. No hand is ever visible, the pencil moves by itself.

## Sound
In the world a pencil line is a deep, far-off scraping roll that you feel more than hear, stones follow it. On the desk the very same line is a small dry pencil scratch. The switch between these two in one camera move is the best sound joke of the game. Wind, water and birds from recordings. Music only when the traveller gets home.

## Video, 30–40 seconds
1. 0–8 s: bright valley, quiet for one second. The clouds open, the pencil comes down, the ground shakes, birds leave, a mountain rises right in front of us.
2. 8–14 s: one unbroken pull-back, higher and higher, past the clouds: a sheet of paper, a childish doodle, a desk.
3. 14–24 s: blue and a river bursts through the valley, green and a forest runs up a slope, yellow dots and a village lights up at dusk. Cut between desk and world on the same stroke.
4. 24–32 s: walking through the peaceful village. The traveller stops and looks up.
5. A giant eraser appears in the sky. It starts moving towards us. Cut.
Cover picture: the giant pencil touching the ground with the tiny traveller in front of it.

## Order of work
1. Grey boxes: draw a line on the page, land rises live, switch views, the traveller finds a way. Page one has to be solvable and fun with ugly graphics. **Do not make anything beautiful before that.**
2. The one shot that decides everything: pencil lands, mountain rises, pull back to the desk. Finish this shot first and make it extraordinary.
3. Pages two and three, the eraser, the empty page, the link.
4. Sound, video, cover.

**Show me two things on the way, then continue without waiting:** the grey-box version of page one as a playable HTML, and the finished shot of the pencil landing with the pull-back to the desk. If I answer, my remarks come first.

## Technique
- Read `claude/00-audio-kit.md` in this project and start its setup in the background first. In the playable page embed only `cc0_` files and VSCO samples. The video may use the whole kit.
- One self-contained HTML file, no network requests, no AI service, no login. Smooth at 1080p60 on an RTX 4060, with a lighter setting for phones and laptops chosen automatically. Mouse and keyboard, and touch.
- You have 2 CPU cores and no GPU. Record the video from the real game, deterministically, frame by frame. Try a few frames first and choose a technique that finishes in reasonable time. Say honestly that frame rates were not measured on a real graphics card.
- Ask for every permission you will need (downloads, packages) together in the first ten minutes.

## The bar
- This is a portfolio piece: somebody who hires people to make AI games should want to send the link to a colleague. One idea, finished, beats many features.
- After step 1 judge honestly: would a stranger press restart? If not, change the design before you go on, and tell me what you changed.
- Compare your key frames with real landscape photographs and good commercial games, not with other browser demos.
- The little text on screen is in English. No emoji, no default-looking interface, no known characters, games, brands or real places. No model names on screen.

## Delivery
- The game as one HTML file.
- The video as MP4: 1920x1080, 60 fps, H.264 with AAC 192k, about -30 LUFS, peak below -7 dBTP. The first 2 seconds are bright, sharp and readable in every frame, because X takes the cover from there.
- The cover as a 1920x1080 PNG.
- A zip under 100 MB with all of the above, the source, this file and a `REPORT.txt`, without raw sound files, personal names or local paths. The report says what was decided and thrown away and why, for a portfolio page later.

## Working rules
- Talk to me in Hungarian, briefly. Work alone, without extra agents. If you are not Claude Opus 5.6, stop and ask me to switch the model.
- Keep a short `PROGRESS.md`. If the work stops at a usage limit, I will write "folytasd". Then go on from there without starting over.
- Verify with one contact sheet of key frames instead of separate screenshots. For later fixes, edit only the affected parts and render only the changed frames again.
- Do not publish or upload anything. Do not change project files.
- At the end report: what is good, what is still weak, total time from first build to last fix, number of fix rounds, and the estimated API cost in USD only if real token usage is visible. Otherwise UNKNOWN. Never guess.

**Cut list if you run short, in this order:** page three with the yellow pencil, sharpening, the wind. If page three goes, the traveller comes home at the end of page two. Never cut: the giant pencil, the live rising land, the unbroken camera move, the traveller, the eraser.
