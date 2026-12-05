"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { LanguageToggle, ThemeToggle } from "@/components/language-provider";
import { CompanyStep } from "@/components/project-setup/company-step";
import { CategoriesStep } from "@/components/project-setup/categories-step";
import { CompetitorsStep } from "@/components/project-setup/competitors-step";
import { PromptsStep } from "@/components/project-setup/prompts-step";
import { FinalStep } from "@/components/project-setup/final-step";
import { Notices } from "@/components/project-setup/shared";
import { defaultModels, providers } from "@/lib/llm-providers";
import { emptyDraft, furthestStep, restoreDraft, SETUP_STEPS, setupPayload, stepProblems, type SetupDraft } from "@/lib/project-setup";
import { supabase } from "@/lib/supabase";

const LAST = SETUP_STEPS.length - 1;

// Browser storage can be unavailable; the setup still works, it just is not kept across reloads.
function readStored(key: string) { try { return window.localStorage.getItem(key); } catch { return null; } }
function writeStored(key: string, value: string | null) {
  try { if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value); } catch { /* ignore */ }
}

/** Saves each chosen model and any typed API key. Returns what could not be saved. */
async function saveEngines(projectId: string, models: Record<string, string>, keys: Record<string, string>) {
  const failed: string[] = [];
  for (const [provider, label] of providers) {
    const key = keys[provider]?.trim();
    const model = models[provider] ?? defaultModels[provider];
    if (provider !== "chatgpt" && !key && model === defaultModels[provider]) continue;
    const call = async (body: Record<string, string>) => {
      const { error } = await supabase.functions.invoke("llm-key-management", { body: { project_id: projectId, provider, ...body } });
      return !error;
    };
    if (!await call({ action: "set_model", model_id: model })) failed.push(label + " model");
    if (key && !await call({ action: "set", api_key: key })) failed.push(label + " API key");
  }
  return failed;
}

