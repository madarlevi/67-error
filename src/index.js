import { validateHeaderValue } from 'node:http';
import { extname, resolve } from 'node:path';
import express from 'express';
import { rateLimit as createLimiter } from 'express-rate-limit';
import { jsonError, resolveMode } from './errors.js';
import { ASSETS } from './generator.js';
import { DEFAULT_IMAGES, imageSet, imagesCss, scanImages } from './images.js';
import { createLog, isSuspicious, pathOf, requestId } from './log.js';
import { checkBase, checkHomeUrl, DEFAULT_BASE, renderPage } from './template.js';

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'";
// Headers a route may have set for the body it never got to send.
const STALE = ['Content-Disposition', 'Content-Encoding', 'Content-Language', 'Content-Length', 'Content-Range', 'ETag', 'Last-Modified'];

export function httpError(status, headers = {}) {
  return Object.assign(new Error(`HTTP ${status}`), { status, headers });
}

/** Last handler of a route: app.route('/x').get(...).all(methodNotAllowed('GET', 'HEAD')) */
export function methodNotAllowed(...methods) {
  return (req, res, next) => next(httpError(405, { Allow: methods.join(', ') }));
}

function statusOf(error) {
  const status = error?.status ?? error?.statusCode;
  return Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
}

function apiMatcher(api) {
  if (typeof api === 'function') return api;
  const prefixes = [api].flat().map((prefix) => prefix.toLowerCase().replace(/\/+$/, ''));
  return (req) => {
    const path = pathOf(req).toLowerCase();
    return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  };
}

/**
 * const brainrot = createBrainrot({ mode: 'censored' });
 * app.use(brainrot.before);  // assets, suspicious request log, rate limit
 * app.get(...);              // your routes
 * app.use(brainrot.after);   // 404 and error handler
 */
export function createBrainrot({
  mode, base = DEFAULT_BASE, homeUrl = '/', homeLabel, images = DEFAULT_IMAGES, music,
  api = '/api', rateLimit = {}, retryAfter = 60, authenticate = 'Bearer', upgrade = 'HTTP/2.0',
  logger, onError,
} = {}) {
  const settings = { mode: resolveMode(mode), base: checkBase(base), homeUrl: checkHomeUrl(homeUrl), homeLabel };
  if (music) settings.music = `${base}music${extname(music).toLowerCase()}`;
  const found = scanImages(images);
  const css = imagesCss(found);
  const isApi = apiMatcher(api);
  const log = createLog(logger);
  const logged = new WeakSet();

  const required = {
    401: ['WWW-Authenticate', () => authenticate],
    405: ['Allow', () => 'GET, HEAD'],
    426: ['Upgrade', () => upgrade],
    429: ['Retry-After', () => String(retryAfter)],
    503: ['Retry-After', () => String(retryAfter)],
  };

  function setRequiredHeader(res, status, error) {
    if (!required[status]) return;
    const [name, fallback] = required[status];
    const custom = Object.entries(error?.headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
    let value = String(custom ?? res.getHeader(name) ?? fallback());
    try { validateHeaderValue(name, value); } catch { value = fallback(); }
    res.set(name, value);
    if (status === 426) res.set('Connection', 'Upgrade');
  }

  const assets = express.Router();
  const cache = { index: false, maxAge: '1h' };
  assets.get(`${base}images.css`, (req, res) => res.set('Cache-Control', 'no-cache').type('css').send(css));
  if (music) assets.get(settings.music, (req, res) => res.sendFile(resolve(music), { maxAge: '1h' }));
  assets.use(base, express.static(ASSETS, cache));

  // Only files that were found at start are served, nothing else from the image folder.
  const imageFiles = express.static(images, cache);
  const allowed = new Set([...found].flatMap(([folder, files]) => files.map((file) => `/${folder}/${file}`)));
  const imageRoute = express.Router().use(`${base}img`, (req, res, next) => {
    let path;
    try { path = decodeURIComponent(req.path); } catch { return next(); }
    if (allowed.has(path)) imageFiles(req, res, next); else next();
  });

  function watch(req, res, next) {
    if (isSuspicious(req)) {
      res.on('finish', () => { if (!logged.has(req)) log(req, res.statusCode, true); });
    }
    next();
  }

  const limiter = rateLimit && createLimiter({
    windowMs: 60_000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...rateLimit,
    handler: (req, res, next) => next(httpError(429)),
  });

  const notFound = (req, res, next) => next(httpError(404));

  function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    const status = statusOf(error);
    logged.add(req);
    log(req, status, isSuspicious(req));
    if (status >= 500 && onError) {
      try { onError(error, req); } catch { /* reporting must not break the error page */ }
    }

    STALE.forEach((name) => res.removeHeader(name));
    setRequiredHeader(res, status, error);
    res.status(status).vary('Accept').set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Request-Id': requestId(req),
    });
    if (isApi(req) || req.accepts(['html', 'json']) === 'json') return res.json(jsonError(status));

    if (!res.getHeader('Content-Security-Policy')) res.set('Content-Security-Policy', CSP);
    const set = imageSet(found, status);
    const variant = 1 + Math.floor(Math.random() * Math.max(set.count, 1));
    res.type('html').send(renderPage({ ...settings, ...set, status, variant }));
  }

  return {
    before: [imageRoute, assets, watch, ...(limiter ? [limiter] : [])],
    after: [notFound, errorHandler],
    notFound,
    errorHandler,
  };
}
