// "Winter Workshop" revolver — premium skin preview. Procedural geometry + generated textures, deterministic frames.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const W = 1920, H = 1080, FPS = 30, DUR = 18, FRAMES = FPS * DUR;
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const frac = (x) => x - Math.floor(x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
const lerp = (a, b, k) => a + (b - a) * k;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry32(2412);
const rr = (a, b) => a + (b - a) * rnd();

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
{ // dark navy-plum gradient
  const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 540); lg.addColorStop(0, '#110e29'); lg.addColorStop(1, '#06081a');
  g.fillStyle = lg; g.fillRect(0, 0, 960, 540);
  const rg = g.createRadialGradient(480, 255, 10, 480, 270, 640);
  rg.addColorStop(0, 'rgba(70,32,80,0.85)'); rg.addColorStop(0.5, 'rgba(40,20,60,0.45)'); rg.addColorStop(1, 'rgba(5,6,18,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 960, 540);
  const halo = g.createRadialGradient(480, 262, 0, 480, 262, 330); halo.addColorStop(0, 'rgba(120,80,130,0.22)'); halo.addColorStop(1, 'rgba(120,80,130,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 960, 540);
  const vg = g.createRadialGradient(480, 270, 260, 480, 270, 620); vg.addColorStop(0, 'rgba(0,0,8,0)'); vg.addColorStop(1, 'rgba(0,0,8,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, 960, 540);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
const camera = new THREE.PerspectiveCamera(28, W / H, 0.05, 100);

// ---------- studio environment (HDR-like soft boxes) ----------
{
  const env = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = mix(vec3(0.02,0.018,0.035), vec3(0.10,0.09,0.13), smoothstep(-0.3,0.8,y)); gl_FragColor = vec4(c,1.0); }' }));
  env.add(dome);
  const box = (w, h, col, k, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
  box(10, 7, 0xfff3e8, 1.5, [-6, 6, 7]);   // key soft box
  box(2.5, 10, 0xe8eeff, 1.3, [8, 1, 3]);   // right strip
  box(2.2, 9, 0xffe8f0, 1.2, [-8, 0, -4]);  // left back strip
  box(12, 3, 0xffffff, 1.3, [0, 9, 0]);     // top panel
  box(8, 2, 0xa8b8ff, 0.7, [3, -7, -5]);    // cool floor bounce
  box(3, 3, 0xffd6b0, 1.0, [9, 3, -6]);     // warm kicker
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.0).texture;
}
// key (shadows), fill, rims
const key = new THREE.DirectionalLight(0xfff0e2, 1.1); key.position.set(-3, 5, 4.5);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 16 });
key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04; key.shadow.radius = 3;
scene.add(key);
const fill = new THREE.DirectionalLight(0xc8d4ff, 0.55); fill.position.set(4, 1, 3); scene.add(fill);
const rim = new THREE.DirectionalLight(0xd6e0ff, 2.4); rim.position.set(1, 4, -6); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xffd2e0, 1.3); rim2.position.set(-6, 1.5, -4); scene.add(rim2);
scene.add(new THREE.HemisphereLight(0x7080b0, 0x180c18, 0.25));

