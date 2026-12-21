/* ===== UI + PLAYBACK ===== */
const $ = id => document.getElementById(id), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
const G = { mode: 'lobby', entries: [null, null], recs: new Map(), series: null, plan: null, T: 0, speed: 1, gen: 0, muted: false };
const view = new ArenaView($('gl')), nameOf = i => $('name' + i).value.trim() || 'Entry ' + 'AB'[i], LABEL = { spinner: 'Spinner', hammer: 'Hammer', flipper: 'Flipper', flamer: 'Flamer', cannon: 'Cannon' };
function resize() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('stage').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; const d = Math.min(3840 / (1920 * k), devicePixelRatio || 1); view.size(Math.max(640, Math.round(1920 * k * d)), Math.max(360, Math.round(1080 * k * d))); }
addEventListener('resize', resize); resize();

/* --- entries --- */
async function loadEntry(i, text, file) {
  const gen = ++G.gen; $('stat' + i).className = 'stat'; $('stat' + i).textContent = 'Checking ' + file + ' …';
  const v = await checkEntry(text); if (gen < G.gen && G.pending === i) return v; G.recs.clear(); G.series = null; $('board').hidden = true; const s = $('stat' + i); s.replaceChildren();
  if (!v.ok) { G.entries[i] = null; s.classList.add('bad'); s.append(el('b', '', 'REJECTED · ' + file)); v.errors.slice(0, 4).forEach(e => s.append(el('p', '', e))); }
  else {
    G.entries[i] = { src: text, spec: v.spec, cost: v.cost, file }; s.classList.add('good'); s.append(el('b', '', `${v.cost} / ${RULES.budget} points · ${file}`));
    s.append(el('p', '', `${v.spec.chassis} chassis, ${v.spec.wheels}, armor ${SIDES.map(k => v.spec.armor[k]).join('/')}`), el('p', '', v.spec.weapons.map(w => `${LABEL[w.type]} (${w.mount})`).join(' + ') || 'No weapons'));
    const n = $('name' + i); if (!n.dataset.edited) n.value = v.spec.name || file.replace(/\.js$/i, '');
  }
  refresh(); preview(); return v;
}
[0, 1].forEach(i => { $('file' + i).addEventListener('change', async e => { const f = e.target.files[0]; if (f) await loadEntry(i, await f.text(), f.name); e.target.value = ''; }); $('name' + i).addEventListener('input', e => { e.target.dataset.edited = e.target.value ? '1' : ''; drawBoard(); }); });
function preview() { const E = G.entries; if (!E[0] && !E[1]) { G.preview = null; view.rec && view.setMatch({ specs: [null, null], order: [0, 1], vents: [], sawX: 3, events: [], frames: new Float32Array(SNAP * 2), n: 1, shots: [null] }); view.rec = null; return; }
  const specs = E.map((e, i) => e ? e.spec : E[1 - i].spec), sim = new DuelSim(specs, 2), f = []; sim.bots.forEach((b, i) => { b.x = i ? 2.5 : -2.5; b.y = 1.4; b.angle = i ? 2.5 : 0.64; }); sim.snap(f); G.preview = { seed: 2, order: [0, 1], specs: E.map(e => e && e.spec), vents: sim.vents, sawX: sim.sawX, sawPhase: 0, events: [], frames: new Float32Array(f), n: 1, shots: [null], coreMax: sim.bots.map(b => b.coreMax), time: 1e9, winSlot: -1 }; }
function refresh() { const ok = G.entries[0] && G.entries[1] && G.mode === 'lobby'; ['one', 'ten', 'show'].forEach(k => { $(k).disabled = !ok; }); if (G.mode === 'lobby') $('note').textContent = ok ? 'Both entries accepted. Pick a mode.' : 'Load two entry files to begin. sample-entry.js works in both slots.'; }
const seedVal = () => { const v = Math.floor(Math.abs(+$('seed').value)) || 1; $('seed').value = Math.min(v, 4e9); return Math.min(v, 4e9); };

