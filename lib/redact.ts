export interface RedactHit { placeholder: string; original: string; type: string }
export interface Redaction { redacted: string; hits: RedactHit[]; map: Record<string, string> }

const ROLE_WORDS = new Set(["anna", "bhai", "sir", "madam", "bro", "sis", "akka", "thambi", "ji", "dada", "tai", "kaka", "saheb", "namaskar", "team", "there", "all", "everyone", "hi", "hello", "hey", "dear"]);

// Phones, emails and links use patterns. Names use a short greeting-and-"I'm" heuristic plus a user-editable list.
export function redact(text: string, extraNames: string[] = []): Redaction {
  const hits: RedactHit[] = [];
  const counts: Record<string, number> = {};
  const map: Record<string, string> = {};
  const seen = new Map<string, string>();
  const make = (type: string, original: string) => {
    const key = type + ":" + original.toLowerCase();
    if (seen.has(key)) return seen.get(key)!;
    counts[type] = (counts[type] || 0) + 1;
    const ph = `[${type}_${counts[type]}]`;
    seen.set(key, ph); map[ph] = original; hits.push({ placeholder: ph, original, type });
    return ph;
  };
  let t = text;
  t = t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (m) => make("EMAIL", m));
  t = t.replace(/\b(?:https?:\/\/|www\.)[^\s)]+/gi, (m) => make("LINK", m));
  t = t.replace(/(?<!\w)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, (m) => make("PHONE", m));
  t = t.replace(/(?<!\w)\+?\d[\d\s-]{8,}\d(?!\w)/g, (m) => make("PHONE", m));
  // "I'm Priya", "my name is Priya Sharma", "this is Priya", "Hi Priya,"
  t = t.replace(/\b(I'm|I am|my name is|this is|Hi|Hello|Hey|Dear)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g, (m, lead: string, name: string) => {
    if (ROLE_WORDS.has(name.toLowerCase())) return m;
    return `${lead} ${make("PERSON", name)}`;
  });
  t = t.replace(/\b(from|at|of)\s+([A-Z][\w&]+(?:\s+[A-Z][\w&]+){0,3})/g, (m, lead: string, name: string) => {
    if (/^(I|The|My|Our|India|Chennai|Mumbai|Delhi|Bangalore|Coimbatore)$/.test(name)) return m;
    return `${lead} ${make("COMPANY", name)}`;
  });
  for (const n of extraNames.map((s) => s.trim()).filter(Boolean)) {
    const re = new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    t = t.replace(re, (m) => make("PERSON", m));
  }
  return { redacted: t, hits, map };
}

export function restore(s: string, map: Record<string, string>): string {
  return s.replace(/\[(PERSON|COMPANY|PHONE|EMAIL|LINK)_\d+\]/g, (m) => map[m] ?? m);
}
