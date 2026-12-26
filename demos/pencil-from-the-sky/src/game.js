(() => {
    var J = (c, U, t) => c < U ? U : c > t ? t : c, I = (c, U, t) => c + (U - c) * t, C = (c, U, t) => (t = J((t - c) / (U - c), 0, 1),
    t * t * (3 - 2 * t));
    function G(c, U) {
        let t = Math.imul(c, 374761393) + Math.imul(U, 668265263) | 0;
        return t = Math.imul(t ^ t >>> 13, 1274126177), t ^= t >>> 16, (t >>> 0) / 4294967296;
    }
    function q(c, U) {
        let t = Math.floor(c), i = Math.floor(U), e = c - t, o = U - i;
        e = e * e * (3 - 2 * e), o = o * o * (3 - 2 * o);
        let a = G(t, i), s = G(t + 1, i), n = G(t, i + 1), h = G(t + 1, i + 1);
        return (a + (s - a) * e + (n - a) * o + (a - s - n + h) * e * o) * 2 - 1;
    }
    function lt(c, U, t = 4) {
        let i = 0, e = .5;
        for (let o = 0; o < t; o++) i += e * q(c, U), c = c * 2.03 + 17.1, U = U * 2.03 - 9.7,
        e *= .5;
        return i;
    }
    function nU(c) {
        let U = c >>> 0;
        return () => {
            U = U + 1831565813 | 0;
            let t = Math.imul(U ^ U >>> 15, 1 | U);
            return t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t, ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function gU(c, U, t) {
        let i = 1e9, e = 0, o = t.length / 2 - 1;
        for (let a = 0; a < o; a++) {
            let s = t[2 * a], n = t[2 * a + 1], h = t[2 * a + 2] - s, r = t[2 * a + 3] - n, d = J(((c - s) * h + (U - n) * r) / (h * h + r * r), 0, 1), m = c - s - h * d, l = U - n - r * d, X = m * m + l * l;
            X < i && (i = X, e = (a + d) / o);
        }
        return [ Math.sqrt(i), e ];
    }
    var yU = Math.PI * 2;
    function ye(c, U, t, i, e) {
        let o = Math.sqrt(t * t + i * i);
        if (o < .06) return 0;
        let a = C(.12, .95, o) * (.55 + .45 * C(6, 40, Math.abs(e)));
        if (a < .004) return 0;
        let s = 30, n = 4.6 * a, h = 0;
        for (let r = 0; r < 3; r++) {
            let d = Math.sqrt(t * t + i * i) + 1e-6, m = -i / d, l = t / d, X = yU / s, p = s * 1.15, f = c / p, u = U / p, v = Math.floor(f), L = Math.floor(u), b = f - v, $ = u - L, M = b * b * (3 - 2 * b), P = $ * $ * (3 - 2 * $), E = 0, D = 0;
            for (let S = 0; S < 4; S++) {
                let B = S & 1, A = S >> 1, H = (B ? M : 1 - M) * (A ? P : 1 - P), F = G(v + B + r * 71, L + A - r * 37) * yU, x = ((c - (v + B) * p) * m + (U - (L + A) * p) * l) * X + F;
                E += H * Math.cos(x), D += H * Math.sin(x);
            }
            let T = Math.sqrt(E * E + D * D) + .25;
            E /= T, D /= T, h += n * (E * .75 - .35), t += -D * m * X * n * .75, i += -D * l * X * n * .75,
            s *= .5, n *= .5;
        }
        return h;
    }
    var W = (c, U) => U * 513 + c, kU = class {
        constructor(U, t = {}) {
            this.page = U, this.opts = t, this.S0 = new Float32Array(513 * 363), this.S = new Float32Array(513 * 363),
            this.T = new Float32Array(513 * 363), this.h = new Float32Array(513 * 363), this.up = new Float32Array(513 * 363),
            this.fill = new Float32Array(513 * 363), this.cut = new Float32Array(513 * 363),
            this.er = new Float32Array(513 * 363), this.bed = new Float32Array(46336), this.d = new Float32Array(46336),
            this.fl = new Float32Array(46336), this.fr = new Float32Array(46336), this.ft = new Float32Array(46336),
            this.fb = new Float32Array(46336), this.vx = new Float32Array(46336), this.vz = new Float32Array(46336),
            this.src = new Float32Array(46336), this.springs = [], this.treeD = new Float32Array(46336),
            this.wind = new Float32Array(46336).fill(0), this.lit = new Float32Array(46336),
            this.dist = new Float32Array(46336), this.boatC = new Uint8Array(46336), this.block = new Uint8Array(46336),
            this.heap = new Int32Array(46336 * 8 + 16), this.heapK = new Float32Array(46336 * 8 + 16),
            this.reset();
        }
        reset() {
            let U = this.page;
            this.tick = 0, this.events = [], this.strokes = [], this.cur = null, this.trees = [],
            this.lamps = [], this.springs = [], this.d.fill(0), this.fl.fill(0), this.fr.fill(0),
            this.ft.fill(0), this.fb.fill(0), this.vx.fill(0), this.vz.fill(0), this.treeD.fill(0),
            this.lit.fill(0), this.wind.fill(0), this.er.fill(0), this.up.fill(0), this.fill.fill(0),
            this.cut.fill(0), this.src.fill(0);
            for (let i = 0; i < 363; i++) for (let e = 0; e < 513; e++) {
                let o = e * 1.25, a = i * 1.25, s = Math.min(o, a, 640 - o, 452.5 - a), n = C(4, 26, s + 5 * q(o / 14, a / 14)), h = U.height(o, a);
                this.S0[W(e, i)] = h * (h < -4 ? 1 : n);
            }
            if (this.S.set(this.S0), this.dirty = [ 0, 0, 512, 362 ], this.anim = null, this.upd = [ 0, 0, 512, 362 ],
            this.retarget(), this.h.set(this.T), this.anim = null, this.syncBed(0, 0, 512, 362),
            this.left = (U.pencils || [ 0, 0, 0, 0 ]).slice(), this.full = this.left.slice(),
            this.used = 0, this.usedC = [ 0, 0, 0, 0 ], this.wear = [ 0, 0, 0, 0 ], this.night = U.night ? U.night[0] : 0,
            this.eraser = null, this.eraserArmed = !!U.eraser, this.erT = 0, U.water) for (let i of U.water) this.pour(i[0], i[1], i[2], i[3]);
            let t = nU(U.seed || 7);
            if (U.trees) for (let i of U.trees) this.scatter(i[0], i[1], i[2], i[3], t, -600);
            if (U.lamps) for (let i of U.lamps) this.addLamp(i[0], i[1], i[2] || 0, -600);
            if (this.house = U.house ? {
                x: U.house[0],
                z: U.house[1]
            } : null, this.boat = U.boat ? {
                x: U.boat[0],
                z: U.boat[1],
                y: 0,
                a: U.boat[2] || 0,
                vx: 0,
                vz: 0,
                on: !1
            } : null, this.trav = {
                x: U.start[0],
                z: U.start[1],
                y: 0,
                a: -.8,
                state: "idle",
                st: 0,
                sp: 0,
                phase: 0,
                look: 0,
                up: 0,
                inBoat: !1,
                home: !1,
                gone: !1
            }, this.trav.y = this.ground(this.trav.x, this.trav.z), this.navT = 0, this.path = !1,
            this.goal = null, this.over = null, this.manual = null, U.warm) for (let i = 0; i < U.warm; i++) this.water();
            this.windField(), this.nav();
        }
        grid(U, t, i) {
            let e = J(t / 1.25, 0, 511.999), o = J(i / 1.25, 0, 363 - 1.001), a = e | 0, s = o | 0, n = e - a, h = o - s, r = W(a, s);
            return (U[r] * (1 - n) + U[r + 1] * n) * (1 - h) + (U[r + 513] * (1 - n) + U[r + 513 + 1] * n) * h;
        }
        ground(U, t) {
            return this.grid(this.h, U, t);
        }
        wc(U, t) {
            return J(t / 2.5 | 0, 0, 180) * 256 + J(U / 2.5 | 0, 0, 255);
        }
        wsample(U, t, i) {
            let e = J(t / 2.5 - .5, 0, 254.999), o = J(i / 2.5 - .5, 0, 181 - 1.001), a = e | 0, s = o | 0, n = e - a, h = o - s, r = s * 256 + a;
            return (U[r] * (1 - n) + U[r + 1] * n) * (1 - h) + (U[r + 256] * (1 - n) + U[r + 256 + 1] * n) * h;
        }
        grow(U, t, i, e, o) {
            return t = Math.max(0, t), i = Math.max(0, i), e = Math.min(512, e), o = Math.min(362, o),
            U ? (U[0] = Math.min(U[0], t), U[1] = Math.min(U[1], i), U[2] = Math.max(U[2], e),
            U[3] = Math.max(U[3], o), U) : [ t, i, e, o ];
        }
        retarget() {
            let U = this.dirty;
            if (!U) return;
            this.dirty = null;
            let {S: t, S0: i, T: e, up: o, fill: a, cut: s} = this;
            if (this.cur) for (let l = U[1]; l <= U[3]; l++) for (let X = W(U[0], l), p = W(U[2], l); X <= p; X++) {
                let f = i[X];
                f < 0 && a[X] > 0 && (f -= f * a[X]), t[X] = Math.min(f + o[X] - s[X], 118);
            }
            let n = Math.max(1, U[0] - 1), h = Math.min(511, U[2] + 1), r = Math.max(1, U[1] - 1), d = Math.min(361, U[3] + 1), m = 1 / (2 * 1.25);
            for (let l = r; l <= d; l++) for (let X = n; X <= h; X++) {
                let p = W(X, l), f = (t[p + 1] - t[p - 1]) * m, u = (t[p + 513] - t[p - 513]) * m;
                e[p] = t[p] + ye(X * 1.25, l * 1.25, f, u, t[p]);
            }
            this.anim = this.grow(this.anim, n, r, h, d);
        }
        rise() {
            let U = this.anim;
            if (!U) return;
            let {h: t, T: i} = this, e = 0, o = .15;
            for (let a = U[1]; a <= U[3]; a++) for (let s = W(U[0], a), n = W(U[2], a); s <= n; s++) {
                let h = i[s] - t[s];
                if (h !== 0) {
                    t[s] += h * o;
                    let r = h < 0 ? -h : h;
                    r > e && (e = r);
                }
            }
            if (e < .03) {
                for (let a = U[1]; a <= U[3]; a++) for (let s = W(U[0], a), n = W(U[2], a); s <= n; s++) t[s] = i[s];
                this.anim = null;
            }
            this.rising = e, this.upd = this.grow(this.upd, U[0], U[1], U[2], U[3]), this.syncBed(U[0], U[1], U[2], U[3]),
            this.navT = Math.min(this.navT, 12);
        }
        syncBed(U, t, i, e) {
            let {bed: o, h: a} = this;
            for (let s = Math.max(0, (t >> 1) - 1); s <= Math.min(180, (e >> 1) + 1); s++) for (let n = Math.max(0, (U >> 1) - 1); n <= Math.min(255, (i >> 1) + 1); n++) {
                let h = W(2 * n + 1, 2 * s + 1);
                o[s * 256 + n] = (a[h] * 2 + a[h - 1] + a[h + 1] + a[h - 513] + a[h + 513]) / 6;
            }
        }
        penDown(U, t, i, e = .2) {
            return this.cur && this.penUp(), this.over || this.left[U] <= 0 ? !1 : (this.cur = {
                c: U,
                pts: [ t, i, e ],
                arc: [ 0 ],
                len: 0,
                t: this.tick,
                seed: this.strokes.length * 13 + 5,
                done: !1,
                drop: 0
            }, this.strokes.push(this.cur), this.stamp(t, i, e, t + .01, i, e, 0), this.spend(U, 6),
            this.events.push({
                t: "down",
                c: U,
                x: t,
                z: i,
                p: e,
                k: this.tick
            }), this.eraserArmed && !this.eraser && this.wakeEraser(), !0);
        }
        spend(U, t) {
            this.free || (this.left[U] = Math.max(0, this.left[U] - t), this.used += t, this.usedC[U] += t);
        }
        penMove(U, t, i = .2) {
            let e = this.cur;
            if (!e) return !1;
            let o = e.pts.length;
            U = J(U, 1, 639), t = J(t, 1, 452.5 - 1);
            let a = e.pts[o - 3], s = e.pts[o - 2], n = e.pts[o - 1], h = U - a, r = t - s, d = Math.hypot(h, r);
            if (d < 1.8) return !0;
            if (e.c === 0) for (let l = 0; l < e.arc.length && !(e.len - e.arc[l] < 55); l++) {
                let X = e.pts[3 * l] - U, p = e.pts[3 * l + 1] - t;
                if (X * X + p * p < 120) {
                    let f = e.c;
                    return this.penUp(!0), this.cur = {
                        c: f,
                        pts: [ a, s, n ],
                        arc: [ 0 ],
                        len: 0,
                        t: this.tick,
                        seed: this.strokes.length * 13 + 5,
                        done: !1,
                        drop: 0,
                        joined: !0
                    }, this.strokes.push(this.cur), this.penMove(U, t, i);
                }
            }
            let m = Math.ceil(d / 4);
            for (let l = 1; l <= m; l++) {
                if (this.left[e.c] <= 0) return this.events.push({
                    t: "empty",
                    c: e.c,
                    x: U,
                    z: t,
                    k: this.tick
                }), this.penUp(), !1;
                let X = l / m, p = (l - 1) / m, f = I(n, i, X), u = I(n, i, p), v = d / m;
                this.stamp(a + h * p, s + r * p, u, a + h * X, s + r * X, f, e.len), e.len += v,
                e.pts.push(a + h * X, s + r * X, f), e.arc.push(e.len), this.spend(e.c, v * (e.c === 0 ? 1 + 1.3 * f : 1));
            }
            return !0;
        }
        penUp(U) {
            let t = this.cur;
            t && (t.done = !0, t.c <= 1 && (this.retarget(), this.S0.set(this.S), this.up.fill(0),
            this.fill.fill(0), this.cut.fill(0)), this.cur = null, U || this.events.push({
                t: "up",
                c: t.c,
                k: this.tick,
                len: t.len
            }));
        }
        stamp(U, t, i, e, o, a, s) {
            let n = this.cur.c;
            if (this.navT = Math.min(this.navT, 12), n === 0) {
                let h = Math.max(i, a), r = I(34, 62, h), d = r * 1.35, m = Math.max(0, (Math.min(U, e) - d) / 1.25 | 0), l = Math.min(512, (Math.max(U, e) + d) / 1.25 + 1 | 0), X = Math.max(0, (Math.min(t, o) - d) / 1.25 | 0), p = Math.min(362, (Math.max(t, o) + d) / 1.25 + 1 | 0), f = e - U, u = o - t, v = f * f + u * u, L = Math.sqrt(v), b = this.cur.seed, {up: $, fill: M} = this;
                for (let P = X; P <= p; P++) for (let E = m; E <= l; E++) {
                    let D = E * 1.25, T = P * 1.25, S = J(((D - U) * f + (T - t) * u) / v, 0, 1), B = D - U - f * S, A = T - t - u * S, H = Math.sqrt(B * B + A * A);
                    if (H > d) continue;
                    let F = i + (a - i) * S, x = F > .58 ? 1 : I(.5 + .5 * C(0, 13, s + L * S), 1, C(.3, .58, F)), V = I(34, 62, F) * x;
                    H *= 1 + .3 * q(D / 21 + b, T / 21) + .16 * q(D / 9, T / 9 + b);
                    let w = 1 - H / V;
                    if (w <= 0) continue;
                    let z = (s + L * S) / 30, _ = Math.min(D, T, 640 - D, 452.5 - T), sU = _ < 22 ? C(2, 22, _) : 1, N = I(12, 80, Math.pow(F, 1.25)) * (1 + (.1 + .22 * F) * q(z, b * 1.7)) * sU * x, bU = w * w * (3 - 2 * w), DU = Math.pow(w, 1.45), UU = N * (bU + (DU - bU) * Math.min(1, F * 1.4)), uU = W(E, P);
                    UU > $[uU] && ($[uU] = UU);
                    let pU = w > .42 ? 1 : w / .42, HU = pU * pU * (3 - 2 * pU) * sU;
                    HU > M[uU] && (M[uU] = HU);
                }
                this.anyErased && this.unerase(U, t, e, o, r * .7), this.dirty = this.grow(this.dirty, m, X, l, p);
            } else if (n === 1) {
                let r = Math.max(0, (Math.min(U, e) - 12.5) / 1.25 | 0), d = Math.min(512, (Math.max(U, e) + 12.5) / 1.25 + 1 | 0), m = Math.max(0, (Math.min(t, o) - 12.5) / 1.25 | 0), l = Math.min(362, (Math.max(t, o) + 12.5) / 1.25 + 1 | 0), X = e - U, p = o - t, f = X * X + p * p;
                for (let b = m; b <= l; b++) for (let $ = r; $ <= d; $++) {
                    let M = $ * 1.25, P = b * 1.25, E = J(((M - U) * X + (P - t) * p) / f, 0, 1), D = Math.hypot(M - U - X * E, P - t - p * E) * (1 + .25 * q(M / 8, P / 8)), T = 1 - D / 12.5;
                    if (T > 0) {
                        let S = W($, b), B = 5.6 * T * T * (3 - 2 * T);
                        B > this.cut[S] && (this.cut[S] = B);
                    }
                }
                this.dirty = this.grow(this.dirty, r, m, d, l);
                let u = Math.max(1.2, Math.sqrt(f)), v = (U + e) / 2, L = (t + o) / 2;
                this.springs.push({
                    x: v,
                    z: L,
                    v: u,
                    t: this.tick,
                    y: this.grid(this.S0, v, L) < -4 ? -.9 : this.grid(this.S0, v, L) - .8,
                    hol: this.grid(this.S0, v, L) < -4
                });
            } else if (n === 2) {
                let h = this.cur;
                for (h.drop += Math.max(.5, Math.hypot(e - U, o - t)), h.r || (h.r = nU(h.seed * 77 + 3)); h.drop > 0; ) this.scatter(e, o, 13, 1, h.r, this.tick + 4 + h.r() * 40),
                h.drop -= .72;
            } else {
                let h = this.cur;
                (h.lx === void 0 || Math.hypot(e - h.lx, o - h.lz) > (a > .6 ? 26 : 24)) && (this.addLamp(e, o, a > .6 ? 1 : 0, this.tick),
                this.spend(3, a > .6 ? 16 : 8), h.lx = e, h.lz = o);
            }
        }
        slope(U, t) {
            return Math.hypot(this.grid(this.S, U + 2.5, t) - this.grid(this.S, U - 2.5, t), this.grid(this.S, U, t + 2.5) - this.grid(this.S, U, t - 2.5)) / (2 * 2.5);
        }
        scatter(U, t, i, e, o, a) {
            for (let s = 0; s < e; s++) {
                let n = o() * yU, h = Math.sqrt(o()) * i, r = U + Math.cos(n) * h, d = t + Math.sin(n) * h, m = .65 + .6 * o(), l = o(), X = o();
                if (r < 14 || d < 14 || r > 626 || d > 452.5 - 14 || this.trees.length > 5200 || this.slope(r, d) > .92 || this.grid(this.S, r, d) > 62 + 10 * X || this.wsample(this.d, r, d) > .5 || this.house0(r, d)) continue;
                let p = !0;
                for (let v = this.trees.length - 1, L = Math.max(0, v - 140); v >= L; v--) {
                    let b = this.trees[v];
                    if ((b.x - r) ** 2 + (b.z - d) ** 2 < 5.5) {
                        p = !1;
                        break;
                    }
                }
                if (!p) continue;
                let f = this.grid(this.S, r, d) < 14;
                this.trees.push({
                    x: r,
                    z: d,
                    s: m,
                    k: l < (f ? .42 : .08) ? 1 : 0,
                    v: X,
                    born: a,
                    dead: 0
                });
                let u = this.wc(r, d);
                this.treeD[u] += 1, this.windDirty = !0;
            }
        }
        house0(U, t) {
            let i = this.page;
            return i.house && Math.hypot(U - i.house[0], t - i.house[1]) < 17 || Math.hypot(U - i.start[0], t - i.start[1]) < 7;
        }
        addLamp(U, t, i, e) {
            U < 10 || t < 10 || U > 630 || t > 452.5 - 10 || (this.lamps.push({
                x: U,
                z: t,
                k: i,
                born: e,
                a: G(U | 0, t | 0) * yU,
                dead: 0
            }), this.litDirty = !0, this.events.push({
                t: "lamp",
                x: U,
                z: t,
                k: this.tick,
                big: i
            }));
        }
        unerase(U, t, i, e, o) {
            let a = Math.max(0, (Math.min(U, i) - o) / 1.25 | 0), s = Math.min(512, (Math.max(U, i) + o) / 1.25 + 1 | 0), n = Math.max(0, (Math.min(t, e) - o) / 1.25 | 0), h = Math.min(362, (Math.max(t, e) + o) / 1.25 + 1 | 0);
            for (let r = n; r <= h; r++) for (let d = a; d <= s; d++) {
                let m = Math.hypot(d * 1.25 - i, r * 1.25 - e), l = W(d, r), X = C(o * .75, o, m);
                X < this.er[l] && (this.er[l] = X);
            }
            this.erUpd = this.grow(this.erUpd, a, n, s, h);
        }
        pour(U, t, i, e) {
            for (let o = 0; o < 181; o++) for (let a = 0; a < 256; a++) Math.hypot((a + .5) * 2.5 - U, (o + .5) * 2.5 - t) < i && (this.d[o * 256 + a] = Math.max(0, e - this.bed[o * 256 + a]));
        }
        water() {
            let {bed: U, d: t, fl: i, fr: e, ft: o, fb: a, vx: s, vz: n} = this, h = 1 / 60, r = 34 * h * 2.5, d = h / (2.5 * 2.5), m = .9975, l = 0;
            for (let f of this.springs) {
                let u = (this.tick - f.t) / 60;
                if (u < 0) continue;
                let v = this.wc(f.x, f.z), L = f.y + (u < .9 ? 1.5 : .05) - U[v] - t[v];
                if (L <= 0) {
                    l = 1;
                    continue;
                }
                let b = (u < 4.5 ? C(0, .5, u) * (1 - (f.hol ? C(3.2, 4.5, u) : C(1.6, 2.6, u))) * 88 : 0) + (u < 240 ? 1.15 : 0);
                t[v] += Math.min(L, f.v * b * d * 2.6), l = 1;
            }
            if (!l && !this.anyWater) return;
            this.anyWater = !0;
            for (let f = 0; f < 181; f++) for (let u = 0, v = f * 256; u < 256; u++, v++) {
                let L = t[v];
                if (L < 1e-4) {
                    i[v] = e[v] = o[v] = a[v] = 0;
                    continue;
                }
                let b = U[v] + L, $ = L < 3 ? L : 3, M, P, E, D;
                M = u > 0 ? i[v] * m + r * $ * (b - U[v - 1] - t[v - 1]) : i[v] * m + r * $ * L,
                M < 0 && (M = 0), P = u < 255 ? e[v] * m + r * $ * (b - U[v + 1] - t[v + 1]) : e[v] * m + r * $ * L,
                P < 0 && (P = 0), E = f > 0 ? o[v] * m + r * $ * (b - U[v - 256] - t[v - 256]) : o[v] * m + r * $ * L,
                E < 0 && (E = 0), D = f < 180 ? a[v] * m + r * $ * (b - U[v + 256] - t[v + 256]) : a[v] * m + r * $ * L,
                D < 0 && (D = 0);
                let T = (M + P + E + D) * d;
                if (T > L) {
                    let S = L / T;
                    M *= S, P *= S, E *= S, D *= S;
                }
                i[v] = M, e[v] = P, o[v] = E, a[v] = D;
            }
            let X = .016 * h, p = .13 * h;
            for (let f = 0; f < 181; f++) for (let u = 0, v = f * 256; u < 256; u++, v++) {
                let L = u > 0 ? e[v - 1] : 0, b = u < 255 ? i[v + 1] : 0, $ = f > 0 ? a[v - 256] : 0, M = f < 180 ? o[v + 256] : 0, P = t[v], E = i[v] + e[v] + o[v] + a[v];
                if (P === 0 && L + b + $ + M === 0) {
                    s[v] *= .9, n[v] *= .9;
                    continue;
                }
                let D = P + (L + b + $ + M - E) * d - (P < .55 ? p : X);
                D < 0 && (D = 0), t[v] = D;
                let T = 2.5 * ((P + D) * .5 + .35);
                s[v] = I(s[v], (L - i[v] + e[v] - b) * .5 / T, .15), n[v] = I(n[v], ($ - o[v] + a[v] - M) * .5 / T, .15);
            }
        }
        windField() {
            let U = this.page.wind, t = this.wind;
            if (this.windDirty = !1, !U) {
                t.fill(0);
                return;
            }
            let i = Math.hypot(U[0], U[1]), e = -U[0] / i, o = -U[1] / i, {bed: a, treeD: s, d: n} = this, h = 4;
            this.treeB || (this.treeB = new Float32Array(46336));
            let r = this.treeB;
            for (let d = 0; d < 181; d++) for (let m = 0; m < 256; m++) {
                let l = 0;
                for (let X = -1; X <= 1; X++) for (let p = -1; p <= 1; p++) {
                    let f = m + p, u = d + X;
                    f >= 0 && u >= 0 && f < 256 && u < 181 && (l += s[u * 256 + f]);
                }
                r[d * 256 + m] = l;
            }
            for (let d = 0; d < 181; d++) for (let m = 0; m < 256; m++) {
                let l = d * 256 + m, X = a[l] + n[l] + 1.5, p = 0, f = r[l] * .3;
                for (let u = 1; u <= 20; u++) {
                    let v = Math.round(m + e * u * h / 2.5), L = Math.round(d + o * u * h / 2.5);
                    if (v < 0 || L < 0 || v >= 256 || L >= 181) break;
                    let b = L * 256 + v, $ = u * h, M = a[b] - X - $ * .1;
                    M > p && (p = M), $ < 62 && (f += r[b] * .22 * (1 - $ / 78));
                }
                t[l] = 1 - Math.min(1, p / 3.2 + Math.max(0, f * .55 - .15));
            }
        }
        litField() {
            this.litDirty = !1;
            let U = this.lit;
            U.fill(0);
            let t = [];
            for (let i of this.lamps) i.dead || t.push(i.x, i.z, i.k ? 44 : 38);
            if (this.house && t.push(this.house.x, this.house.z, 58), this.page.glow) for (let i of this.page.glow) t.push(...i);
            for (let i = 0; i < t.length; i += 3) {
                let e = t[i + 2];
                for (let o = Math.max(0, (t[i + 1] - e) / 2.5 | 0); o <= Math.min(180, (t[i + 1] + e) / 2.5); o++) for (let a = Math.max(0, (t[i] - e) / 2.5 | 0); a <= Math.min(255, (t[i] + e) / 2.5); a++) {
                    let s = Math.hypot((a + .5) * 2.5 - t[i], (o + .5) * 2.5 - t[i + 1]);
                    s < e && (U[o * 256 + a] = Math.max(U[o * 256 + a], 1 - s / e + .01));
                }
            }
        }
        nav() {
            let {bed: U, d: t, dist: i, boatC: e, block: o, wind: a, lit: s, er: n} = this, h = this.trav;
            this.windDirty && this.page.wind && this.windField(), this.litDirty && this.litField(),
            this.page.wind && this.anim === null && this.tick % 60 < 20 && this.windField();
            let r = this.night > .62;
            for (let p = 0; p < 46336; p++) {
                let f = p % 256, u = p / 256 | 0, v = n[W(2 * f + 1, 2 * u + 1)] > .5;
                o[p] = f < 4 || u < 4 || f > 251 || u > 176 || v ? 1 : a[p] > .55 && this.page.wind ? 2 : r && s[p] <= 0 ? 3 : 0;
            }
            this.edge || (this.edge = new Float32Array(46336));
            let d = this.edge;
            for (let p = 3; p < 178; p++) for (let f = 3; f < 253; f++) {
                let u = p * 256 + f;
                d[u] = Math.abs(U[u + 2] - U[u]) > 4.6 || Math.abs(U[u - 2] - U[u]) > 4.6 || Math.abs(U[u + 2 * 256] - U[u]) > 4.6 || Math.abs(U[u - 2 * 256] - U[u]) > 4.6 ? 1.5 : 0;
            }
            if (e.fill(0), this.boat && !this.boat.gone) {
                let p = [], f = this.wc(this.boat.x, this.boat.z);
                for (let u of [ f, f - 1, f + 1, f - 256, f + 256 ]) u >= 0 && u < 46336 && t[u] > .8 && !e[u] && (e[u] = 1,
                p.push(u));
                for (;p.length; ) {
                    let u = p.pop(), v = u % 256, L = u / 256 | 0;
                    v > 2 && this.fillB(u - 1, u, p), v < 253 && this.fillB(u + 1, u, p), L > 2 && this.fillB(u - 256, u, p),
                    L < 178 && this.fillB(u + 256, u, p);
                }
            }
            i.fill(1e9);
            let m = this.house || null;
            if (this.path = !1, !m) return;
            this.dijk(this.wc(m.x - 2, m.z + 9), i, !0);
            let l = this.wc(h.x, h.z), X = i[l] < 1e8;
            if (!X) {
                let p = l % 256, f = l / 256 | 0, u = U[l] + (e[l] ? t[l] : 0);
                for (let v = -3; v <= 3 && !X; v++) for (let L = -3; L <= 3; L++) {
                    let b = p + L, $ = f + v;
                    if (b < 2 || $ < 2 || b > 253 || $ > 178) continue;
                    let M = $ * 256 + b;
                    if (i[M] < 1e8 && Math.abs(U[M] + (e[M] ? t[M] : 0) - u) < Math.max(Math.abs(L), Math.abs(v)) * 2.6 && !(e[M] && !e[l] && this.step(l, M, 1) > 1e8)) {
                        X = !0;
                        break;
                    }
                }
            }
            if (this.path = X, X) this.goal = null; else {
                this.reach || (this.reach = new Float32Array(46336));
                let p = this.reach;
                p.fill(1e9), this.dijk(l, p, !1);
                let f = this.page.want, u = 1e9, v = l, L = f ? f[0] : m.x, b = f ? f[1] : m.z;
                for (let M = 0; M < 46336; M++) if (p[M] < 1e8 && !e[M]) {
                    let P = Math.hypot((M % 256 + .5) * 2.5 - L, ((M / 256 | 0) + .5) * 2.5 - b) + p[M] * .05;
                    P < u && (u = P, v = M);
                }
                let $ = Math.hypot(h.x - L, h.z - b);
                this.goal = $ - Math.hypot((v % 256 + .5) * 2.5 - L, ((v / 256 | 0) + .5) * 2.5 - b) > 6 || this.goal !== null && u < $ - 3 ? v : null,
                this.goal !== null && (this.back || (this.back = new Float32Array(46336)), this.back.fill(1e9),
                this.dijk(v, this.back, !0));
            }
        }
        fillB(U, t, i) {
            !this.boatC[U] && this.d[U] > .8 && Math.abs(this.bed[U] + this.d[U] - this.bed[t] - this.d[t]) < 1.6 && (this.boatC[U] = 1,
            i.push(U));
        }
        step(U, t, i) {
            let {bed: e, d: o, boatC: a, block: s} = this, n = a[t], h = a[U];
            if (s[t] === 1) return 1e9;
            if (n) return h ? i * 2.5 * .75 : s[t] > 1 && s[t] !== 3 ? 1e9 : Math.abs(e[t] + o[t] - e[U] - o[U]) < 4.2 ? 14 : 1e9;
            if (s[t] > 1 || o[t] > 1.1) return 1e9;
            let r = e[t] - e[U] - (h ? o[U] : 0);
            if (h) return Math.abs(r) < 4.2 ? 8 : 1e9;
            let d = Math.abs(r) / (i * 2.5);
            return d > .86 ? 1e9 : i * 2.5 * (1 + d * 1.2 + this.edge[t] + (o[t] > .15 ? 1.2 : 0));
        }
        dijk(U, t, i) {
            let e = this.heapK, o = this.heap, a = 0, s = o.length - 2, n = (h, r) => {
                if (a >= s) return;
                let d = a++;
                for (;d > 0; ) {
                    let m = d - 1 >> 1;
                    if (e[m] <= r) break;
                    e[d] = e[m], o[d] = o[m], d = m;
                }
                e[d] = r, o[d] = h;
            };
            for (t[U] = 0, n(U, 0); a; ) {
                let h = e[0], r = o[0], d = e[--a], m = o[a], l = 0;
                for (;;) {
                    let f = 2 * l + 1;
                    if (f >= a || (f + 1 < a && e[f + 1] < e[f] && f++, e[f] >= d)) break;
                    e[l] = e[f], o[l] = o[f], l = f;
                }
                if (e[l] = d, o[l] = m, h > t[r]) continue;
                let X = r % 256, p = r / 256 | 0;
                if (!(X < 1 || p < 1 || X > 254 || p > 179)) for (let f = 0; f < 8; f++) {
                    let u = f < 4 ? f === 0 ? 1 : f === 1 ? -1 : 0 : f & 1 ? 1 : -1, v = f < 4 ? f === 2 ? 1 : f === 3 ? -1 : 0 : f & 2 ? 1 : -1, L = r + u + v * 256, b = f < 4 ? 1 : 1.4142, $ = i ? this.step(L, r, b) : this.step(r, L, b);
                    if ($ > 1e8) continue;
                    let M = h + $;
                    M < t[L] && (t[L] = M, n(L, M));
                }
            }
        }
        flow(U, t, i) {
            let e = this.wc(t, i), o = e % 256, a = e / 256 | 0, s = 0, n = 0, h = U[e], r = -1;
            for (let d = 1; d <= 3; d++) for (let m = -d; m <= d; m++) for (let l = -d; l <= d; l++) {
                if (Math.max(Math.abs(l), Math.abs(m)) !== d) continue;
                let X = e + l + m * 256;
                if (!(o + l < 1 || a + m < 1 || o + l > 254 || a + m > 179) && !(U[X] >= h - .01)) {
                    if (d > 1 && U[e] < 1e8) {
                        let p = e, f = !0;
                        for (let u = 1; u <= d; u++) {
                            let v = o + Math.round(l * u / d) + (a + Math.round(m * u / d)) * 256;
                            if (v !== p) {
                                if (this.step(p, v, 1.2) > 1e8 || this.boatC[v] !== this.boatC[e]) {
                                    f = !1;
                                    break;
                                }
                                p = v;
                            }
                        }
                        if (!f) continue;
                    }
                    h = U[X], r = X, s = (o + l + .5) * 2.5 - t, n = (a + m + .5) * 2.5 - i;
                }
            }
            return r < 0 ? null : [ s, n, r ];
        }
        wakeEraser() {
            let U = this.page.eraser;
            this.eraser = {
                x: -90,
                z: U.z0,
                y: 60,
                dir: 1,
                t: 0,
                rub: 0,
                down: 0
            }, this.events.push({
                t: "eraser",
                k: this.tick
            });
        }
        erase() {
            let U = this.eraser, t = this.page.eraser;
            if (!U || U.film) return;
            U.t += 1 / 60;
            let i = C(0, 3, U.t);
            if (U.y = I(150, 0, i), U.t < 3) {
                U.x = I(-90, 30, i);
                return;
            }
            U.down = 1;
            let e = t.sweep || 62;
            U.x += U.dir * e / 60, U.rub = Math.sin(U.t * 9), (U.x > 650 && U.dir > 0 || U.x < -10 && U.dir < 0) && (U.dir *= -1),
            U.z += t.speed / 60, this.tick % 3 === 0 && this.wipe(U.x + U.rub * 11, U.z + Math.sin(U.t * 2.1) * 3, 34, 26);
        }
        wipe(U, t, i, e) {
            let o = Math.max(0, (U - i - 8) / 1.25 | 0), a = Math.min(512, (U + i + 8) / 1.25 | 0), s = Math.max(0, (t - e - 200) / 1.25 | 0), n = Math.min(362, (t + e + 8) / 1.25 | 0);
            if (a <= o || n <= s) return;
            let h = !1;
            for (let d = s; d <= n; d++) for (let m = o; m <= a; m++) {
                let l = m * 1.25, X = d * 1.25, p = Math.abs(l - U) / i, f = X < t ? 0 : (X - t) / e, u = Math.pow(p ** 4 + f ** 4, .25) + .12 * q(l / 7, X / 7), v = 1 - C(.82, 1.02, u);
                if (v <= 0) continue;
                let L = W(m, d);
                v > this.er[L] && (this.er[L] = v, h = !0);
                let b = 1 - this.er[L];
                Math.abs(this.S0[L]) > .01 && (this.S0[L] *= b < .02 ? 0 : .8 + .2 * b, this.cur || (this.S[L] = this.S0[L]),
                h = !0);
            }
            h && (this.anyErased = !0, this.dirty = this.grow(this.dirty, o, s, a, n), this.erUpd = this.grow(this.erUpd, o, s, a, n));
            for (let d = s >> 1; d < n >> 1; d++) for (let m = o >> 1; m < a >> 1; m++) m < 256 && d < 181 && this.er[W(2 * m + 1, 2 * d + 1)] > .5 && (this.d[d * 256 + m] *= .7);
            let r = d => !d.dead && this.er[W(J(d.x / 1.25 | 0, 0, 512), J(d.z / 1.25 | 0, 0, 362))] > .5;
            for (let d of this.trees) r(d) && (d.dead = this.tick, this.treeD[this.wc(d.x, d.z)] -= 1,
            this.windDirty = !0);
            for (let d of this.lamps) r(d) && (d.dead = this.tick, this.litDirty = !0);
            this.springs = this.springs.filter(d => !r(d)), this.boat && r(this.boat) && (this.boat.gone = !0),
            this.house && r(this.house) && !this.over && this.finish("gone"), r(this.trav) && !this.over && (this.trav.gone = !0,
            this.finish("gone"));
        }
        finish(U) {
            this.over = U, this.cur && this.penUp(), this.overT = this.tick, this.events.push({
                t: U,
                k: this.tick,
                used: this.used
            });
        }
        walk() {
            let U = this.trav, t = 1 / 60;
            if (U.gone) return;
            U.st += t;
            let i = this.boat;
            if (U.home) {
                U.sp = 0;
                return;
            }
            let e = null, o = null;
            this.manual ? o = this.manual : this.house ? this.path ? e = this.dist : this.goal !== null && (e = this.back) : o = null;
            let a = null;
            if (e) a = this.flow(e, U.x, U.z); else if (o) {
                let f = o[0], u = o[1], v = Math.hypot(f, u);
                if (v > .1) {
                    let L = this.wc(U.x + f / v * 2.5, U.z + u / v * 2.5), b = this.wc(U.x, U.z);
                    a = L === b || this.step(b, L, 1) < 1e8 || this.boatC[b] && this.boatC[L] ? [ f / v * 5, u / v * 5, L ] : null;
                }
            }
            if (this.path && this.house && Math.hypot(U.x - this.house.x + 2, U.z - this.house.z - 9) < 4.5) {
                U.home = !0, U.state = "home", U.sp = 0, U.inBoat = !1, this.finish("home");
                return;
            }
            let s = this.wc(U.x, U.z), n = this.d[s], h = 0, r = null;
            if (a) {
                let f = this.boatC[a[2]] || this.boatC[s] && U.inBoat;
                if (this.boatC[a[2]] && !U.inBoat && i) {
                    let u = U.x + a[0] - i.x, v = U.z + a[1] - i.z, L = Math.hypot(u, v);
                    this.boatCall = [ U.x + a[0], U.z + a[1] ], L < 7 || U.state === "wait" && U.st > 1.5 && L < 20 && Math.hypot(i.vx, i.vz) < 3 || U.state === "wait" && U.st > 14 ? (U.inBoat = !0,
                    U.x = i.x, U.z = i.z, this.set("boat"), this.events.push({
                        t: "board",
                        x: i.x,
                        z: i.z,
                        k: this.tick
                    })) : (this.set("wait"), r = [ u * -1, v * -1 ]);
                } else U.inBoat && !this.boatC[a[2]] ? (U.inBoat = !1, this.set("walk"), this.events.push({
                    t: "land",
                    x: U.x,
                    z: U.z,
                    k: this.tick
                }), h = 9, r = a) : (h = U.inBoat ? 15 : n > .15 ? 6 : this.path && this.house ? 14 : U.wmax || 10,
                r = a, this.set(U.inBoat ? "boat" : "walk"));
            } else U.inBoat && i && !this.boatC[s] && (U.inBoat = !1), (U.state === "walk" || U.state === "boat" || U.state === "wait") && this.set(U.inBoat ? "boat" : "idle"),
            !U.inBoat && n > 1.3 && this.scramble();
            if (U.sp += (h - U.sp) * .1, r) {
                let u = Math.atan2(r[0], r[1]) - U.a;
                u = Math.atan2(Math.sin(u), Math.cos(u)), U.a += u * .12;
            }
            if (h > 0 && r) {
                let f = Math.hypot(r[0], r[1]) || 1, u = U.x + r[0] / f * U.sp * t, v = U.z + r[1] / f * U.sp * t;
                U.inBoat && (u += this.wsample(this.vx, U.x, U.z) * t * .3, v += this.wsample(this.vz, U.x, U.z) * t * .3),
                U.x = J(u, 8, 632), U.z = J(v, 8, 452.5 - 8);
            }
            if (U.inBoat && i) {
                i.x = U.x, i.z = U.z;
                let f = U.a - i.a;
                f = Math.atan2(Math.sin(f), Math.cos(f)), i.a += f * .06;
            }
            let d = U.state === "idle" ? U.st : 0, m = d > 1.2 && d < 4.2 ? Math.sin((d - 1.2) * 2.1) * .9 : 0;
            U.look += (m - U.look) * .08;
            let l = d > 4.6 ? 1 : 0;
            if (l && U.up < .02 && this.events.push({
                t: "lookup",
                k: this.tick
            }), U.up += (l - U.up) * .06, d > 9 && (U.st = .2), !U.inBoat) {
                let f = U.phase;
                U.phase += U.sp * t * 1.15, (f / Math.PI | 0) !== (U.phase / Math.PI | 0) && U.sp > 1 && this.events.push({
                    t: "step",
                    x: U.x,
                    z: U.z,
                    wet: n > .15,
                    k: this.tick
                });
            }
            let X = this.ground(U.x, U.z), p = U.inBoat && i ? i.y + .5 : X;
            U.y += (p - U.y) * (Math.abs(p - U.y) > 3 ? .5 : .35);
        }
        scramble() {
            let U = this.trav, t = this.wc(U.x, U.z), i = 1e9, e = 0, o = 0;
            for (let a = -24; a <= 24; a++) for (let s = -24; s <= 24; s++) {
                let n = t % 256 + s, h = (t / 256 | 0) + a;
                if (n < 3 || h < 3 || n > 252 || h > 177) continue;
                let r = h * 256 + n;
                this.d[r] < .5 && s * s + a * a < i && (i = s * s + a * a, e = s, o = a);
            }
            if (i < 1e8) {
                let a = Math.sqrt(i) || 1;
                U.x += e / a * 14 / 60, U.z += o / a * 14 / 60, U.a = Math.atan2(e, o);
            }
        }
        set(U) {
            let t = this.trav;
            t.state !== U && (t.state = U, t.st = 0);
        }
        boatStep() {
            let U = this.boat;
            if (!U || U.gone) return;
            let t = 1 / 60, i = this.wc(U.x, U.z), e = this.wsample(this.d, U.x, U.z), o = this.ground(U.x, U.z), a = e > .7, s = a ? o + e - .25 : o + .1;
            if (U.y += (s - U.y) * .25, U.on = a, !this.trav.inBoat && a) {
                let n = this.wsample(this.vx, U.x, U.z) * .8, h = this.wsample(this.vz, U.x, U.z) * .8;
                if (this.boatCall && this.trav.state === "wait") {
                    this.bd || (this.bd = new Float32Array(46336)), (this.tick % 30 === 0 || !this.bdT) && (this.bd.fill(1e9),
                    this.bdT = 1, this.dijkB(this.wc(this.boatCall[0], this.boatCall[1]), this.bd));
                    let m = this.flow(this.bd, U.x, U.z);
                    if (m) {
                        let l = Math.hypot(m[0], m[1]);
                        n = m[0] / l * 24, h = m[1] / l * 24;
                    }
                } else this.bdT = 0;
                U.vx += (n - U.vx) * .06, U.vz += (h - U.vz) * .06;
                let r = U.x + U.vx * t, d = U.z + U.vz * t;
                if (this.wsample(this.d, r, d) > .6 ? (U.x = J(r, 10, 630), U.z = J(d, 10, 452.5 - 10)) : (U.vx *= .5,
                U.vz *= .5), Math.hypot(U.vx, U.vz) > 1) {
                    let m = Math.atan2(U.vx, U.vz) - U.a;
                    m = Math.atan2(Math.sin(m), Math.cos(m)), U.a += m * .04;
                }
            }
        }
        dijkB(U, t) {
            let i = [ U ];
            t[U] = 0;
            let e = 0;
            for (;e < i.length; ) {
                let o = i[e++];
                for (let a of [ o - 1, o + 1, o - 256, o + 256 ]) a > 0 && a < 46336 && this.boatC[a] && t[a] > 1e8 && (t[a] = t[o] + 1,
                i.push(a));
            }
        }
        step1() {
            this.tick++;
            let U = this.page;
            if (this.eraserArmed && !this.eraser && this.tick > (U.eraser.wait || 12) * 60 && this.wakeEraser(),
            this.eraser && this.over !== "home" && this.erase(), this.dirty && (this.tick % 2 === 0 || !this.cur) && this.retarget(),
            this.rise(), this.water(), U.night && !this.over && (this.night = I(U.night[0], U.night[1], C(0, U.night[2], this.tick / 60))),
            --this.navT <= 0 && (this.nav(), this.navT = 24), this.tick % 40 === 7 && !this.anim) for (let t of this.trees) !t.dead && t.born < this.tick && this.slope(t.x, t.z) > 1.35 && (t.dead = this.tick,
            this.treeD[this.wc(t.x, t.z)] -= 1, this.windDirty = !0);
            this.boatStep(), this.walk();
        }
    };
    var NU = (c, U, t = 1) => t * (3.2 * lt(c / 95 + 3, U / 95 + 7, 3) + .5 * lt(c / 22, U / 22, 2)) + 1.2;
    var eU = (c, U, t, i, e) => {
        {
            let n = 11 * q(c / 31 + 5, U / 31), h = 11 * q(c / 31, U / 31 + 8);
            c += n + 4 * q(c / 12, U / 12), U += h + 4 * q(c / 12 + 3, U / 12);
        }
        let [o, a] = gU(c, U, t), s = o * (1 + .28 * q(c / 24, U / 24) + .12 * q(c / 10 + 9, U / 10)) / i;
        return s >= 1 ? 0 : e * (1 + .3 * q(a * 7 + e, e)) * Math.pow(1 - s, 1.4) * C(-.02, .12, a) * C(1.02, .88, a);
    }, mt = (c, U = 9) => {
        let t = [], i = c.length / 2, e = (o, a) => c[2 * J(o, 0, i - 1) + a];
        for (let o = 0; o < i - 1; o++) for (let a = 0; a < U; a++) {
            let s = a / U;
            for (let n = 0; n < 2; n++) {
                let h = e(o - 1, n), r = e(o, n), d = e(o + 1, n), m = e(o + 2, n);
                t.push(.5 * (2 * r + (d - h) * s + (2 * h - 5 * r + 4 * d - m) * s * s + (3 * r - h - 3 * d + m) * s * s * s));
            }
        }
        return t.push(c[2 * i - 2], c[2 * i - 1]), t;
    }, ke = mt([ 262, -30, 250, 60, 286, 130, 292, 215, 262, 300, 292, 380, 330, 490 ]), Qe = {
        id: 1,
        name: "The gap",
        seed: 11,
        start: [ 74, 372 ],
        house: [ 566, 78 ],
        boat: [ 281, 232, .4 ],
        want: [ 252, 236 ],
        pencils: [ 120, 110, 0, 0 ],
        par: 9,
        height(c, U) {
            let t = NU(c, U) + eU(c, U, [ -20, 60, 70, 40, 150, 70 ], 74, 62) + eU(c, U, [ 420, 420, 500, 380, 600, 400, 680, 360 ], 78, 52) + eU(c, U, [ 380, 10, 440, 24 ], 44, 26), [i, e] = gU(c, U, ke), o = 4 * q(c / 17, U / 17) + 2 * q(c / 7, U / 7), a = Math.exp(-(((e - .5) / .17) ** 2)), s = Math.exp(-(((e - .715) / .075) ** 2)), n = I(27, 33, a) - 13 * s + o * .8, h = I(14.2, 28, a), r = Math.max(QU(c, U, 247, 238, 30), QU(c, U, 330, 226, 32)), d = I(t, -10.8, C(0, .75, r)), m = C(n + 3.2, n - 3.2, i);
            return I(d, -h + 1.2 * q(c / 9, U / 9), m);
        },
        trees: [ [ 110, 120, 46, 80 ], [ 180, 180, 30, 40 ], [ 40, 250, 30, 46 ], [ 470, 140, 34, 60 ], [ 600, 200, 36, 60 ], [ 420, 300, 34, 60 ], [ 150, 430, 34, 30 ], [ 520, 60, 22, 18 ] ],
        art: [ [ 2, "ridge", -5, 95, 40, 40, 62, 66, 92, 22, 128, 74, 160, 96 ], [ 2, "ridge", 380, 432, 440, 372, 470, 400, 520, 340, 566, 392, 610, 352, 640, 372 ], [ 1, "gorgeL", 232, 0, 222, 60, 254, 132, 258, 175 ], [ 1, "gorgeL2", 256, 268, 240, 300, 268, 384, 300, 452 ], [ 1, "gorgeR", 288, 0, 280, 56, 316, 128, 326, 176 ], [ 1, "gorgeR2", 330, 262, 284, 300, 318, 376, 352, 452 ] ]
    };
    function QU(c, U, t, i, e) {
        let o = Math.hypot(c - t, (U - i) * 1.1) / e;
        return o < 1 ? 1 - o : 0;
    }
    var Ne = mt([ 212, 372, 270, 356, 330, 330, 392, 318, 450, 270, 486, 226 ]), we = mt([ 226, -30, 214, 70, 246, 170, 250, 262, 226, 350, 250, 480 ]), je = {
        id: 2,
        name: "The wind",
        seed: 23,
        start: [ 66, 392 ],
        house: [ 560, 150 ],
        boat: [ 246, 364, 1.2 ],
        par: 65,
        pencils: [ 150, 200, 180, 0 ],
        wind: [ -.3, .95 ],
        eraser: {
            z0: -48,
            speed: 1.35,
            sweep: 74,
            wait: 14
        },
        height(c, U) {
            let t = NU(c, U, 1.1) + eU(c, U, [ 20, 330, 70, 318, 128, 336 ], 44, 27) + eU(c, U, [ 300, 236, 352, 224, 396, 236 ], 40, 25) + eU(c, U, [ 500, 96, 560, 84, 620, 100 ], 46, 34) + eU(c, U, [ 40, 80, 120, 50, 200, 84 ], 66, 48) + eU(c, U, [ 560, 330, 610, 300, 660, 320 ], 60, 44), [i] = gU(c, U, Ne);
            return t = I(t, -6.6, C(20, 8, i + 3 * q(c / 13, U / 13))), t;
        },
        trees: [ [ 70, 372, 20, 16 ], [ 580, 118, 24, 26 ], [ 150, 130, 36, 40 ] ]
    }, Ve = {
        id: 3,
        name: "The night",
        seed: 37,
        start: [ 70, 388 ],
        house: [ 566, 140 ],
        boat: [ 250, 262, .2 ],
        par: 135,
        pencils: [ 190, 130, 210, 170 ],
        wind: [ -.3, .95 ],
        night: [ .25, 1, 50 ],
        eraser: {
            z0: -40,
            speed: 1.15,
            sweep: 80,
            wait: 12
        },
        glow: [ [ 70, 388, 34 ] ],
        height(c, U) {
            let t = NU(c, U, 1.1) + eU(c, U, [ 16, 326, 74, 312, 140, 330 ], 46, 29) + eU(c, U, [ 330, 196, 384, 176, 440, 196 ], 46, 32) + eU(c, U, [ 496, 92, 560, 76, 630, 94 ], 46, 36) + eU(c, U, [ 60, 110, 150, 70, 230, 110 ], 70, 60) + eU(c, U, [ 470, 400, 560, 350, 660, 380 ], 76, 66), [i, e] = gU(c, U, we), o = Math.exp(-(((e - .56) / .16) ** 2)), a = Math.exp(-(((e - .8) / .07) ** 2)), s = Math.max(QU(c, U, 206, 268, 32), QU(c, U, 292, 262, 34)), n = I(t, -10.8, C(0, .75, s)), h = I(23, 28, o) - 9 * a + 3 * q(c / 15, U / 15);
            return I(n, -I(14.2, 26, o), C(h + 3.2, h - 3.2, i));
        },
        trees: [ [ 74, 366, 20, 18 ], [ 580, 110, 24, 26 ], [ 120, 170, 40, 50 ], [ 520, 300, 40, 60 ] ],
        lamps: [ [ 104, 372, 0 ] ]
    }, qe = {
        id: 4,
        name: "An empty page",
        seed: 51,
        start: [ 250, 300 ],
        house: null,
        boat: null,
        pencils: [ 2200, 1400, 1400, 900 ],
        free: !0,
        height(c, U) {
            return NU(c, U, 1.25);
        },
        trees: []
    }, wU = [ Qe, je, Ve, qe ];
    var k = {
        sub: (c, U) => [ c[0] - U[0], c[1] - U[1], c[2] - U[2] ],
        add: (c, U) => [ c[0] + U[0], c[1] + U[1], c[2] + U[2] ],
        mul: (c, U) => [ c[0] * U, c[1] * U, c[2] * U ],
        dot: (c, U) => c[0] * U[0] + c[1] * U[1] + c[2] * U[2],
        cross: (c, U) => [ c[1] * U[2] - c[2] * U[1], c[2] * U[0] - c[0] * U[2], c[0] * U[1] - c[1] * U[0] ],
        norm: c => {
            let U = Math.hypot(c[0], c[1], c[2]) || 1;
            return [ c[0] / U, c[1] / U, c[2] / U ];
        },
        lerp: (c, U, t) => [ c[0] + (U[0] - c[0]) * t, c[1] + (U[1] - c[1]) * t, c[2] + (U[2] - c[2]) * t ]
    };
    function $t(c, U, t, i) {
        let e = 1 / Math.tan(c / 2);
        return new Float32Array([ e / U, 0, 0, 0, 0, e, 0, 0, 0, 0, (i + t) / (t - i), -1, 0, 0, 2 * i * t / (t - i), 0 ]);
    }
    function Mt(c, U, t, i, e, o) {
        return new Float32Array([ 2 / (U - c), 0, 0, 0, 0, 2 / (i - t), 0, 0, 0, 0, -2 / (o - e), 0, -(U + c) / (U - c), -(i + t) / (i - t), -(o + e) / (o - e), 1 ]);
    }
    function jU(c, U, t) {
        let i = k.norm(k.sub(c, U)), e = k.norm(k.cross(t, i)), o = k.cross(i, e);
        return new Float32Array([ e[0], o[0], i[0], 0, e[1], o[1], i[1], 0, e[2], o[2], i[2], 0, -k.dot(e, c), -k.dot(o, c), -k.dot(i, c), 1 ]);
    }
    function VU(c, U) {
        let t = new Float32Array(16);
        for (let i = 0; i < 4; i++) for (let e = 0; e < 4; e++) t[e * 4 + i] = c[i] * U[e * 4] + c[4 + i] * U[e * 4 + 1] + c[8 + i] * U[e * 4 + 2] + c[12 + i] * U[e * 4 + 3];
        return t;
    }
    function Pt(c) {
        let U = new Float32Array(16), [t, i, e, o, a, s, n, h, r, d, m, l, X, p, f, u] = c, v = t * s - i * a, L = t * n - e * a, b = t * h - o * a, $ = i * n - e * s, M = i * h - o * s, P = e * h - o * n, E = r * p - d * X, D = r * f - m * X, T = r * u - l * X, S = d * f - m * p, B = d * u - l * p, A = m * u - l * f, H = v * A - L * B + b * S + $ * T - M * D + P * E;
        return H = 1 / H, U[0] = (s * A - n * B + h * S) * H, U[1] = (e * B - i * A - o * S) * H,
        U[2] = (p * P - f * M + u * $) * H, U[3] = (m * M - d * P - l * $) * H, U[4] = (n * T - a * A - h * D) * H,
        U[5] = (t * A - e * T + o * D) * H, U[6] = (f * b - X * P - u * L) * H, U[7] = (r * P - m * b + l * L) * H,
        U[8] = (a * B - s * T + h * E) * H, U[9] = (i * T - t * B - o * E) * H, U[10] = (X * M - p * b + u * v) * H,
        U[11] = (d * b - r * M - l * v) * H, U[12] = (s * D - a * S - n * E) * H, U[13] = (t * S - i * D + e * E) * H,
        U[14] = (p * L - X * $ - f * v) * H, U[15] = (r * $ - d * L + m * v) * H, U;
    }
    var Ze = c => c < .5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2, qU = class {
        constructor(U, t = {}) {
            this.R = U, this.hooks = t, this.m = 0, this.mT = 0, this.mk = 0, this.sw = 1.5,
            this.yawOff = 0, this.zoom = 1, this.pitchOff = 0, this.c = 0, this.time = 0, this.asp = 16 / 9,
            this.hard = !1, this.keys = {}, this.shake = 0, this.film = null, this.load(0);
        }
        load(U, t) {
            this.pi = U;
            let i = wU[U];
            this.sim && this.sim.page === i ? this.sim.reset() : this.sim = new kU(i), this.sim.ev0 && (this.sim.ev0 = 0),
            this.sim.free = !1, this.ev = 0, this.shake = 0, this.sim.left[this.c] || (this.c = 0);
            let e = this.sim, o = e.house || {
                x: e.trav.x + 200,
                z: e.trav.z - 160
            };
            this.yaw = Math.atan2(o.x - e.trav.x, o.z - e.trav.z), this.fx = e.trav.x, this.fz = e.trav.z,
            this.fy = e.trav.y, this.lift2 = 0, this.hard = !1, this.stick = null, this.pen = {
                x: 640 * .86,
                z: 452.5 * .9,
                y: 60,
                tx: 640 * .86,
                tz: 452.5 * .9,
                vx: 0,
                vz: 0,
                vy: 0,
                show: 0,
                c: this.c,
                down: 0,
                press: 0,
                p: 0,
                sp: 0,
                want: !1,
                spin: 0,
                idle: 0
            }, this.ptr = null, this.replay = t ? {
                s: t,
                i: 0,
                k: 0,
                wait: 50
            } : null, t && (this.sim.free = !0, this.sim.eraserArmed = !1), this.outro = 0,
            this.R.newPage(this.sim), this.hooks.page && this.hooks.page(i, U, !!t);
        }
        toggle(U) {
            this.mT = U === void 0 ? 1 - this.mT : U, this.hooks.view && this.hooks.view(this.mT);
        }
        pick(U) {
            this.pen.want || this.sim.full[U] <= 0 || (U === this.c && (U === 0 || U === 3) ? this.hard = !this.hard : (this.c = U,
            this.hard = !1), this.pen.swap = 1, this.hooks.pick && this.hooks.pick(U, this.hard));
        }
        camera() {
            let U = this.sim, t = this.mk, i = this.asp;
            if (this.film && this.film.cam) return this.film.cam(this);
            let e = i > 1.45 ? 1 : 1.45 / i;
            this.lift2 = (this.lift2 || 0) + ((this.outro ? 1 : 0) - (this.lift2 || 0)) * .02;
            let o = {
                t: [ 640 / 2, 0, 452.5 / 2 + 6 + 44 * this.lift2 ],
                yaw: Math.PI,
                pitch: 1.18,
                d: (930 + 70 * this.lift2) * e,
                fov: .56
            }, a = i < 1 ? 1.25 : 1, s = this.yaw + this.yawOff, n = [ Math.sin(s), 0, Math.cos(s) ], h = this.film && this.film.world ? this.film.world(this) : {
                t: [ this.fx + n[0] * 20, this.fy + 7, this.fz + n[2] * 20 ],
                yaw: s,
                pitch: .235 + this.pitchOff,
                d: 58 * this.zoom,
                fov: .78 * a
            }, r = h.yaw - o.yaw;
            r = Math.atan2(Math.sin(r), Math.cos(r));
            let d = t, m = C(0, 1, t), l = 1 - Math.pow(1 - t, 2.2), X = {
                t: k.lerp(o.t, h.t, l),
                yaw: o.yaw + r * m,
                pitch: I(o.pitch, h.pitch, Math.pow(d, 1.7)),
                d: Math.exp(I(Math.log(o.d), Math.log(h.d), d)),
                fov: I(o.fov, h.fov, d)
            }, p = Math.cos(X.pitch), f = [ X.t[0] - Math.sin(X.yaw) * p * X.d, X.t[1] + Math.sin(X.pitch) * X.d, X.t[2] - Math.cos(X.yaw) * p * X.d ];
            if (t > .5) {
                let L = 0, b = U.trav;
                for (let $ = 1; $ < 14; $++) {
                    let M = $ / 14, P = I(f[0], b.x, M), E = I(f[2], b.z, M), D = U.ground(J(P, 0, 640), J(E, 0, 452.5)) + 1.5, T = I(f[1], b.y + 2, M);
                    D > T && (L = Math.max(L, (D - T) / (1 - M)));
                }
                this.liftY = (this.liftY || 0) + (Math.min(90, L) - (this.liftY || 0)) * .03, f[1] += this.liftY * (t - .5) * 2;
            }
            let u = U.ground(J(f[0], 0, 640), J(f[2], 0, 452.5)) + U.wsample(U.d, J(f[0], 0, 640), J(f[2], 0, 452.5));
            if (this.film) return this.shaken({
                eye: f,
                target: X.t,
                fov: X.fov
            }, t);
            let v = (u + 5) * this.relief() + 1;
            return f[1] < v && (f[1] = v), this.eyeY = this.eyeY === void 0 || t < .999 ? f[1] : Math.max(v - 2, this.eyeY + (f[1] - this.eyeY) * .12),
            f[1] = this.eyeY, this.shaken({
                eye: f,
                target: X.t,
                fov: X.fov
            }, t);
        }
        shaken(U, t) {
            if (this.shake > .001) {
                let i = this.shake * t, e = this.time;
                U.eye[1] += i * Math.sin(e * 47) * .22, U.target[0] += i * Math.sin(e * 39 + 1) * .45,
                U.target[1] += i * Math.sin(e * 53 + 2) * .5;
            }
            return U;
        }
        relief() {
            return I(.27, 1, C(0, .55, this.mk));
        }
        setView() {
            let U = this.view = this.camera();
            this.VP = VU($t(U.fov, this.asp, 1, 5e3), jU(U.eye, U.target, [ 0, 1, 0 ])), this.IVP = Pt(this.VP);
        }
        ray(U, t) {
            let i = a => {
                let s = this.IVP, n = s[3] * U + s[7] * t + s[11] * a + s[15];
                return [ (s[0] * U + s[4] * t + s[8] * a + s[12]) / n, (s[1] * U + s[5] * t + s[9] * a + s[13]) / n, (s[2] * U + s[6] * t + s[10] * a + s[14]) / n ];
            }, e = this.view.eye, o = i(.9);
            return [ e, k.norm(k.sub(o, e)) ];
        }
        hit(U, t) {
            let [i, e] = this.ray(U, t), o = this.sim, a = this.relief(), s = this.pen.down ? o.S0 : o.S, n = 2, h = 0;
            if (e[1] > -.004) {
                let l = Math.hypot(e[0], e[2]);
                e[1] = -.004 * l;
            }
            for (let l = 0; l < 400; l++) {
                let X = i[0] + e[0] * n, p = i[1] + e[1] * n, f = i[2] + e[2] * n, u = o.grid(s, J(X, 0, 640), J(f, 0, 452.5)) * a;
                if (p < u) {
                    for (let v = 0; v < 12; v++) {
                        let L = (h + n) / 2, b = i[0] + e[0] * L, $ = i[2] + e[2] * L;
                        i[1] + e[1] * L < o.grid(s, J(b, 0, 640), J($, 0, 452.5)) * a ? n = L : h = L;
                    }
                    break;
                }
                if (h = n, n += Math.max(1, (p - u) * .55), n > 2600) break;
            }
            let r = i[0] + e[0] * n, d = i[2] + e[2] * n, m = this.view.eye;
            if (r < 2 || d < 2 || r > 638 || d > 452.5 - 2) {
                let l = 0, X = 1;
                for (let p = 0; p < 14; p++) {
                    let f = (l + X) / 2, u = m[0] + (r - m[0]) * f, v = m[2] + (d - m[2]) * f;
                    u > 2 && v > 2 && u < 638 && v < 452.5 - 2 ? l = f : X = f;
                }
                this.mk > .5 && (r = m[0] + (r - m[0]) * l, d = m[2] + (d - m[2]) * l);
            }
            return [ J(r, 2, 638), J(d, 2, 452.5 - 2), r, d ];
        }
        point(U, t) {
            this.ptr = [ U, t ];
        }
        press(U, t, i) {
            if (this.replay || this.sim.over) return;
            this.point(U, t);
            let e = this.hit(U, t), o = this.pen;
            if (this.sim.left[this.c] <= 0) {
                this.hooks.empty && this.hooks.empty(this.c);
                return;
            }
            o.want = !0, o.tx = e[0], o.tz = e[1], o.p = i, o.queue = null;
        }
        release() {
            this.pen.want = !1;
        }
        tick() {
            let U = this.sim, t = this.pen;
            if (this.time += 1 / 60, this.m !== this.mT) {
                let o = this.mT > this.m ? 1 : -1;
                this.m = J(this.m + o / (60 * this.sw), 0, 1);
            }
            if (this.mk = this.film && this.film.mk ? this.film.mk(this) : Ze(this.m), !this.film) {
                let o = this.keys, a = (o.ArrowLeft ? 1 : 0) - (o.ArrowRight ? 1 : 0);
                this.yv = I(this.yv || 0, a * .025, .12), this.yawOff += this.yv;
                let s = (o.ArrowUp ? 1 : 0) - (o.ArrowDown ? 1 : 0);
                if (this.pitchOff = J(this.pitchOff + s * .008, -.16, .55), U.page.free) {
                    let n = (o.KeyW ? 1 : 0) - (o.KeyS ? 1 : 0), h = (o.KeyD ? 1 : 0) - (o.KeyA ? 1 : 0), r = this.yaw + this.yawOff;
                    this.stick ? U.manual = [ Math.sin(r) * this.stick[1] - Math.cos(r) * this.stick[0], Math.cos(r) * this.stick[1] + Math.sin(r) * this.stick[0] ] : U.manual = n || h ? [ Math.sin(r) * n - Math.cos(r) * h, Math.cos(r) * n + Math.sin(r) * h ] : null,
                    h && !n && (this.yawOff -= h * .006);
                }
            }
            if (this.fx += (U.trav.x - this.fx) * .06, this.fz += (U.trav.z - this.fz) * .06,
            this.fy += (U.trav.y - this.fy) * .05, !U.page.free && U.house && !this.film) {
                let a = Math.atan2(U.house.x - U.trav.x, U.house.z - U.trav.z) - this.yaw;
                a = Math.atan2(Math.sin(a), Math.cos(a)), this.yaw += a * .01;
            }
            if (this.setView(), this.film && this.film.hand) this.film.hand(this); else if (!this.replay) {
                if (this.ptr) {
                    let o = this.hit(this.ptr[0], this.ptr[1]);
                    t.tx = o[0], t.tz = o[1], t.over = !U.over;
                }
            }
            if (this.replay) this.autoDraw(); else {
                let o = t.down ? I(.42, .24, this.mk) : I(.3, .1, this.mk), a = t.x, s = t.z;
                t.x += (t.tx - t.x) * o, t.z += (t.tz - t.z) * o, t.sp = Math.hypot(t.x - a, t.z - s) * 60,
                t.c = this.c, t.want && !t.down && Math.hypot(t.x - t.tx, t.z - t.tz) > 4 && (t.x = I(t.x, t.tx, .5),
                t.z = I(t.z, t.tz, .5));
                let n = t.want ? 0 : 1;
                t.lift = I(t.lift === void 0 ? 1 : t.lift, n, t.want ? .34 : .07), t.want && !t.down && t.lift < .1 && Math.hypot(t.x - t.tx, t.z - t.tz) < 7 && (U.penDown(this.c, t.x, t.z, t.p) ? (t.down = 1,
                this.shake = Math.max(this.shake, this.c === 0 ? .5 + t.p : .15)) : t.want = !1),
                t.down && (U.penMove(t.x, t.z, t.p) ? t.want || (U.penUp(), t.down = 0) : (t.down = 0,
                t.want = !1), this.c === 0 && t.sp > 5 && (this.shake = Math.max(this.shake, (.12 + .5 * t.p) * Math.min(1, t.sp / 90))));
            }
            let i = U.ground(t.x, t.z), e = I(26, 46, this.mk);
            for (t.gy = t.gy === void 0 ? i : t.gy + (Math.max(i, U.wsample(U.d, t.x, t.z) * .3 + i) - t.gy) * .35,
            t.y = t.gy * this.relief() + t.lift * (this.film && this.film.hov !== void 0 ? this.film.hov : e),
            t.show += ((U.over ? 0 : 1) - t.show) * .1, this.shake *= .93, U.step1(), this.R.tick && this.R.tick(this); this.ev < U.events.length; ) {
                let o = U.events[this.ev++];
                this.hooks.event && this.hooks.event(o, this);
            }
            if (U.over === "home") {
                let o = (U.tick - U.overT) / 60;
                o > (this.pi === 2 ? 5.5 : 3.4) && !this.outro && (this.outro = 1, this.toggle(0),
                this.sw = 4), o > (this.pi === 2 ? 10.2 : 7.6) && this.outro === 1 && (this.outro = 2,
                this.sw = 1.5, this.hooks.done && this.hooks.done(this));
            } else U.over === "gone" && !this.outro && U.tick - U.overT > 90 && (this.outro = 2,
            this.hooks.done && this.hooks.done(this));
        }
        autoDraw() {
            let U = this.replay, t = this.pen, i = this.sim;
            if (t.want = !1, U.wait > 0) {
                U.wait--, t.lift = I(t.lift, .5, .1);
                return;
            }
            let e = U.s[U.i];
            if (!e) {
                this.replay = null, i.free = !!i.page.free, this.hooks.arrived && this.hooks.arrived(this);
                return;
            }
            this.c = t.c = e.c;
            let o = e.pts.length / 3;
            if (U.k === 0) {
                t.x = t.tx = e.pts[0], t.z = t.tz = e.pts[1], t.p = e.pts[2], i.penDown(e.c, t.x, t.z, t.p),
                t.down = 1, t.lift = 0, U.k = 1;
                return;
            }
            let a = 3.4;
            for (t.sp = 200; a > 0 && U.k < o; ) {
                let s = e.pts[3 * U.k], n = e.pts[3 * U.k + 1], h = Math.hypot(s - t.x, n - t.z);
                h <= a ? (t.x = s, t.z = n, a -= h, U.k++) : (t.x += (s - t.x) * a / h, t.z += (n - t.z) * a / h,
                a = 0), i.penMove(t.x, t.z, e.pts[2]);
            }
            t.tx = t.x, t.tz = t.z, U.k >= o && (i.penUp(), t.down = 0, U.i++, U.k = 0, U.wait = 9);
        }
        draw() {
            this.setView(), this.R.frame({
                sim: this.sim,
                view: this.view,
                VP: this.VP,
                IVP: this.IVP,
                m: this.mk,
                relief: this.relief(),
                pen: this.pen,
                night: this.sim.night,
                time: this.time,
                game: this,
                film: this.film
            });
        }
    };
    function Tt(c, U = {}) {
        let t = c.getContext("webgl2", {
            antialias: !1,
            alpha: !1,
            powerPreference: "high-performance",
            preserveDrawingBuffer: !!U.keep
        });
        if (!t) return null;
        t.getExtension("EXT_color_buffer_float"), t.getExtension("EXT_color_buffer_half_float"),
        t.getExtension("OES_texture_float_linear");
        let i = t.getExtension("EXT_texture_filter_anisotropic"), e = {
            gl: t,
            an: i,
            tris: 0
        };
        e.prog = (a, s, n) => {
            let h = t.createProgram(), r = [ [ t.VERTEX_SHADER, a ], [ t.FRAGMENT_SHADER, s ] ].map(([X, p]) => {
                let f = t.createShader(X);
                return t.shaderSource(f, `#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;\n#define SHRES 2048.\n#define FC ` + (X === t.VERTEX_SHADER ? "vec2(0.)" : "gl_FragCoord.xy") + `\n` + p),
                t.compileShader(f), t.attachShader(h, f), f;
            });
            if (t.linkProgram(h), !t.getProgramParameter(h, t.LINK_STATUS)) {
                let X = r.map(p => t.getShaderInfoLog(p)).join(`\n`) + t.getProgramInfoLog(h);
                throw console.error("#SHADER " + n + " " + X), new Error(n + X);
            }
            let d = {}, m = t.getProgramParameter(h, t.ACTIVE_UNIFORMS), l = 0;
            for (let X = 0; X < m; X++) {
                let p = t.getActiveUniform(h, X), f = p.name.replace("[0]", "");
                d[f] = {
                    l: t.getUniformLocation(h, p.name),
                    t: p.type,
                    s: p.size,
                    u: -1
                }, (p.type === t.SAMPLER_2D || p.type === t.SAMPLER_3D || p.type === t.SAMPLER_2D_SHADOW) && (d[f].u = l++);
            }
            return {
                p: h,
                U: d,
                name: n
            };
        }, e.use = (a, ...s) => {
            t.useProgram(a.p);
            for (let n of s) for (let h in n) {
                let r = a.U[h];
                if (!r) continue;
                let d = n[h];
                switch (r.t) {
                  case t.FLOAT:
                    r.s > 1 ? t.uniform1fv(r.l, d) : t.uniform1f(r.l, d);
                    break;

                  case t.INT:
                  case t.BOOL:
                    t.uniform1i(r.l, d);
                    break;

                  case t.FLOAT_VEC2:
                    t.uniform2fv(r.l, d);
                    break;

                  case t.FLOAT_VEC3:
                    t.uniform3fv(r.l, d);
                    break;

                  case t.FLOAT_VEC4:
                    t.uniform4fv(r.l, d);
                    break;

                  case t.FLOAT_MAT4:
                    t.uniformMatrix4fv(r.l, !1, d);
                    break;

                  case t.INT_VEC2:
                    t.uniform2iv(r.l, d);
                    break;

                  default:
                    t.activeTexture(t.TEXTURE0 + r.u), t.bindTexture(d.d3 ? t.TEXTURE_3D : t.TEXTURE_2D, d.t || d),
                    t.uniform1i(r.l, r.u);
                }
            }
        }, e.tex = (a, s, n, {min: h = t.LINEAR, mag: r = t.LINEAR, wrap: d = t.CLAMP_TO_EDGE, mips: m = 1} = {}) => {
            let l = t.createTexture();
            return t.bindTexture(t.TEXTURE_2D, l), t.texStorage2D(t.TEXTURE_2D, m, n, a, s),
            t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, h), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, r),
            t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, d), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, d),
            {
                t: l,
                w: a,
                h: s,
                f: n
            };
        }, e.fbo = (...a) => {
            let s = t.createFramebuffer();
            t.bindFramebuffer(t.FRAMEBUFFER, s);
            let n = [];
            for (let r of a) r.depth ? t.framebufferTexture2D(t.FRAMEBUFFER, t.DEPTH_ATTACHMENT, t.TEXTURE_2D, r.t, 0) : (t.framebufferTexture2D(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0 + n.length, t.TEXTURE_2D, r.t, 0),
            n.push(t.COLOR_ATTACHMENT0 + n.length));
            t.drawBuffers(n.length ? n : [ t.NONE ]);
            let h = t.checkFramebufferStatus(t.FRAMEBUFFER);
            return h !== t.FRAMEBUFFER_COMPLETE && console.error("#FBO " + h.toString(16)),
            {
                f: s,
                w: a[0].w,
                h: a[0].h
            };
        }, e.to = a => {
            t.bindFramebuffer(t.FRAMEBUFFER, a ? a.f : null), t.viewport(0, 0, a ? a.w : c.width, a ? a.h : c.height);
        };
        let o = t.createVertexArray();
        return e.full = () => {
            t.bindVertexArray(o), t.drawArrays(t.TRIANGLES, 0, 3);
        }, e.empty = o, e.FS = "out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}",
        e.mesh = (a, s, n) => {
            let h = t.createVertexArray();
            t.bindVertexArray(h);
            let r = t.createBuffer();
            t.bindBuffer(t.ARRAY_BUFFER, r), t.bufferData(t.ARRAY_BUFFER, new Float32Array(a), t.STATIC_DRAW),
            [ [ 0, 3, 0 ], [ 1, 3, 12 ], [ 2, 2, 24 ], [ 3, 1, 32 ], [ 4, 3, 36 ] ].forEach(([m, l, X]) => {
                t.enableVertexAttribArray(m), t.vertexAttribPointer(m, l, t.FLOAT, !1, 48, X);
            });
            let d = null;
            return s && (d = t.createBuffer(), t.bindBuffer(t.ELEMENT_ARRAY_BUFFER, d), t.bufferData(t.ELEMENT_ARRAY_BUFFER, new Uint32Array(s), t.STATIC_DRAW)),
            t.bindVertexArray(null), {
                va: h,
                n: s ? s.length : a.length / 12,
                idx: !!s
            };
        }, e.instanced = (a, s) => {
            let n = t.createBuffer();
            t.bindVertexArray(a.va), t.bindBuffer(t.ARRAY_BUFFER, n);
            for (let h = 0; h < s; h++) t.enableVertexAttribArray(5 + h), t.vertexAttribPointer(5 + h, 4, t.FLOAT, !1, s * 16, h * 16),
            t.vertexAttribDivisor(5 + h, 1);
            return t.bindVertexArray(null), {
                ...a,
                ib: n,
                k: s
            };
        }, e.draw = (a, s, n) => {
            t.bindVertexArray(a.va), n && (t.bindBuffer(t.ARRAY_BUFFER, a.ib), t.bufferData(t.ARRAY_BUFFER, n, t.DYNAMIC_DRAW)),
            s === void 0 ? a.idx ? t.drawElements(t.TRIANGLES, a.n, t.UNSIGNED_INT, 0) : t.drawArrays(t.TRIANGLES, 0, a.n) : s > 0 && (a.idx ? t.drawElementsInstanced(t.TRIANGLES, a.n, t.UNSIGNED_INT, 0, s) : t.drawArraysInstanced(t.TRIANGLES, 0, a.n, s));
        }, e;
    }
    var Z = `\nuniform mat4 uVP,uSM;uniform vec3 uEye,uSun,uSunC,uSkyC,uGndC,uFogC,uFogS;uniform float uM,uR,uT,uNight,uShOn;uniform sampler2D tNz;uniform sampler2DShadow tSh;\nconst vec2 PG=vec2(640.,452.5);\n#define sat(x) clamp(x,0.,1.)\nfloat h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nvec4 nz(vec2 p){return texture(tNz,p/256.);}            // one unit = one texel of smooth noise\nfloat n1(vec2 p){return nz(p).r;}\nfloat fbm2(vec2 p){return n1(p)*.5+nz(p*2.03+7.).g*.25+nz(p*4.1+3.).b*.125+nz(p*8.3).a*.0625+.03;}\nfloat cloudSh(vec2 p){float c=fbm2(p*.0062+vec2(uT*.028,uT*.011));return mix(1.,smoothstep(.62,.40,c)*.78+.22,uM*(1.-uNight));}\nfloat shad(vec3 p,float b){if(uShOn<.5)return 1.;vec4 s=uSM*vec4(p,1.);s.xyz=s.xyz*.5+.5;if(any(greaterThan(abs(s.xyz-.5),vec3(.495))))return 1.;s.z-=b;vec2 ef=smoothstep(.495,.40,abs(s.xy-.5));float fe=1.-ef.x*ef.y;vec2 e=vec2(1./SHRES);float a=h12(FC)*6.28;vec2 r=vec2(cos(a),sin(a))*1.3*e,q=vec2(-r.y,r.x);\n float l=(texture(tSh,vec3(s.xy+r,s.z))+texture(tSh,vec3(s.xy-r,s.z))+texture(tSh,vec3(s.xy+q,s.z))+texture(tSh,vec3(s.xy-q,s.z)))*.25;return mix(l,1.,fe);}\nvec3 fogc(vec3 v){float s=max(dot(v,uSun),0.);return mix(uFogC,uFogS,s*s*s*.85+.06);}\nvec3 aerial(vec3 c,vec3 p){vec3 v=p-uEye;float d=length(v);v/=d;float hm=exp(-max(0.,min(p.y,uEye.y))*.011);float k=max(0.,d-40.);float a=1.-exp(-k*(.00042+.00050*hm)-k*k*.0000016);return mix(c,fogc(v),a*uM);}\nvec3 grassTint(vec2 x){float a=fbm2(x*.021),b=n1(x*.19+31.);vec3 c=mix(vec3(.072,.108,.026),vec3(.232,.196,.070),smoothstep(.36,.66,a+.20*(b-.5)));c=mix(c,vec3(.118,.140,.036),.30*b);return c*(.80+.42*n1(x*.055+90.));}\n`, Rt = `in vec2 uv;out vec4 o;uniform sampler2D tH;\nconst vec2 HS=vec2(513.,363.);\nfloat h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}\nfloat cub(vec2 g){vec2 c=g-.5,f=fract(c);c-=f;vec4 xn=vec4(1,2,3,4)-f.x,s=xn*xn*xn;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;vec4 X=vec4(x,y,z,6.-x-y-z)/6.;xn=vec4(1,2,3,4)-f.y;s=xn*xn*xn;x=s.x;y=s.y-4.*s.x;z=s.z-4.*s.y+6.*s.x;vec4 Y=vec4(x,y,z,6.-x-y-z)/6.;\n vec4 C=c.xxyy+vec4(-.5,1.5,-.5,1.5),S=vec4(X.xz+X.yw,Y.xz+Y.yw),O=C+vec4(X.yw,Y.yw)/S;vec4 q=O/vec4(HS.xx,HS.yy);\n float sx=S.x/(S.x+S.y),sy=S.z/(S.z+S.w);return mix(mix(TH(q.yw),TH(q.xw),sx),mix(TH(q.yz),TH(q.xz),sx),sy);}\nvoid main(){vec2 x=uv*vec2(640.,452.5),g=x/1.25+.5;float h=cub(g),e=1.1;vec2 G=vec2(cub(g+vec2(e,0))-cub(g-vec2(e,0)),cub(g+vec2(0,e))-cub(g-vec2(0,e)))/(2.*e*1.25);\n float sl=length(G),m=smoothstep(.22,1.05,sl),H=h,cav=0.;float lam=7.6,a=.95*m;vec2 W=G;\n if(m>.004)for(int o=0;o<3;o++){vec2 d=normalize(vec2(-W.y,W.x)+1e-6);float f=6.2831/lam,cs=lam*1.15;vec2 p=x/cs,i=floor(p),t=p-i;t=t*t*(3.-2.*t);vec2 cs2=vec2(0);for(int k=0;k<4;k++){vec2 b=vec2(k&1,k>>1);float w=mix(1.-t.x,t.x,b.x)*mix(1.-t.y,t.y,b.y);float q=dot(x-(i+b)*cs,d)*f+h12(i+b+float(o)*17.)*6.2831;cs2+=w*vec2(cos(q),sin(q));}cs2/=length(cs2)+.25;H+=a*(cs2.x*.8-.3);cav+=cs2.x*m*(.5-float(o)*.13);W+=-cs2.y*d*f*a*.8;lam*=.5;a*=.52;}\n float r=smoothstep(.75,1.35,sl);float st=h*.42+vn(x*.11)*3.+vn(x*.5)*.7;H+=r*(.8*(smoothstep(.2,.8,fract(st))-fract(st))+ .55*(vn(x*.9)-.5));\n float flat_=1.-smoothstep(.1,.6,sl);H+=flat_*((vn(x*.33)-.5)*.32+(vn(x*.95)-.5)*.10)*smoothstep(0.,.06,abs(h)+sl);\n o=vec4(H,cav,0,1);}`, St = `in vec2 uv;out vec4 o;uniform sampler2D tF1;void main(){ivec2 c=ivec2(gl_FragCoord.xy),M=textureSize(tF1,0)-1;vec4 a=texelFetch(tF1,c,0);float s=640./float(M.x+1);\n float l=texelFetch(tF1,max(c-ivec2(1,0),ivec2(0)),0).r,r=texelFetch(tF1,min(c+ivec2(1,0),M),0).r,b=texelFetch(tF1,max(c-ivec2(0,1),ivec2(0)),0).r,t=texelFetch(tF1,min(c+ivec2(0,1),M),0).r;vec3 n=normalize(vec3((l-r)/(2.*s),1.,(b-t)/(2.*s)));o=vec4(a.r,n.x,n.z,a.g);}`, Bt = `in vec2 uv;out vec4 o;uniform sampler2D tH;uniform vec3 uSun;uniform float uR;void main(){vec2 x=uv*vec2(640.,452.5);float h=TH(uv)*uR+.25;vec2 d=normalize(uSun.xz);float k=uSun.y/length(uSun.xz),v=1.;float t=1.6;\n for(int i=0;i<34;i++){vec2 q=x+d*t;if(q.x<0.||q.y<0.||q.x>640.||q.y>452.5)break;float g=TH(q/vec2(640.,452.5))*uR;v=min(v,(h+k*t-g)*7./(t+3.)+.5);if(v<0.)break;t*=1.13;t+=.9;}\n float oc=0.;for(int a=0;a<8;a++){float th=float(a)*.7854+.3;vec2 q=vec2(cos(th),sin(th));float m=0.;for(int s=1;s<=5;s++){float r=float(s*s)*2.;m=max(m,(TH((x+q*r)/vec2(640.,452.5))*uR-h)/r);}oc+=m/sqrt(1.+m*m);}\n o=vec4(clamp(v,0.,1.),1.-oc/8.,0,1);}`, We = `\nvec3 paperBase(vec2 x){float f=nz(x*1.7).r*.5+nz(x*vec2(.35,4.1)+9.).g*.25+nz(x*vec2(3.7,.4)+5.).b*.25,g=nz(x*.09).r;return vec3(.800,.772,.700)*(.93+.10*f+.05*(g-.5));}\nfloat tooth(vec2 x){return nz(x*2.3).g*.6+nz(x*5.1+3.).b*.4;}\nfloat hatch(vec2 x,vec2 d,float w){float q=dot(x,d)/w+.9*(n1(x*.06)-.5);float l=abs(fract(q)-.5)*2.;return l*(.75+.5*nz(vec2(floor(q)*7.3,dot(x,vec2(-d.y,d.x))*.13)).r);}`, ut = Z + "invariant gl_Position;layout(location=0)in vec2 a;uniform vec4 uTile;uniform sampler2D tN;out vec3 vP;void main(){vec2 x=min(uTile.xy+a*uTile.zw,PG);float h=textureLod(tN,x/PG,0.).r;float e=min(min(x.x,x.y),min(PG.x-x.x,PG.y-x.y));vP=vec3(x.x,h*uR*smoothstep(0.,2.5,e),x.y);gl_Position=uVP*vec4(vP,1.);}", At = Z + We + `in vec3 vP;out vec4 o;uniform sampler2D tN,tS,tE,tF,tW,tI,tGa,tGn,tRa,tRn;uniform vec4 uTip;\nvec4 rk(vec2 a){return texture(tRa,a);}\nvoid main(){vec2 x=vP.xz,u=x/PG;vec4 N=texture(tN,u);vec3 n=vec3(N.g,0.,N.b);n.y=sqrt(max(.02,1.-dot(n,n)));float h=N.r,cav=N.a,tn=sqrt(max(0.,1.-n.y*n.y))/n.y;vec2 S=texture(tS,u).rg;float er=smoothstep(.35,.6,texture(tE,u).r+.18*(nz(x*.55).g-.5));vec4 F=texture(tF,u),Wt=texture(tW,u);float D=distance(uEye,vP);\n float ed=min(min(x.x,x.y),min(PG.x-x.x,PG.y-x.y));float pw=max(er,smoothstep(13.,6.,ed+9.*(n1(x*.13)-.5)+3.*(nz(x*.7).g-.5)));vec3 V=normalize(uEye-vP),col=vec3(0);\n vec3 g=normalize(vec3(n.x*uR,n.y,n.z*uR));float cs=cloudSh(x);float sh=min(S.r,shad(vP+g*.25,.0006));vec3 lamp=vec3(1.,.52,.17)*F.b*F.b*.95*(.35+.65*n.y)*smoothstep(.25,.75,uNight+.15*(1.-uM));\n if(uM>.015){\n  float na=fbm2(x*.045),nb=n1(x*.31),far=smoothstep(40.,230.,D);bool stp=tn>.26||F.g>.02||h>24.,flt=tn<1.05;\n  vec3 g1=vec3(.3),ga=vec3(1.);vec2 gn=vec2(0);if(flt){g1=texture(tGa,x/9.).rgb;vec3 g2=texture(tGa,x.yx/37.+.3).rgb;ga=mix(g1,g2,.35+.5*far)/vec3(.330,.306,.110);if(D<260.)gn=mix(texture(tGn,x/9.).xy,texture(tGn,x.yx/37.+.3).xy,.3)*2.-1.;}\n  vec3 ra=vec3(.26),rock=vec3(.2),rn=n;vec3 rt=texture(tRa,x/6.3).rgb;if(stp){\n  vec3 bw=pow(abs(n),vec3(3.));bw*=step(vec3(.03),bw);bw/=bw.x+bw.y+bw.z;float rs=1./27.;float yy=vP.y/uR+3.5*(n1(x*.07)-.5)+(x.x*.10-x.y*.07);vec2 ux=vec2(x.y,yy)*rs,uz=vec2(x.x,yy)*rs+.37,uy=x*rs*1.4;vec3 rb=vec3(0);ra=vec3(0);vec3 rd=vec3(0);\n  if(bw.x>0.){ra+=rk(ux).rgb*bw.x;rb+=rk(ux*.27+.2).rgb*bw.x;vec2 q=texture(tRn,ux).xy*2.-1.;rd+=vec3(0.,q.y,q.x)*bw.x;}\n  if(bw.z>0.){ra+=rk(uz).rgb*bw.z;rb+=rk(uz*.27).rgb*bw.z;vec2 q=texture(tRn,uz).xy*2.-1.;rd+=vec3(q.x,q.y,0.)*bw.z;}\n  if(bw.y>0.){ra+=rk(uy).rgb*bw.y;rb+=rk(uy*.27).rgb*bw.y;vec2 q=texture(tRn,uy).xy*2.-1.;rd+=vec3(q.x,0.,q.y)*bw.y;}\n  rn=normalize(n+rd*1.15);\n  rock=mix(ra,rb,.45)/vec3(.262,.258,.246);rock*=mix(vec3(.200,.188,.172),vec3(.262,.212,.160),smoothstep(.35,.7,n1(vec2(h*.55+3.*na,x.x*.02+x.y*.013))));rock*=.78+.32*smoothstep(-.6,.5,cav);}\n  vec3 sc=rt/vec3(.262,.258,.246)*vec3(.235,.220,.196)*(.7+.6*nz(x*1.9).g);\n  vec3 grs=ga*grassTint(x);grs=mix(grs,grs*vec3(1.25,1.02,.72),smoothstep(18.,52.,h));\n  float v=(nb-.5)*.34+(na-.5)*.5-cav*.16+(dot(ra,vec3(.33))-.27)*.9;float rW=smoothstep(.62,.88,tn+v*.55),sW=smoothstep(.40,.60,tn+v*.7)*smoothstep(3.,16.,abs(h));float alp=smoothstep(40.,64.,h+30.*(na-.5));sW=max(sW,alp*.85);\n  vec3 c=mix(grs,sc,sW);vec3 nn=normalize(vec3(n.x+gn.x*.55,n.y,n.z+gn.y*.55));c=mix(c,vec3(.050,.038,.022)*(.6+.8*g1.g),.78*F.r);c=mix(c,rock,rW);nn=normalize(mix(nn,rn,max(rW,sW*.6)));\n  float snow=smoothstep(60.,72.,h+22.*(na-.5)+7.*(nb-.5)-cav*9.)*smoothstep(1.95,1.05,tn+(nb-.5)*.7+cav*.35);c=mix(c,vec3(.74,.77,.82),snow);nn=normalize(mix(nn,n,snow*.75));\n  float dry=smoothstep(-3.5,-7.,h+4.*(na-.5))*(1.-rW)*smoothstep(.62,.35,tn);c=mix(c,mix(vec3(.340,.285,.205),vec3(.250,.215,.165),smoothstep(.4,.65,na))*(.55+.75*dot(rt,vec3(1.25)))*(.85+.3*nz(x*1.3).g),dry);nn=normalize(mix(nn,n+vec3(nz(x*.9).r-.5,0.,nz(x*.9).g-.5)*.35,dry));\n  float shore=smoothstep(.0,.03,texture(tW,u).b)*(1.-rW);c=mix(c,vec3(.175,.150,.105)*(.7+.6*nz(x*2.).g),shore*.55);float wet=smoothstep(.02,.35,Wt.r);c*=1.-.5*wet;\n  float fr=F.g;c=mix(c,vec3(.085,.080,.078)*(.55+.9*dot(ra,vec3(1.3))),smoothstep(.08,.75,fr+(nb-.5)*.3)*(1.-snow)*.86);\n  float tip=distance(vP,uTip.xyz);c*=1.-uTip.w*.75*smoothstep(7.5,1.5,tip);\n  vec3 pc=paperBase(x)*mix(1.,.80+.2*tooth(x*.8),.5);vec4 ik=texture(tI,u);pc*=1.-.30*ik.r-er*.10*nz(x*vec2(.09,.5)).r;c=mix(c,pc,pw);nn=normalize(mix(nn,n+vec3(nz(x*2.1).g-.5,0.,nz(x*2.7).b-.5)*.16,pw));\n  if(D<70.){float gr=nz(x*vec2(9.,1.1)).r*.5+nz(x*vec2(1.2,8.)).g*.5;c*=1.+.22*(gr-.5)*(1.-smoothstep(20.,70.,D));}  // a little paper grain\n  float nl=max(0.,dot(nn,uSun)),ao=S.g*S.g;ao*=1.-.45*F.r;float wrap=.12*max(0.,dot(n,uSun)+.3);vec3 L=uSunC*(nl+wrap*.4)*sh*cs+uSkyC*ao*(.62+.38*nn.y)+uGndC*(1.-nn.y*.6)*ao;\n  L+=lamp*(1.-pw*.3);vec3 Hv=normalize(uSun+V);float sp=pow(max(0.,dot(nn,Hv)),36.)*(.10*rW+.16*fr+.5*wet+.18*snow);col=c*L+uSunC*sp*sh*cs*.16;col=aerial(col,vP);\n }\n if(uM<.985){\n  vec3 p=paperBase(x);float to=tooth(x),sd=sat(.5-dot(g.xz,normalize(uSun.xz))*1.5),st=smoothstep(.34,1.1,tn)*(1.-pw);float l1=hatch(x,vec2(.80,.60),2.7),l2=hatch(x,vec2(-.36,.93),2.5);float k=st*(.50+.60*sd);float edg=smoothstep(.95,1.5,tn)*(1.-pw);float ink=smoothstep(1.18-k*.95,1.48-k*.8,l1+to*.45)*(.55+.35*sd)+smoothstep(1.48-k*.95,1.75-k*.8,l2+to*.4)*.65*sd+edg*.55*smoothstep(.25,.6,to+.2);\n  vec4 ik=texture(tI,u);float gr=sat(ink*.40+ik.r*(1.-er*.86)*1.10+F.g*.12+er*.05*nz(x*vec2(.12,.6)).r);p=mix(p,vec3(.115,.115,.125),gr*.94);\n  float wd=smoothstep(.10,.55,Wt.r)*(1.-pw),wl=hatch(x+vec2(0.,uT*.6),vec2(.12,.99),2.9);float bl=max(wd*(.42+.45*smoothstep(.75-.25*sat(Wt.r*.08),1.35,wl+to*.5)),ik.g*(1.-er)*.8);p=mix(p,vec3(.055,.215,.560),bl*.88);\n  float gn=max(ik.b*(1.-er)*.72,F.r*.36*smoothstep(.55,1.1,hatch(x,vec2(.6,-.8),2.2)+to*.5));p=mix(p,vec3(.075,.255,.075),sat(gn)*.86);p=mix(p,vec3(.90,.60,.035),ik.a*(1.-er)*.85);\n  float dl=.30+.70*max(0.,dot(normalize(g+vec3(nz(x*1.9).r-.5,0.,nz(x*2.3).g-.5)*.05),uSun))/uSun.y*.92;vec2 q=(x-vec2(300.,205.))/vec2(560.,470.);float pool=exp(-dot(q,q)*.42);vec3 L=uSunC*dl*mix(.42,1.,sh)*pool*.94+uSkyC*.62*S.g;L=mix(L,L*vec3(.20,.23,.34),uNight*.86);L+=lamp*.95;col=mix(p*L,col,smoothstep(.02,.62,uM));\n }\n o=vec4(col,1.);}`, Ht = "in vec3 vP;out vec4 o;void main(){o=vec4(0);}", It = Z + "layout(location=0)in vec2 a;out vec3 vP;uniform float uDY;void main(){vP=vec3(320.+a.x*5200.,uDY,226.+a.y*5200.);gl_Position=uVP*vec4(vP,1.);}", Jt = `\nvec3 wood(vec2 x){float pl=floor(x.y/265.+.32);vec2 q=x+vec2(pl*733.,pl*31.);float w=fbm2(q*vec2(.0045,.03))*2.;float ring=q.y*.11+w*5.5+n1(q*vec2(.002,.014))*7.;float g=.5+.5*sin(ring*2.2);g=pow(g,2.2);float fine=nz(q*vec2(.05,1.9)).r,pore=smoothstep(.66,.80,nz(q*vec2(.10,2.7)+5.).g);vec3 c=mix(vec3(.270,.138,.062),vec3(.150,.066,.028),g*.75);c*=.78+.42*fine;c*=1.-.45*pore;c*=.86+.28*h12(vec2(pl,3.));float j=abs(fract(x.y/265.+.32)-.5);c*=mix(.25,1.,smoothstep(.4995,.4965,j));return c;}`, gt = Z + Jt + `in vec3 vP;out vec4 o;void main(){vec2 x=vP.xz;if(x.x>.2&&x.y>.2&&x.x<PG.x-.2&&x.y<PG.y-.2)discard;vec3 c=wood(x);\n vec2 d=max(max(-x,x-PG),0.);float dd=length(d);vec2 q=(x-vec2(300.,205.))/vec2(560.,470.);float pool=exp(-dot(q,q)*.42)+.012;vec3 n=normalize(vec3(nz(x*vec2(.05,1.9)).r-.5,14.,nz(x*vec2(.1,2.7)).g-.5));vec3 V=normalize(uEye-vP),H=normalize(V+uSun);\n vec2 sd=x+normalize(uSun.xz)*3.5;vec2 e=max(max(-sd,sd-PG),0.);float ps=smoothstep(0.,6.5,length(e));float sh=shad(vP,.0006)*mix(.30,1.,ps);float sp=pow(max(0.,dot(n,H)),70.)*.16;\n vec3 L=mix(uSunC*uSun.y*1.1*pool*sh+uSkyC*.5*mix(.35,1.,smoothstep(0.,9.,dd))*(pool*.8+.2),uSunC*uSun.y*sh+uSkyC,uM);L=mix(L,L*vec3(.20,.23,.34),uNight*.86*(1.-uM));vec3 col=c*L+uSunC*sp*sh*mix(pool,1.,uM);if(dd<2.2)col=mix(vec3(.62,.59,.52)*L*.7,col,smoothstep(1.6,2.2,dd+.3*nz(x*.6).r));o=vec4(aerial(col,vP),1.);}`, xt = Z + "layout(location=0)in vec2 a;uniform vec4 uTile;uniform sampler2D tW,tN;out vec3 vP;void main(){vec2 x=min(uTile.xy+a*uTile.zw,PG);vec2 u=x/PG;vec4 w=textureLod(tW,u,0.);vP=vec3(x.x,(w.a)*uR+.04,x.y);if(w.r<.004&&w.b<.004)vP.y-=3.;gl_Position=uVP*vec4(vP,1.);}", Ft = Z + `in vec3 vP;out vec4 o;uniform sampler2D tW,tN,tF,tS,tE;\nvec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(uFogC*1.02,vec3(.150,.300,.620)*(1.-.93*uNight),1.-exp(-y*3.2));float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,6.)*.05+pow(s,220.)*1.2);}\nvoid main(){vec2 x=vP.xz,u=x/PG;vec4 w=texture(tW,u);float g=texture(tN,u).r,dp=vP.y/uR-g;if(dp<.02)discard;vec2 v=texture(tW,u).gb*vec2(1.,0.);vec4 q0=w;vec2 vel=vec2(q0.g,texture(tE,u).g);\n float sp=length(vel);float ph=uT*.75,a=fract(ph),b=fract(ph+.5);vec2 f=vel*.10;vec2 p1=x*.55-f*a*5.,p2=x*.55+17.-f*b*5.;float wa=abs(a-.5)*2.;vec3 N1=nz(p1+uT*vec2(.35,.2)).rgb-.5,N2=nz(p2-uT*vec2(.2,.35)).gbr-.5,N3=nz(x*1.7+uT*vec2(-.7,.5)-vel*uT*.02).rgb-.5;vec2 rp=mix(N1.xy,N2.xy,wa)*.75+N3.xy*.45;float D=distance(uEye,vP);float am=(.10+min(sp*.020,.32))*mix(1.,.35,smoothstep(60.,400.,D));vec3 n=normalize(vec3(rp.x*am,1.,rp.y*am));\n vec3 V=normalize(uEye-vP),R=reflect(-V,n);R.y=abs(R.y);float fr=.02+.98*pow(1.-max(0.,dot(n,V)),5.);vec3 rf=sky(R);\n float t=2.;for(int i=0;i<14;i++){vec3 q=vP+R*t;if(q.x<1.||q.z<1.||q.x>PG.x-1.||q.z>PG.y-1.)break;float hh=texture(tN,q.xz/PG).r*uR;if(q.y<hh){vec4 M=texture(tN,q.xz/PG);float s2=texture(tS,q.xz/PG).r;vec3 lc=mix(grassTint(q.xz),vec3(.20,.185,.165),smoothstep(.3,.5,length(M.gb)));lc=mix(lc,vec3(.03,.045,.02),texture(tF,q.xz/PG).r*.8);rf=aerial(lc*(uSunC*s2*.6+uSkyC),q);break;}t*=1.42;}\n float sh=min(texture(tS,u).r,shad(vP,.0008))*cloudSh(x);vec3 L=uSunC*uSun.y*sh+uSkyC;vec3 ab=exp(-dp*vec3(.42,.155,.115)*1.15);vec3 body=vec3(.018,.066,.070)*L*(1.-ab)+vec3(.0);float al=1.-ab.g*.96;al=max(al*smoothstep(.02,.25,dp),fr);\n float fo=smoothstep(3.2,12.,sp)*smoothstep(.45,.72,mix(nz(p1*2.1).g,nz(p2*2.1).g,wa)+.18*smoothstep(6.,20.,sp))+smoothstep(.55,.06,dp)*smoothstep(.6,3.,sp)*.45;fo=sat(fo);\n vec3 H=normalize(uSun+V);vec3 col=body/max(al,.05)*(1.-fr)+rf*fr/max(al,.05);col+=uSunC*sh*(pow(max(0.,dot(n,H)),420.)*5.);col=mix(col,vec3(.70,.74,.76)*L*.55,fo);al=max(al,fo*.92);float er=smoothstep(.3,.6,texture(tE,u).r);\n col+=vec3(1.,.55,.2)*texture(tF,u).b*.35*smoothstep(.3,.8,uNight);o=vec4(aerial(col,vP),al*smoothstep(.25,.7,uM)*(1.-er));}`, ze = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;layout(location=4)in vec3 aC;\n#ifdef INST\nlayout(location=5)in vec4 iA;layout(location=6)in vec4 iB;\n#endif\nuniform mat4 uMod;uniform vec4 uAn;uniform float uLie;out vec3 vP,vN,vC,vL;out vec2 vU;flat out float vM;out float vG;\nuniform float uLen;void main(){vec3 p=aP,n=aN;\n#ifdef PEN\n if(p.y>49.)p.y=49.+(p.y-49.)*uLen;\n#endif\n vL=p;vG=1.;\n#ifdef WALK\n float ph=uAn.x,am=uAn.y;float t=aU.x;if(t>5.){float a=0.,py=1.3;if(t<15.){a=sin(ph)*.72*am;}else if(t<25.){a=-sin(ph)*.72*am;}else if(t<35.){a=-sin(ph)*.6*am;py=2.05;}else if(t<45.){a=sin(ph)*.6*am;py=2.05;}\n  if(t<45.){float c=cos(a),s=sin(a),y=p.y-py;p=vec3(p.x,py+y*c-p.z*s,y*s+p.z*c);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);if(t<25.&&p.y<.02)p.y=.02;}\n  else if(t<55.){float d=max(0.,-p.z-.22);float w=uAn.w;p.y+=-d*(.95-.75*w)+sin(uT*(5.+4.*w)-d*3.2)*.16*d*(.35+w);p.x+=sin(uT*(3.7+2.*w)-d*2.1)*.24*d;p.z+=d*(1.-w)*.45;}\n  else{float a2=uAn.z;float c=cos(a2),s=sin(a2),y=p.y-2.35;p=vec3(p.x,2.35+y*c+p.z*s,-y*s+p.z*c);}}\n p.y+=abs(cos(ph))*.09*am;\n#endif\n#ifdef WING\n float fl=sin(uT*iB.y+iB.z*6.)*(.75);p.y+=abs(p.x)*fl*step(.1,abs(p.x));p.xz=mat2(cos(iB.x),-sin(iB.x),sin(iB.x),cos(iB.x))*p.xz;p=p*iA.w+iA.xyz;vP=p;vN=vec3(0,1,0);\n#elif defined(INST)\n float c=cos(iB.x),s=sin(iB.x);mat2 r=mat2(c,-s,s,c);\n#ifdef SPIN\n float a3=iB.z,c3=cos(a3),s3=sin(a3);p.yz=mat2(c3,s3,-s3,c3)*p.yz;n.yz=mat2(c3,s3,-s3,c3)*n.yz;\n#endif\n p.xz=r*p.xz;n.xz=r*n.xz;p=p*iA.w*vec3(1.,iB.w,1.);\n if(uLie>.01){float c4=cos(uLie),s4=sin(uLie);p.yz=mat2(c4,-s4,s4,c4)*p.yz;n.yz=mat2(c4,-s4,s4,c4)*n.yz;p.y+=uLie*.8;}\n p+=iA.xyz;vP=p;vN=n;vG=iB.y;\n#else\n vP=(uMod*vec4(p,1.)).xyz;vN=mat3(uMod)*n;\n#endif\n vU=aU;vM=aM;vC=aC;gl_Position=uVP*vec4(vP,1.);}`, hU = c => c + Z + ze, MU = Z + Jt + `in vec3 vP,vN,vC,vL;in vec2 vU;flat in float vM;in float vG;out vec4 o;uniform vec3 uPc,uLead;uniform float uLen,uGlow,uLocal;uniform sampler2D tF,tS;\nvoid main(){vec3 n=normalize(vN),V=normalize(uEye-vP),c=vC,em=vec3(0);if(!gl_FrontFacing&&vM>9.5)n=-n;float gl=.0,pw=30.,D=distance(uEye,vP);\n if(vM<1.5){c*=.86+.28*nz(vL.xy*7.+vL.zx*5.).r;}\n else if(vM<2.5){float b=n1(vec2(vL.x*2.+vL.z*2.,vL.y*9.));c*=.7+.6*b;}\n else if(vM<3.5){vec2 q=vU*vec2(1.7,2.2);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);c*=.62+.65*h12(floor(q)+r*3.1);c*=smoothstep(0.,.16,f.y)*.55+.45;c*=smoothstep(0.,.07,min(f.x,1.-f.x))*.3+.7;c=mix(c,vec3(.09,.12,.04),.45*smoothstep(.55,.75,n1(vP.xz*.8+vP.y)));}\n else if(vM<4.5){c*=.72+.5*fbm2(vL.xy*1.7+vL.zy*1.3+vP.x*.01);}\n else if(vM<5.5){float g=uGlow;vec2 q=vL.xy;em=vec3(1.,.44,.10)*(g*(3.0+.5*sin(uT*7.+vP.x)*sin(uT*4.3))+.35);c=vec3(.03);gl=.4;}\n else if(vM<7.5){float s=nz(vL.xz*.9).r;c*=.90+.16*s;float low=smoothstep(16.,0.,vL.y);c=mix(c,vec3(.23,.22,.23),low*.55*smoothstep(.3,.7,fbm2(vL.xz*.22+vL.y*.1)));c=mix(c,c*vec3(1.05,.86,.84),.5*n1(vL.xy*.12));gl=.03;pw=12.;}\n else if(vM<8.5){gl=.35;pw=40.;}\n else if(vM<9.5){ // the pencil: graphite, cedar, lacquer\n  float y=vL.y,r=length(vL.xz),a=atan(vL.z,vL.x);vec2 q=vec2(a*9.,y);float sec=1.0472,am=abs(mod(a,sec)-sec*.5)/(sec*.5);float sc=30.5+4.6*(am*am)*1.25+.9*(nz(vec2(a*18.,3.)).r-.5);float wd=n1(vec2(a*30.,y*.10))*.5+nz(vec2(a*80.,y*.22)).g*.5;\n  vec3 ced=mix(vec3(.62,.40,.22),vec3(.40,.215,.105),smoothstep(.3,.75,wd));ced*=.9+.2*nz(vec2(a*30.,y*1.7)).b;ced=mix(ced,ced*.55+uLead*.1,smoothstep(14.,7.5,y)*.55);\n  vec3 ld=uLead*(.7+.7*nz(vec2(a*7.,y*2.6)).r);vec3 pt=uPc*(.93+.12*nz(vL.xy*.6+vL.z).r);float ew=smoothstep(.82,1.,am)*smoothstep(.45,.8,fbm2(vec2(y*.09,a*7.)))*step(sc,y);float sct=smoothstep(.70,.73,nz(vec2(a*22.,y*.05+2.)).r)*smoothstep(.45,.6,n1(vec2(a*4.,y*.03)));\n  pt=mix(pt,ced*.9,max(ew*.85,sct*.25));float gd=0.;{float fy=(y-118.)/9.5;float fa=(a-2.10)*9.6/9.5;if(fy>-.2&&fy<4.2&&abs(fa)<.55){vec2 z=vec2(fy,-fa);float k=0.;vec2 e=z-vec2(.5,0.);float sH=max(step(abs(abs(z.x-.42)-.34),.09)*step(abs(z.y),.42),step(abs(z.y),.08)*step(abs(z.x-.42),.34));vec2 b=z-vec2(1.35,0.);float sB=max(step(abs(b.x),.09)*step(abs(b.y),.42),max(step(abs(length((b-vec2(.16,.2))*vec2(1.,1.))-.2),.075)*step(0.,b.x),step(abs(length((b-vec2(.16,-.21))*vec2(1.,1.))-.215),.075)*step(0.,b.x)));gd=max(sH,sB);}}\n  gd=max(gd,step(abs(y-104.),.8)+step(abs(y-101.),.35));pt=mix(pt,vec3(.62,.42,.13),sat(gd)*.9*(1.-ew));\n  float le=7.4+.6*(nz(vec2(a*6.,1.)).r-.5);if(y>9000.||vU.y>5000.){c=mix(ld,ced,smoothstep(1.6,1.75,r));gl=.05;}else if(y<le){c=ld;gl=.5;pw=22.;}else if(y<sc){c=ced*mix(.55,1.,smoothstep(le,le+.35,y));gl=.05;pw=12.;}else{c=pt*mix(.45,1.,smoothstep(sc,sc+.7,y));gl=.34*(1.-ew);pw=120.;}\n }\n else{c=mix(vec3(.70,.47,.27),vec3(.86,.66,.42),nz(vec2(vU.x*1.4,vU.y*9.)).r);if(vU.y>.88)c=uPc;gl=.04;}\n float nl=dot(n,uSun);float tr=vM>9.5?.45*max(0.,-nl):0.;float sh=shad(vP+n*(.10+uLocal*.0),.0009);float cs=mix(cloudSh(vP.xz-uSun.xz/uSun.y*vP.y),1.,smoothstep(90.,170.,vP.y));vec3 L=uSunC*(max(0.,nl)*sh+tr)*cs+uSkyC*(.55+.45*n.y)+uGndC*(.5-.5*n.y);\n vec2 fu=vP.xz/PG;if(fu.x>0.&&fu.y>0.&&fu.x<1.&&fu.y<1.){float l=texture(tF,fu).b;L+=vec3(1.,.50,.16)*l*l*.46*smoothstep(.25,.75,uNight)*smoothstep(26.,5.,vP.y-texture(tF,fu).g*0.);if(uLocal>.5)L-=uSunC*max(0.,nl)*sh*cs*(1.-texture(tS,fu).r)*.95;}\n vec3 H=normalize(uSun+V);float fr=.04+.96*pow(1.-max(0.,dot(n,V)),5.);vec3 col=c*L+gl*(uSunC*sh*pow(max(0.,dot(n,H)),pw)*(pw+8.)*.035*cs+fr*uSkyC*.9)+em;\n vec2 dq=(vP.xz-vec2(300.,205.))/vec2(560.,470.);col*=mix(mix(exp(-dot(dq,dq)*.42)*.95+.03,1.,uM),1.,step(.5,uLocal)*0.);col*=mix(1.,mix(1.,.24,uNight*.86),1.-uM);o=vec4(aerial(col,vP),1.);}`, xU = "out vec4 o;void main(){o=vec4(1);}", pt = c => c + Z + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;layout(location=4)in vec3 aC;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;uniform vec4 uWind;uniform vec3 uRight,uUpv;out vec3 vP,vN,vC;out vec2 vU;flat out float vM,vK;out float vA;\nvoid main(){float g=iB.y,c=cos(iB.x),s=sin(iB.x);vec3 p=aP,n=aN;\n#ifdef FAR\n float w=.5;vec3 fw=normalize(vec3(uEye.x-iA.x,0.,uEye.z-iA.z)),rt=vec3(fw.z,0.,-fw.x);vec3 q;if(aM<.5){q=rt*aP.x*w+vec3(0,aP.y,0);}else{float td=smoothstep(.25,.6,(uEye.y-iA.y)/distance(uEye,iA.xyz));q=vec3(aP.x*.34*td,.36*td,aP.z*.34*td);}\n float dk=1.-smoothstep(.10,.42,uM);vec3 qd=uRight*aP.x*.95+uUpv*aP.y*1.55;if(aM<.5)q=mix(q,qd,dk);else q*=1.-dk;n=normalize(rt*aP.x*1.2+vec3(0,.75,0)+fw*.65);p=q*8.6;\n vK=floor(iB.z*3.999);vU=aU;vM=iB.w+aM*2.;vA=dk;vC=vec3(1);\n#else\n p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;p*=8.6;vU=aU;vM=aM;vK=0.;vA=0.;vC=aC;\n#endif\n float sc=iA.w*g;p*=sc;float y=p.y*.12;float ws=uWind.z;p.xz+=uWind.xy*y*y*(ws*.75+ws*.55*sin(uT*2.6+iA.x*.09+iA.z*.05)+.02*sin(uT*1.7+iA.x))*(1.-vA);p.xz+=sin(uT*(3.+ws*5.)+aP.yx*9.+iA.xz)*.035*y*(.6+2.5*ws)*(1.-vA);\n vP=p+iA.xyz;vN=n;gl_Position=uVP*vec4(vP,1.);}`, vt = Z + `in vec3 vP,vN,vC;in vec2 vU;flat in float vM,vK;in float vA;out vec4 o;uniform sampler2D tT,tB,tD,tF,tS;uniform float uDep,uFar;\nvoid main(){vec4 t;vec3 n=normalize(vN);float bark=0.;if(uFar>.5){vec2 a=vec2((vK+clamp(vU.x,.004,.996))*.25,(mod(vM,2.)+clamp(vU.y,.004,.996))*.5);if(vM>1.5){t=texture(tB,vec2(a.x,(mod(vM,2.)+.25)*.5));vec2 q=vU*2.-1.;float r=length(q)+.35*(nz(vP.xz*1.3).r-.5);t=vec4(texture(tB,vec2((vK+.5+q.x*.18)*.25,(mod(vM,2.)+.35+q.y*.16)*.5)).rgb,step(r,.80));n=normalize(vec3(q.x*.6,1.,q.y*.6));}else{t=texture(tB,a);if(vA>.001){vec4 d=texture(tD,vec2((vK+vU.x)*.25,(mod(vM,2.)+vU.y)*.5));t=mix(t,d,smoothstep(.3,.7,vA));}}}\n else if(vM<.5){t=vec4(vec3(.105,.078,.055)*(.6+.8*nz(vec2(vU.x*22.,vP.y*3.)).r),1.);bark=1.;}else{t=texture(tT,vU);t.rgb*=vC;}\n if(uDep>.5){if(t.a<.42)discard;o=vec4(1);return;}\n float al=t.a;if(uFar<.5&&vM>.5){vec2 dx=fwidth(vU)*512.;al*=1.+max(0.,.5*log2(max(dot(dx,dx),1.)))*.28;}if(uFar>.5&&vA<.6&&vU.y<.34)al*=1.9;al=sat((al-.45)/max(fwidth(al),.12)+.5);if(al<.06)discard;\n if(vA>.6){vec2 q=(vP.xz-vec2(300.,205.))/vec2(560.,470.);vec3 L=uSunC*uSun.y*exp(-dot(q,q)*.42)+uSkyC*.5;L=mix(L,L*vec3(.20,.23,.34),uNight*.86);o=vec4(t.rgb*L,al*.93);return;}\n float hv=h12(floor(vP.xz*.0)+vK)*.0+n1(vP.xz*.07)*.5+.72;vec3 V=normalize(uEye-vP);vec2 u=vP.xz/PG;float sh=min(shad(vP+uSun*.9,.0011),texture(tS,u).r*.85+.15)*cloudSh(vP.xz);float nl=dot(n,uSun),df=sat(nl*.75+.25),bk=pow(max(0.,dot(-V,uSun)),3.)*.55+.12;vec3 c=t.rgb*hv;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.80)*vec3(.88,.80,.80);\n vec3 L=uSunC*(df*df*1.25+bk*(1.-bark))*sh+uSkyC*(.42+.40*n.y)+uGndC*.35;float l=texture(tF,u).b;L+=vec3(1.,.50,.16)*l*l*.5*smoothstep(.25,.75,uNight)*smoothstep(24.,4.,vP.y);o=vec4(aerial(c*L,vP),al);}`, Ct = Z + `uniform sampler2D tN,tF,tW,tE,tS;uniform vec4 uG;uniform vec4 uWind;out vec3 vC,vP;out float vT,vS;\nvoid main(){int k=gl_InstanceID,n=int(uG.w);vec2 c=floor(uG.xy/uG.z)+vec2(k%n-n/2,k/n-n/2);float r1=h12(c),r2=h12(c+71.3),r3=h12(c+13.7);vec2 x=(c+vec2(r1,r2))*uG.z;vec2 u=x/PG;vec4 N=textureLod(tN,u,0.);float ny=sqrt(max(.02,1.-dot(N.gb,N.gb))),tn=sqrt(1.-ny*ny)/ny;vec4 F=textureLod(tF,u,0.);float w=textureLod(tW,u,0.).r,er=textureLod(tE,u,0.).r;\n float ed=min(min(x.x,x.y),min(PG.x-x.x,PG.y-x.y));vec2 cc=(uG.xy);float dd=length(x-cc)/(uG.z*uG.w*.5);float dens=smoothstep(.60,.40,tn+.3*(n1(x*.31)-.5))*step(w,.05)*step(er,.3)*smoothstep(10.,15.,ed+9.*(n1(x*.13)-.5))*(1.-F.r*.9)*(1.-smoothstep(.05,.4,F.g))*smoothstep(44.,30.,N.r)*smoothstep(-6.,-3.5,N.r)*smoothstep(1.,.72,dd+.25*(r3-.5));\n float tall=n1(x*.12+9.);float h=(.42+.75*r3*r3+.75*smoothstep(.5,.75,tall))*sqrt(dens)*smoothstep(.62,.86,uM);int b=gl_VertexID/3,q=gl_VertexID%3;float a=(float(b)+r1)*2.4+r2*6.;vec2 d=vec2(cos(a),sin(a));float bl=float(b)*.17+r2*.2;vec3 p=vec3(x.x,N.r*uR-.05,x.y);p.xz+=d*(.10+.34*fract(bl*7.));vec2 sd=vec2(-d.y,d.x);\n if(q<2){p.xz+=sd*(q==0?-.040:.040)*(1.+1.2*smoothstep(20.,80.,distance(uEye,p)));vT=0.;}else{float hh=h*(.65+.5*fract(bl*13.));float g=.10*sin(uT*1.9+x.x*.15+x.y*.1)+.05*sin(uT*4.7+x.x)+uWind.z*(1.1+.5*sin(uT*7.+x.x*.35+x.y*.2));p.xz+=d*hh*.42+(uWind.z>.1?uWind.xy:vec2(.8,.5))*g*hh;p.y+=hh*(1.-.35*min(1.,uWind.z));vT=1.;}\n if(dens<.03||uM<.63)p=vec3(0.,-9999.,0.);vP=p;vS=min(shad(vec3(x.x,p.y+.3,x.y),.0008),textureLod(tS,u,0.).r)*cloudSh(x);\n vec3 t=grassTint(x)*vec3(1.22,1.24,1.10);t=mix(t,vec3(.36,.29,.13),.75*smoothstep(.55,.9,r2)*smoothstep(.42,.66,tall));t*=.72+.56*r1;float l=F.b;vC=t*(mix(.42,1.25,vT)*(uSunC*(.50+.35*vT)*vS+uSkyC*.8)+vec3(1.,.52,.17)*l*l*.60*smoothstep(.25,.75,uNight));gl_Position=uVP*vec4(p,1.);}`, yt = Z + "in vec3 vC,vP;in float vT,vS;out vec4 o;void main(){vec3 V=normalize(vP-uEye);float bk=pow(max(0.,dot(V,uSun)),4.);vec3 c=vC*(1.+bk*vT*1.4*vS);o=vec4(aerial(c,vP),1.);}", kt = Z + `in vec2 uv;out vec4 o;uniform mat4 uIVP;void main(){gl_FragDepth=1.;vec4 a=uIVP*vec4(uv*2.-1.,.9,1.);vec3 d=normalize(a.xyz/a.w-uEye);float y=d.y;vec3 zen=mix(vec3(.085,.215,.560),vec3(.004,.007,.020),uNight);vec3 c=mix(fogc(d),zen,1.-exp(-max(0.,y+.01)*2.6));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,5.)*.035+pow(s,40.)*.10);\n // the sun is a lamp: a round bulb in the mouth of a wide shade\n vec3 r=normalize(cross(vec3(0,1,0),uSun)),t=cross(uSun,r);vec2 q=vec2(dot(d,r),dot(d,t))/max(.01,dot(d,uSun));float l=length(q);if(dot(d,uSun)>0.){float bulb=smoothstep(.030,.027,l),rim=smoothstep(.098,.094,l)*smoothstep(.0,.03,l),ring=smoothstep(.0045,.0,abs(l-.0965));c=mix(c,c*.86+uSunC*.22*smoothstep(.1,.02,l),rim*(1.-uNight));c*=1.-.16*ring*(1.-uNight);c+=bulb*uSunC*9.*(1.-uNight);}\n float st=step(.9985,h12(floor(d.xz/(y+.35)*260.)))*uNight*smoothstep(.02,.3,y);c+=st*.5*vec3(.8,.9,1.);o=vec4(mix(vec3(.02,.013,.009),c,smoothstep(.0,.2,uM)),1.);}`, Qt = Z + "layout(location=0)in vec2 a;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;uniform vec3 uRight,uUpv;out vec2 q;out vec4 vB;out vec3 vP;void main(){q=a;vB=iB;float c=cos(iB.x),s=sin(iB.x);vec2 r=mat2(c,-s,s,c)*a;vP=iA.xyz+(uRight*r.x+uUpv*r.y)*iA.w;if(iB.w<.5)vP+=normalize(uEye-vP)*min(iA.w*.8,distance(uEye,vP)*.4);gl_Position=uVP*vec4(vP,1.);}", Nt = Z + `in vec2 q;in vec4 vB;in vec3 vP;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;float kind=vB.w;if(kind<.5){float n=fbm2(q*2.6+vB.x*13.+vP.xz*.03);float d=smoothstep(1.,.12,r+(.5-n)*1.5);float a=d*vB.y;vec3 N=normalize(vec3(q.x,.6+q.y,.4));vec3 c=vec3(.34,.315,.28)*(uSunC*(.34+.30*(q.y*.6+q.x*-.35))+uSkyC*.9);o=vec4(aerial(c,vP),a);}\n else if(kind<1.5){vec3 c=vec3(.80,.40,.12);o=vec4(c*vB.y*exp(-r*5.)*3.,exp(-r*4.)*vB.y*.35);}\n else{float a=smoothstep(1.,.0,abs(q.x))*smoothstep(1.,.25,abs(q.y)*7.);vec3 c=mix(vec3(.10,.12,.17),vec3(.50,.49,.44)*(uSunC*.4+uSkyC),uM);o=vec4(aerial(c,vP),a*vB.y);}}`, wt = Z + `in vec2 uv;out vec4 o;uniform mat4 uIVP;uniform sampler2D tDp;uniform sampler3D t3;uniform vec4 uHole,uHole2;uniform float uCov,uSteps,uJ;\nconst float Y0=152.,Y1=222.;\nfloat dens(vec3 p,bool hi){float y=(p.y-Y0)/(Y1-Y0);if(y<0.||y>1.)return 0.;vec3 w=vec3(uT*2.6,0.,uT*1.1);float b=texture(t3,(p+w)*vec3(.00205,.0030,.00205)).r;float cv=texture(t3,vec3((p.xz+w.xz)*.00061,.37)).g;float sh=smoothstep(0.,.16,y)*smoothstep(1.,.35,y);float d=b*.75+cv*.62-uCov;\n vec2 h=p.xz-uHole.xz-(p.y)*uHole2.xy;float r=length(h);d-=uHole.w*1.3*smoothstep(uHole.y*1.35,uHole.y*.55,r+18.*(b-.5));d*=sh;if(hi&&d>0.){float e=texture(t3,(p+w*1.3)*.0142).b*.6+texture(t3,(p+w)*.031).b*.4;d-=(1.-e)*.19;}return max(0.,d)*uHole2.w;}\nvoid main(){vec4 a=uIVP*vec4(uv*2.-1.,.9,1.);vec3 d=normalize(a.xyz/a.w-uEye);float z=texture(tDp,uv).r;vec4 q=uIVP*vec4(uv*2.-1.,z*2.-1.,1.);float tm=z>.99999?1e5:distance(q.xyz/q.w,uEye);float t0,t1;if(abs(d.y)<1e-4)d.y=1e-4;t0=(Y0-uEye.y)/d.y;t1=(Y1-uEye.y)/d.y;if(t0>t1){float x=t0;t0=t1;t1=x;}t0=max(t0,0.);t1=min(min(t1,tm),3600.);if(t1<=t0||uHole2.w<.004){o=vec4(0,0,0,1);return;}\n float len=min(t1-t0,900.),N=uSteps,dt=len/N,t=t0+dt*uJ*.6*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 C=vec3(0);float T=1.,ta=0.,tw=0.;float mu=dot(d,uSun),ph=mix(.55,2.4,pow(max(0.,mu),6.))+.35;vec3 S=uSunC*.80,A=uSkyC*1.05+vec3(.02);\n for(float i=0.;i<N;i++){vec3 p=uEye+d*t;float e=dens(p,true);if(e>.002){float l=dens(p+uSun*9.,true)*9.+dens(p+uSun*24.,false)*17.+dens(p+uSun*48.,false)*26.;float y=(p.y-Y0)/(Y1-Y0);vec3 L=S*ph*(exp(-l*.115)*.8+exp(-l*.028)*.26)+A*(.45+.55*y);float k=exp(-e*dt*.16);C+=T*(1.-k)*L;ta+=T*(1.-k)*t;tw+=T*(1.-k);T*=k;if(T<.015)break;}t+=dt;}\n if(tw>0.){float D=ta/tw;float f=1.-exp(-max(0.,D-60.)*.00095);C*=1.-.5*uNight;C=mix(C,fogc(d)*(1.-T),f*uM);T=mix(T,1.,smoothstep(1500.,3300.,D));C*=1.-smoothstep(1500.,3300.,D);}o=vec4(C,T);}`, jt = "in vec2 uv;out vec4 o;uniform sampler2D tA;uniform float uTh;void main(){vec2 e=1./vec2(textureSize(tA,0));vec3 c=(texture(tA,uv+e*vec2(-1,-1)).rgb+texture(tA,uv+e*vec2(1,-1)).rgb+texture(tA,uv+e*vec2(-1,1)).rgb+texture(tA,uv+e).rgb)*.25;float l=max(c.r,max(c.g,c.b));c*=uTh>0.?smoothstep(uTh,uTh*2.5,l):1.;o=vec4(min(c,vec3(12.)),1.);}", Vt = "in vec2 uv;out vec4 o;uniform sampler2D tA;uniform vec2 uD;void main(){vec2 e=uD/vec2(textureSize(tA,0));vec3 c=texture(tA,uv).rgb*.227;c+=(texture(tA,uv+e*1.385).rgb+texture(tA,uv-e*1.385).rgb)*.316;c+=(texture(tA,uv+e*3.231).rgb+texture(tA,uv-e*3.231).rgb)*.0703;o=vec4(c,1.);}", qt = `in vec2 uv;out vec4 o;uniform sampler2D tA,tC,tB1,tB2,tDp;uniform float uT,uM,uNight,uExp,uClouds,uDof,uFocus;uniform vec2 uRes;uniform mat4 uIVP;uniform vec3 uEye;\nfloat h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nvec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=m*v;v=clamp(log2(max(v,1e-6)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;}\nvec3 agxE(vec3 v){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return m*v;}\nvoid main(){vec3 c;\n if(uDof>.001){vec3 s=vec3(0);float w=0.;float z=abs(uv.y-.52)*2.;float r=uDof*smoothstep(.55,1.15,z)*5.;for(int i=0;i<10;i++){float a=float(i)*2.4,q=sqrt((float(i)+.5)/10.);vec2 e=vec2(cos(a),sin(a))*q*r/uRes*(uRes.y/1080.);s+=texture(tA,uv+e).rgb;w+=1.;}c=s/w;}else c=texture(tA,uv).rgb;\n if(uClouds>.5){vec4 fq=uIVP*vec4(uv*2.-1.,min(texture(tDp,uv).r,.9999)*2.-1.,1.);bool hit=uEye.y<152.?fq.y/fq.w>152.:(uEye.y>222.?fq.y/fq.w<222.:true);if(hit){vec2 cs=vec2(textureSize(tC,0)),g=uv*cs-.5,f=fract(g);ivec2 b=ivec2(floor(g));float z0=1./(1.0002-texture(tDp,uv).r);vec4 k=vec4(0);float w=0.;for(int i=0;i<4;i++){ivec2 q=clamp(b+ivec2(i&1,i>>1),ivec2(0),ivec2(cs)-1);float z=1./(1.0002-texture(tDp,(vec2(q)+.5)/cs).r);float e=((i&1)==1?f.x:1.-f.x)*((i>>1)==1?f.y:1.-f.y)+.004;e/=(.02+abs(z-z0)/(z+z0));k+=texelFetch(tC,q,0)*e;w+=e;}k/=w;c=c*k.a+k.rgb;}}\n vec3 b=texture(tB1,uv).rgb*.6+texture(tB2,uv).rgb*.4;c+=b*mix(.05,.10,uNight);c*=uExp;c=agx(c);float l=dot(c,vec3(.2126,.7152,.0722));vec3 P=vec3(1.42);c=pow(max(c,0.),P);l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.34;c=agxE(c);c=clamp(c,0.,1.);\n vec2 q=uv-.5;c*=1.-dot(q,q)*mix(.42,.20,uM);c+=(h12(gl_FragCoord.xy+fract(uT)*61.)-.5)*.013;o=vec4(clamp(c,0.,1.),1.);}`, Yt = "layout(location=0)in vec2 a;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;out vec2 q;out float L;flat out vec4 vB;void main(){vec2 d=iA.zw-iA.xy;L=length(d);d=L>.001?d/L:vec2(1,0);vec2 n=vec2(-d.y,d.x);float w=iB.x;q=vec2(a.x*.5+.5,a.y);vec2 p=mix(iA.xy-d*w,iA.zw+d*w,q.x)+n*a.y*w;q=vec2(mix(-w,L+w,q.x),a.y*w);vB=iB;gl_Position=vec4(p/vec2(640.,452.5)*2.-1.,0,1);}", Zt = "in vec2 q;in float L;flat in vec4 vB;out vec4 o;uniform sampler2D tNz;void main(){vec2 c=vec2(q.x-clamp(q.x,0.,L),q.y);float d=length(c)/vB.x;vec2 x=gl_FragCoord.xy;float t=texture(tNz,x*.29/256.*2.).r*.55+texture(tNz,x*.71/256.*2.).g*.45;float a=smoothstep(1.,.35,d+(t-.5)*.7);a*=mix(smoothstep(.62-.45*vB.y,.72-.30*vB.y,t+.12*(1.-d)),1.,vB.y*.35);o=vec4(vB.z<.5?a:0.,vB.z>.5&&vB.z<1.5?a:0.,vB.z>1.5&&vB.z<2.5?a:0.,vB.z>2.5?a:0.);}", Wt = `in vec2 uv;out vec4 o;uniform sampler2D tA;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}\nvoid main(){vec2 e=1./vec2(textureSize(tA,0));vec3 m=texture(tA,uv).rgb;float a=L(texture(tA,uv+e*vec2(-1,-1)).rgb),b=L(texture(tA,uv+e*vec2(1,-1)).rgb),c=L(texture(tA,uv+e*vec2(-1,1)).rgb),d=L(texture(tA,uv+e).rgb),l=L(m);float mn=min(l,min(min(a,b),min(c,d))),mx=max(l,max(max(a,b),max(c,d)));if(mx-mn<max(.045,mx*.11)){o=vec4(m,1.);return;}\nvec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(r.x),abs(r.y))+max((a+b+c+d)*.03125,.0078));r=clamp(r*k,-8.,8.)*e;vec3 A=.5*(texture(tA,uv-r*.1667).rgb+texture(tA,uv+r*.1667).rgb),B=A*.5+.25*(texture(tA,uv-r*.5).rgb+texture(tA,uv+r*.5).rgb);float q=L(B);o=vec4(q<mn||q>mx?A:B,1.);}`;
    var vU = Math.PI * 2, O = class {
        constructor() {
            this.d = [], this.m = null;
        }
        v(U, t, i, e, o) {
            let [a, s, n] = U, [h, r, d] = t, m = this.m;
            m && ([a, s, n] = m.p(a, s, n), [h, r, d] = m.n(h, r, d)), this.d.push(a, s, n, h, r, d, i[0], i[1], e, o[0], o[1], o[2]);
        }
        at(U, t, i, e = 0, o = 0, a = 0, s = 1) {
            let n = Math.cos(e), h = Math.sin(e), r = Math.cos(o), d = Math.sin(o), m = Math.cos(a), l = Math.sin(a), X = (p, f, u) => {
                let v = p * m - f * l;
                return f = p * l + f * m, p = v, v = f * r - u * d, u = f * d + u * r, f = v, v = p * n + u * h,
                u = -p * h + u * n, [ v, f, u ];
            };
            return this.m = {
                n: X,
                p: (p, f, u) => {
                    let v = X(p * s, f * s, u * s);
                    return [ v[0] + U, v[1] + t, v[2] + i ];
                }
            }, this;
        }
        o() {
            return this.m = null, this;
        }
        quad(U, t, i, e, o, a, s, n = [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ]) {
            if (!o) {
                let h = [ t[0] - U[0], t[1] - U[1], t[2] - U[2] ], r = [ e[0] - U[0], e[1] - U[1], e[2] - U[2] ];
                o = [ h[1] * r[2] - h[2] * r[1], h[2] * r[0] - h[0] * r[2], h[0] * r[1] - h[1] * r[0] ];
                let d = Math.hypot(...o) || 1;
                o = o.map(m => m / d);
            }
            for (let [h, r] of [ [ U, 0 ], [ t, 1 ], [ i, 2 ], [ U, 0 ], [ i, 2 ], [ e, 3 ] ]) this.v(h, o, n[r], a, s);
            return this;
        }
        tri(U, t, i, e, o) {
            let a = [ t[0] - U[0], t[1] - U[1], t[2] - U[2] ], s = [ i[0] - U[0], i[1] - U[1], i[2] - U[2] ], n = [ a[1] * s[2] - a[2] * s[1], a[2] * s[0] - a[0] * s[2], a[0] * s[1] - a[1] * s[0] ], h = Math.hypot(...n) || 1;
            return n = n.map(r => r / h), this.v(U, n, [ U[0] + U[2], U[1] ], e, o), this.v(t, n, [ t[0] + t[2], t[1] ], e, o),
            this.v(i, n, [ i[0] + i[2], i[1] ], e, o), this;
        }
        box(U, t, i, e, o, a, s, n) {
            let h = (l, X, p, f, u, v) => this.quad(l, X, p, f, null, s, n, [ [ 0, 0 ], [ u, 0 ], [ u, v ], [ 0, v ] ]), r = e - U, d = o - t, m = a - i;
            return h([ U, t, a ], [ e, t, a ], [ e, o, a ], [ U, o, a ], r, d), h([ e, t, i ], [ U, t, i ], [ U, o, i ], [ e, o, i ], r, d),
            h([ e, t, a ], [ e, t, i ], [ e, o, i ], [ e, o, a ], m, d), h([ U, t, i ], [ U, t, a ], [ U, o, a ], [ U, o, i ], m, d),
            h([ U, o, a ], [ e, o, a ], [ e, o, i ], [ U, o, i ], r, m), h([ U, t, i ], [ e, t, i ], [ e, t, a ], [ U, t, a ], r, m),
            this;
        }
        lathe(U, t, i, e, o = 1, a = 1) {
            for (let s = 0; s < U.length - 1; s++) {
                let [n, h] = U[s], [r, d] = U[s + 1], m = d - h, l = r - n, X = Math.hypot(m, l) || 1, p = m / X, f = -l / X, u = s > 0 && !U[s][2] ? zt(U[s - 1], U[s], U[s + 1]) : [ p, f ], v = s < U.length - 2 && !U[s + 1][2] ? zt(U[s], U[s + 1], U[s + 2]) : [ p, f ];
                for (let L = 0; L < t; L++) {
                    let b = L / t * vU, $ = (L + 1) / t * vU, M = Math.cos(b), P = Math.sin(b), E = Math.cos($), D = Math.sin($), T = [ n * M * o, h, n * P * a ], S = [ n * E * o, h, n * D * a ], B = [ r * E * o, d, r * D * a ], A = [ r * M * o, d, r * P * a ], H = (x, V, w) => [ x[0] * V / o, x[1], x[0] * w / a ].map((z, _, sU) => z / (Math.hypot(...sU) || 1)), F = [ [ T, H(u, M, P), [ L / t, h ] ], [ A, H(v, M, P), [ L / t, d ] ], [ B, H(v, E, D), [ (L + 1) / t, d ] ], [ S, H(u, E, D), [ (L + 1) / t, h ] ] ];
                    for (let x of [ 0, 1, 2, 0, 2, 3 ]) this.v(F[x][0], F[x][1], F[x][2], i, e);
                }
            }
            return this;
        }
        ball(U, t, i, e, o = 1, a = 1, s = 1) {
            let n = [];
            for (let h = 0; h <= t; h++) {
                let r = -Math.PI / 2 + h / t * Math.PI;
                n.push([ Math.cos(r) * U, Math.sin(r) * U * a ]);
            }
            return this.lathe(n, t * 2, i, e, o, s);
        }
    };
    function zt(c, U, t) {
        let i = t[1] - c[1], e = -(t[0] - c[0]), o = Math.hypot(i, e) || 1;
        return [ i / o, e / o ];
    }
    function YU(c = {}) {
        let U = new O, t = c.wall || [ .72, .66, .56 ], i = c.roof || [ .3, .13, .09 ], e = [ .21, .13, .075 ], o = 4.2, a = 3.3, s = 3.6, n = 3.3;
        U.box(-o - .15, -2.2, -a - .15, o + .15, .35, a + .15, 4, [ .36, .35, .33 ]).box(-o, .3, -a, o, s, a, 4, t);
        for (let m of [ -1, 1 ]) {
            U.tri([ m * o, s, m * a ], [ m * o, s, -m * a ], [ m * o, s + n, 0 ], 4, t);
            for (let l of [ -a, a ]) U.box(m * o - .14, .3, l - .14, m * o + .14, s, l + .14, 2, e);
        }
        let h = .75, r = .28;
        for (let m of [ -1, 1 ]) {
            let l = s - h * n / a, X = m * (a + h), p = o + .7, f = [ -p, l, X ], u = [ p, l, X ], v = [ p, s + n + .05, 0 ], L = [ -p, s + n + .05, 0 ], b = M => [ M[0], M[1] + r, M[2] ], $ = Math.hypot(n, a) * 1.2;
            m > 0 ? U.quad(b(f), b(u), b(v), b(L), null, 3, i, [ [ 0, 0 ], [ 2 * p, 0 ], [ 2 * p, $ ], [ 0, $ ] ]).quad(f, u, b(u), b(f), null, 2, e).quad(u, f, L, v, null, 2, e) : U.quad(b(u), b(f), b(L), b(v), null, 3, i, [ [ 0, 0 ], [ 2 * p, 0 ], [ 2 * p, $ ], [ 0, $ ] ]).quad(u, f, b(f), b(u), null, 2, e).quad(f, u, v, L, null, 2, e);
            for (let M of [ -1, 1 ]) M * m > 0 ? U.quad([ M * p, l, X ], [ M * p, s + n + .05, 0 ], [ M * p, s + n + .05 + r, 0 ], [ M * p, l + r, X ], [ M, 0, 0 ], 2, e) : U.quad([ M * p, s + n + .05, 0 ], [ M * p, l, X ], [ M * p, l + r, X ], [ M * p, s + n + .05 + r, 0 ], [ M, 0, 0 ], 2, e);
        }
        U.box(1.7, s + .6, -1.5, 2.8, s + n + 1.7, -.5, 4, [ .42, .33, .28 ]).box(1.6, s + n + 1.6, -1.6, 2.9, s + n + 1.95, -.4, 4, [ .3, .28, .26 ]);
        let d = (m, l, X, p, f, u) => {
            let v = [ 1, .72, .3 ], L = .11;
            if (u === "z") U.box(m - p - L, l - f - L, X, m + p + L, l + f + L, X + .09, 2, [ .75, .7, .62 ]),
            U.quad([ m - p, l - f, X + .1 ], [ m + p, l - f, X + .1 ], [ m + p, l + f, X + .1 ], [ m - p, l + f, X + .1 ], [ 0, 0, 1 ], 5, v),
            U.box(m - .04, l - f, X + .1, m + .04, l + f, X + .15, 2, [ .75, .7, .62 ]).box(m - p, l - .04, X + .1, m + p, l + .04, X + .15, 2, [ .75, .7, .62 ]); else {
                let b = Math.sign(X), $ = m;
                U.box(Math.min($, $ + b * .09), l - f - L, -p - L + 0, Math.max($, $ + b * .09), l + f + L, p + L, 2, [ .75, .7, .62 ]);
                let M = $ + b * .1;
                b > 0 ? U.quad([ M, l - f, p ], [ M, l - f, -p ], [ M, l + f, -p ], [ M, l + f, p ], [ 1, 0, 0 ], 5, v) : U.quad([ M, l - f, -p ], [ M, l - f, p ], [ M, l + f, p ], [ M, l + f, -p ], [ -1, 0, 0 ], 5, v);
            }
        };
        return d(1.9, 2.05, a, .8, .72, "z"), d(-o, 2.1, -1, .7, .7, "x"), d(o, 2.1, 1, .7, .7, "x"),
        U.box(-1.9, .3, a, -.5, 2.75, a + .1, 2, [ .3, .17, .1 ]).box(-2.05, .1, a, -.35, .34, a + .9, 4, [ .4, .39, .37 ]).at(-.72, 1.5, a + .16).ball(.07, 5, 8, [ .7, .55, .25 ]).o(),
        U.d;
    }
    function Gt() {
        let c = new O, U = [ .05, .05, .055 ];
        c.lathe([ [ .34, -1 ], [ .34, .12, 1 ], [ .18, .2 ], [ .1, .5 ], [ .085, 4.6 ], [ .13, 4.65, 1 ], [ .3, 4.8, 1 ], [ .33, 4.85 ] ], 8, 8, U),
        c.lathe([ [ .27, 4.86 ], [ .36, 5.7 ] ], 4, 5, [ 1, .74, .34 ]), c.lathe([ [ .5, 5.7, 1 ], [ .38, 5.85 ], [ .12, 6.15 ], [ .05, 6.4 ] ], 4, 8, U);
        for (let t = 0; t < 4; t++) {
            let i = t / 4 * vU;
            c.at(Math.cos(i) * .32, 5.28, Math.sin(i) * .32, -i, 0, -.1).box(-.03, -.45, -.03, .03, .45, .03, 8, U).o();
        }
        return c.d;
    }
    function Kt() {
        let c = new O, U = [ .36, .19, .09 ], t = 14, i = [];
        for (let o = 0; o <= t; o++) {
            let a = o / t * 2 - 1, s = 1.25 * Math.pow(1 - Math.pow(Math.abs(a), 2.4), .6) + (a < 0,
            0), n = 1 + .5 * a * a;
            i.push([ a * 3.3, s, n ]);
        }
        let e = (o, a, s) => [ a * o[1] * (s < .5 ? s * 1.3 : .65 + (s - .5) * .7), .02 + o[2] * Math.pow(s, 1.5) + .08 * Math.abs(o[0]) * (1 - s), o[0] ];
        for (let o = 0; o < t; o++) for (let a of [ -1, 1 ]) for (let s = 0; s < 4; s++) {
            let n = s / 4, h = (s + 1) / 4, r = e(i[o], a, n), d = e(i[o + 1], a, n), m = e(i[o + 1], a, h), l = e(i[o], a, h), X = U.map(f => f * (.85 + .3 * G(s, 3)));
            a > 0 ? c.quad(r, l, m, d, null, 2, X) : c.quad(r, d, m, l, null, 2, X);
            let p = f => [ f[0] * .93, f[1] + .05, f[2] * .98 ];
            a > 0 ? c.quad(p(r), p(d), p(m), p(l), null, 2, X.map(f => f * .8)) : c.quad(p(r), p(l), p(m), p(d), null, 2, X.map(f => f * .8));
        }
        return c.box(-1.05, .62, -1.5, 1.05, .74, -.9, 2, [ .45, .27, .14 ]).box(-1.05, .62, .8, 1.05, .74, 1.4, 2, [ .45, .27, .14 ]),
        c.at(0, 1.5, 3.2).lathe([ [ .05, 0 ], [ .05, .9 ] ], 5, 8, [ .05, .05, .05 ]).at(0, 2.2, 3.2).ball(.2, 5, 5, [ 1, .74, .34 ]).o(),
        c.d;
    }
    function Ot() {
        let c = new O, U = [ .09, .13, .2 ], t = [ .16, .115, .08 ], i = [ .55, .37, .26 ], e = [ .78, .035, .03 ], o = [ .055, .035, .025 ], a = (h, r) => {
            let d = c.d.length;
            r();
            for (let m = d; m < c.d.length; m += 12) c.d[m + 6] = h;
        };
        for (let [h, r] of [ [ -1, 10 ], [ 1, 20 ] ]) a(r, () => {
            c.at(h * .21, 0, 0).lathe([ [ .12, .16 ], [ .135, .5 ], [ .17, 1.05 ], [ .19, 1.3 ] ], 8, 1, t).at(h * .21, .11, .07).ball(.17, 6, 1, o, .85, .72, 1.5).o();
        });
        c.at(0, 0, 0).lathe([ [ .4, .92, 1 ], [ .43, .98 ], [ .4, 1.3 ], [ .37, 1.7 ], [ .4, 2 ], [ .32, 2.2 ], [ .14, 2.3 ] ], 12, 1, U, 1, .74),
        a(60, () => {
            c.at(0, 2.55, 0).ball(.25, 8, 1, i, .95, 1.08, 1).at(0, 2.66, -.02).lathe([ [ .27, -.03, 1 ], [ .275, .06 ], [ .2, .24 ], [ .06, .3 ], [ 0, .3 ] ], 10, 1, [ .17, .1, .055 ]).at(0, 2.62, 0).lathe([ [ .27, 0, 1 ], [ .45, -.03 ], [ .45, .01 ], [ .26, .06 ] ], 12, 1, [ .17, .1, .055 ]).o();
        });
        for (let [h, r] of [ [ -1, 30 ], [ 1, 40 ] ]) a(r, () => {
            c.at(h * .42, 0, 0).lathe([ [ .085, 1.12 ], [ .1, 1.3 ], [ .115, 1.7 ], [ .13, 2.06 ], [ .05, 2.17 ] ], 7, 1, U).at(h * .42, 1.07, .02).ball(.09, 5, 1, i).o();
        });
        c.at(0, 1.62, -.4).ball(.34, 7, 1, [ .33, .2, .09 ], 1, 1.25, .72).at(0, 2.08, -.4, 0, 0, Math.PI / 2).lathe([ [ .02, -.42 ], [ .13, -.4 ], [ .13, .4 ], [ .02, .42 ] ], 8, 1, [ .35, .36, .3 ]).o(),
        c.at(0, 2.24, 0).lathe([ [ .2, -.11 ], [ .29, -.06 ], [ .31, .02 ], [ .27, .1 ], [ .19, .13 ] ], 12, 1, e, 1, .95).o();
        let s = c.d.length, n = 9;
        for (let h = 0; h < n; h++) {
            let r = h / n, d = (h + 1) / n, m = .13, l = 1.75, X = (p, f, u) => [ .12 + f * m * (1 + p * .5), 2.25 - u * .035, -.22 - p * l ];
            c.quad(X(r, -1, 0), X(d, -1, 0), X(d, 1, 0), X(r, 1, 0), [ 0, 1, 0 ], 1, e), c.quad(X(r, 1, 1), X(d, 1, 1), X(d, -1, 1), X(r, -1, 1), [ 0, -1, 0 ], 1, e.map(p => p * .7));
        }
        for (let h = s; h < c.d.length; h += 12) c.d[h + 6] = 50;
        return c.d;
    }
    function _t() {
        let c = new O, U = 9.2, t = 31, i = [], e = 7.5, o = (h, r, d) => i.push([ h, r, d ]);
        o(0, .55, 0), o(.35, .95, 0), o(1.2, 1.35, 0), o(e, 1.35 + (U - 1.35) * e / t * .92, 0);
        for (let h = 1; h <= 10; h++) {
            let r = e + (t - e) * h / 10;
            o(r, 1.35 + (U * 1 - 1.35) * r / t, 0);
        }
        o(t + 6, U * 1.12, 1), o(t + 9, U * 1.12, 1);
        for (let h = 1; h <= 10; h++) o(t + 9 + h * 38, U * 1.12, 1);
        let a = 48, s = (h, r) => {
            let d = r / a * vU, m = vU / 6, l = (d % m + m) % m - m / 2, [X, p, f] = h, u = Math.cos(m / 2) / Math.cos(l) * 1.04, v = Math.min(1, Math.pow(Math.pow(u, -14) + 1, -1 / 14) * 1.03), L = p;
            (f || X > 19) && (L = Math.min(p, U * 1.12 * v));
            let b = Math.cos(l) > .985 || 1, $ = f ? d + -l * .82 : d;
            return [ [ Math.cos(d) * L, X, Math.sin(d) * L ], [ Math.cos($), f ? 0 : .22, Math.sin($) ], [ r / a, X ] ];
        };
        for (let h = 0; h < i.length - 1; h++) for (let r = 0; r < a; r++) {
            let d = s(i[h], r), m = s(i[h], r + 1), l = s(i[h + 1], r + 1), X = s(i[h + 1], r);
            for (let p of [ d, X, l, d, l, m ]) c.v(p[0], p[1], p[2], 9, [ 1, 1, 1 ]);
        }
        let n = i[i.length - 1];
        for (let h = 0; h < a; h++) {
            let r = s(n, h), d = s(n, h + 1);
            c.v([ 0, n[0], 0 ], [ 0, 1, 0 ], [ 0, 9999 ], 9, [ 1, 1, 1 ]), c.v(d[0], [ 0, 1, 0 ], [ 0, 9999 ], 9, [ 1, 1, 1 ]),
            c.v(r[0], [ 0, 1, 0 ], [ 0, 9999 ], 9, [ 1, 1, 1 ]);
        }
        return c.d;
    }
    function Ue() {
        let c = new O, U = 18, t = 36, i = 23, e = 15, o = (a, s, n) => {
            let h = [ n === 0 ? 1 : n === 1 ? -1 : a, n === 2 ? 1 : n === 3 ? -1 : s, n === 4 ? 1 : n === 5 ? -1 : n < 2 ? a : s ], r = 7, d = Math.pow(Math.abs(h[0]) ** r + Math.abs(h[1]) ** r + Math.abs(h[2]) ** r, 1 / r), m = h.map(X => X / d), l = m.map(X => Math.sign(X) * Math.abs(X) ** (r - 1));
            return [ [ m[0] * t, m[1] * e + e, m[2] * i ], l.map((X, p) => X / [ t, e, i ][p] * 20) ];
        };
        for (let a = 0; a < 6; a++) for (let s = 0; s < U; s++) for (let n = 0; n < U; n++) {
            let h = l => l / U * 2 - 1, r = [ [ s, n ], [ s + 1, n ], [ s + 1, n + 1 ], [ s, n + 1 ] ].map(([l, X]) => o(h(l), h(X), a)), m = (a === 1 || a === 2 || a === 4 ? 0 : 1) ? [ 0, 2, 1, 0, 3, 2 ] : [ 0, 1, 2, 0, 2, 3 ];
            for (let l of m) {
                let X = r[l][1], p = Math.hypot(...X) || 1;
                c.v(r[l][0], X.map(f => f / p), [ r[l][0][0], r[l][0][1] ], 7, [ .86, .42, .44 ]);
            }
        }
        return c.d;
    }
    function te(c) {
        let U = new O, t = 6, i = nU(c), e = (o, a) => {
            let s = Math.sin(a), n = Math.cos(a), h = n * Math.cos(o), r = n * Math.sin(o), d = .75 + .45 * G(h * 2.1 + 9 + c | 0, s * 2.3 + r * 1.9 + 20 | 0) * 1;
            return [ h * d, s * d * .75, r * d ];
        };
        for (let o = 0; o < t; o++) for (let a = 0; a < t * 2; a++) {
            let s = -1.57 + o / t * 3.14, n = -1.57 + (o + 1) / t * 3.14, h = a / (2 * t) * vU, r = (a + 1) / (2 * t) * vU, d = e(h, s), m = e(r, s), l = e(r, n), X = e(h, n);
            o && U.tri(d, X, m, 4, [ .36, .345, .32 ]), o < t - 1 && U.tri(m, X, l, 4, [ .36, .345, .32 ]);
        }
        return U.d;
    }
    function ee() {
        let c = new O, U = 46, t = 1.9;
        for (let i = 0; i < U; i++) {
            let e = (h, r) => {
                let d = h / U, m = d * t * vU, l = 5.2 + d * 4.4, X = 5.4 * Math.sin(Math.PI * Math.min(1, d * 1.15 + .08)) + .4;
                return [ [ Math.cos(m) * l, r * X + d * 8 - 4 + (r > 0 ? .7 * Math.abs(Math.sin(m * 6)) : 0), Math.sin(m) * l ], [ Math.cos(m), .15, Math.sin(m) ], [ d * 20, r * .5 + .5 ] ];
            }, o = e(i, -1), a = e(i + 1, -1), s = e(i + 1, 1), n = e(i, 1);
            for (let h of [ o, a, s, o, s, n ]) c.v(h[0], h[1], h[2], 10, [ .86, .62, .38 ]);
        }
        return c.d;
    }
    function ie() {
        let c = new O, U = [ .05, .05, .055 ], t = (i, e, o) => {
            c.tri(i, e, o, 1, U);
        };
        t([ 0, 0, .55 ], [ .09, 0, 0 ], [ -.09, 0, 0 ]), t([ 0, 0, -.65 ], [ -.09, 0, 0 ], [ .09, 0, 0 ]);
        for (let i of [ -1, 1 ]) {
            let e = [ 0, 0, .25 ], o = [ 0, 0, -.18 ], a = [ i * .75, 0, .1 ], s = [ i * .72, 0, -.14 ], n = [ i * 1.55, 0, -.22 ];
            t(e, a, o), t(o, a, s), t(a, n, s);
        }
        return c.d;
    }
    var ZU = class {
        constructor() {
            this.reset(null);
        }
        reset(U) {
            if (this.r = nU(77), this.dust = [], this.stones = [], this.birds = [], this.shav = [],
            this.wind = [], this.use = 0, this.sinceSharp = 0, this.sim = U, U && U.page.id) for (let t = 0; t < 3; t++) {
                let i = U.page.flocks ? U.page.flocks[t] : [ 140 + 170 * t + 40 * this.r(), 120 + 110 * (t * 2 % 3) ];
                if (i) for (let e = 0; e < 11; e++) this.birds.push({
                    x: i[0] + (this.r() - .5) * 34,
                    z: i[1] + (this.r() - .5) * 26,
                    y: 0,
                    vx: 0,
                    vz: 0,
                    vy: 0,
                    up: 0,
                    w: this.r() * 40,
                    f: 13 + this.r() * 5,
                    p: this.r(),
                    g: t
                });
            }
            if (U && U.page.wind) for (let t = 0; t < 190; t++) this.wind.push({
                x: this.r() * 640,
                z: this.r() * 452.5,
                y: 1 + this.r() * this.r() * 14,
                a: this.r(),
                l: 3 + this.r() * 6,
                s: .7 + .6 * this.r()
            });
        }
        scare(U, t, i) {
            for (let e of this.birds) if (!e.up && Math.hypot(e.x - U, e.z - t) < i) {
                e.up = 1, e.t = -this.r() * 26;
                let o = Math.atan2(e.x - U, e.z - t) + (this.r() - .5) * .8;
                e.dx = Math.sin(o), e.dz = Math.cos(o);
            }
        }
        tick(U) {
            let t = U.sim, i = U.pen, e = this.r, o = i.down && !this.was;
            if (this.was = i.down, o && (this.scare(i.x, i.z, 210), i.c === 0)) for (let s = 0; s < 46; s++) this.puff(i.x, i.y, i.z, 10 + e() * 16, 1.15, 3.5 + 6 * e());
            if (i.down && i.c === 0 && i.sp > 4) {
                let s = .5 + i.p;
                for (let n = 0; n < 2.4 * s; n++) this.puff(i.x + (e() - .5) * 8, i.y, i.z + (e() - .5) * 8, 5 + e() * 9, .8, 3 + 5 * e() * s);
                for (let n = 0; n < 1.6 * s; n++) {
                    let h = e() * 6.28, r = 9 + e() * 20 * s;
                    this.stones.push({
                        x: i.x + Math.cos(h) * 3,
                        y: i.y + 1,
                        z: i.z + Math.sin(h) * 3,
                        vx: Math.cos(h) * r,
                        vz: Math.sin(h) * r,
                        vy: 10 + e() * 24 * s,
                        s: .12 + e() * e() * .7,
                        a: e() * 6,
                        w: (e() - .5) * 12,
                        t: 0,
                        k: e() * 3 | 0
                    });
                }
            }
            if (i.down && i.c === 1) for (let s = 0; s < 1; s++) this.puff(i.x + (e() - .5) * 6, i.y, i.z + (e() - .5) * 6, 5, .35, 3);
            if (t.anim && t.rising > 3) {
                let s = t.anim;
                for (let n = 0; n < 5; n++) {
                    let h = I(s[0], s[2], e()) * 1.25, r = I(s[1], s[3], e()) * 1.25, d = (r / 1.25 | 0) * 513 + (h / 1.25 | 0);
                    Math.abs(t.T[d] - t.h[d]) > 2.2 && this.puff(h, t.h[d], r, 4 + e() * 6, .42, 4 + 7 * e());
                }
            }
            for (let s of this.dust) s.t++, s.x += s.vx / 60, s.y += s.vy / 60, s.z += s.vz / 60,
            s.vx *= .968, s.vz *= .968, s.vy = s.vy * .97 + .012, s.s += s.g;
            this.dust = this.dust.filter(s => s.t < s.L);
            for (let s of this.stones) {
                s.t++, s.vy -= 38 / 60, s.x += s.vx / 60, s.y += s.vy / 60, s.z += s.vz / 60, s.a += s.w / 60;
                let n = t.ground(J(s.x, 0, 640), J(s.z, 0, 452.5));
                if (s.y < n) {
                    s.y = n, s.vy < 0 && (s.vy *= -.32), s.vx *= .72, s.vz *= .72, s.w *= .7;
                    let h = 2, r = t.ground(J(s.x + h, 0, 640), J(s.z, 0, 452.5)) - t.ground(J(s.x - h, 0, 640), J(s.z, 0, 452.5)), d = t.ground(J(s.x, 0, 640), J(s.z + h, 0, 452.5)) - t.ground(J(s.x, 0, 640), J(s.z - h, 0, 452.5));
                    s.vx -= r * .35, s.vz -= d * .35, Math.abs(r) + Math.abs(d) > 2 && (s.w += .4);
                }
            }
            this.stones = this.stones.filter(s => s.t < 330).slice(-240);
            for (let s of this.birds) {
                if (s.w++, !s.up) {
                    s.y = t.ground(s.x, s.z) + .1;
                    continue;
                }
                if (++s.t < 0) continue;
                let n = s.t / 60, h = 24, r = Math.sin(s.t * .021 + s.p * 6) * .55, d = s.dx * Math.cos(r) - s.dz * Math.sin(r), m = s.dz * Math.cos(r) + s.dx * Math.sin(r);
                s.vx += (d * h - s.vx) * .03, s.vz += (m * h - s.vz) * .03, s.vy += ((n < 5 ? 12 - n * 1.2 : 1.5) - s.vy) * .05,
                s.x += s.vx / 60, s.z += s.vz / 60, s.y += s.vy / 60;
            }
            if (this.birds = this.birds.filter(s => !s.up || s.t < 1300), t.night > .3 && t.tick % 9 === 0) {
                for (let s of t.lamps) if (s.k && !s.dead && t.tick - s.born > 80 && e() < .5 && this.dust.length < 300) {
                    let n = (s.a / 6.283 - .5) * 1.1, h = Math.cos(n), r = Math.sin(n);
                    this.dust.push({
                        x: s.x + 2.1 * h - .95 * r,
                        y: t.ground(s.x, s.z) + 8.6,
                        z: s.z - 2.1 * r - .95 * h,
                        vx: 1.2 + e(),
                        vz: -.4 + e() * .8,
                        vy: 3.4,
                        s: .6,
                        g: .011,
                        a: .42,
                        t: 0,
                        L: 230,
                        r: e() * 6
                    });
                }
            }
            i.down && (this.use += i.sp / 60), !i.down && this.use > 165 && !i.want && (this.use = 0,
            this.sharpen(U)), i.sharp > 0 && (i.sharp -= 1 / 70, i.spin += .16 * Math.min(1, i.sharp * 3));
            for (let s of this.shav) {
                s.t++, s.y -= (9 + 4 * Math.sin(s.t * .05 + s.p)) / 60, s.x += Math.sin(s.t * .031 + s.p) * .13,
                s.z += Math.cos(s.t * .027 + s.p * 2) * .11;
                let n = t.ground(J(s.x, 0, 640), J(s.z, 0, 452.5)) + 3 * s.s;
                s.y < n ? s.y = n : (s.a += .013, s.b += .017);
            }
            this.shav = this.shav.filter(s => s.t < 1500);
            let a = t.page.wind;
            if (a) {
                let s = Math.hypot(a[0], a[1]);
                for (let n of this.wind) {
                    n.x += a[0] / s * n.s * 62 / 60, n.z += a[1] / s * n.s * 62 / 60;
                    let h = t.wsample(t.wind, J(n.x, 0, 640), J(n.z, 0, 452.5));
                    n.v = I(n.v || 0, h > .45 && n.x > 4 && n.x < 636 ? 1 : 0, .08), (n.z > 452.5 - 4 || n.x < 2) && (n.z = e() * 452.5 * .5,
                    n.x = e() * 760, n.x > 640 && (n.x = 637, n.z = e() * 452.5), n.v = 0);
                }
            }
        }
        puff(U, t, i, e, o, a) {
            let s = this.r, n = s() * 6.28;
            this.dust.length > 420 || this.dust.push({
                x: U + Math.cos(n) * 2,
                y: t + 1,
                z: i + Math.sin(n) * 2,
                vx: Math.cos(n) * a * 2.4,
                vz: Math.sin(n) * a * 2.4,
                vy: 1.5 + a * .75 * s(),
                s: e * .35,
                g: e * .0095,
                a: o,
                t: 0,
                L: 80 + s() * 150,
                r: s() * 6
            });
        }
        sharpen(U) {
            let t = U.pen, i = this.r;
            t.sharp = 1, this.sc = t.c;
            let e = 7;
            for (let o = 0; o < e; o++) this.shav.push({
                x: t.x + 10 + (i() - .5) * 90,
                y: 58 + o * 11 + i() * 12,
                z: t.z + (i() - .5) * 90,
                s: .75 + i() * .8,
                a: i() * 6,
                b: i() * 6,
                p: i() * 6,
                t: 0
            });
            U.hooks.event && U.hooks.event({
                t: "sharp",
                x: t.x,
                z: t.z,
                k: U.sim.tick
            }, U);
        }
        lists(U, t) {
            let i = [], e = U.m, o = I(.45, 1, e);
            for (let h of this.dust) {
                let r = h.t / h.L;
                i.push(h.x, h.y * t + 1, h.z, h.s * I(.6, 1, e), h.r + h.t * .002, h.a * Math.min(1, h.t / 5) * (1 - r) * (1 - r) * .5 * o, 0, 0);
            }
            if (this.sim && this.sim.page.wind) {
                let h = this.sim.page.wind, r = this.sim, d = U.VP, m = 2;
                for (let l of this.wind) {
                    if (!(l.v > .03)) continue;
                    let X = r.ground(J(l.x, 0, 640), J(l.z, 0, 452.5)) * t + l.y * I(.4, 1, e), p = Math.hypot(h[0], h[1]), f = (L, b, $) => {
                        let M = d[3] * L + d[7] * b + d[11] * $ + d[15];
                        return [ (d[0] * L + d[4] * b + d[8] * $ + d[12]) / M * U.game.asp, (d[1] * L + d[5] * b + d[9] * $ + d[13]) / M, M ];
                    }, u = f(l.x, X, l.z), v = f(l.x + h[0] / p * 3, X, l.z + h[1] / p * 3);
                    u[2] < 6 || i.push(l.x, X, l.z, I(l.l * 1.7, l.l * .62, e), Math.atan2(v[0] - u[0], v[1] - u[1]) - Math.PI / 2, l.v * I(.55, .42, e), 0, 2);
                }
            }
            let a = [ [], [], [] ];
            for (let h of this.stones) a[h.k].push(h.x, h.y * t, h.z, h.s, h.a, 1, h.a * 1.7, 1);
            let s = [];
            for (let h of this.birds) {
                let r = h.up && h.t > 0;
                s.push(h.x, h.y * t + (r ? 0 : .35), h.z, r ? 1.25 : .8, r ? Math.atan2(-h.vx, h.vz) * 1 : h.p * 6, r ? h.f : 0, h.p, 0);
            }
            let n = [];
            for (let h of this.shav) n.push(h.x, h.y * I(.5, 1, t), h.z, h.s * I(.8, 1, e), h.b, 1, h.a, 1);
            return {
                parts: new Float32Array(i),
                rocks: a.map(h => new Float32Array(h)),
                birds: new Float32Array(s),
                shav: new Float32Array(n)
            };
        }
    };
    var se = "__PENCIL_ASSET_1__";
    var ae = "__PENCIL_ASSET_2__";
    var oe = "__PENCIL_ASSET_3__";
    var ne = "__PENCIL_ASSET_4__";
    var FU = k.norm([ -.8, .57, .03 ]), GU = [ .36, -.13 ], he = [ {
        s: .62,
        ms: 0,
        fine: 1024,
        sh: 1024,
        g: 0,
        cs: 5,
        st: 14,
        near: 45
    }, {
        s: .85,
        ms: 4,
        fine: 1024,
        sh: 2048,
        g: 120,
        cs: 4,
        st: 22,
        near: 75
    }, {
        s: 1,
        ms: 4,
        fine: 1536,
        sh: 2048,
        g: 196,
        cs: 3,
        st: 36,
        near: 120
    } ], re = [ [ .055, .056, .062 ], [ .035, .14, .52 ], [ .06, .24, .06 ], [ .88, .56, .03 ] ], Xt = [ [ .47, .012, .01 ], [ .035, .16, .55 ], [ .05, .27, .075 ], [ .9, .58, .035 ] ], KU = (c, U, t, i = [ 0, 1, 0 ], e = 0, o = 1) => {
        let a = k.norm(i), s = k.norm(k.cross(a, Math.abs(a[2]) > .9 ? [ 1, 0, 0 ] : [ 0, 0, 1 ])), n = k.cross(s, a), h = Math.cos(e), r = Math.sin(e), d = [ s[0] * h + n[0] * r, s[1] * h + n[1] * r, s[2] * h + n[2] * r ];
        return n = k.cross(d, a), new Float32Array([ d[0] * o, d[1] * o, d[2] * o, 0, a[0] * o, a[1] * o, a[2] * o, 0, n[0] * o, n[1] * o, n[2] * o, 0, c, U, t, 1 ]);
    }, ce = (c, U) => {
        let t = Math.cos(U), i = Math.sin(U), e = c.slice();
        for (let o = 0; o < 3; o++) {
            let a = c[4 * o + 1], s = c[4 * o + 2];
            e[4 * o + 1] = a * t + s * i, e[4 * o + 2] = -a * i + s * t;
        }
        return e;
    }, OU = (c, U, t, i, e = 1, o = 0) => {
        let a = Math.cos(i), s = Math.sin(i);
        return new Float32Array([ a * e, o * e, -s * e, 0, 0, e, 0, 0, s * e, 0, a * e, 0, c, U, t, 1 ]);
    }, _U = class {
        constructor(U, t = 2, i) {
            this.cv = U;
            let e = this.G = Tt(U, {
                keep: i
            });
            if (!e) throw new Error("nogl");
            let o = this.gl = e.gl;
            this.fx = new ZU, this.ready = !1;
            let a = !!o.getExtension("OES_texture_float_linear"), s = !!o.getExtension("EXT_color_buffer_float");
            this.hf = a ? o.R32F : o.R16F;
            let n = `#define TH(u) texture(tH,u).r\n`, h = this.P = {}, r = (l, X, p) => {
                h[l] = e.prog(X, p.replace("SHRES", String(he[2].sh) + "."), l);
            };
            r("fine1", e.FS, n + Rt), r("fine2", e.FS, St), r("sunv", e.FS, n + Bt), r("ter", ut, At),
            r("pre", ut, Ht), r("desk", It, gt), r("wat", xt, Ft), r("obj", hU(""), MU), r("pen", hU(`#define PEN\n`), MU),
            r("inst", hU(`#define INST\n`), MU), r("spin", hU(`#define INST\n#define SPIN\n`), MU),
            r("walk", hU(`#define WALK\n`), MU), r("wing", hU(`#define INST\n#define WING\n`), MU),
            r("objD", hU(""), xU), r("penD", hU(`#define PEN\n`), xU), r("instD", hU(`#define INST\n`), xU),
            r("walkD", hU(`#define WALK\n`), xU), r("tree", pt(""), vt), r("treeF", pt(`#define FAR\n`), vt),
            r("grass", Ct.replace("SHRES", "2048."), yt), r("sky", e.FS, kt), r("part", Qt, Nt),
            r("cloud", e.FS, wt), r("down", e.FS, jt), r("blur", e.FS, Vt), r("post", e.FS, qt),
            r("fxaa", e.FS, Wt), r("ink", Yt, Zt), r("bake", Z + "layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;layout(location=4)in vec3 aC;uniform vec4 uAn;out vec2 vU;out vec3 vC,vN;flat out float vM;void main(){float c=cos(uAn.x),s=sin(uAn.x);vec3 p=aP;p.xz=mat2(c,-s,s,c)*p.xz;vN=aN;vN.xz=mat2(c,-s,s,c)*vN.xz;vU=aU;vC=aC;vM=aM;gl_Position=vec4(p.x*2.,p.y*2.-1.,-p.z*.9,1.);}", "in vec2 vU;in vec3 vC,vN;flat in float vM;out vec4 o;uniform sampler2D tT;void main(){if(vM<.5){o=vec4(vec3(.10,.075,.052)*vC,1.);return;}vec4 t=texture(tT,vU);if(t.a<.4)discard;o=vec4(t.rgb*vC*(.82+.3*vN.y),1.);}");
            let d = {
                wrap: o.REPEAT
            };
            this.tH = e.tex(513, 363, this.hf), this.tW = e.tex(256, 181, o.RGBA16F), this.tE = e.tex(256, 181, o.RG16F),
            this.tF = e.tex(256, 181, o.RGBA16F), this.tS = e.tex(513, 363, o.RG8), this.fS = e.fbo(this.tS),
            this.tI = e.tex(2048, 1448, o.RGBA8, {
                min: o.LINEAR_MIPMAP_LINEAR,
                mips: 11
            }), this.fI = e.fbo(this.tI), this.wd = new Float32Array(46336 * 4), this.ed = new Float32Array(46336 * 2),
            this.fd = new Float32Array(46336 * 4), this.fresh = new Float32Array(46336), this.lm = new Float32Array(46336),
            this.fdn = new Float32Array(46336);
            {
                let X = new Uint8Array(262144), p = nU(5);
                for (let u = 0; u < X.length; u++) X[u] = p() * 256;
                let f = this.tNz = e.tex(256, 256, o.RGBA8, {
                    min: o.LINEAR_MIPMAP_LINEAR,
                    wrap: o.REPEAT,
                    mips: 9
                });
                o.texSubImage2D(o.TEXTURE_2D, 0, 0, 0, 256, 256, o.RGBA, o.UNSIGNED_BYTE, X), o.generateMipmap(o.TEXTURE_2D);
            }
            {
                let X = new Uint8Array(1048576), p = (b, $, M, P, E) => G((b % P + P) % P + E * 131, ($ % P + P) % P * 57 + (M % P + P) % P * 911 + E * 7), f = (b, $, M, P, E) => {
                    let D = Math.floor(b), T = Math.floor($), S = Math.floor(M), B = b - D, A = $ - T, H = M - S;
                    B = B * B * (3 - 2 * B), A = A * A * (3 - 2 * A), H = H * H * (3 - 2 * H);
                    let F = 0;
                    for (let x = 0; x < 8; x++) F += p(D + (x & 1), T + (x >> 1 & 1), S + (x >> 2), P, E) * (x & 1 ? B : 1 - B) * (x >> 1 & 1 ? A : 1 - A) * (x >> 2 ? H : 1 - H);
                    return F;
                }, u = (b, $, M, P, E) => {
                    let D = Math.floor(b), T = Math.floor($), S = Math.floor(M), B = 9;
                    for (let A = -1; A < 2; A++) for (let H = -1; H < 2; H++) for (let F = -1; F < 2; F++) {
                        let x = D + F, V = T + H, w = S + A, z = x + p(x, V, w, P, E) - b, _ = V + p(x, V, w, P, E + 1) - $, sU = w + p(x, V, w, P, E + 2) - M, N = z * z + _ * _ + sU * sU;
                        N < B && (B = N);
                    }
                    return 1 - Math.sqrt(B);
                }, v = 0;
                for (let b = 0; b < 64; b++) for (let $ = 0; $ < 64; $++) for (let M = 0; M < 64; M++) {
                    let P = M / 64, E = $ / 64, D = b / 64, T = f(P * 4, E * 4, D * 4, 4, 1) * .55 + f(P * 8, E * 8, D * 8, 8, 2) * .3 + f(P * 16, E * 16, D * 16, 16, 3) * .15, S = u(P * 4, E * 4, D * 4, 4, 10), B = u(P * 7, E * 7, D * 7, 7, 20);
                    X[v++] = J((T * .55 + S * .55) * 235, 0, 255), X[v++] = J((f(P * 5, E * 5, D * 5, 5, 6) * .6 + f(P * 11, E * 11, D * 11, 11, 7) * .4) * 255, 0, 255),
                    X[v++] = J((B * .75 + T * .3) * 255, 0, 255), X[v++] = 255;
                }
                let L = o.createTexture();
                o.bindTexture(o.TEXTURE_3D, L), o.texImage3D(o.TEXTURE_3D, 0, o.RGBA8, 64, 64, 64, 0, o.RGBA, o.UNSIGNED_BYTE, X);
                for (let [b, $] of [ [ o.TEXTURE_MIN_FILTER, o.LINEAR ], [ o.TEXTURE_MAG_FILTER, o.LINEAR ], [ o.TEXTURE_WRAP_S, o.REPEAT ], [ o.TEXTURE_WRAP_T, o.REPEAT ], [ o.TEXTURE_WRAP_R, o.REPEAT ] ]) o.texParameteri(o.TEXTURE_3D, b, $);
                this.t3 = {
                    t: L,
                    d3: 1
                };
            }
            this.tSh0 = e.tex(1, 1, o.DEPTH_COMPONENT24), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_COMPARE_MODE, o.COMPARE_REF_TO_TEXTURE),
            this.treeArt(), this.meshes();
            let m = (l, X) => new Promise(p => {
                let f = new Image;
                f.onload = () => {
                    let u = Math.log2(f.width) + 1 | 0, v = e.tex(f.width, f.height, X ? o.SRGB8_ALPHA8 : o.RGBA8, {
                        min: o.LINEAR_MIPMAP_LINEAR,
                        wrap: o.REPEAT,
                        mips: u
                    });
                    o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL, !0), o.texSubImage2D(o.TEXTURE_2D, 0, 0, 0, o.RGBA, o.UNSIGNED_BYTE, f),
                    o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL, !1), o.generateMipmap(o.TEXTURE_2D), e.an && o.texParameterf(o.TEXTURE_2D, e.an.TEXTURE_MAX_ANISOTROPY_EXT, this.q > 1 && !i ? 8 : X ? 2 : 1),
                    p(v);
                }, f.src = l;
            });
            this.setQ(t), this.load = Promise.all([ m(se, 1), m(ae), m(oe, 1), m(ne) ]).then(l => {
                [this.tGa, this.tGn, this.tRa, this.tRn] = l, this.ready = !0;
            });
        }
        treeArt() {
            let {G: U, gl: t} = this, i = 512, e = (u, v, L) => {
                let b = document.createElement("canvas");
                b.width = u, b.height = v;
                let $ = b.getContext("2d", {
                    willReadFrequently: !0
                });
                L($);
                let M = $.getImageData(0, 0, u, v), P = M.data, E = 0, D = 0, T = 0, S = 0;
                for (let A = 0; A < P.length; A += 4) P[A + 3] > 200 && (E += P[A], D += P[A + 1],
                T += P[A + 2], S++);
                E /= S, D /= S, T /= S;
                for (let A = 0; A < P.length; A += 4) P[A + 3] < 90 && (P[A] = E, P[A + 1] = D,
                P[A + 2] = T);
                let B = U.tex(u, v, t.SRGB8_ALPHA8, {
                    min: t.LINEAR_MIPMAP_LINEAR,
                    mips: Math.log2(Math.max(u, v)) + 1 | 0
                });
                return t.texSubImage2D(t.TEXTURE_2D, 0, 0, 0, u, v, t.RGBA, t.UNSIGNED_BYTE, P),
                t.generateMipmap(t.TEXTURE_2D), B;
            }, o = nU(9), a = (u, v) => u + (v - u) * o();
            this.tT = e(i, i, u => {
                u.lineCap = "round";
                let v = (L, b, $, M, P) => {
                    let E = L + Math.cos($) * M, D = b + Math.sin($) * M;
                    u.strokeStyle = `rgb(${a(62, 84) | 0},${a(48, 62) | 0},34)`, u.lineWidth = P, u.beginPath(),
                    u.moveTo(L, b), u.lineTo(E, D), u.stroke();
                    for (let T = 0; T < M; T += 1.15) {
                        let S = L + Math.cos($) * T, B = b + Math.sin($) * T, A = a(9, 16) * (1 - .35 * T / M);
                        for (let H of [ -1, 1 ]) {
                            let F = $ + H * a(.5, 1.15), x = a(.55, 1.25);
                            u.strokeStyle = `rgb(${36 * x + 12 | 0},${74 * x + 8 | 0},${38 * x | 0})`, u.lineWidth = a(1.2, 2.3),
                            u.beginPath(), u.moveTo(S, B), u.lineTo(S + Math.cos(F) * A, B + Math.sin(F) * A),
                            u.stroke();
                        }
                    }
                };
                v(4, 128, 0, 488, 5);
                for (let L = 20; L < 440; L += 17) for (let b of [ -1, 1 ]) {
                    let $ = (1 - L / 505) * 150 * a(.75, 1.1) + 14;
                    v(L, 128, b * a(.72, 1), Math.min($, 116 / Math.sin(.9)), 2.5);
                }
                for (let L = 0; L < 520; L++) {
                    let b = o() * 6.28, $ = Math.pow(o(), .55), M = 256 + Math.cos(b) * $ * 226, P = 384 + Math.sin(b) * $ * 112, E = a(.6, 1.3), D = a(7, 13);
                    u.fillStyle = `rgb(${70 * E | 0},${98 * E | 0},${38 * E | 0})`, u.beginPath(), u.ellipse(M, P, D, D * .55, o() * 6.28, 0, 6.3),
                    u.fill();
                }
            }), this.tD = e(1024, 512, u => {
                u.lineCap = "round", u.lineJoin = "round";
                for (let v = 0; v < 4; v++) for (let L = 0; L < 2; L++) {
                    let b = v * 256 + 128, $ = L * 256 + 20, M = L * 256 + 236;
                    if (u.lineWidth = 13, u.strokeStyle = "#5b4632", u.beginPath(), u.moveTo(b, $),
                    u.lineTo(b + a(-4, 4), $ + 80), u.stroke(), u.strokeStyle = "#2f7a34", u.lineWidth = 14,
                    u.beginPath(), L) for (let P = 0; P < 46; P++) {
                        let E = P * .83, D = 22 + 42 * Math.abs(Math.sin(P * .51)), T = b + Math.cos(E) * D * 1.15, S = $ + 132 + Math.sin(E) * D * 1.2;
                        P ? u.lineTo(T, S) : u.moveTo(T, S);
                    } else {
                        let P = 1;
                        u.moveTo(b - 74, $ + 58);
                        for (let E = 1; E < 9; E++) {
                            let D = 74 * (1 - E / 9.2);
                            u.lineTo(b + P * D + a(-7, 7), $ + 58 + E * 17.5), P = -P;
                        }
                        u.lineTo(b, M - 4);
                    }
                    u.stroke();
                }
            });
            let s = [], n = (u, v, L, b, $, M, P, E, D) => {
                for (let [T, S] of [ [ u, 0 ], [ v, 1 ], [ L, 2 ], [ u, 0 ], [ L, 2 ], [ b, 3 ] ]) {
                    let B = S === 0 || S === 3 ? P : E, A = $[S];
                    s.push(T[0], T[1], T[2], A[0], A[1], A[2], M[S][0], M[S][1], D, B[0], B[1], B[2]);
                }
            }, h = (u, v) => {
                let L = new O;
                L.lathe([ [ v, -.03 ], [ v * .8, .1 ], [ v * .45, u * .6 ], [ .002, u ] ], 6, 0, [ 1, 1, 1 ]),
                s.push(...L.d);
            };
            h(.93, .024);
            let r = nU(4);
            for (let u = 0; u < 13; u++) {
                let v = u / 12, L = .1 + .86 * Math.pow(v, .92), b = (.285 * Math.pow(1 - v, .82) + .028) * (.9 + .2 * r()), $ = u > 10 ? 4 : 6;
                for (let M = 0; M < $; M++) {
                    let P = (M + r() * .5 + u * .37) / $ * 6.283, E = I(.42, -.35, v) + r() * .16, D = Math.cos(P), T = Math.sin(P), S = b * .4 + .012, B = D * b, A = T * b, H = L - E * b, F = -T * S, x = D * S, V = .22 * S, w = [ D * .35, .85, T * .35 ], z = [ D * .72, .62, T * .72 ], _ = [ F * .5, L - V, x * .5 ], sU = [ -F * .5, L - V, -x * .5 ], N = [ B + F, H - V * 2, A + x ], bU = [ B - F, H - V * 2, A - x ], DU = .3 + .25 * v, UU = .92 + .22 * r();
                    n(_, N, bU, sU, [ w, z, z, w ], [ [ .01, .005 ], [ .99, .005 ], [ .99, .495 ], [ .01, .495 ] ], [ DU, DU, DU ], [ UU, UU, UU * .96 ], 1);
                }
            }
            this.mSpr = U.instanced(U.mesh(s), 2);
            let d = this.mSpr;
            s.length = 0, h(.6, .04);
            for (let u = 0; u < 130; u++) {
                let v = r() * 2 - 1, L = r() * 6.283, b = Math.pow(r(), .38), $ = Math.sqrt(1 - v * v), M = [ Math.cos(L) * $, v, Math.sin(L) * $ ], P = [ M[0] * b * .265, .625 + M[1] * b * .31, M[2] * b * .265 ], E = r() * 6.283, D = r() * 2 - 1, T = k.norm([ Math.cos(E), D, Math.sin(E) ]), S = k.norm(k.cross(T, [ .3, 1, .2 ])), B = .066 + .042 * r(), A = (V, w) => [ P[0] + (T[0] * V + S[0] * w) * B * 1.35, P[1] + (T[1] * V + S[1] * w) * B * 1.1, P[2] + (T[2] * V + S[2] * w) * B * 1.35 ], H = (.42 + .62 * b) * (.85 + .25 * v) * (.85 + .3 * r()), F = k.norm([ M[0], M[1] + .35, M[2] ]), x = [ H * 1.05, H, H * .9 ];
                n(A(-1, -1), A(1, -1), A(1, 1), A(-1, 1), [ F, F, F, F ], [ [ .02, .505 ], [ .98, .505 ], [ .98, .995 ], [ .02, .995 ] ], x, x, 2);
            }
            this.mBro = U.instanced(U.mesh(s), 2);
            let m = [], l = (u, v, L, b, $, M, P) => {
                let E = P ? [ [ -1, 0, -1, 0, 0 ], [ 1, 0, -1, 1, 0 ], [ 1, 0, 1, 1, 1 ], [ -1, 0, 1, 0, 1 ] ] : [ [ -1, 0, 0, 0, 0 ], [ 1, 0, 0, 1, 0 ], [ 1, 1, 0, 1, 1 ], [ -1, 1, 0, 0, 1 ] ];
                for (let D of [ 0, 1, 2, 0, 2, 3 ]) m.push(E[D][0], E[D][1], E[D][2], 0, 1, 0, E[D][3], E[D][4], P, 1, 1, 1);
            };
            l(0, 0, 0, 0, 0, 0, 0), l(0, 0, 0, 0, 0, 0, 1), this.mFar = U.instanced(U.mesh(m), 2);
            let X = this.tB = U.tex(1024, 1024, t.SRGB8_ALPHA8, {
                min: t.LINEAR_MIPMAP_LINEAR,
                mips: 11
            }), p = t.createRenderbuffer();
            t.bindRenderbuffer(t.RENDERBUFFER, p), t.renderbufferStorage(t.RENDERBUFFER, t.DEPTH_COMPONENT24, 1024, 1024);
            let f = U.fbo(X);
            t.framebufferRenderbuffer(t.FRAMEBUFFER, t.DEPTH_ATTACHMENT, t.RENDERBUFFER, p),
            t.clearColor(.03, .055, .02, 0), t.clear(16640), t.enable(t.DEPTH_TEST);
            for (let u = 0; u < 4; u++) for (let v = 0; v < 2; v++) t.viewport(u * 256, v * 512, 256, 512),
            U.use(this.P.bake, {
                uAn: [ u * 1.3, 0, 0, 0 ],
                tT: this.tT
            }), U.draw(v ? this.mBro : d);
            t.bindTexture(t.TEXTURE_2D, X.t), t.generateMipmap(t.TEXTURE_2D), t.bindFramebuffer(t.FRAMEBUFFER, null),
            t.deleteFramebuffer(f.f), t.deleteRenderbuffer(p);
        }
        meshes() {
            let {G: U, gl: t} = this, i = 32, e = [], o = [];
            for (let s = 0; s <= i; s++) for (let n = 0; n <= i; n++) e.push(n / i, s / i);
            for (let s = 0; s < i; s++) for (let n = 0; n < i; n++) {
                let h = s * (i + 1) + n;
                o.push(h, h + i + 1, h + 1, h + 1, h + i + 1, h + i + 2);
            }
            let a = (s, n) => {
                let h = t.createVertexArray();
                t.bindVertexArray(h);
                let r = t.createBuffer();
                if (t.bindBuffer(t.ARRAY_BUFFER, r), t.bufferData(t.ARRAY_BUFFER, new Float32Array(s), t.STATIC_DRAW),
                t.enableVertexAttribArray(0), t.vertexAttribPointer(0, 2, t.FLOAT, !1, 0, 0), n) {
                    let d = t.createBuffer();
                    t.bindBuffer(t.ELEMENT_ARRAY_BUFFER, d), t.bufferData(t.ELEMENT_ARRAY_BUFFER, new Uint32Array(n), t.STATIC_DRAW);
                }
                return t.bindVertexArray(null), {
                    va: h,
                    n: n ? n.length : s.length / 2,
                    idx: !!n
                };
            };
            this.mTile = a(e, o), this.mQuad = a([ -1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1 ]),
            this.mPart = U.instanced(a([ -1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1 ]), 2), this.mInk = U.instanced(a([ -1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1 ]), 2),
            this.mHouse = U.mesh(YU()), this.mCot = [ U.instanced(U.mesh(YU({
                wall: [ .74, .7, .6 ],
                roof: [ .24, .2, .19 ]
            })), 2), U.instanced(U.mesh(YU({
                wall: [ .6, .47, .36 ],
                roof: [ .33, .14, .09 ]
            })), 2) ], this.mLamp = U.instanced(U.mesh(Gt()), 2), this.mBoat = U.mesh(Kt()),
            this.mTrav = U.mesh(Ot()), this.mPen = U.mesh(_t()), this.mEr = U.mesh(Ue()), this.mRock = [ 1, 2, 3 ].map(s => U.instanced(U.mesh(te(s)), 2)),
            this.mShav = U.instanced(U.mesh(ee()), 2), this.mBird = U.instanced(U.mesh(ie()), 2);
            {
                let s = new O, n = [ .42, .43, .45 ];
                s.box(-13, 0, -21, 13, 17, 21, 8, n), s.at(0, 17.2, 2, .1, 0, 0).box(-9, 0, -20, 9, 1.4, 14, 8, [ .66, .67, .7 ]).at(1, 18.8, -4).lathe([ [ 4.4, 0 ], [ 4.4, 1.3 ], [ 0, 1.4 ] ], 14, 8, [ .5, .4, .22 ]).o(),
                this.mSharp = U.mesh(s.d);
            }
        }
        setQ(U) {
            if (this.q === U && this.F) return;
            this.q = U;
            let t = this.Q = he[U], {G: i, gl: e} = this, o = this.tF1, a = this.tN;
            for (let n of [ o, a, this.tSh ]) n && e.deleteTexture(n.t);
            let s = Math.round(t.fine * 452.5 / 640);
            this.tF1 = i.tex(t.fine, s, e.getExtension("EXT_color_buffer_float") ? e.RG32F : e.RG16F, {
                min: e.NEAREST,
                mag: e.NEAREST
            }), this.fF1 = i.fbo(this.tF1), this.tN = i.tex(t.fine, s, e.RGBA16F), this.fN = i.fbo(this.tN),
            this.tSh = i.tex(t.sh, t.sh, e.DEPTH_COMPONENT24), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_COMPARE_MODE, e.COMPARE_REF_TO_TEXTURE),
            this.tSh.depth = 1, this.fSh = i.fbo(this.tSh), this.size(), this.all = !0;
        }
        size() {
            let {G: U, gl: t, Q: i} = this, e = Math.max(16, Math.round(this.cv.width * i.s)), o = Math.max(16, Math.round(this.cv.height * i.s));
            if (this.F) {
                for (let n of this.F.tx) t.deleteTexture(n.t);
                for (let n of this.F.rb) t.deleteRenderbuffer(n);
            }
            let a = this.F = {
                w: e,
                h: o,
                tx: [],
                rb: []
            }, s = (n, h, r, d) => {
                let m = U.tex(Math.max(2, n | 0), Math.max(2, h | 0), r, d);
                return a.tx.push(m), m;
            };
            if (a.c = s(e, o, t.RGBA16F), a.d = s(e, o, t.DEPTH_COMPONENT24, {
                min: t.NEAREST,
                mag: t.NEAREST
            }), a.d.depth = 1, a.res = U.fbo(a.c, a.d), a.o = s(e, o, t.RGBA8), a.fo = U.fbo(a.o),
            i.ms) {
                let n = t.createFramebuffer();
                t.bindFramebuffer(t.FRAMEBUFFER, n);
                let h = (r, d) => {
                    let m = t.createRenderbuffer();
                    t.bindRenderbuffer(t.RENDERBUFFER, m), t.renderbufferStorageMultisample(t.RENDERBUFFER, i.ms, r, e, o),
                    t.framebufferRenderbuffer(t.FRAMEBUFFER, d, t.RENDERBUFFER, m), a.rb.push(m);
                };
                h(t.RGBA16F, t.COLOR_ATTACHMENT0), h(t.DEPTH_COMPONENT24, t.DEPTH_ATTACHMENT), a.ms = {
                    f: n,
                    w: e,
                    h: o
                }, t.checkFramebufferStatus(t.FRAMEBUFFER) !== t.FRAMEBUFFER_COMPLETE && (a.ms = null);
            }
            a.ms || (a.ms = a.res), a.k = s(e / i.cs, o / i.cs, t.RGBA16F), a.fk = U.fbo(a.k),
            a.b1 = s(e / 4, o / 4, t.RGBA16F), a.f1 = U.fbo(a.b1), a.b1b = s(e / 4, o / 4, t.RGBA16F),
            a.f1b = U.fbo(a.b1b), a.b2 = s(e / 16, o / 16, t.RGBA16F), a.f2 = U.fbo(a.b2), a.b2b = s(e / 16, o / 16, t.RGBA16F),
            a.f2b = U.fbo(a.b2b);
        }
        newPage(U) {
            this.sim = U, this.boul = null, this.all = !0, this.inkS = 0, this.inkP = 0, this.fresh && this.fresh.fill(0);
            let {gl: t} = this;
            t.bindFramebuffer(t.FRAMEBUFFER, this.fI.f), t.clearColor(0, 0, 0, 0), t.clear(t.COLOR_BUFFER_BIT),
            this.inkDirty = !0, this.fx.reset(U), this.lampN = -1;
        }
        boulders(U, t) {
            if (!this.boul) {
                let e = nU((U.page.seed || 1) * 31 + 7), o = this.boul = [];
                for (let a = 0; a < 2600 && o.length < 330; a++) {
                    let s = 18 + e() * 604, n = 18 + e() * (452.5 - 36), h = G(s / 34 | 0, n / 34 | 0), r = U.slope(s, n);
                    if (h < .62 && r < .3 || r > 1 || U.house && Math.hypot(s - U.house.x, n - U.house.z) < 16) continue;
                    let d = 1 + (e() * 3 | 0), m = Math.pow(e(), 3) * 1.5 + .22;
                    for (let l = 0; l < d; l++) o.push([ s + (e() - .5) * 5 * (l ? 1 : 0), n + (e() - .5) * 5 * (l ? 1 : 0), m * (l ? .3 + .4 * e() : 1), e() * 6.28, e() * 3 | 0 ]);
                }
            }
            let i = [ [], [], [] ];
            for (let e of this.boul) {
                let o = (e[1] / 1.25 | 0) * 513 + (e[0] / 1.25 | 0);
                U.er[o] > .4 || i[e[4]].push(e[0], U.h[o] * t - e[2] * .15, e[1], e[2], e[3], 1, 0, 1);
            }
            return i.map(e => new Float32Array(e));
        }
        tick(U) {
            let t = this.sim, i = this.fresh, e = t.anim;
            if (e) for (let o = Math.max(0, e[1] >> 1); o <= Math.min(180, e[3] >> 1); o++) for (let a = Math.max(0, e[0] >> 1); a <= Math.min(255, e[2] >> 1); a++) {
                let s = (2 * o + 1) * 513 + 2 * a + 1, n = Math.abs(t.T[s] - t.h[s]) * .3, h = o * 256 + a;
                n > i[h] && (i[h] = Math.min(1.1, n));
            }
            for (let o = 0; o < 46336; o++) i[o] > 0 && (i[o] = Math.max(0, i[o] - .0105));
            this.fx.tick(U, FU);
        }
        fields(U, t) {
            let {gl: i, wd: e, ed: o, fd: a, fresh: s, lm: n, fdn: h} = this, {bed: r, d: d, vx: m, vz: l, treeD: X, er: p, wind: f} = U;
            for (let L = 0; L < 46336; L++) {
                let b = L % 256, $ = L / 256 | 0, M = d[L], P = L * 4, E = r[L] + M, D = M > .03 ? 1 : 0;
                if (M <= .03) {
                    let T = 0, S = 0, B = 0;
                    for (let A = -2; A <= 2; A++) for (let H = -2; H <= 2; H++) {
                        let F = L + H + A * 256;
                        b + H < 0 || $ + A < 0 || b + H >= 256 || $ + A >= 181 || d[F] <= .03 || (B++, Math.abs(A) < 2 && Math.abs(H) < 2 && (T += r[F] + d[F],
                        S++));
                    }
                    E = S ? Math.min(T / S, r[L] + 1.5) : r[L] - .6, D = B / 14;
                }
                e[P] = M, e[P + 1] = m[L], e[P + 2] = Math.min(1, D), e[P + 3] = E, o[2 * L] = p[(2 * $ + 1) * 513 + 2 * b + 1],
                o[2 * L + 1] = l[L];
            }
            if (this.lampN !== U.lamps.length + (U.house ? 1 : 0) + "|" + U.lamps.filter(L => L.dead).length || this.lampAge > 0) {
                let L = U.lamps.filter($ => !$.dead);
                this.lampAge = L.some($ => U.tick - $.born < 70) ? 1 : 0, this.lampN = U.lamps.length + (U.house ? 1 : 0) + "|" + (U.lamps.length - L.length),
                n.fill(0);
                let b = ($, M, P, E) => {
                    for (let D = Math.max(0, (M - P) / 2.5 | 0); D <= Math.min(180, (M + P) / 2.5); D++) for (let T = Math.max(0, ($ - P) / 2.5 | 0); T <= Math.min(255, ($ + P) / 2.5); T++) {
                        let S = Math.hypot((T + .5) * 2.5 - $, (D + .5) * 2.5 - M) / P;
                        if (S < 1) {
                            let B = E * (1 - S) * (1 - S) * (1 + 1.2 * Math.exp(-S * 9));
                            n[D * 256 + T] = Math.min(1.7, n[D * 256 + T] + B);
                        }
                    }
                };
                for (let $ of L) b($.x, $.z, $.k ? 46 : 41, 1.25 * C(0, 60, U.tick - $.born));
                if (U.house && b(U.house.x, U.house.z, 60, 1.35), U.page.glow) for (let $ of U.page.glow) b($[0], $[1], $[2], .6);
            }
            let u = U.over === "home" && U.page.night ? (U.tick - U.overT) / 60 : 0;
            if (this.ftick === void 0 || U.tick - this.ftick > 6 || U.tick < this.ftick) {
                this.ftick = U.tick;
                let L = this.tb2 || (this.tb2 = new Float32Array(46336)), b = this.tgr || (this.tgr = new Float32Array(46336));
                b.fill(0);
                for (let $ of U.trees) if (!$.dead) {
                    let M = C(0, 130, U.tick - $.born);
                    M > 0 && (b[U.wc($.x, $.z)] += M);
                }
                for (let $ = 1; $ < 180; $++) for (let M = 1; M < 255; M++) {
                    let P = $ * 256 + M;
                    L[P] = b[P] * .5 + (b[P - 1] + b[P + 1] + b[P - 256] + b[P + 256]) * .28 + (b[P - 1 - 256] + b[P + 1 - 256] + b[P - 1 + 256] + b[P + 1 + 256]) * .17;
                }
                h.set(L);
            }
            for (let L = 0; L < 46336; L++) {
                let b = L * 4;
                a[b] = Math.min(1, h[L]), a[b + 1] = s[L];
                let $ = n[L];
                if (u) {
                    let M = Math.hypot((L % 256 + .5) * 2.5 - U.house.x, ((L / 256 | 0) + .5) * 2.5 - U.house.z);
                    $ = Math.max($, .85 * C(u * 150, u * 150 - 90, M));
                }
                a[b + 2] = $, a[b + 3] = U.page.wind ? f[L] : 0;
            }
            let v = (L, b, $) => {
                i.bindTexture(i.TEXTURE_2D, L.t), i.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, 256, 181, b, i.FLOAT, $);
            };
            v(this.tW, i.RGBA, e), v(this.tE, i.RG, o), v(this.tF, i.RGBA, a);
        }
        land(U, t) {
            let {G: i, gl: e, P: o} = this, a = U.upd;
            if (this.all && (a = [ 0, 0, 512, 362 ], this.all = !1), a) {
                U.upd = null, e.bindTexture(e.TEXTURE_2D, this.tH.t);
                let s = a[2] - a[0] + 1, n = a[3] - a[1] + 1;
                e.pixelStorei(e.UNPACK_ROW_LENGTH, 513), e.texSubImage2D(e.TEXTURE_2D, 0, a[0], a[1], s, n, e.RED, e.FLOAT, U.h, a[1] * 513 + a[0]),
                e.pixelStorei(e.UNPACK_ROW_LENGTH, 0), e.disable(e.DEPTH_TEST), e.disable(e.BLEND),
                e.enable(e.SCISSOR_TEST);
                let h = this.tN.w / 513, r = Math.max(0, (a[0] - 3) * h | 0), d = Math.max(0, (a[1] - 3) * h | 0), m = Math.min(this.tN.w - r, (s + 7) * h | 0), l = Math.min(this.tN.h - d, (n + 7) * h | 0);
                e.scissor(r, d, m, l), i.to(this.fF1), i.use(o.fine1, {
                    tH: this.tH
                }), i.full(), i.to(this.fN), i.use(o.fine2, {
                    tF1: this.tF1
                }), i.full(), e.disable(e.SCISSOR_TEST), this.shR = this.shR ? [ Math.min(this.shR[0], a[0]), Math.min(this.shR[1], a[1]), Math.max(this.shR[2], a[2]), Math.max(this.shR[3], a[3]) ] : a.slice();
            }
            if (this.shR || Math.abs((this.shRel || 0) - t) > .01) {
                let s = Math.abs((this.shRel || 0) - t) > .01, n = this.shR;
                if (e.disable(e.DEPTH_TEST), e.disable(e.BLEND), i.to(this.fS), !s) {
                    e.enable(e.SCISSOR_TEST);
                    let h = 170, r = Math.max(0, n[0] - 45), d = Math.max(0, n[1] - 45), m = Math.min(513, n[2] + h), l = Math.min(363, n[3] + h * .7 | 0);
                    e.scissor(r, d, m - r, l - d);
                }
                i.use(o.sunv, {
                    tH: this.tH,
                    uSun: FU,
                    uR: t
                }), i.full(), e.disable(e.SCISSOR_TEST), this.shR = null, this.shRel = t;
            }
        }
        ink(U) {
            let {G: t, gl: i, P: e} = this, o = [], a = [ 1.9, 3, 2.8, 2.6 ];
            for (;this.inkS < U.strokes.length; this.inkS++, this.inkP = 0) {
                let s = U.strokes[this.inkS], n = s.pts.length / 3;
                for (s.c; this.inkP < n; this.inkP++) {
                    let h = this.inkP, r = Math.max(0, h - 1), d = s.pts[3 * h + 2];
                    s.c !== 3 && o.push(s.pts[3 * r], s.pts[3 * r + 1], s.pts[3 * h], s.pts[3 * h + 1], a[s.c] * (s.c ? 1 : .9 + 1 * d), s.c ? .45 : .35 + .6 * d, s.c, 0);
                }
                if (!s.done || this.inkS === U.strokes.length - 1 && U.cur === s) break;
                if (this.inkS === U.strokes.length - 1) {
                    this.inkS++, this.inkP = 0;
                    break;
                }
            }
            for (;((this.inkL || 0) < U.lamps.length || this.inkL > U.lamps.length) && !((this.inkL > U.lamps.length || this.inkL === void 0) && (this.inkL = 0,
            !U.lamps.length)); this.inkL++) {
                let s = U.lamps[this.inkL];
                for (let n = 0; n < 3; n++) o.push(s.x - 2 + n * 1.6, s.z - 1.6, s.x - 1.6 + n * 1.6, s.z + 1.8, 2.2, .8, 3, 0);
            }
            !o.length && !this.inkDirty || (this.inkDirty = !1, o.length && (i.disable(i.DEPTH_TEST),
            i.enable(i.BLEND), i.blendFunc(i.ONE_MINUS_DST_COLOR, i.ONE), t.to(this.fI), t.use(e.ink, {
                tNz: this.tNz
            }), t.draw(this.mInk, o.length / 8, new Float32Array(o)), i.disable(i.BLEND)), i.bindTexture(i.TEXTURE_2D, this.tI.t),
            i.generateMipmap(i.TEXTURE_2D));
        }
        frame(U) {
            if (!this.ready) return;
            let {G: t, gl: i, P: e, Q: o, F: a} = this, s = U.sim, n = U.m, h = U.relief, r = U.time, d = U.film || {}, m = U.night, l = U.view;
            this.fields(s, r), this.land(s, h), this.ink(s);
            let X = (R, g, Y) => R.map((mU, oU) => I(mU, g[oU], Y)), p = C(.12, .5, m) * (1 - C(.5, .85, m)), f = C(.35, .95, m), u = X(X([ 6.3, 5.25, 3.85 ], [ 3.3, 1.55, .62 ], p), [ .13, .19, .36 ], f), v = X(X([ .42, .62, 1.02 ], [ .5, .47, .62 ], p), [ .03, .048, .105 ], f), L = X(X([ .5, .68, .95 ], [ .66, .42, .34 ], p), [ .012, .021, .046 ], f), b = X(X([ 1.55, 1.32, 1.02 ], [ 1.5, .62, .24 ], p), [ .03, .045, .08 ], f), $ = X([ .23, .22, .13 ], [ .01, .012, .02 ], f), M = X([ 4.4, 3.45, 2.35 ], u, n), P = X([ .3, .3, .33 ], v, n), E = X([ .12, .09, .06 ], $, n), D = s.page.wind, T = D ? Math.hypot(...D) : 1, S = D ? [ D[0] / T, D[1] / T, 1, 0 ] : [ .8, .5, .12, 0 ], B = U.pen, A = k.norm([ GU[0] + (B.lx || 0), 1, GU[1] + (B.lz || 0) ]), H = B.show > .02, F = I(520, d.shr || 230, C(.3, .8, n)), x = k.norm(k.sub(l.target, l.eye)), V = k.lerp([ 640 / 2, 0, 452.5 / 2 ], d.shc || [ l.eye[0] + x[0] * 130, 0, l.eye[2] + x[2] * 130 ], C(.3, .8, n)), w = k.add(V, k.mul(FU, 900)), z = jU(w, V, [ 0, 1, 0 ]), _ = 2 * F / o.sh;
            {
                let R = z[12], g = z[13];
                z[12] = Math.round(R / _) * _, z[13] = Math.round(g / _) * _;
            }
            let sU = VU(Mt(-F, F, -F, F, 100, 1700), z), N = {
                uVP: U.VP,
                uIVP: U.IVP,
                uSM: sU,
                uEye: l.eye,
                uSun: FU,
                uSunC: M,
                uSkyC: P,
                uGndC: E,
                uFogC: L,
                uFogS: b,
                uM: n,
                uR: h,
                uT: r,
                uNight: m,
                uShOn: 1,
                tNz: this.tNz,
                tSh: this.tSh,
                tN: this.tN,
                tS: this.tS,
                tE: this.tE,
                tF: this.tF,
                tW: this.tW,
                tI: this.tI,
                uWind: S,
                uGlow: C(.2, .6, m) * .9 + .1,
                uPc: [ 1, 1, 1 ],
                uLead: [ 0, 0, 0 ],
                uLen: 1,
                uLocal: 0,
                uAn: [ 0, 0, 0, 0 ]
            }, bU = [ U.VP[0], U.VP[4], U.VP[8] ], DU = Math.hypot(...bU);
            N.uRight = bU.map(R => R / DU), N.uUpv = k.cross(N.uRight, x);
            let UU = [ [], [] ], uU = [], pU = s.tick, HU = R => R <= 0 ? 0 : R >= 1 ? 1 : 1 - Math.pow(2, -9 * R) * Math.cos(R * 9.5) * (1 - R);
            for (let R of s.trees) {
                let g = HU((pU - R.born) / 150);
                if (R.dead && (g *= 1 - Math.min(1, (pU - R.dead) / 12)), g <= .004) continue;
                let Y = R.x - l.eye[0], mU = s.ground(R.x, R.z) * h, oU = R.z - l.eye[2], CU = Y * Y + oU * oU + (mU - l.eye[1]) ** 2, IU = Y * x[0] + (mU - l.eye[1]) * x[1] + oU * x[2], TU = IU > -20, RU = n > .6 && CU < o.near * o.near && IU > -12;
                (RU ? UU[R.k] : uU).push(R.x, mU, R.z, R.s, R.v * 6.283, g, R.v, R.k);
            }
            this.nT = [ UU[0].length / 8, UU[1].length / 8, uU.length / 8 ];
            let PU = UU.map(R => new Float32Array(R)), et = new Float32Array([ ...uU, ...UU[0], ...UU[1] ]), it = new Float32Array(uU), Et = [], st = [ [], [] ];
            for (let R of s.lamps) {
                let g = HU((pU - R.born) / 90);
                if (R.dead && (g *= 1 - Math.min(1, (pU - R.dead) / 12)), g < .01) continue;
                let Y = s.ground(R.x, R.z) * h;
                (R.k ? st[G(R.x | 0, 5) > .5 ? 1 : 0] : Et).push(R.x, Y, R.z, (R.k ? .95 : 1) * I(1.7, 1, n), R.k ? (R.a / 6.283 - .5) * 1.1 * n : R.a, 1, 0, g);
            }
            let K = s.trav, xe = I(6, 1, C(0, .7, n)), $U = 1.05 * (1 - C(.02, .55, n)), Di = N, lU = [], Fe = s.page.wind ? s.wsample(s.wind, K.x, K.z) : .1;
            if (s.house && !(s.er[(s.house.z / 1.25 | 0) * 513 + (s.house.x / 1.25 | 0)] > .5) && lU.push([ "obj", this.mHouse, {
                uMod: ce(OU(s.house.x, s.ground(s.house.x, s.house.z) * h + .5 * $U, s.house.z, .15 * n, I(2.2, 1, n)), $U),
                uLocal: 1,
                uGlow: .55 + .45 * C(.2, .6, m) + (s.over === "home" ? .6 : 0)
            } ]), s.boat && !s.boat.gone && lU.push([ "obj", this.mBoat, {
                uMod: OU(s.boat.x, s.boat.y * h + (s.boat.on ? .06 * Math.sin(r * 1.7) : 0), s.boat.z, s.boat.a, I(2.4, 1, n)),
                uLocal: 1,
                uGlow: C(.2, .6, m)
            } ]), !K.gone && !(K.home && pU - s.overT > 50) && lU.push([ "walk", this.mTrav, {
                uMod: ce(OU(K.x, K.y * h + $U, K.z, I(K.a + (K.look || 0) * .35, Math.sin(K.a) * 1.2, $U), xe), $U),
                uAn: [ K.phase, J(K.sp / 9, 0, 1.05), (K.up || 0) * .85, J(.12 + K.sp * .035 + Fe * .75, 0, 1) ],
                uLocal: 1
            } ]), H) {
                let R = s.page.free || s.full[B.c] <= 0 ? 1 : J(s.left[B.c] / 150, 0, 1);
                lU.push([ "pen", this.mPen, {
                    uMod: KU(B.x, B.y, B.z, A, B.spin || 0, 1),
                    uPc: Xt[B.c].map(g => g * I(1, .62, n)),
                    uLead: re[B.c],
                    uLen: d.len || I(.12, 1, R)
                } ]);
            }
            if (s.eraser) {
                let R = s.eraser;
                lU.push([ "obj", this.mEr, {
                    uMod: KU(R.x + R.rub * 11 * R.down, R.y - .6 + (1 - R.down) * 4 * Math.sin(r * 1.3), R.z - 26, [ .05 * R.rub, 1, -.16 ], 0, 1)
                } ]);
            }
            if (n < .985) {
                let R = 0;
                for (let g = 0; g < 4; g++) {
                    if (H && g === B.c || s.full[g] <= 0) continue;
                    let Y = s.page.free ? 1 : J(s.left[g] / 150, 0, 1), mU = 60 + g * 52, oU = -.06 + .09 * G(g, 3);
                    lU.push([ "pen", this.mPen, {
                        uMod: KU(692 + 14 * G(g, 9), 8, 40 + g * 34 + 26, [ Math.sin(oU + 1.36), 0, Math.cos(oU + 1.36) ], .5 + g, 1),
                        uPc: Xt[g],
                        uLead: re[g],
                        uLen: I(.05, .55, Y)
                    } ]), R++;
                }
                s.eraser || lU.push([ "obj", this.mEr, {
                    uMod: KU(-92, 0, 330, [ 0, 1, 0 ], .5, 1)
                } ]), lU.push([ "obj", this.mSharp, {
                    uMod: OU(-84, 0, 232, .5)
                } ]);
            }
            let at = [ [ this.mLamp, Et ], [ this.mCot[0], st[0] ], [ this.mCot[1], st[1] ] ].filter(R => R[1].length).map(R => [ R[0], new Float32Array(R[1]) ]), tU = this.fx.lists(U, h);
            if (n > .25) {
                let R = this.boulders(s, h);
                for (let g = 0; g < 3; g++) R[g].length && at.push([ this.mRock[g], R[g] ]);
            }
            t.to(this.fSh), i.enable(i.DEPTH_TEST), i.depthMask(!0), i.depthFunc(i.LEQUAL),
            i.clearDepth(1), i.clear(i.DEPTH_BUFFER_BIT), i.colorMask(!1, !1, !1, !1), i.disable(i.CULL_FACE),
            i.enable(i.POLYGON_OFFSET_FILL), i.polygonOffset(1.5, 3);
            let ot = {
                ...N,
                uVP: sU,
                uShOn: 0,
                uEye: k.add(V, k.mul(FU, 5e3)),
                tSh: this.tSh0
            };
            n > .3 && et.length && (t.use(e.treeF, ot, {
                uDep: 1,
                uFar: 1,
                tB: this.tB,
                tD: this.tD,
                tT: this.tT,
                uM: 1
            }), t.draw(this.mFar, et.length / 8, et));
            for (let [R, g, Y] of lU) t.use(e[R + "D"], ot, Y), t.draw(g);
            for (let [R, g] of at) t.use(e.instD, ot, {
                uLie: $U
            }), t.draw(R, g.length / 8, g);
            i.disable(i.POLYGON_OFFSET_FILL), i.colorMask(!0, !0, !0, !0), i.bindFramebuffer(i.FRAMEBUFFER, a.ms.f),
            i.viewport(0, 0, a.w, a.h), i.clearColor(0, 0, 0, 1), i.clear(i.COLOR_BUFFER_BIT | i.DEPTH_BUFFER_BIT),
            i.depthFunc(i.LEQUAL);
            for (let [R, g, Y] of lU) t.use(e[R], N, Y), t.draw(g);
            for (let [R, g] of at) t.use(e.inst, N, {
                uLocal: 1,
                uLie: $U
            }), t.draw(R, g.length / 8, g);
            if (tU.rocks.length) for (let R = 0; R < 3; R++) tU.rocks[R].length && (t.use(e.spin, N, {
                uLocal: 1
            }), t.draw(this.mRock[R], tU.rocks[R].length / 8, tU.rocks[R]));
            tU.shav.length && (t.use(e.spin, N, {
                uPc: Xt[this.fx.sc || 0]
            }), t.draw(this.mShav, tU.shav.length / 8, tU.shav)), tU.birds.length && n > .3 && (t.use(e.wing, N),
            t.draw(this.mBird, tU.birds.length / 8, tU.birds));
            let nt = [], aU = U.VP;
            for (let R = 0; R < 452.5; R += 40) for (let g = 0; g < 640; g += 40) {
                let Y = 0, mU = 0, oU = 0, CU = 0, IU = 0;
                for (let TU = 0; TU < 8; TU++) {
                    let RU = g + (TU & 1 ? 42 : -2), dt = TU & 2 ? 130 * h : -32 * h, ft = R + (TU & 4 ? 42 : -2), JU = aU[3] * RU + aU[7] * dt + aU[11] * ft + aU[15], bt = aU[0] * RU + aU[4] * dt + aU[8] * ft + aU[12], Dt = aU[1] * RU + aU[5] * dt + aU[9] * ft + aU[13];
                    bt < -JU && Y++, bt > JU && mU++, Dt < -JU && oU++, Dt > JU && CU++, JU < 0 && IU++;
                }
                Y < 8 && mU < 8 && oU < 8 && CU < 8 && IU < 8 && nt.push([ g, R, Math.hypot(g + 20 - l.eye[0], R + 20 - l.eye[2]) ]);
            }
            nt.sort((R, g) => R[2] - g[2]);
            let ht = (R, g) => {
                t.use(R, N, g), i.bindVertexArray(this.mTile.va);
                for (let Y of nt) i.uniform4f(R.U.uTile.l, Y[0], Y[1], 40, 40), i.drawElements(i.TRIANGLES, this.mTile.n, i.UNSIGNED_INT, 0);
            }, Ce = {
                tGa: this.tGa,
                tGn: this.tGn,
                tRa: this.tRa,
                tRn: this.tRn,
                uTip: [ B.x, B.y, B.z, H ? C(6, 0, B.lift * 40) : 0 ]
            };
            if (i.colorMask(!1, !1, !1, !1), ht(e.pre, {}), i.colorMask(!0, !0, !0, !0), ht(e.ter, Ce),
            o.g && n > .63) {
                i.bindVertexArray(t.empty);
                let R = d.grassC || [ l.eye[0] + x[0] * 46, l.eye[2] + x[2] * 46 ], g = d.grassS || .56;
                t.use(e.grass, N, {
                    uG: [ R[0], R[1], g, o.g ]
                }), i.drawArraysInstanced(i.TRIANGLES, 0, 15, o.g * o.g);
            }
            o.ms && i.enable(i.SAMPLE_ALPHA_TO_COVERAGE);
            let rt = {
                uDep: 0,
                tT: this.tT,
                tB: this.tB,
                tD: this.tD
            };
            PU[0].length && (t.use(e.tree, N, rt, {
                uFar: 0
            }), t.draw(this.mSpr, PU[0].length / 8, PU[0])), PU[1].length && (t.use(e.tree, N, rt, {
                uFar: 0
            }), t.draw(this.mBro, PU[1].length / 8, PU[1])), it.length && (t.use(e.treeF, N, rt, {
                uFar: 1
            }), t.draw(this.mFar, it.length / 8, it)), i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),
            t.use(e.desk, N, {
                uDY: -1.4
            }), i.bindVertexArray(this.mQuad.va), i.drawArrays(i.TRIANGLES, 0, 6), i.depthMask(!1),
            t.use(e.sky, N), t.full(), i.enable(i.BLEND), i.blendFuncSeparate(i.SRC_ALPHA, i.ONE_MINUS_SRC_ALPHA, i.ZERO, i.ONE),
            s.anyWater && n > .2 && (i.depthMask(!0), ht(e.wat, {}), i.depthMask(!1)), tU.parts.length && (t.use(e.part, N),
            t.draw(this.mPart, tU.parts.length / 8, tU.parts)), i.disable(i.BLEND), i.depthMask(!0),
            a.ms !== a.res && (i.bindFramebuffer(i.READ_FRAMEBUFFER, a.ms.f), i.bindFramebuffer(i.DRAW_FRAMEBUFFER, a.res.f),
            i.blitFramebuffer(0, 0, a.w, a.h, 0, 0, a.w, a.h, i.COLOR_BUFFER_BIT | i.DEPTH_BUFFER_BIT, i.NEAREST)),
            i.disable(i.DEPTH_TEST);
            let ct = C(.1, .42, n) * (d.cloud === void 0 ? 1 : d.cloud);
            ct > .004 && (t.to(a.fk), t.use(e.cloud, N, {
                tDp: a.d,
                t3: this.t3,
                uHole: d.hole || [ B.x - 0, H ? 58 : 0, B.z, H ? B.show : 0 ],
                uHole2: [ GU[0], GU[1], 0, ct ],
                uCov: d.cov === void 0 ? D ? .6 : .7 : d.cov,
                uSteps: o.st,
                uJ: 1
            }), t.full()), t.to(a.f1b), t.use(e.down, {
                tA: a.c,
                uTh: 2.2
            }), t.full(), t.to(a.f1), t.use(e.blur, {
                tA: a.b1b,
                uD: [ 1.4, 0 ]
            }), t.full(), t.to(a.f1b), t.use(e.blur, {
                tA: a.b1,
                uD: [ 0, 1.4 ]
            }), t.full(), t.to(a.f2), t.use(e.down, {
                tA: a.b1b,
                uTh: 0
            }), t.full(), t.to(a.f2b), t.use(e.blur, {
                tA: a.b2,
                uD: [ 2, 0 ]
            }), t.full(), t.to(a.f2), t.use(e.blur, {
                tA: a.b2b,
                uD: [ 0, 2 ]
            }), t.full(), t.to(a.fo), t.use(e.post, {
                uIVP: U.IVP,
                uEye: l.eye,
                tA: a.c,
                tC: a.k,
                tDp: a.d,
                tB1: a.b1b,
                tB2: a.b2,
                uT: r,
                uM: n,
                uNight: m,
                uExp: (d.exp || 1) * I(1, 1.08, n) * I(1, 1.75, f * n),
                uClouds: ct > .004 ? 1 : 0,
                uDof: 1 - C(0, .3, n),
                uRes: [ a.w, a.h ]
            }), t.full(), t.to(null), t.use(e.fxaa, {
                tA: a.o
            }), t.full();
        }
    };
    var de = c => c < 0 ? -2 * c - 1 : 2 * c, fe = c => c & 1 ? -(c + 1) / 2 : c / 2, ii = c => btoa(String.fromCharCode(...c)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), si = c => Uint8Array.from(atob(c.replace(/-/g, "+").replace(/_/g, "/")), U => U.charCodeAt(0)), le = async (c, U) => new Uint8Array(await new Response(new Blob([ c ]).stream().pipeThrough(U)).arrayBuffer());
    function ai(c, U) {
        let t = c.length / 3, i = new Uint8Array(t);
        i[0] = i[t - 1] = 1;
        let e = [ [ 0, t - 1 ] ];
        for (;e.length; ) {
            let [a, s] = e.pop(), n = 0, h = -1, r = c[3 * a], d = c[3 * a + 1], m = c[3 * s] - r, l = c[3 * s + 1] - d, X = Math.hypot(m, l) || 1e-6;
            for (let p = a + 1; p < s; p++) {
                let f = Math.abs((c[3 * p] - r) * l - (c[3 * p + 1] - d) * m) / X;
                f > n && (n = f, h = p);
            }
            n > U && (i[h] = 1, e.push([ a, h ], [ h, s ]));
        }
        let o = [];
        for (let a = 0; a < t; a++) i[a] && o.push(c[3 * a], c[3 * a + 1], c[3 * a + 2]);
        return o;
    }
    async function me(c, U) {
        let t = [];
        for (let o of U) o.joined && t.length ? t[t.length - 1].pts.push(...o.pts) : t.push({
            c: o.c,
            pts: o.pts.slice()
        });
        let i = [ 1, c ], e = o => {
            for (;o > 127; ) i.push(o & 127 | 128), o >>= 7;
            i.push(o);
        };
        e(t.length);
        for (let o of t) {
            let a = ai(o.pts, .8), s = a.length / 3, n = Math.round(a[2] * 15);
            i.push(o.c | n << 2), e(s);
            let h = 0, r = 0;
            for (let d = 0; d < s; d++) {
                let m = Math.round(a[3 * d] / 640 * 1023), l = Math.round(a[3 * d + 1] / 452.5 * 723);
                e(de(m - h)), e(de(l - r)), h = m, r = l;
            }
        }
        return ii(await le(new Uint8Array(i), new CompressionStream("deflate-raw")));
    }
    async function ue(c) {
        let U = await le(si(c), new DecompressionStream("deflate-raw")), t = 0, i = () => {
            let s = 0, n = 0, h;
            do {
                h = U[t++], s |= (h & 127) << n, n += 7;
            } while (h & 128);
            return s;
        };
        if (U[t++] !== 1) throw 0;
        let e = U[t++];
        if (!(e < 4)) throw 0;
        let o = Math.min(400, i()), a = [];
        for (let s = 0; s < o; s++) {
            let n = U[t++], h = n & 3, r = (n >> 2) / 15, d = Math.min(4e3, i()), m = 0, l = 0, X = [];
            for (let p = 0; p < d; p++) m += fe(i()), l += fe(i()), X.push(m / 1023 * 640, l / 723 * 452.5, r);
            X.length && X.every(Number.isFinite) && a.push({
                c: h,
                pts: X
            });
        }
        return {
            page: e,
            strokes: a
        };
    }
    function pe(c, U, t) {
        let i = E => document.querySelector(E), e = [ "Grey pencil: land", "Blue pencil: water", "Green pencil: forest", "Yellow pencil: light" ], o = i("#cup"), a = i("#title"), s = i("#end"), n = i("#switch"), h = e.map((E, D) => {
            let T = document.createElement("button");
            return T.className = "pc p" + D, T.setAttribute("aria-label", E), T.title = E, T.innerHTML = '<i class="lead"></i><i class="cone"></i><i class="body"></i>',
            T.onclick = S => {
                S.stopPropagation(), c.pick(D);
            }, o.append(T), T;
        }), r = JSON.parse(d("best") || "{}");
        function d(E) {
            try {
                return localStorage.getItem("pfs-" + E);
            } catch {
                return null;
            }
        }
        function m(E, D) {
            try {
                localStorage.setItem("pfs-" + E, D);
            } catch {}
        }
        let l = (E, D = 3200) => {
            a.textContent = E, a.classList.add("on"), clearTimeout(a.t), a.t = setTimeout(() => a.classList.remove("on"), D);
        }, X = matchMedia("(pointer:coarse)").matches, p = i("#walk");
        p.addEventListener("pointerdown", E => {
            c.stick = [ 0, 1 ];
            try {
                p.setPointerCapture(E.pointerId);
            } catch {}
            E.preventDefault();
        });
        for (let E of [ "pointerup", "pointercancel", "lostpointercapture" ]) p.addEventListener(E, () => {
            c.stick = null;
        });
        addEventListener("touchstart", () => {
            X = !0;
        }, {
            once: !0,
            passive: !0
        });
        let f = {
            sync() {
                let E = c.sim;
                h.forEach((D, T) => {
                    D.hidden = E.full[T] <= 0;
                    let S = E.page.free ? .35 + .65 * E.left[T] / E.full[T] : E.left[T] / 150;
                    D.style.setProperty("--l", (14 + 118 * Math.min(1, S)).toFixed(1) + "px"), D.classList.toggle("sel", T === c.c),
                    D.classList.toggle("hard", T === c.c && c.hard), D.classList.toggle("out", E.left[T] <= 0);
                }), n.dataset.v = c.mT, i("#walk").hidden = !(c.pi === 3 && c.mT && X);
            },
            page(E, D, T) {
                s.hidden = !0, l(T ? "A drawing for you" : E.name), document.body.dataset.page = D,
                i("#send2").hidden = D !== 3, i("#pg").open = !1;
            },
            empty(E) {
                let D = h[E];
                D.classList.remove("nope"), D.offsetWidth, D.classList.add("nope");
            },
            done(E) {
                let D = E.sim, T = E.pi, S = Math.round(D.used * .46);
                s.hidden = !1;
                let B = s.querySelector("h1"), A = s.querySelector("p");
                if (D.over === "home") {
                    let H = r[T];
                    (!H || S < H) && (r[T] = S, m("best", JSON.stringify(r))), B.textContent = "Home, with " + S + " mm of pencil";
                    let F = D.page.par;
                    A.textContent = H && H < S ? "Your shortest drawing here is " + H + " mm." : F && S > F ? "It can be done with " + F + " mm." : H ? "Your shortest drawing so far." : S <= F ? "That is as short as we know how." : "";
                } else B.textContent = D.trav.gone ? "Rubbed out" : "The house is gone", A.textContent = "The eraser got there first.";
                i("#next").hidden = D.over !== "home" || T > 2, i("#send").hidden = D.over !== "home",
                i("#again").textContent = D.over === "home" ? "Draw it shorter" : "Draw again";
            }
        }, u = E => {
            let D = U.getBoundingClientRect();
            return [ (E.clientX - D.left) / D.width * 2 - 1, 1 - (E.clientY - D.top) / D.height * 2 ];
        }, v = new Map, L = null, b = E => E.pointerType === "pen" && E.pressure > 0 ? Math.max(.05, E.pressure * 1.1 - .1) : c.hard || E.shiftKey || E.button === 2 || E.buttons & 2 ? .85 : .18;
        U.addEventListener("pointerdown", E => {
            t && t.start(), v.set(E.pointerId, [ E.clientX, E.clientY ]);
            try {
                U.setPointerCapture(E.pointerId);
            } catch {}
            if (v.size === 2) {
                c.release();
                let D = [ ...v.values() ];
                L = {
                    d: Math.hypot(D[0][0] - D[1][0], D[0][1] - D[1][1]),
                    x: (D[0][0] + D[1][0]) / 2,
                    y: (D[0][1] + D[1][1]) / 2,
                    z: c.zoom
                };
                return;
            }
            if (E.button === 1) {
                L = {
                    x: E.clientX,
                    y: E.clientY,
                    mid: 1
                };
                return;
            }
            c.press(...u(E), b(E)), E.preventDefault();
        }), U.addEventListener("pointermove", E => {
            if (v.has(E.pointerId) && v.set(E.pointerId, [ E.clientX, E.clientY ]), L) {
                let D = [ ...v.values() ], T = L.mid ? E.clientX : (D[0][0] + (D[1] || D[0])[0]) / 2, S = L.mid ? E.clientY : (D[0][1] + (D[1] || D[0])[1]) / 2;
                c.yawOff += (T - L.x) * .005, c.pitchOff = Math.min(.55, Math.max(-.16, c.pitchOff + (S - L.y) * .003)),
                L.x = T, L.y = S, !L.mid && D.length > 1 && (c.zoom = Math.min(2.6, Math.max(.6, L.z * L.d / Math.hypot(D[0][0] - D[1][0], D[0][1] - D[1][1]))));
                return;
            }
            c.point(...u(E)), E.pointerType === "pen" && c.pen.want && (c.pen.p = b(E));
        });
        let $ = E => {
            if (v.delete(E.pointerId), L) {
                v.size || (L = null);
                return;
            }
            c.release();
        };
        U.addEventListener("pointerup", $), U.addEventListener("pointercancel", $), U.addEventListener("contextmenu", E => E.preventDefault()),
        U.addEventListener("wheel", E => {
            c.zoom = Math.min(2.6, Math.max(.6, c.zoom * (1 + Math.sign(E.deltaY) * .08))),
            E.preventDefault();
        }, {
            passive: !1
        });
        let M = () => {
            t && t.start(), c.outro !== 1 && c.toggle();
        };
        addEventListener("keydown", E => {
            if (E.metaKey || E.ctrlKey || E.altKey || (t && t.start(), c.keys[E.code] = 1, E.repeat)) return;
            let D = "1234".indexOf(E.key);
            D >= 0 && E.key ? c.pick(D) : E.code === "Space" || E.code === "Tab" ? (document.activeElement && document.activeElement !== document.body && document.activeElement.blur(),
            M(), E.preventDefault()) : E.code === "KeyR" ? c.load(c.pi) : E.code === "KeyM" && t && t.mute(),
            E.code.startsWith("Arrow") && E.preventDefault();
        }), addEventListener("keyup", E => {
            c.keys[E.code] = 0;
        }), addEventListener("blur", () => {
            c.keys = {};
        }), n.onclick = M, i("#again").onclick = () => c.load(c.pi), i("#next").onclick = () => {
            c.load(Math.min(3, c.pi + 1));
        }, i("#restart").onclick = () => c.load(c.pi), i("#pages").append(...wU.map((E, D) => {
            let T = document.createElement("button");
            return T.textContent = E.name, T.onclick = () => {
                c.load(D);
            }, T.className = "pg", T;
        }));
        let P = async E => {
            let D = location.href.split("#")[0] + "#d=" + await me(c.pi, c.sim.strokes.filter(B => !B.old)), T = E.currentTarget || E, S = !1;
            try {
                await navigator.clipboard.writeText(D), S = !0;
            } catch {
                let A = document.createElement("textarea");
                A.value = D, document.body.append(A), A.select();
                try {
                    S = document.execCommand("copy");
                } catch {}
                A.remove();
            }
            return S ? l("Link copied. Your drawing is inside it.", 3600) : (history.replaceState(null, "", D),
            l("Copy the address of this page. Your drawing is inside it.", 5200)), D;
        };
        return i("#send").onclick = P, i("#send2").onclick = P, f.send = P, {
            ...f,
            show: l
        };
    }
    var ve = "__PENCIL_ASSET_5__";
    var Xe = "__PENCIL_ASSET_6__";
    var Le = "__PENCIL_ASSET_7__";
    var Ee = "__PENCIL_ASSET_8__";
    var be = "__PENCIL_ASSET_9__";
    var De = "__PENCIL_ASSET_10__";
    var $e = "__PENCIL_ASSET_11__";
    var Me = "__PENCIL_ASSET_12__";
    var Pe = "__PENCIL_ASSET_13__";
    var Te = "__PENCIL_ASSET_14__";
    var Re = "__PENCIL_ASSET_15__";
    var Se = "__PENCIL_ASSET_16__";
    var Be = "__PENCIL_ASSET_17__";
    var Ae = "__PENCIL_ASSET_18__";
    var He = {
        scratch: ve,
        rub: Xe,
        boom: Le,
        air: Ee,
        sweep: be,
        slide: De,
        shuffle: $e,
        drop: Me,
        page: Pe,
        crumple: Te,
        tap: Re,
        pop: Se,
        tri: Be,
        home: Ae
    }, Ie = (c, U, t) => c < U ? U : c > t ? t : c, Ut = class {
        constructor() {
            this.b = {}, this.off = !1, this.tm = {};
        }
        start() {
            if (this.c) {
                this.c.state === "suspended" && this.c.resume();
                return;
            }
            let U = window.AudioContext || window.webkitAudioContext;
            if (!U) return;
            let t = this.c = new U;
            this.out = t.createGain(), this.out.gain.value = .55;
            let i = t.createDynamicsCompressor();
            i.threshold.value = -14, i.ratio.value = 6, this.out.connect(i), i.connect(t.destination),
            Promise.all(Object.keys(He).map(async e => {
                let o = atob(He[e].split(",")[1]), a = new Uint8Array(o.length);
                for (let s = 0; s < o.length; s++) a[s] = o.charCodeAt(s);
                this.b[e] = await t.decodeAudioData(a.buffer);
            })).then(() => this.beds());
        }
        bed(U, t, i, e = .5) {
            let o = this.c, a = o.createBufferSource(), s = o.createGain(), n = o.createBiquadFilter();
            return a.buffer = this.b[U], a.loop = !0, n.type = t, n.frequency.value = i, n.Q.value = e,
            s.gain.value = 0, a.connect(n), n.connect(s), s.connect(this.out), a.start(0, Math.random() * a.buffer.duration * .8),
            {
                s: a,
                g: s.gain,
                r: a.playbackRate,
                f: n.frequency
            };
        }
        beds() {
            this.L = {
                rub: this.bed("rub", "lowpass", 420),
                scr: this.bed("scratch", "highpass", 500),
                wind: this.bed("air", "bandpass", 420, .7),
                calm: this.bed("air", "lowpass", 500),
                water: this.bed("air", "bandpass", 2300, .4),
                er: this.bed("sweep", "lowpass", 900)
            }, this.L.water.r.value = 1.6, this.L.wind.r.value = 1.25;
        }
        hit(U, t, i = 1, e = 0, o = 0, a = 0) {
            let s = this.c;
            if (!s || !this.b[U] || t < .004) return;
            let n = s.createBufferSource(), h = s.createGain();
            n.buffer = this.b[U], n.playbackRate.value = i * (.92 + Math.random() * .16), h.gain.value = t * (.85 + Math.random() * .3);
            let r = n;
            if (a) {
                let d = s.createBiquadFilter();
                d.type = "lowpass", d.frequency.value = a, r.connect(d), r = d;
            }
            if (r.connect(h), s.createStereoPanner) {
                let d = s.createStereoPanner();
                d.pan.value = Ie(e, -.9, .9), h.connect(d), d.connect(this.out);
            } else h.connect(this.out);
            return n.start(s.currentTime + o), {
                s: n,
                g: h
            };
        }
        mute() {
            this.off = !this.off, this.c && this.out.gain.setTargetAtTime(this.off ? 0 : .55, this.c.currentTime, .05);
        }
        place(U, t, i) {
            let e = U.view;
            if (!e) return [ 0, 1 ];
            let o = t - e.eye[0], a = i - e.eye[2], s = Math.hypot(o, a) + 1, n = e.target[0] - e.eye[0], h = e.target[2] - e.eye[2], r = Math.hypot(n, h) + .01;
            return [ (-o * h + a * n) / r / s * .8, 1 / (1 + s / (U.mk > .5 ? 150 : 900)) ];
        }
        event(U, t) {
            if (!this.c || !this.L) return;
            let i = t.mk, e = t.sim, [o, a] = U.x !== void 0 ? this.place(t, U.x, U.z) : [ 0, 1 ], s = Math.random;
            if (U.t === "down") if (i > .5) {
                if (this.hit("boom", (U.c ? .35 : .55 + .5 * U.p) * (.4 + a), U.c ? .8 : .62, o),
                !U.c) for (let n = 0; n < 6; n++) this.hit("drop", .1 * s(), .35 + s() * .3, o + s() * .4 - .2, .25 + s() * 1.3, 900);
                this.hit("shuffle", .1, 1.5, o, .2, 4e3);
            } else this.hit("tap", .16, 1.4, o); else if (U.t === "up" && i <= .5) this.hit("tap", .06, 1.8); else if (U.t === "empty") this.hit("tap", .3, .8); else if (U.t === "lamp") this.hit("tri", .07, [ 1, 1.122, 1.26, 1.498, 1.682 ][e.lamps.length % 5] * .75, o),
            U.big && this.hit("tap", .2, .55, o); else if (U.t === "step") i > .6 && this.hit(U.wet ? "pop" : "crumple", .035 * a, U.wet ? .5 : 1.5 + s(), o, 0, 1700); else if (U.t === "board" || U.t === "land") this.hit("tap", .25 * a, .5, o, 0, 1200); else if (U.t === "sharp") for (let n = 0; n < 4; n++) this.hit("slide", .16, .8 + s() * .3, 0, n * .22); else if (U.t === "eraser") this.hit("boom", .5, .5),
            this.hit("sweep", .3, .4, 0, .1, 700); else if (U.t === "gone") this.hit("sweep", .6, .55),
            this.hit("crumple", .3, .7, 0, .4); else if (U.t === "home") {
                let n = this.hit("home", .62, 1);
                n && (n.s.playbackRate.value = 1), this.mus = n;
            }
        }
        newPage() {
            if (this.mus) {
                try {
                    this.mus.g.gain.setTargetAtTime(0, this.c.currentTime, .25), this.mus.s.stop(this.c.currentTime + 1.5);
                } catch {}
                this.mus = null;
            }
            this.hit("page", .3, 1);
        }
        frame(U) {
            if (!this.L) return;
            let t = this.c.currentTime, i = this.L, e = U.pen, o = U.mk, a = U.sim, s = (p, f, u = .06) => p.setTargetAtTime(f, t, u), n = e.down ? Ie(e.sp / 120, 0, 1.2) : 0, h = e.c === 0;
            s(i.rub.g, n * o * (h ? .75 + .5 * e.p : .28)), s(i.rub.r, .72 + .38 * n), s(i.rub.f, 200 + 420 * n),
            s(i.scr.g, n * (1 - o * o) * .34, .02), s(i.scr.r, Math.max(.17, (.85 + .35 * n) * Math.pow(.17, o)), .04);
            let r = a.page.wind ? a.wsample(a.wind, a.trav.x, a.trav.z) : 0, d = .75 + .25 * Math.sin(U.time * .7) * Math.sin(U.time * .23 + 1);
            if (s(i.wind.g, o * (.03 + .34 * r) * d, .3), s(i.wind.f, 300 + 420 * r * d, .4),
            s(i.calm.g, .02 + .035 * o, .3), (this.n = (this.n || 0) + 1) % 12 === 0) {
                let p = 0, f = U.view;
                if (a.anyWater && f) for (let u = 0; u < 60; u++) {
                    let v = f.eye[0] + (Math.random() - .5) * 170 + (f.target[0] - f.eye[0]) * .7, L = f.eye[2] + (Math.random() - .5) * 170 + (f.target[2] - f.eye[2]) * .7;
                    if (v < 2 || L < 2 || v > 638 || L > 450) continue;
                    let b = a.wc(v, L);
                    a.d[b] > .1 && (p += Math.min(1, Math.hypot(a.vx[b], a.vz[b]) / 9) + .05);
                }
                this.wf = (this.wf || 0) * .7 + p * .3;
            }
            s(i.water.g, o * Math.min(.13, (this.wf || 0) * .022), .3);
            let m = a.eraser, l = m && m.down && !a.over, X = l ? this.place(U, m.x, m.z)[1] : 0;
            s(i.er.g, l ? (o > .5 ? .5 * X : .22) * Math.abs(Math.cos(m.t * 9)) : 0, .03), s(i.er.r, l && o > .5 ? .45 : 1, .05);
        }
    };
    var BU = document.getElementById("c"), AU = location.hash.startsWith("#film"), fU, dU, iU, EU = AU ? null : new Ut, Lt = 1, tt = () => {
        let c = AU ? 1 : Math.min(devicePixelRatio || 1, 1.75), U = Math.round(innerWidth * c), t = Math.round(innerHeight * c), i = AU ? 1 : Math.min(1, Math.sqrt(2560 * 1440 / (U * t))) * Lt;
        U = Math.max(16, Math.round(U * i)), t = Math.max(16, Math.round(t * i)), (BU.width !== U || BU.height !== t) && (BU.width = U,
        BU.height = t, iU && iU.size()), fU && (fU.asp = innerWidth / innerHeight);
    };
    tt();
    var bi = {
        page: (...c) => {
            dU && dU.page(...c), EU && EU.newPage();
        },
        done: c => dU && dU.done(c),
        empty: c => {
            dU && dU.empty(c), EU && EU.event({
                t: "empty"
            }, fU);
        },
        event: (c, U) => EU && EU.event(c, U),
        arrived: c => setTimeout(() => c.toggle(1), 500)
    }, ge = /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform);
    try {
        iU = new _U(BU, AU ? 2 : ge ? 0 : 1, AU);
    } catch (c) {
        throw document.getElementById("title").textContent = "This drawing needs a browser with WebGL 2.",
        document.getElementById("title").className = "on", c;
    }
    fU = new qU(iU, bi);
    tt();
    dU = pe(fU, BU, EU);
    window.game = fU;
    window.R = iU;
    window.uiSync = () => dU.sync();
    window.uiSend = dU.send;
    addEventListener("resize", tt);
    var Je = async () => {
        let c = location.hash.match(/^#d=([\w-]+)/);
        if (c) try {
            let U = await ue(c[1]);
            return fU.load(U.page, U.strokes), !0;
        } catch {}
        return !1;
    };
    AU || iU.load.then(async () => {
        await Je() || dU.page(fU.sim.page, 0), addEventListener("hashchange", Je);
        let c = performance.now(), U = 0, t = 0, i = 0, e = 0, o = /[?&]q=([012])/.exec(location.search);
        o && iU.setQ(+o[1]), requestAnimationFrame(function a(s) {
            let n = (s - c) / 1e3;
            c = s, U += Math.min(.1, n);
            let h = 0;
            for (;U >= 1 / 60 && h++ < 4; ) fU.tick(), U -= 1 / 60;
            if (U > .1 && (U = 0), fU.draw(), dU.sync(), EU.frame(fU), !o && document.visibilityState === "visible" && n < 3 && (i += n,
            ++t >= 45 || i > 2.5 && t > 3)) {
                let r = i / t;
                t = 0, i = 0, r > .024 ? (e = -99, iU.q > 0 ? iU.setQ(iU.q - 1) : Lt > .55 && (Lt *= .85,
                tt())) : r < .0175 && iU.q < 2 && !ge && ++e > 1 && (e = 0, iU.setQ(iU.q + 1));
            }
            requestAnimationFrame(a);
        });
    });
})();
