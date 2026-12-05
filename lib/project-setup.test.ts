import test from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { DEFAULT_CATEGORY, parseCategoryList, resolveProjectCategories } from "./project-setup.ts";

test("parseCategoryList splits commas, semicolons and new lines and removes duplicates", () => {
  deepStrictEqual(parseCategoryList("Data Collection, AIGC;\nAIGC\n  "), ["Data Collection", "AIGC"]);
  deepStrictEqual(parseCategoryList("   "), []);
});

test("typed categories win", () => {
  deepStrictEqual(resolveProjectCategories(["EHR"], ["Billing"]), ["EHR"]);
});

test("blank categories fall back to the competitor file's categories", () => {
  deepStrictEqual(resolveProjectCategories([], ["Billing", "EHR"]), ["Billing", "EHR"]);
});

test("blank categories without a file use one default category", () => {
  strictEqual(DEFAULT_CATEGORY, "General");
  deepStrictEqual(resolveProjectCategories([], []), ["General"]);
});