// ---------- shader helpers ----------
const GLSL_NOISE = `
float fh(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float fn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
let patchN = 0;
function patch(mat, body, after = '#include <metalnessmap_fragment>', extraNormal = '') {
  const keyS = 'patch' + (++patchN);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position; vObjN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjN;\n' + GLSL_NOISE)
      .replace(after, after + '\n' + body);
    if (extraNormal) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + extraNormal);
  };
  mat.customProgramCacheKey = () => keyS;
  return mat;
}

// ---------- path DSL shared by geometry and texture painting ----------
function toShape(cmds, sh = new THREE.Shape()) {
  for (const c of cmds) { if (c[0] === 'M') sh.moveTo(c[1], c[2]); else if (c[0] === 'L') sh.lineTo(c[1], c[2]); else if (c[0] === 'Q') sh.quadraticCurveTo(c[1], c[2], c[3], c[4]); }
  return sh;
}
function toCtx(ctx, cmds) {
  for (const c of cmds) { if (c[0] === 'M') ctx.moveTo(c[1], c[2]); else if (c[0] === 'L') ctx.lineTo(c[1], c[2]); else if (c[0] === 'Q') ctx.quadraticCurveTo(c[1], c[2], c[3], c[4]); }
  ctx.closePath();
}
const rrectCmds = (x0, y0, x1, y1, r) => [['M', x0 + r, y0], ['L', x1 - r, y0], ['Q', x1, y0, x1, y0 + r], ['L', x1, y1 - r], ['Q', x1, y1, x1 - r, y1], ['L', x0 + r, y1], ['Q', x0, y1, x0, y1 - r], ['L', x0, y0 + r], ['Q', x0, y0, x0 + r, y0]];
// replace zero-length / NaN normals with the face normal, then renormalize (non-indexed geometry)
function fixNormals(g) {
  const P = g.attributes.position, N = g.attributes.normal; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fnrm = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i + 2 < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    fnrm.subVectors(c, b).cross(a.clone().sub(b)); if (!(fnrm.lengthSq() > 1e-16)) fnrm.set(0, 0, 1); fnrm.normalize();
    for (let j = 0; j < 3; j++) { n.fromBufferAttribute(N, i + j); const l = n.length(); if (!(l > 1e-4)) n.copy(fnrm); else n.multiplyScalar(1 / l); N.setXYZ(i + j, n.x, n.y, n.z); }
  }
  N.needsUpdate = true; return g;
}
const extrude = (shape, depth, bevel, segs = 5, curveSegs = 40) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs, curveSegments: curveSegs });
  g.translate(0, 0, -depth / 2); return fixNormals(toCreasedNormals(g, 35 * DEG));
};

// ---------- gun profile (side view, barrel +X). Real anatomy: frame w/ top strap, recoil shield, crane line; separate grip, guard, hammer ----------
const BARE = location.search.includes('bare');
const BAR_Y = 0.19, MUZZLE_X = 2.0;
const FRAME = [['M', 0.44, 0.385], ['Q', 0.48, 0.385, 0.48, 0.35], ['L', 0.48, -0.30], ['Q', 0.48, -0.38, 0.40, -0.38],
  ['L', -0.12, -0.38], ['Q', -0.22, -0.38, -0.28, -0.47], ['L', -0.66, -0.31], ['Q', -0.70, -0.29, -0.70, -0.22], ['Q', -0.69, 0.05, -0.62, 0.18],
  ['Q', -0.60, 0.27, -0.55, 0.28], ['L', -0.52, 0.30], ['Q', -0.50, 0.385, -0.42, 0.385], ['L', 0.40, 0.385]];
const HOLE = rrectCmds(-0.425, -0.345, 0.405, 0.345, 0.03);
// recoil shield boss: D-shape behind the cylinder (slightly proud of the frame)
const BOSS_C = [-0.40, 0.0], BOSS_R = 0.25;
const BOSS = (() => { const a0 = Math.acos((-0.44 - BOSS_C[0]) / BOSS_R); const c = [['M', -0.44, BOSS_C[1] + Math.sin(a0) * BOSS_R]]; for (let i = 1; i <= 40; i++) { const a = a0 + (TAU - 2 * a0) * i / 40; c.push(['L', BOSS_C[0] + Math.cos(a) * BOSS_R, BOSS_C[1] + Math.sin(a) * BOSS_R]); } return c; })();
const LUG = [['M', 0.44, 0.03], ['L', 1.80, 0.03], ['Q', 1.88, 0.03, 1.88, -0.04], ['L', 1.88, -0.06], ['Q', 1.88, -0.135, 1.80, -0.135], ['L', 0.44, -0.135]];
const SCREWS = [[-0.56, 0.13], [-0.64, -0.20]];
// wraparound grip: finger grooves on the front strap, palm swell, rounded butt
const GRIP = (() => {
  const c = []; const F0 = [-0.29, -0.44], F1 = [-0.50, -1.08], B1 = [-0.85, -1.04], B0 = [-0.705, -0.255];
  const fd = [F1[0] - F0[0], F1[1] - F0[1]], fl = Math.hypot(...fd), fn = [-fd[1] / fl, fd[0] / fl]; // normal pointing forward (+x)
  for (let i = 0; i <= 60; i++) { const s = i / 60; const off = -0.032 * Math.pow(Math.sin(3 * Math.PI * s), 2) * (s < 0.97 ? 1 : 0);
    const p = [F0[0] + fd[0] * s - fn[0] * off * -1, F0[1] + fd[1] * s - fn[1] * off * -1]; c.push([i ? 'L' : 'M', p[0], p[1]]); }
  c.push(['Q', -0.62, -1.27, B1[0], B1[1]]);
  const bd = [B0[0] - B1[0], B0[1] - B1[1]], bl = Math.hypot(...bd), bn = [bd[1] / bl, -bd[0] / bl]; // normal pointing back (-x)
  for (let i = 1; i <= 50; i++) { const s = i / 50; const sw = 0.055 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05)), 1.2); c.push(['L', B1[0] + bd[0] * s + bn[0] * sw, B1[1] + bd[1] * s + bn[1] * sw]); }
  c.push(['Q', -0.48, -0.31, -0.29, -0.44]);
  return c;
})();
const GRIP_CL = [[-0.47, -0.40], [-0.60, -0.70], [-0.665, -1.0]]; // inlay strip center line (quadratic)

// ---------- painted texture sets (color / rough-metal / normal from height) ----------
function makeLayers(x0, x1, y0, y1, S) {
  const w = Math.round((x1 - x0) * S), h = Math.round((y1 - y0) * S);
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.setTransform(S, 0, 0, -S, -x0 * S, y1 * S); g.lineJoin = 'round'; g.lineCap = 'round'; return [c, g]; };
  const [cc, col] = mk(), [mc, mr] = mk(), [hc, ht] = mk();
  return { x0, x1, y0, y1, S, w, h, cc, col, mc, mr, hc, ht,
    all(fn) { fn(col, 'col'); fn(mr, 'mr'); fn(ht, 'ht'); } };
}
function finishLayers(L, strength) {
  // normal from height
  const src = L.ht.getImageData(0, 0, L.w, L.h).data;
  const nc = document.createElement('canvas'); nc.width = L.w; nc.height = L.h; const ng = nc.getContext('2d');
  const out = ng.createImageData(L.w, L.h); const d = out.data;
  const hgt = (x, y) => src[((Math.min(L.h - 1, Math.max(0, y)) * L.w) + Math.min(L.w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const nx = -(hgt(x + 1, y) - hgt(x - 1, y)) * strength, ny = (hgt(x, y + 1) - hgt(x, y - 1)) * strength;
    const il = 1 / Math.sqrt(nx * nx + ny * ny + 1); const i = (y * L.w + x) * 4;
    d[i] = (nx * il * 0.5 + 0.5) * 255; d[i + 1] = (ny * il * 0.5 + 0.5) * 255; d[i + 2] = (il * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const Wu = L.x1 - L.x0, Hu = L.y1 - L.y0; t.repeat.set(1 / Wu, 1 / Hu); t.offset.set(-L.x0 / Wu, -L.y0 / Hu); return t; };
  return { map: tex(L.cc, true), mr: tex(L.mc, false), nrm: tex(nc, false) };
}
// style helpers per layer: col = sRGB paint, mr = rgb(0, rough*255, metal*255), ht = gray height
const MR = (r, m) => `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`;
const HT = (v) => `rgb(${v},${v},${v})`;
const ENAMEL_RED = '#a00a1b', GOLD = '#d6a850';

function hollyLeaf(g, x, y, ang, L, Wd) {
  g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0);
  const n = 5;
  for (let i = 1; i <= n; i++) { const a = (i - 0.5) / n, b = i / n; g.quadraticCurveTo(L * (a - 0.06), Wd * 0.5 * Math.sin(Math.PI * a) * 0.55, L * b, i === n ? 0 : Wd * 0.5 * Math.sin(Math.PI * b) + Wd * 0.08); }
  for (let i = n - 1; i >= 0; i--) { const a = (i + 0.5) / n, b = i / n; g.quadraticCurveTo(L * (a + 0.06), -Wd * 0.5 * Math.sin(Math.PI * a) * 0.55, L * b, i === 0 ? 0 : -(Wd * 0.5 * Math.sin(Math.PI * b) + Wd * 0.08)); }
  g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.92, 0); for (let i = 1; i < 4; i++) { g.moveTo(L * i / 4.5, 0); g.lineTo(L * (i / 4.5 + 0.08), Wd * 0.28); g.moveTo(L * i / 4.5, 0); g.lineTo(L * (i / 4.5 + 0.08), -Wd * 0.28); }
  g.stroke(); g.restore();
}
function berries(g, x, y, r) { for (const [dx, dy] of [[0, 0], [r * 1.9, r * 0.5], [r * 0.7, -r * 1.7]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.stroke(); } }
function snowflake(g, x, y, R) {
  g.save(); g.translate(x, y); g.beginPath();
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    g.moveTo(0, 0); g.lineTo(c * R, s * R);
    for (const f of [0.45, 0.72]) { const bx = c * R * f, by = s * R * f, bl = R * (0.42 - f * 0.25);
      for (const sg of [1, -1]) { const a2 = a + sg * 0.85; g.moveTo(bx, by); g.lineTo(bx + Math.cos(a2) * bl, by + Math.sin(a2) * bl); } } }
  g.stroke(); g.restore();
}

const ENAMEL = '#9c0b1c', GREEN = '#0e4a2b';
// frame + recoil-shield caps: gold panel line, crane line, engraved holly & snowflakes, screw countersinks
const frameTex = (() => {
  const L = makeLayers(-0.76, 0.64, -0.50, 0.46, 1400);
  const base = (k) => k === 'col' ? ENAMEL : k === 'mr' ? MR(0.32, 0.25) : HT(160);
  const goldS = (k) => k === 'col' ? GOLD : k === 'mr' ? MR(0.3, 1) : HT(150);
  const groove = (k) => k === 'col' ? '#5c0510' : k === 'mr' ? MR(0.5, 0.2) : HT(60);
  L.all((g, k) => { g.fillStyle = base(k); g.fillRect(-2, -2, 4, 4); });
  L.all((g, k) => {
    g.save(); g.beginPath(); toCtx(g, FRAME); g.clip(); g.beginPath(); g.rect(-2, -2, 4, 4); g.rect(-0.47, -0.395, 1.0, 0.85); g.clip('evenodd');
    g.lineWidth = 2 * (0.03 + 0.008); g.strokeStyle = goldS(k); g.beginPath(); toCtx(g, FRAME); g.stroke();
    g.lineWidth = 2 * 0.03; g.strokeStyle = base(k); g.beginPath(); toCtx(g, FRAME); g.stroke();
    g.restore();
    // recoil shield trim ring (lies on the boss caps)
    g.save(); g.beginPath(); toCtx(g, BOSS); g.clip(); g.lineWidth = 0.008; g.strokeStyle = goldS(k); g.beginPath(); g.arc(BOSS_C[0], BOSS_C[1], BOSS_R - 0.03, 0, TAU); g.stroke(); g.restore();
  });
  L.all((g, k) => {
    g.save(); g.beginPath(); toCtx(g, FRAME); g.clip();
    if (k === 'ht') g.filter = 'blur(1.2px)';
    // crane / yoke seam
    g.strokeStyle = groove(k); g.lineWidth = 0.006; g.beginPath(); g.moveTo(0.442, 0.33); g.lineTo(0.442, -0.33); g.stroke();
    // engravings
    g.strokeStyle = groove(k); g.lineWidth = 0.004;
    snowflake(g, -0.555, 0.0, 0.075);
    hollyLeaf(g, -0.53, 0.155, 2.6, 0.085, 0.04); hollyLeaf(g, -0.56, 0.15, 0.6, 0.06, 0.03); berries(g, -0.545, 0.16, 0.008);
    hollyLeaf(g, -0.53, -0.155, -2.6, 0.085, 0.04); hollyLeaf(g, -0.56, -0.15, -0.6, 0.06, 0.03); berries(g, -0.545, -0.16, 0.008);
    g.restore();
    if (k === 'ht') { g.save(); g.fillStyle = HT(50); g.filter = 'blur(2px)'; for (const [x, y] of SCREWS) { g.beginPath(); g.arc(x, y, 0.03, 0, TAU); g.fill(); } g.restore(); }
  });
  return finishLayers(L, 3.0);
})();
// underlug caps: clean panel cuts + gold edge line
const lugTex = (() => {
  const L = makeLayers(0.45, 2.2, -0.16, 0.24, 1000);
  const base = (k) => k === 'col' ? ENAMEL : k === 'mr' ? MR(0.32, 0.25) : HT(160);
  L.all((g, k) => { g.fillStyle = base(k); g.fillRect(-1, -1, 4, 4);
    g.save(); g.beginPath(); toCtx(g, LUG); g.clip();
    g.lineWidth = 2 * 0.026; g.strokeStyle = k === 'col' ? GOLD : k === 'mr' ? MR(0.3, 1) : HT(150); g.beginPath(); toCtx(g, LUG); g.stroke();
    g.lineWidth = 2 * 0.019; g.strokeStyle = base(k); g.beginPath(); toCtx(g, LUG); g.stroke();
    if (k === 'ht') g.filter = 'blur(1px)';
    g.strokeStyle = k === 'col' ? '#5c0510' : k === 'mr' ? MR(0.5, 0.2) : HT(55); g.lineWidth = 0.007;
    g.beginPath(); toCtx(g, rrectCmds(0.66, -0.095, 1.42, -0.01, 0.03)); g.stroke();
    g.beginPath(); g.moveTo(1.60, -0.115); g.lineTo(1.60, 0.01); g.moveTo(1.66, -0.115); g.lineTo(1.66, 0.01); g.stroke();
    g.restore(); });
  return finishLayers(L, 3.0);
})();
// grip caps: deep green, fine checkering, candy-cane inlay strip following the grip curve, gold edges
const gripTex = (() => {
  const L = makeLayers(-0.95, -0.18, -1.30, -0.20, 1800);
  const base = (k) => k === 'col' ? GREEN : k === 'mr' ? MR(0.36, 0.2) : HT(150);
  const strip = (g, w) => { g.beginPath(); g.moveTo(...GRIP_CL[0]); g.quadraticCurveTo(...GRIP_CL[1], ...GRIP_CL[2]); g.lineWidth = w; g.stroke(); };
  L.all((g, k) => {
    g.fillStyle = base(k); g.fillRect(-2, -2, 4, 4);
    g.save(); g.beginPath(); toCtx(g, GRIP); g.clip();
    // fine checkering
    g.save(); if (k === 'ht') g.filter = 'blur(0.7px)';
    g.strokeStyle = k === 'col' ? '#0a3a21' : k === 'mr' ? MR(0.5, 0.1) : HT(110); g.lineWidth = 0.0018; g.beginPath();
    for (let i = -120; i < 120; i++) { const o = i * 0.011; g.moveTo(-1.5 + o, -1.6); g.lineTo(-0.3 + o, 0.0); g.moveTo(-1.5 + o, 0.0); g.lineTo(-0.3 + o, -1.6); }
    g.stroke(); g.restore();
    // smooth margin along the edge + gold edge line
    g.lineJoin = 'round';
    g.strokeStyle = base(k); g.lineWidth = 2 * 0.04; g.beginPath(); toCtx(g, GRIP); g.stroke();
    g.strokeStyle = k === 'col' ? GOLD : k === 'mr' ? MR(0.3, 1) : HT(160); g.lineWidth = 2 * 0.026; g.beginPath(); toCtx(g, GRIP); g.stroke();
    g.strokeStyle = base(k); g.lineWidth = 2 * 0.019; g.beginPath(); toCtx(g, GRIP); g.stroke();
    // candy-cane inlay strip following the grip curve: white base, slanted red stripes, gold border
    const P = (s) => { const [a, b, c] = GRIP_CL; const u = 1 - s; return [u * u * a[0] + 2 * u * s * b[0] + s * s * c[0], u * u * a[1] + 2 * u * s * b[1] + s * s * c[1]]; };
    const T = (s) => { const p = P(Math.min(1, s + 0.005)), q = P(Math.max(0, s - 0.005)); const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
    const HW = 0.036, poly = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60, p = P(s), t = T(s); poly.push([p[0] - t[1] * HW, p[1] + t[0] * HW]); }
    for (let i = 60; i >= 0; i--) { const s = i / 60, p = P(s), t = T(s); poly.push([p[0] + t[1] * HW, p[1] - t[0] * HW]); }
    const polyPath = () => { g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    g.save(); polyPath(); g.clip();
    g.fillStyle = k === 'col' ? '#f1ebe0' : k === 'mr' ? MR(0.18, 0) : HT(146); g.fillRect(-2, -2, 4, 4);
    g.strokeStyle = k === 'col' ? '#b40f20' : k === 'mr' ? MR(0.18, 0) : HT(144); g.lineWidth = 0.02; g.lineCap = 'butt';
    for (let i = -2; i < 26; i++) { const s = i / 23, p = P(Math.min(1, Math.max(0, s))), t = T(Math.min(1, Math.max(0, s)));
      const ex = p[0] + t[0] * (s - Math.min(1, Math.max(0, s))) * 0.75, ey = p[1] + t[1] * (s - Math.min(1, Math.max(0, s))) * 0.75;
      g.beginPath(); g.moveTo(ex - t[1] * 0.07 - t[0] * 0.035, ey + t[0] * 0.07 - t[1] * 0.035); g.lineTo(ex + t[1] * 0.07 + t[0] * 0.035, ey - t[0] * 0.07 + t[1] * 0.035); g.stroke(); }
    g.restore();
    g.strokeStyle = k === 'col' ? GOLD : k === 'mr' ? MR(0.28, 1) : HT(172); g.lineWidth = 0.01; g.lineJoin = 'round'; polyPath(); g.stroke();
    g.restore();
  });
  return finishLayers(L, 2.4);
})();

// ---------- materials (softer, larger reflections: no clipped hotspots) ----------
const CC = { clearcoat: 1, clearcoatRoughness: 0.16 };
const enamelSide = new THREE.MeshPhysicalMaterial({ color: 0x8c0818, metalness: 0.25, roughness: 0.32, ...CC });
const frameCaps = new THREE.MeshPhysicalMaterial({ map: frameTex.map, roughnessMap: frameTex.mr, metalnessMap: frameTex.mr, normalMap: frameTex.nrm, normalScale: new THREE.Vector2(0.9, 0.9), ...CC, clearcoatNormalMap: frameTex.nrm, clearcoatNormalScale: new THREE.Vector2(0.4, 0.4) });
const lugCaps = new THREE.MeshPhysicalMaterial({ map: lugTex.map, roughnessMap: lugTex.mr, metalnessMap: lugTex.mr, normalMap: lugTex.nrm, ...CC });
const FROST_GRAD = `
 { float g = smoothstep(1.72, 2.01, vObjPos.x); g = g * g * (3.0 - 2.0 * g) * 0.6 * (1.0 - smoothstep(0.6, 0.9, abs(normalize(vObjN).x)));
   diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92,0.95,1.0), g);
   roughnessFactor = mix(roughnessFactor, 0.55, g); metalnessFactor = mix(metalnessFactor, 0.0, g); }`;
const barrelRed = patch(new THREE.MeshPhysicalMaterial({ color: 0x8c0818, metalness: 0.25, roughness: 0.32, ...CC }), FROST_GRAD);
const lugCapsF = patch(lugCaps, FROST_GRAD);
const lugSide = patch(new THREE.MeshPhysicalMaterial({ color: 0x8c0818, metalness: 0.25, roughness: 0.32, ...CC }), FROST_GRAD);
const cylGreen = patch(new THREE.MeshPhysicalMaterial({ color: 0x0d4a2a, metalness: 0.25, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.22 }), `
 { float a = atan(vObjPos.y, -vObjPos.z);
   float dd = mod(a - 1.5707963, 1.0471976) - 0.5235988;
   float e = abs(abs(dd) - 0.2416610);
   float w = 0.0075, fw = fwidth(e) * 1.2 + 1e-5;
   float side = 1.0 - smoothstep(0.35, 0.6, abs(normalize(vObjN).x));
   float m = (1.0 - smoothstep(w - fw, w + fw, e)) * side;
   diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80,0.60,0.27), m);
   metalnessFactor = mix(metalnessFactor, 1.0, m); roughnessFactor = mix(roughnessFactor, 0.3, m); }`);
const greenEnamel = new THREE.MeshPhysicalMaterial({ color: 0x0d4a2a, metalness: 0.25, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const gripCaps = new THREE.MeshPhysicalMaterial({ map: gripTex.map, roughnessMap: gripTex.mr, metalnessMap: gripTex.mr, normalMap: gripTex.nrm, clearcoat: 0.6, clearcoatRoughness: 0.22 });
const hammerMat = patch(new THREE.MeshPhysicalMaterial({ color: 0x0b3d22, metalness: 0.35, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 }), `
 { vec3 on = normalize(vObjN);
   float spur = smoothstep(-0.58, -0.62, vObjPos.x) * smoothstep(0.15, 0.5, on.y);
   vec2 q = vec2(vObjPos.x + vObjPos.z, vObjPos.x - vObjPos.z) * 110.0;
   vec2 f = abs(fract(q) - 0.5); float gr = smoothstep(0.38, 0.47, max(f.x, f.y));
   diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03,0.06,0.035), gr * spur);
   roughnessFactor = mix(roughnessFactor, 0.7, gr * spur); }`);
const gold = new THREE.MeshPhysicalMaterial({ color: 0xd2a650, metalness: 1, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x030203, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.1 });
const felt = patch(new THREE.MeshPhysicalMaterial({ color: 0xa30e1b, roughness: 0.82, metalness: 0, sheen: 1, sheenRoughness: 0.45, sheenColor: 0xff7a86 }), '',
  '#include <metalnessmap_fragment>', ` { float a = fn(vObjPos*260.0) - 0.5, b = fn(vObjPos*260.0 + 17.0) - 0.5; normal = normalize(normal + vec3(a, b, 0.0) * 0.22); }`);
const holly = new THREE.MeshPhysicalMaterial({ color: 0x0d5a2c, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
const berry = new THREE.MeshPhysicalMaterial({ color: 0xc0101c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
const satin = new THREE.MeshPhysicalMaterial({ color: 0xb30d1c, roughness: 0.35, metalness: 0.0, sheen: 1, sheenRoughness: 0.3, sheenColor: 0xff9aa0 });
const wireMat = new THREE.MeshStandardMaterial({ color: 0x3aa85a, roughness: 0.4, metalness: 0.1, emissive: 0x0b3a18 });

// ---------- the revolver ----------
const gun = new THREE.Group();
const bodyParts = [], skinParts = [];
const add = (geo, mat, body = false) => { const m = new THREE.Mesh(geo, mat); gun.add(m); if (body) bodyParts.push(m); return m; };
const skin = (o) => { skinParts.push(o); return o; };

// frame (depth .38 + .03 bevel -> caps at z=+-.22)
add(extrude(toShape(FRAME, Object.assign(new THREE.Shape(), { holes: [toShape(HOLE, new THREE.Path())] })), 0.26, 0.02, 6, 48), [frameCaps, enamelSide], true);
// recoil shield boss, 0.012 proud of the frame
add(extrude(toShape(BOSS), 0.32, 0.015, 4, 48), [frameCaps, enamelSide], true);
// screws (gold heads in painted countersinks)
for (const [x, y] of SCREWS) for (const sg of [1, -1]) {
  const zf = x < -0.44 && Math.hypot(x - BOSS_C[0], y - BOSS_C[1]) < BOSS_R ? 0.175 : 0.15;
  const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 28), gold); sc.rotation.x = Math.PI / 2; sc.position.set(x, y, sg * (zf + 0.002)); gun.add(sc);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.0045, 0.004), dark); slot.position.set(x, y, sg * (zf + 0.0085)); slot.rotation.z = 0.7; gun.add(slot);
}
// cylinder: fluted, protrudes past the frame sides, front gap shows the ornament rounds
{
  const s = new THREE.Shape(); const N = 288;
  for (let i = 0; i <= N; i++) { const a = (i / N) * TAU; let fl = 0;
    for (let k = 0; k < 6; k++) { const c = Math.PI / 2 + Math.PI / 6 + k * Math.PI / 3; const d = Math.atan2(Math.sin(a - c), Math.cos(a - c)); fl = Math.max(fl, Math.max(0, Math.cos(d * 6.5))); }
    const r = 0.30 - 0.034 * Math.pow(fl, 1.3); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const orn = [0xc2142a, 0x168447, 0xe8eef6, 0xc2142a, 0x168447, 0xe8eef6];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + k * Math.PI / 3;
    const h = new THREE.Path(); h.absarc(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.07, 0, TAU, true); s.holes.push(h);
    const y = Math.sin(a) * 0.19, z = -Math.cos(a) * 0.19;
    const om = new THREE.MeshPhysicalMaterial({ color: orn[k], roughness: 0.45, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.8, sheenColor: 0xffffff, sheenRoughness: 0.4, iridescence: 0.2 });
    const o = skin(new THREE.Mesh(new THREE.SphereGeometry(0.052, 40, 24), om)); o.position.set(0.30, y, z); gun.add(o);
    const cap = skin(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.014, 16), gold)); cap.rotation.z = -Math.PI / 2; cap.position.set(0.357, y, z); gun.add(cap);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.6, 20, 1, true), dark); inner.rotation.z = Math.PI / 2; inner.position.set(-0.05, y, z); gun.add(inner);
  }
  const g = extrude(s, 0.63, 0.03, 5, 48); g.rotateY(Math.PI / 2); g.translate(-0.04, 0, 0);
  add(g, cylGreen);
  const st = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.022 : 0.054; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = extrude(st, 0.01, 0.004, 3, 4); sg.rotateY(Math.PI / 2); sg.translate(0.312, 0, 0); add(sg, gold);
}
// barrel (heavy, ~1.3x frame length), flat top rib, full-length underlug with panel cuts, front sight, crown
{
  const L = MUZZLE_X - 0.44;
  const prof = [new THREE.Vector2(0, 0), new THREE.Vector2(0.14, 0), new THREE.Vector2(0.14, 0.12), new THREE.Vector2(0.121, L - 0.024), new THREE.Vector2(0.108, L), new THREE.Vector2(0.05, L)];
  const g = new THREE.LatheGeometry(prof, 72); g.rotateZ(-Math.PI / 2); g.translate(0.44, BAR_Y, 0); add(g, barrelRed, true);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 28, 1, true), dark); bore.rotation.z = Math.PI / 2; bore.position.set(MUZZLE_X - 0.14, BAR_Y, 0); gun.add(bore);
  const plug = new THREE.Mesh(new THREE.CircleGeometry(0.05, 28), dark); plug.rotation.y = Math.PI / 2; plug.position.set(MUZZLE_X - 0.06, BAR_Y, 0); gun.add(plug);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.009, 12, 64), gold); crown.rotation.y = Math.PI / 2; crown.position.set(MUZZLE_X + 0.002, BAR_Y, 0); gun.add(crown);
  const rib = toShape(rrectCmds(0.56, 0, MUZZLE_X - 0.015, 0.07, 0.02));
  const rib2 = toShape(rrectCmds(0.50, 0, MUZZLE_X - 0.02, 0.085, 0.02)); const rg = extrude(rib2, 0.05, 0.012, 4, 12); rg.translate(0, BAR_Y + 0.10, 0); add(rg, barrelRed, true);
  const fs = toShape([['M', MUZZLE_X - 0.15, 0], ['L', MUZZLE_X - 0.03, 0], ['L', MUZZLE_X - 0.045, 0.075], ['Q', MUZZLE_X - 0.1, 0.082, MUZZLE_X - 0.15, 0]]);
  const fg = extrude(fs, 0.024, 0.006, 3, 12); fg.translate(0, BAR_Y + 0.195, 0); add(fg, greenEnamel);
  add(extrude(toShape(LUG), 0.15, 0.025, 5, 24), [lugCapsF, lugSide], true);
  add(extrude(toShape(rrectCmds(0.48, -0.02, 1.76, 0.10, 0.02)), 0.04, 0.01, 3, 8), lugSide, true); // recessed web -> visible step
}
// hammer: gold, small, angled back behind the top strap; body + checkered spur
const hammerGold = patch(new THREE.MeshPhysicalMaterial({ color: 0xd2a650, metalness: 1, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.2 }), `
 { vec3 on = normalize(vObjN);
   float spur = smoothstep(-0.60, -0.64, vObjPos.x) * smoothstep(0.1, 0.45, on.y);
   vec2 q = vec2(vObjPos.x + vObjPos.z, vObjPos.x - vObjPos.z) * 120.0;
   vec2 f = abs(fract(q) - 0.5); float gr = smoothstep(0.36, 0.46, max(f.x, f.y));
   diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.25, gr * spur);
   roughnessFactor = mix(roughnessFactor, 0.6, gr * spur); }`);
add(extrude(toShape([['M', -0.485, 0.22], ['L', -0.485, 0.38], ['Q', -0.49, 0.43, -0.505, 0.44], ['Q', -0.505, 0.455, -0.55, 0.462], ['L', -0.60, 0.462], ['Q', -0.635, 0.46, -0.64, 0.43], ['L', -0.625, 0.22]]), 0.075, 0.014, 4, 24), hammerGold);
{ const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.31, 24), gold); pin.rotation.x = Math.PI / 2; pin.position.set(-0.565, 0.235, 0); gun.add(pin); }
add(extrude(toShape([['M', -0.575, 0.415], ['Q', -0.63, 0.47, -0.71, 0.50], ['Q', -0.768, 0.522, -0.778, 0.496], ['Q', -0.785, 0.468, -0.742, 0.462], ['Q', -0.67, 0.44, -0.625, 0.395]]), 0.1, 0.014, 4, 24), hammerGold);
// wraparound grip (wider than the frame -> no coplanar faces)
const gripMesh = add(extrude(toShape(GRIP), 0.46, 0.05, 6, 64), [gripCaps, greenEnamel]);
{ const S = [1.2, 1.25, 1.15], A = [-0.29, -0.44]; gripMesh.scale.set(...S); gripMesh.position.set(A[0] * (1 - S[0]), A[1] * (1 - S[1]), 0); }
// trigger guard + trigger
add(extrude(toShape([['M', 0.18, -0.40], ['Q', 0.20, -0.72, -0.02, -0.74], ['Q', -0.21, -0.73, -0.22, -0.40], ['L', -0.165, -0.40],
  ['Q', -0.155, -0.67, -0.02, -0.68], ['Q', 0.125, -0.67, 0.125, -0.40]]), 0.08, 0.016, 4, 32), greenEnamel).position.y = 0.025;
add(extrude(toShape([['M', 0.02, -0.40], ['Q', 0.03, -0.56, -0.06, -0.63], ['L', -0.075, -0.615], ['Q', -0.02, -0.55, -0.035, -0.40]]), 0.045, 0.01, 3, 16), gold).position.y = 0.025;

// holly sprig (3 leaves + berries) with a tiny satin bow near the front sight
{
  const C = new THREE.Vector3(1.70, BAR_Y + 0.20, 0); const hollyStart = gun.children.length;
  const leafShape = () => { const s = new THREE.Shape(); const L = 0.15, Wd = 0.064, n = 5; s.moveTo(0, 0);
    for (let i = 1; i <= n; i++) { const a = (i - 0.5) / n, b = i / n; s.quadraticCurveTo(L * (a - 0.05), Wd * 0.5 * Math.sin(Math.PI * a) * 0.6, L * b, i === n ? 0 : Wd * 0.5 * Math.sin(Math.PI * b) + 0.006); }
    for (let i = n - 1; i >= 0; i--) { const a = (i + 0.5) / n, b = i / n; s.quadraticCurveTo(L * (a + 0.05), -Wd * 0.5 * Math.sin(Math.PI * a) * 0.6, L * b, i === 0 ? 0 : -(Wd * 0.5 * Math.sin(Math.PI * b) + 0.006)); }
    return s; };
  for (const [yaw, droop] of [[0.45, 0.35], [2.75, 0.3], [-1.7, 0.42]]) {
    const g = extrude(leafShape(), 0.004, 0.003, 2, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // lay flat (shape y -> world z), fold along the midrib and bend down along length
      p.setXYZ(i, x, z + Math.abs(y) * 0.35 - x * x * 1.6, y); }
    g.computeVertexNormals(); g.rotateZ(-droop * 0.25); g.rotateY(yaw);
    const m = new THREE.Mesh(g, holly); m.position.copy(C); gun.add(m);
  }
  for (const [dx, dz] of [[0.0, 0.015], [0.028, -0.012], [-0.022, -0.018]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.019, 24, 16), berry); b.position.set(C.x + dx, C.y + 0.026, C.z + dz); gun.add(b); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), satin); knot.scale.set(1, 0.8, 1.2); knot.position.set(C.x - 0.045, C.y + 0.022, 0); gun.add(knot);
  for (const sg of [1, -1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0065, 10, 28), satin); loop.scale.set(1, 0.55, 1);
    loop.position.set(C.x - 0.045, C.y + 0.03, sg * 0.024); loop.rotation.set(0.0, Math.PI / 2, sg * 0.35); loop.rotateX(sg * 0.5); gun.add(loop);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.006, 0.055, 8), satin); tail.scale.set(1, 1, 2.0);
    tail.position.set(C.x - 0.065, C.y + 0.005, sg * 0.02); tail.rotation.set(sg * 0.6, 0, 1.1); gun.add(tail);
  }
  for (let i = hollyStart; i < gun.children.length; i++) skinParts.push(gun.children[i]);
}

// ---------- shell fur ----------
function furShells(geo, color, n, len) {
  const grp = new THREE.Group();
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 });
    if (i > 0) m.alphaToCoverage = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.shellK = { value: k };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float shellK; varying vec3 vObjPos; varying float vK;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObjPos = position; vK = shellK; transformed += normal * ${len.toFixed(4)} * shellK; transformed.y -= ${(len * 0.3).toFixed(4)} * shellK * shellK;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying float vK;\n' + GLSL_NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float hN = fn(vObjPos*170.0)*0.5 + fh(floor(vObjPos*560.0))*0.5;
          ${i > 0 ? 'float thr = 0.12 + vK*0.82; diffuseColor.a = smoothstep(thr - 0.07, thr + 0.07, hN); if (diffuseColor.a < 0.03) discard;' : ''}
          diffuseColor.rgb *= mix(0.58, 1.0, pow(vK, 0.7)) * (0.92 + 0.16 * hN);`);
    };
    m.customProgramCacheKey = () => (i > 0 ? 'furShell' : 'furBase');
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = i === 0; mesh.receiveShadow = true; grp.add(mesh);
  }
  return grp;
}

