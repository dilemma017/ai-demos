// Everything is scheduled from the plan, so live playback and offline measurement use the same mix.
function scheduleAudio(ac, plan, m, t0) {
  const sr = ac.sampleRate, R = rng(4242), nb = ac.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12; lim.knee.value = 3;
  const out = ac.createGain(); out.gain.value = 1.05; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -28; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .2;
  comp.connect(lim); lim.connect(out); out.connect(ac.destination);
  const env = (g, t, v, a, dur) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .01); };
  const pan = p => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(comp); return n; }, PN = [pan(-.45), pan(.45), pan(0)];
  const noise = (t, dur, type, f, q, v, p = 2, f2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; env(g, t, v, .002, dur); s.connect(b); b.connect(g); g.connect(PN[p]); s.start(t, (t * 7.3) % 1.7); s.stop(t + dur + .03); };
  const tone = (t, dur, f, f2, type, v, p = 2, a = .003) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); env(g, t, v, a, dur); o.connect(g); g.connect(PN[p]); o.start(t); o.stop(t + dur + .03); };
  const SFX = {
    snap: (t, p, v, i) => { noise(t, .05, 'highpass', 1800, .5, .55 * v, p); noise(t, .16, 'bandpass', 700 + 500 * hash(i), 2, .7 * v, p, 260); tone(t, .09, 240, 90, 'triangle', .4 * v, p); },
    ropesnap: (t, p, v) => { noise(t, .12, 'bandpass', 2600, 3, .5 * v, p, 600); tone(t, .2, 300, 110, 'sawtooth', .1 * v, p); },
    joint: (t, p, v, i) => { const f = 1500 + 700 * hash(i); tone(t, .22, f, f * .97, 'square', .05 * v, p); tone(t, .3, f * 1.52, 0, 'sine', .12 * v, p); noise(t, .05, 'bandpass', 3200, 2, .45 * v, p); },
    hit: (t, p, v) => { tone(t, .38, 115, 42, 'sine', .75 * v, p); noise(t, .14, 'lowpass', 900, .7, .5 * v, p, 200); },
    press: (t, p) => { tone(t, .22, 90, 50, 'sine', .45, p); noise(t, .1, 'bandpass', 420, 1, .3, p); },
    crack: (t, p, v, i) => { for (let k = 0; k < 3; k++) noise(t + k * .018, .035, 'bandpass', 2600 + 1500 * hash(i + k), 5, .4 + .4 * v, p); },
    eggbreak: (t, p) => { noise(t, .09, 'highpass', 2200, .7, .6, p); for (let k = 0; k < 7; k++) noise(t + .03 + k * .035, .04, 'bandpass', 2000 + 2600 * hash(k), 5, .4, p); noise(t + .16, .32, 'lowpass', 850, 5, .65, p, 180); tone(t + .1, .6, 190, 52, 'sine', .45, p); tone(t + .75, .28, 311, 294, 'triangle', .16); tone(t + 1.05, .6, 233, 208, 'triangle', .16); },
    repair: (t, p) => { tone(t, .12, 660, 0, 'triangle', .18, p); tone(t + .09, .2, 990, 0, 'triangle', .18, p); } };
  // Machine beds follow the recorded motion
  const bed = (setup) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; g.gain.value = 0; setup(b, s); s.connect(b); b.connect(g); g.connect(comp); s.start(t0); s.stop(t0 + plan.total); return { g: g.gain, f: b.frequency }; };
  const rum = bed((b, s) => { b.type = 'lowpass'; b.frequency.value = 130; b.Q.value = 1; s.playbackRate.value = .6; }), who = bed(b => { b.type = 'bandpass'; b.frequency.value = 400; b.Q.value = 1.2; }), hyd = bed(b => { b.type = 'bandpass'; b.frequency.value = 240; b.Q.value = 4; });
  const mo = ac.createOscillator(), mg = ac.createGain(), mf = ac.createBiquadFilter(); mo.type = 'sawtooth'; mo.frequency.value = 55; mf.type = 'lowpass'; mf.frequency.value = 320; mg.gain.value = 0; mo.connect(mf); mf.connect(mg); mg.connect(comp); mo.start(t0); mo.stop(t0 + plan.total);
  const last = {};
  for (const s of plan.segs) {
    if (s.type === 'play' || s.type === 'teaser') {
      for (let o = s.o0; o < s.o1; o += .05) {
        const t = s.a + (o - s.o0) * s.speed, r = roundAt(t), A = sample(m.sides[0], t), B = sample(m.sides[0], Math.max(0, t - .03)), at = t0 + o;
        const q = r.kind === 'quake' ? Math.min(1, Math.hypot(A.g[0] - B.g[0], A.g[1] - B.g[1]) / 12) : 0, w = A.ball && B.ball && r.kind === 'ball' ? Math.min(1, Math.hypot(A.ball[0] - B.ball[0], A.ball[1] - B.ball[1]) / 30) : 0, p = A.press && r.kind === 'press' && r.act > 0 ? Math.min(1, .25 + A.press[1] / SIM.PRESS_F[Math.min(3, r.level)] * .75) : 0;
        rum.g.linearRampToValueAtTime(q * 1.5, at); who.g.linearRampToValueAtTime(w * w * .5, at); who.f.linearRampToValueAtTime(220 + 700 * w, at); hyd.g.linearRampToValueAtTime(p * .5, at); mg.gain.linearRampToValueAtTime(p * .13, at); mo.frequency.linearRampToValueAtTime(48 + 46 * p, at);
      }
      for (const e of m.events) {
        if (e.t < s.a || e.t >= s.b) continue; const at = t0 + s.o0 + (e.t - s.a) / s.speed, key = e.type + e.side;
        if (at - (last[key] ?? -9) < (e.type === 'crack' ? .07 : .045)) continue; last[key] = at; SFX[e.type](at, e.side, .5 + .5 * e.mag, e.i);
      }
      // Clock-like tension pulse
      if (s.type === 'play') for (let b = Math.ceil(s.o0 / .5) * .5; b < s.o1; b += .5) { const k = Math.round(b * 2), n = [55, 55, 65.4, 55, 49, 49, 58.3, 65.4][(k >> 2) % 8]; if (k % 2 === 0) tone(t0 + b, .32, n * 2, 0, 'triangle', .13); noise(t0 + b, .03, 'highpass', 6500, .7, k % 2 ? .035 : .06); if (k % 4 === 3) tone(t0 + b, .22, n * 6, 0, 'sine', .05); }
    }
    if (s.type === 'teaser') { tone(t0 + s.o0, 1.95, 70, 280, 'sawtooth', .07, 2, 1.7); noise(t0 + s.o0, 1.95, 'bandpass', 300, 1, .12, 2, 2800); }
    if (s.type === 'title') { tone(t0 + s.o0, .8, 82, 41, 'sine', .7); noise(t0 + s.o0, .4, 'lowpass', 1200, .7, .4, 2, 120); }
    if (s.type === 'win') { (m.winSlot < 0 ? [330, 330, 392] : [392, 523.3, 659.3, 784, 1046.5]).forEach((f, i) => { tone(t0 + s.o0 + .1 + i * .11, .9, f, 0, 'triangle', .2); tone(t0 + s.o0 + .1 + i * .11, .5, f * 2, 0, 'sine', .06); }); [130.8, 196, 261.6, 329.6].forEach(f => tone(t0 + s.o0 + .65, 2.4, f, 0, 'triangle', .13, 2, .05)); }
  }
  for (const g of [rum.g, who.g, hyd.g, mg.gain]) g.linearRampToValueAtTime(0, t0 + plan.segs.filter(s => s.type === 'play').at(-1).o1 + .1);
  return out;
}
