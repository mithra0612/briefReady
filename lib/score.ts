import { Param, Priority, Question, ProjectType, VerifiedItem } from "./types";
import { PARAMS, WEIGHTS, scoreFor } from "./rubric";

export function scoreItems(items: VerifiedItem[]): Record<Param, number> {
  const s = Object.fromEntries(PARAMS.map((p) => [p, 0])) as Record<Param, number>;
  for (const it of items) s[it.param] = Math.max(s[it.param], scoreFor(it.status, it.quote));
  return s;
}

export function readiness(scores: Record<Param, number>, type: ProjectType): number {
  const w = WEIGHTS[type];
  const total = PARAMS.reduce((a, p) => a + w[p] * 3, 0);
  const got = PARAMS.reduce((a, p) => a + w[p] * scores[p], 0);
  return Math.round((got / total) * 100);
}

export function prioritise(scores: Record<Param, number>, type: ProjectType): Priority[] {
  const w = WEIGHTS[type];
  return PARAMS.map((p, i) => ({ param: p, weight: w[p], score: scores[p], priority: w[p] * (3 - scores[p]), i }))
    .sort((a, b) => b.priority - a.priority || b.weight - a.weight || a.i - b.i)
    .map(({ i, ...rest }) => rest);
}

// Ask only about gaps that are Missing or Vague. Top 3 are "must", the rest "good".
export function buildQuestions(pr: Priority[], items: VerifiedItem[]): Question[] {
  const gaps = pr.filter((p) => p.score < 2);
  return gaps.map((g, i) => {
    const unclear = items.find((it) => it.param === g.param && it.status === "unclear" && it.quote);
    return { param: g.param, kind: i < 3 ? "must" : "good", unclearQuote: unclear?.quote } as Question;
  });
}
