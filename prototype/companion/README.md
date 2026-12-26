# Companion prototype

One representative screen for the new direction, plus the character select. It is a prototype: sample tasks, sample lines and a synthesised murmur where Sarvam's voice will go. It makes no API calls and is not linked from the live app.

Run it with any static server, for example `npx serve prototype/companion`.

- `cast.js`: the six characters, as data
- `rig.js`: layered SVG character, nine expressions, blinking, gaze and a loudness-driven mouth
- `companion.js`: drag, edge snap, resize, minimise, hide, keyboard control, and keeping clear of buttons
- `voices.js`: the voice catalogue, separate from the characters
- `lines.js`: sample lines in two languages and three tones