// ---------- Santa hat: saddle brim sitting on the top strap, folded cone draping back over the hammer ----------
const HAT = new THREE.Vector3(-0.18, 0.469, 0), BRIM_RX = 0.205, BRIM_RZ = 0.25, BRIM_DIP = 0.12, HAT_TILT = 0.04;
const hatGroup = new THREE.Group(); hatGroup.position.copy(HAT); hatGroup.rotation.z = HAT_TILT; gun.add(hatGroup);
{
  const tg = new THREE.TorusGeometry(1, 0.064, 40, 160); tg.rotateX(Math.PI / 2);
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), rx = Math.cos(a), rz = Math.sin(a); const ox = x - rx, oz = z - rz; // tube offset
    const X = rx * BRIM_RX + ox, Z = rz * BRIM_RZ + oz;
    p.setXYZ(i, X, y - BRIM_DIP * rz * rz, Z);
  }
  tg.computeVertexNormals();
  hatGroup.add(furShells(tg, 0xf3efe8, 12, 0.03));
}
const HAT_RS = 40, HAT_SEG = 90;
const hatGeo = new THREE.BufferGeometry();
hatGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((HAT_SEG + 1) * (HAT_RS + 1) * 3), 3));
{ const idx = []; for (let i = 0; i < HAT_SEG; i++) for (let j = 0; j < HAT_RS; j++) { const a = i * (HAT_RS + 1) + j, b = a + HAT_RS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } hatGeo.setIndex(idx); }
const hatMesh = new THREE.Mesh(hatGeo, felt); hatMesh.castShadow = true; hatMesh.receiveShadow = true; hatMesh.frustumCulled = false; hatGroup.add(hatMesh);
const pomGeo = new THREE.SphereGeometry(0.05, 48, 32);
const pom = furShells(pomGeo, 0xf6f2ec, 12, 0.03); hatGroup.add(pom);
function updateHat(u) {
  const sz = 0.03 * Math.sin(TAU * 2 * u + 0.6) + 0.012 * Math.sin(TAU * 5 * u);
  const sy = 0.012 * Math.sin(TAU * 3 * u + 0.3);
  // hat-local control points (origin at brim center)
  const pts = [new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(-0.01, 0.12, 0), new THREE.Vector3(-0.07, 0.225, -0.02),
    new THREE.Vector3(-0.21, 0.275, -0.06 + sz * 0.3), new THREE.Vector3(-0.38, 0.21, -0.11 + sz * 0.6), new THREE.Vector3(-0.50, 0.08 + sy, -0.16 + sz), new THREE.Vector3(-0.545, -0.03 + sy, -0.20 + sz)];
  for (const q of pts) q.multiplyScalar(0.8);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const fr = curve.computeFrenetFrames(HAT_SEG, false);
  const pos = hatGeo.attributes.position.array; let o = 0; const p = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= HAT_SEG; i++) {
    const s = i / HAT_SEG; curve.getPointAt(s, p);
    const r = 0.17 * Math.pow(1 - s, 0.75) + 0.02;
    const N = fr.normals[i], B = fr.binormals[i];
    const zS = 1 + 0.36 * (1 - THREE.MathUtils.smoothstep(s, 0.0, 0.3));
    for (let j = 0; j <= HAT_RS; j++) {
      const a = (j / HAT_RS) * TAU;
      const fold = 0.05 * Math.sin(a * 5 + s * 5) * THREE.MathUtils.smoothstep(s, 0.08, 0.5) + 0.075 * Math.max(0, Math.sin(a * 3 - 0.8)) * Math.exp(-Math.pow((s - 0.5) / 0.13, 2)) + 0.03 * Math.sin(a * 9 + s * 22) * s;
      const wr = r * (1 + fold);
      v.copy(N).multiplyScalar(Math.cos(a) * wr).addScaledVector(B, Math.sin(a) * wr);
      if (s < 0.3) { v.z *= zS; }
      let y = p.y + v.y;
      const zz = (p.z + v.z) / BRIM_RZ; y -= BRIM_DIP * zz * zz * (1 - THREE.MathUtils.smoothstep(s, 0.0, 0.18));
      pos[o++] = p.x + v.x; pos[o++] = y; pos[o++] = p.z + v.z;
    }
  }
  hatGeo.attributes.position.needsUpdate = true; hatGeo.computeVertexNormals();
  curve.getPointAt(1, p); const t = curve.getTangentAt(1); pom.position.copy(p).addScaledVector(t, 0.055);
}
updateHat(0);

