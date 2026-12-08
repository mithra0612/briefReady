"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Lang, Param, VerifiedItem } from "@/lib/types";
import { redact, restore, type Redaction } from "@/lib/redact";
import { SAMPLES } from "@/lib/samples";
import { LABELS, PARAMS } from "@/lib/rubric";
import { clientMessage, questionText } from "@/lib/questions";
import { buildBrief } from "@/lib/brief";
import { REPLY_MARKER } from "@/lib/reply";

type Step = "input" | "privacy" | "result";
type ResultTab = "diagnosis" | "questions" | "brief";

interface ParsedAnswer {
  label: string;
  value: string;
  param?: Param;
}

const LANG_NAMES: Record<Lang, string> = { en: "English", ta: "Tanglish", hi: "Hinglish", mr: "Marathi" };
const FEATURED_SAMPLE_IDS = ["s2", "s3", "s4"];
const PROPOSED_EXTRAS = [
  "Hosting & domain setup",
  "Source files & asset handoff",
  "Post-launch revision rounds",
];

function b64(obj: unknown) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeReplyParam(rawToken: string): ParsedAnswer[] | null {
  try {
    const s = rawToken.replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(decodeURIComponent(escape(atob(s + "=".repeat((4 - (s.length % 4)) % 4)))));
    if (!Array.isArray(j.a)) return null;
    return j.a
      .filter((x: { p?: string; v?: string }) => PARAMS.includes(x.p as Param) && typeof x.v === "string" && x.v.trim())
      .map((x: { p: Param; v: string }) => ({ param: x.p, label: LABELS[x.p], value: x.v.trim() }));
  } catch {
    return null;
  }
}

function parseClientReply(input: string): { answers: ParsedAnswer[]; normalizedText: string } {
  const trimmed = input.trim();
  if (!trimmed) return { answers: [], normalizedText: "" };

  // Check if user pasted a /app?reply=... link
  const linkMatch = trimmed.match(/[?&]reply=([A-Za-z0-9_-]+)/);
  if (linkMatch) {
    const decoded = decodeReplyParam(linkMatch[1]);
    if (decoded && decoded.length > 0) {
      // One answer per line, so the analyser can keep each answer whole.
      const normalizedText = decoded.map((d, i) => `${i + 1}. ${d.label}: ${d.value}`).join("\n");
      return { answers: decoded, normalizedText };
    }
  }

  // Parse numbered lines from /answer copy format: "1. Scope: 5-8 pages"
  const answers: ParsedAnswer[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:\d+[.)]\s*)?([^:]{2,40}):\s*(.+)$/);
    if (m) {
      const label = m[1].trim();
      const val = m[2].trim();
      if (val && val !== "(no answer)") {
        const matchedParam = PARAMS.find((p) => LABELS[p].toLowerCase() === label.toLowerCase());
        answers.push({ label, value: val, param: matchedParam });
      }
    }
  }

  return { answers, normalizedText: trimmed };
}

