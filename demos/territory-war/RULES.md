# Territory War: rules and entry API

Two armies fight for a mirrored map. After 150 seconds, whoever owns more ground wins.
Your entry is one JavaScript file with a function named `strategy`. It commands squads. The arena moves the individual soldiers, picks their targets and paints the ground they walk on.

```js
function strategy(state, memory) {
  return state.squads.map(s => ({ type: "move", squad: s.id, x: 48, y: 22.5 }));
}
```

`strategy` is called every 0.5 seconds of game time (300 times per match) and must return an array of orders, which may be empty. `memory` is your own object. It starts empty and survives between calls within one match.

## Scoring

- A match lasts 1500 ticks at 10 ticks per second. The larger share of open ground at the final tick wins. Equal ground is a draw.
- Win = 1 point, draw = 0.5, loss = 0.
- "Run 10 matches" uses five consecutive seeds. Each seed is played twice, with the entries swapping sides. Average territory is shown next to the score.
- A rejected entry stops the match or series. No result is recorded for that match.

## The map

The map is 96 × 45 cells. **You always see yourself on the left**, attacking toward larger `x`. The arena mirrors coordinates, map rows and point IDs when you play on the right.

- Your HQ is at (8, 22.5), the enemy HQ at (88, 22.5). New units appear at the HQ.
- Rock and water block movement, but not shots or sight.
- Forest slows units to 65%, cuts damage taken by 30%, and hides units until an enemy is within 3 cells.
- There are 5 capture points and 6 crystal mines, in mirrored pairs plus one central point.

## Ground

- Units paint the cell they stand in. More units paint faster, up to 6 per cell. Opposing units in the same cell cancel out.
- Ground connected to your HQ through your own cells holds. **Cut-off ground fades to neutral.**
- Small gaps next to your connected ground slowly fill in by themselves.
- The 11 columns nearest each HQ cannot be captured.

## Combat

Units automatically shoot the nearest enemy within 2.2 cells, twice per second. A unit has 10 hit points and a basic hit does 1.7.

| Stance | Speed (cells/s) | Damage dealt | Damage taken | Speed while fighting |
|---|---|---|---|---|
| `assault` (default) | 1.45 | ×1 | ×1 | 30% |
| `march` | 2.1 | ×0.5 | ×1.15 | 75% |
| `hold` | 1.0 | ×1 | ×0.65 | 15% |

- Shooting from your own ground deals 30% more damage.
- Units that are out of combat on your connected ground heal 0.6 hit points per second.
- Units within 7 cells of the enemy HQ lose 2.2 hit points per second.

## Supply and comebacks

One supply buys one unit. You can bank up to 600.

- Base income is 8 per second, plus 3 per capture point owned.
- **Rally:** this part is multiplied by ×1 to ×3 as your share of all owned ground falls from 50% to 30%. Rallying units also deal up to 70% more damage.
- **Upkeep:** this part is also multiplied by `1.3 - units / 1600`, kept between 0.1 and 1.3. Large armies grow slowly.
- **Mines:** up to 4 per second each with 40 or more units within 2.6 cells and more than twice the enemy's number there. Each mine holds 500.
- **Capture points:** have at least 5 units and more than 1.6 times the enemy's number within 3 cells. A neutral point takes 4 seconds, an enemy point 8. Capturing also claims the ground around it.
- **Supply drops** land on the centre line at 40, 80 and 120 seconds, and are announced 8 seconds ahead. Hold the spot for 2 seconds with at least 5 units and more than twice the enemy's number within 2.8 cells. A drop gives 250 supply, or 500 while your rally is above ×1.05.
- **Final push:** in the last 30 seconds, all income is doubled and units paint ground twice as fast.

## Orders

| Order | Effect |
|---|---|
| `{type:"move", squad, x, y, stance?, spread?}` | Send a squad to a position. Pathfinding is automatic. |
| `{type:"split", squad, count, x, y, stance?, spread?}` | Detach the `count` units nearest to the target as a new squad. Both parts need at least 10 units. |
| `{type:"merge", squad, into}` | Join `squad` into another squad. |
| `{type:"reinforce", squad, count}` | Buy units at the HQ. They walk to join the squad. |
| `{type:"reinforce", count, x, y, stance?, spread?}` | Buy at least 10 units as a new squad. |

- `spread` (0 to 12) is the squad's radius in cells. A wide squad paints more, a tight one fights better. The default, 0, is as tight as the squad fits.
- Targets outside the map are clamped. Targets on rock or water move to the nearest open cell.
- Orders run in array order. A new squad's ID appears in the next `state`.

## State

Everything is a deep-frozen copy. Changing it has no effect on the match and throws in strict mode.

```js
{
  tick, maxTick, time, timeLeft,           // times in seconds
  me: { supply, income, units, territory, rally, upkeep },  // income per second, territory in %
  enemy: { territory },
  squads: [{ id, x, y, count, near, hp, engaged, tx, ty, stance, spread }],
  enemies: [{ id, x, y, count }],          // visible units only
  points: [{ id, x, y, owner, progress }], // owner: "me", "enemy" or null; progress: -1 enemy to 1 me
  mines: [{ id, x, y, stock, worker }],    // worker is null when you cannot see the mine
  crate: null | { x, y, opensIn, value },
  territory: ["mm..ee#", ...],             // 45 rows: m mine, e enemy, . neutral or unknown, # blocked
  visible: ["1100", ...],                  // 45 rows: 1 = you can see this cell now
  ignored: [{ index, reason }],            // your orders from last time that had no effect
  map: { width, height, style, terrain, hq, enemyHq, points, mines }
}
```

- Read a cell with `state.territory[Math.floor(y)][Math.floor(x)]`.
- `map.terrain` has 45 rows: `.` open, `f` forest, `#` rock, `~` water. `map` never changes.
- Squad `x, y` is the centre of the main body. `near` counts units within 9 cells of it, `hp` is average health from 0 to 1, and `engaged` is the share currently fighting.

**Fog of war:** units see 6 cells. The HQ and owned capture points see 9. Enemy squads are listed by their visible units only. `territory` shows hidden cells as you last saw them. Point ownership, mine stock, supply drops and both territory percentages are always public.

## Limits

| Limit | Value |
|---|---|
| Starting army | 1500 units in 6 squads |
| Army size | 2500 units |
| Squads | 24 |
| Orders per call | 64 |
| Units bought per call | 60 |
| Time per call | 25 ms |
| File size | 200,000 characters |

An entry is **rejected**, with the reason on screen, if it:

- fails to load, has no `strategy` function, or uses `import` or `export`
- throws an error
- exceeds 25 ms in five calls of one match, exceeds 250 ms once, or stops responding
- returns anything other than an array, or more than 64 orders
- sends an unknown order type or stance, or a missing or non-finite number

A well-formed order that cannot be carried out, such as one for a destroyed squad, is skipped and listed in `state.ignored`.

## Sandbox and determinism

Each entry runs in its own Web Worker, fresh for every match. Network access, timers, `Date`, `performance`, `crypto`, WebAssembly and nested workers are unavailable. `Math.random()` is seeded by the arena.

The same entries, seed and sides give the same match in the same browser. The time limit can only reject an entry. It never alters a match that finishes.
