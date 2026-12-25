// Writes the table of the 40 codes into both READMEs, between the two marker comments.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { errors } from '../src/errors.js';

const FILES = {
  'README.md': '| Code | Name | Normal | Censored |',
  'README.hu.md': '| Kód | Név | Normál | Cenzúrázott |',
};

export function withTable(file) {
  const url = new URL(`../${file}`, import.meta.url);
  const rows = errors.map(({ code, name, normal, censored }) =>
    `| ${[code, name, normal, censored].map((cell) => String(cell).replaceAll('|', '\\|')).join(' | ')} |`);
  const current = readFileSync(url, 'utf8');
  const table = `<!-- codes -->\n${[FILES[file], '|---|---|---|---|', ...rows].join('\n')}\n<!-- /codes -->`;
  return { url, current, updated: current.replace(/<!-- codes -->.*<!-- \/codes -->/s, () => table) };
}
export const files = Object.keys(FILES);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const { url, updated } of files.map(withTable)) writeFileSync(url, updated);
}
