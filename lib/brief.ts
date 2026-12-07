import { Analysis, Param, VerifiedItem } from "./types";
import { LABELS, PARAMS } from "./rubric";

// The brief states only what the client said. Everything else reads "To be confirmed".
export function buildBrief(a: Analysis): string {
  const lines: string[] = ["PROJECT BRIEF (draft)", `Type: ${a.projectType === "other" ? "To be confirmed" : a.projectType}`, ""];
  for (const p of PARAMS) {
    const its = a.items.filter((i: VerifiedItem) => i.param === p && i.quote);
    const conf = its.filter((i) => i.status === "confirmed");
    const unc = its.filter((i) => i.status === "unclear");
    let line: string;
    if (conf.length) line = conf.map((i) => `“${i.quote}”`).join(", ") + "  (confirmed)";
    else if (unc.length) line = "To be confirmed. Client said " + unc.map((i) => `“${i.quote}”`).join(", ");
    else line = "To be confirmed";
    lines.push(`${LABELS[p as Param]}: ${line}`);
  }
  if (a.checklist.length) { lines.push("", "DELIVERABLES CHECKLIST"); a.checklist.forEach((c) => lines.push(`[ ] ${c}`)); }
  lines.push("", `Clarity: ${a.readiness}% ready. Source: the client's own words only.`);
  return lines.join("\n");
}

export function buildChecklist(items: VerifiedItem[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const it of items) {
    if (it.param === "deliverables" && it.status === "confirmed" && it.quote) {
      const k = it.quote.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(`${it.quote} (scope to be confirmed)`); }
    }
  }
  return out;
}
