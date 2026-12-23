import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(11);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1972, 1776, 117]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 78);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,552,660,768,876,984,1272,1380,1488,1596]);
assert.deepEqual(Array.from({length:11}, (_,i) => line(s,11,i).length), [2,3,4,3,2,2,2,3,2,3,2]);
assert.deepEqual(line(s,11).slice(0,11).map(n => n.player), [0,1,2,3,4,10,9,8,7,6,5]);
assert.deepEqual(line(s,4).filter(n => n.f < 336).map(n => n.f), [300,318]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  'a0870045bd75f374f15df642b42441d068113c5866bf8e140c2ab2a6afefdec8');
console.log('Day 11 matches the original score, with 117 notes over 1972 frames.');
