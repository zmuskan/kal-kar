# How the picture is made

KAL KAR is drawn with Three.js. People, vehicles and furniture are models made in or prepared with Blender ([CHARACTERS.md](CHARACTERS.md), [MODELS.md](MODELS.md)), and plaster, brick, stone, asphalt, paving, grass and wood are photo-scans. Everything else is drawn by code, and no light map is downloaded. This page says how a frame is built, what each quality level does, and what is not there.

## A frame, in order

1. **Mirrors** (`game/reflect.js`). If you are near a mirror, or it is raining, the scene is drawn a second time from behind the glass or from under the road. An oblique clip plane cuts away everything on the wrong side.
2. **The scene**, in linear light, in to a multisampled half-float target with its depth.
3. **Corner shading** (`game/film.js`). Ambient occlusion worked out from depth at half size, then smoothed without crossing edges.
4. **Glow.** Only what is brighter than white glows, through a chain of smaller and softer copies.
5. **Light shafts**, on High, when the sun is low and in view.
6. **The finish.** Low-lying haze, tone mapping (AgX with more contrast), lift, gamma and gain, saturation, contrast, a light vignette and very light grain, all in one pass. Grain stops when less movement is asked for. Focus blur and colour fringing exist for single moments in The Hollow and are never used while you walk in the city.

`World.look()` chooses the finish for the hour, the weather and the room. Every room has its own lamp colour (`LAMPS` in `game/world.js`).

## Surfaces

- `game/materials.js` paints each surface on a canvas: brick, plaster, stone, paving, asphalt, wood, tiles, cloth, granite, marble, laminate.
- `game/surface.js` makes a normal map from the same painting, and adds age in the shader from the place in the city: broad changes of tone, dirt near the ground, rain marks, hairline cracks, rust, and plaster that has come away to show brick. No two walls match.
- Rain darkens walls and roads, makes puddles with rings from the drops, and reflects the street.
- `game/details.js` adds switches, pipes, curtains, meters, notices, drains and road patches. None of it can be walked in to.
- `game/air.js` adds steam, dust in the light, and headlights on the road.

## Quality

Settings, Picture lets a player choose. "Choose for me" picks Light on a touch device or one that reports less than 4 GB of memory, and High elsewhere. `?quality=low|standard|high` does the same for one visit.

| | Light (`low`) | Standard | High |
| --- | --- | --- | --- |
| Meant for | Phones | Laptops | Desktops with a graphics card |
| Extra passes | None | Corner shading (8 samples), glow, finish | Corner shading (14 samples), glow, light shafts, finish |
| Surfaces | Painting only, 256 px | Normal maps and full ageing, 512 px | Same |
| Shadow map | 1024 px | 2048 px | 3072 px |
| Nearest lamps that are real lights | 2 | 4 | 4 |
| Wet road | Darker and shinier | Reflection at 30% size | Reflection at 50% size |
| Mirrors at home | Small, every second frame | 49% size | 70% size |
| Largest pixel ratio | 1.25 | 1.75 | 1.75 |

If frames take too long the game first draws fewer pixels. With "Choose for me" it then drops from High to Standard to no extra passes. A quality the player picked is never changed: the game says once that a lighter picture is under Settings. A graphics card that can't draw to half-float targets gets Light's finish.

## Not there

- **Baked lighting.** Walls are single large surfaces, so there is nowhere to keep light per point, and a light map would have to be downloaded. A hemisphere light, a sky reflection, corner shading and painted pools of light stand in for it.
- **KTX2 textures.** Pictures are WebP: small to download, but full size in the memory of the graphics chip. Light keeps those of people at half size.
- **Motion blur.** It needs a velocity for every moving thing, and it makes some people ill.
- **Occlusion culling.** Indoors only the room you are in is drawn. Outdoors the city is cut in to 40 m squares and only those in view are drawn, but a building does not hide what is behind it from being drawn.
- **Measured frame rates.** These changes were checked in a browser without a graphics card, which shows that they draw correctly and not how fast.

## Before a picture arrives

Pictures load after the models. `game/pictures.js` shows each surface in the average colour of its picture until the picture is there, so nothing is black on a slow connection. A new kind of picture needs a line in its `PLAIN` list; `test/pictures.test.js` checks every file.
