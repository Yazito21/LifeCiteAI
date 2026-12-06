"use client";
import { hint, StepCard, type StepProps } from "./shared";

export function CompanyStep({ draft, update }: StepProps) {
  const set = (key: "companyName" | "mainWebsite" | "aliases" | "otherWebsites" | "summary") =>
    (event: { target: { value: string } }) => { const value = event.target.value; update((current) => ({ ...current, [key]: value })); };
  return <StepCard title="The company" description="Enter the company details used to identify it in AI answers. If the company operates in multiple language markets, include its alternative names and relevant websites.">
    <div className="grid gap-5 md:grid-cols-2">
      <label className="block text-sm font-semibold">Company name
        <span className={hint}>The primary company name used to identify mentions in AI answers.</span>
        <input autoFocus value={draft.companyName} onChange={set("companyName")} placeholder="e.g. Lifewood" className="platform-input mt-2"/>
      </label>
      <label className="block text-sm font-semibold">Main website
        <span className={hint}>The main company website. It is used to identify citations that point to their own pages.</span>
        <input value={draft.mainWebsite} onChange={set("mainWebsite")} placeholder="e.g. lifewood.com" inputMode="url" className="platform-input mt-2"/>
      </label>
      <label className="block text-sm font-semibold">Aliases <span className="font-normal text-[var(--muted-foreground)]">(optional, one per line)</span>
        <span className={hint}>Enter one alternative company name per line. Include names used in other languages or markets. Mentions of these names will also count as company mentions.</span>
        <textarea rows={4} value={draft.aliases} onChange={set("aliases")} placeholder={"e.g. Lifewood Data Technology"} className="platform-input mt-2 resize-y"/>
      </label>
      <label className="block text-sm font-semibold">Other websites <span className="font-normal text-[var(--muted-foreground)]">(optional, one per line)</span>
        <span className={hint}>Add other company websites, such as websites for different markets. Citations from these domains will also be attributed to the company.</span>
        <textarea rows={4} value={draft.otherWebsites} onChange={set("otherWebsites")} placeholder="e.g. lifewood.ai" className="platform-input mt-2 resize-y"/>
      </label>
    </div>
    <label className="block text-sm font-semibold">Company summary <span className="font-normal text-[var(--muted-foreground)]">(optional)</span>
      <textarea rows={3} value={draft.summary} onChange={set("summary")} placeholder="Briefly describe the company, its main activities and the services or products it provides." className="platform-input mt-2 resize-y leading-6"/>
    </label>
  </StepCard>;
}
