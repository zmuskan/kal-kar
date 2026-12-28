"""Turns photo-scanned surfaces from Poly Haven (CC0) into the city's own: every picture is divided by its average colour, so the
colour of a wall still comes from the game and the photograph gives it its grain, its joints and its stains.
Run: python scripts/assets/surfaces.py FOLDER   (FOLDER holds name_d.jpg and name_n.jpg, the 1K colour and normal maps)."""
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'game', 'assets', 'surfaces'); os.makedirs(OUT, exist_ok=True)
# our name: (Poly Haven's name, how light the average is, how much of its own colour stays, contrast, quarter turns)
TAKE = {'plaster': ('painted_plaster_wall', .86, .25, 1.5, 0), 'brick': ('red_brick_03', .72, .5, .8, 0), 'stone': ('sandstone_blocks_05', .76, .45, .9, 0), 'asphalt': ('asphalt_04', .74, .2, 1.4, 0), 'paving': ('concrete_pavers', .8, .3, .8, 0), 'grass': ('leafy_grass', .74, .6, .9, 0), 'wood': ('wood_planks', .76, .45, 1, 1), 'veneer': ('wood_table_001', .8, .4, .6, 0)}
for name, (src, light, own, contrast, turn) in TAKE.items():
    im = np.asarray(Image.open(f'{sys.argv[1]}/{src}_d.jpg').convert('RGB'), np.float32) / 255; mean = im.mean((0, 1)); rel = im / mean; grey = rel.mean(2, keepdims=True); v = 1 + ((grey + (rel - grey) * own) - 1) * contrast; v = np.rot90(np.clip(v * light, 0, 1), turn)
    Image.fromarray((v * 255).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=78, method=6); Image.fromarray((v * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}_small.webp', quality=74, method=6)
    n = np.asarray(Image.open(f'{sys.argv[1]}/{src}_n.jpg').convert('RGB'), np.float32) / 127.5 - 1
    if turn: n = np.rot90(n, 1); n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    Image.fromarray(((n + 1) * 127.5).astype(np.uint8)).resize((768, 768), Image.LANCZOS).save(f'{OUT}/{name}_normal.webp', quality=82, method=6); print(name, [os.path.getsize(f'{OUT}/{name}{s}.webp') // 1024 for s in ('', '_small', '_normal')], 'KB')
