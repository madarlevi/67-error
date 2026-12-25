import { randomUUID } from 'node:crypto';

const MAX_PATH = 200;
const PROBES = /\.\.[/\\]|\/\.(?:env|git|aws|ssh|htaccess|htpasswd)\b|\/(?:wp-(?:login|admin|config)|phpmyadmin|xmlrpc\.php|cgi-bin)|<\s*script|union\s+(?:all\s+)?select|\/etc\/passwd|\0/i;
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

const clean = (value) => String(value ?? '').replace(UNPRINTABLE, '').slice(0, MAX_PATH);

function decode(value) {
  try { return decodeURIComponent(value.replace(/\+/g, ' ')); } catch { return value; }
}

/** Path only: the query string can hold tokens, so it is never logged. */
export const pathOf = (req) => (req.originalUrl ?? req.url).split(/[?#]/, 1)[0];

/** Looks at the query too, but only the verdict is logged. */
export const isSuspicious = (req) => PROBES.test(decode(req.originalUrl ?? req.url));

const ids = new WeakMap();
export function requestId(req) {
  if (typeof req.id === 'string' && /^[\w.-]{1,64}$/.test(req.id)) return req.id;
  if (!ids.has(req)) ids.set(req, randomUUID());
  return ids.get(req);
}

const consoleLogger = (entry, level) => console[level](JSON.stringify(entry));

/** `logger` is a function (entry, level) or an object with warn() and error(), like pino or console. */
export function createLog(logger = consoleLogger) {
  return (req, status, suspicious) => {
    const level = status >= 500 ? 'error' : 'warn';
    const entry = {
      time: new Date().toISOString(),
      status,
      method: clean(req.method),
      path: clean(pathOf(req)),
      ip: clean(req.ip),
      requestId: requestId(req),
      suspicious,
    };
    try {
      if (typeof logger === 'function') logger(entry, level); else logger[level](entry);
    } catch { /* a broken logger must not break the error page */ }
  };
}
