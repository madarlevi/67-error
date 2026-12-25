#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { generate } from '../src/generator.js';

const HELP = `67-error: brainrot HTTP error pages

Usage: 67-error generate [options]

  --out <dir>          output folder (default: dist)
  --mode <mode>        normal or censored (default: $BRAINROT_MODE, then censored)
  --home-url <url>     target of the button (default: /)
  --home-label <text>  label of the button (default: Vissza a főoldalra)
  --images <dir>       folder with 404/, 500/, common/ ... (default: built-in images)
  --music <file>       your own audio file instead of the built-in music
  --base <path>        public path of the assets (default: /_67/)
  --root-404           also write 404.html to the output root, for static hosting
  --help               show this text
`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'dist' },
      mode: { type: 'string' },
      'home-url': { type: 'string' },
      'home-label': { type: 'string' },
      images: { type: 'string' },
      music: { type: 'string' },
      base: { type: 'string' },
      'root-404': { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help || positionals.length === 0) {
    console.log(HELP);
  } else if (positionals.length > 1 || positionals[0] !== 'generate') {
    throw new Error(`Unknown command: ${positionals.join(' ')}`);
  } else {
    const result = await generate({
      ...values, homeUrl: values['home-url'], homeLabel: values['home-label'], root: values['root-404'],
    });
    console.log(`${result.pages} pages written to ${result.target} (${result.mode})`);
  }
} catch (error) {
  console.error(`67-error: ${error.message}`);
  process.exitCode = 1;
}
