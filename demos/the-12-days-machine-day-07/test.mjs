import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(7);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1540, 1344, 64]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 53);
assert.deepEqual([7,6,5,4,3,2,1].map(v => line(s,v).length), [23,7,8,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,552,840,948,1056,1164]);
assert.deepEqual([0,1,2,3,4,5,6].map(i => line(s,7,i).length), [3,3,3,4,3,4,3]);
assert.deepEqual(line(s,7,1).map(n => n.f), [12,156,354]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  'abb908d451986991b74e9d688fbec7cd9692d2639dd48e4f3fc1537ed5bad4de');
console.log('Day 7 matches the original score, with 64 notes over 1540 frames.');