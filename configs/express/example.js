// A small gateway in front of an application. In most projects you add the
// middleware to the application itself, see docs/express.md.
import { request } from 'node:http';
import express from 'express';
import { createBrainrot, httpError } from '67-error';

const UPSTREAM = process.env.UPSTREAM ?? 'http://127.0.0.1:3000';
const TIMEOUT = 2000;
const brainrot = createBrainrot({ rateLimit: { windowMs: 60_000, limit: 1000 } });
const app = express();
app.disable('x-powered-by');

app.use(brainrot.before);

app.use((req, res, next) => {
  const upstream = request(UPSTREAM + req.originalUrl, { method: req.method, headers: req.headers }, (answer) => {
    clearTimeout(timer);
    if (answer.statusCode >= 400 && !req.path.startsWith('/api/')) {
      answer.resume();
      // Allow, Retry-After, Upgrade and WWW-Authenticate are taken over from these headers.
      return next(httpError(answer.statusCode, answer.headers));
    }
    res.writeHead(answer.statusCode, answer.headers);
    answer.pipe(res);
  });
  const timer = setTimeout(() => upstream.destroy(httpError(504)), TIMEOUT);
  upstream.on('error', (error) => {
    clearTimeout(timer);
    next(error.status ? error : httpError(502));
  });
  req.pipe(upstream);
});

app.use(brainrot.after);
app.listen(Number(process.env.PORT ?? 8080));
