// The same checks run against every server.
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { errors } from '../../src/errors.js';

export function call(url, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((done, fail) => {
    const req = request(url, { method, agent: false, timeout: 20_000, headers: { accept: 'text/html,*/*', ...headers } }, async (res) => {
      try {
        done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(await res.toArray()) });
      } catch (error) { fail(error); }
    });
    req.on('timeout', () => req.destroy(new Error('client timeout')));
    req.on('error', fail).end(body);
  });
}

const textOf = (code) => errors.find((error) => error.code === code).censored;

function assertPage(response, code) {
  const html = response.body.toString();
  assert.equal(response.status, code);
  assert.match(response.headers['content-type'], /^text\/html/);
  assert.ok(html.includes(`<p class="msg">${textOf(code)}</p>`), `text of ${code}`);
  assert.ok(html.includes(`<small class="code">${code}</small>`), `corner code of ${code}`);
  assert.ok(!html.includes('SECRET'), 'app detail leaked');
}

function assertJson(response, code, body) {
  assert.equal(response.status, code);
  assert.match(response.headers['content-type'], /^application\/json/);
  assert.deepEqual(JSON.parse(response.body), body);
}

/**
 * url: address of the server, control: address of the app's control port,
 * server: an entry of servers.js
 */
export function cases({ url, control, server }) {
  const get = (path, options) => call(url + path, { ...options, headers: { ...(server.host && { host: server.host }), ...options?.headers } });
  const stopped = async (check) => {
    await call(`${control}/stop`);
    try { await check(); } finally { await call(`${control}/start`); }
  };
  return [
    ['unknown page: real 404 and the 67 page', async () => {
      const response = await get('/nope?q=<script>x</script>');
      assertPage(response, 404);
      assert.match(response.headers['cache-control'], /no-store/);
    }],
    ['app sends 500: real 500 and the 67 page', async () => {
      assertPage(await get('/fail/500'), 500);
      assertPage(await get('/fail/500', { method: 'POST', body: 'x=1' }), 500);
    }],
    ['app sends any of the 40 codes', async () => {
      const failed = [];
      await Promise.all(errors.map(async ({ code }) => {
        try {
          const response = await get(`/fail/${code}`);
          if (server.passCodes?.includes(code)) assert.equal(response.status, code);
          else assertPage(response, code);
        } catch (error) { failed.push([code, error.message.split('\n')[0]]); }
      }));
      assert.equal(failed.map(([code, reason]) => `${code}: ${reason}`).join('\n'), '');
    }],
    [`headers of the app survive${server.lostHeaders ? ` (known loss: ${server.lostHeaders.join(', ')})` : ''}`, async () => {
      for (const [code, name, value] of [
        [401, 'www-authenticate', 'Bearer realm="app"'], [405, 'allow', 'GET'], [429, 'retry-after', '67'], [503, 'retry-after', '67'],
      ]) {
        if (!server.lostHeaders?.includes(name)) assert.equal((await get(`/fail/${code}`)).headers[name], value, `${name} of ${code}`);
      }
    }],
    [`stopped app: real ${server.stopped}`, () => stopped(async () => {
      assertPage(await get('/'), server.stopped);
    })],
    [`slow app: real ${server.slow ?? 504}`, async () => assertPage(await get('/slow'), server.slow ?? 504)],
    ['API errors stay unchanged JSON', async () => {
      for (const code of [400, 404, 422, 500, 503]) {
        assertJson(await get(`/api/fail/${code}`), code, { app: 'json', code });
      }
    }],
    ['stopped app: the API never gets HTML', () => stopped(async () => {
      const response = await get('/api/x');
      assert.equal(response.status, server.stopped);
      if (server.apiJson === false) assert.doesNotMatch(response.headers['content-type'] ?? '', /html/);
      else assert.equal(JSON.parse(response.body).error.status, server.stopped);
    })],
    ['healthy page: unchanged 200', async () => {
      const response = await get('/');
      assert.equal(response.status, 200);
      assert.equal(response.body.toString(), '<h1>hello from the app</h1>');
    }],
    ['stopped app: css, js and image still load', () => stopped(async () => {
      const types = { '67.css': 'text/css', 'images.css': 'text/css', '67.js': 'javascript', 'icon.svg': 'image/svg+xml', 'img/404/404-1.webp': 'image/webp' };
      for (const [file, type] of Object.entries(types)) {
        const response = await get(`/_67/${file}`);
        assert.equal(response.status, 200, file);
        assert.ok(response.headers['content-type'].includes(type), `${file}: ${response.headers['content-type']}`);
        assert.ok(response.body.length > 50, file);
      }
    })],
    ...(server.hugeHeader ? [[`too large headers: real ${server.hugeHeader}`, async () => {
      assertPage(await get('/', { headers: { cookie: 'a'.repeat(60_000) } }), server.hugeHeader);
    }]] : []),
    ['error page opened directly is not a 200', async () => {
      const { status } = await get('/_67/pages/404.html');
      assert.ok(status >= 400, `got ${status}`);
    }],
  ];
}
