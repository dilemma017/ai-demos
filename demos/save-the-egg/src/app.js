const $ = id => document.getElementById(id), names = () => [0, 1].map(i => $('n' + i).value.trim() || 'Entry ' + 'AB'[i]);
let series = null, busy = false, play = null, gateGo = null, AC = null, live = null;

const DR = { snap: 4, joint: 3, ropesnap: 2.5, hit: 2.5, press: 1, crack: 4, eggbreak: 0, repair: 0 };
function dramaIn(m, a, b) { const c = {}; let s = 0; for (const e of m.events) if (e.t >= a && e.t < b) { const k = e.type + e.side; c[k] = (c[k] || 0) + 1; s += DR[e.type] * (.4 + .6 * e.mag) / Math.sqrt(c[k]); } return s; }
// The teaser stops at the first break, so it never shows who loses.
function teaserStart(m) {
  const d = Math.min(...m.deaths, m.duration); let best = Math.max(0, d - 2), v = -1;
  for (let a = SIM.SETTLE; a <= d - 2 + 1e-9; a += 1 / 12) { const s = dramaIn(m, a, a + 2) + dramaIn(m, a + 1, a + 2) * .3; if (s > v) { v = s; best = a; } }
  return best;
}
function makePlan(m, show) {
  const d = Math.min(...m.deaths), segs = [], end = m.duration; let o = 0;
  const add = (type, dur, a = 0, speed = 1, extra) => { if (dur <= 1e-6) return; segs.push({ type, o0: o, o1: o + dur, a, b: a + dur * speed, speed, ...extra }); o += dur; };
  let parts = [[show ? .5 : 0, end]], slow = [];
  for (const q of m.deaths) if (q < Infinity && !slow.some(s => Math.abs(s - q) < .9)) slow.push(q);
  const slowCost = slow.length * (.55 / .35 - .55), MAX = 28.5, MIN = 20.4;
  if (show) {
    let len = end - .5 + slowCost;
    if (len > MAX) {
      // Cut in one-second cells: keep the opening, each egg break, the best second of every round, then the loudest rest.
      const n = Math.ceil(end - .5), keep = new Set([0, 1]), cell = t => clamp(Math.floor(t - .5), 0, n - 1), cap = Math.floor(MAX - slowCost);
      for (const q of slow) for (let k = -2; k <= 2; k++) keep.add(cell(q + k));
      const sc = Array.from({ length: n }, (_, i) => ({ i, r: roundAt(i + 1).no, s: dramaIn(m, i + .5, i + 1.5) + (roundAt(i + 1).act > 0 ? .5 : 0) })).sort((a, b) => b.s - a.s || a.i - b.i), seen = new Set();
      for (const c of sc) if (!seen.has(c.r)) { seen.add(c.r); if (keep.size < cap) keep.add(c.i); }
      for (const c of sc) for (const j of [c.i, c.i - 1]) if (j >= 0 && keep.size < cap) keep.add(j);
      parts = []; for (const i of [...keep].sort((a, b) => a - b)) { const a = i + .5, b = Math.min(end, i + 1.5), p = parts.at(-1); if (p && Math.abs(p[1] - a) < 1e-6) p[1] = b; else parts.push([a, b]); }
      len = parts.reduce((s, p) => s + p[1] - p[0], 0) + slowCost;
    }
    const t = teaserStart(m); add('teaser', 2, t); add('title', .6);
    m.need = Math.max(0, MIN - len);
  }
  const p0 = o;
  for (const [a, b] of parts) {
    let x = a; const cut = a > parts[0][0] ? { cut: true } : {}; let first = true;
    for (const q of slow) { const s0 = Math.max(x, q - .2), s1 = Math.min(b, q + .35); if (s1 <= s0) continue; if (s0 > x) { add('play', s0 - x, x, 1, first ? cut : {}); first = false; } add('play', (s1 - s0) / .35, s0, .35); x = s1; }
    if (b > x) add('play', b - x, x, 1, first ? cut : {});
  }
  if (show && m.need > 0) { const w = 2.4, sp = clamp(w / m.need, .15, .5), a = clamp(d - 1.4, 0, Math.max(0, end - w)); add('play', w / sp, a, sp, { replay: true, cut: true }); }
  const playLen = o - p0; add('win', show ? 5 : 4, end);
  return { segs, total: o, playLen, show };
}
function drawAt(plan, m, o) {
  const s = plan.segs.find(q => o < q.o1) || plan.segs.at(-1), q = Math.min(o, plan.total) - s.o0; X.setTransform(SC, 0, 0, SC, 0, 0); X.globalAlpha = 1;
  const t = s.type === 'title' ? 0 : s.type === 'win' ? m.duration : Math.min(m.duration, s.a + q * s.speed), opt = { win: s.type === 'win' ? m.winner : undefined, card: s.type === 'win', noBanner: s.type !== 'play' || s.replay };
  if (s.type === 'title') {
    X.drawImage(m.back, 0, 0, W, H); X.fillStyle = 'rgba(8,20,22,.7)'; X.fillRect(0, 0, W, H); const k = 1 + .25 * (1 - sm(q / .18)); X.save(); X.translate(960, 600); X.scale(k, k); X.save(); X.translate(0, -290); X.scale(3.1, 3.1); drawEgg(X, [0, 0, Math.sin(q * 9) * .06, 100, 0, 0], [], [Math.sin(q * 5) * 90, 60], q + .2, 0); X.restore(); X.textAlign = 'center'; X.fillStyle = '#fff'; X.font = `800 170px ${F}`; X.fillText('Save the Egg', 0, 20);
    const nm = names(), sl = m.slots; X.font = `700 54px ${F}`; X.fillStyle = COL[sl[0]]; X.textAlign = 'right'; X.fillText(nm[sl[0]], -50, 130); X.fillStyle = COL[sl[1]]; X.textAlign = 'left'; X.fillText(nm[sl[1]], 50, 130); X.fillStyle = '#fff'; X.textAlign = 'center'; X.fillText('vs', 0, 128); X.restore();
    return;
  }
  drawSide(m, 0, t, opt); drawSide(m, 1, t, opt); drawHud(m, t, opt);
  if (s.replay) { X.fillStyle = '#ff5b3a'; X.fillRect(846, 212, 228, 58); X.fillStyle = '#fff'; X.textAlign = 'center'; X.font = `800 38px ${F}`; X.fillText('REPLAY', 960, 255); }
  if (s.cut && q < .16) { X.fillStyle = `rgba(255,248,226,${.75 * (1 - q / .16)})`; X.fillRect(0, 0, W, H); }
  if (s.type === 'win') drawCard(m, q, plan.show ? series : null);
}
function startPlayback(m, plan) {
  stopAudio(); AC ??= new AudioContext(); AC.resume(); live = scheduleAudio(AC, plan, m, AC.currentTime + .08);
  play = { m, plan, t0: performance.now() + 80, done: false }; $('menu').style.display = 'none'; $('gate').style.display = 'none';
}
function stopAudio() { if (live) { live.gain.value = 0; live.disconnect(); live = null; } }
function loop(now) { if (play) { const o = Math.max(0, (now - play.t0) / 1000); if (!play.done) drawAt(play.plan, play.m, o); if (o >= play.plan.total) play.done = true; } requestAnimationFrame(loop); }
function gate(a, b, go) { $('gt').textContent = a; $('gs').textContent = b; $('gate').style.display = 'grid'; gateGo = go || null; }
function showMenu() { stopAudio(); play = null; gateGo = null; $('gate').style.display = 'none'; $('menu').style.display = 'grid'; idle(); refresh(); }

