#!/usr/bin/env node
// drive.cjs - CLI front-end for the v3 renderer (render.py: CPU renderer, C core fx.so, deterministic renderFrame(f)).
// usage:
//   node drive.cjs --from 0 --to 57 [--out segs/seg_00000_00057.mkv]   render frames [from,to) into ONE segment file (MJPEG q2, 4:4:4)
//   node drive.cjs --stills 57,150,551 [--outdir stills]               render single frames to JPEG
//   node drive.cjs --time 560,561,...                                   time frames (s/frame per scene type and sub-frame count)
//   node drive.cjs --hits hits.json                                     export beat grid + scripted events + physics impacts
//   node drive.cjs --prep                                               build the cached assets (photos, nebula, physics) once
// env: FPS=60|30, PYTHON=python3
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const py = process.env.PYTHON || 'python3';
const args = process.argv.slice(2);
if (!args.length) { console.error('usage: node drive.cjs --from N --to M [--out file] | --stills a,b | --time a,b | --hits file | --prep'); process.exit(1); }
const r = spawnSync(py, [path.join(__dirname, 'render.py'), ...args], { stdio: 'inherit', cwd: __dirname, env: process.env });
process.exit(r.status === null ? 1 : r.status);
