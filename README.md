<div align="center">

# KAL KAR

**An immersive 3D Indian city that grows when you make progress in real life.**

[Play](https://kal-kar.onrender.com/game/) · [Demo video](https://drive.google.com/file/d/14JCAU5jPj5IzKJ6iaB2UelHXm6sg8X3O/view?usp=sharing) · [GitHub](https://github.com/zmuskan/kal-kar) · [Player Manual](docs/PLAYER_MANUAL.md) · [City Directory](docs/CITY_DIRECTORY.md) · [Test report](docs/TEST_REPORT.md)

<img src="docs/screenshots/opening-screen.jpg" width="860" alt="The opening screen: the name KAL KAR and the line Stop postponing, start progressing, over an evening street">

</div>

*Kal* is Hindi for both tomorrow and yesterday, and *kar* means do. **KAL KAR is an immersive 3D browser game about procrastination**: the gap between knowing what you need to do and taking the first step. You enter a fictional Indian city, tell Zoya what you are avoiding, and turn it into one manageable real-world mission. Do the task away from the screen, return and record what happened, and the city changes with your progress. The point is to help you leave the game and act in real life—not to keep you playing for longer.

**The problem.** People who procrastinate rarely lack a list. They lack a first step that feels small enough to take now. Most productivity tools ask for planning first, then punish the days you miss.

**How this differs**

| A task tracker | A chatbot | KAL KAR |
| --- | --- | --- |
| You write and sort the tasks | You get advice, and the conversation ends | You say what is stuck, and get one mission of 2 to 45 minutes |
| A missed day breaks a streak | Nothing remembers what you did | No streaks. Nothing is taken away if you stay away |
| Progress is a number | Progress is not shown | Progress is lamps, gardens and furniture in a place you walk through |

**Live demo:** <https://kal-kar.onrender.com/game/> (the free server sleeps, so the first visit can take a minute)

**Demo video:** [Watch KAL KAR — 2 minutes 31 seconds, with sound and captions](https://drive.google.com/file/d/14JCAU5jPj5IzKJ6iaB2UelHXm6sg8X3O/view?usp=sharing). The video includes Zoya, a mission, the city changing, character customisation, shops and The Hollow. The Google Drive link is the public demo link used for the hackathon submission.

**Built with three Sarvam models.** Sarvam 105B turns what you are avoiding into one small mission, Saaras lets you say it aloud, and Bulbul can speak Zoya's replies when the server has voice switched on. [What each one does](#sarvam-ai)

> **Status: early access.** Built for the Sarvam AI Year-End Hackathon. The game has been exercised in Chromium at desktop and phone-sized viewports; it has not been verified on a physical phone, Safari or Firefox. See [Known limitations](#known-limitations-and-roadmap).
>
> **Live service check — 30 December 2026:** the public game page, PWA manifest and service worker responded. `/api/health` reported the Postgres database as `ok`, the Sarvam key as `key set`, and spoken Zoya voice as `off`. Typed AI availability still depends on the configured key and service limits. Render has automatic deployment turned off, so `main` can be newer than the live build. The health endpoint shows the current database and voice status.

## Contents

- [Screenshots and demo](#screenshots-and-demo)
- [Features](#features)
- [How to play](#how-to-play)
- [Architecture](#architecture)
- [Technology](#technology)
- [Repository structure](#repository-structure)
- [Local development](#local-development)
- [Configuration](#configuration)
- [Testing](#testing)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Accessibility, safety and privacy](#accessibility-safety-and-privacy)
- [Known limitations and roadmap](#known-limitations-and-roadmap)
- [Credits and licences](#credits-and-licences)

## Screenshots and demo

Every picture is taken from the running game. Zoya's words in the conversation pictures are real Sarvam replies. The pictures of conversations, friends and the changed street are from 26 December 2026, so a few buttons there have moved since. Most pictures also predate the realistic 3D people, vehicles and furniture that the game has now.

### The city

| | |
| --- | --- |
| ![The player on the pavement of a lane with shops, a parked car and a cow](docs/screenshots/nilgiri-lane.jpg)<br>**Nilgiri Lane**, where you live | ![The player on a zebra crossing at a square with street signs and trees](docs/screenshots/square.jpg)<br>**The Square**, where every street starts |
| ![The player beside a chai stall, with an auto parked in the lane](docs/screenshots/chai-stall.jpg)<br>**Raju's chai stall**, with an auto waiting beside it | ![A living room opening onto a kitchen](docs/screenshots/home.jpg)<br>**Your flat**, with a kitchen, bathroom and desk |
| ![A grocery shop with full shelves behind the counter](docs/screenshots/daily-kirana.jpg)<br>**Daily Kirana**, one of four shops you can enter | ![Rows of desks, bookshelves and a board](docs/screenshots/study-hall.jpg)<br>**The study hall** |

### Zoya, missions and friends

| | |
| --- | --- |
| ![The player typing what they are avoiding while Zoya listens](docs/screenshots/telling-zoya.jpg)<br>**Say what you are avoiding** | ![A ticket with a five-minute mission and three buttons](docs/screenshots/mission-ticket.jpg)<br>**One small mission.** Take it, shrink it or leave it |
| ![A dim screen with one task and a countdown](docs/screenshots/focus-session.jpg)<br>**Focus**, with the city dimmed | ![New banners on the lamp posts of a street](docs/screenshots/city-changed.jpg)<br>**The city afterwards.** The first career mission puts up banners |
| ![Three players walking together on a pavement](docs/screenshots/friends.jpg)<br>**Friends** in the same city | ![The directory with a map, opening hours and a Show me the way button](docs/screenshots/city-directory.jpg)<br>**The City Directory** |

![The Player Manual open at its controls chapter](docs/screenshots/player-manual.jpg)

**The Player Manual**, inside the game.

### Phone-sized screen

These come from Chromium imitating a phone.

<p>
<img src="docs/screenshots/phone-mission.jpg" width="240" alt="A mission from Zoya on a phone-sized screen">
<img src="docs/screenshots/phone-directory.jpg" width="240" alt="The City Directory on a phone-sized screen">
<img src="docs/screenshots/phone-action.jpg" width="240" alt="The player outside a kirana, with an orange Enter shop button above Run">
</p>

<p>
<img src="docs/screenshots/phone-sideways.jpg" width="600" alt="Inside the kirana with the phone held sideways">
</p>

### Video

[Watch the 2 minute 31 second demo on Google Drive](https://drive.google.com/file/d/14JCAU5jPj5IzKJ6iaB2UelHXm6sg8X3O/view?usp=sharing). It has sound and captions and shows Zoya, a mission, the city changing, the character creator, shops and The Hollow.

It was filmed on 29 December 2026 from a local copy of the release build. Zoya's line is a Sarvam 105B reply spoken by Bulbul; the narrator and the player's line are also Bulbul voices. The mission timer was shortened for the recording. The video is a recorded demonstration, not a live session.

Older: [City walkthrough](docs/media/city-walkthrough.mp4) (43 seconds, no sound): walking, a mission from Zoya, a focus session and the lane lighting up. It was recorded from the live site on 27 December 2026, before the shops, directory and manual were added.

### The Hollow

The Hollow is an optional horror building. These two pictures are its quieter side.

| | |
| --- | --- |
| ![A dark shuttered building at night with the player at its door](docs/screenshots/hollow-entrance.jpg)<br>**The door** on Studio Row | ![A vast candlelit hall with a chandelier and dark drapes](docs/screenshots/hollow-court.jpg)<br>**The Imperial Court** |

<details>
<summary><b>Horror preview. Content warning:</b> jump scares, distorted faces, clustered holes, blood, a ghostly child</summary>

<br>

[The Hollow in motion](docs/media/hollow-preview.mp4) (70 seconds, no sound).

![The advisory shown before entering, with comfort settings](docs/screenshots/hollow-advisory.jpg)

This advisory always comes before the door opens.

</details>

## Features

| Area | What works | Availability |
| --- | --- | --- |
| **Living city** | Five districts, day and night from your device's clock, weather, shops with opening hours, animals | Always |
| **People and traffic** | 29 neighbours with homes, routines, friendships and written conversations. Player and city people use rigged 3D models; six vehicle types use Blender-made models with lighter distant versions. Traffic chooses destinations, obeys signals and parks | Always |
| **Movement** | Third-person walking and running, a mouse or touch camera, and one action for doors, seats, people and objects | Always |
| **Zoya** | Walks the city by herself, notices you, and turns what you say into one mission. English and Hinglish | Live replies need a Sarvam key. Otherwise a fixed list of first steps |
| **Missions and focus** | Start, pause, shrink, postpone and record. Focus for 2, 10 or 25 minutes | Always |
| **I'm stuck scrolling** | Asks you to put the phone down and move, then offers a two-minute mission | Always |
| **Home and daily life** | Cook, wash, sit, sleep, change clothes, shop, drink chai. Needs only change what is suggested | Always |
| **City Directory** | 27 active places, with addresses, hours, search, map markers and directions | Always |
| **Player Manual** | Controls and every system explained, in the game and [as a document](docs/PLAYER_MANUAL.md) | Always |
| **Your character** | A 3D character creator with 15 body sliders, 21 face sliders, skin and eye details, 25 hair choices, Indian and everyday clothing, accessories, custom colours and saved outfits. [How it works](docs/CHARACTERS.md) | Always |
| **Friends** | Groups of up to eight by link or code, with text and voice chat | Always |
| **Spoken Zoya** | Preset Sarvam voices with captions | **Optional**, off until you switch it on. Needs `VOICE=on` on the server. See [Voice](#voice) |
| **Challenge mode** | A power cut darkens the city. Five lines each return after ten recorded minutes of real work | **Optional**, off until switched on in Settings |
| **The Hollow** | Eight floors, phobia rooms, the Little Guide, the Imperial Court and an ending | **Optional.** See [The Hollow](#entering-the-hollow) |
| **Install and offline play** | Installable PWA. The app and 3D assets are cached on the device; the city and Hollow can open offline after caching. Zoya, missions, saved progress and friends need a connection | Chromium install flow tested by script; physical devices not tested |

When the same obstacle keeps coming back, the game can offer a small if-then plan. You can read, correct, switch off or delete anything it noticed.

### 3D characters, vehicles and places

The visual upgrade is part of the game, not a screenshot treatment:

- **People:** the player and city residents use human models built from MakeHuman CC0 assets, rigged and prepared in Blender. The creator shapes the body and face, and clothing is fitted to follow those changes. The rig has jointed fingers; movement is animated by the game's procedural motion system rather than recorded motion-capture clips. People have three levels of detail for different viewing distances.
- **Indian styling:** the wardrobe includes kurta, salwar, sari, sherwani, dupatta, hijab and turban options, as well as box braids, locs and other hair choices. The available styles are listed in [`game/looks.js`](game/looks.js) and explained in [Characters](docs/CHARACTERS.md).
- **Vehicles:** auto, hatchback, motorcycle, scooter, sedan and van are exported as Blender-made GLB models with lower-detail versions for distance. See [Models](docs/MODELS.md).
- **Interiors and surfaces:** selected furniture and photo-scanned surface materials come from Poly Haven under CC0. Some fixtures, shop shelves and counters remain drawn by the game's own code; the README does not claim every prop is a downloaded model.

The characters are stylised game models, not photorealistic scans. The [licence record](docs/LICENCES.md) and [model notes](docs/MODELS.md) identify the sources and limits.

## How to play

1. Open the game and press **Enter the city**. There is no account.
2. Tell Zoya one thing you keep postponing, in your own words.
3. Press **Let's go** on the mission she offers, then **Start now**.
4. Do it for real. Come back and press **Done**, **Did some** or **Not now**.

### Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | `W` `A` `S` `D` or arrow keys | Left thumb circle |
| Look | Drag, or `Q` and `R` | Drag the city |
| Run | Hold `Shift` | **Run** button |
| Use, talk, sit, enter, leave | `E` | The action button, which names what it will do |
| Zoom | Scroll | Pinch |
| Map, Zoya, Your world, Friends | `M` `T` `J` `F` | Buttons at the top |
| Manual, sound, settings | `H` `N` `?` | **?** and the speaker button |
| Close a panel | `Esc` | **Close** |

A gamepad works in Chrome and Edge, though not every model has been tried.

### How a mission moves

```mermaid
stateDiagram-v2
  [*] --> proposed: Zoya offers it
  proposed --> accepted: Let's go
  accepted --> active: Start now
  active --> paused
  paused --> active
  active --> completed: Done
  paused --> completed: Done
  accepted --> postponed: Later
  active --> postponed: Did some, or Not now
  paused --> postponed
  postponed --> accepted
  postponed --> active
  completed --> [*]
```

Any mission can also be dropped until it is completed. You can have three open at once. A finished mission changes the city after at least one minute on the clock, up to four times a day. It is your word: the game cannot check it.

### Finding places

Open **Map**, then **All places and addresses**. Search or filter, choose a place, and press **Show me the way** for marks on the ground or **Go now** to arrive at once.

### Entering The Hollow

The Hollow is optional, and nothing in the rest of the game depends on it.

1. Open **Map** and choose **The Hollow**, or walk to the dark building with the red sign at the far end of Studio Row. Then use the door.
2. Read the advisory. Choose **Gentle**, **Unsettling** or **Full**, and switch off any theme you don't want.
3. Take the stairs, or the elevator for any floor you have reached.
4. For the King and the Queen, choose **The King and the Queen** at the top of the elevator's list. It is open from the first visit. The longer way is through Floor 8.

**Leave now** puts you back on the street at once. Nothing inside affects your goals, missions or city.

The [Player Manual](docs/PLAYER_MANUAL.md) covers everything else.

## Architecture

One Node.js process serves the page, the JSON API and the group connections. The 3D game runs entirely in the browser. The rules for missions live in one file that both sides import, so they cannot disagree.

```mermaid
flowchart LR
  subgraph Browser["Browser (game/)"]
    Loop["main.js: game loop"]
    World["City, rooms, traffic, neighbours"]
    Zoya["Zoya: companion.js, talk.js"]
    Screens["Missions, focus, map, manual"]
    Hollow["hollow/: loaded on demand"]
    Loop --- World
    Loop --- Zoya
    Loop --- Screens
    Loop -.-> Hollow
  end
  subgraph Server["Node.js (server.js, src/)"]
    API["HTTP API: game.js"]
    Safety["Distress check: safety.js"]
    Guide["Prompt and reply checks: guide.js"]
    Limits["Sarvam calls and rupee limits: sarvam.js"]
    Groups["Groups in memory: friends.js"]
    API --> Safety --> Guide --> Limits
  end
  Rules["game/rules.js: shared mission rules"]
  Screens -->|JSON| API
  Zoya -->|JSON| API
  Loop <-->|WebSocket| Groups
  Screens -.- Rules
  API -.- Rules
  API --> DB[("Postgres or PGlite")]
  Limits --> DB
  Limits --> Sarvam["Sarvam AI"]
```

### From a sentence to a change in the city

1. A word list on the server looks for signs of distress before any AI call.
2. The server gathers only that player's goals, recent outcomes and location.
3. Sarvam 105B returns structured data: what to say, a mood and perhaps one mission.
4. The server checks every field. The model never writes to the database.
5. Nothing is saved until the player accepts.
6. When the player records an outcome, fixed rules decide what changes. The AI does not.

If Sarvam is slow, unavailable or over budget, the game says so and offers first steps from its own list.

### Design decisions

| Decision | Reason |
| --- | --- |
| Neighbours use written lines and simulation, not AI | Ambient life costs nothing and does not depend on Sarvam |
| Every seat and fixture is a data point with a position and direction | New furniture needs one line and no new animation |
| The Hollow, the flat and other heavy parts load when needed | The city can open before they arrive |
| The installed game keeps whole versions, checked file by file | A page is never mixed with code from another version, even in the middle of a deploy |
| The service worker never handles `/api` | Goals, talks and saves are not copied into the browser's file cache |
| The database schema only adds tables and columns | Older saves keep working after an update |
| Groups live in server memory | Chat and voice are never stored. The cost is that a restart ends a group |

[docs/SIMULATION.md](docs/SIMULATION.md) describes traffic, routines, seating and needs in detail.

## Technology

| Layer | Used |
| --- | --- |
| Game | [Three.js](https://threejs.org) 0.188, Web Audio, plain JavaScript modules, HTML and CSS |
| Server | [Node.js](https://nodejs.org) 22.9 or newer, with no web framework |
| Live groups | [`ws`](https://github.com/websockets/ws) |
| Database | [Postgres](https://www.postgresql.org) through `pg`, or [PGlite](https://pglite.dev) on your own computer |
| AI | [Sarvam AI](https://www.sarvam.ai): `sarvam-105b`, `saaras:v4`, `bulbul:v4-flash` |
| 3D models | Models made or prepared in [Blender](https://www.blender.org), and open-licensed ones. See [Licences](docs/LICENCES.md) |
| Build and tests | [esbuild](https://esbuild.github.io), Node's own test runner, Playwright for the optional browser check |
| Hosting | [Render](https://render.com) |

## Repository structure

```text
kal-kar/
├── server.js             HTTP server, health check, speech routes, first prototype's API
├── src/
│   ├── game.js           The game's API: world, talk, missions, goals, memory
│   ├── guide.js          Zoya's instructions and the checks on her replies
│   ├── safety.js         Distress word list and rules for what may be said
│   ├── sarvam.js         Sarvam requests, retries and spending limits
│   ├── friends.js        Groups over WebSocket
│   ├── store.js          Database access
│   └── schema.sql        Tables, applied at each start
├── game/                 Browser source
│   ├── main.js           Starts everything and runs the loop
│   ├── rules.js          Mission states and rewards, shared with the server
│   ├── city.js, rooms.js, shops.js, home.js        Places
│   ├── crowd.js, lives.js, dialogue.js             Neighbours
│   ├── traffic.js, roads.js, fares.js              Vehicles
│   ├── companion.js, talk.js, voice.js             Zoya
│   ├── input.js, action.js, player.js, camera.js   Controls, the action button and movement
│   ├── passage.js                                  Going through a door, as one step
│   ├── directory.js, manual.js                     Directory data and manual text
│   ├── world.js, film.js, reflect.js, air.js      Light, finish, mirrors, steam and dust
│   ├── materials.js, surface.js, details.js       Surfaces, their age, and small fittings
│   ├── powercut.js                                 Challenge mode
│   ├── install.js, worker.js                      Installing, offline, new versions
│   └── hollow/           The Hollow: floors, creatures, settings and court/
├── public/
│   ├── game/             The page, styles, recordings and built files
│   └── aunty/            The first prototype, still playable at /aunty/
├── test/                 Automated tests
├── scripts/              Document writer, browser check and paid Sarvam checks
├── docs/                 Manuals, reports, licences and pictures
├── prototype/companion/  Early character study
└── render.yaml           Hosting description
```

## Local development

### Requirements

- Node.js 22.9 or newer, with npm
- Git
- A browser with WebGL

Postgres and a Sarvam key are both optional.

### Install and run

```bash
git clone https://github.com/zmuskan/kal-kar.git
cd kal-kar
npm ci
cp .env.example .env
npm start
```

Open <http://localhost:3000>. `npm start` builds the game first, then starts the server.

Without a Sarvam key, the city, missions, focus, sound and groups all work, and Zoya offers first steps from a fixed list.

### Database

With `DATABASE_URL` empty, data is kept by PGlite in the `.data` folder. To use Postgres, put its address in `.env`. There is no separate migration command: `src/schema.sql` runs at each start and only adds what is missing.

### Commands

| Command | What it does |
| --- | --- |
| `npm start` | Builds, then starts the server |
| `npm run build` | Bundles `game/` into `public/game/`, and writes the service worker with a list of exactly those files |
| `npm test` | Runs every automated test, at no cost |
| `npm run docs` | Rewrites the Player Manual and City Directory from the game's data |

There is no watch mode. After changing a file in `game/` or `public/game/`, run `npm run build` and reload the page. Your browser keeps the game's files, so without a build it goes on showing the earlier version. After changing the server, restart it.

### Troubleshooting

| Problem | Fix |
| --- | --- |
| `node: bad option: --env-file-if-exists` | Node is older than 22.9. Update it |
| `EADDRINUSE` | Port 3000 is taken. Set `PORT=3001` in `.env` |
| The page loads but the city does not | Run `npm run build` and check that the browser has WebGL switched on |
| Zoya only offers the same first steps | `SARVAM_API_KEY` is empty, or a daily limit was reached |
| A test says the documents differ from the game | Run `npm run docs` |
| You want an empty local database | Stop the server and delete `.data`. This erases your local saves |

## Configuration

All settings are environment variables. Locally they are read from `.env`, which git ignores. **None is required to run the game on your own computer.**

| Name | Default | Local | Online | Purpose |
| --- | --- | --- | --- | --- |
| `SARVAM_API_KEY` | empty | Optional | For live replies | Read only by the server. Never put it in the code |
| `DATABASE_URL` | empty | Optional | **Required** | Postgres address. Empty uses local files, which a host may erase |
| `TRUST_PROXY` | empty | Leave empty | `1` on Render | Reads each visitor's address from the host's proxy |
| `VOICE` | off | Optional | `on` for spoken replies | `on` lets Zoya speak, if a key is set. `app` is reserved for a future installed app and is silent in a browser |
| `DAILY_RUPEES` | `100` | Optional | Recommended | Most the whole site may spend on Sarvam in a day |
| `VISITOR_RUPEES` | `10` | Optional | Recommended | Most one visitor may use in a day |
| `PORT` | `3000` | Optional | Set by the host | Port to listen on |

<details>
<summary>Tuning and debugging settings</summary>

| Name | Default | Purpose |
| --- | --- | --- |
| `FEATURES` | empty | Reserved. Leave it empty, because [nothing is sold](docs/ACCESS_AND_VOICE.md) |
| `DATA_DIR` | `.data` | Where PGlite keeps data. `memory://` keeps nothing |
| `EARN_SECONDS` | `60` | Least time on a mission before it changes the city |
| `EARN_A_DAY` | `4` | Most missions a day that change the city |
| `LINE_SECONDS` | `600` | Recorded time that repairs one line in challenge mode |
| `OBSTACLE_GAP_MINUTES` | `10` | Least time between two notes of the same obstacle |
| `GROUP_WAIT_MS` | `120000` | How long an empty group waits for someone to come back |
| `CHAT_MODEL`, `STT_MODEL`, `TTS_MODEL` | see [Technology](#technology) | Other Sarvam models |
| `TTS_SPEAKER`, `TTS_SPEAKER_WIDE` | set in `src/sarvam.js` | Other preset voices |
| `SARVAM_BASE_URL` | `https://api.sarvam.ai` | Points at a stand-in for tests |
| `SHOW_REPLIES` | off | Prints AI replies in the server log. Never use it online, because replies can be private |
| `LEVEL3` | see `.env.example` | First prototype only. Keep it `off` online |

</details>

### Sarvam AI

| Model | Role |
| --- | --- |
| Sarvam 105B | Understands what you are avoiding, proposes a goal and mission, makes it smaller, reacts to outcomes |
| Saaras | Turns speech into text. You can correct it before anything is sent to Zoya |
| Bulbul | Speaks Zoya's replies in one of four preset voices. No real person's voice is cloned |

Estimated spending is recorded in the database, so the daily limits survive a restart.

### Voice

Zoya's voice needs three things: a Sarvam key, `VOICE=on` on the server, and the player pressing **Voice off** in the talk box to turn it on. `/api/health` says whether the server has it on. If it is off, or Bulbul fails, she answers in text as usual.

**Speak**, which turns your own speech into text, needs only the key. The microphone is asked for only after you press **Speak**. **Cancel** sends nothing. The words land in the text box, where you can change them before pressing **Say**.

On 29 December 2026 the whole path was run in Chromium against the real Sarvam services, at desktop and phone size: a recording, its transcript, a reply from Sarvam 105B and Bulbul's speech, with pause, resume, stop, replay and a second voice. The microphone was fed a recorded sentence. It has not been tried on a real phone.

## Testing

```bash
npm test
```

**Latest recorded run: 330 of 330 automated tests passed** on 29 December 2026. These tests use a stand-in for Sarvam, so they cost nothing. Note that the detailed [test report](docs/TEST_REPORT.md) is dated 28 December and records an earlier 304-test run; it has not yet been regenerated to include the later run.

| Automated tests cover | Examples |
| --- | --- |
| Missions and saving | Allowed states, rewards, returning players |
| Privacy and limits | One guest cannot reach another's data, spending caps, distress handling |
| Groups | Joining, reconnecting, what friends can see |
| Simulation | Traffic without collisions or jams, neighbours' routines, seating |
| Directory and manual | Every place exists, and the documents match the game |
| The Hollow | Floors, comfort settings, the guide, the court and leaving |
| Touch and doors | One tap is one action, a door can't be used twice, the camera stays behind you indoors |

To play the game by script in a real browser, install Playwright without saving it to the project:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run build && PORT=4100 DATA_DIR=memory:// node server.js
```

Then, in another terminal:

```bash
node scripts/check-browser.js http://localhost:4100
node scripts/check-browser.js http://localhost:4100 phone
node scripts/check-touch.js http://localhost:4100 390x844
node scripts/check-install.js http://localhost:4100 all     # installing, offline, updates. Without a screen: xvfb-run -a node ...
```

> `npm run check:sarvam` and `scripts/check-voice.js` make real Sarvam requests and **cost money**. The game's own tests never do.

| Coverage | Status |
| --- | --- |
| Chromium, desktop size | Tested by script |
| Chromium imitating a phone, played with fingers only | Tested by script at four sizes, upright and sideways |
| Real phones and tablets | **Not tested** |
| Safari and Firefox | **Not tested** |
| Screen readers | **Not tested** |
| Two separate devices in one group | **Not tested** |

[The test report](docs/TEST_REPORT.md) lists each check, what was simulated and what was not.

## Deployment

The page, API and groups run as one web service on Render, with a Postgres database beside it. [`render.yaml`](render.yaml) describes both.

| Setting | Value |
| --- | --- |
| Branch | `main`, with automatic deployment **off** |
| Build | `npm ci --include=dev && npm run build` |
| Start | `npm start` |
| Health check | `/api/health` |

1. In Render, choose **New**, then **Blueprint**, and pick this repository.
2. Enter `SARVAM_API_KEY` when Render asks for it.
3. Deploy. New tables and columns are added as the server starts.
4. Open `/api/health`. It answers 200 when the database is reachable and 503 when it is not, and says whether a Sarvam key is set and voice is on.
5. Open the game, enter the city, and check that an earlier mission is still there.

A push to `main` does not change the live site. Someone has to deploy it from Render.

The free service sleeps when nobody visits, so the first page can take about a minute. **The free database expires 30 days after it is created.** [docs/DATABASE.md](docs/DATABASE.md) explains how to keep the data.

## Documentation

| Document | For |
| --- | --- |
| [Player Manual](docs/PLAYER_MANUAL.md) | Every control and system, including [The Hollow](docs/PLAYER_MANUAL.md#the-hollow) |
| [City Directory](docs/CITY_DIRECTORY.md) | All 27 places, with addresses and hours |
| [Content advisory](docs/CONTENT_ADVISORY.md) | Age guidance, what the game contains, and where to get help |
| [Characters](docs/CHARACTERS.md) | How a character is described, built, saved and animated |
| [Access and voice](docs/ACCESS_AND_VOICE.md) | The groundwork for paid items, which is switched off, and how voice is allowed |
| [India: safety and regulation](docs/INDIA_SAFETY_REVIEW.md) | What a lawyer needs to check before a wider launch |
| [World simulation](docs/SIMULATION.md) | How traffic, neighbours and daily life work |
| [Rendering and quality](docs/RENDERING.md) | How the picture is made, the three quality levels, and what is not there |
| [The installed game](docs/INSTALLING.md) | What is kept on the device, how versions change, and what works offline |
| [Test report](docs/TEST_REPORT.md) | What was checked, how, and what was not |
| [Keeping the database](docs/DATABASE.md) | Moving or upgrading the database, and changes to its tables |
| [Licences](docs/LICENCES.md) | Fonts, libraries, sounds and pictures |
| [First prototype](docs/first-prototype/README.md) | Where the project began |

## Accessibility, safety and privacy

### Age and content

KAL KAR is recommended for players aged **16 and over**. That is the developer's own recommendation, not an official rating. The first screen gives the advisory and asks for an acknowledgement, which does not verify anyone's age. Read the [full advisory](docs/CONTENT_ADVISORY.md).

In India, Tele-MANAS is free at any hour on **14416** or **1800-891-4416**. In immediate danger, call **112**.

To report a problem or complain, write to **[monsterbad188@gmail.com](mailto:monsterbad188@gmail.com)**. In a group you can mute someone or leave. There is no blocking and no moderator yet.

### Accessibility

- The menus and panels can be used from the keyboard, and buttons and fields have names for screen readers.
- Speech is captioned, and spoken input can be corrected before it is sent.
- Surroundings, effects and voice have separate volumes.
- **Comfort and safety**, on the opening screen and in Settings, has less movement, The Hollow's comfort settings and the helplines. Movement is also reduced when your device asks for it.
- Picture quality can be chosen in Settings and is kept. With "Choose for me" the game picks one, and drops it by itself on a slow device.

No accessibility audit has been done, and no screen reader has been tried.

### Horror content

The Hollow contains darkness, distorted figures, jump scares, some blood, clustered holes, tight and flooded spaces, and a ghostly child. An advisory always comes first. You can choose the intensity, reduce or remove creatures, switch off 15 themes one by one, skip floors, reduce flicker and turn on captions. **Leave now** works at any moment.

### Distress

For signs of danger, Zoya stops joking, offers no mission and shows Tele-MANAS (14416) and 112. Text caught by the word list is neither saved nor sent to Sarvam. No word list catches everything. This is a game, not a counselling service.

### Data

| Data | What happens to it |
| --- | --- |
| Identity | A random id in a cookie that scripts cannot read. No account or email |
| Your character | Stored with your save. Saved outfits and colours are never sent to friends |
| Goals and missions | Stored in the database, and looked up only by their owner |
| Talks with Zoya | The last 12 turns are kept for a week, unless you turn memory off |
| Sent to Sarvam | What you say to Zoya, recordings you make with **Speak**, and the facts she needs, including a name if you gave one |
| Seen by friends | Your name, look, position, messages and that you are working. The mission's name only if you allow it |
| Group chat and voice | Passed through the server and not stored. Voice does not go directly between devices |

There are no analytics or advertising trackers. **Settings** can show, clear or delete what the game keeps. Nobody outside the project has done a security review.

## Known limitations and roadmap

**Limitations**

- A save belongs to one browser. Clearing its cookies loses it, and it cannot be moved yet. On an iPhone, the installed game and Safari keep separate saves.
- Without a connection you can walk around and enter The Hollow. Zoya, missions, progress and friends need the server. Installing has been tested in Chromium only.
- The game cannot check that a mission was really done.
- Characters are stylised, not photographs. Legs can show through a long skirt for a moment while running.
- Data is kept in Singapore, and nobody has checked the game against Indian gaming and privacy law. See the [review](docs/INDIA_SAFETY_REVIEW.md).
- Groups end when the server restarts.
- A phone may pause the page when it locks, so the end-of-session bell can be late.
- Frame rate has not been measured on a real phone or a computer with a graphics card.
- The newest Sarvam prompts have had only a handful of real conversations. Most tests use a stand-in.
- Some shopfronts, such as the florist, are scenery.

**Next**

- Test on real phones, Safari and Firefox, and with a screen reader
- Move to a database that does not expire
- Let players move a save between devices

**Deferred:** further sound recording and sound improvement. The game keeps the sounds it has. None of the items above exists yet.

## Credits and licences

- **Three.js, ws, pg and esbuild:** MIT. **PGlite:** Apache 2.0.
- **Mukta** by Ek Type and **Yatra One** by The Yatra Project Authors: SIL Open Font License 1.1.
- **Steel plate sound:** [Cutlery on table](https://commons.wikimedia.org/wiki/File:Cutlery_on_table.ogg) by thore, released into the public domain.
- **The Hollow's creature and guide faces:** adapted by code from reference images that muskan made by prompting AI image tools, including GPT.
- **AI replies, speech recognition and voices:** Sarvam AI.

People are built on MakeHuman bodies, and the furniture and several surfaces are photo-scans from Poly Haven, all CC0. Vehicles, Indian clothes and accessories were made for this game in Blender. Buildings, signs, trees and The Hollow are drawn by the code in this repository, and most sounds are made in the browser. Versions and copyright lines are in [docs/LICENCES.md](docs/LICENCES.md).

No licence has been chosen for this project's own code, so it is public to read but not licensed for reuse. Zoya is a fictional AI character.

Built by [muskan](https://github.com/zmuskan) with Claude for the Sarvam AI Year-End Hackathon.
