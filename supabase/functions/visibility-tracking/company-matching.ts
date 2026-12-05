/**
 * Multilingual company-name matching.
 *
 * The database function public.alias_match_pattern builds the same regular expression
 * (see supabase/migrations/20261204120000_multilingual_brand_matching.sql). Change both
 * together; supabase/tests/brand_matching_cases.json is run against each of them.
 *
 * The pattern is applied to the stored answer text as it is, so match positions stay valid.
 */

// Spacing and punctuation of any script. These are interchangeable between the words of a name.
const SEPARATOR = "[\\u0001-\\u002f\\u003a-\\u0040\\u005b-\\u0060\\u007b-\\u00bf\\u00d7\\u00f7\\u037e\\u0387\\u0589\\u058a\\u05be\\u05c0\\u05c3\\u05f3\\u05f4\\u060c\\u061b\\u061f\\u066a-\\u066d\\u06d4\\u0964\\u0965\\u0e4f\\u0e5a\\u0e5b\\u104a\\u104b\\u1680\\u17d4-\\u17da\\u180e\\u2000-\\u2bff\\u2e00-\\u2e7f\\u3000-\\u3004\\u3008-\\u303f\\u30a0\\u30fb\\ufe10-\\ufe6f\\ufeff\\uff00-\\uff0f\\uff1a-\\uff20\\uff3b-\\uff40\\uff5b-\\uff65]";

// Letters of scripts that put spaces between words (Latin, Greek, Cyrillic, Armenian, Georgian, Ethiopic).
const SPACED = "0-9A-Za-z\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u024f\\u0300-\\u036f\\u0370-\\u037d\\u037f-\\u0386\\u0388-\\u03ff\\u0400-\\u052f\\u0531-\\u0556\\u0561-\\u0587\\u10a0-\\u10ff\\u1200-\\u135a\\u1e00-\\u1fff\\uff10-\\uff19\\uff21-\\uff3a\\uff41-\\uff5a";
const INDIC = "\\u0900-\\u0963\\u0966-\\u0dff";
const HANGUL = "\\u1100-\\u11ff\\u3130-\\u318f\\uac00-\\ud7af";
const ARABIC = "\\u0620-\\u065f\\u066e-\\u06d3\\u06d5-\\u06ff\\u0750-\\u077f";
const HEBREW = "\\u0591-\\u05bd\\u05d0-\\u05ea";
// Written without spaces between words: Thai, Lao, Tibetan, Myanmar, Khmer, Japanese, Chinese.
const UNSPACED = "\\u0e00-\\u0e4e\\u0e50-\\u0e59\\u0e80-\\u0eff\\u0f00-\\u0fff\\u1000-\\u1049\\u1050-\\u109f\\u1780-\\u17d3\\u17e0-\\u17e9\\u3005-\\u3007\\u3040-\\u309f\\u30a1-\\u30fa\\u30fc-\\u30ff\\u31f0-\\u31ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uff66-\\uff9f";

const test = (ranges: string) => new RegExp("^[" + ranges + "]", "u");
const isSpaced = test(SPACED), isIndic = test(INDIC), isHangul = test(HANGUL), isArabic = test(ARABIC), isHebrew = test(HEBREW), isUnspaced = test(UNSPACED);
const splitter = new RegExp(SEPARATOR + "+", "u");

function startBoundary(char: string): string {
  if (isSpaced.test(char)) return "(?<![" + SPACED + "])";
  if (isIndic.test(char)) return "(?<![" + INDIC + "])";
  if (isHangul.test(char)) return "(?<![" + HANGUL + "])";
  // Arabic and Hebrew attach "and", "with", "the" and similar to the front of a name.
  if (isArabic.test(char)) return "(?<=(?:^|[^" + ARABIC + "])(?:[\\u0648\\u0641]?(?:[\\u0628\\u0643]?\\u0627\\u0644|\\u0644\\u0644|[\\u0628\\u0643\\u0644])?))";
  if (isHebrew.test(char)) return "(?<=(?:^|[^" + HEBREW + "])[\\u05d5\\u05d4\\u05d1\\u05dc\\u05de\\u05e9\\u05db]{0,2})";
  return "";
}

function endBoundary(char: string): string {
  if (isSpaced.test(char)) return "(?![" + SPACED + "])";
  if (isIndic.test(char)) return "(?![" + INDIC + "])";
  if (isArabic.test(char)) return "(?![" + ARABIC + "])";
  if (isHebrew.test(char)) return "(?![" + HEBREW + "])";
  // Korean particles follow a name directly; unspaced scripts have no word boundary.
  return "";
}

const SPECIAL: Record<string, string> = {
  "ø": "[øo]", "Ø": "[øo]", "ł": "[łl]", "Ł": "[łl]", "đ": "[đd]", "Đ": "[đd]",
  "ß": "(?:ß|ss)", "æ": "(?:æ|ae)", "Æ": "(?:æ|ae)", "œ": "(?:œ|oe)", "Œ": "(?:œ|oe)",
  "ё": "(?:ё|е)", "Ё": "(?:ё|е)", "İ": "[İi]",
};

