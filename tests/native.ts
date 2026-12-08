// Checks that the native-script question bank matches BANK, HEAD/TAIL and OPTIONS in lib/questions.ts.
// Run with: npx tsx tests/native.ts
import assert from "node:assert/strict";
import { BANK, OPTIONS } from "../lib/questions";
import { BANK_NATIVE, HEAD_NATIVE, OPTIONS_NATIVE, Script, TAIL_NATIVE } from "../lib/questions-native";

const SCRIPTS: Script[] = ["taScript", "hiScript"];
const LETTERS: Record<Script, RegExp> = { taScript: /[஀-௿]/, hiScript: /[ऀ-ॿ]/ };
const params = Object.keys(BANK).sort();

for (const s of SCRIPTS) {
  const native = BANK_NATIVE[s];

  // Every Param in BANK has a native entry, and there are no extra ones.
  assert.deepEqual(Object.keys(native).sort(), params, `${s}: params differ from BANK`);

  for (const p of params) {
    const base = BANK[p as keyof typeof BANK];
    const n = native[p as keyof typeof native];

    // Same keys as BANK: missing always, unclear only where BANK has one.
    assert.deepEqual(Object.keys(n).sort(), Object.keys(base).sort(), `${s}.${p}: keys differ from BANK`);
    assert.ok(n.missing.trim(), `${s}.${p}.missing is empty`);
    assert.match(n.missing, LETTERS[s], `${s}.${p}.missing has no ${s} letters`);
    assert.ok(!n.missing.includes("{q}"), `${s}.${p}.missing must not contain {q}`);

    if (base.unclear) {
      assert.ok(n.unclear, `${s}.${p}.unclear is missing`);
      assert.ok(n.unclear.includes("{q}"), `${s}.${p}.unclear must contain {q}`);
      assert.match(n.unclear, LETTERS[s], `${s}.${p}.unclear has no ${s} letters`);
    }

    // Same number of tap options, in every list, as OPTIONS.
    const opts = OPTIONS_NATIVE[s][p as keyof typeof OPTIONS];
    assert.equal(opts.length, OPTIONS[p as keyof typeof OPTIONS].length, `${s}.${p}: option count differs from OPTIONS`);
    assert.ok(opts.every((o) => o.trim()), `${s}.${p}: empty option`);
  }

  assert.deepEqual(Object.keys(OPTIONS_NATIVE[s]).sort(), Object.keys(OPTIONS).sort(), `${s}: OPTIONS params differ`);
  assert.match(HEAD_NATIVE[s], LETTERS[s], `${s}: HEAD_NATIVE missing or wrong script`);
  assert.match(TAIL_NATIVE[s], LETTERS[s], `${s}: TAIL_NATIVE missing or wrong script`);

  console.log(`ok ${s}:`, BANK_NATIVE[s].timeline.unclear!.replace("{q}", "ASAP"));
}
console.log("NATIVE OK");
