# Work report, 25 December 2026

Nothing has been deployed.

## Session 5: voice, safety run and getting ready for a public demo

- **Voice:** Shalini is on, and only plays on a tap.
- **Safety:** the real run found 41 failures in 192 replies. They are fixed, and the rechecks pass. The full table is in [SAFETY_RULES.md](SAFETY_RULES.md).
- **Together, with live Sarvam:** both language modes, all three levels, Shalini's voice, memory changing her approach, the 10-minute challenge with a pause, the verdict and the Care screen were run through the real server.
- **Deploy file:** it skipped installing packages, so it would have failed. Fixed, and it now sets up its own database. A clean install with a real Postgres database works. Render itself is untested.
- **Before launch:** a first excuse is no longer called a repeat, and the verdict uses the app's own numbers. About 60 more text calls, about ₹0.80.
- **More lines:** 116 new saved lines after muskan's review, 14 Dakhni drafts still hidden, and none repeats until the set for that moment is used up.
- **Tests:** `npm test` 55 of 55.
- **Sarvam use:** about 460 text calls and 4 voice calls, about ₹7 at list prices. The run needed more than 192 calls because a refused line is asked for again, and because one recheck was cut off by mistake and repeated. Sarvam also turned away 92 requests for coming too fast, which are not counted.
- **Demo evidence:** [the screens](images/screens.webp).

### Blockers and limits

- muskan's approval to deploy, and their Sarvam key entered on Render.
- 60 text requests a minute on Sarvam's pay-as-you-go plan: about 30 excuses a minute across everyone.
- Not tried: a real phone, the microphone by a person, a screen reader, Render.
- No native speaker has checked the Dakhni.

## Session 4: new look and behavioural design

- **Look:** the photorealistic Aunty fills the scene, with seven expressions and a talking mouth. See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) and [FRONTEND_EXPERIENCE.md](FRONTEND_EXPERIENCE.md).
- **Behaviour:** if-then plans, WOOP questions, 10, 5 or 2 minute tasks, a pause on the clock, gentle restarts, a seven-day record. See [BEHAVIOURAL_SCIENCE.md](BEHAVIOURAL_SCIENCE.md).
- **Voice:** Shalini is chosen and set. Three audition lines are made. Live voice is still off.
- **Tests:** `npm test` 46 of 46. Browser runs at phone and laptop size, with a keyboard alone, and with reduced motion.
- **Sarvam calls:** 3 voice calls for the audition, 210 characters, about ₹0.42. No text calls. The new plan wording in her prompt has therefore not been tried with a real reply.
- **Still open:** a real phone, a screen reader, the microphone, the 192-call safety test, a native check of the Dakhni, and a public link.

## Session 3: your excuses have met their match

- **Memory:** the same excuse now gets a different approach, based on how it ended last time. The user sees what she remembered.
- **Commits:** `50e570f`, `fc01874`, `b0bf3bc`.
- **Sarvam calls:** 30 text calls, about ₹0.60. No voice.

## Session 2: Hindi-first Aunty, 75 years old

### Changed

- **Character:** 75, from UP, sharp and confident. She taunts, scolds, dares and sometimes encourages, then gives one small step.
- **Language:** two modes, Hindi Aunty (default) and Hindi + Dakhni Aunty. Same Aunty, levels, memory and safety rules.
- **Levels:** Taana Specialist is the default. Besharam Aunty is open to adults with muskan's own lines, and has no swearing or bleeps.
- **Saved lines:** the Hindi ones are rewritten. The Dakhni ones are unchanged.
- **Look:** silver hair, laugh lines, and new wording on the screens.
- **Voice:** paused. The app cannot call Bulbul unless `VOICE=on`. What cloning would need is in [VOICE.md](VOICE.md).

### Commits

