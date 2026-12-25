# Kal Kar

**Your dreams can wait. Aunty insists.**

Tell Aunty what you want from your life. She turns it into three steps and one small task for today, and then begs you not to do it. Tell her what is in the way, from doomscrolling to a situationship, and she takes its side. She remembers your past excuses. Say "Nahi aunty, I'm doing it" and you have 10 minutes to prove her wrong while she tempts you with biscuits.

Built for the Sarvam AI Year-End Hackathon.

## Project documents

The shared source of truth is in [`docs/`](docs): [product spec](docs/PRODUCT_SPEC.md), [Aunty's persona](docs/AUNTY_PERSONA.md), [Dakhni style guide](docs/DAKHNI_STYLE_GUIDE.md), [safety rules](docs/SAFETY_RULES.md), [AI prompt](docs/AI_PROMPT.md) [decisions](docs/DECISIONS.md) and [work report](docs/WORK_REPORT.md). They say what is built and what is only planned.

## How it uses Sarvam

| Product | What it does here |
| --- | --- |
| Saaras v4 | Turns a spoken dream or excuse, in a mix of languages, into text |
| Sarvam 105B | Writes the roadmap, the daily task and Aunty's replies |
| Bulbul v4 Flash | Aunty's voice in Hinglish, Dakhni, Hindi and Indian English |
| Bulbul v3 | Aunty's voice in eight more Indian languages |

## Run it

You need [Node.js](https://nodejs.org) 22.9 or newer.

1. `npm install`
2. Copy `.env.example` to `.env` and put your Sarvam key in it. `.env` is ignored by git, so it is never committed.
3. `npm start`, then open http://localhost:3000

Without a key everything except the microphone works: tasks are really tracked, and Aunty uses her saved lines. Open `http://localhost:3000/?fast` for a 40-second timer when filming a demo.

`npm test` runs the tests. They use a stand-in for Sarvam and spend no credits. `npm run check:sarvam` makes one real text call, and `node scripts/check-voice.js <folder> <line id>` makes one real voice call and one speech-to-text call.

## Change Aunty's jokes

Edit `data/lines.json`. The top of the file explains the format. Add `"mine": true` to your own lines and she will prefer them. Lines past their `fresh_until` date are skipped, and a joke someone calls outdated is never used on them again.

## Put it online

`render.yaml` sets the app up on [Render](https://render.com). Enter `SARVAM_API_KEY` and `DATABASE_URL` (any hosted Postgres) on Render's own page, never in the code. Without `DATABASE_URL`, people's data is lost whenever the app restarts.

`DAILY_RUPEES` and `VISITOR_RUPEES` limit what visitors can spend. The amounts are estimates, so your Sarvam balance is the final limit. `TRUST_PROXY=1` is for hosts such as Render that pass on each visitor's address.

## How it is built

- `src/store.js` and `src/schema.sql`: dreams, tasks, progress, excuses and every count. No AI.
- `src/aunty.js`: Aunty's instructions, joke selection and saved lines.
- `src/sarvam.js`: the calls to Sarvam and the spending limit.
- `src/safety.js`: the words that stop the joke, and the check on every line she writes.
- `data/lafde.json`: the eight categories, their questions and small actions.
- `server.js`: the API. `public/`: the app.

## When Aunty stops joking

She teases procrastination, never the person. For illness, grief or money worry she speaks plainly and supports rest. If someone's words suggest real distress, the app drops the act and shows Tele-MANAS (14416) and 112. Text caught by the word list is not saved or sent to the AI; text that only the AI recognises has been sent to Sarvam, but is not saved.