const seedVal = () => clamp(Math.floor(+$('seed').value || 0), 0, 4294967295), yieldUI = () => new Promise(r => setTimeout(r, 0));
async function runSeries(base, prog) {
  const rows = [], pts = [0, 0], sum = [0, 0]; let last = null;
  for (let i = 0; i < 10; i++) {
    const seed = (base + i) % 4294967296; if (prog) prog(i); const m = await simulate(seed, yieldUI); last = m;
    rows.push({ seed, win: m.winSlot, surv: m.surv, alive: m.alive, slots: m.slots, hash: m.hash, notes: m.notes, strikes: m.strikes }); if (m.winSlot < 0) { pts[0] += .5; pts[1] += .5; } else pts[m.winSlot]++; sum[0] += m.surv[0]; sum[1] += m.surv[1];
  }
  return series = { base, rows, pts, avg: sum.map(v => v / 10) };
}
async function prepare(seed, show, prog) {
  if (show && !series) await runSeries(seed, prog);
  const m = await simulate(seed, yieldUI); prepMatch(m); return { m, plan: makePlan(m, show) };
}
async function guard(fn) { if (busy) return; busy = true; refresh(); $('msg').textContent = ''; try { await fn(); } catch (e) { showMenu(); $('msg').textContent = e.message; } finally { busy = false; refresh(); } }
function refresh() { const ok = ENT[0] && ENT[1] && !busy; for (const b of ['bM', 'b10', 'bS']) $(b).disabled = !ok; for (const i of [0, 1]) $('f' + i).disabled = busy; }
function showResults() {
  const el = $('res'); el.replaceChildren(); if (!series) return; const nm = names(), a = document.createElement('div'); a.id = 'agg'; a.textContent = `${nm[0]} ${series.pts[0]} : ${series.pts[1]} ${nm[1]}`; el.append(a);
  const t = document.createElement('table'), row = (tag, c) => { const r = t.insertRow(); c.forEach(v => { const d = document.createElement(tag); d.textContent = v; r.append(d); }); };
  row('th', ['Seed', 'Left side', 'Winner', nm[0] + ' survived', nm[1] + ' survived', 'State hash', 'Notes']);
  series.rows.forEach(r => row('td', [r.seed, nm[r.slots[0]], r.win < 0 ? 'Draw' : nm[r.win], ...[0, 1].map(i => r.surv[i].toFixed(2) + ' s' + (r.alive[i] ? ' (survived)' : '')), r.hash, r.notes.map((n, i) => n && `${nm[i]}: ${n}`).filter(Boolean).join('; ')])); el.append(t);
}
function preview(slot) {
  const g = $('p' + slot).getContext('2d'), e = ENT[slot]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 250, 190); if (!e) return; g.translate(125, 180); g.scale(.52, .52); g.fillStyle = '#7f9698'; g.fillRect(-230, 0, 460, 7);
  const p = e.bp.nodes.map(n => [n.x, -n.y]); g.save(); g.translate(0, -e.bp.egg.y); eggPath(g); g.fillStyle = '#ffeccb'; g.fill(); g.restore(); e.bp.members.forEach((m, j) => { const A = p[m.a], B = p[m.b]; drawMember(g, { ...m, L: Math.hypot(A[0] - B[0], A[1] - B[1]), gen: 0, ct: .5 }, j, A, B, 1, 0, COL[slot], false); }); e.bp.nodes.forEach((n, i) => drawJoint(g, n, p[i], 1, 0, i));
}
async function setEntry(slot, name, src) {
  series = null; $('res').replaceChildren(); const r = await loadEntry(slot, name, src), s = $('s' + slot);
  s.className = 'st ' + (r.ok ? 'ok' : 'bad'); s.textContent = r.ok ? `${name} accepted, ${r.cost.toFixed(1)} of ${L.budget} points` : `${name} rejected: ${r.reason}`; preview(slot); refresh(); return r;
}
for (const i of [0, 1]) {
  $('f' + i).onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 300000) { ENT[i] = null; series = null; $('s' + i).className = 'st bad'; $('s' + i).textContent = 'Rejected: file is larger than 300 kB'; preview(i); return refresh(); } if (/^Entry [AB]$/.test($('n' + i).value)) $('n' + i).value = f.name.replace(/\.js$/i, '').slice(0, 22); await setEntry(i, f.name, await f.text()); e.target.value = ''; };
  $('n' + i).oninput = showResults;
}
$('bM').onclick = () => guard(async () => { $('msg').textContent = 'Simulating'; const { m, plan } = await prepare(seedVal(), false); startPlayback(m, plan); });
$('b10').onclick = () => guard(async () => { await runSeries(seedVal(), i => $('msg').textContent = `Match ${i + 1} of 10`); $('msg').textContent = ''; showResults(); });
$('bS').onclick = () => guard(async () => { $('menu').style.display = 'none'; gate('Preparing Showtime', 'Simulating'); const { m, plan } = await prepare(seedVal(), true, i => $('gs').textContent = `Match ${i + 1} of 10`); showResults(); gate('Press Space to start', 'Esc returns to the menu', () => startPlayback(m, plan)); });
addEventListener('keydown', e => {
  if (e.code === 'Escape' && !busy) showMenu();
  if (e.code === 'Space' && !/INPUT/.test(document.activeElement.tagName) || e.code === 'Space' && gateGo) { if (gateGo) { e.preventDefault(); const g = gateGo; gateGo = null; document.activeElement.blur(); g(); } else if (play && play.done) { e.preventDefault(); startPlayback(play.m, play.plan); } }
});
function resize() { const k = Math.min(innerWidth / W, innerHeight / H); $('stage').style.transform = `scale(${k}) translate(-50%,-50%)`; }
addEventListener('resize', resize); resize();
function idle() { X.setTransform(SC, 0, 0, SC, 0, 0); X.drawImage(makeBack([0, 1]), 0, 0, W, H); X.drawImage(makeFront([0, 1]), 0, 0, W, H); }
idle(); refresh(); requestAnimationFrame(loop);
window.ARENA = { setEntry, prepare, drawAt, runSeries, simulate, makePlan, get series() { return series; },
  async renderAudio(plan, m) { const ac = new OfflineAudioContext(2, Math.ceil((plan.total + .3) * 48000), 48000); scheduleAudio(ac, plan, m, .02); return ac.startRendering(); } };
