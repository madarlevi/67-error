// 67-errors.md + 67-errors-censored.md -> data/errors.json
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { mergeTables } from '../src/parse-errors.js';

const root = new URL('../', import.meta.url);
const [normal, censored] = await Promise.all(
  ['67-errors.md', '67-errors-censored.md'].map((file) => readFile(new URL(file, root), 'utf8')),
);
const errors = mergeTables(normal, censored);
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/errors.json', root), `${JSON.stringify(errors, null, 2)}\n`);
console.log(`data/errors.json: ${errors.length} codes`);
