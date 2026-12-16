import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {arrange, line} from './src/parts.mjs';
import {FPS, SR, SPF} from './src/score.mjs';

const s = arrange(4);
assert.equal(FPS, 60);
assert.equal(SR, 48000);
assert.equal(SPF, 800);
assert.equal(s.frames, 1220);
assert.equal(s.notes.length, 36);
assert.equal(s.notes[0].f * SPF, 9600);
assert.equal(s.last, 1024);
assert.equal(s.notes.at(-1).f, s.last);
assert.deepEqual([4, 3, 2, 1].map(voice => line(s, voice).length), [17, 6, 4, 9]);
assert.deepEqual(line(s, 3).filter(n => n.support).map(n => [n.f, n.player]),
  [[408, 0], [496, 1]]);
assert.equal(line(s, 3).find(n => !n.support).f, 540);
assert.equal(line(s, 2)[0].f, 672);
assert.equal(line(s, 1)[0].f, 804);
assert.deepEqual(line(s, 4).slice(0,4).map(n => n.player), [0,3,1,2]);
for (const [i, note] of s.notes.entries()) {
  assert.ok(Number.isInteger(note.f) && note.f < s.frames);
  if (i) assert.ok(note.f > s.notes[i - 1].f || (note.f === s.notes[i - 1].f && note.support && [408, 496].includes(note.f)));
}
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
  '5fb05d01e2999382ac0b9a4fe61862e95ccc074b7190636a3957abea7e673d74');
console.log('Day 4 matches the original score, with 36 notes over 1220 frames.');
