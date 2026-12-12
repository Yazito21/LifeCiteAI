// Extra report sections: how the site compares with the previous audit, and which passages are most and least quotable.

import { scorePassage } from "../site-audit/citability.ts";
import type { PageCitability } from "../site-audit/citability.ts";
import type { Issue, Severity } from "./types.ts";

export type PreviousReport = { generatedAt: string; geo: number | null; issues: { id: string; title: string; severity: Severity }[] };

export type Progress = {
  previousDate: string;
  previousScore: number | null;
  daysSince: number;
  fixed: number;
  remaining: number;
  rows: { id: string; title: string; severity: Severity; status: "fixed" | "present" }[];
  newIssues: { id: string; title: string; severity: Severity }[];
};

const RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const MAX_ROWS = 30;

/** Compares this audit with the previous completed one for the same project. */
export function buildProgress(previous: PreviousReport | null, issues: Issue[], now: number): Progress | null {
  if (!previous || !previous.issues.length) return null;
  const before = Date.parse(previous.generatedAt);
  if (!Number.isFinite(before) || before >= now) return null;
  const current = new Map(issues.map((i) => [i.id, i]));
  const rows = previous.issues
    .map((p) => ({ id: p.id, title: current.get(p.id)?.title ?? p.title, severity: current.get(p.id)?.severity ?? p.severity, status: current.has(p.id) ? "present" as const : "fixed" as const }))
    .sort((a, b) => RANK[a.severity] - RANK[b.severity] || (a.status === b.status ? 0 : a.status === "present" ? -1 : 1));
  const old = new Set(previous.issues.map((p) => p.id));
  const newIssues = issues.filter((i) => !old.has(i.id)).map((i) => ({ id: i.id, title: i.title, severity: i.severity })).slice(0, 10);
  return {
    previousDate: previous.generatedAt, previousScore: previous.geo, daysSince: Math.max(1, Math.round((now - before) / 86_400_000)),
    fixed: rows.filter((r) => r.status === "fixed").length, remaining: rows.filter((r) => r.status === "present").length,
    rows: rows.slice(0, MAX_ROWS), newIssues,
  };
}

export type PassageKey = "answerBlock" | "selfContainment" | "structure" | "statistics" | "uniqueness";
const MAX_POINTS: Record<PassageKey, number> = { answerBlock: 30, selfContainment: 25, structure: 20, statistics: 15, uniqueness: 10 };

export type PassageRow = { url: string; heading: string | null; excerpt: string; score: number; strongest: PassageKey; weakest: PassageKey };

const excerpt = (text: string) => { const t = text.replace(/\s+/g, " ").trim(); return t.length > 170 ? t.slice(0, 169).trimEnd() + "…" : t; };
const pathOf = (url: string) => { try { return new URL(url).pathname || "/"; } catch { return url; } };

/** The most and least quotable passages across the site, each with the part of the score that explains it. */
export function passageTables(pages: (PageCitability & { url: string })[], limit = 3): { best: PassageRow[]; weakest: PassageRow[] } {
  const all = pages.flatMap((p) => [...p.best, ...p.worst].map((passage) => ({ url: p.url, passage })));
  const unique = new Map<string, (typeof all)[number]>();
  for (const item of all) if (!unique.has(item.passage.text)) unique.set(item.passage.text, item);
  const rows = [...unique.values()].map(({ url, passage }) => {
    const parts = scorePassage(passage.text, passage.heading);
    const ratios = (Object.keys(MAX_POINTS) as PassageKey[]).map((key) => [key, parts[key] / MAX_POINTS[key]] as const);
    return {
      url: pathOf(url), heading: passage.heading, excerpt: excerpt(passage.text), score: passage.score,
      strongest: [...ratios].sort((a, b) => b[1] - a[1])[0][0], weakest: [...ratios].sort((a, b) => a[1] - b[1])[0][0],
    } satisfies PassageRow;
  });
  const sorted = rows.sort((a, b) => b.score - a.score);
  const best = sorted.slice(0, limit);
  const weakest = sorted.slice(-limit).reverse().filter((r) => !best.includes(r));
  return { best, weakest };
}
