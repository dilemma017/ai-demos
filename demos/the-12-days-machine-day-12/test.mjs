import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(12);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [2374, 2064, 212]);
assert.deepEqual(s.phrases.map(p => p.hour), [12,11,10,9,8,7,6,5,4,3,2,1]);
assert.deepEqual(s.tutti, [1884, 1956]);
for (const f of s.tutti) assert.equal(new Set(s.notes.filter(n => n.f === f).map(n => n.voice)).size, 12);
assert.deepEqual(s.notes.filter(n => n.f === s.last).map(n => n.voice), [1]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '9fd4e2a15807f902e4f7090070bb6227b1b87d12a91b13bba0127adef7460ede');
console.log('Day 12 matches the original score, with 212 notes over 2374 frames.');
