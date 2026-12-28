# Test report

Development build, 28 December 2026.

## Automated tests

`npm test` runs 304 tests and all pass. They use a stand-in for Sarvam and cost nothing.

## Browser tests

Run in real Chromium, driven by a script, on a computer without a graphics card.

| Area | Result |
| --- | --- |
| Enter as a new guest, talk, get a mission, shrink it, turn it down, accept it | Passed, desktop and phone size |
| Walk to the place on foot, start, record the outcome, see the change, reload and continue | Passed, desktop and phone size |
| Zoya moves by herself, notices you and turns to you | Passed |
| No sound before the first click or tap | Passed |
| Footsteps match movement: 11 steps walking and 16 running in 4 seconds, none standing | Passed |
| Ambience changes by place, mute is silent, volumes are remembered | Passed |

## Procrastination upgrade, 27 December

Run in Chromium at desktop and phone size unless a row says otherwise. No Sarvam credit was used.

| Area | Result |
| --- | --- |
| Stuck scrolling, from the button and from typed words | Passed, without a Sarvam key |
| Overwhelm and fear of failing get different first steps | Passed, automated and in the browser |
| Doctor, blood test, bill, weights and newspaper tasks are accepted | Passed, automated |
| Serious distress gets help and no mission, and an unclear message gets a question | Passed, automated |
| Begin it with me | Passed with the game's own templates. Sarvam's version only with a stand-in |
| Focus: start, change length, pause, resume, finish early | Passed |
| Hidden tab: the title counts down, and a 12-minute absence is asked about and removed | Passed, with the clock moved forward by the test |
| Bell | Sound measured in the browser's audio output on desktop, page visible. Not heard by a person |
| Notification | Only the call was checked, with a stand-in. No real notification has been seen |
| A mission of 62 seconds adds to the city and survives a reload. One of a second is recorded and adds nothing | Passed, long one on phone size, short one on desktop |
| Light changes from noon to night without moving the player or the mission | Passed, desktop |
| Changed look survives a reload | Passed, phone size |
| Soundscape by place: level, no clipping, no broken samples | Measured in Chromium for eight of the ten places. Not yet judged by a person's ear on a phone |
| No sound engine before the first click, city quieter in focus, mute kept after a reload | Passed, desktop and phone size |
| Two browsers in one group: movement and chat | Passed |
| Sarvam unreachable, and visitor limit reached | Passed, desktop. The game says which, and offers its own moves |

## Audit, 28 December

Run in Chromium against a local server without a Sarvam key, so nothing was spent. Phone rows use Chromium's phone mode. No real phone, Safari or Firefox was used.

| Area | Result |
| --- | --- |
| Focus button and every fixed control: no overlap, and Focus can be clicked | Passed at 13 window sizes with a mouse, 380 to 1920 wide, and 4 touch sizes |
| First welcome: name, how it works, controls, first mission, second visit, back from Settings | Passed, desktop and phone size |
| Mission made, started, paused, resumed, finished after 62 seconds, city grew, kept after a reload | Passed, desktop and phone size |
| A mission finished after 3 seconds is recorded and adds nothing | Passed, desktop and phone size |
| Friends, Your world, Map, Settings, Focus, Stuck scrolling and Talk open and close | Passed, desktop and phone size |
| Zoya leaves by herself after a talk, and walks round someone in her way | Passed. The audit found that she used to wait there for good |
| Two fingers at once: walk with one, Run, Use and look with the other | Passed, phone size |
| Two browsers in one group: movement and chat | Passed. Voice between friends was not repeated |

## Voice, 28 December

Run in Chromium at desktop and phone size with its built-in test microphone and a stand-in for Sarvam. **Not yet run with real Sarvam, a real microphone or a person listening.**

| Area | Result |
| --- | --- |
| Her voice is off for a new player | Passed |
| Speak, watch the level, Cancel: nothing is sent | Passed |
| Speak, Stop: the words appear in the box and are not sent until Say | Passed |
| Sarvam fails: Try again sends the same recording | Passed |
| Two sentences play in order, and her mouth moves | Passed |
| Pause, carry on, and hear it again without a second charge | Passed |
| Pressing Speak while she talks stops her | Passed |
| Four voices can be tried, and the choice survives a reload | Passed |
| Conversation kept after a server restart, and not when memory is off or deleted | Passed, automated |

