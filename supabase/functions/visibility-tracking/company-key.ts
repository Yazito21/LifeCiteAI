// Registry identity of a company name: letters and digits of any language, case-insensitive.
// lib/company-registry.ts (normaliseCompanyKey) and public.company_key() in the database must agree.
export function companyKey(value: string) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
}
