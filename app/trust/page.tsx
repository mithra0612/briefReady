import Nav from "@/components/Nav";
import { SAMPLES } from "@/lib/samples";
import { analyze } from "@/lib/analyze";
import { localExtract } from "@/lib/local-engine";
import { verify } from "@/lib/verify";
import { scoreItems, readiness } from "@/lib/score";
import { detectProjectType } from "@/lib/rubric";

export const metadata = { title: "BriefReady: proof and limits" };
export const dynamic = "force-dynamic";

// A quote that is not in the message, checked live on every page load.
const FAKE = { text: "Build a modern website quickly.", quote: "budget of ₹50,000" };

export default async function Page() {
  const rows = await Promise.all(SAMPLES.map(async (s) => {
    try {
      const a = await analyze(s.text, { sampleId: s.id });
      const l = verify(s.text, localExtract(s.text));
      const localReady = readiness(scoreItems(l.items), detectProjectType(s.text));
      return { s, a, local: { checked: l.checked, verified: l.verified, readiness: localReady }, error: false as const };
    } catch {
      return { s, error: true as const };
    }
  }));
  const ok = rows.filter((r) => !r.error) as Extract<(typeof rows)[number], { error: false }>[];
  const checked = ok.reduce((n, r) => n + r.a.quotesChecked, 0);
  const verified = ok.reduce((n, r) => n + r.a.quotesVerified, 0);
  const fake = verify(FAKE.text, [{ param: "deliverables", status: "confirmed", quote: "website" }, { param: "budget", status: "confirmed", quote: FAKE.quote }]);

  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-5xl px-4 sm:px-5 pt-10 pb-24">
        <p className="eyebrow mb-4">Proof and limits</p>
        <h1 className="display text-[36px] sm:text-[48px] md:text-[60px] max-w-3xl">Every quote is <span className="accent-serif">checked</span> against the message.</h1>
        <p className="text-[18px] max-w-2xl mt-6 leading-relaxed">
          <strong>Read this first:</strong> the {SAMPLES.length} requests below were written and labelled by the team. They show that the checker works. They do not measure how accurate the AI model is on messages it has not seen.
        </p>
        <p className="text-[16px] text-muted max-w-2xl mt-3 leading-relaxed">This page runs live on the server every time it loads, using the same code as the tool.</p>

        <div className="grid md:grid-cols-3 gap-4 mt-10">
          <div className="card-dark p-6">
            <p className="font-mono text-[12px] text-white/75 uppercase tracking-wider">Sample quotes found word for word</p>
            <p className="text-[52px] font-semibold tracking-[-0.04em] leading-none mt-2">{verified}<span className="text-white/60 text-[26px]"> of {checked}</span></p>
          </div>
          <div className="card-light p-6 md:col-span-2">
            <h2 className="text-[17px] font-semibold">Live test: an invented quote</h2>
            <p className="text-[15px] mt-2 leading-relaxed">Message: &ldquo;{FAKE.text}&rdquo;. We pretend the AI claimed the client said &ldquo;{FAKE.quote}&rdquo;.</p>
            <p className="text-[15px] mt-2">
              Result: {fake.verified} of {fake.checked} quotes kept.{" "}
              {fake.items.some((i) => i.quote === FAKE.quote)
                ? <span className="chip chip-missing">Check failed: invented quote kept</span>
                : <span className="chip chip-confirmed"><span aria-hidden>✓</span> Invented quote dropped</span>}
            </p>
          </div>
        </div>

        <h2 className="text-[22px] font-semibold tracking-tight mt-12">The samples</h2>
        <p className="text-[15px] text-muted mt-1">Hand-labelled evidence, and what the built-in rules find on their own without the model.</p>
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.s.id} className="card-light p-5 grid md:grid-cols-[1fr_auto] gap-4 items-center">
              <div className="min-w-0">
                <p className="font-semibold">{r.s.label} <span className="font-mono text-[12px] text-muted ml-2">{r.s.lang}</span></p>
                <p className="text-[15px] text-muted mt-1 break-words">{r.s.text.replace(/\n/g, " / ")}</p>
              </div>
              {r.error ? (
                <span className="chip chip-missing">This sample failed to run</span>
              ) : (
                <div className="flex flex-wrap gap-2 font-mono text-[12px]">
                  <span className="pill">Labelled: {r.a.quotesVerified}/{r.a.quotesChecked} quotes · {r.a.readiness}%</span>
                  <span className="pill">Rules only: {r.local.verified}/{r.local.checked} quotes · {r.local.readiness}%</span>
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="card-dark p-6 mt-10">
          <h2 className="font-mono text-[12px] uppercase tracking-wider text-white/75 mb-3">Other limits we state openly</h2>
          <ul className="text-[15px] text-white/90 space-y-2 leading-relaxed list-disc pl-5">
            <li>Name hiding is pattern based. It misses names that are not after &ldquo;Hi&rdquo;, &ldquo;Dear&rdquo;, &ldquo;I&apos;m&rdquo; and similar words, so the tool always shows a preview and lets you add names.</li>
            <li>Quote matching ignores case, spacing and curly quotes only. A quote the AI paraphrased or translated is dropped, even if it means the same thing.</li>
            <li>The built-in rules know a fixed list of words in English, Tanglish, Hinglish, Marathi, Tamil and Hindi script. They find less than the model.</li>
            <li>Meanings shown for vague words are common readings, not facts about the project.</li>
          </ul>
        </div>
      </main>
    </>
  );
}
