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
| D24 | Aunty is 75, sharp and confident, in every level and mode | muskan. An earlier line in the same brief said "middle-aged"; 75 is the later and more detailed instruction |
| D25 | Her formula is taunt, scolding, reverse psychology, a little motivation and action. This widens D2 | muskan |
| D26 | Two language modes: Hindi Aunty (default) and Hindi + Dakhni Aunty. Replaces D17 and D21 | muskan |
| D27 | Taana Specialist is the default level | muskan called it the main experience |
| D28 | Level 3 has no swearing and no bleeps. Replaces that part of D7 | muskan |
| D29 | **Voice generation, cloning and voice experiments are paused** until muskan sends recordings and approves the next step. No sample is approved. `VOICE` is off in the code | muskan |
| D30 | "Bhutiya" may describe a plan, never a person | Claude's reading of two instructions that pull apart |
| D31 | Level 3 opens with only muskan's own saved lines. Replaces D20 | They wrote them. Live replies still wait for the safety tests |
| D32 | Finished tasks and tiredness use saved lines only | Real replies got both wrong |
| D33 | Positioning: a personalised accountability character. "Your excuses have met their match." replaces "Your dreams can wait. Aunty insists." | muskan |
| D34 | She is 75 and insists she is 45. Adds to D24, and settles the "45-year-old" in a later brief | muskan |
| D35 | Code, not Sarvam, chooses her approach, from what happened after the same excuse | It can be tested and explained, and it adapts even with saved lines |
| D36 | The app shows what she remembered and which approach she chose | Memory should be visible, and it makes the difference clear in a demo |
| D37 | Muting a case also stops her quoting it. Before, only the count stopped | A bug found in the audit |
| D38 | Aunty is the photorealistic character muskan made with ChatGPT. Replaces every drawing of her | muskan. They confirmed she is fictional and AI-generated, so her pictures may be in this public repository |
| D39 | One still photo, with face and mouth layers over it | Her room and sari stay still, and it costs no credits |
| D40 | No image-to-video | It could not react to the user, and it would be a large download |
| D41 | If-then plans, a 10, 5 or 2 minute choice, a pause on the clock, and a gentle restart | muskan's behavioural design brief |
| D42 | No streaks and no claims about how long a habit takes | The research, and "do not shame users for missing a day" |
| D43 | On an even day, with as many finished as postponed, she is proud | Finishing something should not end in a sad face |
| D44 | Aunty's voice is Shalini, an existing Sarvam voice, not a clone. Replaces the recordings part of D29. muskan approved it on 25 December. She speaks only when someone taps "Hear Aunty", never by herself | muskan |
| D45 | A separate Sarvam call sorts every typed excuse and dream before any joke is shown, at every level | The safety run: the joke writer could not also be the judge |
| D46 | When Sarvam marks something serious, only a line written by a person is shown | The same run |
| D47 | What someone says about their body, caste, religion, gender or sexuality gets a fixed line and is not saved | The same run |
| D48 | The daily verdict is a saved line with the app's own numbers, not written by Sarvam | None of 5 live verdicts was good enough: wrong numbers, or a finished task ignored |
| D49 | Someone's first excuse of a kind gets no line, live or saved, that hints at earlier times | Sarvam told first-time users they had done it before in 3 of 5 tries |
| D50 | No saved line comes back for a person until every other line that fits has been said. Each person's count is kept by line id in the `heard` table | muskan does not want people bored by repeats |
| D51 | The bank grows by situation, 144 new lines first and not 1,000 at once. 8 Level 3 and 14 Dakhni lines are drafts and hidden until muskan or a native speaker approves them | Better 7 good lines for each moment than 100 that say the same thing |
| D52 | Of the 166 new lines, 109 Hindi ones stay in use and 7 Besharam ones are now on, both provisionally. 36 are kept under `rejected` in `data/lines.json`, which the app never reads. 14 Dakhni ones wait for a native speaker | muskan's review |

D19 to D23, D30 to D32, D35 to D37, D39, D40, D43 and D45 to D51 were made by Claude, within muskan's direction. muskan can reverse any of them.

## Open

| ID | Question | Who can answer | Suggested answer |
| --- | --- | --- | --- |
| O1 | Which native speaker will validate the Dakhni lines? | muskan | Someone from Hyderabad, before the voice is judged |
| O3 | Does Sarvam accept our reading of its terms for Level 3? | the hackathon's Discord #rules channel | Less pressing now that Level 3 has no swearing |
| O5 | May the app go live on Render? | muskan | **Not yet, 25 December.** First: the first-time-user test, a review of `sidestep-1` and `sidestep-2`, native feedback on the Dakhni, a wider live safety test, and checks of Render, a phone and the microphone. The verdict stays out of Sarvam's hands. No paid calls without approval |
| O6 | Which of the 6 draft Level 3 lines are approved? | muskan | Mark each yes, no or changed |
| O7 | Should Sarvam write Besharam Aunty's lines too? | muskan | Not for the first public link |
| O8 | Should English be a third mode? | muskan | Not for the hackathon |
