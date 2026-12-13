"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Square, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { usePlatformLanguage } from "@/components/language-provider";
import { ChatMarkdown } from "@/components/chatbot/chat-markdown";
import { CHAT_TEXT, errorText, failureMessage, readEvents, statusText, type ChatSource } from "@/lib/chatbot-stream";

type Message = { id: number; role: "user" | "assistant"; content: string; sources?: ChatSource[]; unverified?: boolean; error?: boolean };

const HIDDEN_PATHS = new Set(["/", "/login", "/forgot-password", "/update-password"]);
const PROJECT_PATH = /^\/project\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\/|$)/i;
const AVATAR = "/citebot.png";
const ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/chatbot`;

/** CiteBot, the floating help assistant: answers questions about the platform, its numbers and its messages. */
export function ChatWidget() {
  const pathname = usePathname() ?? "";
  const { language } = usePlatformLanguage();
  const text = CHAT_TEXT[language];
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setSignedIn(Boolean(data.session)); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      if (!session) { abortRef.current?.abort(); setMessages([]); setOpen(false); }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, status, open]);

  // On a touch screen, opening the keyboard straight away would hide the conversation.
  useEffect(() => { if (open && !window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus(); }, [open]);
  // On a phone the panel fills the visible area: it follows the visual viewport, which shrinks when the browser's
  // address bar or the keyboard takes space (100vh does not), and the page behind it does not scroll.
  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const phone = window.matchMedia("(max-width: 480px)");
    const viewport = window.visualViewport;
    const previousOverflow = document.body.style.overflow;
    const sync = () => {
      if (!root) return;
      if (phone.matches && viewport) {
        root.style.setProperty("--chat-top", `${Math.round(viewport.offsetTop)}px`);
        root.style.setProperty("--chat-h", `${Math.round(viewport.height)}px`);
      } else {
        root.style.removeProperty("--chat-top");
        root.style.removeProperty("--chat-h");
      }
      document.body.style.overflow = phone.matches ? "hidden" : previousOverflow;
    };
    sync();
    viewport?.addEventListener("resize", sync);
    viewport?.addEventListener("scroll", sync);
    phone.addEventListener("change", sync);
    return () => {
      viewport?.removeEventListener("resize", sync);
      viewport?.removeEventListener("scroll", sync);
      phone.removeEventListener("change", sync);
      root?.style.removeProperty("--chat-top");
      root?.style.removeProperty("--chat-h");
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const projectId = PROJECT_PATH.exec(pathname)?.[1] ?? null;

  const ask = useCallback(async (question: string) => {
    const content = question.trim().slice(0, 1500);
    if (!content || busy) return;
    const history = messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content }));
    const userMessage: Message = { id: nextId.current++, role: "user", content };
    const replyId = nextId.current++;
    setMessages((current) => [...current, userMessage, { id: replyId, role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    setStatus(text.working);
    const controller = new AbortController();
    abortRef.current = controller;
    const patch = (change: Partial<Message>) => setMessages((current) => current.map((m) => (m.id === replyId ? { ...m, ...change } : m)));
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) { patch({ content: text.signedOut, error: true }); return; }
      const response = await fetch(ENDPOINT, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
        body: JSON.stringify({ project_id: projectId, language, path: pathname, messages: [...history, { role: "user", content }].slice(-8) }),
      });
      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => null);
        patch({ content: failureMessage(language, response.status, payload), error: true });
        return;
      }
      let answer = "";
      for await (const event of readEvents(response.body)) {
        if (event.type === "status") setStatus(statusText(language, event.tool));
        else if (event.type === "delta") { answer += event.text; patch({ content: answer }); setStatus(""); }
        else if (event.type === "done") {
          patch({ sources: event.sources, unverified: event.unverified_numbers.length > 0 });
          setRemaining(event.remaining);
        } else if (event.type === "error") {
          const message = errorText(language, event.code, event.message);
          patch({ content: answer ? `${answer}\n\n${message}` : message, error: !answer });
        }
      }
    } catch (error) {
      if ((error as { name?: string })?.name !== "AbortError") patch({ content: text.offline, error: true });
    } finally {
      setBusy(false);
      setStatus("");
      abortRef.current = null;
      // An answer that never started is dropped so the chat does not keep an empty bubble.
      setMessages((current) => current.filter((m) => m.id !== replyId || m.content));
    }
  }, [busy, language, messages, pathname, projectId, text]);

  if (!signedIn || HIDDEN_PATHS.has(pathname)) return null;
  const suggestions = projectId ? text.suggestions.project : text.suggestions.general;

  return <div ref={rootRef} data-no-translate="true" className={open ? "chat-root chat-root-open" : "chat-root"}>
    {open && <section role="dialog" aria-label={text.title} className="chat-panel">
      <header className="chat-header">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image src={AVATAR} alt="" width={40} height={40} className="chat-avatar chat-avatar-lg" priority />
          <div className="min-w-0">
            <h2 className="chat-title">{text.title}</h2>
            <p className="chat-subtitle">{text.subtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && <button type="button" className="chat-icon-btn" onClick={() => { abortRef.current?.abort(); setMessages([]); }} aria-label={text.clear} title={text.clear}><Trash2 size={16} /></button>}
          <button type="button" className="chat-icon-btn" onClick={() => setOpen(false)} aria-label={text.close} title={text.close}><X size={18} /></button>
        </div>
      </header>

      <div ref={listRef} className="chat-messages" aria-live="polite">
        <div className="chat-row">
          <Image src={AVATAR} alt="" width={28} height={28} className="chat-avatar chat-avatar-sm" />
          <div className="chat-bubble chat-bubble-bot"><p className="chat-p">{text.welcome}</p></div>
        </div>
        {messages.length === 0 && <div className="chat-suggestions">
          {suggestions.map((suggestion) => <button key={suggestion} type="button" className="chat-chip" onClick={() => void ask(suggestion)}>{suggestion}</button>)}
        </div>}
        {messages.map((message) => message.role === "user"
          ? <div key={message.id} className="chat-bubble chat-bubble-user">{message.content}</div>
          : <div key={message.id} className="chat-row">
            <Image src={AVATAR} alt="" width={28} height={28} className="chat-avatar chat-avatar-sm" />
            <div className={`chat-bubble chat-bubble-bot${message.error ? " chat-bubble-error" : ""}`}>
              {message.content ? <ChatMarkdown text={message.content} /> : null}
              {message.unverified && <p className="chat-note">{text.unverified}</p>}
              {message.sources && message.sources.length > 0 && <div className="chat-sources">
                <span>{text.learnMore}:</span>
                {message.sources.slice(0, 3).map((source) => <Link key={source.url} href={source.url} className="guide-link" onClick={() => setOpen(false)}>{source.title}</Link>)}
              </div>}
            </div>
          </div>)}
        {busy && status && <div className="chat-status" role="status">{status}</div>}
      </div>

      <form className="chat-form" onSubmit={(event) => { event.preventDefault(); void ask(input); }}>
        <textarea
          ref={inputRef}
          value={input}
          rows={1}
          maxLength={1500}
          placeholder={text.placeholder}
          aria-label={text.placeholder}
          className="chat-input"
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void ask(input); } }}
        />
        {busy
          ? <button type="button" className="chat-send" onClick={() => abortRef.current?.abort()} aria-label={text.stop} title={text.stop}><Square size={16} /></button>
          : <button type="submit" className="chat-send" disabled={!input.trim()} aria-label={text.send} title={text.send}><Send size={16} /></button>}
      </form>
      <p className="chat-footer">{text.disclaimer}{remaining !== null && remaining <= 10 ? ` · ${text.left(remaining)}` : ""}</p>
    </section>}

    {!open && <button type="button" className="chat-fab" onClick={() => setOpen(true)} aria-label={text.open} title={text.open}>
      <Image src={AVATAR} alt="" width={44} height={44} className="chat-avatar" />
    </button>}
  </div>;
}
