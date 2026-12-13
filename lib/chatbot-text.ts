// Turns the assistant's text into safe blocks for display. Only paragraphs and lists are recognised, and
// links are limited to pages of this platform and https addresses.

export type ChatBlock = { kind: "p"; text: string } | { kind: "ul"; items: string[] } | { kind: "ol"; items: string[] };

const LINK = /\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
const INTERNAL = /^\/(user-guide|project|home|projects)(\/[A-Za-z0-9_\-./]*)?(#[A-Za-z0-9_-]+)?$/;

/** Keeps a link only when it goes to a page of this platform or an https address; otherwise keeps its label. */
export function safeLinks(text: string): string {
  return text.replace(LINK, (whole, label: string, href: string) => (INTERNAL.test(href) || /^https:\/\/[^\s]+$/.test(href) ? whole : label));
}

export function parseBlocks(text: string): ChatBlock[] {
  const blocks: ChatBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (const raw of safeLinks(text).split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (!line) { flush(); continue; }
    if (bullet || numbered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const last = blocks[blocks.length - 1];
      const item = (bullet ?? numbered)![1];
      if (last && last.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else paragraph.push(line.replace(/^#{1,6}\s+/, ""));
  }
  flush();
  return blocks;
}
