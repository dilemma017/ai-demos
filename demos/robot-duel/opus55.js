// Robot Duel entry: heavy omni skirmisher. Rear cannon for kiting, front flamer for close range.
const robot = {
  name: 'Ember Bastion',
  chassis: 'heavy',
  wheels: 'omni',
  armor: { front: 2, rear: 1 },
  weapons: [{ type: 'flamer', mount: 'front' }, { type: 'cannon', mount: 'rear' }]
};

const PI = Math.PI, TAU = 2 * PI;
const sawPrev = [];
let mode = 'cannon', circleSign = 1, jinkT = 0, jinkSign = 1, lastT = -1;

function wrapA(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }
function clamp(v, m) { return v < -m ? -m : v > m ? m : v; }
function len(x, y) { return Math.sqrt(x * x + y * y); }

function wallDist(x, y, A) {
  const h = Math.SQRT1_2, d = (A.halfWidth + A.halfHeight - A.cornerCut) * h;
  const P = [[1, 0, A.halfWidth], [-1, 0, A.halfWidth], [0, 1, A.halfHeight], [0, -1, A.halfHeight], [h, h, d], [h, -h, d], [-h, h, d], [-h, -h, d]];
  let best = 99, nx = 0, ny = 0;
  for (const p of P) { const dd = p[2] - (x * p[0] + y * p[1]); if (dd < best) { best = dd; nx = p[0]; ny = p[1]; } }
  return { d: best, nx, ny };
}

