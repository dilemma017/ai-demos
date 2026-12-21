# Robot Duel: entry rules

An entry is one plain JavaScript file, at most 64 KB. It defines a robot and a control function at the top level. There are no imports, exports or modules.

```js
const robot = {
  name: 'My Robot',                                  // optional, shown as the default label
  chassis: 'medium',
  wheels: 'treads',
  armor: { front: 14, right: 9, rear: 6, left: 9 },  // optional, whole numbers
  weapons: [{ type: 'spinner', mount: 'front' }]     // 0 to 2 weapons
};

function control(state) {
  return { throttle: 1, turn: 0, strafe: 0, fire: [true, false] };
}
```

## Budget: 100 points

Unspent points give no bonus. An entry that is over budget or contains an unknown field or part is rejected with the reason.

| Chassis | Cost | Core HP | Mass | Radius |
|---|---:|---:|---:|---:|
| `light` | 12 | 115 | 55 | 0.62 |
| `medium` | 20 | 140 | 85 | 0.74 |
| `heavy` | 30 | 170 | 125 | 0.86 |

| Wheels | Cost | Speed | Drive force | Grip | Turn rad/s | HP per side | Mass |
|---|---:|---:|---:|---:|---:|---:|---:|
| `slick` | 8 | 6.4 | 900 | 9 | 3.9 | 30 | 10 |
| `treads` | 14 | 4.4 | 1750 | 26 | 2.9 | 60 | 26 |
| `omni` (can strafe) | 15 | 5.2 | 950 | 11 | 3.6 | 26 | 14 |

Actual top speed is `Speed * (120 / total mass) ^ 0.25`; acceleration is `Drive force / total mass`. Reverse is 20% slower. `me.maxSpeed` holds the final figure.

**Armor** costs 1 point per armor point: at most 20 per side and 48 in total. Each point gives that panel 2.6 HP and adds 0.7 mass.

| Weapon | Cost | HP | Mass | Reach | Arc (±rad) | Damage | Armor pierce | Trade-off |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `spinner` | 28 | 55 | 22 | 0.40 | 0.70 | 5 to 26 | 5% | Needs 3.0 s for full speed. Each bite costs 70% of its spin and wears the weapon. Slows turning by up to 35%. |
| `hammer` | 24 | 45 | 18 | 0.80 | 0.45 | 15.7 | 50% | 0.28 s windup at half turning speed, 1.6 s cooldown. A miss costs the full cooldown. |
| `flipper` | 20 | 60 | 16 | 0.60 | 0.60 | 6.3 + 6 on landing | 40% | 0.10 s windup, 2.5 s cooldown. Throws the enemy, stuns it and kills its spin. Weaker on heavy robots. |
| `flamer` | 24 | 32 | 12 | 2.60 | 0.34 | 21 per second | 45% | Damage falls to half at full reach. Overheats after 2.6 s, then locks until heat is below 0.3. |
| `cannon` | 28 | 34 | 20 | whole arena | aim it | 21.4 | 15% | 0.25 s windup, 1.7 s cooldown, 16 shots, dodgeable, has recoil. Half damage at point-blank range. |

- Mounts are `front`, `right`, `rear` and `left`. Weapons do not rotate on the robot, and each mount holds one weapon.
- A second weapon of the same type costs 50% more.
- Reach is measured from the edge of your robot to the edge of the enemy. Arc is measured from the mount direction to the enemy center.
- Direct hits vary by ±8%, using the match seed.

## How damage works

1. A hit lands on the side of the robot that faces its source.
2. That side's panel absorbs `75% * (1 - pierce)` of it while the panel lasts.
3. A weapon mounted on that side takes 24% of the rest. On the left or right, the wheels then take 45% of what remains.
4. Everything left goes to the core. At 0 core HP the robot is knocked out.

Panels, weapons and wheel sides fall off at 0 HP and do not come back. With one wheel side gone, top speed is 58% and the robot pulls to one side. With both gone it crawls at 25%.

Collisions faster than 2.8 units/s hurt both robots, and the lighter one takes more. Hitting a wall faster than 4.2 units/s also hurts.

## Coordinates

The arena is 16 × 10 units with its center at (0, 0) and 1.6-unit cut corners. `x` points right and `y` points down the screen, toward the camera. Angles are in radians: 0 faces right and positive angles turn clockwise on screen. The right mount points at `angle + PI / 2`.

## `control(state)`

It is called once per tick, 60 times per simulated second. Top-level variables keep their values during a match, and every match starts with a fresh copy of the file.

Return an object. Missing or invalid values count as 0, and numbers are clamped.

| Field | Range | Meaning |
|---|---|---|
| `throttle` | -1 to 1 | Reverse to forward |
| `turn` | -1 to 1 | Positive is clockwise |
| `strafe` | -1 to 1 | Positive is to the robot's right, `omni` only |
| `fire` | `[bool, bool]` | One per weapon, in the order you listed them. Hold it for spinner and flamer. |

`state` is a deeply frozen copy. Writing to it has no effect on the match.

```text
tick, time, dt, matchTime
arena        { halfWidth, halfHeight, cornerCut }
me, enemy    { x, y, angle, vx, vy, angularVelocity, radius, mass, maxSpeed,
               chassis, wheels, core, coreMax, airborne, stunned,
               armor { front, right, rear, left }, armorMax { ... },
               wheelHp { left, right }, wheelHpMax,
               weapons [{ type, mount, hp, hpMax, broken, ready, cooldown,
                          windup, spin, heat, overheated, ammo }] }
projectiles  [{ x, y, vx, vy, mine }]
hazards      { active, startsAt,
               vents [{ x, y, radius, phase: 'off' | 'warning' | 'burning', timer }],
               saws  [{ x, y, radius, active }],
               zone  { active, radius, damage } }
```

`spin` and `heat` run from 0 to 1. A vent's `timer` is the time left in its current phase.

## Hazards

Positions are mirrored through the arena center, so neither side has an advantage.

- **From 30 s, fire vents:** four vents in two alternating pairs. Each gives a 1 s warning and burns for 1.4 s, at 16 damage per second.
- **From 30 s, floor saws:** two blades on vertical tracks. 13 damage and a hard shove per contact.
- **From 38 s, closing zone:** the safe circle around the center shrinks from radius 9.6 to 1.6 by 78 s. Outside it, damage rises from 6 to 14 per second.

Vent and zone damage goes straight to the core.

## Limits

- Loading the file: 3 s.
- `control()`: 20 ms per tick. A slower answer is discarded, the robot idles for that tick and it counts as a fault.
- An exception or a return value that is not an object is also a fault. At 30 faults the controller goes offline and the robot forfeits.
- No answer at all for about 1.5 s also forfeits the match.
- Each entry runs in its own Web Worker without network, storage, timers, `Date` or `performance`. `console` calls are ignored.
- `Math.random()` is available and seeded per match.

## Matches and scoring

- A match ends on a knockout, a forfeit or at 90 s. At 90 s the robot with the higher share of core HP wins, then the one that dealt more damage. If both are equal, it is a draw.
- A win is 1 point, a draw 0.5 each, a loss 0.
- Run 10 matches uses ten consecutive seeds from the seed field. Entry A starts on the left on even seeds and on the right on odd seeds.
- The same files and seed give the same match in the same browser. The one exception is a tick that breaks the time limit, because that depends on the computer.