- [`704cb9a`](https://github.com/zmuskan/kal-kar/commit/704cb9a784bb67cffd71c375122306f78d89b5d4) Make Aunty 75 and Hindi-first, with two language modes and voice switched off
- [`a05ef2e`](https://github.com/zmuskan/kal-kar/commit/a05ef2e747cbff835ab62567e97750ab48f89832) Draw Aunty at 75 and update the words on every screen
- [`51f5d9e`](https://github.com/zmuskan/kal-kar/commit/51f5d9e19071fd2a030d893fb3fd6f0c31a32cbc) Update the shared documents for the new direction, and add VOICE.md

### Tests

- `npm test`: 33 of 33 pass, with no Sarvam calls. They cover both modes at all three levels, muskan's own examples, and the voice switch.
- Browser run on a phone-sized screen with saved lines: no page errors.
- Security checks: no secrets in Git history.

### Real Sarvam calls: 17

- 13 text calls, to check the new character. They led to the fixes in [AI_PROMPT.md](AI_PROMPT.md).
- 4 voice samples, made just before the pause on voice was read. None since.
- Estimated cost: about ₹1 at list prices.

### Still open

- No voice is approved. The microphone has not been tried by a person.
- Real safety tests (192 text calls, about ₹12) wait for muskan's approval. Live Level 3 replies wait for them.
- Live lines are less funny than muskan's own.
- No native speaker has checked the Dakhni. The older Dakhni lines still follow the earlier "begging" character.
- No public link yet.

## Session 1: lafde, levels, memory, safety and first voice test

Parts of this were changed by session 2.

Autonomous session by Claude Code. Nothing was deployed.

### Built

- **Life Ke Lafde:** 8 categories, each with one small action. Relationships and shopping get one question first.
- **Levels:** 1 and 2 work. Level 3 is built, with an 18+ check and bleeps, but is switched off.
- **Case Files:** see, mute, forget, or turn memory off. Relationship and money patterns are kept only after a yes.
- **Safety:** wider word lists, fixed kind lines for serious matters, and a check on every line she writes. Jokes stay off after distress. There is a pause and a serious mode.
- **Languages:** Hinglish (default), Dakhni, Hindi and Indian English are separate.
- **Sarvam:** text, voice and speech-to-text all ran for real through the app's code.

### Commits

- [`8a114c4`](https://github.com/zmuskan/kal-kar/commit/8a114c4a861d071c1b39775abd2c14e8480c2f48) Track dreams, tasks, excuses and progress in a database
- [`e7cf9fd`](https://github.com/zmuskan/kal-kar/commit/e7cf9fd35201e66ebbfb5fcff0337b64556aa06c) Add Aunty: roadmaps, replies, voice, safety and a daily spending limit
- [`84965c2`](https://github.com/zmuskan/kal-kar/commit/84965c25475b3d82823fda58dab3a7abf7a00e56) Add the app: Aunty's living room, 10-minute challenge, verdict and share image
- [`4bcb620`](https://github.com/zmuskan/kal-kar/commit/4bcb6204c7114c6f38f4911a64c2e71ddbb9cc23) Use Sarvam's V2 chat endpoint and add a one-call live check
- [`b73138f`](https://github.com/zmuskan/kal-kar/commit/b73138f71befc0bedcf26aaadbe88a5bb5b5aaaf) Add shared product, persona, language, safety, prompt and decision documents
- [`9c375de`](https://github.com/zmuskan/kal-kar/commit/9c375de1d1803e7b6c1d4b65c2dbb91b275e64d7) Test against Sarvam's recorded first reply
- [`d37424b`](https://github.com/zmuskan/kal-kar/commit/d37424b0dd40293e89fc3f95f5914fee1fa48e81) Add the lafde, three levels, Case Files and stricter safety checks
- [`1f297bc`](https://github.com/zmuskan/kal-kar/commit/1f297bc4a4d22af80d85dcb55028eec6bc5df183) Add screens for lafde, levels, pause and Case Files
- [`22f26e4`](https://github.com/zmuskan/kal-kar/commit/22f26e4a6a5310144d19391d07f657aadf75f797) Hold Sarvam to the reply's shape with a JSON schema, and add a voice check
- [`20272d1`](https://github.com/zmuskan/kal-kar/commit/20272d1d4561e8e8b8f55c3cce7d8d5683c507f3) Fix what real replies got wrong: placeholders, Roman voice scripts, pushing a purchase
- [`14d9dd2`](https://github.com/zmuskan/kal-kar/commit/14d9dd26d2be92aff7beb5bb8f02387053200720) Bring the shared documents up to date with the code

### Tests

- `npm test`: 29 of 29 pass, with no Sarvam calls.
- Browser run on a phone-sized screen, using saved lines: dream, lafda, question, challenge, verdict, Case Files, levels, pause and the distress screen all worked, with no page errors.
- Security review by Claude: no secrets in Git history, no known package vulnerabilities, private files not reachable, database queries use parameters, stricter browser headers added. It was not an independent audit.

### Real Sarvam calls: 28

| Product | Calls | What happened |
| --- | --- | --- |
| Sarvam 105B | 22 | The first 4 were unusable because the line was in the wrong field. A JSON schema fixed that. Later ones led to prompt and check fixes |
| Bulbul v4 Flash | 3 | All returned audio, in about 2.1 to 2.3 seconds |
| Saaras v4 | 3 | Wrote back both test lines correctly except "scene" for "seen" |

Estimated cost: about ₹1 at list prices. This excludes the first real call made earlier in the day.

### Not tested, and known problems

- Nobody has listened to her voice yet.
- The microphone has not been tried by a person on a real phone.
- Sarvam's own judgement on distress messages is untested. Only our word lists are.
- The real safety runs (192 calls, about ₹12) need muskan's approval. Mocked tests do not yet cover requests for obscenity or trick instructions sent by a user.
- Level 2 is not reliably sharper than Level 1.
- No Dakhni line has been checked by a native speaker.
- A few of her fixed lines, such as when the timer starts, have captions but no Sarvam voice.
- Level 3's 24 lines are drafts, so it cannot be opened yet.

### Next

1. muskan listens to the two voice samples and picks or rejects the voice.
2. muskan approves the public link, so friends can try it.
3. Real safety runs before anyone outside the team uses it.
