# How the 3D models are made

Blender makes every person, hairstyle and garment. The game never runs Blender: it loads the small `.glb` files in `public/game/assets`.

1. **Blender** (`scripts/blender/*.py`, run with the `bpy` module, Blender 5.3) builds a piece, saves the editable `.blend` in `assets/blender/<folder>` and exports a full `.glb` to `assets/exports` (not kept in Git, because it can be made again).
2. **`node scripts/assets/pack.js [name ...]`** turns each export into the game's file: rounded numbers, sparse shapes and two lighter versions for people further away. It reads `assets/manifests/sources.json` and writes `assets/manifests/people.json` (triangles, sizes, shapes, bones).
3. **`python scripts/assets/textures.py`** makes the textures.

## Rules every worn piece follows
- Metres, Y up in the arrays, facing +Z, ground at 0. Pieces are modelled on the average body `kit.Human().P`.
- `worn.bind(h, P, worn.surface(h, (...)))` gives each vertex three body points, their shares and its distance from them. `worn.build(h, arm, name, piece, mats)` stores them. The game refits the piece to any body from those, so every slider works on every garment.
- `piece['hides']` lists body points fully covered by the piece. Skin there is not drawn.
- Surfaces to bind to: `body`, `helper-tights` (a smooth close-fitting shell) and `helper-skirt` (a smooth skirt round both legs). Loose garments below the waist should bind to `helper-skirt`.
- One material per picture. Cloth textures are light grey and are dyed by the game; a vertex colour (linear, multiplied) can mark trims.
- Names end in a version, such as `cloth_kurta_01_v001`.

## Where the raw data comes from
MakeHuman's body, shapes, weights, hair and clothes, all CC0. See `assets/licenses.json`.
