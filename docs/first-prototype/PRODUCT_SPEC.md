# Product spec

**Your excuses have met their match.**

**Kal Kar** is a personalised accountability character. It knows what you want from life, notices the *lafda* getting in the way, and turns that moment into 10 minutes of action. An Indian aunty, 75 and insisting she is 45, taunts, scolds, dares and now and then encourages you until you get up and do it.

Status words used in every document here:

- **Built**: in the code, with tests.
- **Approved**: muskan has agreed to it, but it is not in the code yet.
- **Proposed**: needs muskan's decision.

## Who does what

| Role | Who |
| --- | --- |
| Product owner, final decision on everything | muskan |
| Product architect, persona and dialogue director, language, safety and technical reviewer | ChatGPT |
| Primary implementation engineer | Claude Code |

How a change gets made is in [DECISIONS.md](DECISIONS.md).

## The journey

| Step | What happens | Status |
| --- | --- | --- |
| 1. Dream | The user says or types what they want from life | Built |
| 1b. Honest questions | The best thing about getting there, what gets in the way, and an if-then plan. Can be skipped | Built |
| 2. Roadmap | Three milestones and one task small enough for 10 minutes | Built |
| 3. Lafda | The user picks one of 8 categories, or says it in their own words | Built |
| 4. Aunty | She answers that exact excuse with a taunt, a scolding or a dare, and one small step | Built |
| 5. Defiance | "Dekh lena aunty, I'm doing it" starts 10, 5 or 2 minutes, with a pause, while she teases and dares them | Built |
| 6. Result | Finished: her best taunt is wasted, and her pride slips out. Postponed: she has noted it, and offers 2 minutes today | Built |
| 7. Verdict | Today's real counts, her reaction, a share image | Built |

Every line from Aunty must lead to one small action. The roast gets someone to open the app; the action is the point.

## What makes it different (Built)

Aunty recognises an excuse, recalls how it ended last time, answers differently because of that, sets a 10-minute challenge, and remembers the result.

It is not a motivational chatbot, a task planner, a voice assistant, a quote generator or a tool that diagnoses anyone.

| Capability | How it works |
| --- | --- |
| **Case Files** | For each repeated excuse: how often, what the user said, and whether that task was then finished, started or postponed. Shown to the user, who can mute or delete it |
| **Reverse psychology engine** | Code picks one of five approaches from that history, before Sarvam writes a word. Sarvam writes the line in that approach |
| **Defiance Mode** | 10 minutes on one small task. The user reports finished, started or stopped, and the report changes the next conversation |

How the approach is chosen, in [`src/approach.js`](../../src/approach.js):

| Last time, after this same excuse | Approach now |
| --- | --- |
| never used before | teasing, or encouragement for a fear of failing |
| they finished the task | encouragement, with that as the proof |
| they worked on it but did not finish | reverse psychology: a bet that they will stop again |
| they postponed it | scolding first. Then whatever has worked on them before, or else something not just tried: reverse psychology, then savage humour |
| they rested | nothing. Rest is never held against anyone |

Relationships and money only ever get teasing or encouragement. Level 1 never gets savage humour. The app tells the user what she remembered and which approach she is using.

**The demo:** give the same excuse twice. The first time she teases. The second time she quotes the first and has changed her approach.

## Life Ke Lafde (Built)

These are things people tell Aunty about themselves. They are not diagnoses, and the app never watches what anyone does on their phone.

| Category | The small action |
| --- | --- |
| Doomscrolling | phone face down, 10 minutes on today's task |
| Situationship | leave the chat closed for 10 minutes |
| Draining relationship | 10 minutes on something that is yours |
| Shopping impulse | leave the cart for 10 minutes, then decide |
| Comparison | one step on your own milestone |
| Overthinking | write two options and one next step |
| Validation seeking | 10 minutes on work nobody has seen yet |
| Avoidance | the smallest piece of the task |

When the category is unclear, or it is about a relationship or money, Aunty asks one question with tap answers before she jokes. One answer always means "this is hurting me" or "money is a real worry", and it switches the jokes off.

## Three levels (Built)

1. **Sanskaari Aunty.** Mild.
2. **Taana Specialist**, the default and the main experience. Sharp, direct, clever.
3. **Besharam Aunty.** Boldest and most theatrical, with no vulgar language. The user must choose it and confirm they are 18 or older. For now she uses only saved lines written by muskan, and Level 2 lines where there is none.

Tone is defined in [AUNTY_PERSONA.md](AUNTY_PERSONA.md). The limits, which are the same at every level, are in [SAFETY_RULES.md](SAFETY_RULES.md).

## Case Files (Built)

A case file is one recurring pattern with a count, such as "checking a profile when you should be studying: 4 times this month".

- **Stored:** category, a pattern from a fixed list, count, last date. For everyday excuses only, the user's own words too.
- **Never stored:** names, messages, health details, or what someone wrote about a relationship or money.
- Relationship and money patterns need a "Yes, remember this" first.
- The user can see everything, mute one, delete one, switch memory off, or delete all their data.

Muting stops the count and stops her bringing it up. "Forget this" also removes the reasons and words behind it. Distress, illness and money worry are never stored.

## Language (Built)

The user picks one of two modes. Everything else about Aunty stays the same.

1. **Hindi Aunty**, the default: natural UP-style Hindi and Hinglish, with no Dakhni.
2. **Hindi + Dakhni Aunty:** the same, with Hyderabadi Dakhni where it comes naturally.

People can write or speak to her in a mix of languages. A separate English mode was asked for earlier the same day and then left out of the two-mode list, so it is in the code but not offered. Seven more languages are kept the same way. Rules for Dakhni are in [DAKHNI_STYLE_GUIDE.md](DAKHNI_STYLE_GUIDE.md).

## MVP and stretch

| Feature | MVP | Stretch |
| --- | --- | --- |
| Core journey | dream to verdict | weekly review |
| Lafde | 8 categories, one classifier | trends across categories |
| Levels | all three; live Level 3 replies once they pass the safety tests | a level per category |
| Case Files | see, mute, delete, switch off | monthly summary |
| Voice | speak to her, captions, and her own voice once muskan approves one | other Indian languages, checked by native speakers |
| Memes | a file with expiry dates | live trend discovery |
| Sharing | verdict image | voice or video clip |

**Deferred:** push notifications and reminders. They are not in the MVP and must not be added without muskan's decision.

## Technology

One Node.js server, plain HTML, CSS and JavaScript, and Postgres. Code does all task tracking and counting. Sarvam writes roadmaps and Aunty's words, and never supplies a number.

| Sarvam product | Use | Status |
| --- | --- | --- |
| Sarvam 105B, `POST /v2/chat/completions` | roadmaps and replies | Built and run for real |
| Saaras v4 | speech to text | Built. Tested for real with Aunty's own recorded lines, not yet with a person at a microphone |
| Bulbul v4 Flash | Aunty's voice | Built and run for real, now switched off. No voice is approved: see [VOICE.md](VOICE.md) |

The API key is read only by the server, from a private setting.

## Milestones

| Milestone | Target | Status |
| --- | --- | --- |
| 1. First real Sarvam text reply | 25 to 26 Dec | Done |
| 2. Voice and public link | 26 Dec | Voice paused by muskan. Public link not started: deployment needs muskan's approval |
| 3. Lafde and memory | 27 Dec | Done |
| 4. Level 3 and safety | 28 Dec | Code and mocked tests done. Real safety runs remain |
| 5. Launch | 29 Dec, submitted by 8 PM | Not started |

Submissions close at 12 AM IST on 30 December 2026.
