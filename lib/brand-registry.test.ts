import test from "node:test";
import assert from "node:assert/strict";
import { normaliseBrandKey, validateBrandRows } from "./brand-registry.ts";
import { brandKey } from "../supabase/functions/visibility-tracking/brand-key.ts";

const row = (brand: string, role: "tracked_brand" | "competitor") => ({ category: "C", brand, aliases: [], website: "x.com", otherWebsites: [], role });

test("Chinese brand names are distinct and pass validation", () => {
  assert.deepEqual(validateBrandRows([row("百度", "tracked_brand"), row("腾讯", "competitor"), row("阿里巴巴", "competitor")], ["C"], "百度"), []);
});

test("application and edge function build the same brand key", () => {
  for (const name of ["百度 AI", "Nestlé", "ＡＣＭＥ & Co.", "삼성", "أرامكو", "टाटा", "Lifewood Data"]) assert.equal(normaliseBrandKey(name), brandKey(name));
});
