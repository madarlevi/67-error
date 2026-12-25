// Builds the preview of every error page into site/, published with GitHub Pages.
import { cp, rename, rm, writeFile } from 'node:fs/promises';
import { errors, MODES } from '../src/errors.js';
import { generate } from '../src/generator.js';
import { escapeHtml } from '../src/template.js';

const root = process.argv[2] ?? '/67-error/';
const out = 'site';
const site = { out, base: `${root}_67/`, homeUrl: root };

await rm(out, { recursive: true, force: true });
for (const mode of MODES) {
  // The last run is the censored one, its 404.html is what a missing page shows.
  await generate({ ...site, mode, root: true });
  await rename(`${out}/_67/pages`, `${out}/${mode}`);
}
await cp('preview/preview.css', `${out}/preview.css`);

const cards = errors.map(({ code, name, censored }) => `<li>
<img src="_67/img/${code}/${code}-1.webp" alt="" width="512" height="512" loading="lazy">
<div><h2><b>${code}</b> ${escapeHtml(name)}</h2>
<p>${escapeHtml(censored)}</p>
<nav aria-label="${code}">${['censored', 'normal'].map((mode) => `<a href="${mode}/${code}.html">${mode}</a>`).join('')}</nav></div>
</li>`);

await writeFile(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Preview of all 40 brainrot HTTP error pages of 67-error.">
<title>67 ERROR | all pages</title>
<link rel="icon" href="_67/icon.svg">
<link rel="stylesheet" href="preview.css">
</head>
<body>
<header>
<h1>67 ERROR</h1>
<p>All ${errors.length} error pages. Pick your problem. The normal version swears.</p>
<p>For a real 404, open <a href="this-page-does-not-exist">a page that does not exist</a>. The rest are previews, a static host cannot send those codes.</p>
<p><a href="https://github.com/madarlevi/67-error">Source and install guides on GitHub</a></p>
</header>
<main><ul>
${cards.join('\n')}
</ul></main>
</body>
</html>
`);
console.log(`${errors.length * MODES.length} previews written to ${out}`);
