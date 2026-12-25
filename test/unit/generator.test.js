import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { errors } from '../../src/errors.js';
import { generate } from '../../src/generator.js';
import { EFFECTS, renderPage } from '../../src/template.js';

const cli = fileURLToPath(new URL('../../bin/67-error.js', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), '67-error-'));
after(() => rmSync(temp, { recursive: true, force: true }));
const noImages = join(temp, 'none');
const page = (out, file) => readFileSync(join(temp, out, '_67', file), 'utf8');

for (const mode of ['normal', 'censored']) {
  test(`all 40 pages contain the exact ${mode} text and the real code`, async () => {
    await generate({ out: join(temp, mode), mode, images: noImages });
    for (const error of errors) {
      const html = page(mode, `pages/${error.code}.html`);
      assert.ok(html.includes(`<p class="msg">${error[mode]}</p>`), `text of ${error.code}`);
      assert.ok(html.includes(`<title>67 ERROR | ${error.code}</title>`));
      assert.ok(html.includes(`<small class="code">${error.code}</small>`));
      assert.deepEqual(JSON.parse(page(mode, `pages/${error.code}.json`)),
        { error: { status: error.code, message: error.name } });
    }
  });
}

test('no inline script, no inline style, nothing external', () => {
  const html = renderPage({ status: 404, mode: 'normal', folder: 'none', count: 0 });
  assert.doesNotMatch(html, /<script(?! src="\/_67\/)|<style|\sstyle=|\son\w+=|https?:|src="\/\//);
});

test('at least six effects are used', () => {
  const used = new Set(errors.map(({ code }) =>
    /fx-(\w+)/.exec(renderPage({ status: code, mode: 'normal', folder: 'none', count: 0 }))[1]));
  assert.equal(used.size, EFFECTS.length);
  assert.ok(used.size >= 6);
});

test('settings are escaped and dangerous links are refused', () => {
  const base = { status: 404, mode: 'normal', folder: 'none', count: 0 };
  const html = renderPage({ ...base, homeLabel: '<script>"x"</script>', homeUrl: '/?a="><b>&c' });
  assert.ok(html.includes('&lt;script&gt;&quot;x&quot;&lt;/script&gt;'));
  assert.ok(html.includes('href="/?a=&quot;&gt;&lt;b&gt;&amp;c"'));
  for (const homeUrl of ['javascript:alert(1)', '//evil.example', 'data:text/html,x']) {
    assert.throws(() => renderPage({ ...base, homeUrl }), /Invalid home URL/);
  }
});

test('images: own folder, then common, then only the emoji', async () => {
  const images = join(temp, 'images');
  for (const [folder, file] of [['404', "a b'(1).webp"], ['404', 'notes.txt'], ['common', 'c.png']]) {
    mkdirSync(join(images, folder), { recursive: true });
    writeFileSync(join(images, folder, file), 'x');
  }
  mkdirSync(join(images, '500'));
  await generate({ out: join(temp, 'img'), images, base: '/my/_67/', root: true });
  assert.match(page('img', 'pages/404.html'), /class="k404 [^"]*" data-images="1"/);
  assert.match(page('img', 'pages/500.html'), /class="kcommon [^"]*" data-images="1"/);
  assert.equal(page('img', 'images.css'),
    '.k404 .img{background-image:url("img/404/a%20b%27%281%29.webp")}\n.kcommon .img{background-image:url("img/common/c.png")}\n');
  assert.ok(existsSync(join(temp, 'img', '_67', 'img', '404', "a b'(1).webp")));
  assert.match(readFileSync(join(temp, 'img', '404.html'), 'utf8'), /href="\/my\/_67\/67\.css"/);
  assert.match(page('normal', 'pages/404.html'), /class="knone [^"]*" data-images="0"/);
});

test('CLI: flags win over the environment, mistakes exit with 1', () => {
  const out = join(temp, 'cli');
  const env = { ...process.env, BRAINROT_MODE: 'censored' };
  execFileSync(process.execPath, [cli, 'generate', '--out', out, '--mode', 'normal', '--images', noImages], { env });
  assert.match(page('cli', 'pages/403.html'), /U R CHOPPED AF/);
  for (const args of [['generate', '--mode', 'x'], ['explode'], ['generate', '--base', '/../']]) {
    const result = spawnSync(process.execPath, [cli, ...args, ...(args[0] === 'generate' ? ['--out', out] : [])]);
    assert.equal(result.status, 1, args.join(' '));
  }
});
