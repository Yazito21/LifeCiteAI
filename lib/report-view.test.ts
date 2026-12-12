import test from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { canEditProject, effectiveStatus, fmtDate, fmtScore, rating } from "./report-view.ts";

test("stale running report is failed", () => {
  const now = Date.parse("2026-11-05T10:00:00Z");
  strictEqual(effectiveStatus({ status: "running", updated_at: "2026-11-05T09:49:00Z" }, now), "failed");
});

test("fresh running stays running", () => {
  const now = Date.parse("2026-11-05T10:00:00Z");
  strictEqual(effectiveStatus({ status: "running", updated_at: "2026-11-05T09:55:00Z" }, now), "running");
  strictEqual(effectiveStatus({ status: "completed", updated_at: "2026-11-01T00:00:00Z" }, now), "completed");
});

test("rating bands and null", () => {
  deepStrictEqual(rating(null), { label: "Not measured", tone: "fair" });
  deepStrictEqual(rating(92), { label: "Excellent", tone: "good" });
  deepStrictEqual(rating(75), { label: "Good", tone: "good" });
  deepStrictEqual(rating(60), { label: "Fair", tone: "fair" });
  deepStrictEqual(rating(59), { label: "Poor", tone: "poor" });
  deepStrictEqual(rating(39), { label: "Critical", tone: "poor" });
});

test("fmtDate and fmtScore", () => {
  strictEqual(fmtDate("2026-11-03"), "3 November 2026");
  strictEqual(fmtScore(null), "—");
  strictEqual(fmtScore(42.456), "42.5");
  strictEqual(fmtScore(42, 0), "42");
});

test("platform admin needs membership or ownership to edit a project", () => {
  strictEqual(canEditProject("admin", null, false), false);
  strictEqual(canEditProject("admin", null, true), true);
  strictEqual(canEditProject("viewer", "admin", false), true);
  strictEqual(canEditProject("superadmin", null, false), true);
  strictEqual(canEditProject("viewer", "viewer", false), false);
});
