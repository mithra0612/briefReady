import { Analysis, Param, Status, VerifiedItem } from "./types";
import { LABELS, PARAMS } from "./rubric";

// Common items a builder usually needs to agree on. Shown as proposed, never as confirmed.
export const PROPOSED_EXTRAS = ["Hosting and domain setup", "Source files and asset handover", "Rounds of changes after launch"];

export interface ParamState {
  status: Status; // from the score: 2-3 confirmed, 1 unclear, 0 missing
  deferred: boolean; // missing, but the client said it will come later ("Budget pesalam")
  quotes: VerifiedItem[]; // verified quotes for this parameter, confirmed first
}

export function paramState(a: Analysis, p: Param): ParamState {
  const s = a.scores[p];
  const status: Status = s >= 2 ? "confirmed" : s === 1 ? "unclear" : "missing";
  const order: Record<Status, number> = { confirmed: 0, unclear: 1, missing: 2 };
  const quotes = a.items.filter((i) => i.param === p && i.quote).sort((x, y) => order[x.status] - order[y.status]);
  return { status, deferred: status === "missing" && quotes.some((q) => q.status === "missing"), quotes };
}

const q = (s: string) => `“${s}”`;

// One text per parameter. Only the client's own words appear; everything else reads "To be confirmed".
export function briefFields(a: Analysis): Record<Param, string> {
  const out = {} as Record<Param, string>;
  for (const p of PARAMS) {
    const st = paramState(a, p);
    const conf = st.quotes.filter((i) => i.status === "confirmed");
    const unc = st.quotes.filter((i) => i.status === "unclear");
    const later = st.quotes.filter((i) => i.status === "missing");
    if (st.status === "confirmed") {
      out[p] = `Confirmed by the client: ${conf.map((i) => q(i.quote!)).join(", ")}`;
    } else if (st.status === "unclear") {
      const readings = unc.map((i) => a.vague.find((v) => i.start !== undefined && v.start < i.end! && v.end > i.start)).find(Boolean)?.readings;
      out[p] = `To be confirmed. Needs clarification: the client said ${unc.map((i) => q(i.quote!)).join(", ")}.`
        + (readings ? ` It could mean: ${readings.join("; ")}.` : "");
    } else if (later.length) {
      out[p] = `To be confirmed. The client left this for later: ${later.map((i) => q(i.quote!)).join(", ")}.`;
    } else {
      out[p] = "To be confirmed. Not mentioned in the request.";
    }
  }
  return out;
}

// Deliverables the client stated, in their own words.
export function buildChecklist(items: VerifiedItem[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const it of items) {
    if (it.param === "deliverables" && it.status === "confirmed" && it.quote) {
      const k = it.quote.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(it.quote); }
    }
  }
  return out;
}

export interface BriefTextInput {
  projectType: Analysis["projectType"];
  readiness: number;
  fields: Record<Param, string>;
  checklist: { label: string; confirmed: boolean; ticked: boolean }[];
  openQuestions: string[];
}

// Plain text for copy and download. Built from what the user sees and edits.
export function briefText(b: BriefTextInput): string {
  const lines = ["PROJECT BRIEF (draft)", `Project type: ${b.projectType === "other" ? "To be confirmed" : b.projectType}`, `Readiness: ${b.readiness}%`, ""];
  for (const p of PARAMS) lines.push(`${LABELS[p]}: ${b.fields[p].trim() || "To be confirmed."}`);
  if (b.checklist.length) {
    lines.push("", "DELIVERABLES CHECKLIST");
    for (const c of b.checklist) lines.push(`[${c.ticked ? "x" : " "}] ${c.confirmed ? q(c.label) + " (client's words)" : c.label + " (proposed, not confirmed by the client)"}`);
  }
  if (b.openQuestions.length) {
    lines.push("", "OPEN QUESTIONS FOR THE CLIENT");
    b.openQuestions.forEach((x, i) => lines.push(`${i + 1}. ${x}`));
  }
  lines.push("", "Quotes are the client's exact words. Anything not stated reads \"To be confirmed\".");
  return lines.join("\n");
}
