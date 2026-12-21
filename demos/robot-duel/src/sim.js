/* ===== ROBOT DUEL SIMULATION ===== deterministic, no DOM, no wall clock ===== */
function detMath() {
  const PI = Math.PI, TAU = PI * 2, sqrt = Math.sqrt, floor = Math.floor;
  function wrap(a) { a = a - TAU * floor((a + PI) / TAU); return a; }
  function sin(x) {
    x = wrap(x);
    if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
    const q = x * x;
    return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210)))))));
  }
  function cos(x) { return sin(x + PI / 2); }
  function atan(x) {
    x = x / (1 + sqrt(1 + x * x)); x = x / (1 + sqrt(1 + x * x));
    const q = x * x;
    return 4 * x * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13))))));
  }
  function atan2(y, x) {
    if (x === 0 && y === 0) return 0;
    if (Math.abs(x) >= Math.abs(y)) return atan(y / x) + (x < 0 ? (y >= 0 ? PI : -PI) : 0);
    return (y > 0 ? PI / 2 : -PI / 2) - atan(x / y);
  }
  function hypot(a, b) { return sqrt(a * a + b * b); }
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  return { wrap, sin, cos, atan, atan2, hypot, rng };
}
const DM = detMath();

const RULES = {
  budget: 100, dt: 1 / 60, matchTime: 90, hazardTime: 30, zoneStart: 38, zoneEnd: 78, zoneFrom: 9.6, zoneTo: 1.6,
  arena: { halfWidth: 8, halfHeight: 5, cornerCut: 1.6 },
  tickLimitMs: 20, hangLimitMs: 1500, loadLimitMs: 3000, maxFaults: 30, maxSource: 65536,
  armorMaxPanel: 20, armorMaxTotal: 48, armorHpPerPoint: 2.6, armorAbsorb: 0.75, weaponShare: 0.24, wheelShare: 0.45,
  chassis: {
    light:  { cost: 12, core: 115, mass: 55,  radius: 0.62 },
    medium: { cost: 20, core: 140, mass: 85,  radius: 0.74 },
    heavy:  { cost: 30, core: 170, mass: 125, radius: 0.86 }
  },
  wheels: {
    slick:  { cost: 8,  speed: 6.4, force: 900,  grip: 9,  turn: 3.9, hp: 30, mass: 10 },
    treads: { cost: 14, speed: 4.4, force: 1750, grip: 26, turn: 2.9, hp: 60, mass: 26 },
    omni:   { cost: 15, speed: 5.2, force: 950,  grip: 11, turn: 3.6, hp: 26, mass: 14 }
  },
  weapons: {
    spinner: { cost: 28, hp: 55, mass: 22, reach: 0.40, arc: 0.70, damage: 26, pierce: 0.05, spinUp: 3.0, wear: 0.12 },
    hammer:  { cost: 24, hp: 45, mass: 18, reach: 0.80, arc: 0.45, damage: 15.7, pierce: 0.5, cooldown: 1.6 },
    flipper: { cost: 20, hp: 60, mass: 16, reach: 0.60, arc: 0.60, damage: 6.3, pierce: 0.4, cooldown: 2.5, landing: 6 },
    flamer:  { cost: 24, hp: 32, mass: 12, reach: 2.60, arc: 0.34, damage: 21, pierce: 0.45 },
    cannon:  { cost: 28, hp: 34, mass: 20, reach: 12.0, arc: 0.05, damage: 21.4, pierce: 0.15, cooldown: 1.7, ammo: 16 }
  },
  duplicateFactor: 1.5
};
const SIDES = ['front', 'right', 'rear', 'left'];
const MOUNT_ANGLE = { front: 0, right: Math.PI / 2, rear: Math.PI, left: -Math.PI / 2 };

