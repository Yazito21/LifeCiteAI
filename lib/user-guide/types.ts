// Content model for the user guide. Every visible string is a bilingual pair, so a page cannot be
// written in one language only: the type checker rejects a missing translation.

export type L = { en: string; zh: string };

/** Identifiers of the illustrations drawn in components/user-guide/figures.tsx. */
export type FigureId =
  | "pipeline" | "run-flow" | "retry" | "mention" | "visibility-dots" | "pooled" | "rank"
  | "share-of-voice" | "position" | "citations" | "leaderboard" | "geo-weights" | "workspace-map"
  | "search-vs-answer" | "visibility-ladder" | "answer-anatomy" | "seo-aeo-geo" | "five-pillars"
  | "improvement-cycle" | "framework-image" | "engine-spectrum" | "engine-request";

/**
 * Inline markup inside any L string:
 *   **bold**   *italic*   `code`   [label](/internal/path#anchor)   [label](https://external.example)
 */
export type Block =
  | { t: "h2"; id: string; text: L }
  | { t: "h3"; text: L }
  | { t: "p"; text: L }
  | { t: "ul"; items: L[] }
  | { t: "ol"; items: L[] }
  | { t: "callout"; kind: "note" | "tip" | "warning"; title?: L; text: L }
  | { t: "formula"; name: L; expr: string; where?: L[] }
  | { t: "example"; title: L; lines: L[] }
  | { t: "table"; head: L[]; rows: L[][] }
  | { t: "pipeline"; steps: { title: L; text: L; href?: string }[] }
  | { t: "cards"; items: { title: L; text: L; href: string }[] }
  | { t: "terms"; items: { id: string; term: L; def: L; how?: L }[] }
  | { t: "faq"; items: { q: L; a: L }[] }
  | { t: "figure"; id: FigureId; caption: L };

export type GuidePage = {
  /** URL segment under /user-guide; the overview uses an empty slug. */
  slug: string;
  title: L;
  /** One-sentence description shown under the title and on overview cards. */
  summary: L;
  /** Approximate reading time in minutes. */
  minutes: number;
  blocks: Block[];
};
