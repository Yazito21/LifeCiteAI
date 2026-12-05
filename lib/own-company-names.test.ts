import test from "node:test";
import assert from "node:assert/strict";
import { namesAlmostIdentical } from "./own-company-names.ts";
import { competitorProblem } from "./competitors.ts";

// The same cases are checked against the database in supabase/tests/own_brand_aliases_behaviour.sql.
const cases: Array<[string, string, boolean]> = [
  ["LOVNS.", "Lovns", true],
  ["Lövns", "LOVNS", true],
  ["Lovn", "LOVNS", true],
  ["Louns", "LOVNS", true],
  ["Lonvs", "LOVNS", true],
  ["Lovns Sdn Bhd", "LOVNS", true],
  ["www.lovnscoffee.com.my", "Lovns Coffee", true],
  ["Lovns Co., Ltd.", "Lovns", true],
  ["Momex", "momax", true],
  ["金德有限公司", "金德", true],
  ["LOVNS Coffee", "Lovns Coffee", true],
  ["Dr K Clinic", "Dr D Clinic", false],
  ["Dr K Clinic", "DR.D Clinic", false],
  ["金牛管业", "金德管业", false],
  ["Company 2", "Company 3", false],
  ["ZUS", "LOVNS", false],
  ["Lovns Coffee Malaysia", "Lovns Coffee", false],
  ["Love", "LOVNS Coffee", false],
  ["百度", "腾讯", false],
];

test("names almost the same as the tracked company are recognised", () => {
  for (const [a, b, expected] of cases) assert.equal(namesAlmostIdentical(a, b), expected, a + " / " + b);
});

test("a competitor alias almost the same as the tracked company is refused", () => {
  const own = { name: "LOVNS Coffee", domains: [], terms: ["Lovns"] };
  const row = { category: "Milk", company: "Rival", aliases: ["RV", "Louns"], websites: ["rival.example"] };
  assert.match(competitorProblem(row, ["Milk"], own)!, /"Louns" is almost the same/);
  assert.equal(competitorProblem({ ...row, aliases: ["RV"] }, ["Milk"], own), null);
});
