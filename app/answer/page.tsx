"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LANGS, type Lang, type Param } from "@/lib/types";
import { optionsFor, template } from "@/lib/questions";
import { LABELS, PARAMS } from "@/lib/rubric";

interface Payload { l: Lang; q: { p: Param; u?: string }[]; n?: string }

// Page wording in the client's language. Answers stay in the option wording so the sender's tool can read them.
const UI: Record<Lang, Record<string, string>> = {
  en: { title: "A few quick questions", intro: "{n} would like to confirm a few details before starting. Tap an answer, or type your own.", someone: "The person you are working with", q: "Question {i} of {t}", other: "Or type your own answer (optional)", answered: "Answered", reply: "Your reply", empty: "Tap an option above. Your reply will appear here.", wa: "Send on WhatsApp", copy: "Copy reply", link: "Copy answer link", progress: "{a} of {t} answered", privacy: "Nothing you tap is stored on any server. Your answers stay on this page until you send them." },
  ta: { title: "Sila quick questions", intro: "{n} start panra munnadi sila details confirm panna virumburaanga. Oru answer-ah tap pannunga, illa neengale type pannunga.", someone: "Unga project pannuravanga", q: "Kelvi {i} / {t}", other: "Illa unga answer type pannunga (optional)", answered: "Answer aachu", reply: "Unga reply", empty: "Mela oru option tap pannunga. Unga reply inge varum.", wa: "WhatsApp la anuppunga", copy: "Reply copy pannunga", link: "Answer link copy pannunga", progress: "{a} / {t} answer aachu", privacy: "Neenga tap pannradhu endha server-layum store aagadhu." },
  hi: { title: "Kuch chhote sawal", intro: "{n} kaam shuru karne se pehle kuch details confirm karna chahte hain. Koi jawab tap karein, ya apna likhein.", someone: "Aapka project banane wale", q: "Sawal {i} / {t}", other: "Ya apna jawab likhein (optional)", answered: "Jawab diya", reply: "Aapka jawab", empty: "Upar koi option tap karein. Aapka jawab yahan dikhega.", wa: "WhatsApp par bhejein", copy: "Jawab copy karein", link: "Answer link copy karein", progress: "{a} / {t} jawab diye", privacy: "Aap jo tap karte hain, woh kisi server par store nahi hota." },
  // Tamil and Hindi script page wording: to be checked by a native speaker, like lib/questions-native.ts.
  tamil: { title: "சில சிறிய கேள்விகள்", intro: "{n} வேலையைத் தொடங்கும் முன் சில விவரங்களை உறுதி செய்ய விரும்புகிறார். ஒரு பதிலைத் தட்டுங்கள், அல்லது நீங்களே எழுதுங்கள்.", someone: "உங்கள் project-ஐச் செய்பவர்", q: "கேள்வி {i} / {t}", other: "அல்லது உங்கள் பதிலை எழுதுங்கள் (விருப்பம்)", answered: "பதில் அளிக்கப்பட்டது", reply: "உங்கள் பதில்", empty: "மேலே ஒரு பதிலைத் தட்டுங்கள். உங்கள் பதில் இங்கே தெரியும்.", wa: "WhatsApp-ல் அனுப்புங்கள்", copy: "பதிலை copy செய்யுங்கள்", link: "பதில் link-ஐ copy செய்யுங்கள்", progress: "{a} / {t} பதில் அளிக்கப்பட்டது", privacy: "நீங்கள் தட்டுவது எந்த server-லும் சேமிக்கப்படாது." },
  hindi: { title: "कुछ छोटे सवाल", intro: "{n} काम शुरू करने से पहले कुछ बातें पक्की करना चाहते हैं। कोई जवाब चुनें, या अपना जवाब लिखें।", someone: "आपका project बनाने वाले", q: "सवाल {i} / {t}", other: "या अपना जवाब लिखें (ज़रूरी नहीं)", answered: "जवाब दिया", reply: "आपका जवाब", empty: "ऊपर कोई जवाब चुनें। आपका जवाब यहाँ दिखेगा।", wa: "WhatsApp पर भेजें", copy: "जवाब copy करें", link: "जवाब का link copy करें", progress: "{a} / {t} जवाब दिए", privacy: "आप जो चुनते हैं, वह किसी server पर सेव नहीं होता।" },
  mr: { title: "Kahi lahan prashna", intro: "{n} kaam suru karnyapurvi kahi details confirm karu ichhitat. Ek uttar tap kara, kinva swataha liha.", someone: "Tumcha project karnare", q: "Prashna {i} / {t}", other: "Kinva tumche uttar liha (optional)", answered: "Uttar dile", reply: "Tumche uttar", empty: "Var ek option tap kara. Tumche uttar ithe disel.", wa: "WhatsApp var pathva", copy: "Uttar copy kara", link: "Answer link copy kara", progress: "{a} / {t} uttar dile", privacy: "Tumhi je tap karta te konatyahi server var store hot nahi." },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));