## Sarvam, with real requests

These were run before the upgrade of 27 December and not repeated.


| Service | Tested | Result |
| --- | --- | --- |
| Sarvam 105B | Conversation, missions and reactions in English and Hinglish, and one serious message | Working |
| Bulbul | Shalini speaking an English and a Hinglish reply | Working |
| Saaras | One English and one Hinglish recording, made with Bulbul | Both transcribed correctly |

Testing used about ₹7.5 of credit. This is an estimate from Sarvam's prices, not a bill.

With Sarvam failing, over budget or without a key, the game says so and offers moves from a fixed list.

## Groups

| Check | Result |
| --- | --- |
| Create a group, join by code, join by invite link from a second browser program | Passed |
| Position in the second browser matches the first | Passed |
| Eight players join and a ninth is refused | Passed |
| Text chat and voice chat | Passed, with a made-up microphone signal |
| Lose the connection and return to the same group | Passed |
| A friend sees "Working" and no private words | Passed |
| A friend tries to change or finish your mission | Refused with "not found" |

All of this ran on one computer.

## Database and health

On a real Postgres 16: goals and city changes survived a restart, a second guest saw none of them, and `/api/health` answered 503 while the database was stopped.

## Limits against misuse

- One visitor and the whole site each have a rupee limit for a day.
- A group connection must come from the same site, sends at most 8 KB at a time, and is closed if it sends too fast. Wrong group codes are limited by address.
- Requests from other sites are refused. The guest cookie cannot be read by scripts.
- Text lengths and every value from the AI are checked on the server.

These lower the risk for a small test. Nobody outside the project has done a security review.

## Not tested

- A real phone or tablet
- Two separate devices in one group
- A person speaking into a real microphone in the game
- Safari and Firefox
- Real notifications, and the bell on a locked phone
- Real Sarvam replies to the new blocker and first-two-minutes prompts
- The live site
- A screen reader
- Speed on ordinary laptops with a graphics card
- Many visitors at once
- The second voice, Sanchita, with a real request

## Known limitations

- The game cannot check that you did a mission.
- A phone may stop the page when its screen locks, so the bell can be late or silent. The time is corrected when you return.
- Your city belongs to one browser. Clearing its data loses it.
- Groups live in the server's memory. A restart ends them.
- Voice chat passes through the server at telephone quality.
- The free Render service sleeps when quiet, and its free database expires after 30 days.
- Zoya can misunderstand, or miss that something is serious.

## Testing with friends

Two people, two devices, about ten minutes. Use the live address.

1. Open the site on a laptop. Press **Enter the world** and walk with W, A, S and D.
2. Press **Friends**, write a name, start a group and copy the link.
3. Open the link on a phone, over mobile data and not the same Wi-Fi. Write another name and join.
4. Walk on each device. Does the other screen show it, smoothly?
5. Send a message each way. Then turn on both microphones and talk. Wear earphones.
6. On the laptop, tell Zoya something private and accept the mission. The phone should show only "Working" or "Studying".
7. Put the phone in aeroplane mode for ten seconds, then turn it off. It should return to the group.
8. On the phone, check: is the text readable, do both thumbs work, is there sound after the first tap, does Zoya hear you when you press **Speak**?

Write down the phone and browser, the step, what you expected and what happened.

## City life and friends, 28 December

Run in Chromium against a local server. The two players were two separate browser windows on one computer, not two devices.

| Area | Result |
| --- | --- |
| Neighbours sit on benches, visit stalls, meet, talk and get up again | Passed, automated: ten simulated minutes with 12 different starts |
| Walkers used to freeze at a corner and plan their route again on every frame | Found by the test above and fixed |
| Start a group, join from an invite link without typing a code | Passed, desktop and phone size |
| Friend voice, with a made-up microphone signal | Passed: packets arrive and play. Not heard by a person |
| Friends hear nothing while you talk to Zoya, then hear you again | Passed |
| Network drops for two seconds: same group, same place, no double, mic and chat back | Passed |
| Refresh: back in the group with the mic off | Passed |
| A friend can't read or change another player's missions | Passed, automated |
| Two real devices on different networks | **Not tested** |

