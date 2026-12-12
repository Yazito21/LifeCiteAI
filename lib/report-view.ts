// Pure helpers for showing saved report rows.
import type { ReportStatus } from "./report-types.ts";

export type Tone = "good" | "fair" | "poor";

/** Mirrors public.can_edit_project(): superadmin, project admin, or the platform admin who created the project. */
export function canEditProject(profileRole: string | null | undefined, memberRole: string | null | undefined, createdByUser: boolean): boolean {
  return profileRole === "superadmin" || memberRole === "admin" || memberRole === "superadmin" || (profileRole === "admin" && createdByUser);
}

const STALE_AFTER_MS = 10 * 60 * 1000;

/** Rating bands from the geo-audit skill (same as site-audit scoring.ts). */
export function rating(score: number | null): { label: string; tone: Tone } {
  if (score === null || !Number.isFinite(score)) return { label: "Not measured", tone: "fair" };
  if (score >= 90) return { label: "Excellent", tone: "good" };
  if (score >= 75) return { label: "Good", tone: "good" };
  if (score >= 60) return { label: "Fair", tone: "fair" };
  if (score >= 40) return { label: "Poor", tone: "poor" };
  return { label: "Critical", tone: "poor" };
}

/** A report still queued or running after 10 minutes without progress is treated as failed. */
export function effectiveStatus(row: { status: string; updated_at: string }, now = Date.now()): ReportStatus {
  const status = row.status as ReportStatus;
  if ((status === "queued" || status === "running") && now - Date.parse(row.updated_at) > STALE_AFTER_MS) return "failed";
  return status;
}

export function fmtScore(n: number | null | undefined, dp = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export function fmtDate(iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const date = new Date(dateOnly ? iso + "T00:00:00Z" : iso);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: dateOnly ? "UTC" : "Asia/Kuala_Lumpur" });
}