/* --- running matches --- */
async function getRec(seed, label) { if (!G.recs.has(seed)) G.recs.set(seed, await runMatch(G.entries, seed, t => { $('note').textContent = `${label} · ${t.toFixed(0)} s simulated`; })); return G.recs.get(seed); }
async function runSeries(base) {
  const recs = []; for (let i = 0; i < 10; i++) { $('bar').style.width = i * 10 + '%'; recs.push(await getRec(base + i, `Match ${i + 1} of 10`)); } $('bar').style.width = '0';
  const pts = [0, 0]; recs.forEach(r => { if (r.winner < 0) { pts[0] += 0.5; pts[1] += 0.5; } else pts[r.winner]++; }); G.series = { base, recs, pts }; drawBoard(); return G.series;
}
const fmt = v => v % 1 ? v.toFixed(1) : String(v);
function drawBoard() {
  const s = G.series; if (!s) return; $('board').hidden = false; $('agg').replaceChildren(el('span', 'ca', nameOf(0)), el('b', '', `${fmt(s.pts[0])} – ${fmt(s.pts[1])}`), el('span', 'cb', nameOf(1)));
  $('rows').replaceChildren(...s.recs.map((r, i) => { const d = el('button', 'row ' + (r.winner < 0 ? '' : r.winner ? 'wb' : 'wa')); d.append(el('i', '', String(i + 1)), el('span', '', `seed ${r.seed}`), el('span', '', r.swapped ? 'A right' : 'A left'), el('b', '', r.winner < 0 ? 'Draw' : nameOf(r.winner)), el('span', '', `${r.method} ${r.time.toFixed(1)} s`)); d.title = 'Watch this match'; d.onclick = () => guard(async () => play(planFull(r))); return d; }));
  const f = [0, 1].map(e => s.recs.reduce((a, r) => a + r.faults[e], 0)); $('faults').textContent = f[0] + f[1] ? `Controller faults: ${nameOf(0)} ${f[0]}, ${nameOf(1)} ${f[1]}` : 'No controller faults';
}
async function guard(fn) { if (G.mode !== 'lobby') return; G.mode = 'busy'; refresh(); document.activeElement && document.activeElement.blur(); wake(); try { await fn(); } catch (e) { console.error(e); $('note').textContent = 'Error: ' + e.message; G.mode = 'lobby'; refresh(); $('note').textContent = 'Error: ' + e.message; } if (G.mode === 'busy') { G.mode = 'lobby'; refresh(); } }
$('one').onclick = () => guard(async () => play(planFull(await getRec(seedVal(), 'Match'))));
$('ten').onclick = () => guard(async () => { await runSeries(seedVal()); });
$('show').onclick = () => guard(async () => { await prepShow(seedVal()); G.mode = 'armed'; });
async function prepShow(seed) { const inS = G.series && seed >= G.series.base && seed < G.series.base + 10; if (!inS) await runSeries(seed); G.plan = planShow(await getRec(seed, 'Showtime')); G.T = 0; return G.plan; }

