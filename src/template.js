import { errors, lookup } from './errors.js';
import { emojisOf } from './parse-errors.js';

export const EFFECTS = ['glitch', 'rgb', 'quake', 'melt', 'spin', 'vhs', 'rainbow', 'bounce'];
export const DEFAULT_BASE = '/_67/';
export const DEFAULT_HOME_LABEL = 'Vissza a főoldalra';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ESCAPES[char]);

const effectByCode = new Map(errors.map(({ code }, index) => [code, EFFECTS[index % EFFECTS.length]]));

export function checkBase(base) {
  if (!/^\/([\w.~-]+\/)+$/.test(base) || base.includes('..')) {
    throw new Error(`Invalid base path "${base}", it must look like /_67/`);
  }
  return base;
}

export function checkHomeUrl(url) {
  if (!/^(https?:\/\/|\/(?!\/)|\.\.?\/|#)/i.test(url)) {
    throw new Error(`Invalid home URL "${url}", use a path or an http(s) address`);
  }
  return url;
}

/**
 * One self-contained page. Only settings and our own texts end up here, never request data.
 * `variant` picks the image that is shown without JavaScript.
 */
export function renderPage({
  status, mode, folder, count, variant = 1, music = '',
  base = DEFAULT_BASE, homeUrl = '/', homeLabel = DEFAULT_HOME_LABEL,
}) {
  const error = lookup(status);
  const emojis = emojisOf(error[mode]);
  const path = escapeHtml(base);
  const classes = [`k${folder}`, `fx-${effectByCode.get(error.code)}`];
  if (variant > 1) classes.push(`v${variant}`);
  const flying = Array.from({ length: 12 }, (_, index) => `<i>${emojis[index % emojis.length]}</i>`);

  return `<!DOCTYPE html>
<html lang="en" class="${classes.join(' ')}" data-images="${count}"${music ? ` data-music="${escapeHtml(music)}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>67 ERROR | ${status}</title>
<link rel="icon" href="${path}icon.svg">
<link rel="stylesheet" href="${path}67.css">
<link rel="stylesheet" href="${path}images.css">
<script src="${path}67.js"></script>
<script src="${path}fire.js" defer></script>
<script src="${path}music.js" defer></script>
</head>
<body>
<div class="sky" aria-hidden="true">${flying.join('')}</div>
<main>
<h1><span class="big" data-text="67">67</span> <span class="err" data-text="ERROR">ERROR</span></h1>
<div class="pic" aria-hidden="true"><span class="emoji">${emojis[0]}</span><span class="img"></span><span class="blast"></span></div>
<p class="msg">${escapeHtml(error[mode])}</p>
<a class="home" href="${escapeHtml(checkHomeUrl(homeUrl))}">${escapeHtml(homeLabel)}</a>
</main>
<small class="code">${status}</small>
</body>
</html>
`;
}
