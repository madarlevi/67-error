import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { errors } from '../../src/errors.js';

const root = fileURLToPath(new URL('../..', import.meta.url));

test('preview has a working link to both versions of every page', () => {
  execFileSync(process.execPath, ['scripts/build-preview.js'], { cwd: root });
  const index = readFileSync(`${root}/site/index.html`, 'utf8');
  for (const { code, normal, censored } of errors) {
    for (const [mode, text] of Object.entries({ normal, censored })) {
      assert.ok(index.includes(`href="${mode}/${code}.html"`));
      const page = readFileSync(`${root}/site/${mode}/${code}.html`, 'utf8');
      assert.ok(page.includes(text.replaceAll('&', '&amp;')), `${mode} ${code}`);
      assert.ok(page.includes('/67-error/_67/67.css'));
    }
    assert.ok(existsSync(`${root}/site/_67/img/${code}/${code}-1.webp`));
  }
  assert.equal(readFileSync(`${root}/site/404.html`, 'utf8'), readFileSync(`${root}/site/censored/404.html`, 'utf8'));
});
