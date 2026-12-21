/* ===== SYNTHESIZED AUDIO ===== every method takes explicit context times, so live and offline rendering share one path */
class DuelAudio {
  constructor(ctx) {
    this.c = ctx; const n = (type, o) => Object.assign(ctx['create' + type](), o || {});
    this.in = n('Gain'); const hp = n('BiquadFilter', { type: 'highpass' }); hp.frequency.value = 32;
    const comp = n('DynamicsCompressor'); comp.threshold.value = -22; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18; comp.knee.value = 12;
    this.vol = n('Gain'); this.vol.gain.value = 1.8;
    const sh = n('WaveShaper'), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cv[i] = 0.7 * Math.tanh(x / 0.7); } sh.curve = cv; // hard ceiling at about -4 dBFS
    this.in.connect(hp).connect(comp).connect(this.vol).connect(sh).connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), r = DM.rng(4242); for (let i = 0; i < len; i++) d[i] = r() * 2 - 1; this.noise = buf;
    this.fx = n('Gain'); this.fx.gain.value = 0.8; this.fx.connect(this.in); this.mus = n('Gain'); this.mus.gain.value = 0.34; this.mus.connect(this.in); this.nextBeat = 0; this.beat = 0;
    const loop = (freq, q, type) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const f = n('BiquadFilter', { type }); f.frequency.value = freq; f.Q.value = q; const g = n('Gain'); g.gain.value = 0; s.connect(f).connect(g).connect(this.fx); s.start(0); return { g: g.gain, f: f.frequency }; };
    const osc = (type, cut) => { const o = n('Oscillator', { type }), f = n('BiquadFilter', { type: 'lowpass' }), g = n('Gain'), p = n('StereoPanner'); f.frequency.value = cut; g.gain.value = 0; o.connect(f).connect(g).connect(p).connect(this.fx); o.start(0); return { o: o.frequency, g: g.gain, p: p.pan }; };
    this.crowd = loop(620, 0.6, 'bandpass'); this.flame = loop(480, 0.7, 'bandpass'); this.vent = loop(240, 0.6, 'bandpass'); this.saw = osc('sawtooth', 1500);
    this.motor = [osc('sawtooth', 420), osc('sawtooth', 420)]; this.spin = [osc('triangle', 2400), osc('triangle', 2400)];
  }
  env(t, peak, a, d, pan) { const g = this.c.createGain(), p = this.c.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan || 0)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(p).connect(this.out || this.fx); return g; }
  tone(t, type, f0, f1, peak, a, d, pan) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(this.env(t, peak, a, d, pan)); o.start(t); o.stop(t + a + d + 0.02); }
  hiss(t, type, f0, f1, q, peak, a, d, pan) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f).connect(this.env(t, peak, a, d, pan)); s.start(t, (t * 7.3) % 1.5); s.stop(t + a + d + 0.02); }
  clang(t, g, pan, f) { [1, 1.51, 2.27, 3.42, 4.9].forEach((k, i) => this.tone(t, i % 2 ? 'triangle' : 'sine', f * k, f * k * 0.985, g * 0.34 / (1 + i * 0.6), 0.002, 0.34 / (1 + i * 0.4), pan)); this.hiss(t, 'bandpass', 3400, 1500, 0.8, g * 0.5, 0.002, 0.07, pan); }
  thud(t, g, pan) { this.tone(t, 'sine', 135, 44, g, 0.003, 0.24, pan); }
  boom(t, g, pan) { this.tone(t, 'sine', 95, 28, g, 0.004, 0.75, pan); this.hiss(t, 'lowpass', 1500, 90, 0.5, g * 0.9, 0.004, 0.85, pan); }
  cheer(t, g) { this.swell = Math.max(this.swell || 0, g); this.swellT = t; }
  event(e, t) {
    const p = (e.x || 0) / 11, v = (e.t * 13.7) % 1;
    if (e.type === 'hit') { const k = Math.min(1, e.dmg / 26); if (e.src === 'cannon') { this.boom(t, 0.22 + k * 0.1, p); } else this.thud(t, 0.18 + k * 0.4, p); this.clang(t, 0.12 + k * 0.32, p, 210 + v * 190 - k * 50); if (k > 0.55) this.cheer(t, 0.5); }
    else if (e.type === 'break') { this.clang(t, 0.42, p, 150 + v * 80); this.clang(t + 0.16, 0.18, p, 330 + v * 60); this.clang(t + 0.41, 0.1, p, 410); this.thud(t, 0.45, p); this.cheer(t, 0.9); }
    else if (e.type === 'fire') { if (e.src === 'cannon') { this.boom(t, 0.4, p); this.hiss(t, 'highpass', 2600, 1200, 0.5, 0.12, 0.002, 0.12, p); } else if (e.src === 'hammer') { this.hiss(t - 0 , 'bandpass', 700, 1700, 1.2, 0.14, 0.02, 0.12, p); if (!e.hit) this.thud(t, 0.4, p); } else { this.hiss(t, 'bandpass', 420, 2600, 0.9, 0.26, 0.006, 0.26, p); this.thud(t, 0.22, p); } }
    else if (e.type === 'flip') this.cheer(t, 1);
    else if (e.type === 'land') { this.thud(t, 0.6, p); this.clang(t, 0.2, p, 170); }
    else if (e.type === 'zap') { for (let i = 0; i < 3; i++) this.tone(t + i * 0.035, 'sawtooth', 160 + ((v * 7 + i * 3) % 5) * 70, 80, 0.06, 0.002, 0.05, p); this.hiss(t, 'highpass', 5200, 3000, 0.7, 0.08, 0.002, 0.12, p); }
    else if (e.type === 'vent') this.hiss(t, 'lowpass', 300, 1400, 0.6, 0.18, 0.05, 0.4, p);
    else if (e.type === 'hazard' || e.type === 'zone') { for (let i = 0; i < 3; i++) { this.tone(t + i * 0.36, 'square', 392, 390, 0.055, 0.01, 0.16, 0); this.tone(t + i * 0.36 + 0.18, 'square', 311, 309, 0.055, 0.01, 0.16, 0); } }
    else if (e.type === 'shotwall') this.clang(t, 0.12, p, 500);
    else if (e.type === 'ko') { this.boom(t, 0.85, p); this.boom(t + 0.22, 0.4, p); this.clang(t, 0.4, p, 120); this.clang(t + 0.5, 0.15, p, 260); this.cheer(t, 1.6); }
  }
  horn(t) { [98, 147, 196].forEach((f, i) => this.tone(t, 'sawtooth', f, f * 0.995, 0.06 - i * 0.012, 0.03, 0.55, 0)); }
  win(t) { [[0, 196], [0.14, 247], [0.28, 294], [0.42, 392]].forEach(q => { this.tone(t + q[0], 'triangle', q[1], q[1], 0.15, 0.01, 0.5, 0); this.tone(t + q[0], 'square', q[1] / 2, q[1] / 2, 0.035, 0.01, 0.35, 0); }); this.cheer(t, 1.5); }
  /* s = { bots: [{ x, speed, throttle, spin }], flame, vent, saw, active, tense } */
  frame(t, s) {
    const set = (p, v, k) => p.setTargetAtTime(v, t, k || 0.05);
    s.bots.forEach((b, i) => { const m = this.motor[i], q = this.spin[i]; set(m.o, 46 + b.speed * 13 + i * 5); set(m.g, s.active ? Math.min(0.055, b.throttle * 0.02 + b.speed * 0.006) : 0); set(m.p, b.x / 12); set(q.o, 70 + b.spin * 430 + i * 9); set(q.g, s.active ? b.spin * 0.055 : 0); set(q.p, b.x / 12); });
    set(this.flame.g, s.flame ? 0.3 : 0, 0.06); set(this.vent.g, s.vent ? 0.34 : 0, 0.08); set(this.saw.o, 220); set(this.saw.g, s.saw ? 0.009 : 0, 0.2);
    const sw = (this.swell || 0) * Math.exp(-Math.max(0, t - (this.swellT || 0)) * 1.1); if (sw < 0.02) this.swell = 0; set(this.crowd.g, s.crowd ? 0.03 + sw * 0.1 : 0, 0.12); set(this.crowd.f, 560 + sw * 260, 0.2);
    if (!s.music) { this.nextBeat = 0; return; }
    if (!this.nextBeat || this.nextBeat < t - 0.5) { this.nextBeat = t + 0.03; this.beat = 0; }
    const st = 60 / 116 / 4; this.out = this.mus;
    while (this.nextBeat < t + 0.14) {
      const b = this.beat % 16, bar = (this.beat >> 4) % 4, q = this.nextBeat, root = [55, 55, 65.4, 49][bar];
      if (b % 4 === 0) this.tone(q, 'sine', 120, 42, 0.55, 0.003, 0.17, 0);
      if (b === 4 || b === 12) this.hiss(q, 'bandpass', 1900, 1300, 0.7, 0.24, 0.002, 0.13, 0);
      if (b % 2 === 0 || s.tense) this.hiss(q, 'highpass', 8000, 7000, 0.5, b % 4 === 2 ? 0.075 : 0.035, 0.001, 0.035, 0.15);
      if ([0, 3, 6, 8, 11, 14].includes(b)) this.tone(q, 'sawtooth', root * (b === 14 ? 1.5 : 1), root, 0.17, 0.005, 0.15, 0);
      if (s.tense && [0, 6, 12].includes(b)) this.tone(q, 'square', root * 4, root * 4, 0.05, 0.005, 0.1, -0.2);
      this.beat++; this.nextBeat += st;
    }
    this.out = null;
  }
}
