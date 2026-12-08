import { Clash, VagueHit } from "./types";

interface Entry { re: RegExp; readings: string[] }

// Hand-written list. Includes Tamil-English, Hindi-English and Marathi (Roman script) chat phrasing.
export const VAGUE: Entry[] = [
  { re: /\bmodern\b/gi, readings: ["Clean and minimal", "Bold, with animation", "Simply up to date with current trends"] },
  { re: /\b(quickly|asap|urgent(?:ly)?|romba urgent|jaldi|lavkar|lavkarat lavkar|fast|soon|right away)\b/gi, readings: ["A fixed calendar date", "Within a few days", "Soon, but flexible"] },
  { re: /\b(simple(?: ah| sa)?|sadha|sadhi|sopa|basic|nothing fancy|bas simple)\b/gi, readings: ["Few pages and features", "Easy for visitors to use", "Low cost and basic"] },
  { re: /\b(premium|luxury|classy|high[- ]end)\b/gi, readings: ["A luxury look and feel", "High quality photos and copy", "A higher price tier"] },
  { re: /\b(fresh|catchy|clean|minimal(?:ist)?|attractive|beautiful|nice|good looking|jhakkas|changla|chaan)\b/gi, readings: ["A bright, new colour palette", "Uncluttered layout", "Different from competitors"] },
  { re: /\b(thoda sa|thoda|little bit|konjam|thodasa|thode)\b/gi, readings: ["A small amount of work", "A few features only", "A small budget"] },
  { re: /\b(?:like|similar to|just like)\s+[A-Z][\w]+(?:\s+but\s+\w+)?|\b[A-Z][\w]+\s+(?:madhiri|jaisa|jaise|sarkha|sarkhi|sarkhe)(?:\s+but\s+\w+(?:\s+\w+)?)?/g, readings: ["The same layout and features", "Only a similar look", "The same feel at a smaller scale"] },
  { re: /\b(this month end|end of the month|next week|before launch|by launch|soon after|mahinya chya shevti|\w+ aadhi)\b/gi, readings: ["A specific date, which we need", "A rough window", "Tied to something else that may move"] },
  { re: /\b(user[- ]friendly|intuitive|seamless|smooth|professional)\b/gi, readings: ["Few clicks to finish a task", "Matches an app they already know", "Looks trustworthy"] },
  // Hindi (Devanagari) and Tamil script. No \b: JS word boundaries only understand Latin letters.
  { re: /मॉडर्न|आधुनिक|மாடர்ன்|நவீன/g, readings: ["Clean and minimal", "Bold, with animation", "Simply up to date with current trends"] },
  { re: /जल्द से जल्द|जल्दी|तुरंत|சீக்கிரம்|உடனே|அவசரம்/g, readings: ["A fixed calendar date", "Within a few days", "Soon, but flexible"] },
  { re: /सिंपल|सादा|साधारण|சிம்பிள்|எளிமையான|சாதாரண/g, readings: ["Few pages and features", "Easy for visitors to use", "Low cost and basic"] },
  { re: /प्रीमियम|लग्जरी|பிரீமியம்|ஆடம்பர/g, readings: ["A luxury look and feel", "High quality photos and copy", "A higher price tier"] },
  { re: /सुंदर|आकर्षक|அழகான|கவர்ச்சியான/g, readings: ["A bright, new colour palette", "Uncluttered layout", "Different from competitors"] },
];

export function findVague(text: string): VagueHit[] {
  const hits: VagueHit[] = [];
  for (const e of VAGUE) {
    const re = new RegExp(e.re.source, e.re.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (!m[0]) { re.lastIndex++; continue; }
      const start = m.index, end = m.index + m[0].length;
      if (!hits.some((h) => start < h.end && end > h.start)) hits.push({ word: m[0], start, end, readings: e.readings });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function findClashes(text: string): Clash[] {
  const out: Clash[] = [];
  const pick = (re: RegExp) => text.match(re)?.[0];
  const simple = pick(/\b(simple(?: ah| sa)?|sadha|sadhi|basic|nothing fancy|bas simple)\b|सिंपल|सादा|சிம்பிள்|எளிமையான/i);
  const heavy = pick(/\b(payments?|online donations?|admin panel|login|dashboard|marketplace|multi[- ]vendor|real[- ]time|chat feature)\b/gi) ;
  const ref = pick(/\b(?:like|similar to)\s+[A-Z]\w+|\b[A-Z]\w+\s+(?:madhiri|jaisa|jaise|sarkha|sarkhi|sarkhe)\b/);
  if (simple && (heavy || ref)) out.push({ message: `“${simple}” sits next to “${heavy || ref}”. These usually pull in opposite directions.`, quotes: [simple, (heavy || ref) as string] });
  const cheap = pick(/\b(cheap|low budget|budget[- ]friendly|cheaper|affordable)\b/i);
  const prem = pick(/\b(premium|luxury|high[- ]end)\b/i);
  if (cheap && prem) out.push({ message: `“${cheap}” and “${prem}” are both requested. Ask which one wins.`, quotes: [cheap, prem] });
  const rush = pick(/\b(asap|urgent(?:ly)?|romba urgent|jaldi|lavkar|quickly|right away)\b|जल्दी|तुरंत|சீக்கிரம்|அவசரம்/i);
  const big = pick(/\b(payments?|admin panel|marketplace|app|e-?commerce|store)\b/i);
  if (rush && big && heavy) out.push({ message: `“${rush}” together with “${heavy}” may not fit the same timeline.`, quotes: [rush, heavy] });
  return out;
}
