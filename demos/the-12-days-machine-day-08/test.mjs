import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(8);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1648, 1452, 74]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 57);
assert.deepEqual([8,7,6,5,4,3,2,1].map(v => line(s,v).length), [24,9,7,8,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,444,552,660,948,1056,1164,1272]);
assert.deepEqual(Array.from({length:8}, (_,i) => line(s,8,i).length), [4,3,3,4,2,2,2,4]);
assert.deepEqual(line(s,8).slice(0,8).map(n => n.player), [0,1,2,3,7,6,5,4]);
assert.deepEqual(line(s,8).filter(n => n.f>=444).map(n => [n.f,n.player]), [[444,0],[480,3],[516,7]]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '4cd55bedf5ae040417a60ec028a4e828a49e00ca9a84e8917b1cf07953009e47');
console.log('Day 8 matches the original score, with 74 notes over 1648 frames.');
