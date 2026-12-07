import { Evidence, VerifiedItem } from "./types";

function normalise(s: string): { norm: string; map: number[] } {
  let norm = ""; const map: number[] = [];
  let lastSpace = true;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/\s/.test(ch)) { if (!lastSpace) { norm += " "; map.push(i); lastSpace = true; } continue; }
    if (/[‘’]/.test(ch)) { norm += "'"; map.push(i); lastSpace = false; continue; }
    if (/[“”]/.test(ch)) { norm += '"'; map.push(i); lastSpace = false; continue; }
    norm += ch.toLowerCase(); map.push(i); lastSpace = false;
  }
  return { norm, map };
}

// Finds where a quote sits in the text. Light normalisation only: case, spacing and curly quotes.
export function locate(text: string, quote: string): { start: number; end: number } | null {
  if (!quote.trim()) return null;
  const exact = text.indexOf(quote);
  if (exact >= 0) return { start: exact, end: exact + quote.length };
  const t = normalise(text), q = normalise(quote.trim());
  const at = t.norm.indexOf(q.norm);
  if (at < 0 || !q.norm) return null;
  const start = t.map[at];
  const end = t.map[at + q.norm.length - 1] + 1;
  return { start, end };
}

export function verify(text: string, ev: Evidence[]): { items: VerifiedItem[]; checked: number; verified: number } {
  const items: VerifiedItem[] = [];
  let checked = 0, verified = 0;
  for (const e of ev) {
    if (!e.quote) {
      if (e.status === "missing") items.push({ ...e });
      continue; // unclear or confirmed with no quote cannot be shown, so it is dropped
    }
    checked++;
    const loc = locate(text, e.quote);
    if (!loc) continue; // rejected: the quote is not in the message
    verified++;
    items.push({ ...e, quote: text.slice(loc.start, loc.end), start: loc.start, end: loc.end });
  }
  return { items, checked, verified };
}
