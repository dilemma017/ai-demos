// Twin flamers on adjacent mounts: while one cools the other burns, so the fire almost never stops.
// Omni wheels pick range and side freely; movement comes from a short rollout of candidate velocities.
const robot = {
  name: 'Second Degree',
  chassis: 'medium',
  wheels: 'omni',
  armor: { right: 5 },
  weapons: [{ type: 'flamer', mount: 'front' }, { type: 'flamer', mount: 'right' }]
};

const MOUNT = { front: 0, right: Math.PI / 2, rear: Math.PI, left: -Math.PI / 2 };
const HEAT_STOP = 0.965, COOL = 0.357, FLAME_REACH = 2.6, FLAME_ARC = 0.34, AIM_BIAS = 0.16;
const STEP = 0.1, STEPS = 9, DIRS = 16;
// Near-constant fire wins an even trade, so incoming damage counts for less than damage dealt.
const CAUTION = 0.6;
const TURN_RATE = { slick: 3.9, treads: 2.9, omni: 3.6 };

let active = 0, lastSaws = null, lastDir = null;

const TAU = 2 * Math.PI;
const wrap = a => a - TAU * Math.round(a / TAU);
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const flameAt = gap => 21 * (1 - 0.5 * clamp(gap / FLAME_REACH, 0, 1));

function wallRoom(arena, x, y) {
  const ax = Math.abs(x), ay = Math.abs(y);
  return Math.min(arena.halfWidth - ax, arena.halfHeight - ay,
    (arena.halfWidth + arena.halfHeight - arena.cornerCut - ax - ay) / Math.SQRT2);
}

function hazardRate(s, saws, x, y, r, t) {
  const h = s.hazards;
  let rate = 0;
  for (const v of h.vents) {
    const hot = v.phase === 'burning' ? t < v.timer + 0.05 : v.phase === 'warning' && t > v.timer - 0.15;
    if (hot) rate += 24 * clamp((v.radius + r * 0.6 + 0.15 - hyp(x - v.x, y - v.y)) / 0.4, 0, 1);
  }
  if (h.active || h.startsAt - s.time < t) {
    for (const w of saws) {
      const d = hyp(x - w.x, y - w.y - w.vy * t);
      rate += 60 * clamp((w.radius + r + 0.3 - d) / 0.35, 0, 1);
    }
  }
  if (h.zone.active || s.time > 36) {
    const out = hyp(x, y) - (h.zone.radius - 0.2 * t - 0.35);
    if (out > 0) rate += Math.max(8, h.zone.damage) * (Math.min(1, out / 0.35) + out * 0.5);
  }
  return rate;
}

// Expected damage per second from the enemy's weapons at a relative position and time.
function threatRate(e, gap, dist, facing, r, t) {
  let rate = 0;
  for (const w of e.weapons) {
    if (w.broken) continue;
    const off = Math.abs(wrap(facing - MOUNT[w.mount]));
    const inArc = arc => clamp((arc + 0.2 - off) / 0.2, 0, 1);
    const near = reach => clamp((reach + 0.5 - gap) / 0.4, 0, 1);
    if (w.type === 'flamer') {
      const locked = w.overheated && (w.heat - 0.3) / COOL > t;
      if (gap < FLAME_REACH + 0.15 && !locked) rate += flameAt(gap) * inArc(0.34) * (w.heat > 0.85 ? 0.6 : 1);
    } else if (w.type === 'cannon') {
      if (w.ammo > 0) rate += 13 * (gap < 1 ? 0.5 : 1) * inArc(Math.atan2(r, dist)) * (w.cooldown < t + 0.3 ? 1 : 0.35);
    } else if (w.type === 'spinner') {
      rate += 32 * clamp(w.spin + t * 0.33, 0, 1) * near(0.4) * inArc(0.7);
    } else {
      const soon = w.cooldown < t + 0.25 ? 1 : 0.12;
      rate += (w.type === 'hammer' ? 22 : 28) * soon * near(w.type === 'hammer' ? 0.8 : 0.6) * inArc(w.type === 'hammer' ? 0.45 : 0.6);
    }
  }
  return rate;
}

function turnTarget(e, x, y) {
  const bearing = Math.atan2(y - e.y, x - e.x);
  let best = null;
  for (const w of e.weapons) {
    if (w.broken) continue;
    const err = wrap(bearing - MOUNT[w.mount] - e.angle);
    if (best === null || Math.abs(err) < Math.abs(best)) best = err;
  }
  return best || 0;
}

