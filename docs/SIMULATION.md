# The world simulation

How people, furniture, traffic and daily life work in KAL KAR, what was wrong before, and what is planned. No paid service is involved in any of this: ambient life never calls Sarvam.

## Audit of commit 5f3600b

| Area | What was there | Problem |
| --- | --- | --- |
| Sitting (`motion.js`, `player.js`) | One fixed set of leg angles for every seat, blended in place | Feet floated about 4 cm; the flat's desk chair faced away from the desk; no way down or up |
| Flat (`home.js`) | One room, 9 fixtures | No bathroom, kitchen or living area; doors did not move |
| Traffic (`crowd.js`) | Every vehicle followed one closed line round the whole city | No destinations, junctions, parking or choice |
| Neighbours (`crowd.js`) | 25 people: 18 fixed to one place for ever, the rest walking between random stops | No homes, work, hours or relationships; 1 to 3 lines each |
| Finding the way (`ways.js`) | A 1 m grid of the outdoor city | Nothing indoors, so nobody could walk about in a room |
| Update cost | All bodies in one loop, less often when far away | Sound, and kept |

## How it works now

- **Anchors** (`anchors.js`). Every seat, bed and fixture is `{ x, z, y, turn, kind }`. `seated()` works out where the hips, knees and ankles go for any seat height and any body, and `Perch` walks someone there, turns them, lowers them, and reverses it. A new chair needs one line and no animation.
- **Arms** (`motion.js`, `#reach`). Two-bone inverse kinematics puts the wrists on a real place: the thighs, a keyboard, a basin, a pan.
- **Activities** (`activities.js`). A list of things to do, each saying where it can happen, how long it takes, what the hands do and which needs it helps. A new activity is one more entry.
- **Needs**. Food, water, freshness, energy, company and fun drift down slowly while you play. They only change which suggestion is offered first. Time away never takes them below about a third, and nothing is ever locked or lost.
- **Fixtures** (`fixtures.js`). Doors, taps, flame, fridge, fan, television and bed cover. The toilet and shower close the door and fade.

## Milestones

- A. Sitting, the flat, bathroom, traffic that goes somewhere.
- B. Schedules, homes, relationships and conversations for every named neighbour.
- C. Lanes, signals, routes, following, giving way and parking.
- D. The activity list used outdoors too, and by neighbours.
- E. Shops opening and closing, windows going dark, animation and performance.
