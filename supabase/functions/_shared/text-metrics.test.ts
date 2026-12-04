import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { countWords, decodeNumericEntities, displayWidth } from "./text-metrics.ts";

Deno.test("spaced text counts like a whitespace split", () => {
  const text = "State-of-the-art tools don't cost $3,000 — they're free. 한국어 텍스트";
  assertEquals(countWords(text), text.split(/\s+/).filter(Boolean).length);
});

Deno.test("unspaced scripts are segmented into words", () => {
  assertEquals(countWords("我们是一家专业的精密金属冲压模具制造商。") >= 8, true);
  assertEquals(countWords("私たちは精密部品を製造しています。") >= 5, true);
  assertEquals(countWords("ผลิตภัณฑ์ของเราได้รับความนิยม") >= 4, true);
});

Deno.test("wide characters count double", () => {
  assertEquals(displayWidth("abc"), 3);
  assertEquals(displayWidth("精密模具，"), 10);
});

Deno.test("decodes numeric entities", () => {
  assertEquals(decodeNumericEntities("&#x7cbe;&#23494; &#99999999;"), "精密 &#99999999;");
});
