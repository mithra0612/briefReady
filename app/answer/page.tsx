"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Lang, Param } from "@/lib/types";
import { BANK, OPTIONS } from "@/lib/questions";
import { LABELS, PARAMS } from "@/lib/rubric";

interface Payload { l: Lang; q: { p: Param; u?: string }[] }

function b64(obj: unknown) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(d: string | null): Payload | null {
  if (!d) return null;
  try {
    const s = d.replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(decodeURIComponent(escape(atob(s + "=".repeat((4 - (s.length % 4)) % 4)))));
    if (!Array.isArray(j.q)) return null;
    const q = j.q.filter((x: { p: string }) => PARAMS.includes(x.p as Param)).slice(0, 8);
    return { l: (["en", "ta", "hi", "mr"].includes(j.l) ? j.l : "en") as Lang, q };
  } catch { return null; }
}

function Inner() {
  const sp = useSearchParams();
  const data = useMemo(() => decode(sp.get("d")), [sp]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [note, setNote] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<"" | "text" | "link">("");

  if (!data || data.q.length === 0) {
    return (
      <div className="card-light p-6">
        <p className="text-[16px] font-medium">This question link is not valid.</p>
        <p className="text-[14px] text-muted mt-1">Please ask the sender to generate a new tap-to-answer link.</p>
      </div>
    );
  }

  const text = (p: Param, u?: string) => {
    const b = BANK[p];
    const t = u && b.unclear ? b.unclear[data.l] : b.missing[data.l];
    return t.replace("{q}", u ?? "");
  };

  const answers = data.q
    .map((x) => ({
      p: x.p,
      v: [pick[x.p], note[x.p]?.trim()].filter(Boolean).join(" | "),
    }))
    .filter((x) => x.v);

  const reply = data.q
    .map((x, i) => `${i + 1}. ${LABELS[x.p]}: ${[pick[x.p], note[x.p]?.trim()].filter(Boolean).join(" | ") || "(no answer)"}`)
    .join("\n");

  const answered = answers.length > 0;

  const returnUrl = () => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/app?reply=${b64({ a: answers })}`;
  };

  const copyText = async (which: "text" | "link", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(""), 1500);
    } catch { /* ignore */ }
  };

  return (
    <div className="space-y-5">
      {data.q.map((x, i) => (
        <section key={x.p} className="card-light p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Question {i + 1} of {data.q.length} · {LABELS[x.p]}
            </p>
            {(pick[x.p] || note[x.p]?.trim()) && (
              <span className="mark-confirmed font-mono text-[11px]">Answered</span>
            )}
          </div>
          <p className="text-[18px] font-medium leading-snug mb-4">{text(x.p, x.u)}</p>
          <div className="flex flex-wrap gap-2">
            {OPTIONS[x.p].map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setPick({ ...pick, [x.p]: pick[x.p] === o ? "" : o })}
                className={`rounded-xl border px-4 py-2 text-[14px] min-h-[44px] transition ${
                  pick[x.p] === o ? "bg-ink text-white border-ink font-medium" : "border-line bg-white hover:border-ink"
                }`}
              >
                {o}
              </button>
            ))}
          </div>
          <input
            value={note[x.p] ?? ""}
            onChange={(e) => setNote({ ...note, [x.p]: e.target.value })}
            placeholder="Or type your own answer (optional)"
            className="mt-3 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] min-h-[44px] outline-none focus:border-ink"
          />
        </section>
      ))}

      <section className="card-dark p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="eyebrow !text-paper/65">Your reply</p>
          <span className="font-mono text-[11px] text-paper/60">
            {answers.length} of {data.q.length} answered
          </span>
        </div>
        <pre className="whitespace-pre-wrap font-mono text-[13px] text-paper/90 bg-white/[0.06] rounded-xl p-4 mb-4">
          {answered ? reply : "Tap an option above. Your reply will appear here."}
        </pre>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn !bg-white !text-ink min-h-[44px]"
            disabled={!answered}
            onClick={() => copyText("text", reply)}
          >
            {copied === "text" ? "Copied reply" : "Copy reply"}
          </button>
          <button
            type="button"
            className="btn-ghost !border-white/25 !bg-transparent !text-white hover:!bg-white/10 min-h-[44px]"
            disabled={!answered}
            onClick={() => copyText("link", returnUrl())}
          >
            {copied === "link" ? "Response link copied" : "Copy response link"}
          </button>
          <a
            className={`btn-ghost !border-white/25 !bg-transparent !text-white hover:!bg-white/10 min-h-[44px] ${answered ? "" : "pointer-events-none opacity-40"}`}
            href={`https://wa.me/?text=${encodeURIComponent(reply)}`}
            target="_blank"
            rel="noreferrer"
          >
            Send on WhatsApp
          </a>
        </div>
        <p className="text-[12px] text-paper/55 mt-4">
          Nothing you tap here is stored on any server. Your answers stay in your browser until you send them.
        </p>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-2xl px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-ink text-[15px]">
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-ink text-white text-[13px]">B</span>
            BriefReady
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Client Quick Reply</span>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-10">
        <p className="eyebrow mb-3">A few quick questions</p>
        <h1 className="display text-[32px] md:text-[44px] mb-8">
          Help confirm your project <span className="accent-serif">details</span>.
        </h1>
        <Suspense fallback={null}><Inner /></Suspense>
      </main>
    </div>
  );
}
