# Work report, 25 December 2026

Autonomous session by Claude Code. Nothing was deployed.

## Built

- **Life Ke Lafde:** 8 categories, each with one small action. Relationships and shopping get one question first.
- **Levels:** 1 and 2 work. Level 3 is built, with an 18+ check and bleeps, but is switched off.
- **Case Files:** see, mute, forget, or turn memory off. Relationship and money patterns are kept only after a yes.
- **Safety:** wider word lists, fixed kind lines for serious matters, and a check on every line she writes. Jokes stay off after distress. There is a pause and a serious mode.
- **Languages:** Hinglish (default), Dakhni, Hindi and Indian English are separate.
- **Sarvam:** text, voice and speech-to-text all ran for real through the app's code.

## Commits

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

## Tests

- `npm test`: 29 of 29 pass, with no Sarvam calls.
- Browser run on a phone-sized screen, using saved lines: dream, lafda, question, challenge, verdict, Case Files, levels, pause and the distress screen all worked, with no page errors.
- Security review by Claude: no secrets in Git history, no known package vulnerabilities, private files not reachable, database queries use parameters, stricter browser headers added. It was not an independent audit.

## Real Sarvam calls: 28

| Product | Calls | What happened |
| --- | --- | --- |
| Sarvam 105B | 22 | The first 4 were unusable because the line was in the wrong field. A JSON schema fixed that. Later ones led to prompt and check fixes |
| Bulbul v4 Flash | 3 | All returned audio, in about 2.1 to 2.3 seconds |
| Saaras v4 | 3 | Wrote back both test lines correctly except "scene" for "seen" |

Estimated cost: about ₹1 at list prices. This excludes the first real call made earlier in the day.

## Not tested, and known problems

- Nobody has listened to her voice yet.
- The microphone has not been tried by a person on a real phone.
- Sarvam's own judgement on distress messages is untested. Only our word lists are.
- The real safety runs (192 calls, about ₹12) need muskan's approval. Mocked tests do not yet cover requests for obscenity or trick instructions sent by a user.
- Level 2 is not reliably sharper than Level 1.
- No Dakhni line has been checked by a native speaker.
- A few of her fixed lines, such as when the timer starts, have captions but no Sarvam voice.
- Level 3's 24 lines are drafts, so it cannot be opened yet.

## Next

1. muskan listens to the two voice samples and picks or rejects the voice.
2. muskan approves the public link, so friends can try it.
3. Real safety runs before anyone outside the team uses it.
