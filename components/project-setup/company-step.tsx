"use client";
import { Field, optionalList, StepCard, type StepProps } from "./shared";

export function CompanyStep({ draft, update }: StepProps) {
  const set = (key: "companyName" | "mainWebsite" | "aliases" | "otherWebsites" | "summary") =>
    (event: { target: { value: string } }) => { const value = event.target.value; update((current) => ({ ...current, [key]: value })); };
  return <StepCard title="The company" description="Enter the company details used to identify it in AI answers. If the company operates in multiple language markets, include its alternative names and relevant websites.">
    <div className="grid gap-5 md:grid-cols-2">
      <Field label="Company Name" hint="The primary company name used to identify mentions in AI answers.">
        <input autoFocus value={draft.companyName} onChange={set("companyName")} placeholder="e.g. Lifewood" className="platform-input mt-2"/>
      </Field>
      <Field label="Main Website" hint="The main company website. It is used to identify citations that point to their own pages.">
        <input value={draft.mainWebsite} onChange={set("mainWebsite")} placeholder="e.g. lifewood.com" inputMode="url" className="platform-input mt-2"/>
      </Field>
      <Field label="Aliases" optional={optionalList} hint="Enter one alternative company name per line. Include names used in other languages or markets. Mentions of these names will also count as company mentions.">
        <textarea rows={4} value={draft.aliases} onChange={set("aliases")} placeholder={"e.g. Lifewood Data Technology"} className="platform-input mt-2 resize-y"/>
      </Field>
      <Field label="Other Websites" optional={optionalList} hint="Add other company websites, such as websites for different markets. Citations from these domains will also be attributed to the company.">
        <textarea rows={4} value={draft.otherWebsites} onChange={set("otherWebsites")} placeholder="e.g. lifewood.ai" className="platform-input mt-2 resize-y"/>
      </Field>
    </div>
    <Field label="Company Summary" optional="(optional)">
      <textarea rows={3} value={draft.summary} onChange={set("summary")} placeholder="Briefly describe the company, its main activities and the services or products it provides." className="platform-input mt-2 resize-y leading-6"/>
    </Field>
  </StepCard>;
}
