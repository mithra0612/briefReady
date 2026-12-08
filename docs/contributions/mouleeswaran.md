# Contribution statement: Mouleeswaran P

Team ADRIFT, CodeAstra India 2026. Team: Madhumithra M (team lead) and me.
GitHub: MOULEESWARAN-25. This file covers only my own part. Madhumithra's work on the app itself is hers, and is not listed here.

## Round 1

> **PLACEHOLDER, not filled in yet.** I have not yet written down what I did in Round 1.
> Only things I did myself and can confirm will go here (for example research, plan, samples, slides).
> Use of any AI tools in Round 1 will also be stated here.

## Round 2

I worked on my own branches and my own files only, without changing the app code my teammate was working on.
All of it was done with Claude Code (see "AI assistance" below).

**Task A: real-input testing.** Branch `test/real-inputs` (commits `4d15fb1`, `3079b23`, `6355f18`).
- 14 test client requests in English, Tanglish, Hinglish, Tamil script, Hindi in Devanagari and mixed (`tests/fixtures/real-inputs.ts`). I asked Claude Code to write these instead of writing them myself. They are labelled as AI-drafted and not taken from real client chats.
- A script that runs every request through the app's `analyze()` function (`scripts/run-inputs.ts`).
- `docs/testing.md`, with the real output of that run on the local engine and a list of failures and gaps. The main finding: requests written only in Tamil script or Devanagari scored 0% with nothing extracted. This run was on `main` at `a13fc11`, before Madhumithra's later commit that added Tamil and Hindi script support.

**Task B: Tamil and Hindi questions in native script.** Branch `feat/native-questions` (commits `7ffde8e`, `aff29f7`).
- Client questions, greeting, closing line and tap options in Tamil script and in Devanagari (`lib/questions-native.ts`), with the same structure as the existing question bank.
- A test that checks every topic and option list matches the existing bank (`tests/native.ts`).
- At the time of writing, the Tamil and Hindi wording has not yet been reviewed by a native speaker. I will review the Tamil, and Madhumithra will check it again before merging. It is not connected to the app yet.

**Task C: user-testing template.** Branch `docs/user-testing` (commit `3324857`).
- `docs/user-testing.md`, a template and rules for recording user-testing sessions without names. No sessions have been recorded yet.

**Task D: this statement.** Branch `docs/contribution-mouleeswaran`.

Madhumithra wrote the task list (tasks A to D and their rules). My part in Round 2 was running these tasks with Claude Code, giving it my decisions (for example, to have it draft the test requests), and pushing the results under my own name.

## AI assistance

I used **Claude Code** (Anthropic) for all of my Round 2 work. It:
- set up the repository on my machine and ran the tests and type check,
- wrote the test requests, the run script and the testing report,
- wrote the Tamil and Hindi wording and its test,
- wrote the user-testing template and this statement, based on what I confirmed.

Every commit from this work has a `Co-Authored-By: Claude` line. The results in `docs/testing.md` come from actually running the code, not from Claude Code's guesses.
