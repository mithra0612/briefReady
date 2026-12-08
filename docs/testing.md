# Real-input testing (spec backlog #3)

- **Command:** `npx tsx scripts/run-inputs.ts`
- **Date run:** 2026-12-08
- **Branch / base commit:** `test/real-inputs`, branched from `main` at `a13fc11`
- **Engine:** `local` (rule-based). No `LLM_*` variables were set, so the model engine was not used. Model-engine results are not covered here.
- **Inputs:** 14 requests in `tests/fixtures/real-inputs.ts`. They were drafted with Claude Code to look like typical small-business client messages. They are **not** real client chats and contain no real names, phone numbers or emails. User testing with real clients is tracked separately in `docs/user-testing.md`.

## Results (copied from the run)

| id | language | engine | projectType | readiness | vague words | clashes | quotes verified |
|---|---|---|---|---|---|---|---|
| en-1 | English | local | website | 69% | (none) | 0 | 5/5 |
| en-2 | English | local | branding | 20% | modern, catchy, soon | 0 | 5/5 |
| en-3 | English | local | app | 26% | next week | 0 | 5/5 |
| tg-1 | Tanglish | local | website | 24% | Simple ah, Nalli madhiri but small, Romba urgent | 1 | 6/6 |
| tg-2 | Tanglish | local | app | 50% | (none) | 0 | 5/5 |
| hg-1 | Hinglish | local | website | 19% | Thoda, simple sa, jaldi | 0 | 4/4 |
| hg-2 | Hinglish | local | website | 69% | Professional | 0 | 6/6 |
| ta-1 | Tamil (Tamil script) | local | other | 0% | (none) | 0 | 0/0 |
| ta-2 | Tamil (Tamil script) | local | other | 0% | (none) | 0 | 0/0 |
| hi-1 | Hindi (Devanagari) | local | other | 0% | (none) | 0 | 0/0 |
| hi-2 | Hindi (Devanagari) | local | other | 0% | (none) | 0 | 0/0 |
| mx-1 | Tanglish + Tamil script | local | website | 19% | Instagram madhiri, Next week | 0 | 3/3 |
| mx-2 | Hinglish + Devanagari | local | website | 46% | premium | 0 | 4/4 |
| mx-3 | English + Hinglish, contradictory | local | website | 63% | Simple sa, nothing fancy | 1 | 8/8 |

The per-item results (`param:status("quote")`) for every input are in the full output at the end of this file.

## What worked

- Every quote the engine produced was found word for word in the input: 51 of 51 quotes verified across the 14 inputs, with no invented quotes.
- English, Tanglish and Hinglish inputs in Roman script were read: deliverables, page counts, budgets in `Rs`, `₹` and `k` form, and day/week timelines were picked up.

## Failures and gaps

1. **Native-script inputs score 0%.** All four Tamil-script and Devanagari inputs (ta-1, ta-2, hi-1, hi-2) came out `projectType: other`, `readiness: 0%`, every parameter `missing`, no vague words and 0 quotes. This includes plain facts that are stated in the text:
   - ta-2: budget `5000 ரூபாய்` and the deliverable `லோகோ` (logo) were not found.
   - hi-2: budget `40000 रुपये` and the deliverable `ऐप` (app) were not found.
   - ta-1 / hi-1: the vague words `எளிமையாக`, `சீக்கிரம்`, `सादा`, `सुंदर`, `जल्दी` were not flagged, and the cost questions (`விலை எவ்வளவு?`, `कितना खर्चा आएगा?`) were not treated as an open budget.
2. **Native-script parts of mixed inputs are ignored.** mx-1: `அழகா இருக்கணும்` (should look beautiful) was not flagged as vague style. mx-2: only the English word `premium` was picked up from `डिज़ाइन premium होना चाहिए`.
3. **Tanglish content offer missed.** tg-2: `Photos naan tharen` ("I'll give the photos") is reported as `content:missing`. Only English phrasing such as `I will provide` is matched.
4. **Deferred budget phrasing missed.** en-3: `budget is flexible` gives `budget:missing` with no quote. Only the order `flexible budget` is matched.
5. **Duplicate and cut-off quote.** tg-2: `deliverables:confirmed("Students should be able to see")` is a cut-off copy of the `done` item `should be able to see marks`. It is not a deliverable.
6. **Content quote cut short.** en-1: the quote is `I will provide the photos`, but the client also offered the menu text (`I will provide the photos and menu text`).
7. **Unrealistic scope vs budget and time not flagged.** mx-3 asks for 50 products, payments and login for `5k` in `3 days`. The only clash found was `Simple sa` vs `payments`. There is no check that compares scope against budget or timeline, and the readiness is 63%, which reads as fairly ready.
8. **Reference in the wrong place.** mx-1: `Instagram madhiri photos podanum` (post photos like Instagram) is filed only as a vague style reference. It is also a feature request (a photo gallery or feed), which is not listed under deliverables.

## Full output