// ---------- fairy lights: wire ray-cast onto the surface, 16 small glass bulbs with filaments ----------
gun.updateMatrixWorld(true);
const wirePts = [], wireOut = [];
{
  const rc = new THREE.Raycaster(); const o = new THREE.Vector3(), d = new THREE.Vector3();
  const farHit = (origin, dir) => { rc.set(origin, dir); const hs = rc.intersectObjects(bodyParts, false); let far = null; for (const h of hs) if (!far || h.distance > far.distance) far = h; return far; };
  // cross-section hull (z, y) of barrel + rib + underlug at station x; ray from (0, oy) -> distance to hull
  const hullHit = (x, oy, dy, dz) => {
    const pts = []; const r = x < 0.56 ? 0.14 : lerp(0.14, 0.121, Math.min(1, (x - 0.56) / 1.416));
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; pts.push([Math.cos(a) * r, BAR_Y + Math.sin(a) * r]); }
    const rr2 = (z0, y0, z1, y1, rad) => { for (const [cz, cy, a0] of [[z1 - rad, y1 - rad, 0], [z0 + rad, y1 - rad, 0.25], [z0 + rad, y0 + rad, 0.5], [z1 - rad, y0 + rad, 0.75]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i / 24) * TAU; pts.push([cz + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
    rr2(-0.037, BAR_Y + 0.088, 0.037, BAR_Y + 0.197, 0.02);
    if (x < 1.9) rr2(-0.10, -0.16, 0.10, 0.055, 0.03);
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cr = (o2, a2, b2) => (a2[0] - o2[0]) * (b2[1] - o2[1]) - (a2[1] - o2[1]) * (b2[0] - o2[0]);
    const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const hull = lo.slice(0, -1).concat(up.slice(0, -1)); let best = 1e9;
    for (let i = 0; i < hull.length; i++) { const A = hull[i], B = hull[(i + 1) % hull.length]; const ez = B[0] - A[0], ey = B[1] - A[1];
      const den = dz * ey - dy * ez; if (Math.abs(den) < 1e-9) continue; const t = ((A[0]) * ey - (A[1] - oy) * ez) / den, u2 = ((A[0]) * dy - (A[1] - oy) * dz) / den;
      if (t > 0 && u2 >= -1e-6 && u2 <= 1 + 1e-6) best = Math.min(best, t); }
    return best < 1e8 ? best : 0.2;
  };
  const turns = 2, x0 = 1.56, x1 = 0.60, n = 220;
  for (let i = 0; i <= n; i++) {
    const s = i / n, th = Math.PI / 2 + s * turns * TAU;
    o.set(x0 + (x1 - x0) * s, BAR_Y - 0.08, 0); d.set(0, Math.sin(th), Math.cos(th));
    const hd = hullHit(o.x, o.y, d.y, d.z); wirePts.push(new THREE.Vector3(o.x, o.y + d.y * (hd + 0.01), d.z * (hd + 0.01))); wireOut.push(d.clone());
  }
  const path = [[0.56, 0.0], [0.47, 0.0], [0.36, 0.15], [0.24, -0.15], [0.12, 0.10], [0.085, 0.04]];
  const down = new THREE.Vector3(0, -1, 0);
  for (let k = 0; k < path.length - 1; k++) for (let j = 0; j < 14; j++) {
    const f = j / 14, x = lerp(path[k][0], path[k + 1][0], f), z = lerp(path[k][1], path[k + 1][1], f);
    o.set(x, 2, z); rc.set(o, down); const h = rc.intersectObjects(bodyParts, false)[0]; if (!h) continue;
    const nrm = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    wirePts.push(h.point.clone().addScaledVector(nrm, 0.009)); wireOut.push(nrm);
  }
}
const wireCurve = new THREE.CatmullRomCurve3(wirePts, false, 'centripetal', 0.5);
{ const wm = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 1400, 0.0095, 8, false), wireMat); wm.castShadow = true; gun.add(wm); }
const bulbs = [];
{
  const cols = [0xff3030, 0x30ff6a, 0xffd8a0];
  const glassGeo = new THREE.SphereGeometry(0.018, 18, 12); glassGeo.scale(1, 1.5, 1); glassGeo.translate(0, 0.033, 0);
  const sockGeo = new THREE.CylinderGeometry(0.0085, 0.0097, 0.016, 10); sockGeo.translate(0, 0.008, 0);
  const filGeo = new THREE.TorusGeometry(0.0045, 0.001, 4, 12, Math.PI); filGeo.translate(0, 0.032, 0);
  const COUNT = 14; const p = new THREE.Vector3(), t = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < COUNT; i++) {
    const s = (i + 0.5) / COUNT; wireCurve.getPointAt(s, p); wireCurve.getTangentAt(s, t);
    let bi = 0, bd = 1e9; for (let k = 0; k < wirePts.length; k++) { const dd = wirePts[k].distanceToSquared(p); if (dd < bd) { bd = dd; bi = k; } }
    const out = wireOut[bi].clone(); out.addScaledVector(t, -out.dot(t)).normalize(); out.applyAxisAngle(t, (i % 2 ? 1 : -1) * 0.4);
    const g = new THREE.Group(); g.position.copy(p); g.quaternion.setFromUnitVectors(up, out);
    const col = new THREE.Color(cols[i % 3]);
    const glass = new THREE.MeshPhysicalMaterial({ color: col.clone().lerp(new THREE.Color(1, 1, 1), 0.25), transparent: true, opacity: 0.6, roughness: 0.32, metalness: 0, specularIntensity: 0.3, emissive: col, emissiveIntensity: 0.2, depthWrite: false });
    const fil = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0) });
    g.add(new THREE.Mesh(sockGeo, wireMat)); g.add(new THREE.Mesh(filGeo, fil)); const gm = new THREE.Mesh(glassGeo, glass); gm.renderOrder = 2; g.add(gm);
    gun.add(g);
    bulbs.push({ glass, fil, col, s, n: Math.floor(rr(5, 14)), ph: rr(0, TAU) });
  }
}
const CHASE = 3.0; // one slow chase per bar (6 per loop)
function updateBulbs(t, u) {
  const head = frac(t / CHASE);
  for (const b of bulbs) {
    const d = frac(head - b.s);
    const chase = Math.exp(-d * 6) + 0.5 * Math.exp(-Math.pow(Math.min(d, 1 - d) * 18, 2));
    const tw = Math.pow(0.5 + 0.5 * Math.sin(TAU * b.n * u + b.ph), 10);
    const I = 0.35 + 1.0 * chase + 0.45 * tw;
    b.glass.emissiveIntensity = 0.12 + 0.55 * I;
    b.fil.color.copy(b.col).lerp(new THREE.Color(1, 0.85, 0.6), 0.6).multiplyScalar(2.0 + 5.0 * I);
  }
}

