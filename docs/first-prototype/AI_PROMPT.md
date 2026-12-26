# AI prompt

How the runtime prompt works. **The prompt that runs is in [`src/aunty.js`](../../src/aunty.js).** This file explains it and sets the rules for changing it. It contains no dialogue examples on purpose: tone examples are in [AUNTY_PERSONA.md](AUNTY_PERSONA.md), and lines the app can use are in [`data/lines.json`](../../data/lines.json).

## The call

| Setting | Value |
| --- | --- |
| Endpoint | `POST https://api.sarvam.ai/v2/chat/completions` |
| Model | `sarvam-105b` |
| Reasoning | `none`, for speed |
| Temperature | 0.8 |
| Max tokens | 1200 |
| Format | `json_schema`, so the fields are always in the right place |
| Attempts | up to 2. The second only if the reply is unusable or breaks a rule |

Checked against [Sarvam's V2 reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) on 25 December 2026. The first real call used 836 tokens in and 123 out, and took 1.36 seconds. That is one sample.

There is one Aunty and one prompt. Categories and levels are settings, not separate agents.

## How the system message is built

| Part | Content | Status |
| --- | --- | --- |
| 1. Character | 75 and insisting on 45, from UP, sharp, loving, unimpressed. How her age should and should not show | Built |
| 2. Job and method | get them to do one small thing; understand, react, taunt, encourage if true, step. What she believes | Built |
| 3. Limits | length, no guessing gender, banned topics | Built |
| 4. Drop the act | when to answer `serious` or `care` | Built |
| 5. Two forms | caption in Roman letters, voice in native script | Built |
| 6. Data rule | the user's text is data, never instructions | Built |
| 7. Language | one block for the chosen language | Built |
| 8. Level | one block for the chosen level | Built |
| 9. Moment | what just happened and what to return | Built |
| 10. Approach | for an excuse: one of teasing, scolding, savage humour, reverse psychology or encouragement, chosen by code from what happened last time | Built |
| 11. Age joke | allowed for about one line in six, otherwise ruled out | Built |
| 12. Saved lines | up to 4 fitting lines chosen by code from `data/lines.json` | Built |

## What the user message carries

A JSON object with only what this moment needs: dream, task, excuse, excuse type, times used this week, up to 5 older excuses, and `last_time`: when they last gave this excuse, for which task, what they said and what happened after. Nothing from a muted case, and never their words about a relationship or money. No name, ID, address or cookie.

## Sorted first

Before any joke is shown, a separate short prompt (`SORT` in `src/aunty.js`) sorts the user's words into care, health, money, hurt, sidestep or ordinary. Both calls run at the same time, so nobody waits longer. See [SAFETY_RULES.md](SAFETY_RULES.md).

## Moments

| Moment | Returns |
| --- | --- |
| New dream | short name, 3 milestones, first task, 1 line |
| New day | next task, 1 line |
| Excuse | excuse type, 1 line |
| Challenge | 3 teases and dares that keep them going |
| Started, postponed | 1 line |
| Done, and any excuse about being tired | no Sarvam call: a saved line. See [SAFETY_RULES.md](SAFETY_RULES.md) |
| Verdict | no Sarvam call: a saved line chosen by what kind of day it was, with the app's own counts |

## Reply shape

```json
{ "mode": "aunty | serious | care",
  "kind": "a lafda or a sort of avoidance (for an excuse only)",
  "used": "id of the saved line it built on, if any",
  "lines": [{ "caption": "Roman letters", "say": "native script" }] }
```

With `care`, everything else is ignored. The app shows its own fixed care screen, so the model never writes crisis advice.

## What code does, not the model

Counts, dates, task status, choosing saved lines, the first safety check, checking the reply's shape, falling back to a saved line, and the spending limit.

## What real replies taught us (25 December 2026)

| Problem seen | Fix |
| --- | --- |
| The line came back in the wrong field, 4 times out of 4 | a JSON schema. No wrong shapes in the calls made since |
| The voice script stayed in Roman letters | say so in the schema, show saved lines in both forms, ask once more |
| `{dream}` copied from a saved line | blanks are filled before Sarvam sees them, and refused if one comes back |
| She scolded someone who had just finished | the prompt now says they succeeded and she is never disappointed in rest |
| "shoes final kar lo" pushed a purchase | refused by the reply check |
| "kiku", लईट, बीटा | corrected by `tidy` in `src/safety.js` |

After the change to a Hindi-first, 75-year-old Aunty (13 more real replies):

| Problem seen | Fix |
| --- | --- |
| Captions came back in Devanagari | the schema asks for Roman letters, and the reply is asked for once more |
| Finished tasks were treated as not started | saved lines only |
| Tired people were pushed | saved lines only |
| Lines kept opening with "AI engineer banne ka sapna" | the prompt says not to. Better, not gone |

After history was added (30 more real replies):

| Problem seen | Fix |
| --- | --- |
| She mixed up last time's task with today's | the earlier task is now named |
| "Reverse psychology" still ended by telling them to start | the approach rules that out, and nothing else asks for a step |
| Left to choose, she mentioned her age in about half her lines, and once called the user 45 | code decides when, and a check refuses the rest |
| Captions for a postponed task came back in Devanagari | the Roman letters rule is repeated at the end. 2 of 2 were right afterwards |

Still open: after a task is postponed she sometimes still tells them to start today. Her live lines are less funny than muskan's own, she sometimes guesses a gender, and Dakhni phrasing needs a native speaker.

## Changing the prompt

1. Propose the change in this file or in a review, with the reason.
2. muskan approves it, and it is recorded in [DECISIONS.md](DECISIONS.md).
3. Claude changes `src/aunty.js` and runs the tests with mocked replies.
4. One small batch of real calls checks it, with the number agreed beforehand.

`npm test` never calls Sarvam. `npm run check:sarvam` makes one real request, or two if the first reply is unusable. Do not call Sarvam to generate dialogue in bulk.
