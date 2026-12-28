"""The person everyone is made from: one body with its skeleton, finger bones and every named shape."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, numpy as np
import kit

h = kit.Human(); kit.clear(); arm = kit.armature(h)
# The head is its own part, so that only it pays for moving its face. The cut runs round the neck, where the collar usually is.
near = h.W[:, kit.AT['head']] + 0
head = [g == 'body' and np.mean(h.P[f, 1]) > h.joint('neck01____head')[1] + .035 and np.mean(np.abs(h.P[f, 0])) < .13 for f, g in zip(h.faces, h.groups)]
kinds = ['skin_head', 'skin_body', 'helper']; mat = [2 if g != 'body' else 0 if a else 1 for g, a in zip(h.groups, head)]
# The head has its own, sharper texture. Its coordinates are moved to match, and the insides of the eyes and mouth share the red of the mouth.
X0, Y0, X1, Y1 = .635, .17, 1., 1.; vt = [list(p) for p in h.vt]; uvs = []
for face, a in zip(h.uvs, head):
    if a:
        pts = [vt[i] for i in face]; pts = [[.845, .08]] * len(pts) if np.mean([p[0] for p in pts]) < .3 else pts; at = len(vt); vt += [[(u - X0) / (X1 - X0), 1 - (1 - v - Y0) / (Y1 - Y0)] for u, v in pts]; face = list(range(at, at + len(pts)))
    uvs.append(face)
o = kit.mesh('Person', h.P, h.faces, np.array(vt), uvs, [kit.material(k) for k in kinds], mat); kit.attribute(o, '_VID', np.arange(len(h.P)))
kit.skin(o, h.W, arm); kit.shape_keys(o, h.P, h.shapes)
o['joints'] = json.dumps({n: h.joints[j] for n, _, j in kit.BONES} | {'eyeL': h.joints['eye.L____head'], 'eyeR': h.joints['eye.R____head'], 'ends': {f'{f}{s}': h.joints[f'finger{i + 1}-3.{s}____tail'] for i, f in enumerate(kit.FING) for s in 'LR'}})
o['groups'] = json.dumps(sorted(set(h.groups)))
print('head faces', sum(head), 'body', mat.count(1), 'shapes', len(h.shapes)); kit.save('char_base_v001', 'characters')
