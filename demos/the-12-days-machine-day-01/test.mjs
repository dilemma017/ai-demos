import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {score, FPS, SR, SPF} from './src/score.mjs';

const s = score(1);
assert.equal(FPS, 60);
assert.equal(SR, 48000);
assert.equal(SPF, 800);
assert.equal(s.frames, 780);
assert.equal(s.notes.length, 21);
assert.equal(s.notes[0].f * SPF, 9600);
assert.equal(s.last, 584);
assert.equal(s.notes.at(-1).f, s.last);
for (const [i, note] of s.notes.entries()) {
  assert.ok(Number.isInteger(note.f) && note.f < s.frames);
  if (i) assert.ok(note.f > s.notes[i - 1].f);
}
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '29fe3db653c1751755f8fcb19096f47c9d857d611445c0dbc9080756bb7e53ec');
console.log('Day 1 matches the original score, with 21 notes over 780 frames.');
