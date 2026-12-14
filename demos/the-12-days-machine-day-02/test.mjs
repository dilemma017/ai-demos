import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {score, FPS, SR, SPF} from './src/score.mjs';

const s = score(2);
assert.equal(FPS, 60);
assert.equal(SR, 48000);
assert.equal(SPF, 800);
assert.equal(s.frames, 956);
assert.equal(s.notes.length, 27);
assert.equal(s.notes[0].f * SPF, 9600);
assert.equal(s.last, 760);
assert.equal(s.notes.at(-1).f, s.last);
assert.equal(s.notes.filter(n => n.voice === 2).length, 18);
assert.equal(s.notes.find(n => n.voice === 1).f, 540);
assert.equal(s.notes.filter(n => n.voice === 1).length, 9);
for (const [i, note] of s.notes.entries()) {
  assert.ok(Number.isInteger(note.f) && note.f < s.frames);
  if (i) assert.ok(note.f > s.notes[i - 1].f);
}
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '1b56f5213c5df9245c2d65ea131cd05240c70063e650f636e9bc2aaef15098ec');
console.log('Day 2 matches the original score, with 27 notes over 956 frames.');