function b64(obj: unknown) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(d: string | null): Payload | null {
  if (!d) return null;
  try {
    const s = d.replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(decodeURIComponent(escape(atob(s + "=".repeat((4 - (s.length % 4)) % 4)))));
    if (!Array.isArray(j.q)) return null;
    const q = j.q
      .filter((x: { p?: string; u?: unknown }) => PARAMS.includes(x.p as Param))
      .map((x: { p: Param; u?: unknown }) => ({ p: x.p, u: typeof x.u === "string" ? x.u.slice(0, 200) : undefined }))
      .slice(0, 8);
    const n = typeof j.n === "string" ? j.n.trim().slice(0, 60) : undefined;
    return { l: (LANGS.includes(j.l) ? j.l : "en") as Lang, q, n: n || undefined };
  } catch { return null; }
}

export default function Page() {
  // The payload sits after "#" (never sent to a server). Older links used ?d=, which still works.
  const [data, setData] = useState<Payload | null | undefined>(undefined);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [note, setNote] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  useEffect(() => {
    const read = () => setData(decode(new URLSearchParams(window.location.hash.slice(1)).get("d") ?? new URLSearchParams(window.location.search).get("d")));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const t = UI[data?.l ?? "en"];
  const say = (s: string) => { setToast(s); setTimeout(() => setToast(""), 1800); };
  const copy = async (v: string, done: string) => { try { await navigator.clipboard.writeText(v); say(done); } catch { say("Copy failed"); } };

  let body: React.ReactNode;
  if (data === undefined) {
    body = <p className="text-muted">Loading…</p>;
  } else if (!data || data.q.length === 0) {
    body = (
      <div className="card-light p-6">
        <h2 className="text-[17px] font-semibold">This question link is not valid.</h2>
        <p className="text-[15px] text-muted mt-1">It may have been cut off when it was copied. Please ask the sender for a new link.</p>
      </div>
    );
  } else {
    const text = (p: Param, u?: string) => template(p, data.l, !!u).replace("{q}", u ?? "");
    const valueFor = (p: Param) => [pick[p], note[p]?.trim()].filter(Boolean).join(" | ");
    const answers = data.q.map((x) => ({ p: x.p, v: valueFor(x.p) })).filter((x) => x.v);
    const reply = data.q.map((x, i) => `${i + 1}. ${LABELS[x.p]}: ${valueFor(x.p) || "(no answer)"}`).join("\n");
    const answered = answers.length > 0;
    const returnUrl = () => `${window.location.origin}/app#reply=${b64({ a: answers })}`;

    body = (
      <>
        <p className="text-[17px] leading-relaxed mb-6">{fill(t.intro, { n: data.n ?? t.someone })}</p>
        <div className="sticky top-0 z-10 -mx-4 px-4 py-2 bg-cream/95 backdrop-blur mb-4">
          <p className="text-[13px] font-mono text-muted mb-1">{fill(t.progress, { a: answers.length, t: data.q.length })}</p>
          <div className="h-1.5 rounded-full bg-line overflow-hidden" aria-hidden><div className="h-full bg-flame transition-all" style={{ width: `${(answers.length / data.q.length) * 100}%` }} /></div>
        </div>
        <div className="space-y-4">
          {data.q.map((x, i) => (
            <fieldset key={x.p} className="card-light p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="font-mono text-[12px] uppercase tracking-wider text-muted">{fill(t.q, { i: i + 1, t: data.q.length })}</p>
                {valueFor(x.p) && <span className="chip chip-confirmed"><span aria-hidden>✓</span>{t.answered}</span>}
              </div>
              <legend className="sr-only">{text(x.p, x.u)}</legend>
              <p aria-hidden className="text-[18px] font-medium leading-snug mb-4">{text(x.p, x.u)}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={text(x.p, x.u)}>
                {optionsFor(x.p, data.l).map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={pick[x.p] === o}
                    onClick={() => setPick({ ...pick, [x.p]: pick[x.p] === o ? "" : o })}
                    className={`rounded-xl border px-4 py-2 text-[15px] min-h-[48px] transition ${pick[x.p] === o ? "bg-ink text-white border-ink font-medium" : "border-line bg-white hover:border-ink"}`}>
                    {o}
                  </button>
                ))}
              </div>
              <label htmlFor={`n-${x.p}`} className="sr-only">{t.other}</label>
              <input id={`n-${x.p}`} value={note[x.p] ?? ""} onChange={(e) => setNote({ ...note, [x.p]: e.target.value })} placeholder={t.other} className="field mt-3" />
            </fieldset>
          ))}
        </div>

        <section className="card-dark p-5 sm:p-6 mt-6 mb-24 sm:mb-0" aria-labelledby="reply-h">
          <h2 id="reply-h" className="font-mono text-[12px] uppercase tracking-wider text-white/75 mb-3">{t.reply}</h2>
          <pre className="whitespace-pre-wrap font-mono text-[14px] text-white/90 bg-white/[0.08] rounded-xl p-4 mb-4">{answered ? reply : t.empty}</pre>
          <div className="hidden sm:flex flex-wrap gap-3">
            <a className={`btn !bg-flame !text-ink hover:!bg-[#f5b45a] ${answered ? "" : "pointer-events-none opacity-40"}`} aria-disabled={!answered} href={`https://wa.me/?text=${encodeURIComponent(reply)}`} target="_blank" rel="noreferrer">{t.wa}</a>
            <button type="button" className="btn-ghost !bg-transparent !text-white !border-white/40 hover:!bg-white/10" disabled={!answered} onClick={() => copy(reply, "✓")}>{t.copy}</button>
            <button type="button" className="btn-ghost !bg-transparent !text-white !border-white/40 hover:!bg-white/10" disabled={!answered} onClick={() => copy(returnUrl(), "✓")}>{t.link}</button>
          </div>
          <p className="text-[13px] text-white/70 mt-4">{t.privacy}</p>
        </section>

        {/* Phone: send bar always in reach */}
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-20 border-t border-line bg-cream/95 backdrop-blur px-4 py-3 flex gap-2">
          <a className={`btn flex-1 ${answered ? "" : "pointer-events-none opacity-40"}`} aria-disabled={!answered} href={`https://wa.me/?text=${encodeURIComponent(reply)}`} target="_blank" rel="noreferrer">{t.wa}</a>
          <button type="button" className="btn-ghost" disabled={!answered} onClick={() => copy(reply, "✓")}>{t.copy}</button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto max-w-2xl px-4 sm:px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-ink text-[15px] min-h-[44px]">
            <span aria-hidden className="grid place-items-center w-7 h-7 rounded-lg bg-ink text-flame text-[13px]">B</span>
            BriefReady
          </Link>
        </div>
      </header>
      <main id="main" lang={data?.l === "tamil" ? "ta" : data?.l === "hindi" ? "hi" : "en"} className="mx-auto max-w-2xl px-4 sm:px-5 py-8 sm:py-10">
        <h1 className="display text-[30px] sm:text-[40px] mb-3">{t.title}</h1>
        {body}
      </main>
      <div role="status" aria-live="polite" className="sr-only">{toast && "Copied"}</div>
      {toast && <div aria-hidden className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-ink text-white px-4 py-2 text-[14px]">{toast === "✓" ? "Copied" : toast}</div>}
    </div>
  );
}
