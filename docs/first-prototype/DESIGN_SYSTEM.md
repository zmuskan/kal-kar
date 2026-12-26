# Design system

**The Aunty Cinematic Universe:** an Indian TV serial set in one living room. You are in her house, not in a dashboard.

## Aunty

She is a photorealistic, **fictional** character. muskan made her with ChatGPT's image generator and confirmed she does not represent a real person.

Her face is the source of truth: silver-white curls, dark-brown skin, dark-brown eyes, green nose stud, gold earrings, blue patterned sari. Never swap in another face, a stock photo or a cartoon.

### How the pictures fit together

One still photo, `public/aunty/neutral.webp`, is always on screen. Her expression is laid over it, then her mouth. So the room never jumps when her face changes. [`faces.json`](../../public/aunty/faces.json) holds each layer's x, y, width and height on the 1671 × 941 photo.

| File | Used for | Source picture |
| --- | --- | --- |
| `entrance` | pointing at you on the welcome screen | full size |
| `neutral` | the base, and calm moments | full size |
| `eyebrow` | a familiar excuse, the running clock | full size |
| `proud` | you tried, or the verdict is good | full size |
| `sarcastic` | teasing and dares | cropped from the sheet |
| `disappointed` | "kal pakka" | full size |
| `scolding` | the same excuse again | full size |
| `laughing` | you finished and beat her | full size |
| `<name>-half`, `<name>-open` | her mouth while she talks | the full-size talking picture and the sheet |

The sheet's faces are small, so `sarcastic` is slightly softer than the rest. A full-size version can replace it with no change to the code.

The disappointed, scolding and laughing pictures had a blank calendar and a different clock. Only Aunty is taken from them, so "Sapne Kal Nahi, Kaam Aaj Se!" stays on the wall.

One retouch: her eyes came out greyish in the eyebrow, disappointed, scolding and laughing pictures, so they were darkened to match the others.

### Adding a picture

Same framing as neutral, landscape, no text on it, dark-brown eyes. It is cut around her with a soft edge, saved as WebP with transparency, and its position goes in `faces.json`.

## Colour

Each screen is a different part of the house, with its own material.

| Set | Screens | Colours |
| --- | --- | --- |
| Title and conversation | Welcome, Today, excuse, taunt | rani pink and burgundy |
| Clock | 10-minute challenge | mustard |
| Diary | Dream diary, honest questions | warm cream, ruled lines |
| Board | Case Files | deep emerald, pinned cards |
| Ledger | Verdict | cream, burgundy spine, rubber stamp |
| Calm | restart, settings, serious mode | deep emerald |

Mustard is for the one main action on dark screens, and burgundy on light ones. No purple gradients.

## Type

- **Yatra One** for headings, numbers and stamps.
- **Mukta** for everything people read or press.
- Subtitles are white on near-black, at the bottom of the picture, as on TV.

Both fonts are stored in the app, so nothing loads from another site.

## Shape and motion

Square corners, thick edges and real objects: a file tab, a pin, a stamp, a wall clock. Every movement marks something that happened. The full list is in [FRONTEND_EXPERIENCE.md](FRONTEND_EXPERIENCE.md).

With reduced motion switched on, everything stands still: no curtain, no petals, no mouth movement, no camera moves. Expressions still change.
