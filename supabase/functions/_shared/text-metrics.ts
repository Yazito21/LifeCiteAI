/**
 * Word counts and text widths that hold up outside English.
 * Text written with spaces counts exactly as a whitespace split does. Scripts written without
 * spaces (Chinese, Japanese, Thai, Lao, Khmer, Myanmar, Tibetan) are segmented into words.
 */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;
// Characters that take about two Latin characters of room in a search result.
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\u30fb\u30fc\uff01-\uff60\uffe0-\uffe6]/u;

const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });

export function splitWords(text: string): string[] {
  const out: string[] = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    if (!UNSPACED.test(token)) out.push(token);
    else for (const part of segmenter.segment(token)) if (part.isWordLike) out.push(part.segment);
  }
  return out;
}

export const countWords = (text: string) => splitWords(text).length;

export function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) width += WIDE.test(char) ? 2 : 1;
  return width;
}

/** Numeric character references, decimal or hexadecimal. Invalid ones are left as written. */
export function decodeNumericEntities(text: string): string {
  return text.replace(/&#(x[0-9a-f]+|\d+);/gi, (match, code: string) => {
    const value = /^x/i.test(code) ? parseInt(code.slice(1), 16) : Number(code);
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
  });
}
