import { analyze } from "../lib/analyze";
import { SAMPLES } from "../lib/samples";
import { verify } from "../lib/verify";
import { redact, restore } from "../lib/redact";
import { questionText } from "../lib/questions";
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

  // 3. Fake quote is rejected
  const v = verify("Build a website.", [{ param: "deliverables", status: "confirmed", quote: "website" }, { param: "budget", status: "confirmed", quote: "50k budget" }]);
  assert.equal(v.checked, 2); assert.equal(v.verified, 1);
  console.log("ok fake quote rejected");

  // 4. Local engine on pasted text (no model)
  const l = await analyze("Hi, I need a website for my shop. Around 5 pages, budget 20k, needed by Friday.");
  console.log("local:", l.engine, l.readiness + "%", l.items.map((i) => i.param + ":" + i.status + (i.quote ? "(" + i.quote + ")" : "")).join(" | "));
  assert.equal(l.quotesChecked, l.quotesVerified);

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

  // 6. Questions in 3 languages
  for (const lang of ["en", "ta", "hi"] as const) console.log(lang, questionText({ param: "timeline", kind: "must", unclearQuote: "ASAP" }, lang));
  console.log("ALL OK");
})();
