import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(6);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1432, 1236, 54]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 46);
assert.deepEqual([6,5,4,3,2,1].map(v => line(s,v).length), [20,8,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,732,840,948,1056]);
assert.deepEqual([0,1,2,3,4,5].map(i => line(s,6,i).length), [4,3,3,3,3,4]);
assert.deepEqual(line(s,6,0).map(n => n.f), [12,156,264,516]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  'd1fa6286ba9e6f4a0909588454a49592495a600ad22dae025958611883fdf2c3');
console.log('Day 6 matches the original score, with 54 notes over 1432 frames.');
