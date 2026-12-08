"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { cleanWebsites, competitorProblem, downloadCompetitorTemplate, MAX_COMPETITORS_PER_CATEGORY, overLimit, parseCompetitorRows, readCompetitorSheet, splitList, type CompetitorInput } from "@/lib/competitors";
import { normaliseCompanyKey } from "@/lib/company-registry";
import { addCompetitors, categoryNames, competitorInputs, ownCompany, type SetupCompetitor } from "@/lib/project-setup";
import { Field, Notices, optionalList, StepCard, summarise, UploadButton, type EntryStepProps } from "./shared";

const emptyForm = { category: "", company: "", website: "", otherWebsites: "", aliases: "" };

export function CompetitorsStep({ draft, update, onPending }: EntryStepProps) {
  const names = categoryNames(draft);
  const [form, setForm] = useState({ ...emptyForm, category: names[0] ?? "" });
  const [editing, setEditing] = useState<SetupCompetitor | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const rows = competitorInputs(draft);
  const pending = Boolean(editing || [form.company, form.website, form.otherWebsites, form.aliases].some((value) => value.trim()));
  useEffect(() => { onPending(pending); return () => onPending(false); }, [pending, onPending]);

  function reset(category = form.category) { setForm({ ...emptyForm, category }); setEditing(null); }

  function save(event: FormEvent) {
    event.preventDefault();
    setError(""); setNotice("");
    const row: CompetitorInput = { category: form.category, company: form.company.trim(), aliases: splitList(form.aliases), websites: cleanWebsites([form.website, ...splitList(form.otherWebsites)]) };
    const problem = !form.website.trim() ? "needs a website." : competitorProblem(row, names, ownCompany(draft));
    if (problem) { setError("This competitor " + problem); return; }
    const others = { ...draft, competitors: draft.competitors.filter((item) => item !== editing) };
    const otherRows = competitorInputs(others);
    if (otherRows.some((item) => item.category === row.category && normaliseCompanyKey(item.company) === normaliseCompanyKey(row.company))) { setError(row.company + " is already listed under " + row.category + "."); return; }
    if (overLimit(otherRows, [row]).length) { setError(row.category + " already has " + MAX_COMPETITORS_PER_CATEGORY + " competitors."); return; }
    update(() => ({ ...others, competitors: addCompetitors(others, [row]).competitors }));
    setNotice(row.company + (editing ? " updated." : " added."));
    reset(row.category);
  }

  async function upload(file: File) {
    setError(""); setNotice("");
    try {
      const parsed = parseCompetitorRows(await readCompetitorSheet(await file.arrayBuffer()), names, ownCompany(draft), rows);
      if (parsed.problems.length) { setError(summarise(parsed.problems)); return; }
      const result = addCompetitors(draft, parsed.rows);
      update((current) => ({ ...current, competitors: addCompetitors(current, parsed.rows).competitors }));
      setNotice(`Upload complete: ${result.added} added, ${result.updated} updated.` + (parsed.skippedOwn ? " Rows for the company were skipped." : ""));
    } catch {
      setError("Unable to read this file. Use the Excel template.");
    }
  }

  function edit(item: SetupCompetitor) {
    const category = draft.categories.find((value) => value.id === item.categoryId)?.name.trim() ?? "";
    setEditing(item); setError(""); setNotice("");
    setForm({ category, company: item.company, website: item.websites[0] ?? "", otherWebsites: item.websites.slice(1).join("\n"), aliases: item.aliases.join("\n") });
  }
  function remove(item: SetupCompetitor) {
    if (item === editing) reset();
    update((current) => ({ ...current, competitors: current.competitors.filter((value) => value !== item) }));
  }

  const field = (key: keyof typeof emptyForm) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  return <StepCard title="Competitors" description="These are the companies used as benchmarks in each category. Adding competitors makes the rankings more informative. You can also skip this step and add them later.">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4">
      <p className="text-sm">Complete the Excel template and upload it to add multiple competitors at once.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => downloadCompetitorTemplate(names)} className="platform-btn"><Download size={15}/> Template</button>
        <UploadButton onFile={(file) => void upload(file)}/>
      </div>
    </div>
    <Notices error={error} notice={notice}/>
    <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
      <Field label="Category" className="md:col-span-2" hint="The category this competitor is compared in.">
        <select value={form.category} onChange={field("category")} className="platform-input mt-2">{names.map((name) => <option key={name} value={name} data-no-translate="true">{name}</option>)}</select>
      </Field>
      <Field label="Competitor Name" hint="The primary competitor name used to identify mentions in AI answers.">
        <input value={form.company} onChange={field("company")} className="platform-input mt-2"/>
      </Field>
      <Field label="Website" hint="The main competitor website. It is used to identify citations that point to their own pages.">
        <input value={form.website} onChange={field("website")} placeholder="e.g. example.com" inputMode="url" className="platform-input mt-2"/>
      </Field>
      <Field label="Aliases" optional={optionalList} hint="Enter one alternative competitor name per line. Include names used in other languages or markets. Mentions of these names will also count as mentions of this competitor.">
        <textarea rows={2} value={form.aliases} onChange={field("aliases")} className="platform-input mt-2 resize-y"/>
      </Field>
      <Field label="Other Websites" optional={optionalList} hint="Add other competitor websites, such as websites for different markets. Citations from these domains will also be attributed to the competitor.">
        <textarea rows={2} value={form.otherWebsites} onChange={field("otherWebsites")} className="platform-input mt-2 resize-y"/>
      </Field>
      <div className="flex flex-wrap justify-end gap-2 md:col-span-2">
        {pending && <button type="button" onClick={() => { reset(); setError(""); }} className="platform-btn"><X size={15}/> {editing ? "Cancel edit" : "Clear"}</button>}
        <button className="platform-btn platform-btn-primary"><Plus size={15}/> {editing ? "Save changes" : "Add competitor"}</button>
      </div>
    </form>

    <div className="space-y-4 border-t border-[var(--line)] pt-5">
      {draft.categories.map((category) => {
        const items = draft.competitors.filter((item) => item.categoryId === category.id);
        return <div key={category.id}>
          <h3 className="flex items-center gap-2 text-sm font-semibold normal-case"><span data-no-translate="true">{category.name}</span><span className="rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-xs text-[var(--green)]">{`${items.length} / ${MAX_COMPETITORS_PER_CATEGORY}`}</span></h3>
          {items.length === 0 ? <p className="mt-2 text-sm text-[var(--muted-foreground)]">No competitors added yet</p> :
            <ul className="mt-2 max-h-72 divide-y divide-[var(--line)] overflow-y-auto rounded-xl border border-[var(--line)]">
              {items.map((item) => <li key={item.company} className="flex items-center gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1" data-no-translate="true">
                  <p className="truncate text-sm font-semibold">{item.company}</p>
                  <p className="truncate text-xs text-[var(--muted-foreground)]">{[...item.websites, ...item.aliases].join(" · ")}</p>
                </div>
                <button type="button" onClick={() => edit(item)} aria-label={"Edit " + item.company} className="rounded-lg p-2 text-[var(--green)] hover:bg-[var(--soft)]"><Pencil size={15}/></button>
                <button type="button" onClick={() => remove(item)} aria-label={"Remove " + item.company} className="rounded-lg p-2 text-[var(--danger)] hover:bg-[var(--soft)]"><Trash2 size={15}/></button>
              </li>)}
            </ul>}
        </div>;
      })}
    </div>
  </StepCard>;
}
