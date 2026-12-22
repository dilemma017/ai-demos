const SC = clamp(+(new URLSearchParams(location.search).get('scale')) || 1, 1, 2), W = 1920, H = 1080;
const cv = document.getElementById('c'); cv.width = W * SC; cv.height = H * SC;
const X = cv.getContext('2d'), Z = 1.32, GY = 782, F = 'Bahnschrift,"Segoe UI",Arial,sans-serif';
const TAU = Math.PI * 2, hash = n => { let t = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); t = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
const lerp = (a, b, t) => a + (b - a) * t;
const NAME = { press: 'PRESS', ball: 'WRECKING BALL', quake: 'EARTHQUAKE' };
const MATC = { beam: ['#3d2210', '#bd7a3e', '#eab374'], plate: ['#22343c', '#8ea6b1', '#e2eef2'] };

function hazard(g, x, y, w, h, s = 22) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#ffc531'; g.fillRect(x, y, w, h); g.fillStyle = '#1d1c17';
  for (let i = -h; i < w + h; i += s * 2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + s, y + h); g.lineTo(x + i + s + h, y); g.lineTo(x + i + h, y); g.fill(); }
  g.restore();
}
function makeBack(slots) {
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC);
  let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#16363a'); q.addColorStop(.72, '#2d5f60'); q.addColorStop(1, '#1b3b3d'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let y = 0, r = 0; y < 1008; y += 84, r++) for (let x = -120 + (r % 2) * 60; x < W; x += 120) {
    g.fillStyle = `rgba(${hash(x * 7 + y) < .5 ? '255,255,255' : '0,0,0'},${.012 + .03 * hash(x * 31 + y * 17)})`; g.fillRect(x + 2, y + 2, 116, 80);
    g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, y, 120, 2); g.fillRect(x, y, 2, 84); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 2, y + 2, 116, 1.5);
  }
  for (let i = 0; i < 2; i++) {
    const cx = 480 + i * 960, k = COL[slots[i]];
    q = g.createRadialGradient(cx, 520, 40, cx, 520, 560); q.addColorStop(0, 'rgba(255,238,196,.46)'); q.addColorStop(.55, 'rgba(255,230,180,.1)'); q.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = q; g.fillRect(i * 960, 0, 960, H);
    g.save(); g.globalAlpha = .1; g.fillStyle = k; g.beginPath(); g.arc(cx, 560, 330, 0, TAU); g.arc(cx, 560, 296, 0, TAU, true); g.fill(); g.restore();
    q = g.createLinearGradient(0, 180, 0, 900); q.addColorStop(0, 'rgba(255,244,214,.2)'); q.addColorStop(1, 'rgba(255,244,214,0)'); g.fillStyle = q;
    g.beginPath(); g.moveTo(cx - 90, 180); g.lineTo(cx + 90, 180); g.lineTo(cx + 420, 1005); g.lineTo(cx - 420, 1005); g.fill();
    // Height ruler on the wall
    g.fillStyle = 'rgba(246,240,223,.45)'; g.font = `600 17px ${F}`; g.textAlign = 'left';
    for (let h = 0; h <= 350; h += 50) { const y = GY - h * Z, b = h % 100 === 0; g.fillRect(cx - 462, y - 1, b ? 26 : 14, 2); if (b) g.fillText(h / 100 + ' m', cx - 430, y + 6); }
  }
  q = g.createLinearGradient(0, 1006, 0, H); q.addColorStop(0, '#50696a'); q.addColorStop(.15, '#324b4d'); q.addColorStop(1, '#162a2c'); g.fillStyle = q; g.fillRect(0, 1006, W, 74);
  g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 1006, W, 2);
  return c;
}
function makeFront(slots) {
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC);
  for (let i = 0; i < 2; i++) {
    const x = i * 960; let q = g.createLinearGradient(0, 150, 0, 196); q.addColorStop(0, '#ffd45e'); q.addColorStop(.5, '#e3a21c'); q.addColorStop(1, '#8a5c0c'); g.fillStyle = q; g.fillRect(x, 150, 960, 40);
    g.strokeStyle = 'rgba(60,38,4,.55)'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 24; k++) { g.moveTo(x + k * 40, 182); g.lineTo(x + k * 40 + 20, 160); g.lineTo(x + k * 40 + 40, 182); } g.stroke();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 190, 960, 8);
  }
  let q = g.createRadialGradient(960, 560, 620, 960, 560, 1180); q.addColorStop(0, 'rgba(4,14,16,0)'); q.addColorStop(1, 'rgba(4,14,16,.5)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0c1c1e'; g.fillRect(0, 0, W, 150); g.fillRect(953, 150, 14, 858); g.fillStyle = '#2c4c4e'; g.fillRect(953, 150, 2, 858); g.fillRect(965, 150, 2, 858);
  for (let i = 0; i < 2; i++) { g.fillStyle = COL[slots[i]]; g.fillRect(i * 960, 144, 953 + i * 7, 6); }
  return c;
}

