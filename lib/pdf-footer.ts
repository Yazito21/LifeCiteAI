/** The footer has no Chinese font, so characters it cannot draw are removed instead of leaving blank gaps. */
export function latinFooter(label: string): string {
  const cleaned = label.replace(/[^\u0000-\u024f\u2010-\u2027]/g, "").replace(/\s{2,}/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").replace(/(?:\s·){2,}/g, " ·").trim();
  return cleaned || "GEO Technical Audit Report";
}
