# Real-input testing (spec backlog #3)

- **Command:** `npx tsx scripts/run-inputs.ts`
- **Inputs:** 14 requests in `tests/fixtures/real-inputs.ts`. They were drafted with Claude Code to look like typical small-business client messages. They are **not** real client chats and contain no real names, phone numbers or emails. User testing with real people is tracked separately in `docs/user-testing.md`.
- **Engine:** `local` (rule-based) in both runs. No `LLM_*` variables were set, so the model engine was not used. Model-engine results are not covered here.

| Run | Date | App code tested (`main`) | Total quotes verified |
|---|---|---|---|
| Run 1 | 2026-12-08 | `a13fc11` | 51 of 51 |
| **Run 2 (current)** | 2026-12-09 | `c9eb8f6`, which includes `0925289` "Tamil and Hindi script support" | 63 of 63 |

Run 2 was made on a clean copy of `main` at `c9eb8f6`, with only `scripts/run-inputs.ts` and `tests/fixtures/real-inputs.ts` added. The inputs and the script are the same in both runs.

## Results, Run 2 (copied from the run)

| id | language | engine | projectType | readiness | Run 1 readiness | vague words | clashes | quotes verified |
|---|---|---|---|---|---|---|---|---|
| en-1 | English | local | website | 69% | 69% | (none) | 0 | 5/5 |
| en-2 | English | local | branding | 20% | 20% | modern, catchy, soon | 0 | 5/5 |
| en-3 | English | local | app | 26% | 26% | next week | 0 | 5/5 |
| tg-1 | Tanglish | local | website | 24% | 24% | Simple ah, Nalli madhiri but small, Romba urgent | 1 | 6/6 |
| tg-2 | Tanglish | local | app | 50% | 50% | (none) | 0 | 5/5 |
| hg-1 | Hinglish | local | website | 19% | 19% | Thoda, simple sa, jaldi | 0 | 4/4 |
| hg-2 | Hinglish | local | website | 69% | 69% | Professional | 0 | 6/6 |
| ta-1 | Tamil (Tamil script) | local | website | **17%** | 0% | சீக்கிரம் | 0 | 2/2 |
| ta-2 | Tamil (Tamil script) | local | branding | **25%** | 0% | (none) | 0 | 2/2 |
| hi-1 | Hindi (Devanagari) | local | website | **19%** | 0% | सादा, सुंदर, जल्दी | 0 | 5/5 |
| hi-2 | Hindi (Devanagari) | local | app | **28%** | 0% | (none) | 0 | 2/2 |
| mx-1 | Tanglish + Tamil script | local | website | 19% | 19% | Instagram madhiri, Next week | 0 | 3/3 |
| mx-2 | Hinglish + Devanagari | local | website | 46% | 46% | premium | 0 | 4/4 |
| mx-3 | English + Hinglish, contradictory | local | website | 63% | 63% | Simple sa, nothing fancy | 1 | 9/9 (Run 1: 8/8) |

The per-item results (`param:status("quote")`) for every input are in the full output at the end of this file.

## What changed between Run 1 and Run 2

Only 5 of the 14 inputs gave different output. The other 9 are identical.

- **Native script now works for the basics.** All four Tamil-script and Devanagari inputs went from 0% with nothing found to 17% to 28%:
  - ta-1: found `ஒரு இணையதளம்` (website) and the vague timeline `சீக்கிரம்`.
  - ta-2: found `ஒரு லோகோ` (logo) and the budget `பட்ஜெட் 5000`.
  - hi-1: found `एक वेबसाइट`, the vague words `सादा`, `सुंदर`, `जल्दी`, and the open budget question `कितना खर्च`.
  - hi-2: found `एक ऐप` (app) and the budget `बजट 40000`.
- **New duplicate in mx-3** (see gap 5 below).

## What worked

- Every quote the engine produced was found word for word in the input: 63 of 63 quotes verified, with no invented quotes, including the Tamil-script and Devanagari quotes.
- English, Tanglish and Hinglish inputs in Roman script: deliverables, page counts, budgets in `Rs`, `₹` and `k` form, and day/week timelines were picked up.

## Failures and gaps (Run 2)

