# Frontend experience

## The audit, before this change

| Question | Answer |
| --- | --- |
| What did it do? | The whole loop worked, with a drawn Aunty, a wall clock timer, Case Files and a verdict |
| What was missing? | One look for every screen, a real presence, ways to shrink or refuse a task, and a plan for obstacles |
| What could improve without a rewrite? | All of it. It is still plain HTML, CSS and JavaScript with no new packages |
| What suits CSS and SVG? | Curtain, clock, case files, stamp, petals, camera moves, talking mouth |
| Is image-to-video worth it? | No. A clip could not react to what the user does, and it would be a large download |
| Which research fits the MVP? | If-then plans, WOOP, easier tasks, restarts, evidence of progress. See [BEHAVIOURAL_SCIENCE.md](BEHAVIOURAL_SCIENCE.md) |

## Screens

| Screen | What it shows | Saved data behind it |
| --- | --- | --- |
| Welcome | Curtain opens on Aunty pointing at you | nothing yet |
| Now be honest, beta | Best outcome, obstacle, plan. Can be skipped | dream outcome, plan |
| Dream diary | Wish, reason, three milestones, plans | dreams, milestones, plans |
| Today | One priority task, and 10, 5 or 2 minutes | tasks |
| Conversation | Your words in a bubble, her subtitle, your own plan, and the case file when it is a repeat | excuses, plans, history |
| Kal, again | A 2-minute restart | task status |
| Challenge | Big clock: start, pause, finish, did some, stop | challenge start and pause times |
| Result | Her reaction, and the evidence | outcome, finished count |
| Verdict | Today's score, stamp, seven-day strip, share picture | today's counts, last 7 days |
| Case Files | One pinned card per pattern, with a timeline and mute, forget and memory off | excuse history |
| Serious mode | Her shelf and radio, with her out of the picture, and real help. No jokes | nothing is saved |

## What makes her face change

| What happened | Her face |
| --- | --- |
| First time with this excuse | sarcastic, or proud when she encourages |
| The same excuse again | raised eyebrow, then the face for her approach: scolding, sarcastic, laughing or proud |
| "Kal pakka" | disappointed |
| The clock is running | raised eyebrow, camera close |
| You finished | raised eyebrow, then laughing |
| You did some of it | proud |
| Verdict: finished at least as many as postponed | proud |
| Illness, distress, serious mode | she leaves the frame |

## What each movement is for

| Movement | When |
| --- | --- |
| Curtain | once per visit, at the start |
| Camera pushes in or pulls back | the kind of scene changes |
| Mouth moves | while her voice plays, or for about as long as the subtitle takes to read when there is no sound |
| Case file slides in | the excuse is a repeat |
| Clock hands and wedge | real time left; they stop on pause |
| Petals | only for a finished task |
| Stamp | the verdict |

The mouth effect alternates between closed, half open and open. It is not matched to the exact sounds.

## Checked

In a browser with saved lines, at 390 × 844 and 1280 × 800: the whole journey ran with no page errors and no sideways scrolling. The main loop also works with a keyboard alone and with reduced motion on.

Not checked: a real phone, a screen reader, a slow connection.
