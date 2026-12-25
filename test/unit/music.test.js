import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { errors } from '../../src/errors.js';

const window = {};
vm.runInNewContext(readFileSync(new URL('../../assets/music.js', import.meta.url), 'utf8'), { window });
const { compose } = window.E67;

test('every code has its own tune', () => {
  const tunes = errors.map(({ code }) => JSON.stringify(compose(code).bars));
  assert.equal(new Set(tunes).size, errors.length);
});

test('a code always has the same tune', () => {
  assert.equal(JSON.stringify(compose(404)), JSON.stringify(compose(404)));
});

test('tunes stay in a range that can be heard', () => {
  for (const { code } of errors) {
    const { bars, beat } = compose(code);
    assert.equal(bars.length, 8);
    assert.ok(beat > 0.6 && beat < 0.9, String(code));
    for (const { notes } of bars) {
      assert.ok(notes.length >= 2);
      for (const { note } of notes) assert.ok(note >= 60 && note <= 96, `${code}: ${note}`);
    }
  }
});
