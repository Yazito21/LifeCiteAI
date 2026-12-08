"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  Activity, ArrowLeft, BarChart3, BookOpen, LayoutDashboard,
  Settings, ShieldCheck, UsersRound, FlaskConical, MessageSquareText, Trophy, FileText, Swords,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LanguageToggle, ThemeToggle } from "@/components/language-provider";

export type ProjectContext = {
  id: string;
  company_name: string;
  company_description: string | null;
  company_domains: string[];
  company_terms: string[];
  company_logo_url: string | null;
  categories: string[];
};
export type UserRole = "superadmin" | "admin" | "viewer";

const baseNav = [
  ["Dashboard", "", LayoutDashboard],
  ["Analytics", "/analytics", BarChart3],
  ["Citations", "/citations", BookOpen],
  ["Leaderboards", "/competitors", Trophy],
  ["Competitors", "/manage-competitors", Swords],
  ["Prompts", "/prompts", Activity],
  ["Responses", "/responses", MessageSquareText],
  ["Samples", "/samples", FlaskConical],
  ["Reports", "/reports", FileText],
  ["Settings", "/settings", Settings],
] as const;

export function ProjectShell({ children }: { children: React.ReactNode }) {
  const { projectId } = useParams<{ projectId: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const [project, setProject] = useState<ProjectContext | null>(null);
  const [role, setRole] = useState<UserRole>("viewer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  // Pages render only in the browser, as before, and load their data alongside the header.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const navRef = useRef<HTMLElement>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      // The stored session is enough to draw the header; the database checks access on every query.
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) { router.replace("/login"); return; }
      const [{ data: p, error: projectError }, { data: profile }, { data: member }] = await Promise.all([
        supabase.from("projects").select("id,company_name,company_description,company_domains,company_terms,company_logo_url,categories").eq("id", projectId).single(),
        supabase.from("profiles").select("role").eq("id", user.id).single(),
        supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (projectError || !p) {
        // A failed background refresh keeps the header already shown; "no such row" means access has gone.
        if (projectError?.code === "PGRST116" || !loadedRef.current) setError("This project is not available to your account.");
        setLoading(false);
        return;
      }
      loadedRef.current = true;
      setError("");
      setProject(p);
      setRole(profile?.role === "superadmin" ? "superadmin" : (member?.role ?? profile?.role ?? "viewer"));
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [projectId, router, pathname]);

  // Header and tab bar stay pinned. On phones, once the page is scrolled, the secondary rows fold away so the pinned area stays short.
  useEffect(() => {
    const onScroll = () => setScrolled((was) => (was ? window.scrollY > 12 : window.scrollY > 72));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On a phone the tab bar scrolls sideways: bring the current tab into view.
  useEffect(() => {
    const bar = navRef.current;
    const tab = bar?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!bar || !tab) return;
    bar.scrollTo({ left: Math.max(0, tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2), behavior: "auto" });
  }, [pathname, loading]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const main = <main className="project-main mx-auto min-w-0 max-w-[1500px] p-4 sm:p-7 lg:p-8">
    {mounted ? children : <div className="h-72 animate-pulse rounded-2xl bg-[var(--card)]" />}
  </main>;

  if (!loading && (error || !project)) {
    return <main className="min-h-screen bg-[var(--background)] p-6">
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-7 shadow-sm">
        <p className="text-sm text-red-700">{error}</p>
        <Link href="/home" className="platform-btn platform-btn-primary mt-5">Back to projects</Link>
      </div>
    </main>;
  }

  // While the header loads, the page below it is already mounted and fetching.
  if (loading || !project) {
    return <div className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-[1500px] px-4 pt-4 sm:px-7 lg:px-8">
        <div className="h-[82px] animate-pulse rounded-xl bg-[var(--card)]" />
        <div className="mt-2 h-12 animate-pulse rounded-xl bg-[var(--card)]" />
      </div>
      {main}
    </div>;
  }

  const nav = [...baseNav, ...(role !== "viewer" ? [["Accounts", "/accounts", UsersRound] as const] : [])];

  return <div className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
    <div className="sticky top-0 z-40" data-scrolled={scrolled ? "true" : "false"}>
    <header className="platform-shell-chrome relative overflow-hidden border-b border-[var(--border)] bg-[var(--lw-dark-serpent)] text-white shadow-[0_10px_35px_rgba(19,48,32,0.16)]">
      <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.055)_1px,transparent_1px)] [background-size:28px_28px]" />
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--lw-saffaron)]/10 blur-3xl" />
      <div className="relative mx-auto w-full max-w-[1500px] px-4 sm:px-7 lg:px-8">
        <div className="flex min-h-[82px] flex-col items-stretch gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-3.5">
          <div className="min-w-0 sm:flex-1">
            <Link href="/home" className="shell-collapsible mb-1.5 inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-white/60 transition hover:text-white">
              <ArrowLeft size={13} /> All projects
            </Link>
            <div className="flex min-w-0 items-center gap-3">
              <div className="inline-flex h-12 min-w-12 max-w-[55%] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white !bg-white shadow-sm sm:h-14 sm:min-w-14 sm:max-w-[240px]">
                {project.company_logo_url
                  ? <img src={project.company_logo_url} alt="" className="h-full w-auto max-w-full object-contain p-1.5" />
                  : <span className="font-black text-[var(--lw-castleton-green)]">AI</span>}
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold leading-tight tracking-tight line-clamp-2 sm:truncate sm:text-lg">{project.company_name}</h1>
                <div className="mt-0.5 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/50 sm:text-[10px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--lw-saffaron)]" />
                  LifeCiteAI
                </div>
              </div>
            </div>
          </div>
          <div className="shell-collapsible flex flex-wrap items-center gap-2 sm:shrink-0 sm:gap-3">
            <Link href="/user-guide" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"><BookOpen size={13} aria-hidden="true" />User Guide</Link>
            <><LanguageToggle /><ThemeToggle /></>
            <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-white/65 lg:inline-flex">Project Workspace</span>
          </div>
        </div>
      </div>
    </header>

    <div className="platform-shell-chrome w-full border-b border-[var(--border)] bg-[var(--card)] shadow-[0_2px_12px_rgba(19,48,32,0.06)]">
      <nav ref={navRef} className="project-nav-scroll mx-auto flex w-full max-w-[1500px] justify-start gap-1 overflow-x-auto px-2 py-1.5 sm:justify-center sm:px-5 lg:px-8" aria-label="Project navigation">
        {nav.map(([label, segment, Icon]) => {
          const href = `/project/${projectId}${segment}`;
          const active = pathname === href || (segment !== "" && pathname.startsWith(`${href}/`))
            // The technical audit report pages sit under Reports.
            || (segment === "/reports" && pathname.startsWith(`/project/${projectId}/old-reports`));
          return <Link
            key={segment || "dashboard"}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${active ? "project-tab-active bg-[var(--primary)] shadow-sm" : "text-[color:var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[color:var(--foreground)]"}`}
          >
            <Icon size={15} strokeWidth={active ? 2.3 : 1.9} />
            {label}
          </Link>;
        })}
      </nav>
    </div>
    </div>

    {main}
  </div>;
}
