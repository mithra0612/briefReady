// Runs analyze() on every request in tests/fixtures/real-inputs.ts and prints what the engine found.
// Run with: npx tsx scripts/run-inputs.ts
// With no LLM_* variables set, analyze() uses the local rule-based engine.
import { analyze } from "../lib/analyze";
import { REAL_INPUTS } from "../tests/fixtures/real-inputs";

(async () => {
  console.log(`run-inputs: ${REAL_INPUTS.length} inputs, ${new Date().toISOString()}`);
  for (const input of REAL_INPUTS) {
    const a = await analyze(input.text);
    console.log("");
    console.log(`id: ${input.id}  lang: ${input.lang}`);
    console.log(`  engine: ${a.engine}  projectType: ${a.projectType}  readiness: ${a.readiness}%`);
    console.log(`  items: ${a.items.map((i) => `${i.param}:${i.status}${i.quote ? `("${i.quote}")` : ""}`).join(" | ")}`);
    console.log(`  vague: ${a.vague.length ? a.vague.map((v) => `"${v.word}"`).join(", ") : "(none)"}`);
    console.log(`  clashes: ${a.clashes.length ? a.clashes.map((c) => c.message).join("; ") : "(none)"}`);
    console.log(`  quotes: ${a.quotesVerified}/${a.quotesChecked} verified`);
  }
})();
