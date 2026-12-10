"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageSquareText, Pencil, Send, Trash2, X, Check, Languages, Loader2, RefreshCw, Maximize2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Note = { id: string; author_id: string; author_name: string; body: string; created_at: string; updated_at: string };
const MAX_LENGTH = 2000;
const REFRESH_MS = 30000;

const MYT = "Asia/Kuala_Lumpur";
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: MYT });
function stamp(iso: string) {
  const time = new Date(iso).toLocaleTimeString("en-US", { timeZone: MYT, hour: "numeric", minute: "2-digit" });
  const day = dayKey(iso);
  const today = dayKey(new Date().toISOString());
  if (day === today) return "Today, " + time;
  const yesterday = dayKey(new Date(Date.now() - 86400000).toISOString());
  if (day === yesterday) return "Yesterday, " + time;
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: MYT, day: "numeric", month: "short", year: "numeric" }) + ", " + time;
}
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
// Notes that contain Chinese characters translate to English; everything else translates to Chinese.
const targetOf = (body: string): "en" | "zh" => (/[\u3400-\u9fff]/.test(body) ? "en" : "zh");
const wasEdited = (note: Note) => Date.parse(note.updated_at) - Date.parse(note.created_at) > 1000;

/** A short running conversation of notes for the project's reports. People edit and delete their own notes. */
export function ReportNotes({ projectId }: { projectId: string }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [me, setMe] = useState<{ id: string; name: string; superadmin: boolean } | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, { body: string; text: string }>>({});
  const [translating, setTranslating] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const editingRef = useRef<string | null>(null);
  editingRef.current = editingId;

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from("report_notes")
      .select("id,author_id,author_name,body,created_at,updated_at").eq("project_id", projectId).order("created_at", { ascending: true }).limit(500);
    if (loadError) { setError("Notes could not be loaded: " + loadError.message); setLoading(false); return; }
    setError("");
    setNotes((data ?? []) as Note[]);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !alive) return;
      const [{ data: profile }] = await Promise.all([supabase.from("profiles").select("full_name,role").eq("id", user.id).maybeSingle()]);
      if (!alive) return;
      const metaName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
      setMe({ id: user.id, name: (profile?.full_name || metaName || user.email?.split("@")[0] || "User").trim().slice(0, 120), superadmin: profile?.role === "superadmin" });
    })();
    void load();
    const timer = window.setInterval(() => { if (!editingRef.current) void load(); }, REFRESH_MS);
    return () => { alive = false; window.clearInterval(timer); };
  }, [load]);

  // New notes scroll into view, unless the reader has scrolled up to read older ones.
  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [notes]);

  async function send() {
    const body = draft.trim();
    if (!body || !me || sending) return;
    setSending(true); setError("");
    const { data, error: insertError } = await supabase.from("report_notes")
      .insert({ project_id: projectId, author_id: me.id, author_name: me.name, body })
      .select("id,author_id,author_name,body,created_at,updated_at").single();
    setSending(false);
    if (insertError || !data) { setError("The note could not be saved: " + (insertError?.message ?? "no response")); return; }
    stickToBottom.current = true;
    setNotes((current) => [...current, data as Note]);
    setDraft("");
  }

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !editingRef.current) setExpanded(false); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stickToBottom.current = true;
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [expanded]);

  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [expanded]);

  async function translate(note: Note) {
    if (translations[note.id]?.body === note.body) { setTranslations((c) => { const n = { ...c }; delete n[note.id]; return n; }); return; }
    setTranslating(note.id); setError("");
    const { data, error: fnError } = await supabase.functions.invoke("translate-note", { body: { note_id: note.id, target: targetOf(note.body) } });
    setTranslating(null);
    let message = "";
    if (fnError) {
      message = fnError.message;
      const response = (fnError as { context?: Response }).context;
      if (response && typeof response.json === "function") { try { message = (await response.json())?.message || message; } catch { /* keep the generic message */ } }
    } else if (!data?.translation) message = "The translation was empty. Try again.";
    if (message) { setError("Translation failed: " + message); return; }
    setTranslations((c) => ({ ...c, [note.id]: { body: note.body, text: String(data.translation) } }));
  }

  async function saveEdit(note: Note) {
    const body = editText.trim();
    if (!body) { setError("A note cannot be empty. Delete it instead."); return; }
    if (body === note.body) { setEditingId(null); return; }
    const { data, error: updateError } = await supabase.from("report_notes").update({ body }).eq("id", note.id)
      .select("id,author_id,author_name,body,created_at,updated_at").single();
    if (updateError || !data) { setError("The note could not be updated: " + (updateError?.message ?? "no response")); return; }
    setError("");
    setNotes((current) => current.map((item) => (item.id === note.id ? (data as Note) : item)));
    setEditingId(null);
  }

  async function remove(note: Note) {
    const { error: deleteError } = await supabase.from("report_notes").delete().eq("id", note.id);
    if (deleteError) { setError("The note could not be deleted: " + deleteError.message); return; }
    setError("");
    setNotes((current) => current.filter((item) => item.id !== note.id));
    setDeletingId(null);
  }

  return <>
    {expanded && <><div className="report-notes-backdrop" onClick={() => setExpanded(false)} aria-hidden="true" /><div className="report-notes-placeholder" aria-hidden="true" /></>}
    <section className={"report-notes" + (expanded ? " is-expanded" : "")} aria-labelledby="report-notes-title" role={expanded ? "dialog" : undefined} aria-modal={expanded ? true : undefined}>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2"><MessageSquareText size={17} className="text-[var(--primary)]" aria-hidden="true" /><h3 id="report-notes-title" className="font-semibold">Report Notes</h3><span className="template-badge template-badge-ready">Shared</span></div>
        <p className="mt-1 text-xs text-[var(--muted-foreground)]">Leave notes about this project’s reports. Notes are deleted automatically after 7 days.</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" className="report-notes-tool" onClick={() => void refresh()} disabled={refreshing} aria-label="Refresh notes" title="Refresh notes"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /></button>
        <button type="button" className="report-notes-tool report-notes-expand" onClick={() => setExpanded((v) => !v)} aria-label={expanded ? "Close expanded notes" : "Expand notes"} title={expanded ? "Close" : "Expand"}>{expanded ? <X size={16} /> : <Maximize2 size={15} />}</button>
      </div>
    </div>

    <div ref={listRef} className="report-notes-list" role="log" aria-live="polite" aria-label="Report notes"
      onScroll={(e) => { const el = e.currentTarget; stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>
      {loading ? <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">Loading notes…</p>
        : !notes.length ? <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">No notes yet. Write the first one below.</p>
        : notes.map((note) => {
          const mine = me?.id === note.author_id;
          const editing = editingId === note.id;
          return <div key={note.id} className={"report-note " + (mine ? "is-mine" : "")}>
            <span className="report-note-avatar" aria-hidden="true">{initials(note.author_name)}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-semibold">{note.author_name}</span>
                <span className="text-[11px] text-[var(--muted-foreground)]">{stamp(note.created_at)}{wasEdited(note) ? " · edited" : ""}</span>
              </div>
              {editing ? <div className="mt-1">
                <label className="sr-only" htmlFor={"edit-" + note.id}>Edit note</label>
                <textarea id={"edit-" + note.id} className="platform-input w-full resize-y text-sm" rows={3} maxLength={MAX_LENGTH} value={editText} autoFocus onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setEditingId(null); if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void saveEdit(note); }} />
                <div className="mt-1.5 flex gap-2">
                  <button type="button" className="platform-btn platform-btn-primary !min-h-0 !px-3 !py-1.5 text-xs" onClick={() => void saveEdit(note)}><Check size={13} /> Save</button>
                  <button type="button" className="platform-btn !min-h-0 !px-3 !py-1.5 text-xs" onClick={() => setEditingId(null)}><X size={13} /> Cancel</button>
                </div>
              </div> : <p className="report-note-body">{note.body}</p>}
              {!editing && translations[note.id]?.body === note.body && <p className="report-note-body report-note-translation" lang={targetOf(note.body) === "zh" ? "zh-CN" : "en"}>{translations[note.id].text}</p>}
              {!editing && <div className="report-note-actions">
                <button type="button" onClick={() => void translate(note)} disabled={translating === note.id}>
                  {translating === note.id ? <Loader2 size={12} className="animate-spin" /> : <Languages size={12} />}
                  {translating === note.id ? "Translating…" : translations[note.id]?.body === note.body ? "Hide translation" : targetOf(note.body) === "zh" ? "翻译成中文" : "Translate to English"}
                </button>
              </div>}
              {!editing && (mine || me?.superadmin) && (deletingId === note.id
                ? <div className="mt-1 flex flex-wrap items-center gap-2 text-xs"><span className="text-[var(--muted-foreground)]">Delete this note?</span>
                  <button type="button" className="font-semibold text-red-700 hover:underline" onClick={() => void remove(note)}>Delete</button>
                  <button type="button" className="font-semibold hover:underline" onClick={() => setDeletingId(null)}>Keep</button></div>
                : <div className="report-note-actions">
                  {mine && <button type="button" onClick={() => { setEditingId(note.id); setEditText(note.body); setDeletingId(null); }} aria-label="Edit note"><Pencil size={12} /> Edit</button>}
                  <button type="button" onClick={() => { setDeletingId(note.id); setEditingId(null); }} aria-label="Delete note"><Trash2 size={12} /> Delete</button>
                </div>)}
            </div>
          </div>;
        })}
    </div>

    {error && <div role="alert" className="sample-error mt-2 rounded-lg px-3 py-2 text-xs">{error}</div>}
    <form className="report-notes-form" onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <label className="sr-only" htmlFor="report-note-input">Write a note</label>
      <textarea id="report-note-input" rows={1} maxLength={MAX_LENGTH} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a note…"
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
      <button type="submit" disabled={!draft.trim() || sending || !me} aria-label="Send note" className="report-notes-send"><Send size={15} /></button>
    </form>
  </section>
  </>;
}
