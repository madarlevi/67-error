// port        container port of the server
// stopped     what it answers when the app is down
// slow        what it answers when the app is too slow (default 504)
// check       the server's own config validator, run inside the running container
// passCodes   codes whose page cannot be replaced, the app's own answer goes through
// lostHeaders headers of the app that the server drops together with the body
// hugeHeader  status for 60 kB of cookies, when that page can be replaced
// apiJson     false when the server's own errors under /api/ are plain text
import { setupProxyManager } from './npm/setup.js';

export const servers = {
  nginx: { version: '1.30.9', port: 80, stopped: 502, check: 'nginx -t', passCodes: [408], hugeHeader: 431 },
  apache: {
    version: '2.4.72', port: 80, stopped: 503, slow: 502, check: 'httpd -t', passCodes: [418, 425], lostHeaders: ['allow', 'retry-after'],
  },
  npm: {
    version: '2.17.1', port: 80, stopped: 502, check: 'nginx -t', passCodes: [408], hugeHeader: 431, host: '67.test', setup: setupProxyManager,
  },
  caddy: { version: '2.11.9', port: 80, stopped: 502, check: 'caddy validate --config /etc/caddy/Caddyfile' },
  traefik: { version: '3.8.3', port: 80, stopped: 502, passCodes: [401], lostHeaders: ['allow', 'retry-after'], apiJson: false },
  haproxy: { version: '3.4.10', port: 80, stopped: 503, check: 'haproxy -c -f /etc/haproxy/67-error.cfg -f /etc/haproxy/haproxy.cfg' },
  express: { version: '5.3.0', port: 80, stopped: 502 },
  docker: { version: 'nginx 1.30.9', port: 80, stopped: 502, check: 'nginx -t', passCodes: [408], hugeHeader: 431 },
};