// shadows on all solid gun parts
gun.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material.type !== 'MeshBasicMaterial') { if (o.castShadow !== true && !(o.parent && o.parent.parent === hatGroup)) o.castShadow = true; o.receiveShadow = true; } });

// ---------- centering: rotation axis through the body's visual center ----------
const box = new THREE.Box3(); for (const m of [...bodyParts, gripMesh, hatGroup]) box.expandByObject(m);
const ctr = box.getCenter(new THREE.Vector3()); ctr.z = 0;
gun.position.set(-ctr.x, -ctr.y, 0);
const turntable = new THREE.Group(); turntable.add(gun); scene.add(turntable);

// ---------- background snow + muzzle sparkles ----------
const PX_K = (H / 2 / Math.tan(14 * DEG)).toFixed(1);
const softVS = `attribute float aSize; attribute float aAlpha; varying float vA;
 void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * ${PX_K} / -mv.z; gl_Position = projectionMatrix * mv; }`;
// camera-attached background layers (screen-space, all periodic over the 18 s loop)
scene.add(camera);
const bgGroup = new THREE.Group(); camera.add(bgGroup);
const HW = (D) => D * Math.tan(14 * DEG) * (W / H), HH = (D) => D * Math.tan(14 * DEG);
// wallpaper: diamond lattice of tiny snowflakes, stars and holly, thin and desaturated, slightly blurred
const wall = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.filter = 'blur(1.6px)'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(220,225,240,0.55)'; g.lineWidth = 1.4; g.beginPath();
  for (const [x0, y0, x1, y1] of [[0, 256, 256, 0], [256, 0, 512, 256], [512, 256, 256, 512], [256, 512, 0, 256]]) { g.moveTo(x0, y0); g.lineTo(x1, y1); } g.stroke();
  const flake = (x, y, R, col) => { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a); g.moveTo(x, y); g.lineTo(x + cx * R, y + sy * R);
    for (const sg of [1, -1]) { const a2 = a + sg * 0.8; g.moveTo(x + cx * R * 0.55, y + sy * R * 0.55); g.lineTo(x + cx * R * 0.55 + Math.cos(a2) * R * 0.3, y + sy * R * 0.55 + Math.sin(a2) * R * 0.3); } } g.stroke(); };
  const star = (x, y, R, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.42 : R; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
  const leaf = (x, y, R, ang, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
    for (let i = 1; i <= 4; i++) g.quadraticCurveTo(R * (i - 0.5) / 4, R * 0.18, R * i / 4, R * 0.34 * Math.sin(Math.PI * i / 4) + (i < 4 ? R * 0.06 : 0));
    for (let i = 3; i >= 0; i--) g.quadraticCurveTo(R * (i + 0.5) / 4, -R * 0.18, R * i / 4, -R * 0.34 * Math.sin(Math.PI * i / 4) - (i > 0 ? R * 0.06 : 0)); g.fill(); g.restore(); };
  flake(256, 256, 30, 'rgba(225,230,245,0.9)'); for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) flake(x, y, 30, 'rgba(225,230,245,0.9)');
  for (const [x, y] of [[256, 0], [256, 512]]) star(x, y, 15, 'rgba(230,200,140,0.9)');
  for (const [x, y] of [[0, 256], [512, 256]]) { leaf(x - 4, y, 30, 2.6, 'rgba(70,130,95,0.95)'); leaf(x + 4, y, 30, 0.5, 'rgba(70,130,95,0.95)'); g.fillStyle = 'rgba(170,60,70,0.95)'; g.beginPath(); g.arc(x, y - 6, 6, 0, TAU); g.arc(x + 8, y + 3, 5.5, 0, TAU); g.fill(); }
  for (const [x, y] of [[128, 128], [384, 128], [128, 384], [384, 384]]) star(x, y, 7, 'rgba(220,225,240,0.8)');
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const D = 40, w = HW(D) * 2.1, h = HH(D) * 2.1; t.repeat.set(7, Math.round(7 * h / w));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.075, depthWrite: false, toneMapped: false }));
  m.position.z = -D; m.renderOrder = -3; bgGroup.add(m); return t;
})();
// bokeh: soft out-of-focus fairy-light discs toward the edges / lower corners
const pointLayer = (N, gen, frag, blending = THREE.NormalBlending) => {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3), size = new Float32Array(N), al = new Float32Array(N), col = new Float32Array(N * 3);
  const items = []; for (let i = 0; i < N; i++) items.push(gen(i));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(al, 1)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending,
    vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; varying float vA; varying vec3 vC;
      void main(){ vA = aAlpha; vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * ${PX_K} / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord-0.5)*2.0; ' + frag + ' }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; bgGroup.add(pts);
  return { pts, items, pos, size, al, col, geo };
};
const BOKEH_C = [[1.0, 0.25, 0.25], [0.3, 1.0, 0.45], [1.0, 0.85, 0.6], [1.0, 0.75, 0.35]];
const bokeh = pointLayer(18, (i) => {
  const D = rr(16, 26); let x, y;
  do { x = rr(-1, 1); y = rr(-1, 1) * 0.9 - 0.25 * rnd(); } while (x * x / 0.62 + (y + 0.05) * (y + 0.05) / 0.5 < 1 || (y > 0.55 && Math.abs(x) < 0.6));
  return { x: x * HW(D), y: y * HH(D), z: -D, s: rr(0.45, 1.2) * (y < -0.3 ? 1.25 : 1), a: rr(0.035, 0.075), c: BOKEH_C[i % 4], n: 1 + Math.floor(rnd() * 4), ph: rr(0, TAU), sw: rr(0.1, 0.35) };
}, 'float a = smoothstep(1.0, 0.86, d) * (0.72 + 0.28 * smoothstep(0.55, 0.95, d)); gl_FragColor = vec4(vC * a * vA, 1.0);', THREE.AdditiveBlending);
// snow: tiny far flakes + a few large soft near flakes; each falls exactly once per loop
const snowFar = pointLayer(22, () => { const D = 18; return { x: rr(-1, 1) * HW(D), y: rnd(), z: -D, s: rr(0.05, 0.08), a: rr(0.3, 0.5), sp: HH(D) * 2.4, f: 1 + Math.floor(rnd() * 2), ax: rr(0.05, 0.2), ph: rr(0, TAU) }; },
  'float a = exp(-d*d*3.5) * smoothstep(1.0, 0.6, d); gl_FragColor = vec4(vec3(0.86,0.9,1.0), a*vA);');
