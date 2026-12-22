/* Territory War entry: greedy task allocation (crates, points, mines, fights only with local superiority),
   spare squads paint the most valuable safe tiles, everything fans out for the final push. */
function strategy(state, memory) {
  const orders = [];
  const { time, squads, territory: grid } = state;
  const terrain = state.map.terrain, me = state.me;
  const HQ = state.map.hq, EHQ = state.map.enemyHq;
  const dist = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const power = q => q.count * (0.35 + 0.65 * q.hp);
  const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  if (!memory.foes) { memory.foes = {}; memory.job = {}; }

  /* ---- what we know about the enemy ---- */
  const seen = {};
  for (const e of state.enemies) { memory.foes[e.id] = { x: e.x, y: e.y, count: e.count, t: time }; seen[e.id] = true; }
  const foes = [];
  for (const id in memory.foes) {
    const f = memory.foes[id], age = time - f.t;
    const gone = !seen[id] && age > 0.4 && state.visible[clamp(f.y | 0, 0, 44)][clamp(f.x | 0, 0, 95)] === "1";
    if (age > 12 || gone) { delete memory.foes[id]; continue; }
    foes.push({ x: f.x, y: f.y, n: f.count * (age < 1 ? 1 : Math.max(0.25, 1 - age / 14)), age });
  }
  const threat = (x, y, r) => { let s = 0; for (const f of foes) if (dist(x, y, f.x, f.y) <= r) s += f.n; return s; };
  const friends = (x, y, r) => { let s = 0; for (const q of squads) if (dist(x, y, q.x, q.y) <= r) s += power(q); return s; };

  /* ---- squads available this call ---- */
  const pool = squads.map(q => ({ q, id: q.id, x: q.x, y: q.y, left: q.count, used: false }));
  let slots = 24 - squads.length;
  const jobs = {};
  const go = (p, x, y, stance, spread, key) => {
    p.used = true; jobs[p.id] = key;
    const q = p.q;
    x = clamp(x, 1, 94); y = clamp(y, 1, 43);
    const s = Math.round(clamp(spread, 0, 12));
    if (dist(q.tx, q.ty, x, y) > 1.2 || q.stance !== stance || Math.abs(q.spread - s) > 1)
      orders.push({ type: "move", squad: p.id, x, y, stance, spread: s });
  };
  const travel = (p, x, y) => dist(p.x, p.y, x, y) > 9 && threat(p.x, p.y, 8) < 5 && threat(x, y, 9) < 0.4 * p.left ? "march" : "assault";

  /* ---- tasks ---- */
  const tasks = [];
  const late = time > 120;
  if (state.crate && state.crate.opensIn < 9) {
    const c = state.crate;
    tasks.push({ key: "crate", x: c.x, y: c.y, need: Math.max(70, 2.4 * threat(c.x, c.y, 10) + 20), value: time > 122 ? 45 : 130, spread: 1 });
  }
  if (time < 132) for (const p of state.points) {
    const foe = threat(p.x, p.y, 9), mine = p.owner === "me";
    if (mine && foe < 5 && p.progress > 0.95) continue;
    tasks.push({ key: "p" + p.id, x: p.x, y: p.y, need: Math.max(mine ? 30 : 45, 1.8 * foe + 15), value: (mine ? 75 : 85) - (p.x > 60 ? 30 : 0) - (late ? 30 : 0), spread: foe < 5 ? 2 : 0 });
  }
  if (time < 128) for (const m of state.mines) {
    if (m.stock <= 5) continue;
    const foe = threat(m.x, m.y, 8);
    tasks.push({ key: "m" + m.id, x: m.x, y: m.y, need: Math.max(48, 2.3 * foe + 15), value: 80 - (m.x > 55 ? 30 : 0) - (late ? 40 : 0), spread: 0 });
  }
  /* enemy clusters: gather a clearly bigger force or leave them alone */
  const done = [];
  for (const f of foes.slice().sort((a, b) => b.n - a.n)) {
    if (done.length >= 7 || (time > 138 && f.x > 40) || f.age > 3 || f.n < 8 || done.some(d => dist(d.x, d.y, f.x, f.y) < 7)) continue;
    done.push(f);
    if (dist(f.x, f.y, EHQ.x, EHQ.y) < 12) continue;
    const size = threat(f.x, f.y, 9), home = f.x < 48;
    tasks.push({ key: "f" + Math.round(f.x / 8) + "_" + Math.round(f.y / 8), x: f.x, y: f.y, need: size * Math.min(f.x < 32 ? 0.85 : home ? 1.2 : 1.55, squads.some(q => q.engaged > 0.25 && dist(q.x, q.y, f.x, f.y) < 8) ? 0.95 : 2) + 15, size, value: (home ? 100 : 62) - (f.x > 66 ? 25 : 0), spread: 0, fight: true });
  }

  while (tasks.length) {
    /* take the task with the best value per travel distance that can still be filled */
    let best = null, bestScore = 0, bestTeam = null;
    for (const t of tasks) {
      const near = pool.filter(p => !p.used && p.left >= 10)
        .map(p => ({ p, d: dist(p.x, p.y, t.x, t.y) - (memory.job[p.id] === t.key || dist(p.q.tx, p.q.ty, t.x, t.y) < 2.5 ? 7 : 0) }))
        .sort((a, b) => a.d - b.d);
      const reach = t.key === "crate" ? 45 : t.fight && t.x > 34 ? 32 : 70;
      let have = 0, far = 0;
      const team = [];
      for (const c of near) {
        if (have >= t.need || c.d > reach) break;
        team.push(c.p); have += c.p.left * (0.35 + 0.65 * c.p.q.hp); far = c.d;
      }
      if (have < t.need * 0.95) continue;
      const score = t.value / (14 + Math.max(0, far));
      if (score > bestScore) { bestScore = score; best = t; bestTeam = team; }
    }
    if (!best) break;
    tasks.splice(tasks.indexOf(best), 1);
    let need = best.need;
    const foe = threat(best.x, best.y, 8);
    let gx = best.x, gy = best.y;
    if (best.fight && (best.x > 22 || best.size > 250)) {
      /* never trickle in: meet 9 cells short of the enemy until the group is big enough */
      let ready = 0, cx = 0, cy = 0, w = 0, engaged = false;
      for (const p of bestTeam) {
        const m = power(p.q);
        if (dist(p.x, p.y, best.x, best.y) <= 12) ready += m;
        if (p.q.engaged > 0.25) engaged = true;
        cx += p.x * m; cy += p.y * m; w += m;
      }
      if (!engaged && ready < Math.min(best.size * 1.05, best.need * 0.9)) {
        const dx = cx / w - best.x, dy = cy / w - best.y, l = Math.sqrt(dx * dx + dy * dy);
        if (l > 9) { gx = best.x + 9 * dx / l; gy = best.y + 9 * dy / l; }
      }
    }
    for (const p of bestTeam) {
      const amount = Math.max(best.fight ? 80 : 12, Math.ceil(need / (0.35 + 0.65 * p.q.hp)));
      let stance = travel(p, gx, gy);
      if (foe > 5 && dist(p.x, p.y, best.x, best.y) < 6 && best.x < 60 && grid[best.y | 0][best.x | 0] === "m") stance = "hold";
      if (slots > 1 && amount >= 10 && p.left >= amount + Math.max(25, 0.35 * amount)) {
        orders.push({ type: "split", squad: p.id, count: amount, x: gx, y: gy, stance, spread: best.spread });
        slots--; p.left -= amount; need = 0;
      } else {
        go(p, gx, gy, stance, best.spread, best.key);
        need -= power(p.q);
      }
      if (need <= 0) break;
    }
  }

  /* ---- everyone else paints ---- */
  const tiles = [];
  for (let ty = 0; ty < 6; ty++) for (let tx = 0; tx < 9; tx++) {
    const x0 = 11 + tx * 8, x1 = Math.min(85, x0 + 8), y0 = Math.floor(ty * 7.5), y1 = Math.floor((ty + 1) * 7.5);
    let gain = 0, own = 0, sx = 0, sy = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (terrain[y][x] === "#" || terrain[y][x] === "~" || (x > 78 && dist(x, y, EHQ.x, EHQ.y) < 9)) continue;
      const c = grid[y][x];
      if (c === "m") { own++; continue; }
      const w = c === "e" ? 2 : 1;
      gain += w; sx += w * (x + 0.5); sy += w * (y + 0.5);
    }
    tiles.push({ tx, ty, gain, own, x: gain ? sx / gain : x0 + 4, y: gain ? sy / gain : y0 + 3.5, taken: 0 });
  }
  const tileAt = (tx, ty) => tx >= 0 && tx < 9 && ty >= 0 && ty < 6 ? tiles[ty * 9 + tx] : null;
  for (const t of tiles) {
    let link = t.own;
    for (const [dx, dy] of SIDES) { const n = tileAt(t.tx + dx, t.ty + dy); if (n) link += n.own; }
    t.link = t.tx === 0 || link > 8 ? 1 : 0.12;
    t.foe = threat(t.x, t.y, 9);
  }

  const free = pool.filter(p => !p.used).sort((a, b) => b.left - a.left);
  const wanted = time > 115 ? 22 : time > 6 ? 14 : 6;
  /* big idle squads break up to cover more ground when nothing threatens them */
  for (const p of free) {
    const part = Math.floor(p.left / 2);
    if (slots > 1 && 24 - slots < wanted && part >= (time > 115 ? 30 : 80) && threat(p.x, p.y, 14) < 0.3 * part) {
      orders.push({ type: "split", squad: p.id, count: part, x: p.x, y: clamp(p.y + (p.y < 22.5 ? 9 : -9), 3, 42), spread: 5 });
      slots--; p.left -= part;
    }
  }
  for (const p of free) {
    const q = p.q, mass = power(q);
    if (q.count < 25) {
      let into = null, bd = 12;
      for (const a of squads) if (a.id !== q.id && a.count >= 25) { const d = dist(a.x, a.y, q.x, q.y); if (d < bd) { bd = d; into = a; } }
      if (into) { orders.push({ type: "merge", squad: p.id, into: into.id }); continue; }
    }
    const near = threat(q.x, q.y, 8);
    if (time < 143 && near > 12 && near > 1.1 * friends(q.x, q.y, 7)) {
      /* outmatched: fall back toward a larger friendly force, or away from the enemy */
      let fx = 0, fy = 0, w = 0;
      for (const f of foes) if (dist(q.x, q.y, f.x, f.y) <= 8) { fx += f.x * f.n; fy += f.y * f.n; w += f.n; }
      fx /= w; fy /= w;
      let ally = null, ad = 25;
      for (const a of squads) if (a.id !== q.id && a.count > q.count * 0.8 && a.x < q.x + 8) { const d = dist(a.x, a.y, q.x, q.y); if (d > 3 && d < ad) { ad = d; ally = a; } }
      if (ally && dist(ally.x, ally.y, fx, fy) > dist(q.x, q.y, fx, fy)) go(p, ally.x, ally.y, "march", 0, "run");
      else {
        const dx = q.x - fx, dy = q.y - fy, l = Math.sqrt(dx * dx + dy * dy) || 1;
        go(p, q.x + 8 * dx / l - 4, q.y + 8 * dy / l, "march", 0, "run");
      }
      continue;
    }
    let best = null, bs = -1e9;
    for (const t of tiles) {
      if (t.gain < 4 || t.foe > 0.7 * mass) continue;
      const d = dist(q.x, q.y, t.x, t.y);
      let s = t.gain * t.link / (1 + t.taken) / (10 + d);
      if (memory.job[p.id] === "t" + t.tx + "_" + t.ty) s *= 1.45;
      if (time > 138 && d > (150 - time) * 1.6 + 4) s *= 0.15;
      if (s > bs) { bs = s; best = t; }
    }
    if (!best) { go(p, clamp(q.x - 5, 12, 80), q.y, "assault", 3, "idle"); continue; }
    best.taken += 1 + mass / 150;
    for (const [dx, dy] of SIDES) { const n = tileAt(best.tx + dx, best.ty + dy); if (n) n.taken += 0.3; }
    const spread = threat(best.x, best.y, 12) > 0.25 * mass ? 2 : clamp(Math.sqrt(q.count) * 0.65, 4, 11);
    const stance = dist(q.x, q.y, best.x, best.y) > 16 ? travel(p, best.x, best.y) : "assault";
    go(p, best.x, best.y, stance, spread, "t" + best.tx + "_" + best.ty);
  }
  memory.job = jobs;

  /* ---- reinforcements: keep a moderate army, bank the rest, empty the bank before the match ends ---- */
  const supply = Math.floor(me.supply);
  const count = Math.min(60, supply, 2500 - me.units);
  if (count >= 10 && (me.units < 1650 || supply > 300 || (time > 95 && time < 146) || foes.reduce((s, f) => s + f.n, 0) > 0.6 * me.units)) {
    let target = null, bd = 1e9;
    for (const q of squads) { const d = dist(q.x, q.y, HQ.x, HQ.y); if (d < bd && q.count < 500) { bd = d; target = q; } }
    if (target && (bd < 30 || squads.length >= 22)) orders.push({ type: "reinforce", squad: target.id, count });
    else if (squads.length < 24) {
      let best = null, bs = 0;
      for (const t of tiles) { const s = t.gain * t.link / (1 + t.taken) / (10 + dist(HQ.x, HQ.y, t.x, t.y)); if (s > bs) { bs = s; best = t; } }
      orders.push({ type: "reinforce", count, x: best ? best.x : 30, y: best ? best.y : 22.5, spread: 4 });
    } else if (target) orders.push({ type: "reinforce", squad: target.id, count });
  }
  return orders.slice(0, 64);
}
