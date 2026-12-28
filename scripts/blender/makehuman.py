"""Brings the CC0 MakeHuman pieces into Blender, cleans them and saves each as its own .blend and .glb."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, numpy as np, mh, kit, worn

h = kit.Human(); cat = json.load(open(mh.PACKS + 'catalog.json')); only = set(a for a in sys.argv[1:] if not a.startswith('-'))
FOLDER = {'hair': 'hair', 'outfits': 'clothing', 'shoes': 'clothing', 'eyebrows': 'shared', 'eyelashes': 'shared', 'teeth': 'shared'}
for kind, folder in FOLDER.items():
    for it in cat[kind]:
        if only and it['id'] not in only and kind not in only: continue
        kit.clear(); arm = kit.armature(h); p = worn.from_makehuman(h, it['file']); hold = None
        if kind in ('hair', 'eyebrows', 'eyelashes', 'teeth'): hold = worn.rigid(h, len(p['P']), 'head')
        if kind == 'hair': # long hair passes from the head to the back, so it rests on the shoulders instead of cutting through them
            low = np.clip((h.joint('neck01____head')[1] + .035 - p['P'][:, 1]) / .16, 0, 1)[:, None]; c = worn.rigid(h, len(p['P']), 'chest'); hold = hold * (1 - low * .85) + c * low * .85
        worn.build(h, arm, it['id'], p, [kit.material(it['id'], double=True)], weights=hold); kit.save('mh_' + it['id'], folder)
kit.clear(); arm = kit.armature(h); p = worn.from_makehuman(h, cat['eyeMesh']); clear = [np.hypot(*(p['uv'][u].mean(0) - [.93, .07])) < .09 for u in p['face_uv']]  # the see-through shell in front of each eye: the game draws that shine itself
for k in ('faces', 'face_uv'): p[k] = [f for f, c in zip(p[k], clear) if not c]
use = sorted({i for f in p['faces'] for i in f}); to = {v: i for i, v in enumerate(use)}; p['faces'] = [[to[i] for i in f] for f in p['faces']]
for k in ('P', 'refs', 'w', 'off'): p[k] = p[k][use]
worn.build(h, arm, 'eyes', p, [kit.material('eyes')], weights=worn.rigid(h, len(p['P']), 'head')); kit.save('mh_eyes', 'shared')
