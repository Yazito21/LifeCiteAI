/** Category used when a project is created without typed categories or a workbook. */
export const DEFAULT_CATEGORY = "General";

export function parseCategoryList(text: string): string[] {
  return [...new Set(text.split(/[;,\n]/).map((value) => value.trim()).filter(Boolean))];
}

/** Typed categories first, then the categories used in the competitor file, then a single default category. */
export function resolveProjectCategories(typed: string[], fileCategories: string[]): string[] {
  if (typed.length) return typed;
  if (fileCategories.length) return fileCategories;
  return [DEFAULT_CATEGORY];
}
