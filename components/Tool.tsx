"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Lang, VerifiedItem } from "@/lib/types";
import { redact, restore, type Redaction } from "@/lib/redact";
import { SAMPLES } from "@/lib/samples";
import { LABELS, PARAMS } from "@/lib/rubric";
import { clientMessage, questionText } from "@/lib/questions";
import { buildBrief } from "@/lib/brief";

type Step = "input" | "privacy" | "result";
const LANG_NAMES: Record<Lang, string> = { en: "English", ta: "Tanglish", hi: "Hinglish", mr: "Marathi" };

function b64(obj: unknown) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export default function Tool() {
  const [step, setStep] = useState<Step>("input");
  const [raw, setRaw] = useState("");
  const [sampleId, setSampleId] = useState<string | undefined>();
  const [names, setNames] = useState<string[]>([]);
  const [nameDraft, setNameDraft] = useState("");
  const [red, setRed] = useState<Redaction | null>(null);
  const [a, setA] = useState<Analysis | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const [brief, setBrief] = useState("");
  const [reply, setReply] = useState("");
  const [showAI, setShowAI] = useState(false);
  const [open, setOpen] = useState<{ word: string; readings: string[] } | null>(null);
  const [copied, setCopied] = useState("");
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => { if (a) setBrief(buildBrief(a)); }, [a]);
  useEffect(() => { top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [step]);

  const toPrivacy = (text = raw, nm = names) => { setRed(redact(text, nm)); setStep("privacy"); setErr(""); };

  async function run(text: string, sid?: string, keepBefore?: number | null) {
    setLoading(true); setErr("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, sampleId: sid }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "failed");
      setBefore(keepBefore ?? null); setA(data as Analysis); setStep("result"); setOpen(null);
    } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setLoading(false); }
  }

  function addName() {
    const n = nameDraft.trim(); if (!n) return;
    const nm = [...names, n]; setNames(nm); setNameDraft(""); toPrivacy(raw, nm);
  }

  async function sendReply() {
    if (!a || !reply.trim()) return;
    const combined = `${raw}\n\nClient reply:\n${reply.trim()}`;
    const r = redact(combined, names);
    setRaw(combined); setRed(r); setSampleId(undefined); setReply("");
    await run(r.redacted, undefined, a.readiness);
  }

  const copy = async (key: string, s: string) => { try { await navigator.clipboard.writeText(s); setCopied(key); setTimeout(() => setCopied(""), 1500); } catch { /* ignore */ } };
  const map = red?.map ?? {};
  const shown = (s: string) => (showAI ? s : restore(s, map));

  // Build highlighted segments from verified items and vague phrases.
  const segments = useMemo(() => {
    if (!a) return [];
    type R = { start: number; end: number; kind: "confirmed" | "unclear" | "missing"; readings?: string[]; word?: string };
    const ranges: R[] = [];
    const taken = (s: number, e: number) => ranges.some((r) => s < r.end && e > r.start);
    for (const it of a.items as VerifiedItem[]) if (it.quote && it.start !== undefined && it.end !== undefined && !taken(it.start, it.end)) {
      const v = a.vague.find((h) => h.start < it.end! && h.end > it.start!);
      ranges.push({ start: it.start, end: it.end, kind: it.status, readings: v?.readings, word: it.quote });
    }
    for (const h of a.vague) if (!taken(h.start, h.end)) ranges.push({ start: h.start, end: h.end, kind: "unclear", readings: h.readings, word: h.word });
    ranges.sort((x, y) => x.start - y.start);
    const out: { text: string; r?: R }[] = []; let p = 0;
    for (const r of ranges) { if (r.start < p) continue; if (r.start > p) out.push({ text: a.text.slice(p, r.start) }); out.push({ text: a.text.slice(r.start, r.end), r }); p = r.end; }
    if (p < a.text.length) out.push({ text: a.text.slice(p) });
    return out;
  }, [a]);

  const tapUrl = () => {
    if (!a || typeof window === "undefined") return "";
    const q = a.questions.map((x) => ({ p: x.param, u: x.unclearQuote ? shown(x.unclearQuote) : undefined }));
    return `${window.location.origin}/answer?d=${b64({ l: lang, q })}`;
  };

  const tint = (n: number) => (n >= 3 ? "bg-[#2F6B3A]" : n === 2 ? "bg-[#7BA66F]" : n === 1 ? "bg-[#D9A441]" : "bg-missing/70");

  return (
    <div ref={top} className="scroll-mt-24">
      {/* progress */}
      <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted mb-6">
        {(["input", "privacy", "result"] as Step[]).map((s, i) => (
          <span key={s} className={`flex items-center gap-2 ${step === s ? "text-ink" : ""}`}>
            <span className={`grid place-items-center w-5 h-5 rounded-full text-[10px] ${step === s ? "bg-ink text-paper" : "border border-line"}`}>{i + 1}</span>
            {s === "input" ? "Paste" : s === "privacy" ? "Privacy check" : "Result"}
            {i < 2 && <span className="w-8 h-px bg-line" />}
          </span>
        ))}
      </div>

      {err && <p className="mb-4 rounded-2xl border border-accent/40 bg-tint px-4 py-3 text-[14px]">{err}</p>}

      {step === "input" && (
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <div className="card-light p-6">
            <label htmlFor="req" className="eyebrow mb-3">The client's request</label>
            <textarea id="req" value={raw} onChange={(e) => { setRaw(e.target.value); setSampleId(undefined); }} rows={9} placeholder="Paste a WhatsApp, email or chat message. English, Tamil, Hindi, Marathi, Tanglish, Hinglish or Marathi in English letters all work."
              className="w-full resize-none rounded-2xl bg-cream/60 border border-line p-4 text-[16px] leading-relaxed outline-none focus:border-ink" />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-muted">Private details are hidden in your browser before anything is sent.</p>
              <button className="btn" disabled={raw.trim().length < 3} onClick={() => toPrivacy()}>Check privacy <span aria-hidden>→</span></button>
            </div>
          </div>
          <div className="card-dark p-6">
            <p className="eyebrow !text-paper/60 mb-4">Or try a sample</p>
            <div className="flex flex-col gap-2">
              {SAMPLES.map((s) => (
                <button key={s.id} onClick={() => { setRaw(s.text); setSampleId(s.id); setNames([]); toPrivacy(s.text, []); }}
                  className="text-left rounded-2xl bg-paper/[0.06] hover:bg-paper/[0.12] transition px-4 py-3">
                  <span className="flex items-center justify-between text-[14px]"><span className="font-medium">{s.label}</span><span className="font-mono text-[11px] text-paper/50">{s.lang}</span></span>
                  <span className="block text-[13px] text-paper/60 mt-1 line-clamp-2">{s.text}</span>
                </button>
              ))}
            </div>
            <p className="text-[12px] text-paper/45 mt-4">Sample requests were written by our team for the demo.</p>
          </div>
        </div>
      )}

      {step === "privacy" && red && (
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <div className="card-light p-6">
            <p className="eyebrow mb-3">What the AI will see</p>
            <p className="whitespace-pre-wrap text-[16px] leading-[1.9]">
              {red.redacted.split(/(\[(?:PERSON|COMPANY|PHONE|EMAIL|LINK)_\d+\])/g).map((part, i) => /^\[/.test(part) ? <span key={i} className="mark-ph">{part}</span> : <span key={i}>{part}</span>)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 items-center">
              <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addName()} placeholder="Missed a name? Type it here"
                className="rounded-full border border-line bg-cream/60 px-4 py-2 text-[14px] outline-none focus:border-ink w-64" />
              <button className="btn-ghost" onClick={addName}>Hide it</button>
            </div>
            <div className="mt-6 flex gap-3">
              <button className="btn-ghost" onClick={() => setStep("input")}>← Back</button>
              <button className="btn" disabled={loading} onClick={() => run(red.redacted, sampleId)}>{loading ? "Reading the request…" : "Looks right, analyse"}{!loading && <span aria-hidden>→</span>}</button>
            </div>
          </div>
          <div className="card-dark p-6">
            <p className="eyebrow !text-paper/60 mb-4">Hidden from the AI</p>
            {red.hits.length === 0 ? <p className="text-[14px] text-paper/70">Nothing private was found. Check the text on the left, and add any name we missed.</p> : (
              <ul className="space-y-2">{red.hits.map((h) => (
                <li key={h.placeholder} className="flex items-center justify-between rounded-2xl bg-paper/[0.06] px-4 py-2.5 text-[14px]">
                  <span className="font-mono text-[12px] text-paper/60">{h.placeholder}</span><span>{h.original}</span>
                </li>))}
              </ul>)}
            <p className="text-[12px] text-paper/45 mt-4 leading-relaxed">Pattern matching catches phones, emails and links well. Names can slip through, especially Indian names, so please check before you continue.</p>
          </div>
        </div>
      )}

      {step === "result" && a && (
        <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
          <div className="space-y-6 min-w-0">
            {/* highlighted request */}
            <section className="card-light p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="eyebrow">The request, marked up</p>
                <div className="flex items-center gap-3 text-[12px]">
                  <span className="mark-confirmed">Confirmed</span><span className="mark-unclear">Unclear</span><span className="mark-missing">Deferred</span>
                  <button className="text-muted underline" onClick={() => setShowAI(!showAI)}>{showAI ? "Show original" : "Show what the AI saw"}</button>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-[17px] leading-[2]">
                {segments.map((s, i) => !s.r ? <span key={i}>{shown(s.text)}</span> :
                  s.r.kind === "unclear" && s.r.readings ?
                    <button key={i} className="mark-unclear" onClick={() => setOpen({ word: shown(s.text), readings: s.r!.readings! })}>{shown(s.text)}</button> :
                    <span key={i} className={s.r.kind === "confirmed" ? "mark-confirmed" : s.r.kind === "unclear" ? "mark-unclear" : "mark-missing"}>{shown(s.text)}</span>)}
              </p>
              {open && (
                <div className="mt-5 rounded-2xl bg-cream/70 border border-line p-4">
                  <p className="text-[14px] mb-2">“{open.word}” could mean:</p>
                  <ul className="grid sm:grid-cols-3 gap-2">{open.readings.map((r) => <li key={r} className="pill !rounded-xl !px-3 !py-2 text-[13px]">{r}</li>)}</ul>
                  <p className="text-[12px] text-muted mt-2">These are common readings, not facts about this project. Ask the client which one they mean.</p>
                </div>
              )}
              <p className="mt-4 font-mono text-[12px] text-muted">{a.quotesVerified} of {a.quotesChecked} quotes verified in the message</p>
            </section>

            {a.clashes.length > 0 && (
              <section className="rounded-[24px] bg-tint border border-accent/30 p-6">
                <p className="eyebrow mb-3 !text-accent">Clashes to resolve</p>
                <ul className="space-y-2 text-[15px]">{a.clashes.map((c, i) => <li key={i}>{shown(c.message)}</li>)}</ul>
              </section>
            )}

            {/* questions */}
            <section className="card-light p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="eyebrow">Ask the client, in this order</p>
                <div className="flex rounded-full border border-line p-1 text-[13px]">
                  {(["en", "ta", "hi", "mr"] as Lang[]).map((l) => <button key={l} onClick={() => setLang(l)} className={`px-3 py-1 rounded-full ${lang === l ? "bg-ink text-paper" : "text-muted"}`}>{LANG_NAMES[l]}</button>)}
                </div>
              </div>
              {a.questions.length === 0 ? <p className="text-[15px]">Nothing important is missing. You can start.</p> : (
                <ol className="space-y-3">{a.questions.map((q, i) => (
                  <li key={q.param} className="flex gap-3 items-start">
                    <span className="grid place-items-center w-7 h-7 shrink-0 rounded-full bg-ink text-paper text-[13px]">{i + 1}</span>
                    <div><p className="text-[16px] leading-snug">{shown(questionText(q, lang))}</p>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted mt-1">{q.kind === "must" ? "Must confirm" : "Good to clarify"} · {LABELS[q.param]}</p></div>
                  </li>))}
                </ol>)}
              {a.questions.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button className="btn" onClick={() => copy("msg", shown(clientMessage(a.questions, lang)))}>{copied === "msg" ? "Copied" : "Copy client message"}</button>
                  <button className="btn-ghost" onClick={() => copy("tap", tapUrl())}>{copied === "tap" ? "Link copied" : "Copy tap-to-answer link"}</button>
                </div>)}
            </section>

            {/* loop */}
            <section className="card-dark p-6">
              <p className="eyebrow !text-paper/60 mb-3">When the client replies</p>
              <p className="text-[14px] text-paper/70 mb-3">Paste their answer. The score is recalculated and the brief fills in only what they confirmed.</p>
              <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder="For example: 5 pages, budget 20k, needed by 20 December"
                className="w-full resize-none rounded-2xl bg-paper/[0.07] border border-paper/10 p-4 text-[15px] outline-none focus:border-paper/40 placeholder:text-paper/35" />
              <button className="btn !bg-paper !text-ink mt-3" disabled={loading || !reply.trim()} onClick={sendReply}>{loading ? "Updating…" : "Update the brief"}</button>
            </section>

            {/* brief */}
            <section className="card-light p-6">
              <div className="flex items-center justify-between mb-3">
                <p className="eyebrow">Draft brief (editable)</p>
                <div className="flex gap-2">
                  <button className="btn-ghost" onClick={() => copy("brief", shown(brief))}>{copied === "brief" ? "Copied" : "Copy"}</button>
                  <button className="btn-ghost" onClick={() => { const u = URL.createObjectURL(new Blob([shown(brief)], { type: "text/plain" })); const l = document.createElement("a"); l.href = u; l.download = "brief.txt"; l.click(); URL.revokeObjectURL(u); }}>Download</button>
                </div>
              </div>
              <textarea value={shown(brief)} onChange={(e) => setBrief(e.target.value)} rows={14} className="w-full rounded-2xl bg-cream/60 border border-line p-4 font-mono text-[13px] leading-relaxed outline-none focus:border-ink" />
              <p className="text-[12px] text-muted mt-2">Only the client's own words are used. Everything else says “To be confirmed”.</p>
            </section>
          </div>

          {/* score panel */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="card-dark p-6">
              <p className="eyebrow !text-paper/60">Ready to start</p>
              <div className="flex items-end gap-3 mt-2">
                <span className="text-[88px] leading-none font-medium tracking-[-0.05em]">{a.readiness}<span className="text-[40px] text-paper/50">%</span></span>
                {before !== null && <span className="mb-3 font-mono text-[12px] rounded-full bg-paper/10 px-3 py-1">{before}% → {a.readiness}%</span>}
              </div>
              <div className="h-2 rounded-full bg-paper/10 mt-4 overflow-hidden"><div className="h-full bg-flame transition-all" style={{ width: `${a.readiness}%` }} /></div>
              <p className="text-[13px] text-paper/60 mt-3">{a.readiness < 40 ? "Not ready. Confirm the must-haves before quoting." : a.readiness < 75 ? "Getting there. A few answers will settle it." : "Clear enough to quote."}</p>
              <ul className="mt-5 space-y-2.5">
                {PARAMS.map((p) => (
                  <li key={p} className="flex items-center justify-between text-[14px]">
                    <span className="text-paper/85">{LABELS[p]}</span>
                    <span className="flex gap-1" aria-label={`${a.scores[p]} of 3`}>{[1, 2, 3].map((n) => <span key={n} className={`w-5 h-2 rounded-full ${a.scores[p] >= n ? tint(a.scores[p]) : "bg-paper/10"}`} />)}</span>
                  </li>))}
              </ul>
              <p className="font-mono text-[11px] text-paper/45 mt-4">Score rules are fixed code. The model only reports evidence.</p>
            </div>
            <div className="card-light p-5">
              <p className="eyebrow mb-2">How this was read</p>
              <p className="text-[13px] text-muted leading-relaxed">{a.engine === "model" ? "By the AI model, then checked by code." : a.engine === "sample" ? "From a pre-checked sample, then re-verified by code." : "By the built-in rule engine, then checked by code."} Project type: {a.projectType}.</p>
              <button className="btn-ghost mt-3" onClick={() => { setStep("input"); setA(null); setBefore(null); setRaw(""); setRed(null); }}>Start over</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