/** ASCII letters and digits also match their full-width forms. */
function asciiClass(char: string): string {
  const lower = char.toLowerCase();
  const wide = (value: string) => String.fromCharCode(value.charCodeAt(0) + 0xfee0);
  return /[a-z]/.test(lower) ? "[" + lower + wide(lower) + wide(lower.toUpperCase()) + "]" : "[" + lower + wide(lower) + "]";
}

function charPattern(char: string): string {
  if (/^[A-Za-z0-9]$/.test(char)) return asciiClass(char);
  if (SPECIAL[char]) return SPECIAL[char];
  // An accented Latin letter in a name also matches the plain letter ("Nestlé" finds "Nestle"), not the reverse.
  const base = char.normalize("NFD");
  if (base.length > 1 && /^[A-Za-z][\u0300-\u036f]+$/.test(base)) return "(?:" + char + "|" + asciiClass(base[0]) + "[\\u0300-\\u036f]*)";
  return char;
}

const latinLetter = /[A-Za-z\u00c0-\u024f\u1e00-\u1eff]/;
const otherScript = new RegExp("[" + UNSPACED + HANGUL + ARABIC + HEBREW + INDIC + "\\u0400-\\u052f]", "u");

/** A name written in two scripts is usually used in either one on its own. */
function variants(term: string): string[] {
  const out = [term];
  const bracketed = term.match(/^([^()]*[^()\s])\s*\(([^()]+)\)$/);
  if (bracketed) {
    const parts = [bracketed[1].trim(), bracketed[2].trim()];
    const latin = parts.filter((part) => latinLetter.test(part) && !otherScript.test(part));
    const other = parts.filter((part) => otherScript.test(part) && !latinLetter.test(part));
    if (latin.length === 1 && other.length === 1) {
      out.push(latin[0]);
      // Two-character bracketed text is too often a place name, such as 深圳.
      if ([...other[0]].length >= 3) out.push(other[0]);
    }
    return out;
  }
  // "UGREEN 绿联" or "KFM金德": the Latin part counts on its own. List the other part as an alias.
  const asian = "[" + UNSPACED + HANGUL + "]+";
  const mixed = term.match(new RegExp("^([A-Za-z0-9][A-Za-z0-9 .&'-]*?)\\s*" + asian + "$", "u")) ??
    term.match(new RegExp("^" + asian + "\\s*([A-Za-z0-9][A-Za-z0-9 .&'-]*)$", "u"));
  const latinPart = mixed?.[1].trim();
  if (latinPart && latinPart.length >= 2 && /[A-Za-z]/.test(latinPart) && latinPart.toLowerCase() !== "ai") out.push(latinPart);
  return out;
}

function termPattern(term: string): { start: string; body: string; end: string } | null {
  const tokens = term.split(splitter).filter(Boolean).map((token) => [...token]);
  if (!tokens.length) return null;
  let body = "";
  tokens.forEach((token, index) => {
    if (index) {
      const previous = tokens[index - 1];
      const joined = isUnspaced.test(previous[previous.length - 1]) || isUnspaced.test(token[0]);
      body += SEPARATOR + (joined ? "*" : "+");
    }
    body += token.map(charPattern).join("");
  });
  const last = tokens[tokens.length - 1];
  return { start: startBoundary(tokens[0][0]), body, end: endBoundary(last[last.length - 1]) };
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const longEnough = (value: string) => [...value].length > 1;

/** Returns the pattern source for a set of names, or null when nothing in them can be matched. */
export function aliasPatternSource(terms: string[]): string | null {
  const names = terms.map((term) => term.normalize("NFKC").trim()).filter(longEnough)
    .flatMap(variants).map((term) => term.trim()).filter(longEnough);
  const unique = new Map<string, { start: string; body: string; end: string; length: number }>();
  for (const name of names) {
    const pattern = termPattern(name);
    if (!pattern) continue;
    const key = pattern.start + pattern.body + pattern.end;
    const length = Math.max([...name].length, unique.get(key)?.length ?? 0);
    unique.set(key, { ...pattern, length });
  }
  // Longest first, so a full name wins over a shorter one inside it.
  const ordered = [...unique.entries()].sort(([ka, a], [kb, b]) => b.length - a.length || compare(ka, kb)).map(([, value]) => value);
  const groups: Array<{ start: string; end: string; bodies: string[] }> = [];
  for (const item of ordered) {
    const group = groups[groups.length - 1];
    if (group && group.start === item.start && group.end === item.end) group.bodies.push(item.body);
    else groups.push({ start: item.start, end: item.end, bodies: [item.body] });
  }
  return groups.length ? groups.map((group) => group.start + "(?:" + group.bodies.join("|") + ")" + group.end).join("|") : null;
}

export function aliasMatcher(terms: string[]): RegExp | null {
  const source = aliasPatternSource(terms);
  return source === null ? null : new RegExp(source, "giu");
}