export default function ProjectSetupPage() {
  const router = useRouter();
  const [storageKey, setStorageKey] = useState("");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [draft, setDraft] = useState<SetupDraft>(emptyDraft);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ id: string; failed: string[] } | null>(null);
  const [version, setVersion] = useState(0);
  const pending = useRef(false);
  const onPending = useCallback((value: boolean) => { pending.current = value; }, []);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/login"); return; }
      const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      const canCreate = !error && (profile?.role === "superadmin" || profile?.role === "admin");
      if (canCreate) {
        const key = "lifeciteai-project-setup:" + user.id;
        setDraft(restoreDraft(readStored(key)) ?? emptyDraft());
        setStorageKey(key);
      }
      setAllowed(canCreate);
    })();
  }, [router]);

  useEffect(() => { if (storageKey && !created) writeStored(storageKey, JSON.stringify(draft)); }, [draft, storageKey, created]);

  const update = useCallback((change: (current: SetupDraft) => SetupDraft) => { setProblems([]); setDraft(change); }, []);
  const step = draft.step;
  const reachable = furthestStep(draft);

  function goTo(next: number) {
    if (busy) return;
    if (next > step) {
      const found = stepProblems(draft, step);
      if (found.length) { setProblems(found); return; }
    }
    if (pending.current && !window.confirm("You have typed an entry that is not added yet. Leave this step and discard it?")) return;
    pending.current = false;
    setProblems([]);
    setDraft((current) => ({ ...current, step: Math.min(next, furthestStep(current)) }));
    window.scrollTo({ top: 0 });
  }

  function startOver() {
    if (!window.confirm("Clear everything entered in this setup and start again?")) return;
    pending.current = false;
    setDraft(emptyDraft()); setKeys({}); setProblems([]); setVersion((value) => value + 1);
  }

  async function create() {
    if (busy) return;
    for (let index = 0; index <= LAST; index++) {
      const found = stepProblems(draft, index);
      if (found.length) { setProblems(found); setDraft((current) => ({ ...current, step: index })); return; }
    }
    setBusy(true); setProblems([]);
    const { data, error } = await supabase.rpc("create_project_with_setup", { p_setup: setupPayload(draft) });
    if (error || !data) {
      setProblems(["The project was not created. " + (error?.message ?? "Try again.")]);
      setBusy(false);
      return;
    }
    const projectId = data as string;
    const failed = await saveEngines(projectId, draft.models, keys).catch(() => ["AI engine settings"]);
    writeStored(storageKey, null);
    setKeys({});
    setCreated({ id: projectId, failed });
    if (!failed.length) router.push("/platform/" + projectId);
  }

  const props = { draft, update };

  return <div className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
    <header className="platform-shell-chrome border-b border-[var(--border)] bg-[var(--lw-dark-serpent)] text-white">
      <div className="mx-auto flex min-h-[82px] w-full max-w-[1000px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
        <Link href="/home" aria-label="LifeCiteAI home"><img src="/lifeciteai-logo.png" alt="LifeCiteAI" className="h-11 w-auto"/></Link>
        <div className="flex shrink-0 items-center gap-2"><LanguageToggle/><ThemeToggle/></div>
      </div>
    </header>

    <main className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-7">
      <Link href="/home" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]"><ArrowLeft size={15}/> All projects</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="page-eyebrow">New project</p><h1 className="page-title mt-1">Project setup</h1></div>
        {allowed && !created && <button type="button" onClick={startOver} disabled={busy} className="platform-btn disabled:opacity-40"><RotateCcw size={14}/> Start over</button>}
      </div>

      {allowed === null && <p className="mt-8 text-sm text-[var(--muted-foreground)]">Loading…</p>}
      {allowed === false && <div className="mt-8"><Notices error="Your account cannot create projects. Ask an administrator." notice=""/></div>}

      {created && <div className="platform-card mt-8 p-6">
        <h2 className="text-xl font-semibold">Project created</h2>
        {created.failed.length === 0 ? <p className="mt-2 text-sm text-[var(--muted-foreground)]">Opening the project…</p> : <>
          <p className="mt-2 text-sm">{`These could not be saved: ${created.failed.join(", ")}. Add them in Settings.`}</p>
          <div className="mt-5 flex flex-wrap gap-2"><Link href={"/platform/" + created.id + "/settings"} className="platform-btn platform-btn-primary">Open Settings</Link><Link href={"/platform/" + created.id} className="platform-btn">Open project</Link></div>
        </>}
      </div>}

      {allowed && !created && <>
        <nav aria-label="Setup steps" className="mt-6">
          <ol className="grid grid-cols-5 gap-2">
            {SETUP_STEPS.map((label, index) => {
              const current = index === step;
              const done = index < reachable && !current;
              return <li key={label}>
                <button type="button" onClick={() => goTo(index)} disabled={busy || (index > reachable && index > step)} aria-current={current ? "step" : undefined} className="w-full text-left disabled:cursor-not-allowed disabled:opacity-50">
                  <span className={"block h-1.5 rounded-full " + (current || done ? "bg-[var(--primary)]" : "bg-[var(--input)]")}/>
                  <span className={"mt-2 flex items-center gap-1 text-xs font-semibold " + (current ? "" : "text-[var(--muted-foreground)]")}>
                    {done ? <Check size={13} className="shrink-0 text-[var(--green)]"/> : <span>{index + 1}.</span>}<span className="hidden truncate sm:inline">{label}</span>
                  </span>
                </button>
              </li>;
            })}
          </ol>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">{`Step ${step + 1} of ${SETUP_STEPS.length}`}</p>
        </nav>

        <div className="mt-5" key={version}>
          {step === 0 && <CompanyStep {...props}/>}
          {step === 1 && <CategoriesStep {...props}/>}
          {step === 2 && <CompetitorsStep {...props} onPending={onPending}/>}
          {step === 3 && <PromptsStep {...props} onPending={onPending}/>}
          {step === 4 && <FinalStep {...props} keys={keys} setKeys={setKeys}/>}
        </div>

        {problems.length > 0 && <div role="alert" className="mt-5 rounded-xl border platform-notice-error px-4 py-3 text-sm">
          <ul className="space-y-1">{problems.slice(0, 8).map((problem) => <li key={problem}>{problem}</li>)}</ul>
          {problems.length > 8 && <p className="mt-1">{`And ${problems.length - 8} more.`}</p>}
        </div>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {step > 0 ? <button type="button" onClick={() => goTo(step - 1)} disabled={busy} className="platform-btn disabled:opacity-40"><ArrowLeft size={15}/> Back</button> : <span/>}
          {step < LAST
            ? <button type="button" onClick={() => goTo(step + 1)} className="platform-btn platform-btn-primary">{step === 2 && !draft.competitors.length ? "Skip for now" : "Continue"} <ArrowRight size={15}/></button>
            : <button type="button" onClick={() => void create()} disabled={busy} className="platform-btn platform-btn-primary disabled:opacity-50"><Check size={15}/> {busy ? "Creating…" : "Create project"}</button>}
        </div>
        <p className="mt-3 text-right text-xs text-[var(--muted-foreground)]">Your progress is kept in this browser until the project is created.</p>
      </>}
    </main>
  </div>;
}