function eggPath(g) { g.beginPath(); g.arc(0, -2, 36, 0, Math.PI); g.bezierCurveTo(-36, -30, -19, -55, 0, -55); g.bezierCurveTo(19, -55, 36, -30, 36, -2); g.closePath(); }
function crackLine(g, seed, x, y, ang, len, w, col, bend = 1.9) {
  const pts = [[x, y]], n = 6; let a = ang;
  for (let i = 0; i < n; i++) { a = ang + (hash(seed * 13 + i) - .5) * bend; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]); }
  g.strokeStyle = col; g.lineJoin = 'miter'; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  return pts;
}
function drawEgg(g, e, cracks, look, t, dance) {
  const [x, y, a, hp, , f] = e, fear = clamp(f / 22000 + (100 - hp) / 90, 0, 1), sh = fear > .3 ? Math.sin(t * 70) * fear * .9 : 0;
  g.save(); g.translate(x + sh, -y - (dance || 0)); g.rotate(-a);
  eggPath(g); g.fillStyle = '#5b3d22'; g.lineWidth = 4; g.strokeStyle = '#4b3220'; g.stroke();
  const lx = -12 * Math.cos(a) - 20 * Math.sin(a), ly = 12 * Math.sin(a) - 20 * Math.cos(a), q = g.createRadialGradient(lx, ly, 4, 0, -4, 60);
  q.addColorStop(0, '#fffdf4'); q.addColorStop(.45, '#ffeccb'); q.addColorStop(.8, '#efc48f'); q.addColorStop(1, '#b97f4c'); g.fillStyle = q; g.fill();
  g.save(); eggPath(g); g.clip();
  g.fillStyle = 'rgba(150,92,48,.3)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((hash(i * 9 + 1) - .5) * 66, 30 - hash(i * 9 + 2) * 82, .7 + hash(i * 9 + 3) * 1.1, 0, TAU); g.fill(); }
  // Face
  const d = Math.hypot(look[0] - x, look[1] - y) || 1, wx = (look[0] - x) / d, wy = -(look[1] - y) / d, px = wx * Math.cos(a) - wy * Math.sin(a), py = wx * Math.sin(a) + wy * Math.cos(a);
  const blink = (t * .37) % 1 < .025 && fear < .4;
  for (const s of [-1, 1]) {
    g.fillStyle = '#fff'; g.strokeStyle = '#3a2618'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(s * 11.5, -14, 7.5, blink ? 1 : 8.5 + fear * 2.5, 0, 0, TAU); g.fill(); g.stroke();
    if (!blink) { g.fillStyle = '#241710'; g.beginPath(); g.arc(s * 11.5 + px * 3.2, -14 + py * 4, 4 - fear * 1.3, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 11.5 + px * 3.2 - 1.2, -15.4 + py * 4, 1.1, 0, TAU); g.fill(); }
    g.strokeStyle = '#3a2618'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 5, -28 - fear * 5); g.lineTo(s * 17, -28 + fear * 1.5); g.stroke();
  }
  g.beginPath(); if (dance !== undefined && hp > 0 && fear < .95 || fear < .2) { g.arc(0, 1, 7, .25, Math.PI - .25); g.lineWidth = 2.6; g.stroke(); }
  else { g.fillStyle = '#4a1e1b'; g.ellipse(0, 7, 4 + fear * 2.5, 2.5 + fear * 5, 0, 0, TAU); g.fill(); }
  for (const c of cracks) {
    const len = 30 + c.mag * 52;
    for (let b = 0; b < 3; b++) {
      const an = c.a + Math.PI + (b - 1) * .75 + (hash(c.i * 5 + b) - .5) * .4, l = len * (b === 1 ? 1 : .6);
      g.save(); g.translate(1.3, 1.3); crackLine(g, c.i * 3 + b, c.x, c.y, an, l, 1.6, 'rgba(255,255,255,.5)', 1.3); g.restore();
      const p = crackLine(g, c.i * 3 + b, c.x, c.y, an, l, 2.2 + c.mag * 1.8, '#38200f', 1.3); if (b === 1) crackLine(g, c.i * 7 + 90, p[3][0], p[3][1], an + .9, l * .4, 1.6, '#38200f', 1.1);
    }
  }
  if (hp < 45 && cracks.length) { const c = cracks[cracks.length - 1], r = (45 - hp) / 45 * 13 + 5; g.beginPath(); for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, k = r * (.7 + .5 * hash(c.i + i)); g.lineTo(c.x * .86 + Math.cos(an) * k, c.y * .86 + Math.sin(an) * k); } g.closePath(); g.fillStyle = '#ffab1f'; g.fill(); g.strokeStyle = '#38200f'; g.lineWidth = 2; g.stroke(); }
  g.restore(); g.restore();
}
function drawSplat(g, ev, t) {
  const q = t - ev.t, base = ev.y < -60 || Math.abs(ev.x) > SIM.PLAT ? SIM.FLOOR : 0, fall = Math.min(1, q / .28), h = Math.max(0, (ev.y - base - 8) * (1 - fall * fall)), sp = sm((q - .1) / .55), dry = ev.x;
  g.fillStyle = 'rgba(255,250,232,.88)'; g.beginPath(); g.ellipse(dry, -base - 3, 18 + 92 * sp, 3 + 5 * sp, 0, 0, TAU); g.fill();
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(dry + (hash(i + 4) - .5) * 210 * sp, -base - 2, 11 * sp, 3 * sp, 0, 0, TAU); g.fill(); }
  const w = 22 + 8 * sp, hh = lerp(21, 13, sp), y = -base - h - hh + 1; let r = g.createRadialGradient(dry - 8, y - 6, 2, dry, y, w * 1.1); r.addColorStop(0, '#fff0a3'); r.addColorStop(.3, '#ffc21f'); r.addColorStop(1, '#ee7f07');
  g.fillStyle = r; g.beginPath(); g.ellipse(dry, y, w, hh, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(dry - 9, y - 6, 5, 2.6, -.4, 0, TAU); g.fill();
  for (let i = 0; i < 18; i++) {
    const vx = (hash(i * 3 + 7) - .5) * 520, vy = 130 + hash(i * 3 + 8) * 420, x0 = ev.x + (hash(i * 3 + 9) - .5) * 50, y0 = ev.y + (hash(i * 5) - .3) * 60 - base, T = (vy + Math.sqrt(vy * vy + 2 * 980 * Math.max(1, y0))) / 980, u = Math.min(q, T);
    const px = x0 + vx * u, py = Math.max(2, y0 + vy * u - 490 * u * u) + base, s = i < 11 ? 9 + hash(i) * 11 : 3 + hash(i) * 3;
    g.save(); g.translate(px, -py); if (i < 11) { g.rotate(hash(i * 2) * 6 + u * (hash(i) - .5) * 22); g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(Math.cos(k / 5 * TAU) * s * (.6 + .5 * hash(i * 9 + k)), Math.sin(k / 5 * TAU) * s * .62); g.closePath(); g.fillStyle = i % 3 ? '#ffe7c0' : '#e5b67f'; g.fill(); g.strokeStyle = '#6a4426'; g.lineWidth = 1.5; g.stroke(); }
    else { g.fillStyle = '#ffb51c'; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); } g.restore();
  }
}
function drawMember(g, m, j, A, B, hp, s, k, shadow) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx);
  g.save(); g.translate(A[0], A[1]); g.lineCap = 'round';
  if (m.type === 'rope') {
    const sag = l < m.L ? Math.sqrt(m.L * m.L - l * l) * .55 : 0, p = () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dx / 2, dy / 2 + sag, dx, dy); };
    p(); g.lineWidth = 7; g.strokeStyle = shadow ? '#000' : '#4a3519'; g.stroke();
    if (!shadow) { g.lineWidth = 4.4; g.strokeStyle = s > .6 ? '#ff9a5c' : '#f0dcae'; p(); g.stroke(); g.setLineDash([3, 5]); g.lineWidth = 4.4; g.strokeStyle = 'rgba(120,84,38,.6)'; g.lineCap = 'butt'; p(); g.stroke(); g.setLineDash([]); }
    if (!shadow && m.gen) for (let i = 0; i < 5; i++) { g.strokeStyle = '#f0dcae'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + (hash(j * 9 + i) - .5) * 20, dy + hash(j * 7 + i) * 16); g.stroke(); }
    g.restore(); return;
  }
  g.rotate(an);
  if (m.type === 'spring') {
    const n = Math.max(4, Math.round(m.L / 9)), e = Math.min(9, l * .15), p = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(e, 0); for (let i = 0; i < n; i++) { const x0 = e + (l - 2 * e) * i / n, w = (l - 2 * e) / n; g.lineTo(x0 + w * .25, -9); g.lineTo(x0 + w * .75, 9); } g.lineTo(l - e, 0); g.lineTo(l, 0); };
    g.lineJoin = 'round'; p(); g.lineWidth = 6.5; g.strokeStyle = shadow ? '#000' : '#102426'; g.stroke(); if (!shadow) { p(); g.lineWidth = 3.8; g.strokeStyle = s > .7 ? '#ff6a45' : k; g.stroke(); p(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.65)'; g.stroke(); }
    g.restore(); return;
  }
  const h = m.type === 'plate' ? 9.5 : 6.5, C = MATC[m.type];
  const shape = () => { g.beginPath(); g.moveTo(0, -h); if (m.gen) { for (let i = 0; i <= 6; i++) g.lineTo(l + (i % 2 ? 9 : -7) + (hash(j * 11 + i) - .5) * 9, -h + 2 * h * i / 6); } else { g.lineTo(l, -h); g.lineTo(l, h); } g.lineTo(0, h); g.closePath(); };
  shape(); if (shadow) { g.fillStyle = '#000'; g.fill(); g.restore(); return; }
  const flip = Math.cos(an) < 0 ? -1 : 1, q = g.createLinearGradient(0, -h * flip, 0, h * flip); q.addColorStop(0, C[2]); q.addColorStop(.28, C[1]); q.addColorStop(1, C[0]); g.fillStyle = q; g.fill(); g.strokeStyle = C[0]; g.lineWidth = 2; g.stroke();
  g.save(); shape(); g.clip();
  if (m.type === 'beam') { g.strokeStyle = 'rgba(70,36,12,.45)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { const y = -h * .5 + i * h * .5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(l * .3, y + 3 * (hash(j + i) - .5), l * .6, y - 4 * (hash(j * 3 + i) - .5), l, y); g.stroke(); } }
  else { g.fillStyle = 'rgba(20,36,42,.7)'; for (let x = 16; x < l - 8; x += 24) { g.beginPath(); g.arc(x, 0, 2.2, 0, TAU); g.fill(); } }
  if (s > .4) { g.fillStyle = `rgba(255,58,24,${clamp((s - .4) * .9, 0, .62)})`; g.fillRect(-9, -h, l + 30, 2 * h); }
  if (m.gen) { g.fillStyle = m.type === 'beam' ? '#ffe3ae' : '#fff'; g.globalAlpha = .9; g.fillRect(l - 7, -h, 26, 2 * h); g.globalAlpha = 1; }
  const n = m.gen ? 1 : hp > .97 ? 0 : Math.ceil((1 - hp) * 5);
  for (let i = 0; i < n; i++) {
    const x = l * clamp(m.ct + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .13 + (hash(j * 17 + i) - .5) * .06, .08, .92), w = 1.5 + (1 - hp) * 3.4;
    g.save(); g.translate(1.6, 0); crackLine(g, j * 19 + i, x, -h, Math.PI / 2, h * 2.3, w + 1.6, '#fff1cf'); g.restore();
    crackLine(g, j * 19 + i, x, -h, Math.PI / 2, h * 2.3, w, '#140a05'); crackLine(g, j * 23 + i, x, 0, hash(j + i) < .5 ? 0 : Math.PI, 12 + (1 - hp) * 26, w * .6, '#140a05');
  }
  g.restore(); g.restore();
}
function drawJoint(g, n, p, hp, s, i) {
  g.save(); g.translate(p[0], p[1]);
  if (n.gusset) { g.fillStyle = '#5f7782'; g.strokeStyle = '#1b2c33'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(Math.cos(k / 6 * TAU) * 16, Math.sin(k / 6 * TAU) * 16); g.closePath(); g.fill(); g.stroke(); }
  const r = n.gusset ? 8 : 8.5, q = g.createRadialGradient(-3, -3, 1, 0, 0, r); q.addColorStop(0, '#fff1b8'); q.addColorStop(.5, '#d99f35'); q.addColorStop(1, '#76490f'); g.fillStyle = q; g.strokeStyle = '#2a1a08'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  if (hp < .97 || n.torn) { const R = n.gusset ? 17 : 13; g.strokeStyle = `rgba(255,70,40,${n.torn ? .95 : .35 + (1 - hp) * .6})`; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, R + 1, 0, TAU * (n.torn ? .6 : 1 - hp + .1)); g.stroke(); for (let k = 0; k < (n.torn ? 3 : 2); k++) crackLine(g, i * 31 + k, 0, 0, hash(i * 3 + k) * TAU, R + 3, 2.6, '#160b05'); }
  g.restore();
}

