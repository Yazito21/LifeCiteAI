// Loaded only when a spreadsheet is read or written; it is large.
const loadXlsx = () => import("xlsx");
import { normaliseCompanyKey, normaliseWebsite } from "./company-registry.ts";
import { namesAlmostIdentical } from "./own-company-names.ts";

export const MAX_COMPETITORS_PER_CATEGORY = 99;

/** One competitor in one category, as saved by the Competitors page. */
export type CompetitorInput = { category: string; company: string; aliases: string[]; websites: string[] };
export type Competitor = CompetitorInput & { companyId: string };

/** What a competitor must not collide with. */
export type OwnCompany = { name: string; domains: string[]; terms: string[] };

const unique = (values: string[]) => [...new Set(values.map((value) => value.trim()).filter(Boolean))];

export function splitList(value: unknown): string[] {
  return unique(String(value ?? "").split(/[;|\n]/));
}

export function cleanWebsites(values: string[]) {
  return unique(values.map(normaliseWebsite));
}

type DirectoryRow = { id: string; canonical_name: string; aliases: string[] | null; primary_website: string | null; additional_websites: string[] | null };
type AssignmentRow = { category: string; company_id: string; aliases: string[] | null; websites: string[] | null };

/** The names and websites a competitor is matched by: the company's own plus those saved for the category. */
export function mergeCompetitors(directory: DirectoryRow[], assignments: AssignmentRow[]): Competitor[] {
  const byId = new Map(directory.map((row) => [row.id, row]));
  return assignments.flatMap((assignment) => {
    const company = byId.get(assignment.company_id);
    if (!company) return [];
    return [{
      companyId: company.id,
      category: assignment.category,
      company: company.canonical_name,
      aliases: unique([...(company.aliases ?? []), ...(assignment.aliases ?? [])]),
      websites: cleanWebsites([company.primary_website ?? "", ...(company.additional_websites ?? []), ...(assignment.websites ?? [])]),
    }];
  }).sort((a, b) => a.category.localeCompare(b.category) || a.company.localeCompare(b.company));
}

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await page(offset, offset + 999);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}

export async function loadCompetitors(client: any, projectId: string): Promise<Competitor[]> {
  const [directory, assignments] = await Promise.all([
    readAll<DirectoryRow>((from, to) => client.from("company_registry")
      .select("id,canonical_name,aliases,primary_website,additional_websites")
      .eq("project_id", projectId).eq("is_active", true).order("id").range(from, to)),
    readAll<AssignmentRow>((from, to) => client.from("category_company_assignments")
      .select("category,company_id,aliases,websites")
      .eq("project_id", projectId).eq("role", "competitor").eq("include_in_metrics", true)
      .order("category").order("company_id").range(from, to)),
  ]);
  return mergeCompetitors(directory, assignments);
}

const entryKey = (row: { category: string; company: string }) => row.category + "\u0000" + normaliseCompanyKey(row.company);

/** Why a competitor cannot be saved, or null. The database applies the same rules. */
export function competitorProblem(row: CompetitorInput, categories: string[], own: OwnCompany): string | null {
  const key = normaliseCompanyKey(row.company);
  if (!key) return "needs a company name.";
  if (!row.category) return "needs a category.";
  if (!categories.includes(row.category)) return `category "${row.category}" is not one of this project's categories.`;
  if (!row.websites.length) return "needs a website.";
  if (row.websites.some((site) => !site.includes(".") || /\s/.test(site))) return "has a website that is not a web address.";
  const ownNames = [own.name, ...own.terms];
  if (ownNames.some((term) => normaliseCompanyKey(term) === key)) return `"${row.company}" is the company, so it cannot be a competitor.`;
  for (const value of [row.company, ...row.aliases]) {
    const match = ownNames.find((term) => namesAlmostIdentical(value, term));
    if (match) return `"${value}" is almost the same as the company's name "${match}", so a competitor cannot use it.`;
  }
  const ownDomains = new Set(cleanWebsites(own.domains));
  if (row.websites.some((site) => ownDomains.has(site))) return "lists one of the company's domains as its website.";
  return null;
}

/** Categories that would hold more than the allowed number once the rows are added. */
export function overLimit(existing: CompetitorInput[], adding: CompetitorInput[]) {
  const keys = new Map<string, Set<string>>();
  for (const row of [...existing, ...adding]) {
    if (!keys.has(row.category)) keys.set(row.category, new Set());
    keys.get(row.category)!.add(entryKey(row));
  }
  return [...keys].filter(([, set]) => set.size > MAX_COMPETITORS_PER_CATEGORY)
    .map(([category, set]) => ({ category, count: set.size }));
}

