"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Lang, Param, Question, Status } from "@/lib/types";
import { redact, restore } from "@/lib/redact";
import { SAMPLES } from "@/lib/samples";
import { LABELS, PARAMS } from "@/lib/rubric";
import { clientMessage, questionText } from "@/lib/questions";
import { briefFields, briefText, paramState, PROPOSED_EXTRAS } from "@/lib/brief";
import { REPLY_MARKER } from "@/lib/reply";

const MAX = 4000;
// Toggle order: Roman script first (how most clients type), then Tamil and Hindi script.
const LANG_NAMES: Record<Lang, string> = { en: "English", ta: "Tanglish", hi: "Hinglish", mr: "Marathi", tamil: "தமிழ்", hindi: "हिन्दी" };

type View = "input" | "result";
interface ParsedAnswer { label: string; value: string; param?: Param }
interface Field { value: string; base: string; edited: boolean; stale: boolean }
interface RunOpts { sampleId?: string; rawAfter: string; prev?: { readiness: number; scores: Record<Param, number> } }

// base64url JSON, used for links. Links put the payload after "#", which browsers never send to a server.
function b64(obj: unknown) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64<T>(s: string): T | null {
  try {
    const t = s.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(t + "=".repeat((4 - (t.length % 4)) % 4))))) as T;
  } catch { return null; }
}

function decodeReply(token: string): ParsedAnswer[] | null {
  const j = unb64<{ a?: { p?: string; v?: string }[] }>(token);
  if (!j || !Array.isArray(j.a)) return null;
  return j.a
    .filter((x) => PARAMS.includes(x.p as Param) && typeof x.v === "string" && x.v.trim())
    .map((x) => ({ param: x.p as Param, label: LABELS[x.p as Param], value: x.v!.trim() }));
}

// Accepts a pasted reply link (/app#reply=... or ?reply=...) or the numbered text from the client page.
function parseClientReply(input: string): { answers: ParsedAnswer[]; text: string } {
  const trimmed = input.trim();
  if (!trimmed) return { answers: [], text: "" };
  const link = trimmed.match(/[?#&]reply=([A-Za-z0-9_-]+)/);
  if (link) {
    const decoded = decodeReply(link[1]);
    if (decoded?.length) return { answers: decoded, text: decoded.map((d, i) => `${i + 1}. ${d.label}: ${d.value}`).join("\n") };
  }
  const answers: ParsedAnswer[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:\d+[.)]\s*)?([^:]{2,40}):\s*(.+)$/);
    if (m && m[2].trim() && m[2].trim() !== "(no answer)") {
      answers.push({ label: m[1].trim(), value: m[2].trim(), param: PARAMS.find((p) => LABELS[p].toLowerCase() === m[1].trim().toLowerCase()) });
    }
  }
  return { answers, text: trimmed };
}

const STATUS_TEXT: Record<Status, { icon: string; label: string }> = {
  confirmed: { icon: "✓", label: "Confirmed" },
  unclear: { icon: "?", label: "Unclear" },
  missing: { icon: "○", label: "Missing" },
};

function StatusChip({ status, deferred }: { status: Status; deferred?: boolean }) {
  const t = STATUS_TEXT[status];
  return (
    <span className={`chip chip-${status}`}>
      <span aria-hidden>{t.icon}</span>
      {t.label}{deferred ? " · left for later" : ""}
    </span>
  );
}

function Dots({ score, dark }: { score: number; dark?: boolean }) {
  const fill = score >= 2 ? "bg-[rgb(var(--c-ok))]" : score === 1 ? "bg-[rgb(var(--c-warn))]" : "";
  const fillDark = score >= 2 ? "bg-[#7FC79A]" : score === 1 ? "bg-flame" : "";
  return (
    <span role="img" aria-label={`Score ${score} of 3`} className="flex gap-1 shrink-0">
      {[1, 2, 3].map((n) => (
        <span key={n} className={`w-4 h-2 rounded-full ${score >= n ? (dark ? fillDark : fill) : dark ? "bg-white/15" : "bg-line"}`} />
      ))}
    </span>
  );
}

const rowsFor = (s: string, min = 2) => Math.max(min, s.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 70)), 0));

