import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(10);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1864, 1668, 98]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 68);
assert.deepEqual([10,9,8,7,6,5,4,3,2,1].map(v => line(s,v).length), [25,12,11,9,7,8,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,552,660,768,876,1164,1272,1380,1488]);
assert.deepEqual(Array.from({length:10}, (_,i) => line(s,10,i).length), [4,3,4,2,2,2,2,2,2,2]);
assert.deepEqual(line(s,10).slice(0,10).map(n => n.player), [0,1,2,3,4,9,8,7,6,5]);
assert.deepEqual(line(s,10).filter(n => n.f>=444).map(n => [n.f,n.player]), [[444,0],[516,2]]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  'ff66ea89acba8f18af104675a3406779de177e1e199dd60d2f69bb886b3e2d53');
console.log('Day 10 matches the original score, with 98 notes over 1864 frames.');
