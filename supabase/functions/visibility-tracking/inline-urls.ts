// A link in prose ends at a space, quote or bracket, or at Chinese, Japanese or full-width punctuation
// (which is often written with no space after the link).
const inlineUrl = /https?:\/\/[^\s<>"')\]\u2018\u2019\u201c\u201d\u3000-\u3003\u3008-\u303f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]+/gi;

export function urlsIn(text: string) {
  const matches = text.match(inlineUrl) ?? [];
  return [...new Set(matches.map((u) => u.replace(/[.,;:!?\u060c\u061b\u061f\u06d4\u0964]+$/, "")))].slice(0, 40);
}
