import { readFileSync } from 'node:fs';

export const errors = JSON.parse(readFileSync(new URL('../data/errors.json', import.meta.url), 'utf8'));
export const MODES = ['normal', 'censored'];

const byCode = new Map(errors.map((error) => [error.code, error]));

export function resolveMode(mode = process.env.BRAINROT_MODE || 'censored') {
  if (!MODES.includes(mode)) {
    throw new Error(`Unknown mode "${mode}", use one of: ${MODES.join(', ')}`);
  }
  return mode;
}

/** Unknown 4xx codes borrow the text of 400, unknown 5xx codes the text of 500. The status stays real. */
export function lookup(status) {
  if (!Number.isInteger(status) || status < 400 || status > 599) {
    throw new RangeError(`Not an HTTP error status: ${status}`);
  }
  const known = byCode.get(status);
  if (known) return { ...known, status, known: true };
  return { ...byCode.get(status < 500 ? 400 : 500), status, known: false };
}

export function jsonError(status) {
  const { known, name } = lookup(status);
  const message = known ? name : status < 500 ? 'Client Error' : 'Server Error';
  return { error: { status, message } };
}
