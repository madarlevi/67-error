import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { configs } from '../../scripts/build-configs.js';

test('generated config files are up to date', () => {
  for (const [file, content] of Object.entries(configs)) {
    assert.equal(readFileSync(new URL(`../../configs/${file}`, import.meta.url), 'utf8'), content, file);
  }
});
