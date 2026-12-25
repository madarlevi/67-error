import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { errors, jsonError, resolveMode } from './errors.js';
import { DEFAULT_IMAGES, imageSet, imagesCss, scanImages } from './images.js';
import { checkBase, DEFAULT_BASE, renderPage } from './template.js';

export const ASSETS = fileURLToPath(new URL('../assets', import.meta.url));

/**
 * Writes the static site:
 *   <out>/_67/pages/404.html + 404.json   error bodies, one pair per code
 *   <out>/_67/67.css, 67.js, img/...      shared assets
 *   <out>/404.html                        only with `root: true`, for static hosting
 */
export async function generate({
  out, mode, base = DEFAULT_BASE, images = DEFAULT_IMAGES, music, homeUrl, homeLabel, root = false,
}) {
  if (!out) throw new Error('Missing output folder');
  const settings = { mode: resolveMode(mode), base: checkBase(base), homeUrl, homeLabel };
  const found = scanImages(images);
  const target = join(out, basename(base));
  await mkdir(join(target, 'pages'), { recursive: true });

  if (music) settings.music = `${base}music${extname(music).toLowerCase()}`;

  const jobs = [cp(ASSETS, target, { recursive: true }), writeFile(join(target, 'images.css'), imagesCss(found))];
  if (music) jobs.push(copyFile(music, join(target, basename(settings.music))));
  for (const [folder, files] of found) {
    jobs.push(mkdir(join(target, 'img', folder), { recursive: true }).then(() => Promise.all(
      files.map((file) => copyFile(join(images, folder, file), join(target, 'img', folder, file))),
    )));
  }
  for (const { code } of errors) {
    const html = renderPage({ ...settings, status: code, ...imageSet(found, code) });
    jobs.push(
      writeFile(join(target, 'pages', `${code}.html`), html),
      writeFile(join(target, 'pages', `${code}.json`), JSON.stringify(jsonError(code))),
    );
    if (root && code === 404) jobs.push(writeFile(join(out, '404.html'), html));
  }
  await Promise.all(jobs);
  return { pages: errors.length, target, mode: settings.mode };
}
