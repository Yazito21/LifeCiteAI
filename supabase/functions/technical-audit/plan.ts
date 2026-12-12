import type { Issue, Phase } from "./types.ts";

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 } as const;

/** The quickest fixes, most serious first. */
export function quickWins(issues: Issue[], max = 8): string[] {
  return issues
    .filter((i) => i.effort === "quick" && i.id !== "site_unreachable")
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
    .slice(0, max)
    .map((i) => i.id);
}

/** Issue ids grouped by phase (week), serious ones first. */
export function actionPlan(issues: Issue[]): { phase: Phase; issues: string[] }[] {
  return ([1, 2, 3, 4] as Phase[])
    .map((phase) => ({
      phase,
      issues: issues.filter((i) => i.phase === phase && i.id !== "site_unreachable")
        .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]).map((i) => i.id),
    }))
    .filter((p) => p.issues.length);
}
