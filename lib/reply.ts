import { Evidence, Param, Status } from "./types";
import { LABELS, PARAMS } from "./rubric";
import { findVague } from "./vague";
import { OPTIONS } from "./questions";
import { OPTIONS_NATIVE } from "./questions-native";

// The answer loop appends "Client reply:" followed by lines such as "1. Budget: ₹10,000 to ₹25,000".
// Each answer is kept whole, so a range is never cut down to one end of it.
export const REPLY_MARKER = "Client reply:";

// Tap options that do not settle the decision. Exact strings from OPTIONS in questions.ts.
// The Tamil and Hindi script options at the same position count the same way.
function withNative(english: string[]): Set<string> {
  const out = new Set(english);
  for (const p of PARAMS) {
    OPTIONS[p].forEach((o, i) => {
      if (!out.has(o.toLowerCase())) return;
      for (const s of ["taScript", "hiScript"] as const) out.add(OPTIONS_NATIVE[s][p][i].toLowerCase());
    });
  }
  return out;
}
const DEFERRED = withNative(["not sure", "not sure, please suggest", "let us discuss", "i will explain", "something else, i will explain", "i will send examples"]);
const PARTIAL = withNative(["flexible", "i will provide some"]);

export interface ReplyAnswer { param: Param; value: string }

export function parseReply(text: string): ReplyAnswer[] {
  const at = text.indexOf(REPLY_MARKER);
  if (at < 0) return [];
  const out: ReplyAnswer[] = [];
  for (const line of text.slice(at).split(/\r?\n/)) {
    const m = line.match(/^\s*(?:\d+[.)]\s*)?([^:]{2,40}):\s*(.+?)\s*$/);
    if (!m) continue;
    const param = PARAMS.find((p) => LABELS[p].toLowerCase() === m[1].trim().toLowerCase());
    const value = m[2];
    if (param && value && value !== "(no answer)") out.push({ param, value });
  }
  return out;
}

function partStatus(part: string): Status {
  const k = part.trim().toLowerCase();
  if (DEFERRED.has(k)) return "missing";
  if (PARTIAL.has(k) || findVague(part).length) return "unclear";
  return "confirmed";
}

const RANK: Record<Status, number> = { missing: 0, unclear: 1, confirmed: 2 };

// One evidence item per answered parameter, quoting the whole answer.
export function replyEvidence(text: string): Evidence[] {
  return parseReply(text).map(({ param, value }) => {
    const status = value.split(" | ").map(partStatus).reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
    return { param, status, quote: value };
  });
}

// Drops extracted quotes that are only a fragment of a client answer (for example "₹10,000" out of
// "₹10,000 to ₹25,000"), unless the same words also appear in the original request.
export function withReplyAnswers(text: string, ev: Evidence[]): Evidence[] {
  const answers = replyEvidence(text);
  if (!answers.length) return ev;
  const original = text.slice(0, text.indexOf(REPLY_MARKER)).toLowerCase();
  const kept = ev.filter((e) => {
    if (!e.quote) return true;
    const q = e.quote.toLowerCase();
    if (original.includes(q)) return true;
    return !answers.some((a) => a.quote!.toLowerCase().includes(q));
  });
  return [...kept, ...answers];
}
