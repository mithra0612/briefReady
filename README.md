# BriefReady

Team ADRIFT, Bannari Amman Institute of Technology · CodeAstra India 2026

Paste one client request (WhatsApp, email or chat). BriefReady shows what is **Confirmed**, **Unclear** and **Missing**, each with the client's exact words, scores how ready the request is, ranks the questions to ask, and drafts an editable brief where anything not stated reads "To be confirmed". It never fills a gap with a guess.

- **Deployed link:** _to be added after deployment_
- **Repository:** https://github.com/mithra0612/briefReady

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # engine tests (scoring, verifier, redaction, model fallback, answer loop)
npm run build   # production build, must pass with no type errors
```

The AI model is optional. Copy `.env.example` to `.env.local` and set `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL`. Without them the app runs on its built-in rules, and the sample requests use hand-checked evidence.

## How it works

```
browser: paste -> hide private details (redact) -> POST /api/analyze (redacted text only)
server:  model or built-in rules -> evidence {param, status, quote}
         -> verify every quote is in the message -> guards -> score 0-3 -> readiness % -> rank questions
browser: restore hidden details for display -> marked-up message, findings, questions, brief
loop:    client reply is added to the request and everything is scored again
```

| Step | File | What it does |
|---|---|---|
| Redact | `lib/redact.ts` | In the browser, before any network call: emails, links, phones, names after greetings or "I'm", company names after "from/at/of", plus words the user adds. Replaced with `[TYPE_n]`; the map never leaves the browser. |
| Extract | `lib/llm.ts`, `lib/local-engine.ts` | The model returns **evidence only**: parameter, status and an exact quote. It never scores. If no model is set, or it times out (20 s), errors or returns bad JSON twice, the built-in rules run instead. |
| Verify | `lib/verify.ts` | Every quote must appear in the message (exact, then ignoring case, spacing and curly quotes). Anything else is dropped and counted. |
| Guards | `lib/analyze.ts` | Fixed rules the model cannot override: a "confirmed" style, timeline, scope or done point that contains a known vague word ("ASAP", "simple", "like Myntra") becomes Unclear; a "confirmed" budget with no amount becomes Missing. |
| Score | `lib/rubric.ts`, `lib/score.ts` | Eight parameters scored 0 to 3 by fixed rules, weighted by project type. Readiness = weighted score / maximum. Priority = weight x (3 - score); the top three gaps are "Ask first". |
| Questions | `lib/questions.ts`, `lib/questions-native.ts` | Hand-written questions in English, Tanglish, Hinglish, Marathi (Roman script), Tamil script and Hindi (Devanagari), using the client's own vague word where there is one. Tap options and the client page are in the same language. |
| Vague words, clashes | `lib/vague.ts` | Dictionary of vague words (including Tamil and Hindi script) with 3 common readings each; contradiction rules such as "simple" with "payments". |
| Brief | `lib/brief.ts` | One field per parameter, quoting only the client. Deliverables checklist from confirmed deliverables plus proposed extras marked "not confirmed". |
| Answer loop | `lib/reply.ts` | The client's tap answers (`Budget: ₹10,000 to ₹25,000`) are kept whole, so a range is never cut to one number. "Not sure" or "Let us discuss" do not count as answers. |

### Main technical decisions

- **The model never scores.** It only supplies quotes; scores come from fixed code, so the same evidence always gives the same score and every number can be explained.
- **Quotes are verified, not trusted.** An invented quote is dropped before it can reach the brief. `/trust` demonstrates this live.
- **Stateless.** No database, no accounts, no logging of request text. Links for the client (`/answer#d=...`) and back (`/app#reply=...`) carry their data after `#`, which browsers do not send to the server.
- **Redaction in the browser,** so client names and phone numbers are not sent to the server or the model.
- **Fallback, not failure.** If the model is unavailable the user still gets a result, labelled "Local rules".

## Model, APIs and services

