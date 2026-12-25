// The same error page with real, missing and corrupt images: /real/404, /none/404, /corrupt/404
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import { createBrainrot, httpError } from '../../src/index.js';
import { renderPage } from '../../src/template.js';

const temp = mkdtempSync(join(tmpdir(), '67-browser-'));
const corrupt = join(temp, 'corrupt');
mkdirSync(join(corrupt, '404'), { recursive: true });
for (const name of ['a.webp', 'b.png']) writeFileSync(join(corrupt, '404', name), 'this is not an image');

const app = express();
app.get('/', (req, res) => res.send('home'));
for (const [name, images] of [['real', undefined], ['none', join(temp, 'none')], ['corrupt', corrupt]]) {
  const brainrot = createBrainrot({ mode: 'normal', base: `/${name}/_67/`, images, rateLimit: false, logger: () => {} });
  app.use(brainrot.before);
  app.get(`/${name}/:code`, (req, res, next) => brainrot.errorHandler(httpError(Number(req.params.code)), req, res, next));
}
// Chromium refuses to show a 407 that does not come from a proxy, so its layout is checked with a 200.
app.get('/layout/407', (req, res) => {
  res.send(renderPage({ status: 407, mode: 'normal', base: '/real/_67/', folder: '407', count: 4 }));
});
app.listen(Number(process.argv[2]), '127.0.0.1');