function validateRobot(r) {
  const err = [], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!r || typeof r !== 'object' || Array.isArray(r)) return { ok: false, errors: ['`robot` is missing or is not an object.'], cost: 0 };
  const known = ['name', 'chassis', 'wheels', 'armor', 'weapons'];
  for (const k of Object.keys(r)) if (!known.includes(k)) err.push(`Unknown robot field "${k}".`);
  const items = []; let cost = 0;
  const add = (label, c) => { cost += c; items.push([label, c]); };
  if (typeof r.chassis === 'string' && own(RULES.chassis, r.chassis)) add(r.chassis + ' chassis', RULES.chassis[r.chassis].cost);
  else err.push(`Unknown chassis ${JSON.stringify(r.chassis)}. Use light, medium or heavy.`);
  if (typeof r.wheels === 'string' && own(RULES.wheels, r.wheels)) add(r.wheels, RULES.wheels[r.wheels].cost);
  else err.push(`Unknown wheels ${JSON.stringify(r.wheels)}. Use slick, treads or omni.`);
  const armor = { front: 0, right: 0, rear: 0, left: 0 }; let total = 0;
  if (r.armor !== undefined) {
    if (!r.armor || typeof r.armor !== 'object' || Array.isArray(r.armor)) err.push('`armor` must be an object: { front, right, rear, left }.');
    else for (const k of Object.keys(r.armor)) {
      const v = r.armor[k];
      if (!SIDES.includes(k)) err.push(`Unknown armor side "${k}".`);
      else if (!Number.isInteger(v) || v < 0 || v > RULES.armorMaxPanel) err.push(`armor.${k} must be a whole number from 0 to ${RULES.armorMaxPanel}.`);
      else { armor[k] = v; total += v; }
    }
  }
  if (total > RULES.armorMaxTotal) err.push(`Total armor is ${total}, the limit is ${RULES.armorMaxTotal}.`);
  if (total) add('armor', total);
  const weapons = [];
  if (r.weapons !== undefined && !Array.isArray(r.weapons)) err.push('`weapons` must be an array.');
  else {
    const list = r.weapons || [];
    if (list.length > 2) err.push(`${list.length} weapons listed, the limit is 2.`);
    list.slice(0, 2).forEach((w, i) => {
      if (!w || typeof w !== 'object') return err.push(`weapons[${i}] must be { type, mount }.`);
      if (typeof w.type !== 'string' || !own(RULES.weapons, w.type)) return err.push(`Unknown weapon ${JSON.stringify(w.type)}. Use ${Object.keys(RULES.weapons).join(', ')}.`);
      if (!SIDES.includes(w.mount)) return err.push(`weapons[${i}].mount must be front, right, rear or left.`);
      if (weapons[0] && weapons[0].mount === w.mount) return err.push(`Both weapons use the ${w.mount} mount.`);
      const dup = weapons[0] && weapons[0].type === w.type;
      add(w.type + (dup ? ' (duplicate)' : ''), Math.ceil(RULES.weapons[w.type].cost * (dup ? RULES.duplicateFactor : 1)));
      weapons.push({ type: w.type, mount: w.mount });
    });
  }
  if (cost > RULES.budget) err.push(`Over budget: ${cost} of ${RULES.budget} points (${items.map(i => i[0] + ' ' + i[1]).join(', ')}).`);
  return { ok: !err.length, errors: err, cost, items, spec: { name: typeof r.name === 'string' ? r.name.slice(0, 24) : '', chassis: r.chassis, wheels: r.wheels, armor, weapons } };
}

