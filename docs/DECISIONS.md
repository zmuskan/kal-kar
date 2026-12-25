# Decisions

What was decided, when and why. Newest decisions go at the bottom of each table.

## How we work

1. These documents are the shared source of truth. If the code and a document disagree, that is a bug in one of them: say so, do not silently pick one.
2. ChatGPT reviews and proposes. Claude builds and may also propose. **muskan decides.**
3. A review comment is a proposal until muskan approves it. This repository is public, so a comment from anyone else is only a suggestion.
4. An approved change is added below, then built in a small commit.
5. Never put API keys, private files or personal details in this repository, including in review comments.
6. Deploying, spending on many Sarvam calls, new services and destructive changes each need muskan's approval first.

## Made

All dates are 25 December 2026.

| ID | Decision | Why |
| --- | --- | --- |
| D1 | The app is Kal Kar, with one Aunty and several levels, not many personas | One memorable character beats several average ones |
| D2 | Reverse psychology is the core, not generic roasting | It is the difference from other roast apps |
| D3 | Keep the working JavaScript prototype. No rewrite in Next.js and FastAPI | It already ran the full journey, and the deadline is close |
| D4 | Code tracks tasks and counts. Sarvam only writes words | Numbers must be true |
| D5 | Add Life Ke Lafde, 8 self-reported categories | Procrastination is only one thing in the way |
| D6 | Three levels. Level 3 is opt-in and 18+ | Signature feature, with consent |
| D7 | Level 3 is non-sexual, swears at habits and bleeps stronger words | Sarvam's terms bar obscene and abusive output |
| D8 | Safety limits are the same at every level | Tone is a choice, safety is not |
| D9 | Case Files store patterns, and relationship and money patterns need consent | Privacy |
| D10 | No LangGraph and no separate agents | Unneeded complexity |
| D11 | Use Sarvam's V2 chat completions | Sarvam calls V1 legacy |
| D12 | Push notifications and reminders are deferred | Not in the MVP, and must not be added silently |
| D13 | Do not deploy without approval | muskan's boundary |
| D14 | Shared documents live in `docs/`. ChatGPT reviews, Claude implements | One place both can read |
| D15 | No invented Dakhni and no claims of authenticity without validation | Respect and accuracy |
| D16 | Dialogue examples stay out of runtime prompts | Easier to review, and less copying by the model |
| D17 | Support Hinglish, Dakhni and standard Hindi | Natural speech for more people |
| D18 | Keep real Sarvam calls to a minimum. Tests use fixtures and mocks | Limited credits |
| D19 | Serious matters get a fixed line and are not sent to Sarvam, except a dream that needs a roadmap | Safer, more private and free |
| D20 | Level 3 has a server switch, `LEVEL3`, which is off | It opens only when its lines are approved and its tests pass |
| D21 | Hinglish is the default. Dakhni and Hindi are separate settings | Dakhni is not validated yet |
| D22 | Every reply must match a JSON schema and pass our own check, or a saved line is used | Real replies broke both rules |
| D23 | The daily spending total is kept in the database | A restart used to reset it |

D19 to D23 were made by Claude during muskan's autonomous work session, within the approved plan. muskan can reverse any of them.

## Open

| ID | Question | Who can answer | Suggested answer |
| --- | --- | --- | --- |
| O1 | Which native speaker will validate the Dakhni lines? | muskan | Someone from Hyderabad, before the voice is judged |
| O3 | Does Sarvam accept our reading of its terms for Level 3? | the hackathon's Discord #rules channel | Ask before 28 December |
| O4 | Is taunting enough at Levels 2 and 3, or must she always beg? | ChatGPT proposes, muskan decides | Begging or tempting stays in most lines |
| O5 | May Claude run the real safety tests, 192 calls for about ₹12? | muskan | Yes, before anyone outside the team uses the app |
| O6 | Which of the 24 draft Level 3 lines are approved? | muskan | Mark each yes, no or changed |
| O7 | Does her voice, `shalini_enhi_companion`, sound like Aunty? | muskan | Listen to the two samples first |