/* --- playback --- */
let au = null; function wake() { if (!au) { const c = new (window.AudioContext || webkitAudioContext)(); au = new DuelAudio(c); } if (au.c.state === 'suspended') au.c.resume(); }
function play(plan) { G.plan = plan; G.T = 0; G.speed = 1; G.mt = -1; G.seg = null; G.mode = 'play'; }
function lobby() { G.mode = 'lobby'; G.plan = null; if (au) au.frame(au.c.currentTime, silent); refresh(); }
const silent = { bots: [{ x: 0, speed: 0, throttle: 0, spin: 0 }, { x: 0, speed: 0, throttle: 0, spin: 0 }] };
function audioState(rec, mt, kind) {
  const i = Math.max(0, Math.min(rec.n - 1, Math.floor(mt * 60))), f = rec.frames; let flame = false;
  const bots = [0, 1].map(s => { const o = (i * 2 + s) * SNAP, w = rec.specs[s].weapons; let spin = 0; w.forEach((q, j) => { if (q.type === 'spinner') spin = f[o + 19 + j * 6]; if (f[o + 23 + j * 6] > 0.5) flame = true; }); return { x: f[o], speed: Math.hypot(f[o + 4], f[o + 5]), throttle: f[o + 13], spin }; });
  const vent = mt > RULES.hazardTime && rec.vents.some(v => { const c = (mt - RULES.hazardTime + 5 - v.group * 2.5) % 5; return c > 1 && c < 2.4; });
  return { bots, flame, vent, saw: mt > RULES.hazardTime, active: kind !== 'end', crowd: true, music: kind !== 'end', tense: mt > RULES.hazardTime || kind === 'teaser' };
}
function audioStep(A, plan, T, prev, t) { // shared by live playback and the offline peak test
  const p = planAt(plan, T), same = prev && prev.seg === p.seg; if (!same) { if (p.seg.kind === 'main' && p.seg.from === 0) A.horn(t); if (p.seg.kind === 'end') A.win(t); if (p.seg.cut && p.seg.kind === 'main') A.hiss(t, 'bandpass', 500, 2400, 0.8, 0.1, 0.03, 0.16, 0); }
  const from = same ? prev.mt : p.seg.from - 1e-4; for (const e of plan.rec.events) if (e.t > from && e.t <= p.mt) A.event(e, t + 0.004); A.frame(t, audioState(plan.rec, p.mt, p.seg.kind)); return p;
}
function buildHud(rec) {
  if (G.hudRec === rec) return; G.hudRec = rec;
  [0, 1].forEach(e => { const s = rec.order.indexOf(e), sp = rec.specs[s], box = $('parts' + e); box.querySelectorAll('[data-p]').forEach(n => { const k = n.dataset.p.split(':'); n.style.display = k[0] === 'panel' && !sp.armor[k[1]] ? 'none' : ''; });
    $('wp' + e).replaceChildren(...sp.weapons.map(w => { const d = el('div', 'chip'); d.append(el('span', '', LABEL[w.type]), el('i')); return d; })); });
}
const heat = k => k <= 0 ? '#2a2f37' : k > 0.6 ? '#dfe7f0' : k > 0.3 ? '#ffc545' : '#ff5a3c';
function hud(rec, mt) {
  buildHud(rec); const A = (s, t, k) => rec.frames[(Math.max(0, Math.min(rec.n - 1, Math.floor(t * 60))) * 2 + s) * SNAP + k];
  [0, 1].forEach(e => { const s = rec.order.indexOf(e), sp = rec.specs[s], hp = clamp01(A(s, mt, 6) / rec.coreMax[s]), late = clamp01(A(s, mt - 0.55, 6) / rec.coreMax[s]); $('hp' + e).style.transform = `scaleX(${hp})`; $('lag' + e).style.transform = `scaleX(${Math.max(hp, late)})`; $('pc' + e).textContent = Math.ceil(hp * 100); $('hp' + e).style.background = hp < 0.28 ? 'linear-gradient(#ff7a5c,#e0331a)' : '';
    $('parts' + e).querySelectorAll('[data-p]').forEach(n => { const [a, b] = n.dataset.p.split(':'); n.style.fill = a === 'core' ? heat(hp) : a === 'panel' ? heat(A(s, mt, 7 + SIDES.indexOf(b)) / Math.max(1, sp.armor[b] * RULES.armorHpPerPoint)) : heat(A(s, mt, b === 'left' ? 11 : 12) / RULES.wheels[sp.wheels].hp); });
    [...$('wp' + e).children].forEach((c, j) => { const w = sp.weapons[j], q = 18 + j * 6, D = RULES.weapons[w.type], dead = A(s, mt, q) <= 0, v = A(s, mt, q + 1), cd = A(s, mt, q + 2); c.classList.toggle('dead', dead); c.lastChild.style.transform = `scaleX(${dead ? 0 : w.type === 'spinner' ? v : w.type === 'flamer' ? 1 - v : clamp01(1 - cd / D.cooldown) * (w.type === 'cannon' && v <= 0 ? 0 : 1)})`; }); });
  const tm = Math.max(0, Math.min(mt, rec.time)); $('clock').textContent = Math.floor(tm / 60) + ':' + String(Math.floor(tm % 60)).padStart(2, '0'); $('clock').classList.toggle('hot', mt >= RULES.hazardTime);
  $('sub').textContent = mt >= RULES.zoneStart ? 'ZONE CLOSING' : mt >= RULES.hazardTime ? 'HAZARDS LIVE' : 'HAZARDS IN ' + Math.ceil(RULES.hazardTime - mt);
}
function callouts(rec, mt, on) {
  const L = on ? rec.events.filter(e => (e.type === 'break' || e.type === 'flip') && mt >= e.t && mt < e.t + 1.15).slice(-3) : [], P = $('calls'); while (P.children.length < 3) P.append(el('div', 'call'));
  [...P.children].forEach((n, i) => { const e = L[i]; n.style.display = e ? '' : 'none'; if (!e) return; const a = mt - e.t, q = view.project(e.x, 1.25 + a * 0.5 + i * 0.32, e.y), [k, v] = (e.part || '').split(':'); n.textContent = e.type === 'flip' ? 'FLIPPED' : k === 'panel' ? v.toUpperCase() + ' ARMOR OFF' : k === 'wheel' ? v.toUpperCase() + ' WHEELS OFF' : LABEL[rec.specs[e.bot].weapons[+v].type].toUpperCase() + ' OFF'; n.style.color = TEAM[rec.order[e.bot]].css; n.style.opacity = Math.min(1, a * 12, (1.15 - a) * 4); n.style.transform = `translate(${Math.max(170, Math.min(1750, q[0]))}px,${Math.max(190, Math.min(1000, q[1]))}px) translate(-50%,-50%) scale(${1 + Math.max(0, 0.12 - a) * 4})`; });
}
const show = (id, on) => { $(id).hidden = !on; };
function drawPlan(plan, T, clock) {
  const { seg, mt, u } = planAt(plan, T), rec = plan.rec, k = u / seg.dur, end = seg.kind === 'end', tz = seg.kind === 'teaser'; view.setMatch(rec); view.render(mt, { clock: clock === undefined ? T : clock, cam: end ? 'win' : tz ? 'teaser' : 'match', k });
  show('hud', seg.kind === 'main'); show('tease', tz); show('win', end && u > 0.35); callouts(rec, mt, seg.kind === 'main'); const nm = [nameOf(0), nameOf(1)]; [0, 1].forEach(i => { $('hn' + i).textContent = nm[i]; $('hn' + i).style.fontSize = Math.min(38, 38 * 24 / Math.max(24, nm[i].length)) + 'px'; });
  if (seg.kind === 'main') hud(rec, mt); if (tz) $('tnames').replaceChildren(el('span', 'ca', nm[0]), el('i', '', 'vs'), el('span', 'cb', nm[1]));
  const intro = seg.kind === 'main' && seg.from === 0 ? Math.min(1, u * 5, (2.1 - u) * 4) : 0; show('intro', intro > 0); if (intro > 0) { $('intro').style.opacity = intro; $('inames').replaceChildren(el('span', 'ca', nm[0]), el('i', '', 'vs'), el('span', 'cb', nm[1])); $('iseed').textContent = 'SEED ' + rec.seed; }
  const hzb = seg.kind === 'main' && mt > 30 && mt < 32 ? Math.min(1, (mt - 30) * 6, (32 - mt) * 4) : 0; show('warn', hzb > 0); $('warn').style.opacity = hzb;
  $('flash').style.opacity = seg.cut && T > 0.5 ? Math.max(0, 0.75 - u * 5) : 0;
  if (end) { const w = rec.winner; $('wname').textContent = w < 0 ? 'Draw' : nm[w]; $('wname').style.fontSize = Math.min(118, 118 * 16 / Math.max(16, $('wname').textContent.length)) + 'px'; $('wname').className = w < 0 ? '' : w ? 'cb' : 'ca'; $('wtag').textContent = w < 0 ? 'NO WINNER' : 'WINNER'; $('whow').textContent = `${rec.method === 'KO' ? 'Knockout' : rec.method === 'FORFEIT' ? 'Forfeit, controller offline' : 'Decision'} at ${rec.time.toFixed(1)} s · seed ${rec.seed}`; const s = G.series; show('wagg', !!s); if (s) $('wscore').replaceChildren(el('span', 'ca', nm[0]), el('b', '', `${fmt(s.pts[0])} – ${fmt(s.pts[1])}`), el('span', 'cb', nm[1])); $('win').style.opacity = Math.min(1, (u - 0.35) * 4); }
}
function drawLobby(clock) { if (G.preview) view.setMatch(G.preview); view.render(0, { clock, cam: 'lobby', shift: G.series ? 2.6 : 0 }); }
let last = 0; function loop(ms) {
  const dt = Math.min(0.1, (ms - last) / 1000); last = ms; if (!G.hold) {
    const playing = G.mode === 'play'; show('ui', G.mode === 'lobby' || G.mode === 'busy'); show('armed', G.mode === 'armed'); if (!playing) ['hud', 'tease', 'win', 'intro', 'warn'].forEach(i => show(i, false)); show('help', playing && !G.plan.show);
    if (playing) { const adv = Math.min(G.plan.total - 1e-3, G.T + dt * G.speed); G.prev = audioStep(au, G.plan, adv, G.T > 0 ? G.prev : null, au.c.currentTime + 0.01); G.T = adv; G.tail = adv >= G.plan.total - 0.01 ? (G.tail || 0) + dt : 0; drawPlan(G.plan, G.T, G.T + G.tail); }
    else { $('calls').replaceChildren(); $('flash').style.opacity = 0; if (G.mode === 'armed') $('anames').replaceChildren(el('span', 'ca', nameOf(0)), el('i', '', 'vs'), el('span', 'cb', nameOf(1))); if (G.mode !== 'busy') drawLobby(ms / 1000); }
  } requestAnimationFrame(loop);
}
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return; if (e.code === 'Space' && G.mode === 'armed') { e.preventDefault(); wake(); play(G.plan); } else if (e.key === 'Escape' && (G.mode === 'play' || G.mode === 'armed')) lobby(); else if (e.key === 'm' || e.key === 'M') { G.muted = !G.muted; if (au) au.vol.gain.value = G.muted ? 0 : 1.8; } else if (G.mode === 'play' && !G.plan.show && '124'.includes(e.key)) G.speed = +e.key; else if (e.code === 'Space' && G.mode === 'play') { e.preventDefault(); if (G.T >= G.plan.total - 0.1) { G.mode = 'play'; play(G.plan); } } });
refresh(); requestAnimationFrame(loop);
/* automation hooks used by the checks: seek a frame, or measure the mix offline */
window.robotDuel = { G, view, loadEntry, runSeries, prepShow, runMatch, checkEntry, drawPlan, drawLobby, planAt,
  async mix(plan) { const sr = 44100, c = new OfflineAudioContext(2, Math.ceil(plan.total * sr), sr), A = new DuelAudio(c); let p = null; for (let i = 0; i < plan.total * 60 - 1; i++) p = audioStep(A, plan, i / 60, p, i / 60); const b = await c.startRendering(); let pk = 0, sq = 0, hot = 0; const ch = [b.getChannelData(0), b.getChannelData(1)]; for (const d of ch) for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; if (v > 0.66) hot++; sq += v * v; } return { peakDb: 20 * Math.log10(pk), rmsDb: 10 * Math.log10(sq / (2 * ch[0].length)), nearCeiling: hot, seconds: plan.total, channels: ch }; } };