const snowNear = pointLayer(5, () => { const D = rr(6.5, 8.5); const sx = rnd() < 0.5 ? -1 : 1; return { x: sx * rr(0.62, 0.97) * HW(D), y: rnd(), z: -D, s: rr(0.14, 0.22), a: rr(0.1, 0.18), sp: HH(D) * 2.4, f: 1, ax: rr(0.1, 0.3), ph: rr(0, TAU) }; },
  'float a = exp(-d*d*1.8) * smoothstep(1.0, 0.4, d); gl_FragColor = vec4(vec3(0.86,0.9,1.0), a*vA);');
function updateSnow(u) {
  wall.offset.set(-u, 0.0); // one tile of sideways drift per loop
  { const L = bokeh; L.items.forEach((b, i) => { L.pos.set([b.x + b.sw * Math.sin(TAU * u + b.ph), b.y + 0.5 * b.sw * Math.sin(TAU * 2 * u + b.ph), b.z], i * 3);
    L.size[i] = b.s; L.al[i] = b.a * (0.72 + 0.28 * Math.sin(TAU * b.n * u + b.ph)); L.col.set(b.c, i * 3); });
    for (const k of ['position', 'aSize', 'aAlpha', 'aCol']) L.geo.attributes[k].needsUpdate = true; }
  for (const L of [snowFar, snowNear]) { L.items.forEach((f, i) => { L.pos.set([f.x + f.ax * Math.sin(TAU * f.f * u + f.ph), (frac(f.y - u) - 0.5) * f.sp, f.z], i * 3); L.size[i] = f.s; L.al[i] = f.a; L.col.set([1, 1, 1], i * 3); });
    for (const k of ['position', 'aSize', 'aAlpha', 'aCol']) L.geo.attributes[k].needsUpdate = true; }
}

