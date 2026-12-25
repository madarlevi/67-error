// The application behind every tested server. It fails on purpose.
// Port 3000 is the app, port 3001 stops and starts it.
const http = require('node:http');

const HEADERS = {
  401: { 'WWW-Authenticate': 'Bearer realm="app"' },
  405: { Allow: 'GET' },
  429: { 'Retry-After': '67' },
  503: { 'Retry-After': '67' },
};

const app = http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  const send = (status, type, body, headers) => {
    res.writeHead(status, { 'Content-Type': type, ...headers });
    res.end(body);
  };
  req.resume();
  const [, api, code] = /^(\/api)?\/fail\/(\d{3})$/.exec(path) ?? [];
  if (code && api) return send(Number(code), 'application/json', JSON.stringify({ app: 'json', code: Number(code) }), HEADERS[code]);
  if (code) return send(Number(code), 'text/plain', 'SECRET-APP-DETAIL', HEADERS[code]);
  if (path === '/slow') return setTimeout(() => send(200, 'text/plain', 'too late'), 15_000).unref();
  if (path === '/') return send(200, 'text/html', '<h1>hello from the app</h1>');
  if (path.startsWith('/api/')) return send(404, 'application/json', '{"app":"json","code":404}');
  return send(404, 'text/plain', 'SECRET-APP-DETAIL');
});

http.createServer((req, res) => {
  const done = () => res.end('ok');
  if (req.url === '/stop' && app.listening) { app.close(done); app.closeAllConnections(); }
  else if (req.url === '/start' && !app.listening) app.listen(3000, done);
  else done();
}).listen(3001);
app.listen(3000);
process.on('SIGTERM', () => process.exit());
