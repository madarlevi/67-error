// Turns the two markdown tables into one list. Throws when anything is off.
export const EXPECTED_CODES = 40;

const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });

export function parseTable(markdown, label) {
  const rows = [...markdown.matchAll(/^\|\s*(\d{3})\s*\|([^|]*)\|[^|]*\|([^|]*)\|\s*$/gm)]
    .map(([, code, name, text]) => ({ code: Number(code), name: name.trim(), text: text.trim() }));
  if (rows.length !== EXPECTED_CODES) {
    throw new Error(`${label}: expected ${EXPECTED_CODES} codes, found ${rows.length}`);
  }
  if (new Set(rows.map((row) => row.code)).size !== rows.length) {
    throw new Error(`${label}: duplicate code`);
  }
  const empty = rows.find((row) => !row.name || !row.text);
  if (empty) throw new Error(`${label}: empty name or text at ${empty.code}`);
  return rows;
}

export function emojisOf(text) {
  return [...graphemes.segment(text)]
    .map(({ segment }) => segment)
    .filter((segment) => /\p{Extended_Pictographic}/u.test(segment));
}

export function mergeTables(normalMarkdown, censoredMarkdown) {
  const normal = parseTable(normalMarkdown, 'normal');
  const censored = new Map(parseTable(censoredMarkdown, 'censored').map((row) => [row.code, row]));
  return normal.map(({ code, name, text }) => {
    const other = censored.get(code);
    if (!other) throw new Error(`Code ${code} is missing from the censored file`);
    return { code, name, normal: text, censored: other.text };
  });
}
