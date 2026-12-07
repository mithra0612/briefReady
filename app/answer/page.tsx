"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Lang, Param } from "@/lib/types";
import { BANK, OPTIONS } from "@/lib/questions";
import { LABELS, PARAMS } from "@/lib/rubric";

interface Payload { l: Lang; q: { p: Param; u?: string }[] }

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
  const [copied, setCopied] = useState(false);

  if (!data || data.q.length === 0) return <p className="text-[16px]">This link is not valid. Please ask the sender for a new one.</p>;

  const text = (p: Param, u?: string) => {
    const b = BANK[p]; const t = u && b.unclear ? b.unclear[data.l] : b.missing[data.l];
    return t.replace("{q}", u ?? "");
  };
  const reply = data.q.map((x, i) => `${i + 1}. ${LABELS[x.p]}: ${[pick[x.p], note[x.p]].filter(Boolean).join(" | ") || "(no answer)"}`).join("\n");
  const answered = data.q.some((x) => pick[x.p] || note[x.p]);

  return (
    <div className="space-y-5">
      {data.q.map((x, i) => (
        <section key={x.p} className="card-light p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2">Question {i + 1} of {data.q.length}</p>
          <p className="text-[18px] leading-snug mb-4">{text(x.p, x.u)}</p>
          <div className="flex flex-wrap gap-2">
            {OPTIONS[x.p].map((o) => (
              <button key={o} onClick={() => setPick({ ...pick, [x.p]: pick[x.p] === o ? "" : o })}
                className={`rounded-full border px-4 py-2 text-[14px] transition ${pick[x.p] === o ? "bg-ink text-paper border-ink" : "border-line bg-cream/60 hover:border-ink"}`}>{o}</button>
            ))}
          </div>
          <input value={note[x.p] ?? ""} onChange={(e) => setNote({ ...note, [x.p]: e.target.value })} placeholder="Or type your own answer (optional)"
            className="mt-3 w-full rounded-full border border-line bg-cream/60 px-4 py-2 text-[14px] outline-none focus:border-ink" />
        </section>
      ))}
      <section className="card-dark p-6">
        <p className="eyebrow !text-paper/60 mb-3">Your reply</p>
        <pre className="whitespace-pre-wrap font-mono text-[13px] text-paper/85 mb-4">{answered ? reply : "Tap an answer above. Your reply will appear here."}</pre>
        <div className="flex flex-wrap gap-3">
          <button className="btn !bg-paper !text-ink" disabled={!answered} onClick={async () => { await navigator.clipboard.writeText(reply); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy reply"}</button>
          <a className={`btn-ghost !border-paper/30 !text-paper ${answered ? "" : "pointer-events-none opacity-40"}`} href={`https://wa.me/?text=${encodeURIComponent(reply)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        </div>
        <p className="text-[12px] text-paper/45 mt-4">Nothing you tap here is stored. It only becomes a message you send yourself.</p>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <p className="eyebrow mb-4">A few quick questions</p>
      <h1 className="display text-[40px] md:text-[52px] mb-8">Help us get your project <span className="accent-serif">right</span>.</h1>
      <Suspense fallback={null}><Inner /></Suspense>
    </main>
  );
}