function control(state) {
  const { me, enemy, arena, hazards, time } = state;
  if (time < lastT) { mode = 'cannon'; circleSign = 1; }
  lastT = time;
  const out = { throttle: 0, turn: 0, strafe: 0, fire: [false, false] };
  const flamer = me.weapons[0], cannon = me.weapons[1];
  const dx = enemy.x - me.x, dy = enemy.y - me.y, d = len(dx, dy) || 1e-6, ux = dx / d, uy = dy / d;
  const gap = d - me.radius - enemy.radius, brg = Math.atan2(dy, dx);
  const spd = me.maxSpeed;

  const eW = enemy.weapons.filter(w => !w.broken);
  const eCannon = eW.find(w => w.type === 'cannon' && w.ammo > 0);
  const eMelee = eW.filter(w => w.type !== 'cannon' && w.type !== 'flamer');
  const eFlamer = eW.find(w => w.type === 'flamer');
  const flameOk = !flamer.broken;
  const cannonOk = !cannon.broken && cannon.ammo > 0;
  const zoneR = hazards.zone.active ? hazards.zone.radius : 9.6;
  const late = time > 62;

  // ---- weapon mode with hysteresis
  if (!cannonOk) mode = flameOk ? 'flame' : 'cannon';
  else if (!flameOk) mode = 'cannon';
  else if (mode === 'cannon') { if (gap < (late ? 3.0 : 2.1) && !flamer.overheated && flamer.heat < 0.8) mode = 'flame'; }
  else if (gap > (late ? 4.2 : 3.4) || (flamer.heat > 0.9 && gap > 1.6 && !late)) mode = 'cannon';
  if (!flameOk && !cannonOk) mode = 'ram';

  // ---- aiming
  let aimAngle = brg, wantFace;
  if (mode === 'cannon') {
    const wind = cannon.windup > 0 ? cannon.windup : 0.25;
    const ca = Math.cos(me.angle + PI), sa = Math.sin(me.angle + PI);
    let mx = me.x + me.vx * wind + ca * me.radius, my = me.y + me.vy * wind + sa * me.radius;
    let t = d / 13;
    let px = enemy.x, py = enemy.y;
    const evx = enemy.airborne ? 0 : enemy.vx, evy = enemy.airborne ? 0 : enemy.vy;
    for (let i = 0; i < 4; i++) {
      px = enemy.x + evx * (wind + t); py = enemy.y + evy * (wind + t);
      px = clamp(px, arena.halfWidth - enemy.radius); py = clamp(py, arena.halfHeight - enemy.radius);
      t = len(px - mx, py - my) / 13;
    }
    aimAngle = Math.atan2(py - my, px - mx);
    wantFace = aimAngle - PI;
  } else wantFace = brg + (mode === 'flame' ? 0 : 0);
  const err = wrapA(wantFace - me.angle);
  out.turn = clamp(err * 5 - me.angularVelocity * 0.12, 1);

  // ---- firing
  if (mode === 'flame' || flameOk) {
    const off = Math.abs(wrapA(brg - me.angle));
    if (flameOk && !flamer.overheated && flamer.heat < 0.96 && off < 0.33 && gap < 2.55 && !enemy.airborne) out.fire[0] = true;
  }
  if (cannonOk && mode === 'cannon') {
    const rearErr = Math.abs(wrapA(aimAngle - (me.angle + PI)));
    const tol = Math.atan2(enemy.radius * 0.55, d);
    if (cannon.windup > 0) out.fire[1] = true;
    else if (cannon.ready && rearErr < tol && d < 10.5 && !enemy.airborne && Math.abs(me.angularVelocity) < 2.5) out.fire[1] = true;
  }

  // ---- movement (world-frame desired velocity)
  let vx = 0, vy = 0;
  const tx = -uy, ty = ux; // tangent (clockwise around me, viewed as circling enemy)
  if (time >= jinkT) { jinkT = time + 0.5 + Math.random() * 0.9; jinkSign = Math.random() < 0.5 ? -1 : 1; }

  // choose circling direction: away from enemy weapon facing, toward center
  const relToEnemyFace = wrapA(brg + PI - enemy.angle); // where I am relative to enemy front
  let pref = 0;
  const cA = me.x + tx * 1.5, cB = me.y + ty * 1.5, dA = len(cA, cB), dB = len(me.x - tx * 1.5, me.y - ty * 1.5);
  pref += (dB - dA) * 1.5;
  if (eMelee.length || eFlamer) { const flank = wrapA(relToEnemyFace); pref += (flank > 0 ? -1 : 1) * (mode === 'flame' ? 2.5 : 1.2); }
  const wantSign = pref >= 0 ? 1 : -1;
  if (Math.abs(pref) > 0.6) circleSign = wantSign;

  if (mode === 'flame' || mode === 'ram') {
    let goalGap = mode === 'ram' ? -1 : eMelee.length ? 1.15 : eFlamer ? 0.5 : 0.9;
    if (late) goalGap = Math.min(goalGap, 0.9);
    const radial = clamp((gap - goalGap) * 1.6, mode === 'ram' ? 1 : 0.7);
    vx += ux * radial * spd; vy += uy * radial * spd;
    const tight = clamp((zoneR - 1.6) / 4, 1) * 0.8 + 0.2;
    const tang = (eMelee.length ? 0.75 : 0.4) * circleSign * Math.max(0, tight);
    vx += tx * tang * spd; vy += ty * tang * spd;
  } else {
    const desired = Math.min(eCannon ? 5.0 : (eMelee.length || eFlamer) ? 7 : 4.5, Math.max(1.5, zoneR * 1.2));
    const radial = d > desired ? Math.min(0.5, (d - desired) * 0.4) : Math.max(-1, (d - desired) * 0.6);
    vx += ux * radial * spd; vy += uy * radial * spd;
    let tang = eCannon ? 0.7 * jinkSign : 0.5 * circleSign;
    vx += tx * tang * spd; vy += ty * tang * spd;
  }

  // center bias & walls
  const rc = len(me.x, me.y);
  const wd = wallDist(me.x, me.y, arena), free = wd.d - me.radius;
  if (free < 1.6) { const k = (1.6 - free) / 1.6; vx -= wd.nx * k * 2.2 * spd; vy -= wd.ny * k * 2.2 * spd; }
  vx -= me.x / 8 * 0.35 * spd; vy -= me.y / 5 * 0.35 * spd;

  // zone
  if (time > 34) {
    const k = Math.min(1, Math.max(0, (time + 2 - 38) / 40));
    const zr = Math.min(zoneR, 9.6 - 8 * k);
    const limit = Math.max(0.35, zr - 0.45);
    const fx = me.x + me.vx * 0.6, fy = me.y + me.vy * 0.6, rf = Math.max(rc, len(fx, fy));
    if (rf > limit - 0.6) { const s = Math.min(4, (rf - limit + 0.6) * 2.5); vx -= me.x / (rc || 1) * s * spd; vy -= me.y / (rc || 1) * s * spd; }
  }

  // vents
  for (const v of hazards.vents) {
    const danger = v.phase === 'burning' ? (v.timer > 0.15) : v.phase === 'warning' ? v.timer < 0.8 : (time > 29 && time < 30.5);
    if (!danger) continue;
    const ex = me.x - v.x, ey = me.y - v.y, e = len(ex, ey) || 1e-6, R = v.radius + me.radius * 0.5 + 0.45;
    if (e < R + 0.4) { const s = (R + 0.4 - e) / 0.4 * 2.5; vx += ex / e * s * spd; vy += ey / e * s * spd; }
  }
  // saws (predict a little ahead)
  if (time > 28.5) hazards.saws.forEach((s, i) => {
    const svy = sawPrev[i] === undefined || time < 30 ? 0 : (s.y - sawPrev[i]) / state.dt; sawPrev[i] = s.y;
    const sx = Math.sign(me.x - s.x || -s.x || 1);
    let urg = 0;
    for (let la = 0; la <= 1.0; la += 0.1) {
      const sy = clamp(s.y + svy * la, 3.3), px = me.x + me.vx * la, py = me.y + me.vy * la;
      const e = len(px - s.x, py - sy), R = s.radius + me.radius + 0.35;
      if (e < R + 0.2) { urg = Math.max(urg, 1.2 - la); }
    }
    const ex = Math.abs(me.x - s.x), band = s.radius + me.radius + 0.6;
    if (ex < band && Math.abs(me.y - s.y) < 3) urg = Math.max(urg, 0.5 * (1 - ex / band) + 0.2);
    if (urg > 0) { vx += sx * urg * 4 * spd; vy += Math.sign(me.y - s.y || 1) * urg * 0.8 * spd; }
  });

  // dodge projectiles
  for (const p of state.projectiles) {
    if (p.mine) continue;
    const rx = me.x - p.x, ry = me.y - p.y, v2 = p.vx * p.vx + p.vy * p.vy || 1;
    const t = (rx * p.vx + ry * p.vy) / v2;
    if (t < 0 || t > 1.2) continue;
    const cx = rx - p.vx * t, cy = ry - p.vy * t, cd = len(cx, cy);
    if (cd < me.radius + 0.6) {
      const vl = Math.sqrt(v2); let nx = -p.vy / vl, ny = p.vx / vl;
      if (nx * cx + ny * cy < 0) { nx = -nx; ny = -ny; }
      vx += nx * 3 * spd; vy += ny * 3 * spd;
    }
  }
  // dodge enemy cannon windup
  for (const w of enemy.weapons) {
    if (w.type !== 'cannon' || w.broken || !(w.windup > 0)) continue;
    const ma = enemy.angle + ({ front: 0, right: PI / 2, rear: PI, left: -PI / 2 })[w.mount];
    const lx = Math.cos(ma), ly = Math.sin(ma), rx = me.x - enemy.x, ry = me.y - enemy.y;
    const along = rx * lx + ry * ly; if (along < 0) continue;
    const perp = rx * -ly + ry * lx;
    if (Math.abs(perp) < me.radius + 1.0) { const sg = perp >= 0 ? 1 : -1; vx += -ly * sg * 2.5 * spd; vy += lx * sg * 2.5 * spd; }
  }

  // convert to body frame
  const ca = Math.cos(me.angle), sa = Math.sin(me.angle);
  let f = vx * ca + vy * sa, s = -vx * sa + vy * ca;
  let th = f >= 0 ? f / spd : f / (0.8 * spd), st = s / (0.8 * spd);
  const m = Math.max(Math.abs(th), Math.abs(st), 1);
  out.throttle = clamp(th / m, 1); out.strafe = clamp(st / m, 1);
  if (me.stunned) { out.throttle = 0; out.strafe = 0; }
  return out;
}