## Screens, rotation and accessibility, 28 December

Run in Chromium, with its phone mode for the touch rows. No real phone, Safari or Firefox was used.

| Area | Result |
| --- | --- |
| Focus button and fixed controls at 13 mouse and 4 touch sizes | Passed, no overlap |
| Two fingers at once: walk, run, look and use | Passed |
| Turning the phone with nothing open and with each of seven panels open | Passed: nothing leaves the screen and the picture keeps its shape |
| Every button and box has a name for a screen reader, focus moves into each panel, Escape closes it | Passed. Zoya's box on a phone used to miss the last two, now fixed |
| White on the main buttons | Was 4.15 to 1, now 5.4 to 1 by calculation |
| Voice: record, cancel, edit, try again, pause, replay, interrupt, choose a voice | Passed at both sizes with a stand-in for Sarvam and a made-up microphone |
| First load | About 330 KB sent. Busiest street: 307 draw calls, 518,000 triangles at most. Speed on a real phone **not measured** |

## World simulation, 28 December

`scripts/check-browser.js` in headless Chromium at desktop (1100 x 700) and phone (390 x 844) size: all 22 checks passed at both on the combined version.

| Area | Result |
| --- | --- |
| Sitting on a bench, stool, desk chair and sofa, and getting up | Passed. Hips 10 cm above the seat top, ankles 9 cm above the floor, on all four |
| Shower, drinking water, cooking | Passed, and each changes the need it should |
| Traffic: three runs of ten simulated minutes | Passed, automated. No overlap of 3 cm or more, no red light run, no jam |
| Neighbours: one simulated day | Passed, automated. No shared seat, nobody stuck, everyone went out and came home |
| Simulation time for each frame | Middle 0.4 ms, 95% under 2.5 ms, longest 9.7 ms, with two browser checks running at the same time, on this computer's processor |
| Drawing work, evening street | High: 524 draws and 1.04 million triangles with shadows. Low: 305 and 0.60 million |
| Four shops, umbrella | Passed: walk in, buy, come out, order a coffee, umbrella up in rain and down after |
| Neighbours in autos | Passed, automated: 25 simulated minutes, everyone who got in got out, no stopping place left blocked |
| Memory | Level over about eight simulated minutes. A leak was found and fixed: laptops the neighbours closed were never freed |

**Not measured:** frames per second on a real phone or a computer with a graphics card. This was run without one.

## Optional challenge, 28 December

| Area | Result |
| --- | --- |
| Off for everyone at first. Quick taps bring no line back, recorded work does, and stopping keeps every mission and unlock | Passed, automated |
| Switch on in Settings, city goes dark, still dark after a reload, light returns at once when switched off | Passed in Chromium at desktop and phone size |
| Finishing five real missions of ten minutes | **Not done by hand.** The test uses a one-second limit |

## City Directory and Player Manual, 28 December

| Area | Result |
| --- | --- |
| Directory against the city: every door, stall, home and shop front, once each; addresses, hours and opening | Passed, automated |
| Every one of the 26 places from its own button: directions shown, arrival in front of it, the right thing to use there | Passed in Chromium at desktop (1100 x 700) and phone (390 x 844) size |
| Every building: in, each thing inside within reach, and out again | Passed at both sizes |
| Every activity at home, 14 in all, finishes and gives the controls back | Passed at both sizes |
| Manual: every chapter opens and fits, the keys and buttons it names exist, and the pages in docs match the game | Passed |
| Opening the manual from the opening screen leaves the controls off until you enter | Passed at both sizes |

**Not tested:** a real phone, Safari and Firefox.

## Combined version, 28 December

The city, challenge, directory, manual and all eight floors of The Hollow together, run in Chromium without a graphics card and without a Sarvam key.

