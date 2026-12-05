"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MAX_SETUP_CATEGORIES, newId, removeCategory, type SetupCategory } from "@/lib/project-setup";
import { StepCard, type StepProps } from "./shared";

export function CategoriesStep({ draft, update }: StepProps) {
  const [focusId, setFocusId] = useState("");
  const full = draft.categories.length >= MAX_SETUP_CATEGORIES;

  function add() {
    if (full) return;
    const id = newId();
    setFocusId(id);
    update((current) => ({ ...current, categories: [...current.categories, { id, name: "" }] }));
  }
  function remove(category: SetupCategory) {
    const used = draft.competitors.some((row) => row.categoryId === category.id) || draft.prompts.some((row) => row.categoryId === category.id);
    if (used && !window.confirm("Remove this category? Its competitors and prompts are removed too.")) return;
    update((current) => removeCategory(current, category.id));
  }

  return <StepCard title="Service and product categories" description="Visibility scores and rankings are calculated separately for each category. Add between 1 and 5 categories.">
    <ol className="space-y-3">
      {draft.categories.map((category, index) => <li key={category.id} className="flex items-center gap-3">
        <span className="w-5 shrink-0 text-sm font-semibold text-[var(--muted-foreground)]">{index + 1}</span>
        <input autoFocus={category.id === focusId || (index === 0 && !category.name)} value={category.name} aria-label={"Category " + (index + 1)} placeholder="e.g. Medical billing software" className="platform-input"
          onChange={(event) => { const name = event.target.value; update((current) => ({ ...current, categories: current.categories.map((item) => item.id === category.id ? { ...item, name } : item) })); }}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); add(); } }}/>
        <button type="button" onClick={() => remove(category)} disabled={draft.categories.length === 1} aria-label={"Remove category " + (index + 1)} className="rounded-lg p-2 text-[var(--danger)] hover:bg-[var(--soft)] disabled:opacity-30"><Trash2 size={16}/></button>
      </li>)}
    </ol>
    <div className="flex items-center justify-between gap-3">
      <button type="button" onClick={add} disabled={full} className="platform-btn disabled:opacity-40"><Plus size={15}/> Add category</button>
      <span className="text-sm font-semibold text-[var(--muted-foreground)]">{`${draft.categories.length} / ${MAX_SETUP_CATEGORIES}`}</span>
    </div>
  </StepCard>;
}
