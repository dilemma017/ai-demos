# Save the Egg: entry rules

Two entries each build a structure around an identical egg. The same machines then attack both sides with the same timing. The egg that survives longer wins.

An entry is one plain JavaScript file (no `import` or `export`, at most 300 kB) with these top level functions:

```js
function design(info) { return { egg, nodes, members }; }  // required, called once per match
function tick(state) { return { tension, repair }; }       // optional, called 20 times per simulated second
```

Start from `sample-entry.js`. It is weak on purpose.

## World

- 100 units are 1 metre. `x = 0` is the centre of your table, `y = 0` is its surface and `y` points up. Gravity is 980.
- The table spans `x` -300..300. The floor is 170 below it. An egg that falls off the table is lost.
- Build zone: `x` -220..220, `y` 0..320.
- The egg has mass 1 and is a chain of circles above its centre: offset 2 radius 36, offset 14 radius 32.5, offset 25 radius 27, offset 34 radius 21. It starts upright at `x = 0`.
- Physics runs at a fixed 960 steps per second. Members collide with the egg and the ball. The press touches nodes and the egg. Broken pieces also land on beams and plates.
- Intact members do not collide with each other. Crossing members are allowed.

## design(info)

`info` contains `limits`, `materials`, `strengths`, `rounds`, `egg` and `gravity`. It never contains the seed.

```js
{
  egg: { y: 34 },                                    // start height of the egg centre, 34..240, default 34
  nodes: [{ x: -90, y: 0, anchor: true, gusset: true }],
  members: [{ a: 0, b: 1, type: 'beam', rest: 1 }]   // a and b are node indexes
}
```

`anchor` bolts a node to the table and needs `y <= 4`. `gusset` makes a joint stronger. `rest` (0.8..1.2) scales the resting length and is only for springs and ropes. A rope below 1 starts tight.

### Budget: 300 points

| Part | Points | Length | Max tension | Max compression | Bending limit | Notes |
|---|---|---|---|---|---|---|
| `beam` | 0.10 per unit | 15..220 | 60,000 | 60,000 | 1.3 M | Buckles sooner above length 105 |
| `plate` | 0.20 per unit | 15..160 | 110,000 | 110,000 | 5.0 M | Buckles sooner above length 130 |
| `spring` | 0.12 per unit | 15..160 | 32,000 | 32,000 | 2.5 M | Soft and damped |
| `rope` | 0.03 per unit | 15..320 | 45,000 | none | 4.0 M | Only pulls |
| `anchor` | 4 each | | 80,000 | 80,000 | | |
| `gusset` | 4 each | | | | | Joint limit 210,000, normal joint 95,000 |

Above the buckling length `B`, max compression is multiplied by `(B / length)²`. Limits: 60 nodes, 120 members, one member per node pair.

### Rejection

The arena shows the exact reason when a file has a syntax error, has no `design`, throws, takes too long, breaks a limit, goes over budget, leaves a node unconnected or overlaps the egg.

## tick(state)

`state` is a frozen copy. Writing to it throws an error and earns a strike.

| Field | Content |
|---|---|
| `time` | Simulated seconds |
| `round` | `{ index, kind, level, phase, time }`. `phase` is `settle`, `break` or `attack`. `time` is negative until the attack starts |
| `egg` | `{ x, y, vx, vy, angle, integrity, force }` |
| `nodes[]` | `{ x, y, vx, vy, health, stress, anchored }` |
| `members[]` | `{ a, b, type, force, stress, health, broken, rest, scale }`. Positive force is tension |
| `machine` | `{ press: { y, v, force }, ball: { x, y, vx, vy, r }, ground: { x, y } }`. `press` and `ball` are `null` when absent |
| `energy`, `repairKits` | What you have left |
| `opponent` | `{ integrity, brokenMembers, brokenJoints }` |

Your original indexes stay valid. Pieces created by a break are added at the end of the arrays.

Return `null` or any of these:

- `tension: [{ member, scale }]` sets a new resting length scale (0.7..1.3) for an intact spring or rope, at most 40 per tick. The scale moves by at most 1.2 per second. Each change costs `0.25 * original length * change` from 100 energy.
- `repair: [memberIndex]` restores a cracked member and both its joints. It works during `settle` and `break`. You have 3 kits per match, one per member. Broken members cannot be repaired.

Invalid commands inside a valid reply are ignored.

## Sandbox and time limits

- Each entry runs in its own Web Worker, restarted for every match. Network, clock, timer and messaging APIs are removed.
- `Math.random` is seeded from the match and gives both entries the same sequence.
- Loading: 2000 ms. `design`: 1000 ms. `tick`: 60 ms, measured inside the worker. A tick with no reply after 500 ms counts as hung.
- A slow, hung or throwing `tick` is ignored and earns a strike. After 3 strikes the entry loses control for the rest of the match. Its structure stays in play.

## Match

The egg settles for 1.4 s. Each round has a 0.9 s break and a 4.4 s attack.

| Rounds | Attack | Strength |
|---|---|---|
| 1, 4, 7 | Press | 60,000, 125,000, 260,000 |
| 2, 5, 8 | Wrecking ball | Mass 2.2, 6, 15 |
| 3, 6, 9 | Earthquake | Amplitude 15, 30, 52 |
| 10 | Final press | 3,000,000 |

The seed changes strength by up to 12%, the side and height of the ball and the quake waveform. Both sides always get the same values.

Members and joints crack above 65% stress, weaken as they crack and break at 100%. The egg loses integrity while a contact force is above 25,000. Damage stays between rounds.

## Scoring

- The egg that breaks later wins. If both survive, higher integrity wins. The same break time, or equal integrity at the end, is a draw.
- Win 1 point, draw 0.5, loss 0.
- After the first break the match runs for at least 2.6 s more, so the second egg may break too. This does not change the winner.
- Run 10 matches uses the chosen seed and the next nine. Entry A is on the left for odd seeds and on the right for even seeds.
- Survival time counts from the end of the settling phase. An egg still alive when the match stops is credited up to that moment.

The same files and seed give the same result and state hash. The exception is an entry that runs close to its time limit, because strikes depend on the computer.

## Showtime

Showtime uses the chosen seed. It runs the 10 match series first if there is no score for the loaded pair. Press Space to start, Space again to replay and Esc for the menu. Add `?scale=2` to the address for a native 3840x2160 canvas.
