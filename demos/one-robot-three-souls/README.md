# One Robot, Three Souls

A robot stops playing the cello, but his reflection doesn't. A minute later there are three of them on stage.

[![A porcelain robot plays the cello on a dark stage with two glowing cellists made of light beside him](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/one-robot-three-souls/one-robot-three-souls.mp4)

[Watch the film](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/one-robot-three-souls/one-robot-three-souls.mp4) · [Read the prompt](prompt.txt) · [Browse the source](src/)

I made this 58-second film with GPT 6.3 Astra. The robot, the cello, the concert hall and the light are all drawn with code in Three.js.

The prompt is for a 14-second film that came first. The longer one kept the robot and gave his reflection a mind of its own.

## The music

He plays the Presto from Vivaldi's Summer, The Swan by Saint-Saëns and The Entertainer by Joplin. First one after another, then against each other, then all three together.

The arrangements are based on old printed scores. They are performed with recorded cello notes from two free (CC0) sample libraries, [Karoryfer × bigcat Cello](https://shop.karoryfer.com/pages/free-karoryfer-x-bigcat-cello) and [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE).

## Inside the film

- [rig.js](src/film/rig.js) builds the robot and his cello.
- [notes.json](src/notes.json) has the 364 notes that drive the animation. [moves.js](src/film/moves.js) turns them into bow strokes, fingers and posture.
- [optics.js](src/film/optics.js) draws the mirrored floor from its own camera, so the reflection can do something else.
- [lighting.js](src/film/lighting.js) and [grand.js](src/film/grand.js) make the ribbons, the two cellists of light and the roof that opens to the stars.
- The first three seconds are a separate scene in [src/opening](src/opening/).

The original is 3840 × 2160 at 60 fps. The MP4 here is a smaller 1280 × 720 copy.

## Render it

You need Node.js and FFmpeg. Try a few stills first.

```sh
npm install
node src/render.cjs stills 1152 0.9 16.3 50.5
```

Then the whole film, with the soundtrack from the MP4 in this folder:

```sh
node src/render.cjs film 1920
```

Motion blur is only calculated at 3840, which takes hours. Set `RENDER=cpu` if you don't have a graphics card.

I replaced the original render script with a shorter one for this release. I tested stills from the opening, the middle and the finale on a CPU. The full film was not rendered again from this folder.
