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

- **Roads** (`roads.js`, `traffic.js`). A graph of lanes with a direction, junctions with allowed movements, and parking bays. Each vehicle picks a free bay on another street, takes the shortest route, stops at red, looks along its own path for vehicles and people, pulls in, waits, and picks again.
- **Auto passengers** (`fares.js`). Someone leaves a door, walks to a waiting auto, rides to where it stops and walks to another door.
- **Neighbours** (`lives.js`, `crowd.js`). 29 people, each with a home, a day of their own, people they know, a pace and habits. `lives.js` is only data and choices; `crowd.js` walks them there. People far away are updated twice a second. A blocked path is walked round, then planned again.
- **Talk** (`dialogue.js`). Written lines, picked by person, hour, activity, whether you have met, and what was said recently. Pairs who know each other start their own conversations.
- **Hours and weather** (`hours.js`, `town.js`). Shop shutters, covered stalls, how many windows are lit, cloud, rain and winter mist. `?hour=22` holds the clock and `?weather=rain` holds the weather, for looking at either.
- **Animals** (`animals.js`). The cow, Moti the street dog, and pigeons.

## Milestones

All five have a first working version on `main`.

- A. Sitting, the flat, bathroom, traffic that goes somewhere.
- B. Schedules, homes, relationships and conversations for every named neighbour.
- C. Lanes, signals, routes, following, giving way and parking.
- D. The activity list used outdoors too, needs, and visitors.
- E. Shops opening and closing, windows going dark, weather, animals, passengers, and a performance pass.

## Second round

- **Shops** (`shops.js`). Daily Kirana, the bookshop, Thread & Fit and Slow Coffee each have an inside, a keeper, opening hours that match their shutters, and customers. You can buy ingredients, biscuits and coffee, read a book, or try clothes on.
- **Neighbours in autos** (`crowd.js`, `fares.js`). On a trip of more than 40 metres some look for an auto, wait up to 30 seconds, ride in it and get out near where they were going. If none is free they walk. This also fixed a jam: somebody pushing against a parked vehicle in the road used to hold up the traffic behind it, and now moves on after 12 seconds.
- **Rain** (`town.js`, `sound.js`). It has a sound, which is muffled indoors. It does not fall under awnings and balconies, worked out once from a height picture of the city. You and two neighbours in three put up an umbrella, the benches empty, and people mention it.
- **Bodies** (`character.js`, `lives.js`). Everyone has their own height, width and posture.

## Third round

- **Motorcycles** (`street.js`, `traffic.js`). Parked beside the scooters and ridden in the traffic. Riders of both hold the handlebars.
- **Shopfronts** (`buildings.js`, `materials.js`, `hours.js`). 32 fronts with 32 names. What stands on the shelves and in the window belongs to the shop.

## Not done

- Neighbours never use live AI. The words are all written.
- The home life of a neighbour is not shown: they go in at the front door and come out again.
- Six shops can be entered. The other 26 shopfronts each have their own name, goods, window and hours, and no inside.
