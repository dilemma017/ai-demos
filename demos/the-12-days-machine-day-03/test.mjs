import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(3);
assert.equal(FPS, 60);
assert.equal(SR, 48000);
assert.equal(SPF, 800);
assert.equal(s.frames, 1088);
assert.equal(s.notes.length, 33);
assert.equal(s.notes[0].f * SPF, 9600);
assert.equal(s.last, 892);
assert.equal(s.notes.at(-1).f, s.last);
assert.deepEqual([3, 2, 1].map(voice => line(s, voice).length), [20, 4, 9]);
assert.deepEqual(line(s, 3).filter(n => n.support).map(n => [n.f, n.player]),
  [[562, 0], [595, 1], [650, 2]]);
assert.equal(line(s, 2)[0].f, 540);
assert.equal(line(s, 1)[0].f, 672);
for (const [i, note] of s.notes.entries()) {
  assert.ok(Number.isInteger(note.f) && note.f < s.frames);
  if (i) assert.ok(note.f > s.notes[i - 1].f);
}
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '095e8100df073bcb61c5651cfa522186f6292ffda08509085bd8a7d8369a21f2');
console.log('Day 3 matches the original score, with 33 notes over 1088 frames.');
