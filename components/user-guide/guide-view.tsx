"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { LanguageToggle, ThemeToggle } from "@/components/language-provider";
import { useScrolled } from "@/components/use-scrolled";
import { guidePages, pageBySlug } from "@/lib/user-guide";
import { Blocks, useText } from "./blocks";

/** The guide is only for signed-in users: nothing is rendered until a session is confirmed, otherwise the visitor is sent to /login. */
export function GuideView({ slug }: { slug: string }) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active) return;
      if (user) setSignedIn(true);
      else router.replace("/login");
    });
    return () => { active = false; };
  }, [router]);

  if (!signedIn) return <div className="min-h-screen bg-[var(--background)]" aria-busy="true" />;
  return <GuideContent slug={slug} />;
}

function GuideContent({ slug }: { slug: string }) {
  const text = useText();
  const scrolled = useScrolled();
  const index = guidePages.findIndex((page) => page.slug === slug);
  const page = guidePages[index];
  if (!page) return null;
  const previous = index > 0 ? guidePages[index - 1] : null;
  const next = index < guidePages.length - 1 ? guidePages[index + 1] : null;
  const sections = page.blocks.flatMap((block) => block.t === "h2" ? [{ id: block.id, text: block.text }] : []);
  const href = (target: { slug: string }) => target.slug ? "/user-guide/" + target.slug : "/user-guide";
  const bottomNavRef = useRef<HTMLUListElement>(null);
  // The bottom chapter list opens with the current chapter in view.
  useEffect(() => {
    const list = bottomNavRef.current;
    const active = list?.querySelector<HTMLElement>(".is-active");
    if (list && active) list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
  }, [slug]);

  return <div className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]" data-no-translate="true">
    <div className="sticky top-0 z-40" data-scrolled={scrolled ? "true" : "false"}>
    <header className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--lw-dark-serpent)] text-white shadow-[0_10px_35px_rgba(19,48,32,0.16)]">
      <div className="shell-header-row relative mx-auto flex min-h-[82px] w-full max-w-[1500px] flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-7 lg:px-8">
        <Link href="/user-guide" className="flex min-w-0 items-center gap-3" aria-label="LifeCiteAI user guide">
          <img src="/lifeciteai-logo.webp" alt="LifeCiteAI" className="h-11 w-auto max-w-none shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)] sm:h-12" />
        </Link>
        <div className="shell-collapsible shell-controls">
          <Link href="/home" className="shell-pill"><ArrowLeft size={13} aria-hidden="true" />{text({ en: "Back to Platform", zh: "返回平台" })}</Link>
          <><LanguageToggle /><ThemeToggle /></>
        </div>
      </div>
    </header>
    </div>

    <div className="mx-auto grid w-full max-w-[1500px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-7 sm:gap-8 sm:py-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:px-8 lg:py-10">
      <nav aria-label={text({ en: "User guide pages", zh: "用户指南目录" })} className="lg:sticky lg:top-[104px] lg:self-start">
        <p className="guide-nav-label">{text({ en: "Guide contents", zh: "指南目录" })}</p>
        <ul className="guide-nav">
          {guidePages.map((item) => {
            const active = item.slug === slug;
            return <li key={item.slug || "overview"}>
              <Link href={href(item)} aria-current={active ? "page" : undefined} className={"guide-nav-item" + (active ? " is-active" : "")}>{text(item.title)}</Link>
              {active && sections.length > 0 && <ul className="guide-nav-sections">{sections.map((section) => <li key={section.id}><a href={"#" + section.id}>{text(section.text)}</a></li>)}</ul>}
            </li>;
          })}
        </ul>
      </nav>

      <main className="min-w-0">
        <article className="guide-article" data-no-translate="true">
          <p className="page-eyebrow">{text({ en: "User Guide", zh: "用户指南" })}<span className="guide-read-time"><Clock size={12} aria-hidden="true" />{page.minutes} {text({ en: "min read", zh: "分钟阅读" })}</span></p>
          <h1 className="page-title">{text(page.title)}</h1>
          <p className="guide-lead">{text(page.summary)}</p>
          <Blocks blocks={page.blocks} />
        </article>

        <div className="guide-pager">
          {previous ? <Link href={href(previous)} className="guide-pager-link"><span><ArrowLeft size={14} aria-hidden="true" />{text({ en: "Previous", zh: "上一页" })}</span>{text(previous.title)}</Link> : <span />}
          {next ? <Link href={href(next)} className="guide-pager-link guide-pager-next"><span>{text({ en: "Next", zh: "下一页" })}<ArrowRight size={14} aria-hidden="true" /></span>{text(next.title)}</Link> : <span />}
        </div>

        <nav aria-label={text({ en: "User guide pages (bottom)", zh: "用户指南目录（底部）" })} className="guide-nav-bottom">
          <p className="guide-nav-label">{text({ en: "Guide contents", zh: "指南目录" })}</p>
          <ul className="guide-nav" ref={bottomNavRef}>
            {guidePages.map((item) => <li key={item.slug || "overview"}>
              <Link href={href(item)} aria-current={item.slug === slug ? "page" : undefined} className={"guide-nav-item" + (item.slug === slug ? " is-active" : "")}>{text(item.title)}</Link>
            </li>)}
          </ul>
        </nav>
      </main>
    </div>
  </div>;
}

export { pageBySlug };
