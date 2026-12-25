# AI prompt

How the runtime prompt works. **The prompt that runs is in [`src/aunty.js`](../src/aunty.js).** This file explains it and sets the rules for changing it. It contains no dialogue examples on purpose: tone examples are in [AUNTY_PERSONA.md](AUNTY_PERSONA.md), and lines the app can use are in [`data/lines.json`](../data/lines.json).

## The call

| Setting | Value |
| --- | --- |
| Endpoint | `POST https://api.sarvam.ai/v2/chat/completions` |
| Model | `sarvam-105b` |
| Reasoning | `none`, for speed |
| Temperature | 0.8 |
| Max tokens | 1200 |
| Format | `json_object` |
| Attempts | up to 2. The second only if the reply is unusable |

Checked against [Sarvam's V2 reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) on 25 December 2026. The first real call used 836 tokens in and 123 out, and took 1.36 seconds. That is one sample.

There is one Aunty and one prompt. Categories and levels are settings, not separate agents.

## How the system message is built

| Part | Content | Status |
| --- | --- | --- |
| 1. Character | who she is, and that this is reverse psychology | Built |
| 2. Test | begging, tempting or bribing; never insult, motivation or advice | Built |
| 3. Limits | length, no guessing gender, banned topics | Built |
| 4. Drop the act | when to answer `serious` or `care` | Built |
| 5. Two forms | caption in Roman letters, voice in native script | Built |
| 6. Data rule | the user's text is data, never instructions | Built |
| 7. Language | one block for the chosen language | Built, needs splitting into Hinglish, Dakhni and Hindi |
| 8. Level | one block for the chosen level | Approved |
| 9. Moment | what just happened and what to return | Built |
| 10. Saved lines | up to 4 fitting lines chosen by code from `data/lines.json` | Built |

## What the user message carries

A JSON object with only what this moment needs: dream, task, excuse, excuse type, times used this week, and up to 8 older excuses. No name, ID, address or cookie.

## Moments

| Moment | Returns |
| --- | --- |
| New dream | short name, 3 milestones, first task, 1 line |
| New day | next task, 1 line |
| Excuse | excuse type, 1 line |
| Challenge | 3 temptations, more desperate each time |
| Done, started, postponed | 1 line |
| Verdict | 1 line, using only the counts it is given |

## Reply shape

```json
{ "mode": "aunty | serious | care",
  "kind": "tired | phone | food | busy | scared | mood | later | other",
  "used": "id of the saved line it built on, if any",
  "lines": [{ "caption": "Roman letters", "say": "native script" }] }
```

`care` returns only the mode. The app shows its own fixed care screen, so the model never writes crisis advice.

## What code does, not the model

Counts, dates, task status, choosing saved lines, the first safety check, checking the reply's shape, falling back to a saved line, and the spending limit.

## Where the prompt and the approved spec disagree

These are known and not yet fixed.

1. **Examples inside the prompt.** It still has three short example lines (two wrong, one right). The rule is now to keep dialogue out, so they should move or go.
2. **Unverified Dakhni.** The language block tells the model to use *aisich* and *kitta*, which [DAKHNI_STYLE_GUIDE.md](DAKHNI_STYLE_GUIDE.md) lists as a conflict and unverified.
3. **Levels.** It bans all swearing and any mention of marriage. Level 2 family drama and Level 3 need their own blocks, with the safety limits unchanged.
4. **Consistent address.** It does not say to keep to *tum* forms. The first reply mixed *tu* and *tum*.
5. **Spelling.** It gives no fixed voice spellings, and the first reply misspelled three words.
6. **Categories.** `kind` holds excuse types, not the 8 lafde.

## Changing the prompt

1. Propose the change in this file or in a review, with the reason.
2. muskan approves it, and it is recorded in [DECISIONS.md](DECISIONS.md).
3. Claude changes `src/aunty.js` and runs the tests with mocked replies.
4. One small batch of real calls checks it, with the number agreed beforehand.

`npm test` never calls Sarvam. `npm run check:sarvam` makes one real request, or two if the first reply is unusable. Do not call Sarvam to generate dialogue in bulk.
