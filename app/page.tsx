import Link from "next/link";
import Nav from "@/components/Nav";

const steps = [
  ["Paste", "Drop in a WhatsApp, email or chat message. English, Tamil, Hindi, Marathi, Tanglish, Hinglish or Marathi typed in English letters."],
  ["Hide", "Names, phones, emails and links become placeholders in your browser. You check the preview."],
  ["Read", "An AI model lists what the client said, with exact quotes. Built-in rules take over if it is unavailable. Code checks every quote is really there."],
  ["Ask", "Rules score each point from 0 to 3 and rank the questions. Send them in the client's language."],
];

const faqs = [
  ["Does it make up details?", "No. The brief only holds what the client wrote. A quote that is not in the message is dropped, and everything else says “To be confirmed”."],
  ["Is my client's data safe?", "Private details are hidden in your browser before anything is sent. Nothing is stored. Name hiding can miss names, so you always see a preview first."],
  ["Which languages work?", "English, Tamil and Hindi (in their own script), Tanglish, Hinglish and Marathi written in English letters. Quotes stay in the original words. Questions can be sent in English, Tanglish, Hinglish, Marathi, Tamil or Hindi."],
  ["Who decides the score?", "Fixed rules in code, not the AI. The model only reports evidence, so the same message gives the same score."],
];

