# Characters

Every person in the city, including Zoya and the neighbours, is built by the same code from a small description. No model is loaded from a file.

## The description

`game/looks.js` holds every choice. `cleanLook()` checks a look in the browser and again on the server, and replaces anything unknown.

| Part | Fields |
| --- | --- |
| As old as the game | `body`, `skin`, `hair`, `hairColour`, `top`, `topColour`, `bottom`, `bottomColour`, `shoes`, `shoeColour`, `extras` |
| Added on 28 December 2026, all optional | `shape` (15 body sliders), `features` (21 face sliders), `base`, `eyes`, `eyeShape`, `beard`, `freckles`, `moles`, `part`, `hairSize`, `tint`, `innerColour`, `colours` |

A colour is a name from the old palette or `#rrggbb`. A look saved before the creator existed reads back unchanged, and a test checks that. The sliders only say how the drawing is shaped. There is no field for gender, ethnicity, health or religion.

Saved outfits and colours are in `worlds.wardrobe`, separate from the look, because friends receive the look.

## The body

- **Skeleton.** `frameOf()` turns the length sliders into joint positions. Walking, sitting and reaching all use those, so they suit a short or a tall person.
- **Fit.** Width sliders become one scale for each height of the trunk and each part of a limb. The same function shapes skin and every piece of clothing, so a kurta is let out exactly as far as the body in it.
- **Head.** `skull()` does the same for the head, and hair, ears, hats and glasses go through it too.
- **Hair.** Built lock by lock. It hangs from two joints moved by springs, so it trails, swings past and stirs in the air.
- **Surface.** Skin has a warm edge between light and shade, small changes of tone, and pores close up. Hair has highlights that run in bands. Cloth has a weave. These are approximations that keep the game's drawn style.
- **Eyes.** The iris moves behind the lids and reaches something before the head does. The player, Zoya and friends have this. People in the crowd don't, to keep phones fast.

## What it does not do

- Clothes follow the bones. They are not simulated, so a leg can show through a long skirt for a moment while running.
- Fingers have no joints of their own.
- Hair rests on the shoulders when it is built. It does not notice a backpack or a scarf.
- The space a player takes up when walking is the same for every body.
- It is a drawn style, not photorealism.
