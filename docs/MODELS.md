# Models made in Blender

The vehicles are Blender models, exported as `.glb` files and drawn by Three.js. They replaced shapes that were put together in code.

| Model | Triangles near / far | File | Size in metres (wide × high × long) |
| --- | --- | --- | --- |
| Auto | 21,226 / 3,120 | 0.61 MB | 1.52 × 1.99 × 2.55 |
| Hatchback | 22,298 / 3,012 | 0.64 MB | 1.78 × 1.58 × 3.89 |
| Motorcycle | 26,026 / 3,314 | 0.81 MB | 0.84 × 1.34 × 2.09 |
| Scooter | 17,754 / 2,190 | 0.51 MB | 0.75 × 1.28 × 1.84 |
| Sedan | 21,962 / 3,070 | 0.62 MB | 1.78 × 1.54 × 4.02 |
| Van | 18,775 / 2,949 | 0.56 MB | 1.74 × 2.39 × 3.85 |

One picture sheet (colour, roughness and metal, relief; 0.15 MB) is shared by all six. The exact numbers are in `public/game/assets/manifest.json`, and `test/models.test.js` compares them with the files.

## Making them again

    python3.13 -m venv blender && blender/bin/pip install bpy numpy pillow
    blender/bin/python scripts/blender/vehicles.py            # all of them, about 40 seconds
    blender/bin/python scripts/blender/vehicles.py auto van   # only these
    npm run build

- `scripts/blender/workshop.py` holds the modelling tools. A body starts as one smooth shell. Windows, arches, lamps and door gaps are then cut out of that surface, so they follow its curve. Every corner is shaded by how much sky it can see.
- `scripts/blender/sheet.py` paints the shared picture sheet. `scripts/blender/pack.py` makes the exported files smaller without needing a decoder in the game.
- `assets/blender/vehicles/*.blend` are the finished models. Open them in Blender to look or to edit by hand. Running the script again overwrites them.

## Rules

- Metres, y up in the exported file, +z forward, standing on y = 0.
- Nodes: `body`, wheels (`wheel_f`, `wheel_r`, or `wheel_fl` and so on), `steer` for handlebars, `stand`, and `far`, the light version. Materials: `paint` (white; the game colours it), `sheet`, `glass`, `front`, `rear`.
- Seats, floors and handlebars are where the riders were measured. If one moves, move `who.group.position` and `c.bars` in `game/main.js` as well.
- People and traffic bump into plain boxes, never into the model. Those are still in `street.js`, `props.js` and `traffic.js`.
- Anything from outside must be CC0 or CC-BY and listed in `assets/licenses.json` with its author and address. The furniture below is from outside; the vehicles are not.

## In the game

`game/models.js` fetches each file once, shares it between all copies, and keeps one material for each paint colour and lamp state. It shows the full model within 26 m on High, 15 m on Standard and 7 m on Light, and the light version beyond that. If a file can't be loaded, the old plain shape is drawn in its place and the browser console says so.

## Furniture: free models, not our own

The furniture was downloaded, not modelled here. All of it is from [Poly Haven](https://polyhaven.com), made by the authors named in `assets/licenses.json`, and is CC0: free to use, change and pass on, with no credit required. Most came through the npm package `fitout-assets` 1.2.0, the rest straight from Poly Haven.

| Where | What |
|---|---|
| Flat | sofa, coffee table, desk, five chairs, dining table, television cabinet, two bedside tables, cushions on the bed, three plants, vase, bowl, cooking pot, books |
| Study hall, co-work | chairs, books, a sofa, plants |
| Dhaba | tables, plastic chairs, brass pots, a gas cylinder, a plant |
| Slow Coffee | tables, chairs, plants |
| Kagaz Books | 30 metres of real book spines, chairs, a plant |
| Thread & Fit, gym | a chair, plants |

- `scripts/models/furniture.json` lists the models. `scripts/models/furniture.mjs` cuts them down, `scripts/blender/books.py` makes the rows of books, and `scripts/models/record.mjs` then writes the manifest and the licences. The first lines of each say how to run it.
- The kit places a piece with `k.put(kind, { x, y, z, turn, size, part }, draw)`. Seats and collisions are set beside it as before, and `draw` is the plain piece that stands in if the model can't be had.
- High and Standard fetch the full version (3.1 MB in all), Light only the light one (0.7 MB). The room you are in loads first, and a door waits up to four seconds for the room behind it.
- Still drawn by the game's own kit: the bed, wardrobe, kitchen units, fridge, bathroom, desks in the study hall and co-work, shop shelves and counters. Nothing free that fitted was found for most of these.
