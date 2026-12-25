import assert from 'node:assert/strict';
import { request } from 'node:http';
import { describe, test } from 'node:test';
import express5 from 'express';
import express4 from 'express4';
import { errors } from '../../src/errors.js';
import { createBrainrot, httpError, methodNotAllowed } from '../../src/index.js';
import { createLog } from '../../src/log.js';

const HTML = { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' };

// fetch() turns a 407 into a network error, so this goes through plain HTTP.
const rawGet = (url) => new Promise((done, fail) => {
  request(url, { headers: HTML, agent: false }, async (res) => {
    done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(await res.toArray()).toString() });
  }).on('error', fail).end();
});

for (const [version, express] of [['4', express4], ['5', express5]]) {
  describe(`Express ${version}`, () => {
    async function start(t, options, routes = () => {}) {
      const entries = [];
      const brainrot = createBrainrot({ logger: (entry) => entries.push(entry), rateLimit: false, ...options });
      const app = express();
      app.use(brainrot.before);
      routes(app);
      app.use(brainrot.after);
      const server = await new Promise((done) => { const s = app.listen(0, '127.0.0.1', () => done(s)); });
      t.after(() => { server.closeAllConnections(); server.close(); });
      const url = `http://127.0.0.1:${server.address().port}`;
      return { url, entries, get: (path, init) => fetch(url + path, { headers: HTML, ...init }) };
    }

    for (const mode of ['normal', 'censored']) {
      test(`all 40 codes: real status and exact ${mode} text`, async (t) => {
        const { url } = await start(t, { mode }, (app) => {
          app.get('/fail/:code', (req, res, next) => next(httpError(Number(req.params.code))));
        });
        await Promise.all(errors.map(async (error) => {
          const response = await rawGet(`${url}/fail/${error.code}`);
          assert.equal(response.status, error.code);
          assert.equal(response.headers['cache-control'], 'no-store');
          assert.ok(response.body.includes(`<p class="msg">${error[mode]}</p>`), String(error.code));
        }));
      });
    }

    test('unknown page is a real 404, the API and JSON clients get JSON', async (t) => {
      const { get } = await start(t);
      const page = await get('/nope');
      assert.equal(page.status, 404);
      assert.match(page.headers.get('content-type'), /text\/html/);
      for (const [path, headers] of [['/api/nope', HTML], ['/API', HTML], ['/nope', { accept: 'application/json' }]]) {
        const response = await get(path, { headers });
        assert.equal(response.status, 404);
        assert.deepEqual(await response.json(), { error: { status: 404, message: 'Not Found' } });
      }
      assert.match((await get('/apiary')).headers.get('content-type'), /text\/html/);
    });

    test('thrown errors give a 500 without any detail', async (t) => {
      const seen = [];
      const { get } = await start(t, { onError: (error) => seen.push(error) }, (app) => {
        app.get('/throw', () => { throw new Error('secret at /srv/app/db.js'); });
        app.get('/string', () => { throw 'secret string'; });
        app.get('/weird', (req, res, next) => next({ status: 200, message: 'secret' }));
        app.get('/api/throw', () => { throw new Error('secret'); });
      });
      for (const path of ['/throw', '/string', '/weird', '/api/throw']) {
        const response = await get(path);
        assert.equal(response.status, 500, path);
        assert.doesNotMatch(await response.text(), /secret|srv|\.js:\d|at .*\(/);
      }
      assert.equal(seen.length, 4);
    });

    test('unknown codes keep their status', async (t) => {
      const { get } = await start(t, {}, (app) => {
        app.get('/:code', (req, res, next) => next(httpError(Number(req.params.code))));
      });
      const response = await get('/499');
      assert.equal(response.status, 499);
      assert.match(await response.text(), /YAPPING ABOUT[\s\S]*class="code">499</);
    });

    test('nothing from the request is reflected', async (t) => {
      const { get } = await start(t);
      for (const path of ['/<script>alert(1)</script>', '/x?q=<script>alert(1)</script>', '/%3Cscript%3Ealert(1)']) {
        const response = await get(path);
        assert.equal(response.status, 404);
        assert.doesNotMatch(await response.text(), /alert\(1\)/);
      }
    });

    test('required headers, overridable and safe', async (t) => {
      const { get } = await start(t, {}, (app) => {
        app.get('/fail/:code', (req, res, next) => next(httpError(Number(req.params.code))));
        app.get('/custom', (req, res, next) => next(httpError(503, { 'retry-after': 7 })));
        app.get('/bad', (req, res, next) => next(httpError(503, { 'Retry-After': 'a\r\nx: y' })));
        app.route('/only-get').get((req, res) => res.send('ok')).all(methodNotAllowed('GET', 'HEAD'));
      });
      for (const [code, name, value] of [
        [401, 'www-authenticate', 'Bearer'], [405, 'allow', 'GET, HEAD'], [429, 'retry-after', '60'], [503, 'retry-after', '60'],
      ]) assert.equal((await get(`/fail/${code}`)).headers.get(name), value);
      assert.equal((await get('/custom')).headers.get('retry-after'), '7');
      assert.equal((await get('/bad')).headers.get('retry-after'), '60');
      const post = await get('/only-get', { method: 'POST' });
      assert.equal(post.status, 405);
      assert.equal(post.headers.get('allow'), 'GET, HEAD');
    });

    test('426 sends Upgrade', async (t) => {
      const { url } = await start(t, {}, (app) => app.get('/', (req, res, next) => next(httpError(426))));
      const { headers } = await rawGet(url);
      assert.equal(headers.upgrade, 'HTTP/2.0');
    });

    test('rate limit answers with a real 429, assets are not counted', async (t) => {
      const { get } = await start(t, { rateLimit: { windowMs: 60_000, limit: 2 } }, (app) => app.get('/', (req, res) => res.send('ok')));
      for (let i = 0; i < 4; i += 1) assert.equal((await get('/_67/67.css')).status, 200);
      const statuses = [];
      for (let i = 0; i < 3; i += 1) statuses.push((await get('/')).status);
      assert.deepEqual(statuses, [200, 200, 429]);
      const limited = await get('/');
      assert.ok(Number(limited.headers.get('retry-after')) > 0);
      assert.match(await limited.text(), /SAY LESS BRO/);
      assert.equal((await (await get('/api/x')).json()).error.status, 429);
    });

    test('a started response is left to Express', async (t) => {
      const { get } = await start(t, {}, (app) => {
        app.set('env', 'test');
        app.get('/', (req, res, next) => { res.write('partial'); setImmediate(() => next(new Error('late'))); });
      });
      await assert.rejects(async () => (await get('/')).text());
    });

    test('headers of the unsent body are dropped', async (t) => {
      const { get } = await start(t, {}, (app) => app.get('/', (req, res) => {
        res.set({ 'Content-Encoding': 'gzip', ETag: '"x"', 'Content-Disposition': 'attachment' });
        throw new Error('x');
      }));
      const { headers } = await get('/');
      for (const name of ['content-encoding', 'content-disposition']) assert.equal(headers.get(name), null);
      assert.notEqual(headers.get('etag'), '"x"');
    });

    test('log: fields only, no query, no line breaks', async (t) => {
      const { get, entries } = await start(t, {}, (app) => app.get('/ok', (req, res) => res.send('ok')));
      const response = await get('/login?token=hunter2', { headers: { ...HTML, cookie: 'sid=hunter2', authorization: 'Bearer hunter2' } });
      await get('/ok?file=../../etc/passwd');
      await get('/ok');
      assert.equal(entries.length, 2);
      assert.deepEqual(Object.keys(entries[0]), ['time', 'status', 'method', 'path', 'ip', 'requestId', 'suspicious']);
      assert.equal(entries[0].path, '/login');
      assert.equal(entries[0].requestId, response.headers.get('x-request-id'));
      assert.doesNotMatch(JSON.stringify(entries), /hunter2/);
      assert.deepEqual([entries[1].status, entries[1].path, entries[1].suspicious], [200, '/ok', true]);
    });

    test('log: line breaks and control characters are removed', () => {
      let entry;
      createLog((value) => { entry = value; })({ method: 'GET', url: '/a\r\nFAKE\u2028x\u0000\u001b[31m?q=1', ip: '::1\n' }, 404, false);
      assert.equal(entry.path, '/aFAKEx[31m');
      assert.equal(entry.ip, '::1');
    });

    test('a broken logger does not break the page', async (t) => {
      const { get } = await start(t, { logger: () => { throw new Error('disk full'); } });
      assert.equal((await get('/nope')).status, 404);
    });

    test('assets: css, js and images are served, other files are not', async (t) => {
      const { get } = await start(t);
      for (const [path, type] of [['67.css', 'text/css'], ['images.css', 'text/css'], ['67.js', 'text/javascript'], ['img/404/404-1.webp', 'image/webp']]) {
        const response = await get(`/_67/${path}`);
        assert.equal(response.status, 200, path);
        assert.ok(response.headers.get('content-type').startsWith(type), path);
      }
      for (const path of ['img/404/', 'img/..%2f..%2fpackage.json', 'img/%', 'nope.css']) {
        assert.ok([400, 404].includes((await get(`/_67/${path}`)).status), path);
      }
    });
  });
}
