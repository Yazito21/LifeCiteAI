// Letters and digits of any language. Must agree with visibility-tracking/company-key.ts and public.company_key().
const notKeyCharacter = new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "gu");

export function normaliseCompanyKey(value: string) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/&/g, " and ").replace(notKeyCharacter, "");
}

export function normaliseWebsite(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    return url.hostname.toLocaleLowerCase().replace(/^www\./, "");
  } catch {
    return raw.toLocaleLowerCase().replace(/^https?:\/\//i, "").replace(/^www\./, "").split(/[/?#]/)[0];
  }
}
