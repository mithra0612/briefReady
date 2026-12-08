import { Evidence, Param } from "./types";
import { VAGUE } from "./vague";

// Fallback extractor. Rule based, no network. Used when no model key is set or the model call fails.
function first(text: string, re: RegExp): string | undefined {
  return text.match(re)?.[0];
}
function all(text: string, re: RegExp): string[] {
  return [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))].map((m) => m[0]);
}

export function localExtract(text: string): Evidence[] {
  const out: Evidence[] = [];
  const add = (param: Param, status: Evidence["status"], quote?: string) => out.push({ param, status, quote });

  // Deliverables
  const deliv = all(text, /\b(?:[\w'-]+\s+(?:ku|ka|ki|ke|sathi)\s+)?(?:a\s+|an\s+)?(?:website|web site|landing page|logo(?: and brand identity)?|brand identity|mobile app|app|e-?commerce store|online store|portfolio|dashboard|admin panel|poster|video)\b/gi);
  const featRe = /\b(?:payments?|online donations?|admin panel|login|students should be able to \w+|users should be able to \w+)(?:\s+bhi\s+hona\s+chahiye|\s+pan\s+pahije)?(?:\s+aur\s+admin panel(?:\s+bhi)?)?/gi;
  const feats = all(text, featRe);
  // Hindi and Tamil script deliverables (no \b: JS word boundaries are Latin-only)
  const nativeDeliv = all(text, /(?:एक\s+)?(?:वेबसाइट|वेब साइट|ऐप|लोगो)|(?:ஒரு\s+)?(?:வெப்சைட்|இணையதளம்|வலைத்தளம்|ஆப்|செயலி|லோகோ)/g);
  const ecom = all(text, /\be-?commerce\s+(?:site|website|store)\b|\b(?:online\s+)?(?:shop|store)\s+(?:site|website)\b/gi);
  const seen = new Set<string>();
  for (const d of [...ecom, ...deliv, ...nativeDeliv, ...feats]) {
    if ([...seen].some((s) => s.includes(d.toLowerCase()))) continue; // "website" inside "ecommerce website"
    const k = d.toLowerCase();
    if (!seen.has(k)) { seen.add(k); add("deliverables", "confirmed", d); }
  }
  if (!seen.size) add("deliverables", "missing");

  // Scope size
  const pages = first(text, /\b\d+\s*(?:pages?|sections?|screens?|products?|items?)\b|\d+\s*(?:पेज|पन्ने|பக்கங்கள்|பக்கம்|பேஜ்)/i);
  if (pages) add("scope", "confirmed", pages);
  else {
    const scale = first(text, /\b(?:like\s+[A-Z]\w+\s+but\s+\w+|[A-Z]\w+\s+(?:madhiri|jaisa|sarkha)\s+but\s+\w+)\b/);
    if (scale) add("scope", "unclear", scale);
    else add("scope", "missing");
  }

  // Style
  const styleRe = /\b(modern|simple(?: ah| sa)?|sadha|jhakkas|bas simple|clean|fresh|premium|luxury|minimal(?:ist)?|catchy|attractive|professional|nothing fancy)\b/gi;
  const styles = all(text, styleRe);
  const refs = all(text, /\b[A-Z]\w+\s+(?:madhiri|jaisa|sarkha)(?:\s+but\s+\w+\s+look)?/g);
  const nativeStyles = all(text, /मॉडर्न|आधुनिक|सिंपल|सादा|प्रीमियम|सुंदर|आकर्षक|மாடர்ன்|நவீன|சிம்பிள்|எளிமையான|பிரீமியம்|அழகான/g);
  const sset = new Set<string>();
  for (const s of [...styles, ...refs, ...nativeStyles]) { const k = s.toLowerCase(); if (!sset.has(k)) { sset.add(k); add("style", "unclear", s); } }
  if (!sset.size) add("style", "missing");

  // Timeline
  const date = first(text, /\b(?:by|before|on)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+\w+|\w+day|\w+\s+\d{1,2})\b|\b\d+\s*(?:days?|weeks?|months?)\b/i);
  const vag = first(text, /\b(asap|quickly|urgent(?:ly)?|romba urgent|jaldi(?: chahiye)?|lavkar|\w+ aadhi|soon|right away|this month end|end of the month|before launch|next week)\b|जल्द से जल्द|जल्दी|तुरंत|சீக்கிரம்|உடனே|அவசரம்/i);
  if (date) add("timeline", "confirmed", date);
  if (vag) add("timeline", "unclear", vag);
  if (!date && !vag) add("timeline", "missing");

  // Budget
  // Numbers are \d+(?:,\d+)* so a trailing comma ("20000, ...") is never part of the quote.
  const money = first(text, /(?:बजट|பட்ஜெட்)\s*:?\s*(?:₹|रु\.?|ரூ\.?)?\s*\d+(?:,\d+)*|(?:₹|rs\.?\s?|inr\s?|\$)\s?\d+(?:,\d+)*(?:\s?[kK])?|\b\d+(?:,\d+)*\s?(?:rupees|rs|inr|usd|dollars)\b|\d+(?:,\d+)*\s?(?:रुपये|रुपए|ரூபாய்)|\b\d+\s?[kK]\b(?=\s*(?:budget|only|max)?)/i);
  const defer = first(text, /\b(budget\s+(?:pesalam|later|flexible|discuss)|kitna lagega\??|budget kiti lagel\??|kiti lagel\??|how much(?: will it cost)?\??|flexible budget)\b|कितना लगेगा\??|कितना खर्च|எவ்வளவு ஆகும்\??|எவ்வளவு செலவு/i);
  if (money) add("budget", "confirmed", money);
  if (defer) add("budget", "missing", defer);
  if (!money && !defer) add("budget", "missing");

  // Content
  const have = first(text, /\b(?:i|we)\s+(?:have|will provide|will send|can provide)\s+(?:the\s+)?(?:content|text|photos|images|logo|copy)\b|\bcontent (?:is )?ready\b/i);
  const later = first(text, /\b(?:will share|will send|share (?:the )?details?)\s+(?:the\s+)?(?:details?|content|photos|later)?(?:\s+later)?\b|\bdetails later\b/i);
  if (have) add("content", "confirmed", have);
  if (later) add("content", "missing", later);
  if (!have && !later) add("content", "missing");

  // Definition of done
  const done = first(text, /\b(?:should be able to|must be able to|has to|need to be able to)\s+[\w\s]{3,40}?(?=[.,\n]|$)/i);
  if (done && !out.some((o) => o.quote === done)) add("done", "unclear", done); else add("done", "missing");

  // Revisions
  const rev = first(text, /\b\d+\s*(?:rounds?\s+of\s+)?(?:revisions?|changes|rounds)\b|\bunlimited revisions\b/i);
  if (rev) add("revisions", "confirmed", rev); else add("revisions", "missing");

  return out;
}