const SNAP = 32; // floats per robot in a recorded frame
class DuelSim {
  constructor(specs, seed) {
    this.seed = seed >>> 0; this.rand = DM.rng(this.seed ^ 0x51ED270B);
    this.tick = 0; this.time = 0; this.events = []; this.shots = []; this.over = null; this.shotId = 0;
    const R = this.rand, y = (R() - 0.5) * 4, a = (R() - 0.5) * 0.7;
    this.bots = specs.map((s, i) => this.makeBot(s, i, i ? 5.6 : -5.6, i ? -y : y, i ? DM.wrap(Math.PI + a) : a));
    const vx = 1.6 + R() * 1.6, vy = 1.3 + R() * 1.9, wx = 4.0 + R() * 1.6, wy = -(0.4 + R() * 2.4);
    this.vents = [[vx, vy, 0], [-vx, -vy, 0], [wx, wy, 1], [-wx, -wy, 1]].map(v => ({ x: v[0], y: v[1], radius: 0.95, group: v[2], phase: 'off', timer: 0 }));
    this.sawPhase = R() * Math.PI * 2; this.sawX = 2.6 + R() * 1.6;
    this.saws = [1, -1].map(s => ({ x: s * this.sawX, y: 0, radius: 0.55, active: false, sign: s }));
    this.zone = { radius: RULES.zoneFrom, damage: 0, active: false };
    this.moveSaws();
  }
  makeBot(s, id, x, y, angle) {
    const c = RULES.chassis[s.chassis], w = RULES.wheels[s.wheels]; let pts = 0; const armor = {}, armorMax = {};
    for (const k of SIDES) { pts += s.armor[k]; armor[k] = armorMax[k] = s.armor[k] * RULES.armorHpPerPoint; }
    const weapons = s.weapons.map(q => { const d = RULES.weapons[q.type]; return { type: q.type, mount: q.mount, hp: d.hp, hpMax: d.hp, cd: 0, spin: 0, heat: 0, jam: false, ammo: d.ammo || 0, wind: 0, anim: 9, on: false, acc: 0 }; });
    const mass = c.mass + w.mass + pts * 0.7 + weapons.reduce((m, q) => m + RULES.weapons[q.type].mass, 0);
    return { id, spec: s, x, y, z: 0, vx: 0, vy: 0, vz: 0, angle, omega: 0, mass, radius: c.radius, core: c.core, coreMax: c.core, armor, armorMax,
      wheel: { left: w.hp, right: w.hp }, wheelMax: w.hp, w, weapons, speed: w.speed * Math.sqrt(Math.sqrt(120 / mass)), stun: 0, air: false, tumble: 0,
      dealt: 0, taken: 0, ramCd: 0, sawCd: 0, dead: false, offline: false, throttle: 0, zapT: 0, burnT: 0, hitT: 0 };
  }
  ev(type, o) { o.type = type; o.t = this.time; this.events.push(o); }
  moveSaws() { const s = 3.3 * DM.sin(this.sawPhase + Math.max(0, this.time - RULES.hazardTime) * 1.25); for (const q of this.saws) q.y = q.sign * s; }
  drain(b, d) { if (b.dead) return; b.core -= d; b.taken += d; }
  /* from = world angle pointing from the victim toward the source of the hit */
  hit(b, dmg, from, pierce, src, by, quiet) {
    if (b.dead) return;
    if (!quiet) dmg *= 0.92 + this.rand() * 0.16;
    const rel = DM.wrap(from - b.angle), q = Math.PI / 4;
    const side = rel > -q && rel <= q ? 'front' : rel > q && rel <= 3 * q ? 'right' : rel <= -q && rel > -3 * q ? 'left' : 'rear';
    let left = dmg; const hx = b.x + DM.cos(from) * b.radius, hy = b.y + DM.sin(from) * b.radius;
    const brk = part => this.ev('break', { bot: b.id, part, x: hx, y: hy, dir: from, vx: b.vx, vy: b.vy, src });
    if (b.armor[side] > 0) {
      const ab = Math.min(b.armor[side], left * (1 - pierce) * RULES.armorAbsorb);
      b.armor[side] -= ab; left -= ab;
      if (b.armor[side] <= 0.01) { b.armor[side] = 0; brk('panel:' + side); }
    }
    b.weapons.forEach((w, i) => {
      if (w.mount !== side || w.hp <= 0) return;
      const d = Math.min(w.hp, left * RULES.weaponShare); w.hp -= d; left -= d;
      if (w.hp <= 0.01) { w.hp = 0; w.on = false; w.spin = 0; w.wind = 0; brk('weapon:' + i); }
    });
    if ((side === 'left' || side === 'right') && b.wheel[side] > 0) {
      const d = Math.min(b.wheel[side], left * RULES.wheelShare); b.wheel[side] -= d; left -= d;
      if (b.wheel[side] <= 0.01) { b.wheel[side] = 0; brk('wheel:' + side); }
    }
    this.drain(b, left); b.hitT = this.time;
    if (by) by.dealt += dmg;
    if (!quiet) this.ev('hit', { bot: b.id, x: hx, y: hy, dir: from, dmg, src });
  }
  wear(b, w, i, d, dir) { // a spinner damages its own mount on every bite
    w.hp = Math.max(0, w.hp - d); if (w.hp > 0) return;
    w.spin = 0; this.ev('break', { bot: b.id, part: 'weapon:' + i, x: b.x + DM.cos(dir) * b.radius, y: b.y + DM.sin(dir) * b.radius, dir, vx: b.vx, vy: b.vy, src: 'wear' });
  }
  push(b, dir, impulse) { b.vx += DM.cos(dir) * impulse / b.mass; b.vy += DM.sin(dir) * impulse / b.mass; }
  drive(b, c) {
    const dt = RULES.dt, cs = DM.cos(b.angle), sn = DM.sin(b.angle), clamp = (v, m) => v < -m ? -m : v > m ? m : v;
    let vf = b.vx * cs + b.vy * sn, vl = -b.vx * sn + b.vy * cs; b.throttle = 0;
    if (b.air) {
      b.z += b.vz * dt; b.vz -= 14 * dt; b.tumble += dt;
      if (b.z <= 0) { b.z = 0; b.vz = 0; b.air = false; b.stun = 0.3; b.tumble = 0; this.drain(b, RULES.weapons.flipper.landing); this.ev('land', { bot: b.id, x: b.x, y: b.y }); }
    } else if (b.stun > 0 || b.dead || b.offline) {
      b.stun -= dt; vf -= clamp(vf, 8 * dt); vl -= clamp(vl, 8 * dt); b.omega -= clamp(b.omega, 8 * dt);
    } else {
      const L = b.wheel.left > 0, R = b.wheel.right > 0, n = L + R, k = n === 2 ? 1 : n ? 0.58 : 0.25;
      let tr = b.w.turn * (n === 2 ? 1 : n ? 0.75 : 0.45), gy = 0, wind = false;
      for (const w of b.weapons) { gy = Math.max(gy, w.spin); if (w.type === 'hammer' && w.wind > 0) wind = true; }
      tr *= (1 - 0.35 * gy) * (wind ? 0.5 : 1);
      const th = c[0] * (c[0] < 0 ? 0.8 : 1), acc = b.w.force / b.mass * (n === 2 ? 1 : 0.7);
      b.throttle = Math.abs(c[0]) + Math.abs(c[1]) * 0.4;
      vf += clamp(th * b.speed * k - vf, acc * dt);
      const st = b.w === RULES.wheels.omni ? c[2] * b.speed * 0.8 * k : 0;
      vl += clamp(st - vl, b.w.grip * dt);
      let turn = c[1] * tr; if (n === 1) turn += (L ? 1 : -1) * 0.5 * Math.abs(c[0]);
      b.omega += clamp(turn - b.omega, tr * 7 * dt);
    }
    b.vx = vf * cs - vl * sn; b.vy = vf * sn + vl * cs;
    b.x += b.vx * dt; b.y += b.vy * dt; b.angle = DM.wrap(b.angle + b.omega * dt);
  }
  walls(b) {
    const A = RULES.arena, h = Math.SQRT1_2, d = (A.halfWidth + A.halfHeight - A.cornerCut) * h;
    const P = [[1, 0, A.halfWidth], [-1, 0, A.halfWidth], [0, 1, A.halfHeight], [0, -1, A.halfHeight], [h, h, d], [h, -h, d], [-h, h, d], [-h, -h, d]];
    for (const [nx, ny, k] of P) {
      const pen = b.x * nx + b.y * ny + b.radius - k; if (pen <= 0) continue;
      b.x -= nx * pen; b.y -= ny * pen; const vn = b.vx * nx + b.vy * ny; if (vn <= 0) continue;
      b.vx -= nx * vn * 1.35; b.vy -= ny * vn * 1.35;
      if (vn > 4.2 && b.ramCd <= 0) { b.ramCd = 0.4; this.hit(b, (vn - 4.2) * 3, DM.atan2(ny, nx), 0, 'wall', null); }
    }
  }
  contact(a, b) {
    if (Math.abs(a.z - b.z) > 0.6) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = DM.hypot(dx, dy) || 1e-6, pen = a.radius + b.radius - d; if (pen <= 0) return;
    const nx = dx / d, ny = dy / d, M = a.mass + b.mass;
    a.x -= nx * pen * b.mass / M; a.y -= ny * pen * b.mass / M; b.x += nx * pen * a.mass / M; b.y += ny * pen * a.mass / M;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn <= 0) return;
    const j = 1.25 * vn * a.mass * b.mass / M; a.vx -= nx * j / a.mass; a.vy -= ny * j / a.mass; b.vx += nx * j / b.mass; b.vy += ny * j / b.mass;
    if (vn > 2.8 && a.ramCd <= 0 && b.ramCd <= 0) {
      a.ramCd = b.ramCd = 0.5; const e = (vn - 2.8) * 5, dir = DM.atan2(ny, nx);
      this.hit(a, e * b.mass / M, dir, 0, 'ram', b); this.hit(b, e * a.mass / M, dir + Math.PI, 0, 'ram', a);
    }
  }
  weapon(b, e, w, i, fire) {
    const dt = RULES.dt, D = RULES.weapons[w.type]; w.anim += dt; w.cd = Math.max(0, w.cd - dt); w.on = false;
    if (w.hp <= 0) return;
    if (b.stun > 0 || b.air || b.dead || b.offline) { fire = false; w.wind = 0; }
    const dir = b.angle + MOUNT_ANGLE[w.mount], dx = e.x - b.x, dy = e.y - b.y, d = DM.hypot(dx, dy), brg = DM.atan2(dy, dx);
    const gap = d - e.radius - b.radius, off = Math.abs(DM.wrap(brg - dir));
    const inArc = !e.dead && gap < D.reach && off < D.arc && Math.abs(e.z - b.z) < 0.8, back = brg + Math.PI;
    const mx = b.x + DM.cos(dir) * b.radius, my = b.y + DM.sin(dir) * b.radius;
    const act = o => this.ev('fire', Object.assign({ bot: b.id, weapon: i, src: w.type, x: mx, y: my, dir }, o));
    if (w.type === 'spinner') {
      w.spin = fire ? Math.min(1, w.spin + dt / D.spinUp) : Math.max(0, w.spin - dt / 1.6);
      if (inArc && w.spin > 0.25 && w.cd <= 0) {
        const s = w.spin; this.hit(e, D.damage * (0.2 + 0.8 * s * s), back, D.pierce, 'spinner', b); this.wear(b, w, i, D.damage * s * D.wear, brg); this.push(e, brg, 420 * s); this.push(b, back, 300 * s);
        e.omega += (this.rand() - 0.5) * 7 * s; b.omega += (this.rand() - 0.5) * 4 * s; w.spin *= 0.3; w.cd = 0.35; w.anim = 0;
      }
    } else if (w.type === 'hammer') {
      if (w.wind > 0) {
        w.wind -= dt;
        if (w.wind <= 0) {
          w.wind = 0; w.anim = 0; w.cd = D.cooldown; act({ hit: inArc });
          if (inArc) { this.hit(e, D.damage, back, D.pierce, 'hammer', b); e.stun = Math.max(e.stun, 0.12); }
        }
      } else if (fire && w.cd <= 0) w.wind = 0.28;
    } else if (w.type === 'flipper') {
      if (w.wind > 0) {
        w.wind -= dt;
        if (w.wind <= 0) {
          const ok = inArc && !e.air; w.wind = 0; w.anim = 0; w.cd = D.cooldown; act({ hit: ok });
          if (ok) {
            const k = Math.sqrt(120 / e.mass); this.hit(e, D.damage, back, D.pierce, 'flipper', b);
            e.air = true; e.z = 0.01; e.vz = 5.6 * k; e.vx = DM.cos(brg) * 4.4 * k; e.vy = DM.sin(brg) * 4.4 * k; e.omega = (this.rand() - 0.5) * 5; e.tumble = 0;
            for (const q of e.weapons) { q.spin *= 0.15; q.wind = 0; }
            this.ev('flip', { bot: e.id, x: e.x, y: e.y });
          }
        }
      } else if (fire && w.cd <= 0) w.wind = 0.1;
    } else if (w.type === 'flamer') {
      if (w.jam && w.heat < 0.3) w.jam = false;
      if (fire && !w.jam) {
        w.on = true; w.heat += dt / 2.6; if (w.heat >= 1) { w.heat = 1; w.jam = true; }
        if (inArc) {
          this.hit(e, D.damage * (1 - 0.5 * Math.max(0, gap) / D.reach) * dt, back, D.pierce, 'flamer', b, true); w.acc += dt; e.burnT = this.time;
          if (w.acc > 0.3) { w.acc = 0; this.ev('burn', { bot: e.id, x: e.x, y: e.y }); }
        }
      } else w.heat = Math.max(0, w.heat - dt / 2.8);
    } else {
      if (w.wind > 0) {
        w.wind -= dt;
        if (w.wind <= 0) {
          w.wind = 0; w.anim = 0; w.cd = D.cooldown; w.ammo--;
          const a = dir + (this.rand() - 0.5) * 0.05; this.shots.push({ id: this.shotId++, x: mx, y: my, vx: DM.cos(a) * 13, vy: DM.sin(a) * 13, owner: b.id, age: 0 });
          this.push(b, dir + Math.PI, 110); act({});
        }
      } else if (fire && w.cd <= 0 && w.ammo > 0) w.wind = 0.25;
    }
  }
  hazards() {
    const t = this.time, dt = RULES.dt; if (t < RULES.hazardTime) return;
    if (!this.saws[0].active) { this.saws.forEach(s => { s.active = true; }); this.ev('hazard', { x: 0, y: 0 }); }
    this.moveSaws();
    for (const v of this.vents) {
      const c = (t - RULES.hazardTime + 5 - v.group * 2.5) % 5, was = v.phase;
      v.phase = c < 1 ? 'warning' : c < 2.4 ? 'burning' : 'off'; v.timer = c < 1 ? 1 - c : c < 2.4 ? 2.4 - c : 5 - c;
      if (v.phase === 'burning' && was !== 'burning') this.ev('vent', { x: v.x, y: v.y });
    }
    const Z = this.zone;
    if (t >= RULES.zoneStart) {
      const k = Math.min(1, (t - RULES.zoneStart) / (RULES.zoneEnd - RULES.zoneStart));
      if (!Z.active) { Z.active = true; this.ev('zone', { x: 0, y: 0 }); }
      Z.radius = RULES.zoneFrom + (RULES.zoneTo - RULES.zoneFrom) * k; Z.damage = 6 + 8 * k;
    }
    for (const b of this.bots) {
      b.sawCd -= dt; if (b.dead || b.z > 0.5) continue;
      for (const v of this.vents) if (v.phase === 'burning' && DM.hypot(b.x - v.x, b.y - v.y) < v.radius + b.radius * 0.5) { this.drain(b, 16 * dt); b.burnT = t; }
      for (const s of this.saws) {
        const dx = s.x - b.x, dy = s.y - b.y;
        if (b.sawCd <= 0 && DM.hypot(dx, dy) < s.radius + b.radius) { const a = DM.atan2(dy, dx); b.sawCd = 0.7; this.hit(b, 13, a, 0.2, 'saw', null); this.push(b, a + Math.PI, 380); }
      }
      if (Z.active && DM.hypot(b.x, b.y) > Z.radius) { this.drain(b, Z.damage * dt); if (t - b.zapT > 0.35) { b.zapT = t; this.ev('zap', { bot: b.id, x: b.x, y: b.y }); } }
    }
  }
  step(cmds) {
    const [a, b] = this.bots, dt = RULES.dt, A = RULES.arena; this.tick++; this.time = this.tick * dt;
    for (const q of this.bots) { q.ramCd -= dt; this.drive(q, cmds[q.id]); }
    this.contact(a, b); this.walls(a); this.walls(b); this.contact(a, b);
    const first = this.tick % 2; // alternate update order so neither slot gets priority
    for (let n = 0; n < 2; n++) { const q = this.bots[(n + first) % 2]; q.weapons.forEach((w, i) => this.weapon(q, this.bots[1 - q.id], w, i, !!cmds[q.id][3 + i])); }
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt; const e = this.bots[1 - s.owner];
      if (!e.dead && e.z < 0.7 && DM.hypot(e.x - s.x, e.y - s.y) < e.radius + 0.12) {
        const dir = DM.atan2(s.vy, s.vx); this.hit(e, RULES.weapons.cannon.damage * (s.age < 0.09 ? 0.5 : 1), dir + Math.PI, RULES.weapons.cannon.pierce, 'cannon', this.bots[s.owner]); this.push(e, dir, 150); return false;
      }
      if (Math.abs(s.x) > A.halfWidth || Math.abs(s.y) > A.halfHeight || Math.abs(s.x) + Math.abs(s.y) > A.halfWidth + A.halfHeight - A.cornerCut) { this.ev('shotwall', { x: s.x, y: s.y, dir: DM.atan2(-s.vy, -s.vx) }); return false; }
      return true;
    });
    if (this.over) { this.moveSaws(); return; }
    this.hazards();
    for (const q of this.bots) if (q.core <= 0) { q.core = 0; q.dead = true; this.ev('ko', { bot: q.id, x: q.x, y: q.y }); }
    const f = this.bots.map(q => q.core / q.coreMax), out = this.bots.map(q => q.dead || q.offline);
    if (out[0] || out[1]) this.finish(out[0] && out[1] ? -1 : out[0] ? 1 : 0, a.dead || b.dead ? 'KO' : 'FORFEIT');
    else if (this.time >= RULES.matchTime - 1e-9) { const d = f[0] - f[1], g = a.dealt - b.dealt; this.finish(Math.abs(d) > 0.001 ? (d > 0 ? 0 : 1) : Math.abs(g) > 0.01 ? (g > 0 ? 0 : 1) : -1, 'DECISION'); }
  }
  finish(winner, method) { this.over = { winner, method, time: this.time }; this.ev('end', { winner, method, x: 0, y: 0 }); }
  view(b) {
    return { x: b.x, y: b.y, angle: b.angle, vx: b.vx, vy: b.vy, angularVelocity: b.omega, radius: b.radius, mass: b.mass, maxSpeed: b.speed,
      chassis: b.spec.chassis, wheels: b.spec.wheels, core: b.core, coreMax: b.coreMax, airborne: b.air, stunned: b.stun > 0 || b.air,
      armor: Object.assign({}, b.armor), armorMax: Object.assign({}, b.armorMax), wheelHp: { left: b.wheel.left, right: b.wheel.right }, wheelHpMax: b.wheelMax,
      weapons: b.weapons.map(w => ({ type: w.type, mount: w.mount, hp: w.hp, hpMax: w.hpMax, broken: w.hp <= 0, cooldown: w.cd, windup: w.wind, spin: w.spin, heat: w.heat, overheated: w.jam, ammo: w.ammo,
        ready: w.hp > 0 && w.cd <= 0 && w.wind <= 0 && !w.jam && (w.type !== 'cannon' || w.ammo > 0) })) };
  }
  state(i) {
    return { tick: this.tick, time: this.time, dt: RULES.dt, matchTime: RULES.matchTime, arena: Object.assign({}, RULES.arena), me: this.view(this.bots[i]), enemy: this.view(this.bots[1 - i]),
      projectiles: this.shots.map(s => ({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, mine: s.owner === i })),
      hazards: { active: this.time >= RULES.hazardTime, startsAt: RULES.hazardTime, vents: this.vents.map(v => ({ x: v.x, y: v.y, radius: v.radius, phase: v.phase, timer: v.timer })),
        saws: this.saws.map(s => ({ x: s.x, y: s.y, radius: s.radius, active: s.active })), zone: { active: this.zone.active, radius: this.zone.radius, damage: this.zone.damage } } };
  }
  snap(out) { // compact frame for playback
    for (const b of this.bots) {
      const f = [b.x, b.y, b.z, b.angle, b.vx, b.vy, b.core, b.armor.front, b.armor.right, b.armor.rear, b.armor.left, b.wheel.left, b.wheel.right, b.throttle, b.air ? b.tumble : 0, b.dead ? 1 : 0, b.dealt, b.burnT && this.time - b.burnT < 0.15 ? 1 : 0];
      for (let i = 0; i < 2; i++) { const w = b.weapons[i]; f.push(...(w ? [w.hp, w.type === 'spinner' ? w.spin : w.type === 'flamer' ? w.heat : w.type === 'cannon' ? w.ammo : 0, w.cd, w.wind, w.anim, w.on ? 1 : 0] : [0, 0, 0, 0, 9, 0])); }
      while (f.length < SNAP) f.push(b.offline ? 1 : 0);
      for (const v of f) out.push(v);
    }
  }
}
/* ===== END SIMULATION ===== */
