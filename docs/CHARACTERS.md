# Characters

Everyone in the city is one human body made in Blender, with hair, clothes and accessories made to fit it. The game loads those models and shapes them to a small description. Until December 2026 people were drawn by code; that code (`game/character.js`) stays only because the joint measurements in it are still used by tests.

## Where the models come from

| Part | Origin |
| --- | --- |
| Body, face shapes, skins, eyes, brows, lashes, teeth, 14 hairstyles, shoes | [MakeHuman](http://www.makehumancommunity.org) and its community, CC0. Rigged, joined and made lighter in Blender by the scripts here |
| T-shirt, shirt, jacket, blazer, coat, dress, jeans, chinos, shorts, leggings | MakeHuman outfits, CC0, taken apart into single garments and finished in Blender |
| Hoodie, vest, joggers, wide and cargo trousers, skirts | Made for this game by script in Blender, over the MakeHuman body |
| Kurta, salwar, sari, sherwani, dupatta, turban, hijab, box braids, locs, long curls | Made for this game by script in Blender |
| 17 accessories | Made for this game by script in Blender, from simple shapes |

Authors and licences are in [assets/licenses.json](../assets/licenses.json). [assets/README.md](../assets/README.md) says how to make them again.

## The description

`game/looks.js` holds every choice. `cleanLook()` checks a look in the browser and again on the server, and replaces anything unknown.

| Part | Fields |
| --- | --- |
| As old as the game | `body`, `skin`, `hair`, `hairColour`, `top`, `topColour`, `bottom`, `bottomColour`, `shoes`, `shoeColour`, `extras` |
| Added on 28 December 2026, all optional | `shape` (15 body sliders), `features` (21 face sliders), `base`, `eyes`, `eyeShape`, `beard`, `freckles`, `moles`, `part`, `hairSize`, `tint`, `innerColour`, `colours` |

The new models changed nothing here, so looks and outfits saved before them still work. A colour is a name from the old palette or `#rrggbb`. There is no field for gender, ethnicity, health or religion.

Saved outfits and colours are in `worlds.wardrobe`, separate from the look, because friends receive the look.

## From a description to a person (`game/people/`)

- **`shape.js`** turns sliders into named shapes, such as `Face_JawWidth_Up`, and adds them to the points of the body. The names are listed there. A missing one is reported in the console and fails a test.
- **`rig.js`** puts the skeleton inside that body. It has jointed fingers.
- **`cloth.js`** fits each garment. Every point of cloth remembers three points of skin and how far it is from them, so clothes follow every slider.
- **`wardrobe.js`** says which models and pictures a choice is made of.
- **`paint.js`** and **`face.js`** colour skin, hair and cloth, and move the face: blinking, looking, talking and moods.
- **`library.js`** loads each file once and shares it. On Light, pictures are kept at half size.

People have three versions with fewer and fewer triangles, chosen by how close you usually get and by picture quality.

## What it does not do

- **Movement is worked out by code** (`game/motion.js`), not played from recorded clips. Walking, running, sitting, talking and reaching share one skeleton.
- Clothes and hair follow the bones. They are not simulated, so a leg can show through a long garment for a moment while running, and long hair doesn't swing.
- These choices have no model of their own yet and show the nearest one: Nehru jacket (blazer), anarkali (kurta), sandals, Kolhapuris and juttis (loafers), short coils and two puffs (afro), twists (box braids), cornrows (plait). A centre parting looks like the usual one.
- A sari has its own drape, so a dupatta is not drawn with it. A hijab covers hair and takes the place of a dupatta.
- The space a player takes up when walking is the same for every body.
- The King, the Queen, the Little Guide, the courtiers and the creatures of The Hollow, and the street animals, are still shaped by code.