const EXAMPLE_COMPANY = "Example competitor";

/**
 * Reads uploaded sheet rows. Nothing is accepted unless every filled row is valid. Rows without a
 * company name and tracked-company rows (both found in older registry workbooks) are skipped.
 */
export function parseCompetitorRows(raw: Array<Record<string, unknown>>, categories: string[], own: OwnCompany, existing: CompetitorInput[]) {
  const categoryByKey = new Map(categories.map((category) => [category.trim().toLocaleLowerCase(), category]));
  const rows: CompetitorInput[] = [];
  const problems: string[] = [];
  const seen = new Set<string>();
  let skippedOwn = 0;
  raw.forEach((source, index) => {
    const line = index + 2;
    const company = String(source.Company ?? source["Company Name"] ?? source.Company ?? source["Company Name"] ?? source.company ?? "").trim();
    if (!company) return;
    const role = String(source.Role ?? "").trim().toLocaleLowerCase().replace(/[ -]/g, "_");
    if (role === "tracked_company" || role === "tracked") { skippedOwn++; return; }
    if (company === EXAMPLE_COMPANY) { problems.push(`Row ${line}: this is the template's example row; replace or delete it.`); return; }
    const categoryText = String(source.Category ?? source.category ?? source.Topic ?? source.topic ?? "").trim();
    const row: CompetitorInput = {
      category: categoryByKey.get(categoryText.toLocaleLowerCase()) ?? categoryText,
      company,
      aliases: splitList(source.Aliases ?? source.Alias),
      websites: cleanWebsites([String(source.Website ?? source["Primary Website"] ?? ""), ...splitList(source["Other Websites"] ?? source.OtherWebsites ?? source["Additional Websites"])]),
    };
    const problem = competitorProblem(row, categories, own);
    if (problem) { problems.push(`Row ${line} (${company}): ${problem}`); return; }
    if (seen.has(entryKey(row))) { problems.push(`Row ${line}: ${company} appears twice under "${row.category}".`); return; }
    seen.add(entryKey(row));
    rows.push(row);
  });
  if (!problems.length) {
    for (const item of overLimit(existing, rows)) problems.push(`"${item.category}" would have ${item.count} competitors; the most allowed is ${MAX_COMPETITORS_PER_CATEGORY}.`);
    if (!rows.length) problems.push("The file has no competitors to upload. Fill in the Competitors sheet from the template.");
  }
  return { rows, problems, skippedOwn };
}

export async function readCompetitorSheet(buffer: ArrayBuffer): Promise<Array<Record<string, unknown>>> {
  const XLSX = await loadXlsx();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets.Competitors ?? workbook.Sheets.Companies ?? workbook.Sheets.Companies ?? workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
}

const HEADERS = ["Category", "Company", "Aliases", "Website", "Other Websites"];

export async function competitorWorkbook(categories: string[], rows: CompetitorInput[]) {
  const XLSX = await loadXlsx();
  const workbook = XLSX.utils.book_new();
  const body = rows.map((row) => [row.category, row.company, row.aliases.join("; "), row.websites[0] ?? "", row.websites.slice(1).join("; ")]);
  const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...body]);
  sheet["!cols"] = [{ wch: 36 }, { wch: 32 }, { wch: 40 }, { wch: 28 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(workbook, sheet, "Competitors");
  const instructions = XLSX.utils.aoa_to_sheet([
    ["How to fill in the Competitors sheet"],
    ["List competitors only. The company is set up in Settings."],
    [`One row per competitor per category, up to ${MAX_COMPETITORS_PER_CATEGORY} competitors in each category.`],
    ["Every row needs a Category, a Company and a Website. Separate several aliases or other websites with semicolons."],
    ["Uploading adds new competitors and adds new details to existing ones. It never removes anything; remove competitors on the Competitors page."],
    [],
    ["Valid categories (type them exactly as shown)"],
    ...categories.map((category) => [category]),
  ]);
  instructions["!cols"] = [{ wch: 120 }];
  XLSX.utils.book_append_sheet(workbook, instructions, "Instructions");
  return workbook;
}

export async function downloadCompetitorTemplate(categories: string[]) {
  const XLSX = await loadXlsx();
  const example = { category: categories[0] ?? "Example category", company: EXAMPLE_COMPANY, aliases: [], websites: ["example.com"] };
  XLSX.writeFile(await competitorWorkbook(categories, [example]), "lifeciteai-competitors-template.xlsx");
}

export async function downloadCompetitors(categories: string[], rows: CompetitorInput[]) {
  const XLSX = await loadXlsx();
  XLSX.writeFile(await competitorWorkbook(categories, rows), "lifeciteai-competitors.xlsx");
}