| Area | Result |
| --- | --- |
| `npm test` | 260 of 260 |
| `scripts/check-browser.js`, desktop and phone size | 22 of 22 at each |
| The Hollow: advisory, refusing, stairs up to Floor 8, elevator to every stop, leaving by button and by X, going back in | Passed |
| Every object on each floor and in the phobia rooms used twice, nothing left behind in memory | Passed |
| The Imperial Court, from the great door to waking up at home | Passed at desktop and phone size |
| City shortcuts stay shut inside The Hollow. H used to open the city manual there | Found in review, fixed, and tested |
| The Hollow's door is missing for an ordinary player | Passed at desktop and phone size |
| Challenge: start, dark city, still dark after a reload, light back when turned off | Passed at desktop and phone size |
| A player of the previous version comes back: missions, goals, city growth, challenge and position | Passed, with local files. Not repeated with a copy of the live database |

**Not tested:** real phones, Safari, Firefox, a graphics card, and how anything sounds.

## Playing by touch, 28 December

A player on a real phone reported that Use often did nothing, that going in to a building sometimes ended back on the street, and that the camera jumped into the player's head. All three were repeated in Chromium on the released version, then fixed.

| Cause found | Now |
| --- | --- |
| A thumb that rolled 20 pixels on Use lost the tap, the words on screen could not be pressed, and a press just after another was dropped in silence | One button that names the action and answers when the thumb lands |
| You arrived within reach of the way out, so a second tap about a second later took you back outside, in all nine buildings | A door is one locked step, you arrive clear of the way out, and it is not offered until you have moved |
| You arrived 1.3 m from the wall behind you, so the camera was 0.8 to 1.0 m from your head. In 7 to 20% of all positions indoors you were not drawn at all | On a touch screen the camera goes up or round instead. Never under 1.2 m in 9,312 positions, and you are always drawn |
| Buttons at the top, such as Map and Skip, ignored a slow or rolled press | They answer when the finger lifts |

`scripts/check-touch.js` plays with fingers only, in Chromium imitating a phone, without a graphics card. It places the player near each thing, and the last steps are walked with the on-screen stick.

| Area | Result |
| --- | --- |
| Playthrough at 390 × 844, 430 × 932, 844 × 390 and 932 × 430 | 89 of 89 at each |
| All nine buildings: in with one thumb walking and the other tapping, ten seconds inside, walking about, using something, out by the door | Passed. Right room, inside its walls, camera never under 1.2 m, always in sight, no unexpected exit |
| Two taps 40, 250, 700 and 1300 ms apart at every door | Passed, one entry each time |
| Turning the phone inside the kirana and walking on | Passed |
| Zoya, a neighbour, bench, cooking, sinks, shower, toilet, water, bed, map, directory, directions, manual | Passed |
| The Hollow: warning, elevator to all eight floors, Floor 7's eight optional doors, Floor 8's seven things and the great door | Passed |
| The Imperial Court on foot, to the end and waking up at home, and straight from the elevator | Passed. The film scenes were skipped with their Skip button |
| The button: quick, rolled, held, interrupted, and pressed by a screen reader's click | One action each time |
| `npm test` | 271 of 271 |
| `scripts/check-browser.js`, desktop and phone size | 22 of 22 at each |

**Not tested:** the fixed version on a real phone, iPhone Safari, and Firefox.

## Everything joined, 28 December, late evening

The graphics upgrade, character creator, public Hollow entrance and installable game in one build. Chromium only, on a computer without a graphics card.

| Command | Result |
| --- | --- |
| `npm test` | 304 of 304 passed |
| `xvfb-run -a node scripts/check-install.js http://localhost:4320 all` | 34 of 34 passed |
| `node scripts/check-touch.js http://localhost:4320 390x844` | 91 of 91 passed |
| The same at `430x932` | 91 of 91 passed |
| The same at `844x390` | 91 of 91 passed |
| The same at `932x430` | 91 of 91 passed |
| `node scripts/check-browser.js http://localhost:4320 desktop high` | 22 of 22 passed |
| The same with `desktop standard` | 22 of 22 passed |
| The same with `phone low` | 22 of 22 passed |

A save made with the version of `3015cdf` was opened by this one: name, look, goal and mission were unchanged. Light, Standard and High each draw a different picture, and the choice is still there after a reload.

Not tested: a real phone, a real graphics card, frame rates, Safari, Firefox, a screen reader, and installing from the live site.
