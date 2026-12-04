import test from "node:test";
import { match, strictEqual } from "node:assert/strict";
import { addDataNotes } from "./monthly-report-pptx.ts";

const shape = (y: number) => '<p:sp><p:nvSpPr><p:cNvPr id="7" name="Chart Caption"/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="'
  + Math.round(y * 914400) + '"/><a:ext cx="7315200" cy="365760"/></a:xfrm></p:spPr><p:txBody><a:p><a:r><a:rPr sz="1100"/><a:t>Caption</a:t></a:r></a:p></p:txBody></p:sp>';
const slide = (y: number) => "<p:spTree>" + shape(y) + "</p:spTree>";

test("no notes leaves the slide unchanged", () => {
  strictEqual(addDataNotes(slide(5), "Chart Caption", "Caption", []), slide(5));
});

test("notes get their own small box under the caption", () => {
  const xml = addDataNotes(slide(6), "Chart Caption", "Caption", ["A & B.", "C."]);
  match(xml, /<p:cNvPr id="8" name="Data Note"\/>/);
  match(xml, /<a:t>Data note: A &amp; B\. C\.<\/a:t>/);
  match(xml, /<a:rPr sz="800"\/>/);
  match(xml, /<a:t>Caption<\/a:t>/);
});

test("with no room below, notes join the caption", () => {
  const xml = addDataNotes(slide(7), "Chart Caption", "Caption", ["C."]);
  strictEqual(xml.includes('name="Data Note"'), false);
  match(xml, /<a:t>Caption Data note: C\.<\/a:t>/);
});