export default function Tool() {
  const [step, setStep] = useState<Step>("input");
  const [resultTab, setResultTab] = useState<ResultTab>("diagnosis");
  const [raw, setRaw] = useState("");
  const [sampleId, setSampleId] = useState<string | undefined>();
  const [showAllSamples, setShowAllSamples] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [nameDraft, setNameDraft] = useState("");
  const [red, setRed] = useState<Redaction | null>(null);
  const [a, setA] = useState<Analysis | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const [brief, setBrief] = useState("");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [reply, setReply] = useState("");
  const [appliedResponses, setAppliedResponses] = useState<ParsedAnswer[][]>([]);
  const [linkInbox, setLinkInbox] = useState<ParsedAnswer[] | null>(null);
  const [showAI, setShowAI] = useState(false);
  const [open, setOpen] = useState<{ word: string; readings: string[] } | null>(null);
  const [copied, setCopied] = useState("");
  const top = useRef<HTMLDivElement>(null);

  // Check for incoming ?reply= payload from /answer link
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const rToken = sp.get("reply");
    if (rToken) {
      const decoded = decodeReplyParam(rToken);
      if (decoded && decoded.length > 0) {
        setLinkInbox(decoded);
        setReply(decoded.map((d, i) => `${i + 1}. ${d.label}: ${d.value}`).join("\n"));
      }
    }
  }, []);

  useEffect(() => {
    if (a) {
      setBrief(buildBrief(a));
      const init: Record<string, boolean> = {};
      a.checklist.forEach((c) => { init[`confirmed:${c}`] = false; });
      PROPOSED_EXTRAS.forEach((e) => { init[`proposed:${e}`] = false; });
      setCheckedItems(init);
    }
  }, [a]);

  useEffect(() => {
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const parsedReply = useMemo(() => parseClientReply(reply), [reply]);

  const toPrivacy = (text = raw, nm = names) => {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setErr("Please paste at least 3 characters of a client request.");
      return;
    }
    setRed(redact(text.slice(0, 4000), nm));
    setStep("privacy");
    setErr("");
  };

  async function run(text: string, sid?: string, keepBefore?: number | null) {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 4000), sampleId: sid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "failed");
      setBefore(keepBefore ?? null);
      setA(data as Analysis);
      setStep("result");
      setResultTab("diagnosis");
      setOpen(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function addName() {
    const n = nameDraft.trim();
    if (!n) return;
    const nm = [...names, n];
    setNames(nm);
    setNameDraft("");
    toPrivacy(raw, nm);
  }

  async function sendReply() {
    if (!a || !reply.trim()) return;
    const { answers, normalizedText } = parsedReply;
    const combined = `${raw}\n\n${REPLY_MARKER}\n${normalizedText}`;
    const r = redact(combined.slice(0, 4000), names);
    if (answers.length > 0) {
      setAppliedResponses((prev) => [...prev, answers]);
    } else {
      setAppliedResponses((prev) => [...prev, [{ label: "Client note", value: normalizedText }]]);
    }
    setRaw(combined);
    setRed(r);
    setSampleId(undefined);
    setReply("");
    setLinkInbox(null);
    await run(r.redacted, undefined, a.readiness);
  }

  const copy = async (key: string, s: string) => {
    try {
      await navigator.clipboard.writeText(s);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch { /* ignore */ }
  };

  const map = red?.map ?? {};
  const shown = (s: string) => (showAI ? s : restore(s, map));

  // Build highlighted segments from verified items and vague phrases.
  const segments = useMemo(() => {
    if (!a) return [];
    type R = { start: number; end: number; kind: "confirmed" | "unclear" | "missing"; readings?: string[]; word?: string };
    const ranges: R[] = [];
    const taken = (s: number, e: number) => ranges.some((r) => s < r.end && e > r.start);
    for (const it of a.items as VerifiedItem[]) {
      if (it.quote && it.start !== undefined && it.end !== undefined && !taken(it.start, it.end)) {
        const v = a.vague.find((h) => h.start < it.end! && h.end > it.start!);
        ranges.push({ start: it.start, end: it.end, kind: it.status, readings: v?.readings, word: it.quote });
      }
    }
    for (const h of a.vague) {
      if (!taken(h.start, h.end)) ranges.push({ start: h.start, end: h.end, kind: "unclear", readings: h.readings, word: h.word });
    }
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

  const tapUrl = () => {
    if (!a || typeof window === "undefined") return "";
    const q = a.questions.map((x) => ({ p: x.param, u: x.unclearQuote ? shown(x.unclearQuote) : undefined }));
    return `${window.location.origin}/answer?d=${b64({ l: lang, q })}`;
  };

  const tint = (n: number) => (n >= 3 ? "bg-[#15803D]" : n === 2 ? "bg-[#4ADE80]" : n === 1 ? "bg-[#F59E0B]" : "bg-[#EF4444]/80");

  const featuredSamples = SAMPLES.filter((s) => FEATURED_SAMPLE_IDS.includes(s.id));
  const extraSamples = SAMPLES.filter((s) => !FEATURED_SAMPLE_IDS.includes(s.id));
  const visibleSamples = showAllSamples ? SAMPLES : featuredSamples;

  const mustQuestions = a ? a.questions.filter((q) => q.kind === "must") : [];
  const goodQuestions = a ? a.questions.filter((q) => q.kind === "good") : [];

  return (
    <div ref={top} className="scroll-mt-24">
      {/* Top workflow stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 mb-8">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {(["input", "privacy", "result"] as Step[]).map((s, i) => {
            const active = step === s;
            const done = (step === "privacy" && i === 0) || (step === "result" && i < 2);
            const canClick = (s === "input") || (s === "privacy" && !!red) || (s === "result" && !!a);
            return (
              <button
                key={s}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && setStep(s)}
                className={`flex items-center gap-2 min-h-[36px] px-1 transition ${active ? "text-ink font-semibold" : done ? "text-ink/75 hover:text-ink" : "opacity-45 cursor-not-allowed"}`}
              >
                <span className={`grid place-items-center w-6 h-6 rounded-full text-[11px] ${active ? "bg-ink text-white" : done ? "bg-ink/10 text-ink" : "border border-line"}`}>
                  {done ? "✓" : i + 1}
                </span>
                <span>{s === "input" ? "1. Paste request" : s === "privacy" ? "2. Privacy shield" : "3. Brief workspace"}</span>
                {i < 2 && <span className="hidden sm:inline-block w-6 h-px bg-line ml-1" />}
              </button>
            );
          })}
        </div>

        {step !== "input" && (
          <button
            type="button"
            className="text-[13px] text-muted hover:text-ink underline underline-offset-4"
            onClick={() => { setStep("input"); setA(null); setBefore(null); setRaw(""); setRed(null); setErr(""); setAppliedResponses([]); }}
          >
            New request
          </button>
        )}
      </div>

      {/* Incoming client link response banner if opened via /app?reply=... */}
      {linkInbox && step === "input" && (
        <div className="max-w-3xl mx-auto mb-6 rounded-2xl border border-accent/30 bg-tint p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="eyebrow !text-accent">Client response received via link</p>
            <button type="button" className="text-[12px] text-muted underline" onClick={() => setLinkInbox(null)}>Dismiss</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5 mb-3">
            {linkInbox.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-white border border-line px-3.5 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                <p className="text-[14px] font-medium mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
          <p className="text-[13px] text-muted">
            Paste or select the original project request below to merge these answers and calculate the updated clarity score.
          </p>
        </div>
      )}

      {err && (
        <div role="alert" className="mb-6 rounded-xl border border-missing/30 bg-red-50 px-4 py-3 text-[14px] text-missing flex items-center justify-between gap-3">
          <span>{err}</span>
          <button type="button" className="text-missing/80 hover:text-missing text-[12px] underline" onClick={() => setErr("")}>Dismiss</button>
        </div>
      )}

      {/* STEP 1: INPUT */}
      {step === "input" && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="card-light p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label htmlFor="req" className="eyebrow">Client message</label>
              <span className={`font-mono text-[11px] ${raw.length > 4000 ? "text-missing font-medium" : "text-muted"}`}>
                {raw.length.toLocaleString()} / 4,000 chars
              </span>
            </div>

            <textarea
              id="req"
              value={raw}
              onChange={(e) => { setRaw(e.target.value); setSampleId(undefined); if (err) setErr(""); }}
              rows={8}
              placeholder="Paste a WhatsApp, email or chat message here. English, Tamil, Hindi, Marathi, Tanglish, or Hinglish all work."
              className="w-full resize-y rounded-xl bg-white border border-line p-4 text-[16px] leading-relaxed outline-none focus:border-ink"
            />

            {raw.length > 4000 && (
              <p className="mt-2 text-[13px] text-missing">
                Messages over 4,000 characters will be trimmed to the first 4,000 characters before analysis.
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[13px] text-muted">
                Next: phones, emails, links, and names are masked locally in your browser.
              </p>
              <button
                type="button"
                className="btn min-h-[44px]"
                disabled={raw.trim().length < 3}
                onClick={() => toPrivacy()}
              >
                Review privacy &amp; analyse <span aria-hidden>→</span>
              </button>
            </div>
          </div>

          {/* Compact sample strip */}
          <div className="flex flex-wrap items-center gap-2 px-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted mr-1">Try a sample:</span>
            {visibleSamples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => { setRaw(s.text); setSampleId(s.id); setNames([]); toPrivacy(s.text, []); }}
                className="pill hover:border-ink transition text-[13px] min-h-[36px] gap-2"
              >
                <span>{s.label}</span>
                <span className="font-mono text-[10px] text-muted">{s.lang}</span>
              </button>
            ))}
            {extraSamples.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllSamples(!showAllSamples)}
                className="text-[12px] text-muted hover:text-ink underline underline-offset-4 px-2 min-h-[36px]"
              >
                {showAllSamples ? "Fewer samples" : `+${extraSamples.length} more`}
              </button>
            )}
          </div>

          {/* Product capabilities summary */}
          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {[
              ["Local Privacy Shield", "Emails, phones, links & names are masked in your browser before anything is sent."],
              ["Quote-Verified Diagnosis", "Separates Confirmed, Unclear, and Missing details using only exact client quotes."],
              ["Ranked Questions & Brief", "Scores 8 parameters, drafts client questions in their language, and builds an editable brief."],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-line bg-paper p-4">
                <p className="text-[14px] font-semibold text-ink">{title}</p>
                <p className="text-[13px] text-muted mt-1 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: PRIVACY SHIELD */}
      {step === "privacy" && red && (
        <div className="grid lg:grid-cols-[1.45fr_1fr] gap-6 items-start">
          <div className="card-light p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="eyebrow">Step 2 · Privacy preview</p>
              <span className="pill font-mono text-[11px]">
                {red.hits.length === 0 ? "0 items hidden" : `${red.hits.length} item${red.hits.length === 1 ? "" : "s"} hidden locally`}
              </span>
            </div>
            <p className="text-[14px] text-muted mb-4">
              This is the exact redacted text sent for analysis. Nothing is stored on any server.
            </p>

            <div className="rounded-xl bg-white border border-line p-4">
              <p className="whitespace-pre-wrap text-[16px] leading-[1.9]">
                {red.redacted.split(/(\[(?:PERSON|COMPANY|PHONE|EMAIL|LINK)_\d+\])/g).map((part, i) =>
                  /^\[/.test(part) ? <span key={i} className="mark-ph">{part}</span> : <span key={i}>{part}</span>
                )}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 items-center">
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addName()}
                placeholder="Missed a name or brand? Type to hide"
                className="rounded-xl border border-line bg-white px-4 py-2 text-[14px] outline-none focus:border-ink w-full sm:w-72 min-h-[44px]"
              />
              <button type="button" className="btn-ghost min-h-[44px]" onClick={addName}>Hide word</button>
            </div>

            <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <button type="button" className="btn-ghost min-h-[44px]" onClick={() => setStep("input")}>← Edit request</button>
              <button
                type="button"
                className="btn min-h-[44px]"
                disabled={loading}
                onClick={() => run(red.redacted, sampleId)}
              >
                {loading ? "Analysing request…" : "Looks safe, analyse"}
                {!loading && <span aria-hidden>→</span>}
              </button>
            </div>
          </div>

          <aside className="card-dark p-6">
            <p className="eyebrow !text-paper/65 mb-4">Masked before sending</p>
            {red.hits.length === 0 ? (
              <p className="text-[14px] text-paper/80 leading-relaxed">
                No emails, phone numbers, links, or obvious names were detected. If there is a client or company name in the text, type it on the left to hide it.
              </p>
            ) : (
              <ul className="space-y-2">
                {red.hits.map((h) => (
                  <li key={h.placeholder} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.07] px-4 py-2.5 text-[14px]">
                    <span className="font-mono text-[12px] text-paper/70">{h.placeholder}</span>
                    <span className="truncate">{h.original}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[12px] text-paper/55 mt-5 leading-relaxed">
              Placeholders are restored only in your browser for display. Pattern matching catches phones, emails, and links reliably; names can slip through, so this check always runs first.
            </p>
          </aside>
        </div>
      )}

      {/* STEP 3: ANALYSIS WORKSPACE */}
      {step === "result" && a && (
        <div className="grid lg:grid-cols-[1.55fr_1fr] gap-6 items-start">
          {/* Main Workspace Column */}
          <div className="space-y-5 min-w-0">
            {/* Before -> After banner after answer loop */}
            {before !== null && (
              <div className="rounded-xl border border-accent/30 bg-tint px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px]">
                  <span className="font-semibold">Brief updated from client response:</span>{" "}
                  Readiness moved from <span className="font-mono font-semibold">{before}%</span> to{" "}
                  <span className="font-mono font-semibold">{a.readiness}%</span>.
                </p>
                <span className="pill font-mono text-[11px]">
                  {a.readiness > before ? `+${a.readiness - before}% clearer` : "Re-scored"}
                </span>
              </div>
            )}

            {/* Feature Workspace Tabs */}
            <div role="tablist" aria-label="BriefReady workspace views" className="flex flex-wrap gap-2 border-b border-line pb-3">
              {[
                { id: "diagnosis" as ResultTab, label: "1. Diagnosis", badge: `${a.vague.length + a.clashes.length} flags` },
                { id: "questions" as ResultTab, label: "2. Ask Client & Responses", badge: `${a.questions.length} open` },
                { id: "brief" as ResultTab, label: "3. Draft Brief", badge: `${a.checklist.length} deliverables` },
              ].map((t) => {
                const active = resultTab === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setResultTab(t.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[14px] min-h-[44px] transition ${
                      active ? "bg-ink text-white font-medium" : "bg-white border border-line text-ink hover:border-ink"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className={`font-mono text-[11px] px-2 py-0.5 rounded-md ${active ? "bg-white/15 text-white" : "bg-paper text-muted"}`}>
                      {t.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: DIAGNOSIS (Marked-up request, Vague-word decoder, Clashes, Verifier proof) */}
            {resultTab === "diagnosis" && (
              <div className="space-y-5">
                <section className="card-light p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <p className="eyebrow">Marked-up request</p>
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="mark-confirmed">Confirmed</span>
                      <span className="mark-unclear">Unclear</span>
                      <span className="mark-missing">Deferred</span>
                      <button
                        type="button"
                        className="ml-1 text-muted hover:text-ink underline underline-offset-4 min-h-[32px]"
                        onClick={() => setShowAI(!showAI)}
                      >
                        {showAI ? "Show restored text" : "Show what the AI saw"}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-line p-4 sm:p-5">
                    <p className="whitespace-pre-wrap text-[16px] leading-[2]">
                      {segments.map((s, i) =>
                        !s.r ? (
                          <span key={i}>{shown(s.text)}</span>
                        ) : s.r.kind === "unclear" && s.r.readings ? (
                          <button
                            key={i}
                            type="button"
                            className="mark-unclear"
                            onClick={() => setOpen({ word: shown(s.text), readings: s.r!.readings! })}
                          >
                            {shown(s.text)}
                          </button>
                        ) : (
                          <span
                            key={i}
                            className={s.r.kind === "confirmed" ? "mark-confirmed" : s.r.kind === "unclear" ? "mark-unclear" : "mark-missing"}
                          >
                            {shown(s.text)}
                          </span>
                        )
                      )}
                    </p>
                  </div>

                  {open ? (
                    <div className="mt-4 rounded-xl bg-white border border-line p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-[14px] font-semibold">Possible meanings for “{open.word}”</p>
                        <button type="button" className="text-[12px] text-muted underline" onClick={() => setOpen(null)}>Close</button>
                      </div>
                      <ul className="grid sm:grid-cols-3 gap-2">
                        {open.readings.map((r) => (
                          <li key={r} className="pill !rounded-lg !px-3 !py-2 text-[13px]">{r}</li>
                        ))}
                      </ul>
                      <p className="text-[12px] text-muted mt-2">
                        Common interpretations, not confirmed facts. Confirm which one the client meant.
                      </p>
                    </div>
                  ) : a.vague.length > 0 ? (
                    <p className="mt-4 text-[13px] text-muted">
                      Tip: Click any highlighted <span className="mark-unclear">unclear phrase</span> above to inspect 2–3 possible meanings.
                    </p>
                  ) : null}

                  <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 font-mono text-[12px] text-muted">
                    <span>{a.quotesVerified} of {a.quotesChecked} quotes verified verbatim</span>
                    {a.quotesChecked > a.quotesVerified && (
                      <span className="text-missing">{a.quotesChecked - a.quotesVerified} unverified quote(s) dropped</span>
                    )}
                  </div>
                </section>

                {/* Clash Detector */}
                {a.clashes.length > 0 ? (
                  <section className="rounded-2xl bg-amber-50 border border-amber-200 p-6">
                    <p className="eyebrow mb-3 !text-amber-900">Contradictions detected ({a.clashes.length})</p>
                    <ul className="space-y-2 text-[15px] text-amber-950">
                      {a.clashes.map((c, i) => (
                        <li key={i} className="leading-relaxed">{shown(c.message)}</li>
                      ))}
                    </ul>
                  </section>
                ) : (
                  <div className="rounded-xl border border-line bg-paper px-5 py-3.5 text-[13px] text-muted">
                    Clash detector: No conflicting requirements found in this message.
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="button" className="btn min-h-[44px]" onClick={() => setResultTab("questions")}>
                    Next: Questions &amp; client responses ({a.questions.length}) <span aria-hidden>→</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: ASK CLIENT & VIEW LINK RESPONSES */}
            {resultTab === "questions" && (
              <div className="space-y-5">
                <section className="card-light p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <p className="eyebrow">Prioritised client questions</p>
                      <p className="text-[13px] text-muted mt-1">Ranked by parameter weight and clarity gap.</p>
                    </div>
                    <div className="flex flex-wrap rounded-xl border border-line bg-white p-1 text-[13px]">
                      {(["en", "ta", "hi", "mr"] as Lang[]).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLang(l)}
                          className={`px-3 py-1 rounded-lg min-h-[34px] transition ${lang === l ? "bg-ink text-white font-medium" : "text-muted hover:text-ink"}`}
                        >
                          {LANG_NAMES[l]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {a.questions.length === 0 ? (
                    <p className="text-[15px]">Nothing important is missing. You are ready to quote or start.</p>
                  ) : (
                    <div className="space-y-6">
                      {mustQuestions.length > 0 && (
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-missing mb-3">
                            Must confirm first ({mustQuestions.length})
                          </p>
                          <ol className="space-y-3">
                            {mustQuestions.map((q, i) => (
                              <li key={q.param} className="flex gap-3 items-start rounded-xl bg-white border border-line p-3.5">
                                <span className="grid place-items-center w-7 h-7 shrink-0 rounded-lg bg-ink text-white text-[13px] font-medium">{i + 1}</span>
                                <div>
                                  <p className="text-[16px] leading-snug">{shown(questionText(q, lang))}</p>
                                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted mt-1">
                                    {LABELS[q.param]} {q.unclearQuote ? `· From “${shown(q.unclearQuote)}”` : "· Missing"}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {goodQuestions.length > 0 && (
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-muted mb-3">
                            Good to clarify ({goodQuestions.length})
                          </p>
                          <ol className="space-y-2.5">
                            {goodQuestions.map((q, i) => (
                              <li key={q.param} className="flex gap-3 items-start px-2 py-1">
                                <span className="grid place-items-center w-6 h-6 shrink-0 rounded-lg border border-line bg-white text-[12px] text-muted">
                                  {mustQuestions.length + i + 1}
                                </span>
                                <div>
                                  <p className="text-[15px] leading-snug">{shown(questionText(q, lang))}</p>
                                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted mt-0.5">{LABELS[q.param]}</p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="pt-4 border-t border-line flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          className="btn min-h-[44px]"
                          onClick={() => copy("msg", shown(clientMessage(a.questions, lang)))}
                        >
                          {copied === "msg" ? "Copied WhatsApp message" : "Copy WhatsApp message"}
                        </button>
                        <button
                          type="button"
                          className="btn-ghost min-h-[44px]"
                          onClick={() => copy("tap", tapUrl())}
                        >
                          {copied === "tap" ? "Tap-to-answer link copied" : "Copy tap-to-answer link"}
                        </button>
                        <a
                          href={tapUrl()}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[13px] text-accent hover:underline underline-offset-4 px-2 min-h-[36px] inline-flex items-center font-medium"
                        >
                          Open tap-to-answer page ↗
                        </a>
                      </div>
                    </div>
                  )}
                </section>

                {/* Client Responses Viewer & Answer Loop */}
                <section className="card-light p-6">
                  <p className="eyebrow mb-2">Client responses (from link or message)</p>
                  <p className="text-[14px] text-muted mb-4">
                    Paste the client&apos;s reply text or their response link from the tap-to-answer page. Answers are parsed below and merged into the brief.
                  </p>

                  {appliedResponses.length > 0 && (
                    <div className="mb-4 space-y-2.5">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                        Recorded responses in this session ({appliedResponses.length})
                      </p>
                      {appliedResponses.map((batch, bIdx) => (
                        <div key={bIdx} className="rounded-xl bg-white border border-line p-3.5">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-[11px] text-muted">Response #{bIdx + 1}</span>
                            <span className="mark-confirmed font-mono text-[10px]">Applied to brief</span>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2">
                            {batch.map((item, idx) => (
                              <div key={idx} className="rounded-lg bg-paper border border-line px-3 py-2">
                                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                                <p className="text-[13px] font-medium mt-0.5">{item.value}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    placeholder="Paste client reply (e.g. 1. Scope: 5-8 pages) or paste their response link (/app?reply=...)"
                    className="w-full resize-y rounded-xl bg-white border border-line p-4 text-[15px] outline-none focus:border-ink"
                  />

                  {/* Live preview of parsed link/numbered answers before applying */}
                  {parsedReply.answers.length > 0 && (
                    <div className="mt-3 rounded-xl bg-tint border border-accent/25 p-3.5">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-accent mb-2">
                        Parsed answers preview ({parsedReply.answers.length})
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {parsedReply.answers.map((item, idx) => (
                          <div key={idx} className="rounded-lg bg-white border border-line px-3 py-2">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                            <p className="text-[13px] font-medium mt-0.5">{item.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      className="btn min-h-[44px]"
                      disabled={loading || !reply.trim()}
                      onClick={sendReply}
                    >
                      {loading ? "Updating readiness…" : "Apply response & re-score"}
                    </button>
                    <button
                      type="button"
                      className="text-[13px] text-muted hover:text-ink underline underline-offset-4"
                      onClick={() => setResultTab("brief")}
                    >
                      Go to draft brief →
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: DRAFT BRIEF & DELIVERABLES CHECKLIST */}
            {resultTab === "brief" && (
              <div className="space-y-5">
                <section className="card-light p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="eyebrow">Editable draft brief</p>
                      <p className="text-[13px] text-muted mt-1">
                        Built strictly from verified client quotes. Unconfirmed items stay “To be confirmed”.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="btn-ghost min-h-[44px]" onClick={() => copy("brief", shown(brief))}>
                        {copied === "brief" ? "Copied" : "Copy brief"}
                      </button>
                      <button
                        type="button"
                        className="btn min-h-[44px]"
                        onClick={() => {
                          const u = URL.createObjectURL(new Blob([shown(brief)], { type: "text/plain" }));
                          const l = document.createElement("a");
                          l.href = u;
                          l.download = "briefready-draft.txt";
                          l.click();
                          URL.revokeObjectURL(u);
                        }}
                      >
                        Download .txt
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={shown(brief)}
                    onChange={(e) => setBrief(e.target.value)}
                    rows={14}
                    className="w-full rounded-xl bg-white border border-line p-4 font-mono text-[13px] leading-relaxed outline-none focus:border-ink"
                  />
                </section>

                {/* Deliverables Checklist (F14) */}
                <section className="card-light p-6">
                  <p className="eyebrow mb-2">Deliverables checklist</p>
                  <p className="text-[13px] text-muted mb-4">
                    Confirmed deliverables from the message, plus common scope items marked as proposed so nothing is missed.
                  </p>
                  <ul className="space-y-2.5">
                    {a.checklist.map((item) => {
                      const key = `confirmed:${item}`;
                      return (
                        <li key={key}>
                          <label className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5 cursor-pointer min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={!!checkedItems[key]}
                              onChange={(e) => setCheckedItems({ ...checkedItems, [key]: e.target.checked })}
                              className="w-4 h-4 accent-ink"
                            />
                            <span className="text-[14px] flex-1">{shown(item)}</span>
                            <span className="mark-confirmed text-[11px] font-mono">Confirmed</span>
                          </label>
                        </li>
                      );
                    })}
                    {PROPOSED_EXTRAS.map((extra) => {
                      const key = `proposed:${extra}`;
                      return (
                        <li key={key}>
                          <label className="flex items-center gap-3 rounded-xl border border-dashed border-line bg-white px-3.5 py-2.5 cursor-pointer min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={!!checkedItems[key]}
                              onChange={(e) => setCheckedItems({ ...checkedItems, [key]: e.target.checked })}
                              className="w-4 h-4 accent-ink"
                            />
                            <span className="text-[14px] flex-1 text-muted">{extra}</span>
                            <span className="font-mono text-[11px] text-muted border border-line rounded px-2 py-0.5">Proposed · not confirmed</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            )}
          </div>

          {/* Persistent Clarity Score Rail */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="card-dark p-6">
              <p className="eyebrow !text-paper/65">Clarity score</p>
              <div className="flex items-end gap-3 mt-2">
                <span className="text-[72px] sm:text-[80px] leading-none font-semibold tracking-[-0.04em]">
                  {a.readiness}<span className="text-[34px] text-paper/50">%</span>
                </span>
                {before !== null && (
                  <span className="mb-3 font-mono text-[12px] rounded-full bg-white/15 px-3 py-1">
                    {before}% → {a.readiness}%
                  </span>
                )}
              </div>
              <div className="h-2 rounded-full bg-white/10 mt-4 overflow-hidden">
                <div className="h-full bg-flame transition-all" style={{ width: `${a.readiness}%` }} />
              </div>
              <p className="text-[13px] text-paper/75 mt-3">
                {a.readiness < 40
                  ? "Not ready to quote. Confirm the must-haves first."
                  : a.readiness < 75
                  ? "Getting there. A few answers will settle the scope."
                  : "Clear enough to quote and start."}
              </p>

              <ul className="mt-5 space-y-2.5">
                {PARAMS.map((p) => (
                  <li key={p} className="flex items-center justify-between text-[14px]">
                    <span className="text-paper/85">{LABELS[p]}</span>
                    <span className="flex gap-1" aria-label={`${a.scores[p]} of 3`}>
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={`w-5 h-2 rounded-full ${a.scores[p] >= n ? tint(a.scores[p]) : "bg-white/10"}`} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="font-mono text-[11px] text-paper/50 mt-4">
                Deterministic rules compute the score. The model only supplies quotes.
              </p>
            </div>

            <div className="card-light p-5">
              <p className="eyebrow mb-2">Source &amp; verification</p>
              <p className="text-[13px] text-muted leading-relaxed">
                <span className="font-medium text-ink">
                  Source: {a.engine === "model" ? "Model" : a.engine === "sample" ? "Sample" : "Local rules"}.
                </span>{" "}
                {a.engine === "model"
                  ? `Evidence from the AI model${a.model ? ` (${a.model})` : ""}, then every quote verified by code.`
                  : a.engine === "sample"
                  ? "Loaded from pre-checked sample evidence, then re-verified by code."
                  : a.modelFailed
                  ? "The AI model could not be reached or gave an unusable answer, so the built-in rule engine was used. Quotes verified by code."
                  : "Analysed by the built-in rule engine, then verified by code."}{" "}
                Detected type: <span className="text-ink font-medium">{a.projectType}</span>.
              </p>
              <button
                type="button"
                className="btn-ghost mt-3 w-full justify-center min-h-[44px]"
                onClick={() => { setStep("input"); setA(null); setBefore(null); setRaw(""); setRed(null); setErr(""); setAppliedResponses([]); }}
              >
                Start over with another request
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
