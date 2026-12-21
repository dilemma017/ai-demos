/* ===== ENTRY SANDBOX + MATCH RUNNER ===== */
function workerMain(detMath) {
  const g = self, post = g.postMessage.bind(g), now = performance.now.bind(performance), D = detMath(), F = Function;
  const freezeOne = Object.freeze, keys = Object.keys, isArr = Array.isArray, str = String, json = JSON.stringify, parse = JSON.parse;
  const freeze = o => { if (o && typeof o === 'object') { freezeOne(o); const k = keys(o); for (let i = 0; i < k.length; i++) freeze(o[k[i]]); } return o; };
  const num = v => { v = +v; return v !== v ? 0 : v < -1 ? -1 : v > 1 ? 1 : v; };
  let control = null;
  g.addEventListener('message', e => {
    const m = e.data;
    if (m.t === 'init') {
      const rnd = D.rng(m.seed), def = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: false, configurable: false }); } catch (_) { try { o[k] = v; } catch (_) { /* host property */ } } };
      def(Math, 'random', rnd); def(Math, 'sin', D.sin); def(Math, 'cos', D.cos); def(Math, 'tan', x => D.sin(x) / D.cos(x)); def(Math, 'atan', D.atan); def(Math, 'atan2', D.atan2);
      def(Math, 'hypot', (...a) => { let s = 0; for (const v of a) s += v * v; return Math.sqrt(s); });
      const quiet = {}; for (const k of ['log', 'info', 'warn', 'error', 'debug', 'table', 'trace']) quiet[k] = () => {};
      const ban = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'MessageChannel', 'Worker', 'SharedWorker', 'postMessage', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'performance', 'Date', 'crypto', 'navigator', 'location', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'onmessage', 'onmessageerror', 'close', 'SharedArrayBuffer', 'Atomics', 'WeakRef', 'FinalizationRegistry', 'scheduler', 'Intl', 'FileReader', 'FileReaderSync', 'URL', 'Notification', 'EventTarget', 'reportError'];
      for (const k of ban) { for (let o = g; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) if (Object.prototype.hasOwnProperty.call(o, k)) def(o, k, undefined); if (!(k in g)) def(g, k, undefined); }
      def(g, 'console', quiet);
      try {
        const out = F(m.src + '\n;return { robot: typeof robot === "undefined" ? undefined : robot, control: typeof control === "undefined" ? undefined : control };')();
        if (typeof out.control !== 'function') throw new Error('`control` is missing or is not a function.');
        control = out.control; post({ t: 'ready', robot: out.robot === undefined ? null : parse(json(out.robot)) });
      } catch (x) { post({ t: 'fail', msg: str(x && x.message || x).slice(0, 220) }); }
    } else if (m.t === 'tick') {
      const s = freeze(m.s); let c = null, err = '', t0 = now();
      try { c = control(s); } catch (x) { err = str(x && x.message || x).slice(0, 160) || 'exception'; }
      const ms = now() - t0; let r = [0, 0, 0, 0, 0];
      if (!err) try {
        if (!c || typeof c !== 'object') err = 'control() did not return an object';
        else { const f = isArr(c.fire) ? c.fire : [c.fire]; r = [num(c.throttle || 0), num(c.turn || 0), num(c.strafe || 0), f[0] ? 1 : 0, f[1] ? 1 : 0]; }
      } catch (x) { err = 'unreadable command'; }
      if (ms > m.limit) { err = err || 'over the time limit (' + ms.toFixed(1) + ' ms)'; }
      post({ t: 'cmd', c: r, err, ms });
    }
  });
}
let workerUrl = null;
class EntryWorker {
  constructor(src, seed) {
    workerUrl = workerUrl || URL.createObjectURL(new Blob(['(' + workerMain + ')(' + detMath + ')'], { type: 'text/javascript' }));
    this.w = new Worker(workerUrl); this.dead = false; this.faults = 0; this.maxMs = 0; this.lastError = '';
    this.w.onmessage = e => { const r = this.res; this.res = null; if (r) r(e.data); };
    this.w.onerror = e => { e.preventDefault(); const r = this.res; this.res = null; if (r) r({ t: 'fail', msg: e.message || 'worker error', c: [0, 0, 0, 0, 0], err: 'worker error' }); };
    this.src = src; this.seed = seed;
  }
  ask(msg, limit) {
    return new Promise(res => { this.res = res; this.t0 = performance.now(); this.limit = limit; this.w.postMessage(msg);
      if (!this.watch) this.watch = setInterval(() => { if (!this.res || performance.now() - this.t0 < this.limit) { this.late = 0; return; } if (++this.late > 3) { // several checks in a row, so a busy page is never mistaken for a hung entry
 const r = this.res; this.res = null; this.kill(); r({ t: 'hang' }); } }, 100); });
  }
  load() { return this.ask({ t: 'init', src: this.src, seed: this.seed }, RULES.loadLimitMs); }
  async tick(state) {
    if (this.dead) return [0, 0, 0, 0, 0];
    const m = await this.ask({ t: 'tick', s: state, limit: RULES.tickLimitMs }, RULES.hangLimitMs);
    if (m.t !== 'cmd') { this.kill(); this.lastError = m.t === 'hang' ? 'no answer within ' + RULES.hangLimitMs + ' ms' : m.msg; return [0, 0, 0, 0, 0]; }
    this.maxMs = Math.max(this.maxMs, m.ms);
    if (m.err) { this.faults++; this.lastError = m.err; if (this.faults >= RULES.maxFaults) this.kill(); }
    return m.c;
  }
  kill() { this.dead = true; clearInterval(this.watch); this.watch = null; this.w.terminate(); }
}
async function checkEntry(src) { // returns { ok, errors, cost, items, spec }
  const bad = (...e) => ({ ok: false, errors: e, cost: 0 });
  if (src.length > RULES.maxSource) return bad(`File is ${Math.ceil(src.length / 1024)} KB, the limit is ${RULES.maxSource / 1024} KB.`);
  const w = new EntryWorker(src, 1);
  try {
    const m = await w.load();
    if (m.t === 'hang') return bad(`The file did not finish loading within ${RULES.loadLimitMs} ms. Check for an endless loop.`);
    if (m.t === 'fail') return bad('The file could not be loaded: ' + m.msg);
    const v = validateRobot(m.robot); if (!v.ok) return v;
    const c = await w.ask({ t: 'tick', s: new DuelSim([v.spec, v.spec], 1).state(0), limit: 1e9 }, RULES.loadLimitMs);
    if (c.t === 'hang') return bad('control() never returned on the test tick.');
    if (c.err) return bad('control() failed on the test tick: ' + c.err);
    return v;
  } finally { w.kill(); }
}
/* entries: [A, B]. An odd seed puts entry A on the right, an even seed on the left. */
async function runMatch(entries, seed, onTick) {
  const swapped = seed % 2 === 1, order = swapped ? [1, 0] : [0, 1], slots = order.map(i => entries[i]);
  const sim = new DuelSim(slots.map(e => e.spec), seed), ws = slots.map((e, i) => new EntryWorker(e.src, (seed * 2 + i + 77) >>> 0)), frames = [], shots = [];
  const rec = { seed, swapped, order, specs: slots.map(e => e.spec), vents: sim.vents.map(v => ({ x: v.x, y: v.y, group: v.group })), sawX: sim.sawX, sawPhase: sim.sawPhase, coreMax: sim.bots.map(b => b.coreMax) };
  const keep = () => { sim.snap(frames); shots.push(sim.shots.length ? sim.shots.map(s => [s.x, s.y, s.vx, s.vy]) : null); };
  try {
    const l = await Promise.all(ws.map(w => w.load())); l.forEach((m, i) => { if (m.t !== 'ready') sim.bots[i].offline = true; });
    keep();
    while (!sim.over) {
      const cmds = await Promise.all(ws.map((w, i) => w.tick(sim.state(i))));
      ws.forEach((w, i) => { if (w.dead) sim.bots[i].offline = true; });
      sim.step(cmds); keep();
      if (onTick && sim.tick % 120 === 0) onTick(sim.time);
    }
  } finally { ws.forEach(w => w.kill()); }
  const none = [0, 0, 0, 0, 0]; for (let i = 0; i < 420; i++) { sim.step([none, none]); keep(); }
  const ent = q => q < 0 ? -1 : order[q];
  rec.frames = new Float32Array(frames); rec.n = frames.length / (SNAP * 2); rec.shots = shots; rec.events = sim.events; rec.time = sim.over.time; rec.method = sim.over.method;
  rec.winner = ent(sim.over.winner); rec.winSlot = sim.over.winner; rec.faults = order.map((_, e) => ws[order.indexOf(e)].faults); rec.maxMs = Math.max(ws[0].maxMs, ws[1].maxMs); rec.fault = ws.map(w => w.lastError);
  rec.core = order.map((_, e) => { const s = order.indexOf(e), b = sim.bots[s]; return Math.max(0, b.core / b.coreMax); });
  let h = 2166136261; const u = new Uint32Array(rec.frames.buffer); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); rec.hash = (h >>> 0).toString(16);
  return rec;
}
const drama = e => e.type === 'break' ? (e.part.startsWith('panel') ? 5 : 8) : e.type === 'flip' ? 6 : e.type === 'hit' ? e.dmg / 6 : e.type === 'land' ? 2 : e.type === 'hazard' ? 3 : 0;
/* Showtime edit: teaser (2 s) + highlights (20-30 s) + result */
function planShow(rec) {
  const T = rec.time, ev = rec.events.map(e => [e.t, drama(e)]).filter(e => e[1] && e[0] < T - 0.02);
  const score = (a, b) => ev.reduce((s, e) => s + (e[0] >= a && e[0] < b ? e[1] : 0), 0);
  const best = (len, a, b, taken) => { let r = null, m = -1; for (let t = a; t + len <= b + 1e-6; t += 0.1) { if (taken && taken.some(q => t < q[1] && t + len > q[0])) continue; const s = score(t + len * 0.2, t + len * 0.85); if (s > m + 1e-9) { m = s; r = [t, t + len]; } } return r; };
  const tz = best(1.5, Math.min(1, Math.max(0, T - 3)), Math.max(1.6, T - 1.1)) || [0, 1.5];
  const open = Math.min(2.6, T * 0.4), fin = Math.max(open, T - 2.2), mid = fin - open, room = 18; let segs = [];
  if (mid <= room) {
    const slow = []; let need = 20.6 - (open + mid + 4.9);
    while (need > 0 && slow.length < 6) { const q = best(1.1, open, fin, slow); if (!q) break; slow.push(q); need -= 1.65; }
    slow.sort((a, b) => a[0] - b[0]); let c = open; segs.push([0, open, 1]);
    for (const q of slow) { if (q[0] > c) segs.push([c, q[0], 1]); segs.push([q[0], q[1], 0.4]); c = q[1]; } if (fin > c) segs.push([c, fin, 1]);
  } else {
    const pick = []; if (T > 34) pick.push([29.5, 32.5]);
    while (pick.length < 6) { const q = best(3, open, fin, pick); if (!q) break; pick.push(q); }
    pick.sort((a, b) => a[0] - b[0]); segs.push([0, open, 1], ...pick.map(q => [q[0], q[1], 1]));
  }
  segs.push([fin, T - 0.3, 1], [T - 0.3, T + 0.9, 0.4]);
  let len = segs.reduce((s, q) => s + (q[1] - q[0]) / q[2], 0); if (len < 20) { const k = len / 20.2; segs.forEach(q => { q[2] *= k; }); }
  const all = [{ kind: 'teaser', from: tz[0], to: tz[1], rate: (tz[1] - tz[0]) / 2 }, ...segs.map(q => ({ kind: 'main', from: q[0], to: q[1], rate: q[2] })), { kind: 'end', from: T + 0.9, to: T + 6.9, rate: 1 }];
  let c = 0, prev = null; for (const s of all) { s.start = c; s.dur = (s.to - s.from) / s.rate; c += s.dur; s.end = c; s.cut = !prev || prev.kind !== s.kind || Math.abs(prev.to - s.from) > 0.02; prev = s; }
  return { rec, segs: all, total: c, mainLength: all.filter(s => s.kind === 'main').reduce((s, q) => s + q.dur, 0), show: true };
}
function planFull(rec) {
  const segs = [{ kind: 'main', from: 0, to: rec.time + 1.4, rate: 1 }, { kind: 'end', from: rec.time + 1.4, to: rec.time + 6.9, rate: 1 }]; let c = 0;
  for (const s of segs) { s.start = c; s.dur = s.to - s.from; c += s.dur; s.end = c; s.cut = false; } return { rec, segs, total: c, show: false };
}
function planAt(plan, T) { T = Math.max(0, Math.min(plan.total - 1e-4, T)); const s = plan.segs.find(q => T < q.end) || plan.segs[plan.segs.length - 1]; return { seg: s, mt: s.from + (T - s.start) * s.rate, u: T - s.start }; }
