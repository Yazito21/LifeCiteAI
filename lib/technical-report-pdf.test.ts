import assert from "node:assert/strict";
import test from "node:test";
import { latinFooter } from "./technical-report-pdf";

test("the PDF footer drops characters it has no font for", () => {
  assert.equal(latinFooter("KFM 金德 · GEO Technical Audit Report · 2026-12-13"), "KFM · GEO Technical Audit Report · 2026-12-13");
  assert.equal(latinFooter("金德 · GEO Technical Audit Report · 2026-12-13"), "GEO Technical Audit Report · 2026-12-13");
  assert.equal(latinFooter("金德"), "GEO Technical Audit Report");
  assert.equal(latinFooter("Dr D Signature Clinic · GEO Technical Audit Report · 2026-12-13"), "Dr D Signature Clinic · GEO Technical Audit Report · 2026-12-13");
});
