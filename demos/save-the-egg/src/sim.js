const SIM = (() => {
  const LIM = { budget: 300, maxNodes: 60, maxMembers: 120, zoneX: 220, zoneTop: 320, minLength: 15,
    eggYMin: 34, eggYMax: 240, anchorCost: 4, gussetCost: 4, energy: 100, repairKits: 3,
    restMin: 0.8, restMax: 1.2, tensionMin: 0.7, tensionMax: 1.3, tensionRate: 1.2,
    designMs: 1000, tickMs: 60, hangMs: 500, maxStrikes: 3, tickHz: 20 };
  const MAT = {
    beam:   { cost: 0.10, mass: 0.004, k: 1.5e7, c: 140, tension: 60e3,  compression: 60e3,  buckle: 105, bend: 1.3e6, r: 5, maxLength: 220 },
    plate:  { cost: 0.20, mass: 0.008, k: 2.4e7, c: 220, tension: 110e3, compression: 110e3, buckle: 130, bend: 5.0e6, r: 8, maxLength: 160 },
    spring: { cost: 0.12, mass: 0.004, k: 5.0e4, c: 26,  tension: 32e3,  compression: 32e3,  buckle: 1e9, bend: 2.5e6, r: 6, maxLength: 160 },
    rope:   { cost: 0.03, mass: 0.001, k: 6.0e6, c: 60,  tension: 45e3,  compression: 0,     buckle: 1e9, bend: 4.0e6, r: 3, maxLength: 320 } };
  const JOINT = 95e3, GUSSET = 210e3, ANCHOR = 80e3, EGG_F = 25e3, EGG_RATE = 900;
  const ROUNDS = [];
  for (let l = 1; l <= 3; l++) ROUNDS.push({ kind: 'press', level: l }, { kind: 'ball', level: l }, { kind: 'quake', level: l });
  ROUNDS.push({ kind: 'press', level: 4 });
  const PRESS_F = [0, 60e3, 125e3, 260e3, 3e6], BALL_M = [0, 2.2, 6, 15], QUAKE_A = [0, 15, 30, 52];
  const SETTLE = 1.4, INTRO = 0.9, ACTION = 4.4, ROUND_T = INTRO + ACTION, TAIL = 2.6, MIN_SHOW = 20.6;
  const FPS = 60, SUB = 16, DT = 1 / (FPS * SUB), IDT2 = 1 / (DT * DT), G = 980;
  const PLAT = 300, FLOOR = -170, PRESS_TOP = 440, PRESS_W = 275;
  const EGG = [[0, 2, 36], [0, 14, 32.5], [0, 25, 27], [0, 34, 21]];
  const PI = Math.PI;
  function dsin(x) {
    x -= Math.floor((x + PI) / (2 * PI)) * 2 * PI;
    if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
    const q = x * x;
    return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156))))));
  }
  const dcos = x => dsin(x + PI / 2);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sm = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
  function rng(s) { s = (s ^ 0x9e3779b9) >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const segT = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; return l < 1e-9 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); };

  function validate(bp) {
    const bad = m => ({ ok: false, reason: m }), num = v => typeof v === 'number' && Number.isFinite(v);
    if (!bp || typeof bp !== 'object') return bad('design() must return an object { nodes, members, egg }');
    if (!Array.isArray(bp.nodes) || !Array.isArray(bp.members)) return bad('blueprint needs "nodes" and "members" arrays');
    if (bp.nodes.length > LIM.maxNodes) return bad(`too many nodes: ${bp.nodes.length} / ${LIM.maxNodes}`);
    if (bp.members.length > LIM.maxMembers) return bad(`too many members: ${bp.members.length} / ${LIM.maxMembers}`);
    if (!bp.members.length) return bad('blueprint has no members');
    const eggY = bp.egg === undefined || bp.egg === null || bp.egg.y === undefined ? LIM.eggYMin : bp.egg.y;
    if (!num(eggY) || eggY < LIM.eggYMin || eggY > LIM.eggYMax) return bad(`egg.y must be ${LIM.eggYMin}..${LIM.eggYMax}, got ${eggY}`);
    let cost = 0; const nodes = [], members = [], used = new Set(), seen = new Set();
    for (let i = 0; i < bp.nodes.length; i++) {
      const n = bp.nodes[i];
      if (!n || !num(n.x) || !num(n.y)) return bad(`node ${i}: x and y must be finite numbers`);
      if (Math.abs(n.x) > LIM.zoneX || n.y < 0 || n.y > LIM.zoneTop) return bad(`node ${i} (${n.x}, ${n.y}) is outside the build zone x ±${LIM.zoneX}, y 0..${LIM.zoneTop}`);
      if (n.anchor && n.y > 4) return bad(`node ${i}: only nodes with y <= 4 can be anchored`);
      cost += (n.anchor ? LIM.anchorCost : 0) + (n.gusset ? LIM.gussetCost : 0);
      nodes.push({ x: n.x, y: n.y, anchor: !!n.anchor, gusset: !!n.gusset });
    }
    for (let i = 0; i < bp.members.length; i++) {
      const m = bp.members[i];
      if (!m || !Object.prototype.hasOwnProperty.call(MAT, m.type)) return bad(`member ${i}: unknown type "${m && m.type}", use beam, plate, spring or rope`);
      const ok = v => Number.isInteger(v) && v >= 0 && v < nodes.length;
      if (!ok(m.a) || !ok(m.b)) return bad(`member ${i}: a and b must be node indexes 0..${nodes.length - 1}`);
      if (m.a === m.b) return bad(`member ${i}: connects node ${m.a} to itself`);
      const key = Math.min(m.a, m.b) + '-' + Math.max(m.a, m.b);
      if (seen.has(key)) return bad(`member ${i}: nodes ${m.a} and ${m.b} are already connected`);
      seen.add(key);
      const A = nodes[m.a], B = nodes[m.b], L = Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2), M = MAT[m.type];
      if (L < LIM.minLength || L > M.maxLength) return bad(`member ${i} (${m.type}) is ${L.toFixed(1)} long, allowed ${LIM.minLength}..${M.maxLength}`);
      const rest = m.rest === undefined ? 1 : m.rest;
      if (!num(rest) || rest < LIM.restMin || rest > LIM.restMax) return bad(`member ${i}: rest must be ${LIM.restMin}..${LIM.restMax}`);
      if (rest !== 1 && (m.type === 'beam' || m.type === 'plate')) return bad(`member ${i}: only springs and ropes can have a rest scale`);
      for (const c of EGG) {
        const t = segT(0, eggY + c[1], A.x, A.y, B.x, B.y), dx = A.x + (B.x - A.x) * t, dy = A.y + (B.y - A.y) * t - eggY - c[1];
        if (Math.sqrt(dx * dx + dy * dy) < c[2] + M.r - 2) return bad(`member ${i} (${m.type}) overlaps the egg at its start position`);
      }
      used.add(m.a); used.add(m.b); cost += L * M.cost;
      members.push({ a: m.a, b: m.b, type: m.type, rest });
    }
    for (let i = 0; i < nodes.length; i++) if (!used.has(i)) return bad(`node ${i} is not connected to any member`);
    if (cost > LIM.budget + 1e-6) return bad(`over budget: ${cost.toFixed(1)} / ${LIM.budget} points`);
    return { ok: true, cost, blueprint: { nodes, members, egg: { y: eggY } } };
  }

  // One side. Both sides run this same code in local coordinates with the same script.
  class Side {
    constructor(bp, script, id) {
      this.id = id; this.script = script; this.events = []; this.t = 0; this.topo = []; this.dirty = true;
      this.N = []; this.M = []; this.energy = LIM.energy; this.kits = LIM.repairKits; this.brokenMembers = 0; this.brokenJoints = 0;
      for (const n of bp.nodes) this.addNode(n.x, n.y, n.anchor, n.gusset);
      for (const m of bp.members) this.addMember(m.a, m.b, m.type, m.rest, 0);
      this.masses();
      this.egg = { x: 0, y: bp.egg.y, a: 0, vx: 0, vy: 0, va: 0, px: 0, py: 0, pa: 0, w: 1, wi: 1 / 560, f: 0, fm: 0, hp: 100, dead: 0, lastCrack: 100, cx: 0, cy: 30, peak: 0 };
      this.press = { on: 0, y: PRESS_TOP, v: 0, py: 0, m: 3, f: 0, touch: 0 };
      this.ball = { on: 0, x: 0, y: 900, vx: 0, vy: 0, px: 0, py: 0, m: 1, r: 34, L: 430, ax: 0, ay: 560, hitT: -1 };
      this.gx = 0; this.gy = 0; this.pgx = 0; this.pgy = 0; this.frames = [];
      this.sep = new Map(); this.anyBreak = false; this.roundNo = -1;
    }
    addNode(x, y, anchor, gusset) { this.N.push({ x, y, px: x, py: y, vx: 0, vy: 0, w: 1, ax: x, ay: y, anchor, gusset, load: 0, lf: 0, hp: 1, af: 0 }); return this.N.length - 1; }
    addMember(a, b, type, rest, gen) {
      const A = this.N[a], B = this.N[b], L = Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2);
      this.M.push({ a, b, type, mat: MAT[type], L0: L, scale: rest, target: rest, gen, dead: false, f: 0, fi: 0, bend: 0, bi: 0, s: 0, hp: 1, ct: 0.5, born: this.t });
      return this.M.length - 1;
    }
    masses() {
      const m = new Array(this.N.length).fill(0);
      for (const q of this.M) if (!q.dead) { const h = q.L0 * q.mat.mass / 2; m[q.a] += h; m[q.b] += h; }
      this.N.forEach((n, i) => { n.w = 1 / Math.max(0.18, m[i]); n.deg = 0; });
      for (const q of this.M) if (!q.dead) { this.N[q.a].deg++; this.N[q.b].deg++; }
      this.dirty = true;
    }
    ev(type, x, y, mag) { this.events.push({ t: this.t, side: this.id, type, x, y, mag }); }
    eggPush(rx, ry, nx, ny, pen, wo, k, c, ox, oy, mu, out) {
      const e = this.egg, rn = rx * ny - ry * nx, w = e.w + rn * rn * e.wi + wo, da = e.a - e.pa;
      const dx = e.x - e.px - ry * da - ox, dy = e.y - e.py + rx * da - oy, dn = dx * nx + dy * ny, g = c / (k * DT);
      let l = (pen - g * dn) / ((1 + g) * w + IDT2 / k); if (l < 0) l = 0;
      const tx = -ny, ty = nx, rt = rx * ty - ry * tx, wt = e.w + rt * rt * e.wi + wo;
      const lt = clamp(-(dx * tx + dy * ty) / wt, -mu * l, mu * l), jx = nx * l + tx * lt, jy = ny * l + ty * lt;
      e.x += jx * e.w; e.y += jy * e.w; e.a += (rx * jy - ry * jx) * e.wi;
      const F = l * IDT2; if (F > e.fm) { e.fm = F; e.cxn = -nx; e.cyn = -ny; }
      e.touch = 1; out[0] = jx; out[1] = jy; return F;
    }
    machine(t) {
      const r = this.script.at(t), P = this.press, B = this.ball;
      if (r.no !== this.roundNo) {
        this.roundNo = r.no;
        if (r.kind === 'press') { P.on = 1; P.y = PRESS_TOP; P.v = 0; P.touch = 0; P.m = r.level === 4 ? 40 : 3; }
        if (r.kind === 'ball') { B.on = 1; B.m = BALL_M[r.level] * r.power; B.r = 26 + r.level * 5; B.ay = r.low + B.L; B.held = 1; const a = 1.28 * r.dir; B.x = dsin(a) * B.L; B.y = B.ay - dcos(a) * B.L; B.vx = B.vy = 0; }
      }
      this.pgx = this.gx; this.pgy = this.gy; this.gx = this.gy = 0;
      if (r.kind === 'quake' && r.act > 0) {
        const env = sm(r.act / 0.5) * sm((ACTION - r.act) / 0.6) * QUAKE_A[r.level] * r.power;
        for (const h of r.waves) { this.gx += env * h.a * dsin(2 * PI * h.f * r.act + h.p); this.gy += env * 0.22 * h.a * dsin(2 * PI * h.f * 1.7 * r.act + h.p * 2); }
      }
      if (P.on) {
        const down = r.kind === 'press' && r.act > 0, vt = down ? -170 : (r.kind === 'press' ? 0 : 420);
        const F = down ? PRESS_F[r.level] * r.power * (0.12 + 0.88 * sm(r.act / 3.4)) : 4e5;
        P.f = clamp(2500 * P.m * (vt - P.v), -F, F); P.v += P.f / P.m * DT; P.py = P.y; P.y += P.v * DT;
        if (P.y > PRESS_TOP) { P.y = PRESS_TOP; P.v = 0; if (r.kind !== 'press') P.on = 0; }
      }
      if (B.on) {
        B.px = B.x; B.py = B.y;
        if (r.kind === 'ball') {
          if (r.act > 0) B.held = 0;
          if (!B.held) { B.vy -= G * 1.25 * DT; B.x += B.vx * DT; B.y += B.vy * DT; }
        } else { B.y += 700 * DT; if (B.y > 800) B.on = 0; }
      }
      return r;
    }
    step() {
      const r = this.machine(this.t), N = this.N, M = this.M, e = this.egg, P = this.press, B = this.ball, out = [0, 0];
      const gdx = this.gx - this.pgx, gdy = this.gy - this.pgy, live = !e.dead, ballLive = B.on && r.kind === 'ball' && !B.held;
      for (const n of N) { n.vy -= G * DT; n.px = n.x; n.py = n.y; n.x += n.vx * DT; n.y += n.vy * DT; n.load = 0; n.af = 0; }
      if (live) { e.vy -= G * DT; e.px = e.x; e.py = e.y; e.pa = e.a; e.x += e.vx * DT; e.y += e.vy * DT; e.a += e.va * DT; e.fm = 0; e.touch = 0; }
      for (const m of M) {
        if (m.dead) continue;
        m.fi = 0; m.bi = 0;
        if (m.scale !== m.target) m.scale += clamp(m.target - m.scale, -LIM.tensionRate * DT, LIM.tensionRate * DT);
        const a = N[m.a], b = N[m.b], dx = a.x - b.x, dy = a.y - b.y, L = Math.sqrt(dx * dx + dy * dy) || 1e-6, C = L - m.L0 * m.scale;
        if (m.type === 'rope' && C <= 0) continue;
        const nx = dx / L, ny = dy / L, k = m.mat.k / m.L0, g = m.mat.c / (k * DT);
        const dC = nx * (a.x - a.px - b.x + b.px) + ny * (a.y - a.py - b.y + b.py);
        let l = (-C - g * dC) / ((1 + g) * (a.w + b.w) + IDT2 / k);
        if (m.type === 'rope' && l > 0) l = 0;
        a.x += nx * l * a.w; a.y += ny * l * a.w; b.x -= nx * l * b.w; b.y -= ny * l * b.w; m.fi = -l * IDT2;
      }
      const eR = 62, es = dsin(e.a), ec = dcos(e.a);
      if (live || ballLive) for (const m of M) {
        if (m.dead) continue;
        const a = N[m.a], b = N[m.b], R = m.mat.r;
        if (live && !(Math.min(a.x, b.x) - R > e.x + eR || Math.max(a.x, b.x) + R < e.x - eR || Math.min(a.y, b.y) - R > e.y + eR || Math.max(a.y, b.y) + R < e.y - eR)) {
          for (const q of EGG) {
            const rx0 = -es * q[1], ry0 = ec * q[1], cx = e.x + rx0, cy = e.y + ry0, t = segT(cx, cy, a.x, a.y, b.x, b.y);
            const dx = cx - a.x - (b.x - a.x) * t, dy = cy - a.y - (b.y - a.y) * t, d = Math.sqrt(dx * dx + dy * dy), pen = q[2] + R - d;
            if (pen <= 0 || d < 1e-6) continue;
            const nx = dx / d, ny = dy / d, u = 1 - t, wo = u * u * a.w + t * t * b.w;
            const ox = u * (a.x - a.px) + t * (b.x - b.px), oy = u * (a.y - a.py) + t * (b.y - b.py);
            m.bi += this.eggPush(rx0 - nx * q[2], ry0 - ny * q[2], nx, ny, Math.min(pen, 6), wo, 4e4, 150, ox, oy, 0.5, out) * t * u; m.ct = t;
            a.x -= out[0] * u * a.w; a.y -= out[1] * u * a.w; b.x -= out[0] * t * b.w; b.y -= out[1] * t * b.w;
          }
        }
        if (ballLive) {
          const t = segT(B.x, B.y, a.x, a.y, b.x, b.y), sx = a.x + (b.x - a.x) * t, sy = a.y + (b.y - a.y) * t, dx = B.x - sx, dy = B.y - sy, d = Math.sqrt(dx * dx + dy * dy), pen = B.r + R - d;
          if (pen > 0 && d > 1e-6) {
            const nx = dx / d, ny = dy / d, u = 1 - t, wb = 1 / B.m, w = wb + u * u * a.w + t * t * b.w, k = 1.2e5, g = 200 / (k * DT);
            const dn = nx * (B.x - B.px - u * (a.x - a.px) - t * (b.x - b.px)) + ny * (B.y - B.py - u * (a.y - a.py) - t * (b.y - b.py));
            const l = Math.max(0, (Math.min(pen, 8) - g * dn) / ((1 + g) * w + IDT2 / k)), F = l * IDT2;
            B.x += nx * l * wb; B.y += ny * l * wb; a.x -= nx * l * u * a.w; a.y -= ny * l * u * a.w; b.x -= nx * l * t * b.w; b.y -= ny * l * t * b.w;
            m.bi += F * t * u; m.ct = t;
            if (F > 6e3 && this.t - B.hitT > 0.22) { B.hitT = this.t; this.ev('hit', sx, sy, Math.min(1, F / 6e4)); }
          }
        }
      }
      if (ballLive) {
        if (live) for (const q of EGG) {
          const rx0 = -es * q[1], ry0 = ec * q[1], dx = e.x + rx0 - B.x, dy = e.y + ry0 - B.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6, pen = q[2] + B.r - d;
          if (pen <= 0) continue;
          this.eggPush(rx0 - dx / d * q[2], ry0 - dy / d * q[2], dx / d, dy / d, Math.min(pen, 8), 1 / B.m, 4e4, 150, B.x - B.px, B.y - B.py, 0.3, out);
          B.x -= out[0] / B.m; B.y -= out[1] / B.m;
        }
        const dx = B.x - B.ax, dy = B.y - B.ay, d = Math.sqrt(dx * dx + dy * dy);
        if (d > B.L) { B.x = B.ax + dx / d * B.L; B.y = B.ay + dy / d * B.L; }
      }
      if (P.on) {
        const wp = 1 / P.m;
        for (const n of N) {
          const pen = n.y + 5 - P.y;
          if (pen <= 0 || pen > 45 || Math.abs(n.x) > PRESS_W) continue;
          const l = Math.min(pen, 8) / (wp + n.w + IDT2 / 5e4); n.y -= l * n.w; P.y += l * wp; n.load += l * IDT2;
          n.x -= clamp(n.x - n.px, -0.4 * l * n.w, 0.4 * l * n.w);
          if (!P.touch) { P.touch = 1; this.ev('press', n.x, n.y, 0.6); }
        }
        if (live) for (const q of EGG) {
          const rx = -es * q[1], ry = ec * q[1] + q[2], pen = e.y + ry - P.y;
          if (pen <= 0) continue;
          this.eggPush(rx, ry, 0, -1, Math.min(pen, 8), wp, 4e4, 150, 0, P.y - P.py, 0.4, out); P.y -= out[1] * wp;
        }
      }
      if (this.anyBreak) this.debris();
      for (const n of N) {
        if (n.anchor) {
          const dx = n.ax + this.gx - n.x, dy = n.ay + this.gy - n.y, q = 1 / (n.w + IDT2 / 4e5);
          n.x += dx * q * n.w; n.y += dy * q * n.w; n.af = Math.sqrt(dx * dx + dy * dy) * q * IDT2; continue;
        }
        const over = Math.abs(n.x - this.gx) < PLAT;
        if (over && n.y > -40) {
          const pen = this.gy - n.y; if (pen <= 0) continue;
          n.y += pen; const f = 0.65 * pen; n.x -= clamp(n.x - n.px - gdx, -f, f);
        } else if (over) n.x = this.gx + (n.x < 0 ? -PLAT : PLAT);
        else if (n.y < FLOOR + 3) { n.y = FLOOR + 3; n.x = n.px; }
      }
      if (live) {
        const over = Math.abs(e.x - this.gx) < PLAT, gy = over && e.y > -20 ? this.gy : FLOOR;
        for (const q of EGG) {
          const rx = -es * q[1], ry = ec * q[1] - q[2], pen = gy - e.y - ry;
          if (pen > 0) this.eggPush(rx, ry, 0, 1, Math.min(pen, 8), 0, 4e4, 150, over ? gdx : 0, over ? gdy : 0, 0.5, out);
        }
      }
      const lim = 5000 * DT;
      for (const n of N) { n.vx = clamp(n.x - n.px, -lim, lim) / DT * 0.9997; n.vy = clamp(n.y - n.py, -lim, lim) / DT * 0.9997; }
      if (P.on) P.v = clamp((P.y - P.py) / DT, -900, 900);
      if (ballLive) { B.vx = (B.x - B.px) / DT; B.vy = (B.y - B.py) / DT; }
      if (live) {
        e.vx = clamp(e.x - e.px, -lim, lim) / DT; e.vy = clamp(e.y - e.py, -lim, lim) / DT; e.va = clamp((e.a - e.pa) / DT, -40, 40) * (e.touch ? 0.997 : 1);
        e.f += (e.fm - e.f) * 0.3;
        if (e.y < FLOOR + 60 && e.hp > 0) { e.hp = 0; e.dead = this.t; this.ev("eggbreak", e.x, e.y, 1); }
        else if (e.f > EGG_F) {
          e.hp -= Math.min(6, e.f / EGG_F - 1) * EGG_RATE * DT;
          if (e.lastCrack - e.hp > 7 || (e.lastCrack === 100 && e.hp < 98.5)) { e.lastCrack = e.hp; this.ev('crack', e.x + e.cxn * 32, e.y + e.cyn * 36, clamp(1 - e.hp / 100, 0, 1)); }
          if (e.hp <= 0) { e.hp = 0; e.dead = this.t; this.ev('eggbreak', e.x, e.y, 1); }
        }
      }
      this.damage();
      this.t += DT;
    }
    debris() {
      const N = this.N, M = this.M;
      for (let j = 0; j < M.length; j++) {
        const m = M[j]; if (m.dead || m.type === 'rope' || m.type === 'spring') continue;
        const a = N[m.a], b = N[m.b], R = m.mat.r + 3, x0 = Math.min(a.x, b.x) - R, x1 = Math.max(a.x, b.x) + R, y0 = Math.min(a.y, b.y) - R, y1 = Math.max(a.y, b.y) + R;
        for (let i = 0; i < N.length; i++) {
          if (i === m.a || i === m.b) continue;
          const n = N[i], key = i * 1024 + j;
          if (n.x < x0 || n.x > x1 || n.y < y0 || n.y > y1) { if (this.sep.get(key) === 0) this.sep.set(key, 1); continue; }
          const t = segT(n.x, n.y, a.x, a.y, b.x, b.y), u = 1 - t, dx = n.x - a.x * u - b.x * t, dy = n.y - a.y * u - b.y * t, d = Math.sqrt(dx * dx + dy * dy), pen = R - d;
          if (pen <= 0) { if (this.sep.get(key) === 0) this.sep.set(key, 1); continue; }
          if (!this.sep.get(key)) { if (!this.sep.has(key)) this.sep.set(key, pen > 2.5 ? 0 : 1); continue; }
          if (d < 1e-6) continue;
          const l = Math.min(pen, 2) / (n.w + u * u * a.w + t * t * b.w + IDT2 / 1e5), nx = dx / d, ny = dy / d;
          n.x += nx * l * n.w; n.y += ny * l * n.w; a.x -= nx * l * u * a.w; a.y -= ny * l * u * a.w; b.x -= nx * l * t * b.w; b.y -= ny * l * t * b.w;
        }
      }
    }
    damage() {
      const N = this.N, M = this.M;
      let changed = false;
      for (let j = 0, J = M.length; j < J; j++) {
        const m = M[j]; if (m.dead) continue;
        m.f += (m.fi - m.f) * 0.22; m.bend += (m.bi * m.L0 - m.bend) * 0.22;
        N[m.a].load += Math.abs(m.fi) * 0.5; N[m.b].load += Math.abs(m.fi) * 0.5;
        const q = m.mat, str = 0.6 + 0.4 * m.hp, bk = q.buckle / m.L0;
        const cap = m.f >= 0 ? q.tension : q.compression * Math.min(1, bk * bk);
        m.s = (cap ? Math.abs(m.f) / cap : 0) / str + m.bend / (q.bend * str);
        if (m.gen) continue;
        if (m.s > 0.65) m.hp = Math.max(0, m.hp - (Math.min(m.s, 2) - 0.65) * 0.9 * DT);
        if (m.s > 1 || m.hp <= 0) { this.snap(j); changed = true; }
      }
      for (let i = 0, I = N.length; i < I; i++) {
        const n = N[i]; n.lf += (n.load - n.lf) * 0.22;
        if (n.free) continue;
        const cap = (n.gusset ? GUSSET : JOINT) * (0.6 + 0.4 * n.hp), s = Math.max(n.lf / cap, n.anchor ? n.af / ANCHOR : 0); n.s = s;
        if (n.anchor && n.af > ANCHOR) { n.anchor = false; this.brokenJoints++; this.ev('joint', n.x, n.y, 0.9); changed = true; }
        if (s > 0.65) n.hp = Math.max(0, n.hp - (Math.min(s, 2) - 0.65) * 0.8 * DT);
        if (n.deg > 1 && (n.lf > cap || n.hp <= 0)) { this.split(i); changed = true; }
      }
      if (changed) this.masses();
    }
    snap(j) {
      const m = this.M[j], a = this.N[m.a], b = this.N[m.b], t = clamp(m.ct, 0.3, 0.7), u = 1 - t, x = a.x * u + b.x * t, y = a.y * u + b.y * t;
      m.dead = true; this.brokenMembers++; this.anyBreak = true;
      for (const end of [m.a, m.b]) {
        const c = this.addNode(x, y, false, false), n = this.N[c]; n.free = true;
        n.vx = a.vx * u + b.vx * t; n.vy = a.vy * u + b.vy * t + (end === m.a ? -30 : 30);
        const h = this.M[this.addMember(end, c, m.type, 1, 1)]; h.hp = 0.25; h.L0 = m.L0 * m.scale * (end === m.a ? t : u);
      }
      this.ev(m.type === 'rope' ? 'ropesnap' : 'snap', x, y, clamp(m.L0 / 160, 0.3, 1));
    }
    split(i) {
      let best = -1, f = -1; const n = this.N[i];
      this.M.forEach((m, j) => { if (!m.dead && (m.a === i || m.b === i) && Math.abs(m.f) > f) { f = Math.abs(m.f); best = j; } });
      const c = this.addNode(n.x, n.y, false, false), q = this.N[c], m = this.M[best]; q.vx = n.vx; q.vy = n.vy; q.free = true; q.torn = true;
      if (m.a === i) m.a = c; else m.b = c;
      n.hp = Math.max(n.hp, 0.45); n.lf *= 0.4; n.torn = true; this.anyBreak = true; this.brokenJoints++; this.ev('joint', n.x, n.y, 1);
    }
    act(cmd) {
      if (!cmd || typeof cmd !== 'object') return;
      if (Array.isArray(cmd.tension)) for (const q of cmd.tension.slice(0, 40)) {
        const m = q && this.M[q.member]; if (!m || m.dead || m.gen || (m.type !== 'rope' && m.type !== 'spring') || !Number.isFinite(q.scale)) continue;
        const s = clamp(q.scale, LIM.tensionMin, LIM.tensionMax), cost = Math.abs(s - m.target) * m.L0 * 0.25;
        if (cost > this.energy) continue; this.energy -= cost; m.target = s;
      }
      if (Array.isArray(cmd.repair) && this.script.at(this.t).act <= 0) for (const j of cmd.repair.slice(0, 10)) {
        const m = this.M[j]; if (!m || m.dead || m.gen || this.kits < 1) continue;
        const a = this.N[m.a], b = this.N[m.b]; if (m.hp > 0.98 && a.hp > 0.98 && b.hp > 0.98) continue;
        this.kits--; m.hp = a.hp = b.hp = 1; this.ev('repair', (a.x + b.x) / 2, (a.y + b.y) / 2, 0.5);
      }
    }
    view(opp) {
      const r = this.script.at(this.t), e = this.egg, P = this.press, B = this.ball;
      return { time: this.t, round: { index: r.no, kind: r.kind, level: r.level, phase: r.no < 0 ? 'settle' : r.act > 0 ? 'attack' : 'break', time: r.act },
        egg: { x: e.x, y: e.y, vx: e.vx, vy: e.vy, angle: e.a, integrity: e.hp, force: e.f },
        nodes: this.N.map(n => ({ x: n.x, y: n.y, vx: n.vx, vy: n.vy, health: n.hp, stress: n.s || 0, anchored: n.anchor })),
        members: this.M.map(m => ({ a: m.a, b: m.b, type: m.type, force: m.f, stress: m.s, health: m.hp, broken: m.dead || m.gen > 0, rest: m.L0 * m.scale, scale: m.scale })),
        machine: { press: P.on ? { y: P.y, v: P.v, force: Math.abs(P.f) } : null, ball: B.on ? { x: B.x, y: B.y, vx: B.vx, vy: B.vy, r: B.r } : null, ground: { x: this.gx, y: this.gy } },
        energy: this.energy, repairKits: this.kits, opponent: { integrity: opp.egg.hp, brokenMembers: opp.brokenMembers, brokenJoints: opp.brokenJoints } };
    }
    record() {
      if (this.dirty) {
        this.topo.push({ m: this.M.map(m => ({ a: m.a, b: m.b, type: m.type, dead: m.dead, gen: m.gen, L: m.L0, ct: m.ct })), n: this.N.map(n => ({ anchor: n.anchor, gusset: n.gusset, free: !!n.free, torn: !!n.torn })) });
        this.dirty = false;
      }
      const n = new Float32Array(this.N.length * 4), m = new Float32Array(this.M.length * 2);
      this.N.forEach((q, i) => { n[i * 4] = q.x; n[i * 4 + 1] = q.y; n[i * 4 + 2] = q.hp; n[i * 4 + 3] = q.s || 0; });
      this.M.forEach((q, i) => { m[i * 2] = q.hp; m[i * 2 + 1] = q.s; });
      const e = this.egg, P = this.press, B = this.ball;
      this.frames.push({ n, m, topo: this.topo.length - 1, egg: [e.x, e.y, e.a, e.hp, e.dead ? 1 : 0, e.f], press: P.on ? [P.y, Math.abs(P.f)] : null, ball: B.on ? [B.x, B.y, B.r, B.ax, Math.max(B.ay, B.y + 40)] : null, g: [this.gx, this.gy], bm: this.brokenMembers, bj: this.brokenJoints });
    }
  }

  function makeScript(seed) {
    const R = rng(seed), rounds = ROUNDS.map(q => ({ ...q, dir: R() < 0.5 ? -1 : 1, low: 95 + R() * 95, power: 0.88 + 0.24 * R(),
      waves: [0, 1, 2].map(i => ({ a: [0.6, 0.35, 0.25][i], f: [1.3, 2.4, 3.9][i] * (0.85 + 0.3 * R()), p: R() * 2 * PI })) }));
    let lastT = -1, last = null;
    return { at(t) {
      if (t === lastT) return last;
      const q = t - SETTLE, no = q < 0 ? -1 : Math.min(rounds.length - 1, Math.floor(q / ROUND_T));
      lastT = t; return last = no < 0 ? { no: -1, kind: 'settle', level: 0, act: q } : { no, ...rounds[no], act: q - no * ROUND_T - INTRO };
    } };
  }
  const MAX_T = SETTLE + ROUND_T * ROUNDS.length + 2;

  // ask(slot, view) resolves to an action or null. Physics never reads the clock.
  async function runMatch(seed, bps, ask, onProgress) {
    const script = makeScript(seed), S = [0, 1].map(i => new Side(bps[i], script, i));
    let end = MAX_T, f = 0;
    for (; f / FPS < end; f++) {
      if (f % (FPS / LIM.tickHz) === 0) {
        const v = [S[0].view(S[1]), S[1].view(S[0])], a = await Promise.all([ask(0, v[0]), ask(1, v[1])]);
        S[0].act(a[0]); S[1].act(a[1]);
      }
      for (const s of S) { s.record(); for (let k = 0; k < SUB; k++) s.step(); }
      const first = Math.min(...S.map(s => s.egg.dead || Infinity));
      if (first < Infinity) { const both = Math.max(...S.map(s => s.egg.dead || Infinity)); end = Math.min(MAX_T, Math.max(first + TAIL, Math.min(both + TAIL, MIN_SHOW))); }
      if (onProgress && f % 120 === 0) await onProgress(f / FPS);
    }
    const d = S.map(s => s.egg.dead || Infinity), hp = S.map(s => s.egg.hp);
    const winner = d[0] !== d[1] ? (d[0] > d[1] ? 0 : 1) : hp[0] === hp[1] ? -1 : hp[0] > hp[1] ? 0 : 1;
    let h = 2166136261;
    const mix = v => { h = Math.imul(h ^ (Math.round(v * 1000) | 0), 16777619) >>> 0; };
    for (const s of S) { for (const n of s.N) { mix(n.x); mix(n.y); } mix(s.egg.x); mix(s.egg.dead); }
    return { seed, winner, deaths: d, duration: (f - 1) / FPS, hash: h.toString(16).padStart(8, '0'), hp,
      sides: S.map(s => ({ frames: s.frames, topo: s.topo })), events: [...S[0].events, ...S[1].events].sort((a, b) => a.t - b.t || a.side - b.side) };
  }
  const info = () => ({ limits: { ...LIM }, materials: JSON.parse(JSON.stringify(MAT)), rounds: ROUNDS.map(r => ({ ...r })), strengths: { joint: JOINT, gussetJoint: GUSSET, anchor: ANCHOR, eggForce: EGG_F }, egg: { mass: 1, circles: EGG.map(c => c.slice()) }, gravity: G });
  return { LIM, MAT, ROUNDS, SETTLE, INTRO, ACTION, ROUND_T, FPS, PLAT, FLOOR, PRESS_W, PRESS_F, EGG, validate, runMatch, info, clamp, sm, rng };
})();
if (typeof module !== 'undefined') module.exports = SIM;