function scoreMove(s, saws, need, dx, dy, armed) {
  const { me, enemy: e, arena } = s;
  let x = me.x, y = me.y, vx = me.vx, vy = me.vy, total = 0, hit = false;
  const accel = 950 / me.mass * STEP, spin = e.stunned ? 0 : TURN_RATE[e.wheels];
  for (let i = 1; i <= STEPS; i++) {
    const t = i * STEP, ax = dx * me.maxSpeed - vx, ay = dy * me.maxSpeed - vy, a = hyp(ax, ay);
    const k = a > accel ? accel / a : 1;
    vx += ax * k; vy += ay * k; x += vx * STEP; y += vy * STEP;

    const drift = Math.min(t, 0.6), ex = e.x + e.vx * drift, ey = e.y + e.vy * drift;
    const rx = x - ex, ry = y - ey, touch = me.radius + e.radius;
    let dist = hyp(rx, ry) || 0.01;
    if (dist < touch) {
      const close = -((vx - e.vx) * rx + (vy - e.vy) * ry) / dist;
      if (close > 2.4) total -= (close - 2.4) * 5;
      x += rx / dist * (touch - dist); y += ry / dist * (touch - dist);
      dist = touch;
    }
    const gap = dist - touch;
    const facing = wrap(Math.atan2(y - ey, x - ex) - e.angle - Math.sign(need) * Math.min(Math.abs(need), spin * t));

    let v = gap < FLAME_REACH - 0.1 ? flameAt(gap) : -2 - 6 * (gap - FLAME_REACH + 0.1);
    if (!armed) v = gap < FLAME_REACH ? 0 : -3 * (gap - FLAME_REACH);
    v -= (armed ? CAUTION : 1) * threatRate(e, gap, dist, facing, me.radius, t);
    v -= 2 * hazardRate(s, saws, x, y, me.radius, t) + 0.25 * hyp(x, y);

    const room = wallRoom(arena, x, y) - me.radius;
    if (room < 0.9) v -= (0.9 - room) * 6;
    if (room < 0) {
      if (hyp(vx, vy) > 4) v -= 15;
      const c = hyp(x, y) || 1;
      x += x / c * room; y += y / c * room; vx *= 0.3; vy *= 0.3;
    }
    total += v * STEP * (1 - 0.05 * i);

    if (!hit) for (const p of s.projectiles) {
      if (p.mine) continue;
      for (let back = -STEP / 2; back <= 0; back += STEP / 2) {
        const q = t + back;
        if (hyp(p.x + p.vx * q - x - vx * back, p.y + p.vy * q - y - vy * back) < me.radius + 0.22) { hit = true; break; }
      }
      if (hit) { total -= 20; break; }
    }
  }
  if (lastDir) total += 0.25 * (dx * lastDir[0] + dy * lastDir[1]);
  return total;
}

function planMove(state, saws, armed) {
  const need = turnTarget(state.enemy, state.me.x, state.me.y);
  let best = [0, 0], bestScore = scoreMove(state, saws, need, 0, 0, armed);
  for (let i = 0; i < DIRS; i++) {
    const a = i / DIRS * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
    for (const m of [1, 0.45]) {
      const score = scoreMove(state, saws, need, dx * m, dy * m, armed);
      if (score > bestScore) { bestScore = score; best = [dx * m, dy * m]; }
    }
  }
  return best;
}

function pickWeapon(me, rel, gap) {
  const w = me.weapons, other = 1 - active;
  if (w[active].broken) { if (!w[other].broken) active = other; return; }
  if (w[other].broken) return;
  const heat = i => w[i].heat + (w[i].overheated ? 1 : 0);
  const swapTime = Math.max(0, Math.abs(wrap(rel - MOUNT[w[other].mount])) - 0.3) / 3.6;
  if (heat(active) >= HEAT_STOP - 0.01) {
    if (heat(other) - swapTime * COOL < 0.8) active = other;
  } else if (gap > FLAME_REACH + 0.5 && heat(other) < heat(active) - 0.15) active = other;
}

function control(state) {
  const { me, enemy: e } = state;
  const saws = state.hazards.saws.map((w, i) => ({
    x: w.x, y: w.y, radius: w.radius, vy: lastSaws ? (w.y - lastSaws[i]) / state.dt : 0
  }));
  lastSaws = state.hazards.saws.map(w => w.y);

  const rx = e.x - me.x, ry = e.y - me.y, dist = hyp(rx, ry) || 0.01;
  const gap = dist - me.radius - e.radius, rel = wrap(Math.atan2(ry, rx) - me.angle);
  pickWeapon(me, rel, gap);

  const live = me.weapons.filter(w => !w.broken);
  const armed = live.some(w => !w.overheated && w.heat < 0.88);
  if (!lastDir || state.tick % 2 === 0) lastDir = planMove(state, saws, armed);

  // Keep the enemy near the arc edge that faces the other flamer, which shortens every swap.
  const bias = live.length === 2 ? (active === 0 ? AIM_BIAS : -AIM_BIAS) : 0;
  const bearingRate = (rx * (e.vy - me.vy) - ry * (e.vx - me.vx)) / (dist * dist);
  const err = wrap(rel - MOUNT[me.weapons[active].mount] - bias + clamp(bearingRate, -4, 4) * 0.06);
  const turn = clamp((err * 9 + bearingRate) / TURN_RATE[me.wheels], -1, 1);

  const c = Math.cos(me.angle), n = Math.sin(me.angle);
  const fire = me.weapons.map(w => !w.broken && !w.overheated && w.heat < HEAT_STOP && gap < FLAME_REACH + 0.05 &&
    Math.abs(wrap(rel - MOUNT[w.mount])) < FLAME_ARC + 0.03);
  return { throttle: lastDir[0] * c + lastDir[1] * n, turn, strafe: -lastDir[0] * n + lastDir[1] * c, fire };
}
