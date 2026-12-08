import { Analysis, Evidence } from "./types";
import { detectProjectType } from "./rubric";
import { localExtract } from "./local-engine";
import { llmConfigured, llmModelName, modelExtract } from "./llm";
import { verify } from "./verify";
import { buildQuestions, prioritise, readiness, scoreItems } from "./score";
import { findClashes, findVague } from "./vague";
import { buildChecklist } from "./brief";
import { SAMPLES } from "./samples";
import { withReplyAnswers } from "./reply";

// Input is already redacted by the browser. Nothing here stores the text.
export async function analyze(text: string, opts: { sampleId?: string } = {}): Promise<Analysis> {
  const type = detectProjectType(text);
  let ev: Evidence[];
  let engine: Analysis["engine"] = "local";
  let modelFailed = false;

  const sample = opts.sampleId ? SAMPLES.find((s) => s.id === opts.sampleId && s.text === text) : undefined;
  if (sample) { ev = sample.evidence; engine = "sample"; }
  else if (llmConfigured()) {
    try { ev = await modelExtract(text); engine = "model"; }
    catch { ev = localExtract(text); engine = "local"; modelFailed = true; }
  } else ev = localExtract(text);

  // Answers from the client reply are kept whole. They still go through the verifier like any quote.
  ev = withReplyAnswers(text, ev);
  const v = verify(text, ev);
  const scores = scoreItems(v.items);
  const priorities = prioritise(scores, type);
  return {
    text, engine, projectType: type, items: v.items,
    model: engine === "model" ? llmModelName() : undefined,
    modelFailed: modelFailed || undefined,
    quotesChecked: v.checked, quotesVerified: v.verified,
    scores, readiness: readiness(scores, type), priorities,
    questions: buildQuestions(priorities, v.items),
    clashes: findClashes(text), vague: findVague(text),
    checklist: buildChecklist(v.items),
  };
}
