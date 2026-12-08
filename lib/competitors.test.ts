import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { competitorWorkbook, mergeCompetitors, overLimit, parseCompetitorRows, readCompetitorSheet } from "./competitors.ts";

const categories = ["Skin", "Mind"];
const own = { name: "Own Company", domains: ["own.example"], terms: ["OwnCo"] };
const sheet = (rows: Array<Record<string, unknown>>) => parseCompetitorRows(rows, categories, own, []);

test("a valid row is read with tidy websites and lists", () => {
  const { rows, problems } = sheet([{ Category: "skin", Company: "Rival", Aliases: "RivalCo; Rival Co", Website: "https://www.rival.example/page", "Other Websites": "rival.shop" }]);
  assert.deepEqual(problems, []);
  assert.deepEqual(rows, [{ category: "Skin", company: "Rival", aliases: ["RivalCo", "Rival Co"], websites: ["rival.example", "rival.shop"] }]);
});

test("the Company column is read, and the older Company column still works", () => {
  const fresh = sheet([{ Category: "Skin", Company: "Rival", Website: "rival.example" }]);
  const older = sheet([{ Category: "Skin", Company: "Rival", Website: "rival.example" }, { Category: "Mind", "Company Name": "Other", Website: "other.example" }]);
  assert.deepEqual(fresh.problems, []);
  assert.deepEqual(fresh.rows.map((row) => row.company), ["Rival"]);
  assert.deepEqual(older.rows.map((row) => row.company), ["Rival", "Other"]);
});

test("the competitor template names its column Company", async () => {
  const book = await competitorWorkbook(categories, []);
  const header = XLSX.utils.sheet_to_json<string[]>(book.Sheets.Competitors, { header: 1 })[0];
  assert.deepEqual(header, ["Category", "Company", "Aliases", "Website", "Other Websites"]);
});

test("an older registry workbook loses its tracked-company rows and empty slots", () => {
  const result = sheet([
    { Category: "Skin", Company: "Own Company", Website: "own.example", Role: "tracked_company" },
    { Category: "Skin", Company: "", Role: "competitor" },
    { Category: "Skin", Company: "Rival", Website: "rival.example", Role: "competitor" },
  ]);
  assert.equal(result.skippedOwn, 1);
  assert.deepEqual(result.rows.map((row) => row.company), ["Rival"]);
  assert.deepEqual(result.problems, []);
});

test("rows that cannot be saved are named", () => {
  const { problems } = sheet([
    { Category: "Hair", Company: "A", Website: "a.example" },
    { Category: "Skin", Company: "B", Website: "" },
    { Category: "Skin", Company: "ownco", Website: "c.example" },
    { Category: "Skin", Company: "D", Website: "own.example" },
    { Category: "Skin", Company: "E", Website: "e.example" },
    { Category: "Skin", Company: "e", Website: "e.example" },
  ]);
  assert.equal(problems.length, 5);
});

test("a category cannot exceed 99 competitors, counting existing ones once", () => {
  const many = Array.from({ length: 99 }, (_, i) => ({ category: "Skin", company: "B" + i, aliases: [], websites: ["b.example"] }));
  assert.deepEqual(overLimit(many, [many[0]]), []);
  assert.deepEqual(overLimit(many, [{ ...many[0], company: "Extra" }]), [{ category: "Skin", count: 100 }]);
});

test("the exported workbook holds only competitors and reads back unchanged", async () => {
  const rows = [{ category: "Mind", company: "百度", aliases: ["Baidu"], websites: ["baidu.com", "baidu.cn"] }];
  const book = await competitorWorkbook(categories, rows);
  assert.deepEqual(book.SheetNames, ["Competitors", "Instructions"]);
  const buffer = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  assert.deepEqual(parseCompetitorRows(await readCompetitorSheet(buffer), categories, own, []).rows, rows);
});

test("a competitor shows the company's names and websites together with the category's", () => {
  const [row] = mergeCompetitors(
    [{ id: "1", canonical_name: "Rival", aliases: ["R"], primary_website: "rival.example", additional_websites: null }],
    [{ category: "Skin", company_id: "1", aliases: ["R", "RV"], websites: ["rival.shop"] }],
  );
  assert.deepEqual(row.aliases, ["R", "RV"]);
  assert.deepEqual(row.websites, ["rival.example", "rival.shop"]);
});