1. **Some native-script phrases are still missed.**
   - ta-1: the vague style word `எளிமையாக` (simple) was not flagged, and the cost question `விலை எவ்வளவு?` was not treated as an open budget question (`budget:missing` with no quote). The Hindi equivalent `कितना खर्च` in hi-1 was caught.
   - ta-2: the timeline `அடுத்த வாரத்திற்குள்` (within next week) was not found (`timeline:missing`).
   - hi-2: the features `बच्चे होमवर्क देख सकें और फीस ऑनलाइन भर सकें` (children can see homework and pay fees online) were not picked up as deliverables or as the definition of done.
   - mx-1: `அழகா இருக்கணும்` (should look beautiful) was not flagged as vague style. Unchanged from Run 1.
2. **Tanglish content offer missed.** tg-2: `Photos naan tharen` ("I'll give the photos") is reported as `content:missing`. Only English phrasing such as `I will provide` is matched.
3. **Deferred budget phrasing missed.** en-3: `budget is flexible` gives `budget:missing` with no quote. Only the order `flexible budget` is matched.
4. **Cut-off and duplicate quote.** tg-2: `deliverables:confirmed("Students should be able to see")` is a cut-off copy of the `done` item `should be able to see marks`. It is not a deliverable.
5. **New in Run 2: overlapping deliverables.** mx-3 now lists both `deliverables:confirmed("e-commerce store")` and `deliverables:confirmed("an e-commerce store")`, the same deliverable twice. In Run 1 it was listed once.
6. **Content quote cut short.** en-1: the quote is `I will provide the photos`, but the client also offered the menu text (`I will provide the photos and menu text`).
7. **Unrealistic scope vs budget and time not flagged.** mx-3 asks for 50 products, payments and login for `5k` in `3 days`. The only clash found was `Simple sa` vs `payments`. Nothing compares scope against budget or timeline, and the readiness is 63%, which reads as fairly ready.
8. **Reference in the wrong place.** mx-1: `Instagram madhiri photos podanum` (post photos like Instagram) is filed only as a vague style reference. It is also a feature request (a photo gallery or feed), which is not listed under deliverables.

## Full output, Run 2 (`main` at `c9eb8f6`, current)

```
run-inputs: 14 inputs, 2026-12-08T18:59:24.716Z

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
  engine: local  projectType: website  readiness: 17%
  items: deliverables:confirmed("ஒரு இணையதளம்") | scope:missing | style:missing | timeline:unclear("சீக்கிரம்") | budget:missing | content:missing | done:missing | revisions:missing
  vague: "சீக்கிரம்"
  clashes: (none)
  quotes: 2/2 verified

id: ta-2  lang: Tamil (Tamil script)
  engine: local  projectType: branding  readiness: 25%
  items: deliverables:confirmed("ஒரு லோகோ") | scope:missing | style:missing | timeline:missing | budget:confirmed("பட்ஜெட் 5000") | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 2/2 verified

id: hi-1  lang: Hindi (Devanagari)
  engine: local  projectType: website  readiness: 19%
  items: deliverables:confirmed("एक वेबसाइट") | scope:missing | style:unclear("सादा") | style:unclear("सुंदर") | timeline:unclear("जल्दी") | budget:missing("कितना खर्च") | content:missing | done:missing | revisions:missing
  vague: "सादा", "सुंदर", "जल्दी"
  clashes: (none)
  quotes: 5/5 verified

id: hi-2  lang: Hindi (Devanagari)
  engine: local  projectType: app  readiness: 28%
  items: deliverables:confirmed("एक ऐप") | scope:missing | style:missing | timeline:missing | budget:confirmed("बजट 40000") | content:missing | done:missing | revisions:missing
  vague: (none)
  clashes: (none)
  quotes: 2/2 verified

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
  items: deliverables:confirmed("e-commerce store") | deliverables:confirmed("an e-commerce store") | deliverables:confirmed("payments") | deliverables:confirmed("login") | scope:confirmed("50 products") | style:unclear("Simple sa") | style:unclear("nothing fancy") | timeline:confirmed("3 days") | budget:confirmed("5k") | content:missing | done:missing | revisions:missing
  vague: "Simple sa", "nothing fancy"
  clashes: “Simple sa” sits next to “payments”. These usually pull in opposite directions.
  quotes: 9/9 verified
```

<details>
<summary>Full output, Run 1 (<code>main</code> at <code>a13fc11</code>, before Tamil and Hindi script support)</summary>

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

</details>
