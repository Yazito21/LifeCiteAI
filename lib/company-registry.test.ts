import test from "node:test";
import assert from "node:assert/strict";
import { normaliseCompanyKey } from "./company-registry.ts";
import { companyKey } from "../supabase/functions/visibility-tracking/company-key.ts";

test("application and edge function build the same company key", () => {
  for (const name of ["百度 AI", "Nestlé", "ＡＣＭＥ & Co.", "삼성", "أرامكو", "टाटा", "Lifewood Data"]) assert.equal(normaliseCompanyKey(name), companyKey(name));
});
