# TankJolt

A tank game where your own shot pushes you too. Take a ramp, fire in midair and you land somewhere else.

[Download the game (one HTML file, 3 MB)](https://github.com/dilemma017/ai-demos/raw/refs/heads/main/demos/tankjolt/tankjolt.html) · [Watch the gameplay](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/tankjolt/tankjolt.mp4) · [Read the prompt](prompt.txt) · [Browse the source](game/)

[![A green tank fires sideways in midair above a trench while its target smokes on the bridge](preview.jpg)](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/tankjolt/tankjolt.mp4)

I missed the browser tank games I grew up with, so I asked GPT 6.3 Astra for one of its own. You get four minutes in a shipyard against six bots. Between rounds you go to the garage and swap hulls and turrets.

## Play

Download **tankjolt.html** and open it in a desktop browser with WebGL 2 and hardware acceleration. It works offline and makes no network requests. If it runs slowly, pick High or Mobile in the settings.

| Action | Modern | Classic |
| --- | --- | --- |
| Drive and turn | W A S D | W A S D |
| Aim | Mouse | Left and right arrows |
| Fire or charge | Left button | Space |
| Closer view | Hold right button | |
| Center the turret | C | Down arrow |
| Flip back over after 3 seconds | R | R |
| Settings | P or Esc | P or Esc |

Touch controls work in landscape. I haven't tried them on a real phone yet.

## Try this first

Drive straight up the striped ramp and swing the turret to the right on the way. Fire as you leave the edge.

- **Hammerfall** fires a shell you have to aim ahead of your target. It can knock a tank off the bridge.
- **Cinder** is a flamethrower. It overheats after three seconds.
- **Longshot** charges for 1.2 seconds and goes through every tank in the line.

There are three hulls too, so nine tanks in total. The light one flies the furthest from its own recoil. Once per round a gold crate comes down on a parachute, and all six bots go for it.

Credits, ranks and settings are saved in your browser.

## How it was made

GPT 6.3 Astra built and tested the game in about 5 hours, with 24 rounds of fixes. It uses Three.js for drawing. The driving, recoil and bots are its own code, and the tanks and the map are generated in the code as well.

The video is real gameplay with the normal player camera. The inputs were scripted and played back in the game under the normal rules. There is no music in the game or the film.

## Source

The [game](game/) folder has the editable version. Open `game/index.html` with the folders next to it. There is no build step. Three.js is included under the [MIT license](game/vendor/LICENSE). The sound effects mix original synthesis with processed CC0 recordings.
