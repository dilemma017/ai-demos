import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(5);
assert.deepEqual([FPS, SR, SPF], [60, 48000, 800]);
assert.deepEqual([s.frames, s.last, s.notes.length], [1324, 1128, 45]);
assert.equal(new Set(s.notes.map(n => n.f)).size, 41);
assert.deepEqual([5,4,3,2,1].map(v => line(s,v).length), [19,7,5,5,9]);
assert.deepEqual(s.phrases.map(p => p.f), [336,624,732,840,948]);
assert.deepEqual(line(s,5).filter(n => n.f === 8*FPS).map(n => n.player).sort(), [0,2,3]);
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '4adf686ffb796cdd961393cd42503b389759f2b54f8bfc589b815b6b63b4ac9c');
console.log('Day 5 matches the original score, with 45 notes over 1324 frames.');
