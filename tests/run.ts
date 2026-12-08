import { analyze } from "../lib/analyze";
import { SAMPLES } from "../lib/samples";
import { verify } from "../lib/verify";
import { redact, restore } from "../lib/redact";
import { clientMessage, optionsFor, questionText } from "../lib/questions";
import assert from "node:assert/strict";

(async () => {
  // 1. Tanglish example must match the figures used in the deck: 10 of 54 = 19%
  const s2 = SAMPLES[1];
  const a = await analyze(s2.text, { sampleId: "s2" });
  assert.equal(a.readiness, 19);
  assert.deepEqual(a.questions.filter((q) => q.kind === "must").map((q) => q.param), ["scope", "budget", "timeline"]);
  assert.equal(a.quotesChecked, a.quotesVerified);
  console.log("ok sample s2:", a.readiness + "%", a.questions.map((q) => q.param).join(","));

  // 2. Every sample: all quotes verify, nothing crashes
  for (const s of SAMPLES) {
    const r = await analyze(s.text, { sampleId: s.id });
    assert.equal(r.quotesChecked, r.quotesVerified, s.id);
    console.log("ok", s.id, r.projectType, r.readiness + "%", "clashes:", r.clashes.length, "vague:", r.vague.length);
  }

  // 2b. One-click samples: redaction must leave each sample unchanged, or it would miss its labelled evidence
  for (const s of SAMPLES) assert.equal(redact(s.text).redacted, s.text, `${s.id} is changed by redaction`);
  console.log("ok samples survive redaction unchanged");

  // 3. Fake quote is rejected
  const v = verify("Build a website.", [{ param: "deliverables", status: "confirmed", quote: "website" }, { param: "budget", status: "confirmed", quote: "50k budget" }]);
  assert.equal(v.checked, 2); assert.equal(v.verified, 1);
  console.log("ok fake quote rejected");

  // 4. Local engine on pasted text (no model)
  const l = await analyze("Hi, I need a website for my shop. Around 5 pages, budget 20k, needed by Friday.");
  console.log("local:", l.engine, l.readiness + "%", l.items.map((i) => i.param + ":" + i.status + (i.quote ? "(" + i.quote + ")" : "")).join(" | "));
  assert.equal(l.quotesChecked, l.quotesVerified);

  // 4b. Local engine reads Hindi (Devanagari) and Tamil script when no model is available
  const hiN = await analyze("मुझे एक वेबसाइट चाहिए जल्दी, बजट 20000, 5 पेज");
  const taN = await analyze("எனக்கு ஒரு வெப்சைட் வேணும், சீக்கிரம். 5 பக்கங்கள், பட்ஜெட் 15000.");
  for (const [name, r] of [["hindi", hiN], ["tamil", taN]] as const) {
    assert.equal(r.engine, "local"); assert.equal(r.projectType, "website", name);
    assert.equal(r.quotesChecked, r.quotesVerified, name);
    for (const p of ["deliverables", "scope", "budget"] as const) assert.ok(r.scores[p] >= 2, `${name} ${p} confirmed`);
    assert.equal(r.scores.timeline, 1, `${name} vague timeline stays unclear`);
  }
  assert.ok(hiN.items.some((i) => i.quote === "बजट 20000"), "no trailing comma in the quote");
  console.log("ok native script (local rules): hindi", hiN.readiness + "%, tamil", taN.readiness + "%");

  // 4c. Gaps found in real-input testing (docs/testing.md, Mouleeswaran P), fixed in the built-in rules
  const q = async (t: string) => (await analyze(t)).items.map((i) => `${i.param}:${i.status}:${i.quote ?? ""}`);
  assert.ok((await q("Bro tuition centre ku app venum. Photos naan tharen.")).includes("content:confirmed:Photos naan tharen"), "gap 2");
  assert.ok((await q("Need a gym app. Launch is next week but budget is flexible.")).includes("budget:missing:budget is flexible"), "gap 3");
  const g4 = await q("Bro tuition centre ku app venum. Students should be able to see marks.");
  assert.ok(!g4.some((x) => x.startsWith("deliverables") && x.includes("should be able")), "gap 4: not a deliverable");
  const g5 = await q("Need an e-commerce store with 50 products.");
  assert.equal(g5.filter((x) => x.startsWith("deliverables:confirmed")).length, 1, "gap 5: no duplicate");
  assert.ok((await q("I need a website. I will provide the photos and menu text.")).includes("content:confirmed:I will provide the photos and menu text"), "gap 6");
  const g7 = await analyze("Need an e-commerce store with 50 products, payments and login. Budget only 5k and needed in 3 days.");
  assert.equal(g7.clashes.length, 2, "gap 7: small budget and short deadline both flagged");
  const g1 = await q("வணக்கம், என் துணிக்கடைக்கு ஒரு இணையதளம் வேண்டும். எளிமையாக இருக்க வேண்டும். விலை எவ்வளவு?");
  assert.ok(g1.includes("style:unclear:எளிமையாக") && g1.includes("budget:missing:விலை எவ்வளவு?"), "gap 1 tamil");
  console.log("ok real-input testing gaps 1-7 fixed");

  // 5. Redaction round trip
  const r = redact("Hi Priya, I'm Priya Sharma from Sunrise Boutique. Call 98765 43210 or mail priya@sunrise.in, see https://sunrise.in");
  console.log(r.redacted);
  assert.ok(!/98765|priya@|sunrise\.in/i.test(r.redacted.replace(/\[.*?\]/g, "")));
  assert.ok(restore(r.redacted, r.map).includes("98765 43210"));
  console.log("ok redaction", r.hits.map((h) => h.placeholder).join(" "));

  // 5b. Answer loop keeps client answers whole: a range is never cut to one end
  const loop = await analyze(`${s2.text}\n\nClient reply:\n1. Scope size: 4 to 8 pages\n2. Budget: ₹10,000 to ₹25,000\n3. Timeline: Within 2 weeks\n4. Content: Not sure\n5. Style and look: Flexible`);
  const conf = (p: string) => loop.items.filter((i) => i.param === p && i.status === "confirmed").map((i) => i.quote);
  assert.deepEqual(conf("scope"), ["4 to 8 pages"]);
  assert.deepEqual(conf("budget"), ["₹10,000 to ₹25,000"]);
  assert.deepEqual(conf("timeline"), ["Within 2 weeks"]);
  assert.equal(loop.scores.content, 0, "'Not sure' must not count as an answer");
  assert.equal(loop.scores.style, 1, "'Flexible' stays unclear");
  assert.equal(loop.quotesChecked, loop.quotesVerified);
  console.log("ok answer loop keeps ranges whole:", a.readiness + "% ->", loop.readiness + "%");

  // 5c. Model path, with fetch stubbed (no network, no key). Covers success, fabricated quotes,
  //     one retry on invalid JSON, and fallback to local rules on errors.
  const realFetch = globalThis.fetch;
  const env = { ...process.env };
  process.env.LLM_BASE_URL = "https://model.test/v1"; process.env.LLM_API_KEY = "test"; process.env.LLM_MODEL = "test-model";
  const reply = (content: string, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
  let calls = 0;
  const stub = (fn: () => Response | Promise<Response>) => { calls = 0; globalThis.fetch = (async () => { calls++; return fn(); }) as typeof fetch; };
  const unseen = "Need a website for my bakery, 5 pages, by 20 Jan.";
  try {
    stub(() => reply(JSON.stringify({ items: [
      { param: "deliverables", status: "confirmed", quote: "website for my bakery" },
      { param: "scope", status: "confirmed", quote: "5 pages" },
      { param: "budget", status: "confirmed", quote: "budget 50k" }, // fabricated: not in the message
    ] })));
    let m = await analyze(unseen);
    assert.equal(m.engine, "model"); assert.equal(m.model, "test-model"); assert.equal(calls, 1);
    assert.equal(m.quotesChecked, 3); assert.equal(m.quotesVerified, 2);
    assert.equal(m.scores.budget, 0, "fabricated quote must not count");
    console.log("ok model path: fabricated quote dropped");

    // Guard: the model calls vague wording "confirmed"; code downgrades it to unclear
    stub(() => reply(JSON.stringify({ items: [
      { param: "deliverables", status: "confirmed", quote: "boutique ku website" },
      { param: "timeline", status: "confirmed", quote: "ASAP pls" },
      { param: "style", status: "confirmed", quote: "Simple ah irukanum" },
      { param: "budget", status: "confirmed", quote: "Budget pesalam" },
    ] })));
    m = await analyze(s2.text);
    assert.equal(m.scores.timeline, 1); assert.equal(m.scores.style, 1); assert.equal(m.scores.deliverables, 2);
    assert.equal(m.scores.budget, 0, "a budget with no amount is not confirmed");
    console.log("ok model path: vague wording marked confirmed is downgraded to unclear");

    let n = 0;
    stub(() => reply(n++ === 0 ? "not json" : JSON.stringify({ items: [{ param: "scope", status: "confirmed", quote: "5 pages" }] })));
    m = await analyze(unseen);
    assert.equal(m.engine, "model"); assert.equal(calls, 2);
    console.log("ok model path: one retry on invalid JSON");

    stub(() => reply("still not json"));
    m = await analyze(unseen);
    assert.equal(m.engine, "local"); assert.equal(m.modelFailed, true); assert.equal(calls, 2);
    stub(() => reply("", 500));
    m = await analyze(unseen);
    assert.equal(m.engine, "local"); assert.equal(calls, 1, "HTTP errors are not retried");
    stub(() => { throw new Error("network down"); });
    m = await analyze(unseen);
    assert.equal(m.engine, "local"); assert.equal(m.modelFailed, true);
    console.log("ok model path: falls back to local rules on bad JSON, HTTP 500 and network error");
  } finally {
    globalThis.fetch = realFetch;
    for (const k of ["LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"]) { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  }

  // 5d. Tamil and Hindi script questions (text by Mouleeswaran P, lib/questions-native.ts)
  const ask = [{ param: "timeline", kind: "must", unclearQuote: "ASAP" } as const, { param: "budget", kind: "must" } as const];
  const taMsg = clientMessage([...ask], "tamil"), hiMsg = clientMessage([...ask], "hindi");
  assert.match(taMsg, /[஀-௿]/); assert.match(hiMsg, /[ऀ-ॿ]/);
  assert.ok(taMsg.includes("“ASAP”") && hiMsg.includes("“ASAP”"), "client's own word kept in native question");
  assert.equal(optionsFor("budget", "tamil").length, optionsFor("budget", "en").length);
  // A Tamil "Not sure" tap answer must not count as a decision
  const notSure = optionsFor("content", "tamil")[optionsFor("content", "en").indexOf("Not sure")];
  const nat = await analyze(`${s2.text}\n\nClient reply:\n1. Content: ${notSure}\n2. Budget: ${optionsFor("budget", "tamil")[1]}`);
  assert.equal(nat.scores.content, 0, "Tamil 'not sure' stays missing");
  assert.equal(nat.scores.budget, 3, "Tamil budget range confirmed");
  console.log("ok tamil and hindi script questions:", taMsg.split("\n")[2]);

  // 6. Questions in 3 languages
  for (const lang of ["en", "ta", "hi"] as const) console.log(lang, questionText({ param: "timeline", kind: "must", unclearQuote: "ASAP" }, lang));
  console.log("ALL OK");
})();
