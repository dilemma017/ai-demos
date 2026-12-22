import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(9);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1756, 1560, 86]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 63);
assert.deepEqual([9,8,7,6,5,4,3,2,1].map(v => line(s,v).length), [25,11,9,7,8,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,552,660,768,1056,1164,1272,1380]);
assert.deepEqual(Array.from({length:9}, (_,i) => line(s,9,i).length), [2,3,4,2,4,2,4,2,2]);
assert.deepEqual(line(s,9).slice(0,9).map(n => n.player), [1,0,2,3,4,5,6,7,8]);
assert.deepEqual(line(s,9).filter(n => n.f>=444).map(n => [n.f,n.player]), [[462,6],[498,4],[534,2]]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '6ca69404df91719fbeb837ae329a31d0b4de5a2ae71b015e29aaedec740c5f5f');
console.log('Day 9 matches the original score, with 86 notes over 1756 frames.');
