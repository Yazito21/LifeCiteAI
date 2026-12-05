// Letters and digits of any language. Must agree with visibility-tracking/brand-key.ts and public.brand_key().
const notKeyCharacter = new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "gu");

export function normaliseBrandKey(value: string) {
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