const SP_N = 12, SP_LIFE = 1.5; // divides 18 s
const spGeo = new THREE.BufferGeometry(); const spPos = new Float32Array(SP_N * 3), spSize = new Float32Array(SP_N), spA = new Float32Array(SP_N);
const sp = Array.from({ length: SP_N }, () => ({ ph: rnd(), v: new THREE.Vector3(rr(0.02, 0.09), rr(0.02, 0.08), rr(-0.05, 0.05)), sf: rr(5, 10), sz: rr(0.012, 0.024), tw: Math.floor(rr(3, 6)), o: new THREE.Vector3(rr(0, 0.03), rr(-0.08, 0.08), rr(-0.08, 0.08)) }));
spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3)); spGeo.setAttribute('aSize', new THREE.BufferAttribute(spSize, 1)); spGeo.setAttribute('aAlpha', new THREE.BufferAttribute(spA, 1));
const spPts = new THREE.Points(spGeo, new THREE.ShaderMaterial({ vertexShader: softVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  fragmentShader: `varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float d = length(q)*2.0; float core = exp(-d*d*16.0);
   float star = exp(-abs(q.x)*50.0)*exp(-abs(q.y)*6.0) + exp(-abs(q.y)*50.0)*exp(-abs(q.x)*6.0);
   gl_FragColor = vec4(vec3(1.0,0.88,0.66)*(core*2.2 + star*1.2)*vA, 1.0); }` }));