```
run-inputs: 14 inputs, 2026-12-08T18:18:13.948Z

id: en-1  lang: English
  engine: local  projectType: website  readiness: 69%
  items: deliverables:confirmed("a website") | scope:confirmed("4 pages") | style:missing | timeline:confirmed("by 20th January") | budget:confirmed("Rs 15,000") | content:confirmed("I will provide the photos") | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 5/5 verified

id: en-2  lang: English
  engine: local  projectType: branding  readiness: 20%
  items: deliverables:confirmed("a logo") | scope:missing | style:unclear("modern") | style:unclear("catchy") | timeline:unclear("soon") | budget:missing("How much will it cost") | content:missing | done:missing | revisions:missing
  vague: "modern", "catchy", "soon"
  clashes: (none)
  quotes: 5/5 verified

id: en-3  lang: English
  engine: local  projectType: app  readiness: 26%
  items: deliverables:confirmed("a mobile app") | deliverables:confirmed("Admin panel") | scope:missing | style:missing | timeline:unclear("next week") | budget:missing | content:missing | done:unclear("should be able to book classes and pay online") | revisions:confirmed("Unlimited revisions")
  vague: "next week"
  clashes: (none)
  quotes: 5/5 verified

id: tg-1  lang: Tanglish
  engine: local  projectType: website  readiness: 24%
  items: deliverables:confirmed("website") | scope:unclear("Nalli madhiri but small") | style:unclear("Simple ah") | style:unclear("Nalli madhiri") | timeline:unclear("Romba urgent") | budget:missing("Budget pesalam") | content:missing | done:missing | revisions:missing
  vague: "Simple ah", "Nalli madhiri but small", "Romba urgent"
  clashes: “Simple ah” sits next to “Nalli madhiri”. These usually pull in opposite directions.
  quotes: 6/6 verified

id: tg-2  lang: Tanglish
  engine: local  projectType: app  readiness: 50%
  items: deliverables:confirmed("centre ku app") | deliverables:confirmed("Students should be able to see") | scope:missing | style:missing | timeline:confirmed("3 weeks") | budget:confirmed("25k") | content:missing | done:unclear("should be able to see marks") | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 5/5 verified

id: hg-1  lang: Hinglish
  engine: local  projectType: website  readiness: 19%
  items: deliverables:confirmed("online store") | scope:missing | style:unclear("simple sa") | timeline:unclear("jaldi chahiye") | budget:missing("Kitna lagega") | content:missing | done:missing | revisions:missing
  vague: "Thoda", "simple sa", "jaldi"
  clashes: (none)
  quotes: 4/4 verified

id: hg-2  lang: Hinglish
  engine: local  projectType: website  readiness: 69%
  items: deliverables:confirmed("website") | scope:confirmed("6 pages") | style:unclear("Professional") | timeline:confirmed("2 weeks") | budget:confirmed("₹20,000") | content:missing | done:missing | revisions:confirmed("2 rounds of changes")
  vague: "Professional"
  clashes: (none)
  quotes: 6/6 verified

id: ta-1  lang: Tamil (Tamil script)
  engine: local  projectType: other  readiness: 0%
  items: deliverables:missing | scope:missing | style:missing | timeline:missing | budget:missing | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 0/0 verified

id: ta-2  lang: Tamil (Tamil script)
  engine: local  projectType: other  readiness: 0%
  items: deliverables:missing | scope:missing | style:missing | timeline:missing | budget:missing | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 0/0 verified

id: hi-1  lang: Hindi (Devanagari)
  engine: local  projectType: other  readiness: 0%
  items: deliverables:missing | scope:missing | style:missing | timeline:missing | budget:missing | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 0/0 verified

id: hi-2  lang: Hindi (Devanagari)
  engine: local  projectType: other  readiness: 0%
  items: deliverables:missing | scope:missing | style:missing | timeline:missing | budget:missing | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 0/0 verified

id: mx-1  lang: Mixed (Tanglish + Tamil script)
  engine: local  projectType: website  readiness: 19%
  items: deliverables:confirmed("parlour ku website") | scope:missing | style:unclear("Instagram madhiri") | timeline:unclear("Next week") | budget:missing | content:missing | done:missing | revisions:missing
  vague: "Instagram madhiri", "Next week"
  clashes: (none)
  quotes: 3/3 verified

id: mx-2  lang: Mixed (Hinglish + Devanagari)
  engine: local  projectType: website  readiness: 46%
  items: deliverables:confirmed("landing page") | scope:missing | style:unclear("premium") | timeline:confirmed("by Friday") | budget:confirmed("10k") | content:missing | done:missing | revisions:missing
  vague: "premium"
  clashes: (none)
  quotes: 4/4 verified

id: mx-3  lang: Mixed (English + Hinglish, contradictory)
  engine: local  projectType: website  readiness: 63%
  items: deliverables:confirmed("an e-commerce store") | deliverables:confirmed("payments") | deliverables:confirmed("login") | scope:confirmed("50 products") | style:unclear("Simple sa") | style:unclear("nothing fancy") | timeline:confirmed("3 days") | budget:confirmed("5k") | content:missing | done:missing | revisions:missing
  vague: "Simple sa", "nothing fancy"
  clashes: “Simple sa” sits next to “payments”. These usually pull in opposite directions.
  quotes: 8/8 verified
```