function Mock() {
  return (
    <div className="relative">
      <div className="card-light p-6 md:p-8 shadow-[0_30px_80px_-40px_rgba(13,13,12,.35)]">
        <p className="eyebrow mb-4">The request, marked up</p>
        <p className="text-[19px] leading-[2]">
          Hi anna, <span className="mark-confirmed">boutique ku website</span> venum. <span className="mark-unclear">Simple ah</span> irukanum, <span className="mark-unclear">Myntra madhiri</span> but cheaper look. <span className="mark-unclear">ASAP</span> pls. <span className="mark-missing">Budget pesalam.</span>
        </p>
        <p className="font-mono text-[12px] text-muted mt-4">5 of 5 quotes verified in the message</p>
        <div className="mt-5 rounded-2xl bg-cream border border-line p-4">
          <p className="text-[13px] text-muted mb-2">Ask first</p>
          <p className="text-[15px]">By “ASAP”, what date do you need it live?</p>
        </div>
      </div>
      <div className="card-dark p-5 w-[180px] mt-4 ml-auto md:mt-0 md:absolute md:-bottom-8 md:-right-8 md:rotate-[2deg]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-white/70">Readiness</p>
        <p className="text-[56px] leading-none font-medium tracking-[-0.05em] mt-1">19<span className="text-white/60 text-[26px]">%</span></p>
        <div aria-hidden className="h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden"><div className="h-full w-[19%] bg-flame" /></div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main" className="overflow-x-clip">
        <section className="mx-auto max-w-6xl px-5 pt-14 md:pt-20 pb-24">
          <p className="eyebrow mb-6">A clearer way to start client work</p>
          <h1 className="display text-[44px] sm:text-[72px] md:text-[96px] max-w-5xl">Know what the client <span className="accent-serif">meant.</span><br />Ask with direction.</h1>
          <div className="grid md:grid-cols-[1fr_1.1fr] gap-12 mt-14 items-start">
            <div>
              <p className="text-[19px] leading-relaxed max-w-md">Vague requests cost freelancers days of rework. BriefReady shows what is confirmed, what is unclear and what is missing, with the client's own words as proof.</p>
              <p className="text-[15px] text-muted leading-relaxed max-w-md mt-4">It scores each point, ranks what to ask first, and writes the questions in English, Tanglish, Hinglish, Marathi, Tamil or Hindi.</p>
              <div className="flex flex-wrap items-center gap-5 mt-8">
                <Link href="/app" className="btn !pl-7">Try it with a sample <span aria-hidden className="grid place-items-center w-7 h-7 rounded-full bg-flame text-ink text-[14px]">→</span></Link>
                <Link href="#how" className="text-[14px] underline underline-offset-4 text-muted hover:text-ink">See how it works</Link>
              </div>
              <p className="font-mono text-[12px] text-muted mt-6">No sign-up. Nothing is stored.</p>
            </div>
            <Mock />
          </div>
        </section>

        <section id="problem" className="mx-auto max-w-6xl px-5 py-24 border-t border-line">
          <p className="eyebrow mb-5">01 · The problem</p>
          <h2 className="display text-[40px] md:text-[64px] max-w-4xl">Five words. No scope. <span className="accent-serif">Days</span> of guessing.</h2>
          <div className="grid md:grid-cols-3 gap-4 mt-12">
            <div className="card-light p-7"><p className="text-[56px] leading-none font-medium tracking-[-0.04em]">47%</p><p className="text-[15px] mt-3 leading-relaxed">of unsuccessful projects missed their goals because requirements were handled badly.</p><p className="font-mono text-[11px] text-muted mt-3">PMI, Pulse of the Profession, 2014. Corporate projects.</p></div>
            <div className="card-light p-7"><p className="text-[56px] leading-none font-medium tracking-[-0.04em]">23.5M</p><p className="text-[15px] mt-3 leading-relaxed">gig workers expected in India by 2029-30, up from 7.7M in 2020-21.</p><p className="font-mono text-[11px] text-muted mt-3">NITI Aayog, June 2022.</p></div>
            <div className="card-dark p-7"><p className="text-[22px] leading-snug tracking-tight">“Build a modern website quickly.”</p><p className="text-[14px] text-white/75 mt-4 leading-relaxed">No pages, no content, no budget, no deadline. The freelancer has to guess.</p></div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-24 border-t border-line">
          <p className="eyebrow mb-5">02 · How it works</p>
          <h2 className="display text-[40px] md:text-[64px] max-w-4xl">Four steps from a messy message to <span className="accent-serif">clear</span> questions.</h2>
          <div className="grid md:grid-cols-4 gap-4 mt-12">
            {steps.map(([t, d], i) => (
              <div key={t} className="card-light p-6 min-h-[220px] flex flex-col">
                <span aria-hidden className="grid place-items-center w-9 h-9 rounded-full bg-ink text-flame text-[14px]">{i + 1}</span>
                <h3 className="text-[24px] tracking-tight font-medium mt-6">{t}</h3>
                <p className="text-[14px] text-muted leading-relaxed mt-2">{d}</p>
              </div>))}
          </div>
        </section>

        <section id="trust" className="px-5 py-24">
          <div className="mx-auto max-w-6xl card-dark p-8 md:p-14">
            <p className="eyebrow !text-white/70 mb-5">03 · Why you can trust it</p>
            <h2 className="display !text-paper text-[40px] md:text-[64px] max-w-4xl">It shows its <span className="accent-serif">proof</span>, and never guesses.</h2>
            <div className="grid md:grid-cols-2 gap-4 mt-12">
              {[
                ["Verified quotes", "Every Confirmed or Unclear point carries the client's exact words. Code checks they exist in the message."],
                ["Scores you can explain", "Each of 8 points is scored 0 to 3 by fixed rules. Questions are ranked by weight, not by mood."],
                ["Made for how India writes", "Tamil and Hindi script, Tanglish, Hinglish and Marathi (in English letters) requests work, and the questions can be sent back in the client's own language and script."],
                ["Private by default", "Phones, emails, links and names are hidden in your browser before the AI sees anything, and you see the preview. Nothing is stored."],
              ].map(([t, d]) => (
                <div key={t} className="rounded-3xl bg-white/[0.07] p-7"><h3 className="text-[22px] tracking-tight font-medium">{t}</h3><p className="text-[15px] text-white/75 leading-relaxed mt-2">{d}</p></div>))}
            </div>
            <Link href="/trust" className="inline-flex min-h-[44px] items-center mt-6 text-[15px] underline underline-offset-4 text-flame">See the live proof page →</Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-24">
          <p className="eyebrow mb-5">04 · Common questions</p>
          <h2 className="display text-[40px] md:text-[64px] max-w-3xl">Short answers.</h2>
          <div className="mt-10 divide-y divide-line border-y border-line">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-5"><summary className="flex justify-between items-center cursor-pointer text-[19px] tracking-tight list-none min-h-[44px] gap-4">{q}<span aria-hidden className="text-muted group-open:rotate-45 transition text-[24px]">+</span></summary><p className="text-[15px] text-muted leading-relaxed mt-3 max-w-2xl">{a}</p></details>))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-28 text-center">
          <h2 className="display text-[40px] md:text-[72px] max-w-4xl mx-auto">Stop guessing what they meant. <span className="accent-serif">Ask</span> the right thing first.</h2>
          <Link href="/app" className="btn !pl-8 mt-10">Try BriefReady <span aria-hidden className="grid place-items-center w-7 h-7 rounded-full bg-flame text-ink text-[14px]">→</span></Link>
        </section>
      </main>
      <footer className="border-t border-line px-5 py-8 text-[13px] text-muted">
        <div className="mx-auto max-w-6xl flex flex-wrap justify-between gap-3">
          <span>© 2026 BriefReady. Built by Team ADRIFT, Bannari Amman Institute of Technology, for CodeAstra India 2026.</span>
          <span>Sample requests are illustrative and written by the team.</span>
        </div>
      </footer>
    </>
  );
}
