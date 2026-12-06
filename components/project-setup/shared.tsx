"use client";
import type { ChangeEvent, ReactNode } from "react";
import { Upload } from "lucide-react";
import type { SetupDraft } from "@/lib/project-setup";

export type StepProps = {
  draft: SetupDraft;
  update: (change: (draft: SetupDraft) => SetupDraft) => void;
};
/** Steps with an "add" form report text that has been typed but not added yet. */
export type EntryStepProps = StepProps & { onPending: (pending: boolean) => void };

export const hint = "mt-1 block text-xs font-normal leading-5 text-[var(--muted-foreground)]";

/** A labelled field. Hints stretch to fill the row, so inputs side by side always line up. */
export function Field({ label, optional, hint: help, className = "", children }: { label: string; optional?: string; hint?: string; className?: string; children: ReactNode }) {
  return <label className={"flex flex-col text-sm font-semibold " + className}>
    <span>{label}{optional && <> <span className="font-normal text-[var(--muted-foreground)]">{optional}</span></>}</span>
    {help && <span className={hint + " flex-1"}>{help}</span>}
    {children}
  </label>;
}

export const optionalList = "(optional, one per line)";

export function StepCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="platform-card">
    <div className="platform-card-header">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">{description}</p>
    </div>
    <div className="space-y-5 p-5 sm:p-6">{children}</div>
  </section>;
}

export function Notices({ error, notice }: { error: string; notice: string }) {
  return <>
    {error && <div role="alert" className="rounded-xl border platform-notice-error px-4 py-3 text-sm">{error}</div>}
    {notice && <div role="status" className="rounded-xl border platform-notice-success px-4 py-3 text-sm">{notice}</div>}
  </>;
}

export function UploadButton({ onFile }: { onFile: (file: File) => void }) {
  function change(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = "";
  }
  return <label className="platform-btn cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-[var(--primary)]">
    <Upload size={15}/> Bulk upload
    <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={change}/>
  </label>;
}

/** The first problems of a refused upload, followed by how many more there are. */
export function summarise(problems: string[]) {
  return problems.slice(0, 8).join(" ") + (problems.length > 8 ? ` And ${problems.length - 8} more.` : "") + " Nothing was added.";
}
