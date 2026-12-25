import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { files, withTable } from '../../scripts/build-readme.js';
import { errors } from '../../src/errors.js';

for (const file of files) {
  test(`${file} has the current table of all codes`, () => {
    const { current, updated } = withTable(file);
    assert.equal(current, updated);
    for (const { normal, censored } of errors) assert.ok(current.includes(`${normal} | ${censored} |`));
  });
}

test('links between the documents work', () => {
  const root = new URL('../../', import.meta.url);
  for (const file of [...files, ...readdirSync(new URL('docs/', root)).filter((name) => name.endsWith('.md')).map((name) => `docs/${name}`)]) {
    const text = readFileSync(new URL(file, root), 'utf8');
    for (const [, target] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, new URL(file, root))), `${file}: ${target}`);
    }
  }
});
