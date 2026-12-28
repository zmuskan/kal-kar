# Licences

## Made for this project

| What | Where | How |
| --- | --- | --- |
| Buildings, streets, props, trees, animals, The Hollow and its creatures | `game/` | Drawn by code |
| How people move | `game/motion.js` | Worked out by code |
| Vehicles, Indian clothes, some everyday clothes, braids, locs, long curls, accessories | `public/game/assets/` | Made by script in Blender |
| Other surface patterns, signs and posters | `game/materials.js`, `game/desi.js` | Drawn by code when the game loads |
| Every sound except voices and the recording below | `game/sound.js` | Made in the browser from noise and simple waves |
| Icon | `public/game/icon.svg`, `public/game/icons/` | Drawn for this project |

There is no music.

## Recordings

| File | Recording | By | Licence |
| --- | --- | --- | --- |
| `public/game/sounds/cutlery.mp3` | [Cutlery on table](https://commons.wikimedia.org/wiki/File:Cutlery_on_table.ogg), PDSounds number 377 | thore | Released into the public domain by its author |

The changes made to it are listed in [CREDITS.md](../public/game/sounds/CREDITS.md).

## Pictures

| File | Used for | Origin |
| --- | --- | --- |
| `public/game/hollow-faces.webp` | Creature and guide faces in The Hollow | Adapted by code from reference images that muskan made by prompting AI image tools, including GPT |

The first prototype at `/aunty/` uses pictures made with AI image tools and edited by hand. The game does not use them.

## Voices

Zoya's voice is a preset voice from Sarvam's Bulbul, generated when she speaks. It is an AI voice and not a copy of a real person's. Its use follows [Sarvam's terms](https://www.sarvam.ai/terms-of-use).

Voice chat between friends is live. It is not recorded or stored.

## Fonts

| Font | Copyright | Licence |
| --- | --- | --- |
| Mukta | 2014, Girish Dalvi, Ek Type | [SIL Open Font License 1.1](../public/fonts/OFL-Mukta.txt) |
| Yatra One, first prototype only | 2014, The Yatra Project Authors | [SIL Open Font License 1.1](../public/fonts/OFL-YatraOne.txt) |

## Models

| What | From | By | Licence |
| --- | --- | --- | --- |
| Vehicles, Indian clothes, some everyday clothes, braids, locs, accessories | Made for this game by the scripts in `scripts/blender/` | Kal Kar, with Claude | As this repository |
| Human body, faces, skins, hair, shoes, most everyday clothes | [MakeHuman](http://www.makehumancommunity.org) and its [community packs](http://static.makehumancommunity.org/assets/assetpacks.html) | Data Collection AB, Joel Palmius, Jonas Hauquier, Margaret Toigo, Elvaerwyn, culturalibre | CC0 1.0 |
| Furniture | [Poly Haven](https://polyhaven.com/license) | Kirill Sannikov, James Ray Cock, Ulan Cabanilla and others | CC0 1.0 |
| Photo-scanned plaster, brick, stone, asphalt, paving, grass and wood | [Poly Haven](https://polyhaven.com/license) | Amal Kumar, Rob Tuytel, Jenelle van Heerden, Sergej Majboroda, Charlotte Baglioni, Dimitrios Savva, Rico Cilliers | CC0 1.0 |

CC0 asks for no credit. They are named with thanks. Every model and picture sheet is listed with its source in [assets/licenses.json](../assets/licenses.json), and [MODELS.md](MODELS.md) says how to make them again.

## Libraries

| Package | Version | Licence | Used for |
| --- | --- | --- | --- |
| [three](https://github.com/mrdoob/three.js) | 0.188.0 | MIT | 3D |
| [ws](https://github.com/websockets/ws) | 8.23.4 | MIT | Groups |
| [pg](https://github.com/brianc/node-postgres) | 8.23.1 | MIT | Postgres |
| [@electric-sql/pglite](https://github.com/electric-sql/pglite) | 0.6.4 | Apache 2.0 | Postgres on your own computer |
| [esbuild](https://github.com/evanw/esbuild) | 0.28.2 | MIT | Building the game file |

## This repository

No licence has been chosen for the project's own code yet, so the usual copyright rules apply.
