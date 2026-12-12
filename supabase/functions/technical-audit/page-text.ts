import { decodeNumericEntities } from "../_shared/text-metrics.ts";

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&apos;": "'", "&nbsp;": " " };

export function decodeHtml(text: string): string {
  return decodeNumericEntities(text.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/gi, (m) => ENTITIES[m.toLowerCase()] ?? m));
}

/** Text a visitor can read on the page (scripts, styles and markup removed). */
export function visibleText(html: string): string {
  return decodeHtml(
    html
      .replace(/<head[\s\S]*?<\/head>/gi, " ")
      .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ").trim();
}

export function firstH1(html: string): string | null {
  const raw = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (raw === undefined) return null;
  return decodeHtml(raw.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() || null;
}

export function metaContent(html: string, key: "name" | "property", value: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const k = tag.match(new RegExp(`\\s${key}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];
    if (k?.toLowerCase() !== value) continue;
    const content = tag.match(/\scontent\s*=\s*"([^"]*)"/i)?.[1] ?? tag.match(/\scontent\s*=\s*'([^']*)'/i)?.[1];
    if (content !== undefined) return decodeHtml(content).trim() || null;
  }
  return null;
}

export const trimTo = (text: string, max: number): string => (text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text);

/** A short window of text around a match, for evidence. */
export function around(text: string, index: number, length: number, pad = 55): string {
  const start = Math.max(0, index - pad);
  const end = Math.min(text.length, index + length + pad);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}