spPts.frustumCulled = false; gun.add(spPts); // in gun space: stays at the muzzle
function updateSparkles(t) {
  for (let i = 0; i < SP_N; i++) { const s = sp[i]; const a = frac(t / SP_LIFE + s.ph); const age = a * SP_LIFE;
    spPos[i * 3] = MUZZLE_X + 0.05 + s.o.x + s.v.x * age; spPos[i * 3 + 1] = BAR_Y + s.o.y + s.v.y * age + 0.01 * Math.sin(age * s.sf); spPos[i * 3 + 2] = s.o.z + s.v.z * age;
    const env = Math.min(1, a * 10) * Math.pow(1 - a, 2.5); spA[i] = env * (0.6 + 0.4 * Math.sin(TAU * s.tw * a)); spSize[i] = s.sz * (0.8 + 0.4 * env); }
  spGeo.attributes.position.needsUpdate = true; spGeo.attributes.aSize.needsUpdate = true; spGeo.attributes.aAlpha.needsUpdate = true;
}

// ---------- post: MSAA + bloom (lights only) + SMAA + grain/vignette ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0); gl_FragColor = clamp(c, 0.0, 32.0); }' }));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.25, 0.15, 5.5));
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass(W, H));
const dither = new ShaderPass({ uniforms: { tDiffuse: { value: null }, seed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float seed; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + seed) * 43758.5453); }
   void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv-0.5; c.rgb *= 1.0 - dot(q,q)*0.5; c.rgb += (h(gl_FragCoord.xy) + h(gl_FragCoord.yx+3.1) - 1.0) * (1.6/255.0); gl_FragColor = c; }` });
composer.addPass(dither);


// ---------- shot timeline (18 s loop) ----------
const GUN_LEN = 2.92, D_FULL = GUN_LEN / (0.66 * 2 * Math.tan(14 * DEG) * (W / H)), EL_FULL = 13 * DEG, EDGE = 0.17;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), ORIGIN = new THREE.Vector3(0, 0, 0);
const gunPoint = (x, y, z, out) => { turntable.updateMatrixWorld(true); return out.set(x, y, z).applyMatrix4(gun.matrixWorld); };
function setGun(theta, bob) { turntable.rotation.y = theta; turntable.position.y = bob; turntable.updateMatrixWorld(true); }
function placeCam(tgt, d, el, az) { camera.position.set(tgt.x + d * Math.cos(el) * Math.sin(az), tgt.y + d * Math.sin(el), tgt.z + d * Math.cos(el) * Math.cos(az)); camera.lookAt(tgt); }
function fullCam(s) { // slight dolly + lower aim only around the rear-facing edge-on so the grip stays in frame
  const e = Math.pow(Math.sin(TAU * s), 2), back = Math.pow(Math.max(0, -Math.sin(TAU * s)), 2);
  placeCam(tmp.set(0, -0.02 - 0.2 * back, 0), D_FULL * (1 + 0.04 * e + 0.2 * back), EL_FULL, 0);
}
function pose(t) {
  if (t < 3) { // slow slide along the engraved frame and cylinder
    const k = ease(t / 1.5), ks = ease(t / 3);
    setGun(-0.10 * ks, 0);
    const near = gunPoint(lerp(-0.62, 0.22, ks), -0.02, 0.22, tmp2).clone();
    placeCam(new THREE.Vector3(0, -0.02, 0).lerp(near, k), lerp(D_FULL, 2.35, k), lerp(EL_FULL, 8 * DEG, k), lerp(0, 0.16, ks));
  } else if (t < 4.5) { // muzzle + holly sprig, side view: truck toward the muzzle while rising
    const tau = (t - 3) / 1.5, k = 1 - (1 - tau) * (1 - tau); setGun(0, 0);
    placeCam(gunPoint(lerp(1.25, 1.5, k), 0.2, 0.0, tmp), lerp(2.95, 2.6, k), lerp(5, 15, k) * DEG, lerp(-0.08, 0.2, k));
  } else if (t < 6) { // hat + hammer from behind-above: crane down + orbit
    const tau = (t - 4.5) / 1.5, k = 0.15 + 0.85 * tau; setGun(0, 0);
    placeCam(gunPoint(-0.42, 0.47, 0.0, tmp), lerp(2.3, 2.05, k), lerp(27, 23, k) * DEG, lerp(-2.4, -2.05, k));
  } else if (t < 17) { // pull back (angle-interpolated, never through the gun) + one eased 360
    const s = ease((t - 6) / 11); const th = -(TAU * s - EDGE * Math.sin(2 * TAU * s));
    setGun(th, 0.02 * Math.sin(2 * TAU * s));
    const k = ease((t - 6) / 2.2);
    if (k < 1) {
      const e = Math.pow(Math.sin(TAU * s), 2), back = Math.pow(Math.max(0, -Math.sin(TAU * s)), 2);
      const tg = gunPoint(-0.42, 0.47, 0.0, tmp2).clone().lerp(new THREE.Vector3(0, -0.02 - 0.2 * back, 0), k);
      placeCam(tg, lerp(2.05, D_FULL * (1 + 0.04 * e + 0.2 * back), k), lerp(23 * DEG, EL_FULL, k), lerp(-2.05, 0, k));
    } else fullCam(s);
  } else { setGun(-TAU, 0); fullCam(1); }
}

function renderFrame(f) {
  f = ((f % FRAMES) + FRAMES) % FRAMES;
  const t = f / FPS, u = f / FRAMES;
  pose(t);
  updateHat(u);
  updateBulbs(t, u); updateSnow(u); updateSparkles(t);
  dither.uniforms.seed.value = f * 1.37;
  composer.render();
}

// bare body check mode (?bare): clay material, no skin, no hat/lights/holly/ornaments
if (BARE) {
  const clay = new THREE.MeshStandardMaterial({ color: 0x9c9a96, roughness: 0.55, metalness: 0.0 });
  hatGroup.visible = false; bgGroup.visible = false; spPts.visible = false;
  for (const o of skinParts) o.visible = false;
  gun.traverse((o) => { if (!o.isMesh) return; const m = o.material;
    if (m === wireMat || (m.transparent) || m.type === 'MeshBasicMaterial') { o.visible = false; return; }
    if (m !== dark) o.material = clay; });
}
window.grabStill = (theta, q = 0.92) => { setGun(theta, 0); fullCam(0); composer.render(); return renderer.domElement.toDataURL('image/jpeg', q); };
window.renderFrame = renderFrame; window.FRAMES = FRAMES;
window.grab = (f, q = 0.92) => { renderFrame(f); return renderer.domElement.toDataURL('image/jpeg', q); };
window.projectLocal = (f, x, y, z) => { renderFrame(f); const v = gunPoint(x, y, z, new THREE.Vector3()).project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; };
{ let bad = 0; const n = new THREE.Vector3(); scene.traverse((o) => { const N = o.isMesh && o.geometry.attributes.normal; if (!N) return; for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); const l = n.length(); if (!(l > 1e-4)) bad++; } });
  window.ZERO_NORMALS = bad; if (bad) console.error('ZERO NORMALS: ' + bad); }
if (location.search.includes('bgonly')) turntable.visible = false;
window.READY = true;

if (!location.search.includes('render')) {
  const st = document.createElement('style');
  st.textContent = 'html,body{margin:0;background:#000;height:100%;display:flex;align-items:center;justify-content:center}canvas{width:100vw!important;height:56.25vw!important;max-height:100vh;max-width:177.78vh}';
  document.head.appendChild(st);
  const t0 = performance.now();
  const loop = () => { renderFrame(Math.floor((performance.now() - t0) / 1000 * FPS)); requestAnimationFrame(loop); };
  loop();
}
