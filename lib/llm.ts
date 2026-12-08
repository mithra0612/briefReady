import { Evidence, Param, Status } from "./types";
import { PARAMS } from "./rubric";

// Provider neutral. Works with any OpenAI style chat completions endpoint.
// Set LLM_BASE_URL, LLM_API_KEY and LLM_MODEL. Without them the app uses the local engine.
const SYSTEM = `You extract evidence from a client's project request. You never invent anything.
Return JSON only: {"items":[{"param":"...","status":"confirmed|unclear|missing","quote":"..."}]}
Parameters:
- deliverables: what to build or hand over (website, app, logo) and features (payments, login)
- scope: size, such as number of pages, screens, sections or products ("5 pages", "like X but small")
- style: look and feel, reference brands, colours ("modern", "simple", "like Myntra")
- timeline: dates and urgency ("by 15 Jan", "ASAP")
- budget: money, or a question or deferral about cost
- content: who provides text, photos, logo
- done: what must work at launch for the job to count as finished
- revisions: number of change rounds
Rules:
- "quote" must be copied exactly, character for character, from the request. No paraphrase, no translation.
- confirmed = the client clearly stated it. unclear = the client said something vague (modern, quickly, simple, like X). missing = not mentioned.
- For missing, give no quote, unless the client explicitly deferred it (for example "will share later", "budget we can discuss"), in which case quote that phrase.
- The request may be English, Tamil, Hindi, Marathi, Tanglish, Hinglish or Marathi written in English letters (for example "website pahije", "lavkar", "kiti lagel"). Keep quotes in the original script.
- Placeholders such as [PERSON_1] stand for hidden details. Do not guess what they are.
- You may return several items for one parameter. Do not score anything.`;

export function llmConfigured(): boolean {
  return Boolean(process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL);
}

export function llmModelName(): string | undefined {
  return process.env.LLM_MODEL || undefined;
}

// Thrown when the model answered but its output could not be used. Only this case is retried.
class BadOutput extends Error {}

const TIMEOUT_MS = 20000;

async function once(text: string): Promise<Evidence[]> {
  const base = process.env.LLM_BASE_URL!.replace(/\/$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: text }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  const raw: string = data.choices?.[0]?.message?.content ?? "";
  let json: { items?: unknown };
  try { json = JSON.parse(raw.replace(/^\s*```(?:json)?|```\s*$/g, "").trim()); }
  catch { throw new BadOutput("invalid JSON"); }
  if (!Array.isArray(json.items)) throw new BadOutput("no items array");
  const ok = new Set<string>(PARAMS);
  const st = new Set<string>(["confirmed", "unclear", "missing"]);
  return (json.items as unknown[])
    .filter((i): i is { param: string; status: string; quote?: string } => !!i && typeof i === "object")
    .filter((i) => ok.has(i.param) && st.has(i.status))
    .map((i) => ({ param: i.param as Param, status: i.status as Status, quote: typeof i.quote === "string" && i.quote ? i.quote : undefined }));
}

// One retry, and only when the model replied with unusable JSON. A timeout or HTTP error is not
// retried: the caller falls back to the local engine at once, so the user is never kept waiting.
export async function modelExtract(text: string): Promise<Evidence[]> {
  try { return await once(text); }
  catch (e) {
    if (e instanceof BadOutput) return await once(text);
    throw e;
  }
}
