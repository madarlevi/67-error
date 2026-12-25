# Node.js and Express

Tested with **Express 5.3.0** and **4.22.3** on Node.js 22, 24 and 26.

## 1. Back up

```sh
git switch -c add-67-error
```

## 2. Install

The package is not on npm yet, install it from GitHub:

```sh
npm install express github:madarlevi/67-error
```

## 3. Add it

```js
import express from 'express';
import { createBrainrot, httpError, methodNotAllowed } from '67-error';

const app = express();
app.set('trust proxy', 1); // see below
const brainrot = createBrainrot({ mode: 'censored', api: '/api' });

app.use(brainrot.before); // assets, log of suspicious requests, rate limit

app.route('/hello')
  .get((req, res) => res.send('hello'))
  .all(methodNotAllowed('GET', 'HEAD'));
app.get('/closed', () => { throw httpError(503, { 'Retry-After': '120' }); });

app.use(brainrot.after); // 404 and error handler, always last
app.listen(3000);
```

Browsers get the page. Paths below `api`, and clients that ask for JSON, get `{ "error": { "status": 404, "message": "Not Found" } }`.

## Options

| Option | Default | Meaning |
|---|---|---|
| `mode` | `BRAINROT_MODE`, then `censored` | `censored` or `normal` |
| `api` | `'/api'` | Path, list of paths, or a function `(req) => boolean` |
| `homeUrl`, `homeLabel` | `/`, `Vissza a főoldalra` | The button |
| `images` | built-in pictures | Folder with `404/`, `common/` and so on, read once at start |
| `music` | built-in, one tune per code | Path of your own audio file |
| `rateLimit` | 100 requests per minute | Options of [express-rate-limit](https://express-rate-limit.mintlify.app/), or `false` |
| `retryAfter` | `60` | Seconds for 429 and 503 |
| `authenticate` | `Bearer` | `WWW-Authenticate` of a 401 |
| `upgrade` | `HTTP/2.0` | `Upgrade` of a 426 |
| `logger` | one JSON line on the console | `(entry, level) => {}` or an object with `warn` and `error`, like pino |
| `onError` | none | `(error, req) => {}` for 5xx errors, for your own error tracker |
| `base` | `/_67/` | Public path of the assets |

Headers on the error win over the defaults: `httpError(405, { Allow: 'GET' })`. Only `Allow`, `Retry-After`, `Upgrade` and `WWW-Authenticate` are taken over.

## `trust proxy`, exactly

The rate limit and the log use `req.ip`. Behind a proxy this is the address of the proxy until you tell Express how many proxies are yours:

- no proxy: leave it unset
- one proxy, for example Nginx: `app.set('trust proxy', 1)`
- a CDN and Nginx: `app.set('trust proxy', 2)`
- or name them: `app.set('trust proxy', ['loopback', '172.18.0.0/16'])`

**Never use `true`.** Then Express believes the leftmost address in `X-Forwarded-For`, and anyone can write that header. An attacker sends a new fake address with every request and the rate limit never counts to two.

The counter lives in memory. With several processes give `rateLimit` a shared `store`.

## What is logged

Time, status, method, path, IP, request ID and whether the request looked suspicious, for example `/.env` or `../`. Never the query string, headers, cookies, body or error message. If your paths contain secrets, such as `/reset/<token>`, filter `path` in your own `logger`. Use `onError` to see the errors themselves.

## 4. Check

```sh
node app.js
curl -i http://localhost:3000/this-page-does-not-exist
```

The first line must say `404`, never `200`.

## Limits

- **When the process is dead** nobody is left to answer. Add the pages to your web server too.
- **Errors while reading the request** (400, 431, 505) are answered by Node.js before Express, without a page.
- **Started responses** cannot be replaced, they are passed to Express.
- **407:** Chromium shows its own error for a 407 that does not come from a proxy.

[`configs/express/example.js`](../configs/express/example.js) is a tiny gateway that puts the pages in front of another application. It is made for the tests, use a real proxy in production.

## Undo

Delete the two `app.use(brainrot...)` lines, then `npm uninstall 67-error`.
