import { Param, ProjectType } from "./types";

export const PARAMS: Param[] = ["deliverables", "scope", "style", "timeline", "budget", "content", "done", "revisions"];

export const LABELS: Record<Param, string> = {
  deliverables: "Deliverables",
  scope: "Scope size",
  style: "Style and look",
  timeline: "Timeline",
  budget: "Budget",
  content: "Content",
  done: "Definition of done",
  revisions: "Revisions",
};

export const WEIGHTS: Record<ProjectType, Record<Param, number>> = {
  website: { deliverables: 3, scope: 3, style: 1, timeline: 3, budget: 3, content: 2, done: 2, revisions: 1 },
  app: { deliverables: 3, scope: 3, style: 1, timeline: 3, budget: 3, content: 1, done: 3, revisions: 1 },
  branding: { deliverables: 3, scope: 2, style: 3, timeline: 3, budget: 3, content: 2, done: 2, revisions: 2 },
  other: { deliverables: 3, scope: 3, style: 1, timeline: 3, budget: 3, content: 2, done: 2, revisions: 1 },
};

export function detectProjectType(text: string): ProjectType {
  const t = text.toLowerCase();
  // Native-script words have no \b boundaries in JS regex, so they are listed as plain alternatives.
  if (/\b(logo|brand identity|branding|brand kit)\b|लोगो|ब्रांड|லோகோ|பிராண்ட்/.test(t)) return "branding";
  if (/\b(app|application|android|ios|mobile app)\b|ऐप|एप्लिकेशन|ஆப்|செயலி/.test(t)) return "app";
  if (/\b(website|web site|site|landing page|web page|webpage|portfolio|store|shop|e-?commerce)\b|वेबसाइट|वेब साइट|வெப்சைட்|இணையதள|வலைத்தள/.test(t)) return "website";
  return "other";
}

// A confirmed point is "Clear" (3) when its quote holds a concrete detail, otherwise "Partial" (2).
const SPECIFIC = /\d|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|₹|\brs\.?\b|\$|,|\band\b|\baur\b/i;
export function scoreFor(status: "confirmed" | "unclear" | "missing", quote?: string): number {
  if (status === "missing") return 0;
  if (status === "unclear") return 1;
  return quote && SPECIFIC.test(quote) ? 3 : 2;
}
