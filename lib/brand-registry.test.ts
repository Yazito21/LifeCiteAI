import test from "node:test";
import assert from "node:assert/strict";
import { normaliseBrandKey } from "./brand-registry.ts";
import { brandKey } from "../supabase/functions/visibility-tracking/brand-key.ts";

test("application and edge function build the same brand key", () => {
  for (const name of ["百度 AI", "Nestlé", "ＡＣＭＥ & Co.", "삼성", "أرامكو", "टाटा", "Lifewood Data"]) assert.equal(normaliseBrandKey(name), brandKey(name));
});
