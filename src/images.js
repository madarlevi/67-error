import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_IMAGES = fileURLToPath(new URL('../images', import.meta.url));

const IMAGE = /\.(webp|avif|png|jpe?g|gif|svg)$/i;

function list(path, wanted) {
  try {
    return readdirSync(path, { withFileTypes: true }).filter(wanted).map((entry) => entry.name).sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

/** Map of folder name ("404", "common") to image file names. Empty folders are left out. */
export function scanImages(dir) {
  const folders = list(dir, (entry) => entry.isDirectory() && /^([45]\d\d|common)$/.test(entry.name));
  return new Map(folders
    .map((folder) => [folder, list(join(dir, folder), (entry) => entry.isFile() && IMAGE.test(entry.name))])
    .filter(([, files]) => files.length));
}

/** The image folder a page uses: its own, then "common", then none (the emoji stays visible). */
export function imageSet(images, code) {
  const folder = [String(code), 'common'].find((name) => images.has(name));
  return folder ? { folder, count: images.get(folder).length } : { folder: 'none', count: 0 };
}

const cssUrl = (name) => encodeURIComponent(name).replace(/['()]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);

/**
 * Images are CSS backgrounds on top of an emoji: a missing or corrupt file paints nothing,
 * so a broken image icon can never show up, not even without JavaScript.
 */
export function imagesCss(images) {
  const rules = [];
  for (const [folder, files] of images) {
    files.forEach((file, index) => {
      const variant = index ? `.v${index + 1}` : '';
      rules.push(`.k${folder}${variant} .img{background-image:url("img/${folder}/${cssUrl(file)}")}`);
    });
  }
  return `${rules.join('\n')}\n`;
}