| Used | For |
|---|---|
| Groq API (OpenAI-compatible chat completions), model `openai/gpt-oss-120b` | Evidence extraction, called from `lib/llm.ts` with `temperature: 0` and JSON output. Server side only. |
| Vercel | Hosting |

No datasets were used. The sample requests in `lib/samples.ts` were written and labelled by the team.

## Libraries, fonts and templates

Next.js 15, React 19, TypeScript 5, Tailwind CSS 3 (with PostCSS and Autoprefixer), Geist Sans and Geist Mono (`geist`), Instrument Serif, Noto Sans Tamil and Noto Sans Devanagari (`@fontsource/*`), `tsx` for tests. No UI template or component kit was used.

## Testing

**Automated** (`npm test`, `tests/run.ts`):
- Tanglish sample: readiness 19%, and Must Confirm questions are scope, budget and timeline.
- Every sample's quotes verify; samples are unchanged by redaction.
- An invented quote is rejected and counted.
- Built-in rules work without a model, including Hindi and Tamil script, and the 7 gaps found in real-input testing stay fixed.
- Tamil and Hindi script questions keep the client's own word; a Tamil "not sure" answer is not counted as a decision.
- Model path with the network stubbed: success, invented quote dropped, vague "confirmed" downgraded, one retry on bad JSON, fallback on bad JSON, HTTP 500 and network errors.
- Answer loop keeps ranges whole; "Not sure" stays Missing.
- Redaction round trip; questions render in every language.

**Real-input testing** (`docs/testing.md`, by Mouleeswaran P): 14 requests in English, Tanglish, Hinglish, Tamil script, Hindi script and mixed, run with `npx tsx scripts/run-inputs.ts` on the built-in rules. All 63 quotes verified. It recorded 8 gaps; gaps 1 to 7 were then fixed in the built-in rules and are covered by tests in `tests/run.ts`. Gap 8 (a style reference that is also a feature request) is left to the model. The requests were drafted with AI help, not taken from real client chats.

**User testing:** see `docs/user-testing.md` _(no sessions recorded yet; numbers will only be added from real sessions)_.

## Privacy, security and accessibility

- Private details are hidden in the browser, and the user sees exactly what will be sent before analysing.
- The API key is a server-side environment variable and never reaches the browser. `.env*.local` is git-ignored.
- The API returns a plain error message, never a stack trace, and does not log request text.
- Status is never shown by colour alone: every chip has an icon, a word and its own border style. Text meets WCAG AA contrast, focus is always visible, controls are at least 44 px, and motion respects reduced-motion settings.

## Known limitations

- Name hiding is pattern based. Names that are not after "Hi", "Dear", "I'm" and similar words are missed; users can add them by hand.
- Quote matching allows only case, spacing and curly-quote differences. A paraphrased or translated quote is dropped even when it is right.
- The built-in rules know a fixed word list; they find less than the model, especially in Tamil and Hindi script.
- The Tamil and Hindi script wording has not yet been checked by a native speaker.
- `/trust` uses team-written samples, so it proves the checker works, not the model's accuracy in general.
- The model provider's free-tier rate limits can cause fallbacks to the built-in rules under heavy use.

## Roadmap

- Native-speaker review of the Tamil and Hindi wording.
- Real client messages (with permission, details removed) added to the test set, and model results recorded alongside the built-in rules.
- A second pass for names (for example a short list of common Indian names), with the preview kept.
- Export the brief as PDF, and a read-only brief link using the same no-storage approach.

## Team and contributions

- **Madhumithra M** (team lead): _to be written by Madhumithra_
- **Mouleeswaran P:** _to be written by Mouleeswaran_ (see `docs/contributions/`)

## Disclosure

- Significant parts of the code and copy were written with AI assistance (Claude, via Claude Code). Commits made with it carry a `Co-Authored-By: Claude` line.
- The visual style was guided by the Stride reference site's aesthetics; no code was copied from it.
- Sample requests are illustrative and written by the team.
