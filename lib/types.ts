export type Param = "deliverables" | "scope" | "style" | "timeline" | "budget" | "content" | "done" | "revisions";
export type Status = "confirmed" | "unclear" | "missing";
export type ProjectType = "website" | "app" | "branding" | "other";
export type Lang = "en" | "ta" | "hi" | "mr";

export interface Evidence { param: Param; status: Status; quote?: string }
export interface VerifiedItem extends Evidence { start?: number; end?: number }

export interface Priority { param: Param; weight: number; score: number; priority: number }
export interface Question { param: Param; kind: "must" | "good"; unclearQuote?: string }
export interface Clash { message: string; quotes: string[] }
export interface VagueHit { word: string; start: number; end: number; readings: string[] }

export interface Analysis {
  text: string;
  engine: "model" | "local" | "sample";
  model?: string; // model name when engine is "model"; never the key or URL
  modelFailed?: boolean; // a model is configured but failed, so local rules were used
  projectType: ProjectType;
  items: VerifiedItem[];
  quotesChecked: number;
  quotesVerified: number;
  scores: Record<Param, number>;
  readiness: number;
  priorities: Priority[];
  questions: Question[];
  clashes: Clash[];
  vague: VagueHit[];
  checklist: string[];
}