function sample(S, t) {
  const f = clamp(t * SIM.FPS, 0, S.frames.length - 1), i = Math.floor(f), u = f - i, a = S.frames[i], b = S.frames[Math.min(i + 1, S.frames.length - 1)], ok = a.topo === b.topo && u > 0;
  if (!ok) return a;
  const mix = (p, q) => p && q ? p.map((v, k) => lerp(v, q[k], u)) : p;
  return { ...a, n: mix(a.n, b.n), egg: a.egg[4] === b.egg[4] ? mix(a.egg, b.egg) : a.egg, press: mix(a.press, b.press), ball: a.ball && b.ball && Math.abs(a.ball[0] - b.ball[0]) < 60 ? mix(a.ball, b.ball) : a.ball, g: mix(a.g, b.g) };
}
function prepMatch(m) {
  m.back = makeBack(m.slots); m.front = makeFront(m.slots);
  m.cracks = [[], []]; m.evs = [[], []];
  m.events.forEach((e, i) => { e.i = i; m.evs[e.side].push(e); if (e.type === 'crack') {
    const q = sample(m.sides[e.side], e.t).egg, dx = e.x - q[0], dy = e.y - q[1], c = Math.cos(q[2]), s = Math.sin(q[2]), lx = dx * c + dy * s, ly = -(-dx * s + dy * c), a = Math.atan2(ly, lx) + (hash(i) - .5) * 1.1;
    m.cracks[e.side].push({ t: e.t, i, mag: e.mag, a, x: Math.cos(a) * 33, y: Math.sin(a) * (a < 0 ? 46 : 33) - 2 }); } });
}
function drawParticles(g, evs, t) {
  for (const e of evs) {
    const q = t - e.t; if (q < 0 || q > 1.3) continue;
    const wood = e.type === 'snap', n = { snap: 16, joint: 12, hit: 12, press: 10, crack: 7, ropesnap: 8, repair: 8, eggbreak: 0 }[e.type];
    if (q < .32 && e.type !== 'crack' && e.type !== 'press') { const u = q / .32, R = (e.type === 'eggbreak' ? 130 : e.type === 'hit' ? 60 : 44) * Math.sqrt(u); g.strokeStyle = e.type === 'repair' ? `rgba(140,255,170,${1 - u})` : e.type === 'joint' ? `rgba(255,96,52,${1 - u})` : `rgba(255,246,214,${1 - u})`; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(e.x, -e.y, R, 0, TAU); g.stroke(); }
    if (q < .1 && (wood || e.type === 'joint' || e.type === 'hit')) { g.save(); g.translate(e.x, -e.y); g.rotate(e.i); g.fillStyle = `rgba(255,250,220,${1 - q * 7})`; g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 9 : 34 + 16 * hash(e.i + k); g.lineTo(Math.cos(k / 16 * TAU) * r, Math.sin(k / 16 * TAU) * r); } g.fill(); g.restore(); }
    for (let i = 0; i < n; i++) {
      const h = hash(e.i * 61 + i), a = h * TAU, v = 90 + 280 * hash(e.i * 67 + i), life = .5 + .7 * hash(e.i * 71 + i); if (q > life) continue;
      const dust = e.type === 'press' || (e.type === 'hit' && i % 2), x = e.x + Math.cos(a) * v * q * (dust ? .5 : 1), y = Math.max(e.y + (Math.sin(a) * v + 130) * q * (dust ? .35 : 1) - (dust ? 0 : 490 * q * q), e.y > 0 && Math.abs(e.x) < SIM.PLAT ? 2 : -168), al = 1 - q / life;
      g.save(); g.translate(x, -y); g.globalAlpha = al;
      if (dust) { g.fillStyle = 'rgba(226,214,186,.35)'; g.beginPath(); g.arc(0, 0, 6 + q * 34, 0, TAU); g.fill(); }
      else { g.rotate(a + q * 14 * (h - .5)); g.fillStyle = wood ? (i % 2 ? '#f3c98e' : '#8d5526') : e.type === 'crack' ? '#fff0d2' : e.type === 'repair' ? '#8dffaf' : e.type === 'joint' ? (i % 2 ? '#ffd25a' : '#ff6a35') : '#e9d7ae'; const s = wood ? 11 : 6; g.fillRect(-s / 2, -1.7, s, 3.4); }
      g.restore();
    }
  }
}
function drawSide(m, i, t, o) {
  const S = m.sides[i], fr = sample(S, t), T = S.topo[fr.topo], slot = m.slots[i], k = COL[slot], g = X, cx = 480 + i * 960, evs = m.evs[i];
  const r = roundAt(t), dead = evs.find(e => e.type === 'eggbreak' && e.t <= t), d = m.deaths[i];
  let zoom = 1, fx = 0, fy = 200; if (d < Infinity) { const z = sm((t - d + .55) / .5) * sm((d + 1.5 - t) / .5); zoom = 1 + .42 * z; const q = sample(S, Math.min(t, d)).egg; fx = q[0] * z; fy = lerp(200, clamp(q[1] + 50, -40, 260), z); }
  let sx = 0, sy = 0; for (const e of evs) { const q = t - e.t; if (q >= 0 && q < .4) { const a = { hit: 9, snap: 5, joint: 4, eggbreak: 11, press: 4 }[e.type] || 0; sx += a * (1 - q / .4) * Math.sin(q * 90 + e.i); sy += a * (1 - q / .4) * Math.cos(q * 77 + e.i); } }
  sx = clamp(sx, -14, 14); sy = clamp(sy, -14, 14);
  g.save(); g.beginPath(); g.rect(i * 960, 0, 960, H); g.clip();
  g.save(); const px = cx, py = GY - 200 * Z; g.translate(px + sx * .5, py + sy * .5); g.scale(1 + (zoom - 1) * .6, 1 + (zoom - 1) * .6); g.translate(-px - fx * .6, -py + (fy - 200) * .6); g.drawImage(m.back, 0, 0, W, H); g.restore();
  g.translate(px + sx, py + sy); g.scale(Z * zoom, Z * zoom); g.translate(-fx, fy);
  const P = j => [fr.n[j * 4], -fr.n[j * 4 + 1]], gx = fr.g[0], gy = -fr.g[1];
  // Shadows on the wall
  g.save(); g.globalAlpha = .2; g.translate(20, 24); T.m.forEach((q, j) => q.dead || drawMember(g, q, j, P(q.a), P(q.b), 1, 0, k, true)); g.fillStyle = '#000'; if (!dead) { g.save(); g.translate(fr.egg[0], -fr.egg[1]); g.rotate(-fr.egg[2]); eggPath(g); g.fill(); g.restore(); } if (fr.ball) { g.beginPath(); g.arc(fr.ball[0], -fr.ball[1], fr.ball[2], 0, TAU); g.fill(); } if (fr.press) g.fillRect(-275, -fr.press[0] - 40, 550, 40); g.restore();
  // Shaker table
  const PL = SIM.PLAT;
  for (const x of [-225, -75, 75, 225]) { g.lineCap = 'butt'; g.strokeStyle = '#13272a'; g.lineWidth = 26; g.beginPath(); g.moveTo(x + gx, gy + 40); g.lineTo(x, 168); g.stroke(); g.strokeStyle = '#9fb4ba'; g.lineWidth = 11; g.beginPath(); g.moveTo(x + gx, gy + 40); g.lineTo(x + gx * .5, 108 + gy * .5); g.stroke(); g.strokeStyle = '#e3a21c'; g.lineWidth = 19; g.beginPath(); g.moveTo(x + gx * .5, 100 + gy * .5); g.lineTo(x, 164); g.stroke(); g.fillStyle = '#13272a'; g.fillRect(x - 26, 160, 52, 9); }
  g.save(); g.translate(gx, gy); let q = g.createLinearGradient(0, 0, 0, 44); q.addColorStop(0, '#c8d3d2'); q.addColorStop(.18, '#7f9698'); q.addColorStop(1, '#354c50'); g.fillStyle = q; g.fillRect(-PL, 0, PL * 2, 44); hazard(g, -PL, 16, PL * 2, 15, 15); g.fillStyle = k; g.fillRect(-PL, 38, PL * 2, 6); g.fillStyle = '#fff'; g.globalAlpha = .7; g.fillRect(-PL, 0, PL * 2, 2); g.restore();
  if (dead) drawSplat(g, dead, t);
  T.n.forEach((n, j) => { if (n.anchor) { const p = P(j); g.fillStyle = '#263c42'; g.fillRect(p[0] - 21, gy - 7, 42, 8); g.fillStyle = '#d99f35'; g.fillRect(p[0] - 17, gy - 11, 6, 5); g.fillRect(p[0] + 11, gy - 11, 6, 5); } });
  const look = fr.ball ? fr.ball : fr.press ? [fr.egg[0], fr.press[0]] : [fr.egg[0] + Math.sin(t * 1.3) * 200, 160];
  const mm = pass => T.m.forEach((q, j) => { if (q.dead || (q.type === 'rope' || q.type === 'spring') !== pass) return; drawMember(g, q, j, P(q.a), P(q.b), fr.m[j * 2] ?? 1, fr.m[j * 2 + 1] || 0, k, false); });
  mm(true); if (!dead) drawEgg(g, fr.egg, m.cracks[i].filter(c => c.t <= t), look, t, o.win === i ? Math.abs(Math.sin(t * 7)) * 9 : undefined); mm(false);
  T.n.forEach((n, j) => { if (!n.free) drawJoint(g, n, P(j), fr.n[j * 4 + 2], fr.n[j * 4 + 3], j); else if (n.torn) { const p = P(j); g.fillStyle = '#ff5a34'; g.strokeStyle = '#2a0e06'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 6.5, 0, Math.PI); g.fill(); g.stroke(); } });
  if (fr.ball) {
    const [x, y, R, ax, ay] = fr.ball; g.strokeStyle = '#14201f'; g.lineWidth = 7; g.beginPath(); g.moveTo(ax, -Math.max(ay, 600)); g.lineTo(x, -y - 0); g.stroke(); g.strokeStyle = '#a9bbbc'; g.lineWidth = 3; g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
    q = g.createRadialGradient(x - R * .4, -y - R * .45, 2, x, -y, R); q.addColorStop(0, '#d9e4e6'); q.addColorStop(.3, '#66797f'); q.addColorStop(1, '#172327'); g.fillStyle = q; g.beginPath(); g.arc(x, -y, R, 0, TAU); g.fill(); g.strokeStyle = '#0d1618'; g.lineWidth = 2.5; g.stroke();
    g.save(); g.beginPath(); g.arc(x, -y, R - 1, 0, TAU); g.clip(); g.globalAlpha = .9; hazard(g, x - R, -y - 5, R * 2, 11, 11); g.restore();
  }
  if (fr.press) {
    const y = -fr.press[0], fo = fr.press[1]; for (const x of [-170, 170]) { q = g.createLinearGradient(x - 20, 0, x + 20, 0); q.addColorStop(0, '#5b6f76'); q.addColorStop(.35, '#f1f7f8'); q.addColorStop(1, '#46575d'); g.fillStyle = q; g.fillRect(x - 14, -700, 28, 700 + y - 34); g.fillStyle = '#b07a12'; g.fillRect(x - 28, y - 58, 56, 22); }
    q = g.createLinearGradient(0, y - 40, 0, y); q.addColorStop(0, '#ffd863'); q.addColorStop(.6, '#d6961a'); q.addColorStop(1, '#6d470a'); g.fillStyle = q; g.fillRect(-275, y - 40, 550, 40); hazard(g, -275, y - 13, 550, 13, 14); g.strokeStyle = '#33230a'; g.lineWidth = 2; g.strokeRect(-275, y - 40, 550, 40);
    if (r.kind === 'press' && r.act > 0) { g.fillStyle = '#1b1710'; g.font = `700 20px ${F}`; g.textAlign = 'center'; g.fillText(Math.round(fo / 1000) + ' kN', 0, y - 19); }
  }
  drawParticles(g, evs, t);
  g.restore();
  g.save(); g.beginPath(); g.rect(i * 960, 0, 960, H); g.clip();
  if (dead && o.win !== i) { const a = sm((t - dead.t - .9) / .6); g.fillStyle = `rgba(8,20,22,${.42 * a})`; g.fillRect(i * 960, 198, 960, 810); if (a > 0 && !o.card) { g.save(); g.translate(cx, 480); g.rotate(-.07); g.scale(2 - a, 2 - a); g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = '#ff5b3a'; g.fillRect(-250, -62, 500, 124); g.fillStyle = '#fff'; g.font = `800 60px ${F}`; g.fillText('EGG BROKEN', 0, 6); g.font = `600 31px ${F}`; g.fillText(`survived ${(dead.t - SIM.SETTLE).toFixed(1)} s`, 0, 44); g.restore(); } }
  g.restore();
}
function roundAt(t) { const q = t - SIM.SETTLE; if (q < 0) return { no: -1, act: q }; const no = Math.min(SIM.ROUNDS.length - 1, Math.floor(q / SIM.ROUND_T)); return { no, ...SIM.ROUNDS[no], act: q - no * SIM.ROUND_T - SIM.INTRO }; }
function icon(g, kind, x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = c; g.lineWidth = 3;
  if (kind === 'press') { g.fillRect(-11, 0, 22, 6); g.fillRect(-3, -11, 6, 11); g.fillRect(-11, 9, 22, 2); } else if (kind === 'ball') { g.beginPath(); g.moveTo(8, -12); g.lineTo(-2, 2); g.stroke(); g.beginPath(); g.arc(-3, 4, 7, 0, TAU); g.fill(); } else { g.beginPath(); [[-12, 0], [-7, 0], [-4, -10], [1, 10], [4, -4], [7, 0], [12, 0]].forEach(p => g.lineTo(...p)); g.stroke(); }
  g.restore();
}
function fit(g, s, w, size, wt = 800) { do g.font = `${wt} ${size}px ${F}`; while (g.measureText(s).width > w && (size -= 2) > 14); }
function drawHud(m, t, o) {
  const g = X, r = roundAt(t); g.drawImage(m.front, 0, 0, W, H); g.textBaseline = 'alphabetic';
  for (let i = 0; i < 2; i++) {
    const slot = m.slots[i], fr = sample(m.sides[i], t), hp = Math.ceil(fr.egg[3]), left = i ? 1130 : 50, w = 740, bw = w * fr.egg[3] / 100;
    g.textAlign = 'left'; g.fillStyle = '#fff'; fit(g, names()[slot], 560, 50); g.fillText(names()[slot], left, 66);
    g.textAlign = 'right'; g.font = `700 40px ${F}`; g.fillStyle = hp > 60 ? '#a6e8b4' : hp > 25 ? '#ffc531' : '#ff6a4d'; g.fillText(hp ? hp + '%' : 'BROKEN', left + w, 64);
    g.fillStyle = '#23393b'; g.fillRect(left, 86, w, 26); g.fillStyle = hp > 60 ? COL[slot] : hp > 25 ? '#ffc531' : '#ff5130'; g.fillRect(left, 86, bw, 26); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(left, 86, bw, 8);
    g.textAlign = i ? 'right' : 'left'; g.font = `600 27px ${F}`; g.fillStyle = '#e8e2cf'; g.fillText(`Snapped ${fr.bm}   Joints lost ${fr.bj}`, i ? 1885 : 35, 1055);
  }
  g.textAlign = 'center'; g.fillStyle = '#ffc531'; if (r.no >= 0) { icon(g, r.kind, 960, 42, 1.9, '#ffc531'); g.font = `700 27px ${F}`; g.fillText(`Round ${r.no + 1}`, 960, 97); g.font = `600 22px ${F}`; g.fillStyle = '#fff'; g.fillText(Math.max(0, t - SIM.SETTLE).toFixed(1) + ' s', 960, 127); } else { g.font = `700 34px ${F}`; g.fillText('READY', 960, 82); }
  for (let k = 0; k < SIM.ROUNDS.length; k++) { const x = 960 + (k - 4.5) * 44, on = k === r.no; g.fillStyle = on ? '#ffc531' : k < r.no ? '#6f8f8e' : '#1d3335'; g.beginPath(); g.arc(x, 1046, on ? 20 : 16, 0, TAU); g.fill(); icon(g, SIM.ROUNDS[k].kind, x, 1046, on ? .95 : .72, on ? '#1b1a12' : k < r.no ? '#12282a' : '#7b9796'); }
  if (!o.noBanner && r.no >= 0) { const u = r.act + SIM.INTRO, a = sm(u / .15) * sm((1.35 - u) / .25); if (a > 0) {
    g.save(); g.globalAlpha = a; g.translate((1 - sm(u / .25)) * -120, 0); const s = r.level === 4 ? 'FINAL PRESS' : NAME[r.kind]; g.font = `800 78px ${F}`; const w = g.measureText(s).width + 190; g.fillStyle = 'rgba(12,28,30,.94)'; g.fillRect(960 - w / 2, 222, w, 118); g.fillStyle = '#ffc531'; g.fillRect(960 - w / 2, 334, w, 6); icon(g, r.kind, 960 - w / 2 + 68, 280, 3, '#ffc531'); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(s, 960 - w / 2 + 130, 296); g.font = `600 24px ${F}`; g.fillStyle = '#ffc531'; g.fillText(r.level === 4 ? 'nothing holds this' : `strength ${r.level} of 3`, 960 - w / 2 + 133, 326); g.restore(); } }
}
function drawCard(m, q, series) {
  const g = X, a = sm(q / .35), w = m.winSlot; g.save(); g.fillStyle = `rgba(8,20,22,${.62 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.translate(960, 540 + (1 - a) * 50);
  g.fillStyle = '#10272a'; g.fillRect(-640, -330, 1280, series ? 660 : 480); g.fillStyle = w < 0 ? '#ffc531' : COL[w]; g.fillRect(-640, -330, 1280, 14); g.textAlign = 'center';
  const nm = names(), s = w < 0 ? 'Draw' : nm[w] + ' wins'; g.fillStyle = '#fff'; fit(g, s, 1160, 118); g.fillText(s, 0, -172);
  g.font = `600 38px ${F}`; g.fillStyle = '#c9d8d4'; for (let i = 0; i < 2; i++) { g.fillStyle = COL[i]; g.textAlign = i ? 'left' : 'right'; const v = m.alive[i] ? 'egg survived' : m.surv[i].toFixed(1) + ' s'; fit(g, `${nm[i]}: ${v}`, 560, 38, 600); g.fillText(`${nm[i]}: ${v}`, i ? 30 : -30, -98); }
  if (series) {
    const u = sm((q - .7) / .4); g.globalAlpha = a * u; g.fillStyle = '#1c393c'; g.fillRect(-640, -60, 1280, 390); g.textAlign = 'center'; g.fillStyle = '#ffc531'; g.font = `700 32px ${F}`; g.fillText(`After ${series.rows.length} matches`, 0, -8);
    const f = v => String(v).replace('.5', '½').replace(/^0½/, '½'); g.font = `800 150px ${F}`; g.fillStyle = COL[0]; g.textAlign = 'right'; g.fillText(f(series.pts[0]), -60, 150); g.fillStyle = COL[1]; g.textAlign = 'left'; g.fillText(f(series.pts[1]), 60, 150); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(':', 0, 138);
    g.font = `600 34px ${F}`; for (let i = 0; i < 2; i++) { g.fillStyle = COL[i]; g.textAlign = i ? 'left' : 'right'; fit(g, nm[i], 250, 36, 700); g.fillText(nm[i], i ? 330 : -330, 118); }
    series.rows.forEach((r, k) => { const x = (k - (series.rows.length - 1) / 2) * 72; g.fillStyle = r.win < 0 ? '#8a9b98' : COL[r.win]; g.globalAlpha = a * sm((q - 1 - k * .07) / .2); g.fillRect(x - 28, 205, 56, 56); g.fillStyle = '#14181a'; g.textAlign = 'center'; g.font = `700 28px ${F}`; g.fillText(r.win < 0 ? '=' : 'AB'[r.win], x, 243); });
    g.globalAlpha = a * u; g.fillStyle = '#b9ccc8'; g.textAlign = 'center'; g.font = `600 25px ${F}`; g.fillText(`Average survival ${series.avg[0].toFixed(1)} s and ${series.avg[1].toFixed(1)} s`, 0, 304);
  }
  g.restore();
}
