import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validateTrackedCompanyConfiguration } from "./tracked-company-config.ts";

const tracked = {
  id: "company-lifewood",
  canonical_name: "Lifewood",
  normalized_key: "lifewood",
  is_tracked_company: true,
  is_active: true,
};
const competitor = {
  id: "company-competitor",
  canonical_name: "Competitor",
  normalized_key: "competitor",
  is_tracked_company: false,
  is_active: true,
};

Deno.test("accepts a complete tracked-company configuration without mutation", () => {
  const assignments = [
    { category: "AI Data", company_id: tracked.id, role: "tracked_company" },
    { category: "AI Data", company_id: competitor.id, role: "competitor" },
  ];
  const before = structuredClone({ assignments, directory: [tracked, competitor] });

  const result = validateTrackedCompanyConfiguration(
    "Lifewood", ["AI Data"], assignments, [tracked, competitor],
  );

  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.fixedTrackedId, tracked.id);
    assertEquals(result.validAssignments.length, 2);
    assertEquals(result.directoryById.get(competitor.id)?.canonical_name, "Competitor");
  }
  assertEquals({ assignments, directory: [tracked, competitor] }, before);
});

Deno.test("fails closed when tracked company registry row is absent", () => {
  const result = validateTrackedCompanyConfiguration(
    "Lifewood",
    ["AI Data"],
    [{ category: "AI Data", company_id: "missing", role: "tracked_company" }],
    [],
  );
  assertEquals(result, {
    ok: false,
    code: "TRACKED_COMPANY_REGISTRY_INCOMPLETE",
    missingCategories: ["AI Data"],
  });
});

Deno.test("fails closed when category assignment is missing or points to an inactive/unavailable row", () => {
  const result = validateTrackedCompanyConfiguration(
    "Lifewood",
    ["AI Data", "AEO/GEO"],
    [{ category: "AI Data", company_id: tracked.id, role: "tracked_company" }],
    [tracked],
  );
  assertEquals(result, {
    ok: false,
    code: "TRACKED_COMPANY_ASSIGNMENT_INCOMPLETE",
    missingCategories: ["AEO/GEO"],
  });
});

Deno.test("recognizes a tracked row by normalized company key for legacy registry records", () => {
  const legacyTracked = { ...tracked, is_tracked_company: false };
  const result = validateTrackedCompanyConfiguration(
    "Lifewood & Co.",
    ["AI Data"],
    [{ category: "AI Data", company_id: legacyTracked.id, role: "tracked_company" }],
    [{ ...legacyTracked, normalized_key: "lifewoodandco" }],
  );
  assertEquals(result.ok, true);
});

Deno.test("does not treat a competitor assignment as the tracked-company assignment", () => {
  const result = validateTrackedCompanyConfiguration(
    "Lifewood",
    ["AI Data"],
    [{ category: "AI Data", company_id: tracked.id, role: "competitor" }],
    [tracked],
  );
  assertEquals(result, {
    ok: false,
    code: "TRACKED_COMPANY_ASSIGNMENT_INCOMPLETE",
    missingCategories: ["AI Data"],
  });
});
