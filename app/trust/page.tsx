import Nav from "@/components/Nav";
import { SAMPLES } from "@/lib/samples";
import { analyze } from "@/lib/analyze";
import { localExtract } from "@/lib/local-engine";
import { verify } from "@/lib/verify";

export const metadata = { title: "Proof: how BriefReady checks itself" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const rows = await Promise.all(SAMPLES.map(async (s) => {
    const a = await analyze(s.text, { sampleId: s.id });
    const l = verify(s.text, localExtract(s.text));
    return { s, a, local: l };
  }));
  const totalChecked = rows.reduce((n, r) => n + r.a.quotesChecked, 0);
  const totalVerified = rows.reduce((n, r) => n + r.a.quotesVerified, 0);
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl px-5 pt-10 pb-24">
        <p className="eyebrow mb-4">Proof</p>
        <h1 className="display text-[44px] md:text-[64px] max-w-3xl">Every claim is <span className="accent-serif">checked</span> against the message.</h1>
        <p className="text-[18px] text-muted max-w-2xl mt-6 leading-relaxed">This page runs the five demo requests through the same checker the app uses. It runs live, on the server, every time it loads.</p>
        <div className="grid md:grid-cols-3 gap-4 mt-10">
          <div className="card-dark p-6"><p className="font-mono text-[11px] text-paper/50 uppercase tracking-wider">Quotes verified</p><p className="text-[56px] font-medium tracking-[-0.04em] leading-none mt-2">{totalVerified}<span className="text-paper/40 text-[28px]"> of {totalChecked}</span></p></div>
          <div className="card-light p-6 md:col-span-2"><p className="eyebrow mb-2">What is checked</p><p className="text-[15px] leading-relaxed">Every quote the model returns must appear in the client's message, character for character after light clean-up of case and spacing. A quote that does not appear is dropped, and the point goes back to Missing.</p></div>
        </div>
        <div className="mt-10 space-y-3">
          {rows.map(({ s, a }) => (
            <div key={s.id} className="card-light p-5 grid md:grid-cols-[1fr_auto] gap-4 items-center">
              <div><p className="font-medium">{s.label} <span className="font-mono text-[11px] text-muted ml-2">{s.lang}</span></p><p className="text-[14px] text-muted mt-1">{s.text.replace(/\n/g, " / ")}</p></div>
              <div className="flex gap-2 items-center font-mono text-[12px]"><span className="pill">{a.quotesVerified}/{a.quotesChecked} quotes</span><span className="pill">{a.readiness}% ready</span></div>
            </div>
          ))}
        </div>
        <div className="card-dark p-6 mt-10">
          <p className="eyebrow !text-paper/60 mb-3">Limits we state openly</p>
          <ul className="text-[14px] text-paper/80 space-y-2 leading-relaxed list-disc pl-5">
            <li>The five samples are labelled by hand. Their numbers show the checker works, not how accurate the model is on every message.</li>
            <li>Name hiding is pattern based and can miss names, especially Indian names. The app always shows a preview first.</li>
            <li>Tanglish and Hinglish spelling varies a lot, so matching is lenient on case and spacing only.</li>
            <li>Meanings of vague words are common readings, not facts about your project.</li>
          </ul>
        </div>
      </main>
    </>
  );
}
