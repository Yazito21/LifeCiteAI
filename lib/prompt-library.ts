// Loaded only when a spreadsheet is read or written; it is large.
const loadXlsx = () => import("xlsx");
import { PROMPT_LIMIT } from "./prompt-assistant.ts";

// The prompt rules and Excel format, shared by the Prompts page and the project setup.

export const MIN_PROMPTS_PER_CATEGORY = 5;
export const PROMPT_LANGUAGES = ["English", "Malay", "Chinese", "Japanese", "Korean", "Thai", "Indonesian", "Arabic", "Other"];
export const EXAMPLE_PROMPT = "Example prompt";

export type PromptInput = { prompt: string; category: string; language: string };

/** Reads uploaded sheet rows against the given categories. Problems are reported by Excel row number. */
export function parsePromptRows(raw: Array<Record<string, unknown>>, categories: string[]) {
  const categoryByKey = new Map(categories.map((category) => [category.trim().toLocaleLowerCase(), category]));
  const languageByKey = new Map(PROMPT_LANGUAGES.map((language) => [language.toLocaleLowerCase(), language]));
  const rows: PromptInput[] = [];
  const problems: string[] = [];
  raw.forEach((source, index) => {
    const line = index + 2;
    const prompt = String(source.Prompt ?? source.prompt ?? "").trim();
    const categoryText = String(source.Category ?? source.category ?? source.Topic ?? source.topic ?? "").trim();
    const languageText = String(source.Language ?? source.language ?? "").trim();
    if (!prompt || !categoryText || !languageText) { problems.push(`Row ${line}: needs a Prompt, Category and Language.`); return; }
    if (prompt === EXAMPLE_PROMPT) { problems.push(`Row ${line}: this is the template's example row; replace or delete it.`); return; }
    const category = categoryByKey.get(categoryText.toLocaleLowerCase());
    const language = languageByKey.get(languageText.toLocaleLowerCase());
    if (!category) problems.push(`Row ${line}: category "${categoryText}" is not one of this project's categories.`);
    if (!language) problems.push(`Row ${line}: language "${languageText}" is not supported.`);
    if (category && language) rows.push({ prompt, category, language });
  });
  return { rows, problems };
}

export async function readPromptSheet(buffer: ArrayBuffer): Promise<Array<Record<string, unknown>>> {
  const XLSX = await loadXlsx();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets["Prompts"] ?? workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
}

export async function promptWorkbook(categories: string[], existingCount: number) {
  const XLSX = await loadXlsx();
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet([{ Prompt: EXAMPLE_PROMPT, Category: categories[0] || "Example category", Language: "English" }]);
  sheet["!cols"] = [{ wch: 70 }, { wch: 40 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(workbook, sheet, "Prompts");
  const instructions = XLSX.utils.aoa_to_sheet([
    ["How to fill in the Prompts sheet"],
    [`A project can hold up to ${PROMPT_LIMIT} prompts in total, with at least ${MIN_PROMPTS_PER_CATEGORY} prompts for every category.`],
    [`This project currently has ${existingCount} prompts, so you can upload up to ${Math.max(0, PROMPT_LIMIT - existingCount)} more.`],
    ["Replace or delete the example row. A row whose prompt is \"" + EXAMPLE_PROMPT + "\" is rejected."],
    ["Every row needs a Prompt, a Category and a Language."],
    [],
    ["Valid categories (type them exactly as shown)"],
    ...categories.map((category) => [category]),
    [],
    ["Valid languages"],
    ...PROMPT_LANGUAGES.map((language) => [language]),
  ]);
  instructions["!cols"] = [{ wch: 110 }];
  XLSX.utils.book_append_sheet(workbook, instructions, "Instructions");
  return workbook;
}

export async function downloadPromptTemplate(categories: string[], existingCount: number) {
  const XLSX = await loadXlsx();
  XLSX.writeFile(await promptWorkbook(categories, existingCount), "lifewood-prompts-template.xlsx");
}
