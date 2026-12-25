# Product spec

**Kal Kar** knows what you want from life, notices the *lafda* getting in the way, and turns that moment into 10 minutes of action. An Indian aunty begs you to do it tomorrow. You prove her wrong.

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
| 2. Roadmap | Three milestones and one task small enough for 10 minutes | Built |
| 3. Lafda | The user picks one of 8 categories, or says it in their own words | Built |
| 4. Aunty | She takes procrastination's side and begs them not to start | Built |
| 5. Defiance | "Nahi aunty, I'm doing it" starts 10 minutes while she tempts them | Built |
| 6. Result | Finished: she is heartbroken. Postponed: she is proud | Built |
| 7. Verdict | Today's real counts, her reaction, a share image | Built |

Every line from Aunty must lead to one small action. The roast gets someone to open the app; the action is the point.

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

## Three levels (1 and 2 Built, 3 Built but switched off)

1. **Sanskaari Aunty**, the default. Mild, no profanity.
2. **Taana Specialist**. Sharp reverse psychology and family drama.
3. **Besharam Aunty**. Slang, mild swearing and TV-style bleeps. The user must choose it and confirm they are 18 or older.

Level 3 stays off (`LEVEL3=off`) until its lines are approved and its safety tests pass. Tone is defined in [AUNTY_PERSONA.md](AUNTY_PERSONA.md). The limits, which are the same at every level, are in [SAFETY_RULES.md](SAFETY_RULES.md).

## Case Files (Built)

A case file is one recurring pattern with a count, such as "checking a profile when you should be studying: 4 times this month".

- **Stored:** category, a pattern from a fixed list, count, last date. For everyday excuses only, the user's own words too.
- **Never stored:** names, messages, health details, or what someone wrote about a relationship or money.
- Relationship and money patterns need a "Yes, remember this" first.
- The user can see everything, mute one, delete one, switch memory off, or delete all their data.

Muting stops the count and stops her bringing it up. "Forget this" also removes the reasons and words behind it. Distress, illness and money worry are never stored.

## Language

Aunty should speak **Hinglish**, **Dakhni** and **standard Hindi** naturally, and the user picks. All three are separate settings, and Hinglish is the default. Dakhni is labelled "being checked" in the app. Indian English is offered too. Seven more languages are listed, but nobody who speaks them has checked her in them. Rules are in [DAKHNI_STYLE_GUIDE.md](DAKHNI_STYLE_GUIDE.md).

## MVP and stretch

| Feature | MVP | Stretch |
| --- | --- | --- |
| Core journey | dream to verdict | weekly review |
| Lafde | 8 categories, one classifier | trends across categories |
| Levels | 1 and 2; 3 once it passes its safety tests | a level per category |
| Case Files | see, mute, delete, switch off | monthly summary |
| Voice | speak to her, hear her, captions | other Indian languages, checked by native speakers |
| Memes | a file with expiry dates | live trend discovery |
| Sharing | verdict image | voice or video clip |

**Deferred:** push notifications and reminders. They are not in the MVP and must not be added without muskan's decision.

## Technology

One Node.js server, plain HTML, CSS and JavaScript, and Postgres. Code does all task tracking and counting. Sarvam writes roadmaps and Aunty's words, and never supplies a number.

| Sarvam product | Use | Status |
| --- | --- | --- |
| Sarvam 105B, `POST /v2/chat/completions` | roadmaps and replies | Built and run for real |
| Saaras v4 | speech to text | Built. Tested for real with Aunty's own recorded lines, not yet with a person at a microphone |
| Bulbul v4 Flash | Aunty's voice | Built and run for real. No person has judged how she sounds yet |

The API key is read only by the server, from a private setting.

## Milestones

| Milestone | Target | Status |
| --- | --- | --- |
| 1. First real Sarvam text reply | 25 to 26 Dec | Done |
| 2. Voice and public link | 26 Dec | Voice done. Public link not started: deployment needs muskan's approval |
| 3. Lafde and memory | 27 Dec | Done |
| 4. Level 3 and safety | 28 Dec | Code and mocked tests done. Real safety runs and Level 3 line approval remain |
| 5. Launch | 29 Dec, submitted by 8 PM | Not started |

Submissions close at 12 AM IST on 30 December 2026.
