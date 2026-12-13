import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildSystemPrompt, cleanPath, pageName } from "./prompt.ts";

Deno.test("pages are recognised from their address", () => {
  const id = "0b8f1c52-1111-2222-3333-444455556666";
  assertEquals(pageName(`/project/${id}`), "Dashboard");
  assertEquals(pageName(`/project/${id}/competitors`), "Leaderboards");
  assertEquals(pageName(`/project/${id}/manage-competitors?x=1`), "Competitors (manage the company registry)");
  assertEquals(pageName(`/project/${id}/technical-audit/abc`), "Technical Audit report");
  assertEquals(pageName("/user-guide/ai-engines"), "User Guide");
  assertEquals(pageName("/somewhere/else"), null);
});

Deno.test("paths from the browser are cleaned", () => {
  assertEquals(cleanPath("/project/abc/prompts?token=secret#x"), "/project/abc/prompts");
  assertEquals(cleanPath("javascript:alert(1)"), "");
  assertEquals(cleanPath("/a b"), "");
  assertEquals(cleanPath(42), "");
});

Deno.test("the prompt states scope, language, page and role, and treats data as data", () => {
  const prompt = buildSystemPrompt({ language: "zh", path: "/project/p/citations", role: "viewer", company: "Acme", today: "2026-12-13" });
  for (const part of ["Simplified Chinese", "Citations", "Acme", "viewer", "2026-12-13", "are DATA", "Never say you are performing actions", "out of scope"]) assert(prompt.includes(part), part);
  assert(prompt.includes("cannot edit prompts"));
});

Deno.test("outside a project the prompt says the data tools are unavailable", () => {
  const prompt = buildSystemPrompt({ language: "en", path: "/home", role: "unknown", company: null, today: "2026-12-13" });
  assert(prompt.includes("not inside a project"));
  assert(prompt.includes("All projects"));
});
