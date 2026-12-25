import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { errors, jsonError, lookup, resolveMode } from '../../src/errors.js';
import { mergeTables } from '../../src/parse-errors.js';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const normal = read('67-errors.md');
const censored = read('67-errors-censored.md');

test('data/errors.json is up to date with the markdown files', () => {
  assert.deepEqual(errors, mergeTables(normal, censored));
  assert.equal(errors.length, 40);
});

test('the build stops when a code is missing, duplicated or different', () => {
  const without = censored.replace(/^\| 404 .*\n/m, '');
  assert.throws(() => mergeTables(normal, without), /expected 40 codes, found 39/);
  assert.throws(() => mergeTables(normal, without.replace(/^(\| )403( .*\n)/m, '$&$1403$2')), /duplicate code/);
  assert.throws(() => mergeTables(normal, censored.replace('| 404 |', '| 499 |')), /404 is missing/);
});

test('unknown codes borrow the text of 400 or 500 but keep the real status', () => {
  assert.equal(lookup(499).normal, lookup(400).normal);
  assert.equal(lookup(599).normal, lookup(500).normal);
  assert.equal(lookup(499).status, 499);
  assert.deepEqual(jsonError(499), { error: { status: 499, message: 'Client Error' } });
  assert.throws(() => lookup(200), RangeError);
});

test('mode: censored by default, environment variable, typo is an error', (t) => {
  const before = process.env.BRAINROT_MODE;
  t.after(() => { if (before === undefined) delete process.env.BRAINROT_MODE; else process.env.BRAINROT_MODE = before; });
  delete process.env.BRAINROT_MODE;
  assert.equal(resolveMode(), 'censored');
  process.env.BRAINROT_MODE = 'normal';
  assert.equal(resolveMode(), 'normal');
  assert.equal(resolveMode('censored'), 'censored');
  assert.throws(() => resolveMode('spicy'), /Unknown mode/);
});
