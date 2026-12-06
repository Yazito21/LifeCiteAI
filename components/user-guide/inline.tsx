import Link from "next/link";
import type { ReactNode } from "react";

// Minimal inline markup: **bold**, *italic*, `code`, [label](href). Nothing else is interpreted, and no HTML is ever injected.
const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

export function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  text.split(TOKEN).forEach((part, index) => {
    if (!part) return;
    if (part.startsWith("**") && part.endsWith("**")) {
      parts.push(<strong key={index}><Inline text={part.slice(2, -2)} /></strong>);
    } else if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      parts.push(<em key={index}><Inline text={part.slice(1, -1)} /></em>);
    } else if (part.startsWith("`") && part.endsWith("`")) {
      parts.push(<code key={index} className="guide-code">{part.slice(1, -1)}</code>);
    } else {
      const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (link) {
        const [, label, href] = link;
        parts.push(/^https?:\/\//.test(href)
          ? <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="guide-link">{label}</a>
          : <Link key={index} href={href} className="guide-link">{label}</Link>);
      } else parts.push(part);
    }
  });
  return <>{parts}</>;
}
