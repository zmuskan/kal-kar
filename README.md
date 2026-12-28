# KAL KAR

**Stop postponing. Start progressing.**

KAL KAR is an AI-powered life-progression game where your real-world goals become missions, your AI companion helps you take action, and your virtual world evolves as you make progress.

You walk around a small Indian city. Zoya, your companion, asks what you are avoiding. You tell her in your own words, typed or spoken, and she offers one small mission you can start now. You do it in real life, record how it went, and the city changes a little.

> **Early access.** This is a development build made for the Sarvam AI Year-End Hackathon. It works, and it is not finished. [What is missing](#under-development) is listed below.

- **Play it:** the link will be added here once the live site has been checked.
- **Demo video:** the link will be added here once it is uploaded.
- **Code:** [github.com/zmuskan/kal-kar](https://github.com/zmuskan/kal-kar)

## Screenshots

These are taken from the running game. Zoya's words in them are real Sarvam replies.

| | |
| --- | --- |
| ![Opening screen with the name, one sentence and an Enter button over the city](docs/screenshots/01-opening-screen.jpg) **Opening screen.** No account needed. | ![A round square with benches, trees and lamps, seen from above](docs/screenshots/02-city-overview.jpg) **The square,** where every street starts. |
| ![The player walking along a pavement, seen from behind](docs/screenshots/03-exploring.jpg) **Exploring** on foot, in third person. | ![The player and Zoya facing each other on the street](docs/screenshots/04-meeting-zoya.jpg) **Meeting Zoya.** She walks around by herself. |
| ![A small dialogue box where the player has typed what they are avoiding](docs/screenshots/05-telling-zoya.jpg) **Saying what you are avoiding,** instead of filling in a form. | ![A ticket with one small mission and three buttons](docs/screenshots/06-mission-ticket.jpg) **One small mission.** Take it, shrink it or leave it. |
| ![A room of desks and shelves](docs/screenshots/07-study-hall.jpg) **The study hall.** | ![A street of studios and offices](docs/screenshots/08-career-district.jpg) **Studio Row,** where career missions happen. |
| ![The gym](docs/screenshots/09-gym.jpg) **The gym.** | ![The player with both arms up in the co-working space](docs/screenshots/10-mission-done.jpg) **A finished mission.** |
| ![Banners on the lamp posts of a street](docs/screenshots/11-city-changed.jpg) **The city after it.** The first career mission puts up the banners. | ![Three players walking together with their names above them](docs/screenshots/12-friends.jpg) **Friends** in the same city. |

<img src="docs/screenshots/13-phone.jpg" width="260" alt="The game on a phone-sized screen, with touch controls">

**On a phone-sized screen.** This is a desktop browser imitating a phone. See [Testing](#testing).

## Features

### Working now

- **A city to walk in:** five districts, a study hall, a co-working space, a gym, a park, a dhaba and your own flat. Keyboard and mouse, or touch.
- **Meeting Zoya:** a first-time player is asked for a name, which is optional, and is told in two short screens how it works. The controls lesson is optional, and Settings can bring it all back.
- **Zoya:** she has her own routine, notices you, turns to you when you talk and walks with you to a mission. You never control her.
- **Goals from conversation:** say what you are avoiding, get one small mission, then **Let's go**, **Make it easier** or **Not today**.
- **I'm stuck scrolling:** a button on the opening screen and in the game. Put the phone down, move, then do one two-minute mission. It works without Sarvam.
- **What is really in the way:** overwhelm, fear of failing, boredom, confusion, perfectionism, tiredness, the phone, or no clear first step. The first step changes to match.
- **Begin it with me:** Zoya starts the task with you, with a draft you can copy, three steps, or your own list sorted. The game never sends, submits or pays for anything.
- **Focus sessions:** 2, 10 or 25 minutes, with pause, extend and finish early. If you were away for five minutes or more, it asks if you were working instead of assuming.
- **If-then plans:** when the same thing gets in the way again, the game offers a small plan. You can read, correct, switch off or delete what it noticed.
- **Mission discovery:** a bookshelf, noticeboard, laptop, gym or desk each offers a small mission that belongs there.
- **Recorded outcomes:** done, did some, or not now. Only a recorded outcome changes the city. It is your word: the game cannot check it.
- **Your own time of day:** morning, afternoon, evening and night follow your device's clock.
- **Progress you can see:** banners, lamps, gardens, new gym equipment, and things for your flat. A mission adds to the city after at least a minute on the clock, up to four times a day. **See it later on** shows a street as it will look. There are no streaks and nothing is taken away if you stay away.
- **Coming back:** Zoya picks up from your last mission, without counting the days.
- **Sound:** each place has its own, made in the browser, with real recordings laid on top where there are any (so far the steel plates, credited in Settings and `public/game/sounds/CREDITS.md`). Streets have traffic, horns and birds by day and crickets by night. Rooms have typing, pages, steel plates or a treadmill, and the street stays outside. You hear other people walk past, from the side they are on. Everything, surroundings, effects and voice have their own volume, mute is remembered, and the city goes quieter during a focus session.
- **Two languages:** everyday English and Hinglish. Your choice is remembered.
- **Talk out loud:** press **Speak**, then **Stop**. What Zoya heard appears in the box for you to change, and only **Say** sends it. She can answer aloud in one of four preset voices, with Pause, Stop and Hear it again. Her voice is off until you switch it on.
- **Friends:** private groups of up to eight with a code or a link, text chat and voice chat.

### Under development

- Tuning on real phones, and testing in Safari and Firefox.
- More for Zoya to do by herself.
- More changes in the city for goals that take months.

### Planned

- Moving your city to another device. Today it belongs to one browser.
- Permanent database hosting.

There is no music and no payment. A bell at the end of a session is on by default. A notification is optional, asked for only when you press its button, and needs the page to stay open. For a reminder at a set time, the game gives you a calendar file.

## How Sarvam AI is used

| Product | Role in the game | Model |
| --- | --- | --- |
| Sarvam 105B | Understands what you are avoiding, proposes the goal and the mission, makes it smaller, answers you, and reacts to outcomes | `sarvam-105b` |
| Saaras | Turns speech into text. You see the text and can correct it before sending | `saaras:v4` |
| Bulbul | Speaks Zoya's replies, a sentence at a time, in one of four preset voices. Hinglish is spoken from Devanagari and checked against the words on screen. Nobody's voice is cloned | `bulbul:v4-flash` |

All three were tested with real requests, in both languages, before 27 December. The newer prompts, for the eight blockers and **Begin it with me**, have only been tested with a stand-in. See [the test report](docs/TEST_REPORT.md).

The path from a sentence to a change in the city:

1. You say something. A word list looks for signs of distress first, before any AI call.
2. The server collects only your own goals, recent outcomes and where you are standing.
3. Sarvam 105B answers with structured data: what to say, a mood and perhaps one mission.
4. The server checks every field. The model never writes to the database.
5. Nothing is saved until you accept.
6. You do the thing and record the outcome. Fixed rules, not the AI, decide what changes in the city.

If Sarvam is slow, unavailable or over the budget, the game says so and offers moves from a fixed list.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    G[Three.js city] --- P[Player controller]
    G --- Z[Zoya]
    G --- S[Sound, made in the browser]
    M[Mission screens]
  end
  subgraph Server[One Node.js process]
    A[HTTP API] --> F[Distress check]
    F --> C[Zoya's prompt and reply checks]
    A --> E[Mission engine: states and unlocks]
    A --> B[Rupee limits]
    W[WebSocket groups, in memory]
  end
  P --> M
  Z --> M
  M -->|JSON| A
  G <-->|positions, chat, voice| W
  E --> D[(Postgres)]
  B --> D
  C --> X[Sarvam 105B]
  A --> Y[Saaras and Bulbul]
```

| Where | What |
| --- | --- |
| `game/` | The game: `city.js`, `rooms.js`, `player.js`, `companion.js`, `talk.js`, `daily.js`, `changes.js`, `sound.js`, `friends.js` |
| `game/hollow/` | The Hollow, an optional horror building. Off for players until `OPEN` in `floors.js` is true; add `?hollow` to the address to preview it |
| `game/rules.js` | Mission states and unlocks, shared by browser and server |
| `server.js`, `src/game.js` | The API |
| `src/guide.js`, `src/sarvam.js` | Zoya's instructions, the Sarvam calls and the spending limit |
| `src/safety.js` | The word list, and checks on what Zoya may say |
| `src/friends.js` | Groups |
| `src/schema.sql` | The database |
| `docs/first-prototype/` | The earlier version of this project, still playable at `/aunty/` |

## Technology

- [Node.js](https://nodejs.org) 22, with no web framework
- [Three.js](https://threejs.org) for 3D, bundled by [esbuild](https://esbuild.github.io)
- [Postgres](https://www.postgresql.org) through `pg`, or [PGlite](https://pglite.dev) on your own computer
- [`ws`](https://github.com/websockets/ws) for groups
- Web Audio for sound
- Plain JavaScript, HTML and CSS. No login service, analytics or trackers

## Run it on your computer

You need Node.js 22.9 or newer.

```bash
git clone https://github.com/zmuskan/kal-kar.git
cd kal-kar
npm install
cp .env.example .env    # then put your Sarvam key in .env
npm start               # http://localhost:3000
```

Without a key the city, missions, sound and groups all work, and Zoya offers moves from a fixed list.

## Environment variables

| Name | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Your Sarvam key. Only the server reads it |
| `DATABASE_URL` | A Postgres address. Empty keeps data in the `.data` folder |
| `DAILY_RUPEES` | The most the whole site may spend on Sarvam in a day. Default 100 |
| `VISITOR_RUPEES` | The most one visitor may use in a day. Default 10 |
| `EARN_SECONDS` | Least time on a mission before it adds to the city. Default 60 |
| `EARN_A_DAY` | Most missions a day that add to the city. Default 4 |
| `OBSTACLE_GAP_MINUTES` | Least minutes between two notes of the same obstacle. Default 10 |
| `VOICE` | `off` gives captions only |
| `TRUST_PROXY` | `1` when a host such as Render passes on each visitor's address |
| `PORT` | The port. Default 3000 |
| `LEVEL3` | First prototype only. Keep it `off` online |

`.env` is ignored by git.

## Testing

```bash
npm test
```

260 automated tests, using a stand-in for Sarvam, so they cost nothing. They cover the mission rules, saving, what each guest can reach, distress handling, spending limits, groups, traffic, the neighbours and the town.

The [Player Manual](docs/PLAYER_MANUAL.md) and the [City Directory](docs/CITY_DIRECTORY.md) are written from the game's own words and data. Run `npm run docs` after changing `game/manual.js`, a shop, a stall or its hours; a test fails until you do.

`scripts/check-browser.js` plays the game in a real browser and checks sitting, the flat, the street and saving. It needs Playwright, which the game does not.

The whole journey was also run in real Chromium browsers at desktop and phone size, and eight players joined one group from two separate browser programs.

**Not tested yet:** a real phone, two separate devices, Safari, Firefox and a screen reader. The full list, and steps for testing with friends, are in [the test report](docs/TEST_REPORT.md).

## Deployment

The game, the API and the groups run together as one service on [Render](https://render.com). [`render.yaml`](render.yaml) describes it: branch `main`, a free web service and a free Postgres database, with automatic deployment off.

1. In Render, choose **New**, then **Blueprint**, and pick this repository and the branch `main`.
2. Enter `SARVAM_API_KEY` when Render asks for it. Never put it in the code.
3. Deploy. `/api/health` answers 200 when the server and its database are ready, and 503 when they are not.

The free service sleeps after 15 quiet minutes and takes about a minute to wake. **The free database expires 30 days after it is created,** so it suits a hackathon and not permanent storage.

Vercel is not used. Groups need a server that keeps connections open, so a second address would only link back to this one.

## Safety and privacy

- **No account.** A random id in a cookie that scripts cannot read keeps your city yours.
- **Yours only.** Every goal and mission is looked up by its owner. Another guest gets "not found".
- **What Zoya remembers.** Your goals, what you finished, what got in the way, and the last 12 turns of conversation, kept for a week. Settings show it, and let you switch it off, clear it or delete everything.
- **What friends see.** Your name, look, position, messages, and "Working" or "Studying". The name of your mission appears only if you switch that on. They cannot open, change or finish your missions. Chat is not stored.
- **When it is serious.** For distress, illness, grief, abuse or money trouble the teasing stops. For danger the game shows Tele-MANAS (14416) and 112. Text caught by the word list is not saved or sent to Sarvam. No word list catches everything, and this is not a counselling service.
- **What goes to Sarvam.** What you say to Zoya, and the few facts she needs to answer, including the name you gave her. The name is optional, and Settings can change or remove it.
- **The key and the budget.** The key stays on the server. Spending has a daily limit and a limit for each visitor.

## Credits and licences

Every building, character, animation and sound is made by the code in this repository. No game, film or sample library was used. Fonts and libraries are listed in [docs/LICENCES.md](docs/LICENCES.md).

Zoya is a fictional AI character with an AI voice. Built by muskan with Claude for the Sarvam AI Year-End Hackathon.