export default function Tool() {
  const [view, setView] = useState<View>("input");
  const [raw, setRaw] = useState("");
  const [sampleId, setSampleId] = useState<string | undefined>();
  const [names, setNames] = useState<string[]>([]);
  const [nameDraft, setNameDraft] = useState("");
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [a, setA] = useState<Analysis | null>(null);
  const [analysedRaw, setAnalysedRaw] = useState("");
  const [prev, setPrev] = useState<RunOpts["prev"]>();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [lastRun, setLastRun] = useState<{ text: string; opts: RunOpts } | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [picked, setPicked] = useState<Partial<Record<Param, boolean>>>({});
  const [msgDraft, setMsgDraft] = useState<string | null>(null);
  const [sender, setSender] = useState("");
  const [reply, setReply] = useState("");
  const [applied, setApplied] = useState<ParsedAnswer[][]>([]);
  const [inbox, setInbox] = useState<ParsedAnswer[] | null>(null);
  const [showAI, setShowAI] = useState(false);
  const [openWord, setOpenWord] = useState<{ word: string; readings: string[] } | null>(null);
  const [activeParam, setActiveParam] = useState<Param | null>(null);
  const [fields, setFields] = useState<Record<Param, Field> | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState("");
  const [canShare, setCanShare] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // Privacy check runs locally, live, before anything is sent.
  const red = useMemo(() => (raw.trim() ? redact(raw.slice(0, MAX), names) : null), [raw, names]);
  const map = red?.map ?? {};
  const shown = (s: string) => (showAI ? s : restore(s, map));
  const real = (s: string) => restore(s, map);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    const token = new URLSearchParams(window.location.hash.slice(1)).get("reply") ?? new URLSearchParams(window.location.search).get("reply");
    if (token) {
      const decoded = decodeReply(token);
      if (decoded?.length) {
        setInbox(decoded);
        setReply(decoded.map((d, i) => `${i + 1}. ${d.label}: ${d.value}`).join("\n"));
      }
    }
  }, []);

  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; } // no jump on first load
    top.current?.scrollIntoView({ block: "start" });
  }, [view]);

  // New analysis: rebuild brief fields, but keep anything the user edited.
  useEffect(() => {
    if (!a) return;
    const gen = briefFields(a);
    setFields((old) => {
      const next = {} as Record<Param, Field>;
      for (const p of PARAMS) {
        const base = real(gen[p]);
        const o = old?.[p];
        next[p] = o?.edited ? { ...o, base, stale: o.base !== base } : { value: base, base, edited: false, stale: false };
      }
      return next;
    });
    setPicked(Object.fromEntries(a.questions.map((q) => [q.param, q.kind === "must"])));
    setMsgDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a]);

  const say = (s: string) => { setToast(s); setTimeout(() => setToast(""), 2000); };
  const copy = async (s: string, done: string) => {
    try { await navigator.clipboard.writeText(s); say(done); }
    catch { say("Copy failed. Select the text and copy it by hand."); }
  };

  async function run(text: string, opts: RunOpts) {
    setLoading(true);
    setErr("");
    setLastRun({ text, opts });
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, MAX), sampleId: opts.sampleId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The analysis failed. Please try again.");
      setRaw(opts.rawAfter);
      setAnalysedRaw(opts.rawAfter);
      setPrev(opts.prev);
      setA(data as Analysis);
      setOpenWord(null);
      setView("result");
      return true;
    } catch (e) {
      setErr(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Could not reach the server. Check your connection and try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }

  function analyse() {
    if (raw.trim().length < 3 || !red) { setErr("Please paste at least 3 characters of a client request."); return; }
    run(red.redacted, { sampleId, rawAfter: raw });
  }

  function runSample(id: string) {
    const s = SAMPLES.find((x) => x.id === id)!;
    setSampleId(s.id); setNames([]); setApplied([]); setFields(null);
    run(redact(s.text).redacted, { sampleId: s.id, rawAfter: s.text });
  }

  function addName() {
    const n = nameDraft.trim();
    if (n && !names.includes(n)) setNames([...names, n]);
    setNameDraft("");
    setShowPrivacy(true);
  }

  function startOver() {
    setView("input"); setA(null); setPrev(undefined); setRaw(""); setSampleId(undefined); setErr("");
    setApplied([]); setFields(null); setTicks({}); setReply(""); setShowAI(false); setAnalysedRaw("");
  }

  const parsedReply = useMemo(() => parseClientReply(reply), [reply]);

  async function applyReply() {
    if (!a || !parsedReply.text) return;
    const combined = `${raw}\n\n${REPLY_MARKER}\n${parsedReply.text}`;
    const ok = await run(redact(combined.slice(0, MAX), names).redacted, { rawAfter: combined, prev: { readiness: a.readiness, scores: a.scores } });
    if (ok) {
      setApplied((x) => [...x, parsedReply.answers.length ? parsedReply.answers : [{ label: "Client note", value: parsedReply.text }]]);
      setReply(""); setInbox(null); setSampleId(undefined);
      say("Client reply applied and scored again");
    }
  }

  // Marked-up request: verified quotes first, then vague words not already covered.
  const segments = useMemo(() => {
    if (!a) return [];
    type R = { start: number; end: number; kind: Status; param?: Param; readings?: string[] };
    const ranges: R[] = [];
    const taken = (s: number, e: number) => ranges.some((r) => s < r.end && e > r.start);
    for (const it of a.items) {
      if (it.quote && it.start !== undefined && it.end !== undefined && !taken(it.start, it.end)) {
        const v = a.vague.find((h) => h.start < it.end! && h.end > it.start!);
        ranges.push({ start: it.start, end: it.end, kind: it.status, param: it.param, readings: v?.readings });
      }
    }
    for (const h of a.vague) if (!taken(h.start, h.end)) ranges.push({ start: h.start, end: h.end, kind: "unclear", readings: h.readings });
    ranges.sort((x, y) => x.start - y.start);
    const out: { text: string; r?: R }[] = [];
    let p = 0;
    for (const r of ranges) {
      if (r.start < p) continue;
      if (r.start > p) out.push({ text: a.text.slice(p, r.start) });
      out.push({ text: a.text.slice(r.start, r.end), r });
      p = r.end;
    }
    if (p < a.text.length) out.push({ text: a.text.slice(p) });
    return out;
  }, [a]);

  const chosen: Question[] = a ? a.questions.filter((q) => picked[q.param]) : [];
  const autoMessage = a ? real(clientMessage(chosen, lang)) : "";
  const message = msgDraft ?? autoMessage;
  const mustCount = a ? a.questions.filter((q) => q.kind === "must").length : 0;

  const tapUrl = () => {
    if (!a || typeof window === "undefined") return "";
    const q = chosen.map((x) => ({ p: x.param, u: x.unclearQuote ? real(x.unclearQuote) : undefined }));
    return `${window.location.origin}/answer#d=${b64({ l: lang, q, n: sender.trim() || undefined })}`;
  };

  const checklist = a ? [
    ...a.checklist.map((c) => ({ key: `c:${c}`, label: real(c), confirmed: true })),
    ...PROPOSED_EXTRAS.map((e) => ({ key: `p:${e}`, label: e, confirmed: false })),
  ] : [];

  const fullBrief = a && fields ? briefText({
    projectType: a.projectType,
    readiness: a.readiness,
    fields: Object.fromEntries(PARAMS.map((p) => [p, fields[p].value])) as Record<Param, string>,
    checklist: checklist.map((c) => ({ label: c.label, confirmed: c.confirmed, ticked: !!ticks[c.key] })),
    openQuestions: a.questions.map((q) => real(questionText(q, "en"))),
  }) : "";

  const download = () => {
    const u = URL.createObjectURL(new Blob([fullBrief], { type: "text/plain;charset=utf-8" }));
    const l = document.createElement("a");
    l.href = u; l.download = "briefready-draft.txt"; l.click();
    URL.revokeObjectURL(u);
    say("Brief downloaded");
  };

  const focusParam = (p: Param) => {
    setActiveParam(p);
    document.getElementById(`row-${p}`)?.scrollIntoView({ block: "center" });
  };

  const sourceLabel = a ? (a.engine === "model" ? "Model" : a.engine === "sample" ? "Sample" : "Local rules") : "";
  const changed = raw !== analysedRaw;

  return (
    <div ref={top} className="scroll-mt-24">
      <div aria-live="polite" role="status" className="sr-only">{toast}</div>
      {toast && (
        <div aria-hidden className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] shadow-lg">{toast}</div>
      )}

      {err && (
        <div role="alert" className="mb-6 rounded-xl border border-missing/40 bg-white px-4 py-3 text-[15px] text-missing flex flex-wrap items-center justify-between gap-3">
          <span>{err}</span>
          <span className="flex gap-2">
            {lastRun && <button type="button" className="btn-ghost !min-h-[40px]" onClick={() => run(lastRun.text, lastRun.opts)} disabled={loading}>Try again</button>}
            <button type="button" className="btn-link !text-missing" onClick={() => setErr("")}>Dismiss</button>
          </span>
        </div>
      )}

      {/* ---------- INPUT ---------- */}
      {view === "input" && (
        <div className="max-w-3xl mx-auto space-y-5 reveal">
          {inbox && (
            <div className="rounded-2xl border border-accent/40 bg-tint p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="eyebrow">Client answers received</p>
                <button type="button" className="btn-link" onClick={() => setInbox(null)}>Dismiss</button>
              </div>
              <ul className="grid sm:grid-cols-2 gap-2 mb-3">
                {inbox.map((item, i) => (
                  <li key={i} className="rounded-xl bg-white border border-line px-3.5 py-2.5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{item.label}</p>
                    <p className="text-[15px] font-medium mt-0.5">{item.value}</p>
                  </li>
                ))}
              </ul>
              <p className="text-[14px] text-muted">Nothing is stored, so the original request is not saved with these answers. Paste the original request below and analyse it; the answers will be waiting in the &ldquo;Client replied?&rdquo; box.</p>
            </div>
          )}

          <div className="card-light p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label htmlFor="req" className="text-[16px] font-semibold">Paste the client&apos;s message</label>
              <span className={`font-mono text-[12px] ${raw.length > MAX ? "text-missing font-medium" : "text-muted"}`}>{raw.length.toLocaleString()} / 4,000</span>
            </div>
            <textarea
              id="req"
              value={raw}
              onChange={(e) => { setRaw(e.target.value); setSampleId(undefined); if (err) setErr(""); }}
              onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") analyse(); }}
              rows={7}
              aria-describedby="req-help"
              placeholder="For example: Build a modern website quickly."
              className="field resize-y"
            />
            <p id="req-help" className="text-[13px] text-muted mt-2">WhatsApp, email or chat. English, Tamil, Hindi, Tanglish, Hinglish or Marathi in English letters.</p>
            {raw.length > MAX && <p className="mt-2 text-[14px] text-missing">Only the first 4,000 characters will be analysed.</p>}

            {/* Privacy check, before anything is sent */}
            <div className="mt-4 rounded-xl border border-line bg-cream p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px]">
                  <span className="font-semibold">Privacy check: </span>
                  {!red ? "phones, emails, links and names are hidden in your browser before sending."
                    : red.hits.length === 0 ? "nothing to hide was found."
                    : `${red.hits.length} item${red.hits.length === 1 ? "" : "s"} will be hidden before sending.`}
                </p>
                {red && (
                  <button type="button" className="btn-link" aria-expanded={showPrivacy} aria-controls="privacy-preview" onClick={() => setShowPrivacy(!showPrivacy)}>
                    {showPrivacy ? "Hide preview" : "See exactly what is sent"}
                  </button>
                )}
              </div>
              {red && showPrivacy && (
                <div id="privacy-preview" className="mt-3 space-y-3">
                  <p className="whitespace-pre-wrap text-[15px] leading-[1.9] rounded-lg bg-white border border-line p-3">
                    {red.redacted.split(/(\[(?:PERSON|COMPANY|PHONE|EMAIL|LINK)_\d+\])/g).map((part, i) =>
                      /^\[/.test(part) ? <span key={i} className="mark-ph" title={map[part]}>{part}</span> : <span key={i}>{part}</span>)}
                  </p>
                  {red.hits.length > 0 && (
                    <ul className="flex flex-wrap gap-2 text-[13px]">
                      {red.hits.map((h) => <li key={h.placeholder} className="pill gap-2"><span className="font-mono text-muted">{h.placeholder}</span>{h.original}</li>)}
                    </ul>
                  )}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <label htmlFor="hide" className="sr-only">Name or word to hide</label>
                <input id="hide" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addName()}
                  placeholder="Add a name, brand or place to hide" className="field !py-2 sm:max-w-xs" />
                <button type="button" className="btn-ghost" onClick={addName} disabled={!nameDraft.trim()}>Hide it</button>
              </div>
              {names.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2" aria-label="Words you chose to hide">
                  {names.map((n) => (
                    <li key={n}><button type="button" className="pill gap-2 min-h-[36px] hover:border-ink" onClick={() => setNames(names.filter((x) => x !== n))} aria-label={`Stop hiding ${n}`}>{n} <span aria-hidden>×</span></button></li>
                  ))}
                </ul>
              )}
              <p className="text-[13px] text-muted mt-2">Names are found by pattern and can be missed, especially names without &ldquo;Hi&rdquo; or &ldquo;I&apos;m&rdquo; before them. Check the preview.</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {a && !changed ? <button type="button" className="btn-link" onClick={() => setView("result")}>← Back to results</button> : <span className="hidden sm:inline text-[13px] text-muted">Ctrl + Enter to analyse</span>}
              <button type="button" className="btn w-full sm:w-auto" disabled={raw.trim().length < 3 || loading} onClick={analyse} aria-busy={loading}>
                {loading ? "Analysing…" : <>Analyse request <span aria-hidden>→</span></>}
              </button>
            </div>
          </div>

          <div>
            <p className="text-[14px] text-muted mb-2">No message to hand? Try one. Each runs straight away.</p>
            <ul className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => runSample(s.id)} disabled={loading} className="pill min-h-[44px] gap-2 hover:border-ink disabled:opacity-50 text-[14px]">
                    <span>{s.label}</span><span className="font-mono text-[11px] text-muted">{s.lang}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ---------- RESULT ---------- */}
      {view === "result" && a && fields && (
        <div className="reveal pb-24 lg:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div className="flex flex-wrap items-center gap-1">
              <button type="button" className="btn-link" onClick={() => setView("input")}>← Edit request</button>
              <button type="button" className="btn-link" onClick={startOver}>New request</button>
            </div>
            <span className="pill font-mono text-[12px]" title={a.engine === "model" ? `Model: ${a.model ?? "configured model"}` : undefined}>
              Source: {sourceLabel}{a.engine === "model" && a.model ? ` · ${a.model}` : ""}
            </span>
          </div>

          {a.modelFailed && (
            <p className="mb-4 rounded-xl border border-line bg-white px-4 py-3 text-[14px]">The AI model could not be reached or gave an unusable answer, so the built-in rules were used. Results may be less complete; quotes are still verified.</p>
          )}

          {prev && (
            <div className="mb-5 rounded-xl border border-accent/40 bg-tint px-5 py-3.5 text-[15px]">
              <span className="font-semibold">Client reply applied.</span> Readiness went from <span className="font-mono font-semibold">{prev.readiness}%</span> to <span className="font-mono font-semibold">{a.readiness}%</span>.
              {" "}Changed points are marked below.
            </div>
          )}

          <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 items-start">
            {/* Left: score and the original message, side by side with the review */}
            <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-auto lg:pb-2">
              <div className="card-dark p-5 sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-white/70">Readiness</p>
                    <p className="text-[56px] sm:text-[64px] leading-none font-semibold tracking-[-0.04em] mt-1">{a.readiness}<span className="text-[28px] text-white/60">%</span></p>
                  </div>
                  <p className="text-[14px] text-white/85 max-w-[13rem] text-right">
                    {a.readiness < 40 ? "Not ready to quote. Ask the must-haves first." : a.readiness < 75 ? "Getting there. A few answers will settle it." : "Clear enough to quote and start."}
                  </p>
                </div>
                <div className="h-2 rounded-full bg-white/15 mt-4 overflow-hidden" aria-hidden><div className="h-full bg-flame transition-all" style={{ width: `${a.readiness}%` }} /></div>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-5">
                  {PARAMS.map((p) => (
                    <li key={p}>
                      <button type="button" onClick={() => focusParam(p)} className="on-dark w-full flex items-center justify-between gap-3 min-h-[36px] text-[14px] text-white/90 hover:text-white">
                        <span>{LABELS[p]}</span><Dots score={a.scores[p]} dark />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="font-mono text-[11px] text-white/60 mt-3">Scored 0 to 3 by fixed rules. The AI only supplies quotes.</p>
              </div>

              <section className="card-light p-5" aria-labelledby="orig-h">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 id="orig-h" className="text-[16px] font-semibold">The client&apos;s message</h2>
                  <button type="button" className="btn-link !min-h-[36px] text-[13px]" aria-pressed={showAI} onClick={() => setShowAI(!showAI)}>
                    {showAI ? "Show real names" : "Show what the AI saw"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3" aria-label="Legend">
                  <StatusChip status="confirmed" /><StatusChip status="unclear" /><StatusChip status="missing" deferred />
                </div>
                <p className="whitespace-pre-wrap text-[16px] leading-[1.9] rounded-xl bg-white border border-line p-4">
                  {segments.map((s, i) => {
                    if (!s.r) return <span key={i}>{shown(s.text)}</span>;
                    const active = activeParam && s.r.param === activeParam ? " mark-active" : "";
                    const label = s.r.kind === "confirmed" ? "Confirmed" : s.r.kind === "unclear" ? "Unclear" : "Left for later";
                    if (s.r.kind === "unclear" && s.r.readings) {
                      const word = shown(s.text);
                      return (
                        <button key={i} type="button" className={`mark-unclear${active}`} aria-expanded={openWord?.word === word}
                          aria-label={`${word}, unclear. Show possible meanings`} onClick={() => setOpenWord(openWord?.word === word ? null : { word, readings: s.r!.readings! })}>
                          {word}
                        </button>
                      );
                    }
                    return <span key={i} className={`mark-${s.r.kind}${active}`} title={label}><span className="sr-only">{label}: </span>{shown(s.text)}</span>;
                  })}
                </p>
                <div aria-live="polite">
                  {openWord ? (
                    <div className="mt-3 rounded-xl border border-line bg-white p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-[15px] font-semibold">&ldquo;{openWord.word}&rdquo; could mean</p>
                        <button type="button" className="btn-link !min-h-[36px] text-[13px]" onClick={() => setOpenWord(null)}>Close</button>
                      </div>
                      <ul className="space-y-1.5 text-[15px] list-disc pl-5">{openWord.readings.map((r) => <li key={r}>{r}</li>)}</ul>
                      <p className="text-[13px] text-muted mt-2">Common readings, not facts. Ask which one the client meant.</p>
                    </div>
                  ) : a.vague.length > 0 ? (
                    <p className="mt-3 text-[13px] text-muted">Tap a <span className="mark-unclear">dotted</span> word to see what it could mean.</p>
                  ) : null}
                </div>
                <p className="mt-3 pt-3 border-t border-line font-mono text-[12px] text-muted">
                  {a.quotesVerified} of {a.quotesChecked} quotes found word for word in the message
                  {a.quotesChecked > a.quotesVerified && <span className="text-missing"> · {a.quotesChecked - a.quotesVerified} invented quote(s) dropped</span>}
                </p>
                {showAI && (
                  <details className="mt-3 text-[13px]">
                    <summary className="cursor-pointer btn-link !min-h-[36px]">Evidence the analysis used (JSON)</summary>
                    <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-ink text-white/90 p-3 font-mono text-[12px] whitespace-pre-wrap">
                      {JSON.stringify(a.items.map(({ param, status, quote }) => ({ param, status, quote })), null, 2)}
                    </pre>
                  </details>
                )}
              </section>
            </aside>

            {/* Right: findings, questions, brief */}
            <div className="space-y-6 min-w-0">
              <nav aria-label="Result sections" className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-cream/95 backdrop-blur lg:static lg:bg-transparent lg:p-0 flex gap-2">
                {[["found", "What we found"], ["ask", `Ask (${mustCount})`], ["brief", "Brief"]].map(([id, label]) => (
                  <a key={id} href={`#${id}`} className="pill min-h-[40px] text-[14px] hover:border-ink">{label}</a>
                ))}
              </nav>

              {/* What we found */}
              <section id="found" className="card-light p-5 sm:p-6 scroll-mt-32" aria-labelledby="found-h">
                <h2 id="found-h" className="text-[20px] font-semibold tracking-tight">What the request settles</h2>
                <p className="text-[14px] text-muted mt-1">Each point is Confirmed, Unclear or Missing, with the client&apos;s exact words.</p>
                <ul className="mt-4 divide-y divide-line">
                  {PARAMS.map((p) => {
                    const st = paramState(a, p);
                    const q = a.questions.find((x) => x.param === p);
                    const before = prev?.scores[p];
                    return (
                      <li key={p} id={`row-${p}`} onMouseEnter={() => setActiveParam(p)} onMouseLeave={() => setActiveParam(null)}
                        className={`py-3.5 scroll-mt-36 transition-colors ${activeParam === p ? "bg-tint -mx-3 px-3 rounded-lg" : ""}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[15px] font-semibold">{LABELS[p]}</h3>
                            <StatusChip status={st.status} deferred={st.deferred} />
                            {q && <span className={`chip ${q.kind === "must" ? "chip-missing" : "chip-neutral"}`}>{q.kind === "must" ? "Ask first" : "Good to ask"}</span>}
                          </div>
                          <span className="flex items-center gap-2">
                            {before !== undefined && before !== a.scores[p] && <span className="font-mono text-[12px] font-semibold" style={{ color: "rgb(var(--c-ok))" }} aria-label={`Score changed from ${before} to ${a.scores[p]}`}>{before} → {a.scores[p]}</span>}
                            <Dots score={a.scores[p]} />
                          </span>
                        </div>
                        <div className="mt-1.5 text-[15px]">
                          {st.quotes.length ? (
                            <ul className="flex flex-wrap gap-x-3 gap-y-1">
                              {st.quotes.map((it, i) => (
                                <li key={i}>
                                  <button type="button" onFocus={() => setActiveParam(p)} onBlur={() => setActiveParam(null)} className="text-left hover:underline underline-offset-4">
                                    &ldquo;{shown(it.quote!)}&rdquo;
                                    {it.status !== st.status && <span className="text-muted text-[13px]"> ({it.status === "missing" ? "left for later" : it.status})</span>}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : <p className="text-muted">Not mentioned in the request.</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {a.clashes.length > 0 && (
                  <div className="mt-5 rounded-xl border-2 border-dashed p-4" style={{ borderColor: "rgb(var(--c-warn))", background: "rgb(var(--c-warn-bg) / .45)" }}>
                    <h3 className="text-[15px] font-semibold"><span aria-hidden>⚠ </span>These requests pull against each other ({a.clashes.length})</h3>
                    <ul className="mt-2 space-y-1.5 text-[15px] list-disc pl-5">{a.clashes.map((c, i) => <li key={i}>{shown(c.message)}</li>)}</ul>
                  </div>
                )}
              </section>

              {/* Ask the client */}
              <section id="ask" className="card-light p-5 sm:p-6 scroll-mt-32" aria-labelledby="ask-h">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 id="ask-h" className="text-[20px] font-semibold tracking-tight">Ask the client</h2>
                    <p className="text-[14px] text-muted mt-1">Ranked by how much each gap matters for this kind of project.</p>
                  </div>
                  <div role="radiogroup" aria-label="Question language" className="flex flex-wrap rounded-xl border border-line bg-white p-1">
                    {(Object.keys(LANG_NAMES) as Lang[]).map((l) => (
                      <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => { setLang(l); setMsgDraft(null); }}
                        className={`px-3 min-h-[40px] rounded-lg text-[14px] transition ${lang === l ? "bg-ink text-white font-medium" : "text-muted hover:text-ink"}`}>
                        {LANG_NAMES[l]}
                      </button>
                    ))}
                  </div>
                </div>

                {a.questions.length === 0 ? (
                  <p className="mt-4 text-[15px]">Nothing important is missing. You can quote or start.</p>
                ) : (
                  <>
                    <fieldset className="mt-4">
                      <legend className="text-[14px] text-muted mb-2">Choose what to send. The top {mustCount} are ticked.</legend>
                      <ol className="space-y-2">
                        {a.questions.map((q) => (
                          <li key={q.param}>
                            <label className={`flex gap-3 items-start rounded-xl border p-3.5 cursor-pointer ${picked[q.param] ? "bg-white border-ink/40" : "bg-white/60 border-line"}`}>
                              <input type="checkbox" className="mt-1 w-5 h-5 accent-[#0B1F3A] shrink-0" checked={!!picked[q.param]}
                                onChange={(e) => { setPicked({ ...picked, [q.param]: e.target.checked }); setMsgDraft(null); }} />
                              <span className="min-w-0">
                                <span className="block text-[16px] leading-snug">{shown(questionText(q, lang))}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                                  <span className={`chip ${q.kind === "must" ? "chip-missing" : "chip-neutral"}`}>{q.kind === "must" ? "Ask first" : "Good to ask"}</span>
                                  {LABELS[q.param]}{q.unclearQuote ? ` · from “${shown(q.unclearQuote)}”` : " · not mentioned"}
                                </span>
                              </span>
                            </label>
                          </li>
                        ))}
                      </ol>
                    </fieldset>

                    <div className="mt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <label htmlFor="msg" className="text-[15px] font-semibold">Message to send <span className="font-normal text-muted">(you can edit it)</span></label>
                        {msgDraft !== null && <button type="button" className="btn-link !min-h-[36px] text-[13px]" onClick={() => setMsgDraft(null)}>Reset</button>}
                      </div>
                      <textarea id="msg" className="field resize-y" rows={rowsFor(message, 5)} value={chosen.length ? message : ""} placeholder="Tick at least one question."
                        onChange={(e) => setMsgDraft(e.target.value)} />
                      {msgDraft !== null && <p className="text-[13px] text-muted mt-1">Changing the ticked questions or language resets your edits.</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a className={`btn ${chosen.length ? "" : "pointer-events-none opacity-40"}`} aria-disabled={!chosen.length}
                          href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
                        <button type="button" className="btn-ghost" disabled={!chosen.length} onClick={() => copy(message, "Message copied")}>Copy message</button>
                        {canShare && <button type="button" className="btn-ghost" disabled={!chosen.length} onClick={() => navigator.share({ text: message }).catch(() => {})}>Share…</button>}
                      </div>
                    </div>

                    <div className="mt-6 pt-5 border-t border-line">
                      <h3 className="text-[15px] font-semibold">Or let the client tap their answers</h3>
                      <p className="text-[14px] text-muted mt-1">A page with these questions as tap options. The questions travel inside the link; nothing is stored.</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <label htmlFor="sender" className="sr-only">Your name, shown to the client</label>
                        <input id="sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Your name (shown to the client, optional)" className="field !py-2 sm:max-w-xs" />
                        <button type="button" className="btn-ghost" disabled={!chosen.length} onClick={() => copy(tapUrl(), "Tap-to-answer link copied")}>Copy link</button>
                        <a className={`btn-link ${chosen.length ? "" : "pointer-events-none opacity-40"}`} href={chosen.length ? tapUrl() : undefined} target="_blank" rel="noreferrer">Preview <span aria-hidden>↗</span></a>
                      </div>
                    </div>
                  </>
                )}
              </section>

              {/* Answer loop */}
              <section className="card-light p-5 sm:p-6" aria-labelledby="reply-h">
                <h2 id="reply-h" className="text-[18px] font-semibold tracking-tight">Client replied?</h2>
                <p className="text-[14px] text-muted mt-1">Paste their reply or their answer link. It is added to the request and everything is scored again.</p>
                {applied.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {applied.map((batch, i) => (
                      <li key={i} className="rounded-xl bg-white border border-line p-3 text-[14px]">
                        <span className="font-mono text-[12px] text-muted">Reply {i + 1} applied · </span>
                        {batch.map((x) => `${x.label}: ${x.value}`).join(" · ")}
                      </li>
                    ))}
                  </ul>
                )}
                <label htmlFor="reply" className="sr-only">Client reply</label>
                <textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={3} className="field resize-y mt-3"
                  placeholder={"1. Budget: ₹10,000 to ₹25,000\n2. Timeline: Within 2 weeks"} />
                {parsedReply.answers.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2 text-[13px]" aria-label="Answers found in the reply">
                    {parsedReply.answers.map((x, i) => <li key={i} className={`chip ${x.param ? "chip-confirmed" : "chip-neutral"}`}>{x.label}: {x.value}</li>)}
                  </ul>
                )}
                <button type="button" className="btn mt-3" disabled={loading || !reply.trim()} onClick={applyReply} aria-busy={loading}>
                  {loading ? "Scoring again…" : "Add reply and re-score"}
                </button>
              </section>

              {/* Draft brief */}
              <section id="brief" className="card-light p-5 sm:p-6 scroll-mt-32" aria-labelledby="brief-h">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 id="brief-h" className="text-[20px] font-semibold tracking-tight">Draft brief</h2>
                    <p className="text-[14px] text-muted mt-1">Only the client&apos;s words are filled in. Edit any field; your edits are kept when you re-score.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn-ghost" onClick={() => copy(fullBrief, "Brief copied")}>Copy brief</button>
                    <button type="button" className="btn" onClick={download}>Download .txt</button>
                  </div>
                </div>

                <dl className="mt-5 space-y-4">
                  {PARAMS.map((p) => {
                    const f = fields[p];
                    const st = paramState(a, p);
                    return (
                      <div key={p}>
                        <dt className="flex flex-wrap items-center gap-2 mb-1.5">
                          <label htmlFor={`f-${p}`} className="text-[15px] font-semibold">{LABELS[p]}</label>
                          <StatusChip status={st.status} deferred={st.deferred} />
                          {f.edited && <span className="chip chip-neutral">Edited by you</span>}
                        </dt>
                        <dd>
                          <textarea id={`f-${p}`} value={f.value} rows={rowsFor(f.value)}
                            onChange={(e) => setFields({ ...fields, [p]: { ...f, value: e.target.value, edited: true } })}
                            className={`field resize-y !text-[15px] ${st.status === "confirmed" || f.edited ? "" : "italic text-muted"}`} />
                          {f.stale && (
                            <p className="text-[13px] mt-1">The client&apos;s reply changed this point.{" "}
                              <button type="button" className="btn-link !min-h-[32px] text-[13px]" onClick={() => setFields({ ...fields, [p]: { value: f.base, base: f.base, edited: false, stale: false } })}>Use the updated text</button>
                            </p>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                <fieldset className="mt-6 pt-5 border-t border-line">
                  <legend className="text-[16px] font-semibold">Deliverables checklist</legend>
                  <p className="text-[14px] text-muted mt-1 mb-3">Ticks are included when you copy or download the brief.</p>
                  <ul className="space-y-2">
                    {checklist.map((c) => (
                      <li key={c.key}>
                        <label className={`flex items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 cursor-pointer min-h-[48px] ${c.confirmed ? "border-line" : "border-dashed border-line"}`}>
                          <input type="checkbox" className="w-5 h-5 accent-[#0B1F3A] shrink-0" checked={!!ticks[c.key]} onChange={(e) => setTicks({ ...ticks, [c.key]: e.target.checked })} />
                          <span className={`text-[15px] flex-1 ${c.confirmed ? "" : "text-muted"}`}>{c.confirmed ? `“${c.label}”` : c.label}</span>
                          {c.confirmed ? <StatusChip status="confirmed" /> : <span className="chip chip-neutral">Proposed · not confirmed</span>}
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>

                <details className="mt-5">
                  <summary className="btn-link cursor-pointer">See the plain text that will be copied</summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-white border border-line p-4 text-[14px] leading-relaxed font-sans">{fullBrief}</pre>
                </details>
              </section>

              <p className="text-[13px] text-muted">
                {a.engine === "model" ? `Evidence came from the AI model${a.model ? ` (${a.model})` : ""}` : a.engine === "sample" ? "Evidence came from a hand-checked sample" : "Evidence came from the built-in rules"}
                {", and every quote was checked against the message by code."} Detected project type: {a.projectType}.
              </p>
            </div>
          </div>

          {/* Mobile action bar */}
          <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 backdrop-blur px-4 py-3 flex gap-2">
            <button type="button" className="btn flex-1" disabled={!chosen.length} onClick={() => copy(message, "Message copied")}>Copy message</button>
            <button type="button" className="btn-ghost flex-1" onClick={() => copy(fullBrief, "Brief copied")}>Copy brief</button>
          </div>
        </div>
      )}
    </div>
  );
}
