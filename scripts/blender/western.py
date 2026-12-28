"""Everyday clothes: some cut out of the CC0 MakeHuman outfits, some made here from the body's own outer surface and draped."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit, worn, sew
from sew import S
h = kit.Human(); only = set(sys.argv[1:]); y = lambda j: h.joint(j)[1]
WAIST, KNEE, ANKLE, NECK = y('spine04____head'), y('lowerleg01.L____head'), y('foot.L____head'), y('neck01____head')


def save(name, parts, weights=None, folder='clothing'):
    """`parts` is a list of (material name, piece). Materials called main, inner and trim are dyed; fixed keeps its own colour."""
    for _, q in parts: q['faces'], q['face_uv'] = sew.outward(q['P'], q['faces'], q['face_uv'])
    p = sew.joined(*[q for _, q in parts]); mats, fm = [], []; p['hides'] = sorted(set(p['hides']) | set(sew.covered(h, p['P'], p['faces'], .06)))
    for i, (m, q) in enumerate(parts): mats.append(m); fm += [i] * len(q['faces'])
    kit.clear(); arm = kit.armature(h); worn.build(h, arm, name, p, [kit.material(m, double=True) for m in mats], fm, weights(p['P']) if weights else None); kit.save(name, folder)


def mixed(P):
    """A dress: the body above the hips, a skirt below them."""
    refs, w, _ = worn.bind(h, P, worn.surface(h)); top = (h.W[refs] * w[..., None]).sum(1); k = S(WAIST - .1, WAIST + .02, P[:, 1])[:, None]; return top * k + sew.skirt_weights(h, P) * (1 - k)


def outfit(n): return worn.from_makehuman(h, f'proxies/outfit_{n}.pack')
def wants(n): return not only or n in only


if wants('cloth_tee_01_v001'): p = outfit('male_casualsuit06'); l = sew.pieces_of(p); big = np.bincount(l).argmax(); save('cloth_tee_01_v001', [('main', sew.take(h, p, l == big))])
if wants('cloth_shirt_01_v001') or wants('cloth_jeans_01_v001'):
    p = outfit('male_casualsuit01'); l = sew.islands(p); mid = np.array([p['P'][f].mean(0)[1] for f in p['faces']]); low = {i: mid[l == i].mean() < WAIST - .06 for i in set(l)}; lower = np.array([low[i] for i in l]); print({int(i): (int((l == i).sum()), round(float(mid[l == i].min()), 2), round(float(mid[l == i].max()), 2), bool(low[i])) for i in set(l)})
    q = sew.take(h, p, ~lower); Q = q['P'].copy(); trunk = np.abs(Q[:, 0]) < .24; k = S(WAIST + .08, Q[:, 1].min(), Q[:, 1]) * trunk; n = sew.vertex_normals(Q, sew.outward(Q, q['faces'])[0]); Q[:, 1] -= k * .11; Q += n * (k * .016)[:, None]  # worn outside the trousers, with a longer tail
    refs, w, off = worn.bind(h, Q, worn.surface(h)); q.update(P=Q, refs=refs, w=w, off=off); save('cloth_shirt_01_v001', [('main', q)]); save('cloth_jeans_01_v001', [('main', sew.take(h, p, lower))])
if wants('cloth_jacket_01_v001'): p = outfit('male_casualsuit05'); l = sew.pieces_of(p); n = np.bincount(l); ids = np.argsort(-n); size = {i: p['P'][sorted({v for f, q in zip(p['faces'], l) if q == i for v in f})] for i in ids}; jacket = ids[0]; legs = [i for i in ids if size[i][:, 1].min() < .2]; save('cloth_jacket_01_v001', [('main', sew.take(h, p, l == jacket)), ('inner', sew.take(h, p, ~np.isin(l, [jacket, *legs])))])
if wants('cloth_blazer_01_v001') or wants('cloth_chinos_01_v001'):
    p = outfit('toigo_suit_with_jacket_and_bowtie'); l = sew.pieces_of(p); box = {i: p['P'][sorted({v for f, q in zip(p['faces'], l) if q == i for v in f})] for i in set(l)}; legs = [i for i in box if box[i][:, 1].min() < .2]; coat = max((i for i in box if i not in legs), key=lambda i: len(box[i])); shirt = [i for i in box if len(box[i]) == 806]; tie = [i for i in box if box[i][:, 1].min() > 1.3 and len(box[i]) in (625, 349)]; rest = [i for i in box if i not in [*legs, coat, *shirt, *tie] and abs(box[i][:, 0]).max() < .03 and box[i][:, 1].max() < 1]
    save('cloth_blazer_01_v001', [('main', sew.take(h, p, np.isin(l, [coat, *rest]))), ('inner', sew.take(h, p, np.isin(l, shirt)))]); save('cloth_chinos_01_v001', [('main', sew.take(h, p, np.isin(l, legs)))])
if wants('cloth_shorts_01_v001'): p = outfit('female_casualsuit02'); l = sew.pieces_of(p); mid = {i: np.mean([p['P'][f].mean(0)[1] for f, q in zip(p['faces'], l) if q == i]) for i in set(l)}; save('cloth_shorts_01_v001', [('main', sew.take(h, p, np.isin(l, [i for i in mid if mid[i] < .9])))])
if wants('cloth_leggings_01_v001'): p = outfit('female_sportsuit01'); l = sew.pieces_of(p); mid = {i: np.mean([p['P'][f].mean(0)[1] for f, q in zip(p['faces'], l) if q == i]) for i in set(l)}; save('cloth_leggings_01_v001', [('main', sew.take(h, p, np.isin(l, [i for i in mid if mid[i] < .9])))])
if wants('cloth_dress_01_v001'): save('cloth_dress_01_v001', [('main', outfit('toigo_halter_dress_midi'))], mixed)

# From here on the clothes are made in this file: a pattern taken off the smooth outer surface, let out, draped on the body, hemmed and given a weave.
SHOULDER, ELBOW, WRIST = h.joint('upperarm01.L____head'), h.joint('lowerarm01.L____head'), h.joint('wrist.L____head'); CROTCH = h.joint('upperleg01.L____head')[1] - .07


def along_arm(P):
    """How far down the arm each point is: 0 at the shoulder, 1 at the elbow, 2 at the wrist. Points of the trunk are below 0."""
    q = np.abs(P[:, :1]) * [1, 0, 0] + P * [0, 1, 1]; a = ELBOW - SHOULDER; b = WRIST - ELBOW; s = ((q - SHOULDER) @ a) / (a @ a); t = ((q - ELBOW) @ b) / (b @ b); r = np.where(t > 0, 1 + t, np.minimum(s, 1)); return np.where((np.abs(P[:, 0]) > SHOULDER[0] - .02) & (np.abs(P[:, 0]) > .2 + (WAIST + .22 - P[:, 1]) * .5), r, -1)


def finish(name, P, F, kind='trunk', on=('body',), extra=(), weights=None, hem=.0025, size=.22):
    P = sew.even_edges(P, F, 12); P, F = sew.thicken(P, F, hem) if hem else (P, F); uv, fuv = sew.round_uv(P, F, size) if kind == 'skirt' else sew.flat_uv(P, F, size); save(name, [('main', sew.piece(h, P, F, uv, fuv, on)), *extra], weights)


def top(neck=.0, sleeve=1.9, hem=WAIST - .1, ease=.012, flare=.0, boxy=0., cuff=0):
    keep = lambda c: (c[:, 1] < NECK - neck - .35 * np.maximum(0, .06 - np.abs(c[:, 0])) * (c[:, 2] > 0)) & (c[:, 1] > hem) & (along_arm(c) < sleeve)
    out = lambda P: ease * (1 - .75 * S(cuff - .2, cuff - .05, along_arm(P)) * (cuff > 0)) + flare * S(WAIST + .2, hem, P[:, 1]) * (np.abs(P[:, 0]) < .22) + boxy * S(.1, 1, along_arm(P)) * (1 - S(cuff - .2, cuff - .05, along_arm(P)) * (cuff > 0)); P, F = sew.shell(h, 'helper-tights', keep, out); return P, F


def legs(top_y=WAIST - .03, end=ANKLE + .03, ease=.008, wide=0., taper=0.):
    P, F = sew.shell(h, 'helper-tights', lambda c: (c[:, 1] < top_y) & (c[:, 1] > end) & (np.abs(c[:, 0]) < .3), lambda P: ease + .0 * P[:, 1]); low = S(CROTCH + .02, KNEE, P[:, 1]); side = np.sign(P[:, 0]); cx = side * np.interp(P[:, 1], [ANKLE, KNEE, CROTCH + .07], [abs(h.joint('foot.L____head')[0]), abs(h.joint('lowerleg01.L____head')[0]), h.joint('upperleg01.L____head')[0]]); cz = np.interp(P[:, 1], [ANKLE, KNEE, CROTCH + .07], [h.joint(j)[2] for j in ('foot.L____head', 'lowerleg01.L____head', 'upperleg01.L____head')])
    r = np.hypot(P[:, 0] - cx, P[:, 2] - cz); want = r + wide * low * (1 - taper * S(KNEE, end, P[:, 1])); even = np.where(low > 0, want * (1 - .5 * low) + low * .5 * np.interp(P[:, 1], [end, KNEE, CROTCH], [.075 + wide * (1 - taper), .085 + wide, .1 + wide * .4]), r); k = (even / np.maximum(r, .01)); P[:, 0] = np.where(low > 0, cx + (P[:, 0] - cx) * k, P[:, 0]); P[:, 2] = np.where(low > 0, cz + (P[:, 2] - cz) * k, P[:, 2]); return P, F


def band(P, y0, y1): return np.clip(S(y0, y1, P[:, 1]), 0, 1)
def smoothed(P, F, times=2): o = sew.to_blender(P, F); m = sew.apply(o, 'SMOOTH', factor=.5, iterations=times); P2, F2 = sew.back(o); sew.bpy.data.objects.remove(o); return P2, F2


def pattern(n):
    """The plain cut of a MakeHuman top: one layer, with a proper neckline and armholes, to let out and drape."""
    p = outfit(n); l = sew.pieces_of(p); mid = {i: np.mean([p['P'][f].mean(0)[1] for f, q in zip(p['faces'], l) if q == i]) for i in set(l)}; q = sew.take(h, p, np.isin(l, [i for i in mid if mid[i] > WAIST])); F, _ = sew.outward(q['P'], q['faces']); return q['P'].copy(), F


def let_out(P, F, ease, hem=0., flare=0., sleeve=0.):
    n = sew.vertex_normals(P, F); a = along_arm(P); trunk = a < .1; low = S(WAIST + .12, P[trunk][:, 1].min(), P[:, 1]) * trunk; P = P + n * (ease + flare * low + sleeve * S(.05, .8, a))[:, None]; P[:, 1] -= hem * low; return P


if wants('cloth_tank_01_v001'):
    P, F = pattern('male_casualsuit04'); c = np.array([P[f].mean(0) for f in F]); keep = (np.abs(c[:, 0]) < .128 - .02 * S(1.15, 1.35, c[:, 1])) | (c[:, 1] < SHOULDER[1] - .13); keep &= ~((np.abs(c[:, 0]) < .075) & (c[:, 1] > NECK - .1) & (c[:, 2] > 0)) & ~((np.abs(c[:, 0]) < .07) & (c[:, 1] > NECK - .05)) & (along_arm(c) < .25)
    F = [f for f, k in zip(F, keep) if k]; use = sorted({i for f in F for i in f}); to = {v: i for i, v in enumerate(use)}; P = P[use]; F = [[to[i] for i in f] for f in F]; P = sew.even_edges(P, F, 20); P = let_out(P, F, .001, .03, .004); P, F = sew.drape(h, P, F, np.maximum(band(P, NECK - .13, NECK - .08), .2), 12, subdivide=1); finish('cloth_tank_01_v001', P, F)
def bigger(n, ease, hem, flare, sleeve, longer=0., pick=None):
    """The same cut a few sizes up: let out all over, longer in the body and in the sleeve. The stitching of the pattern stays as it was."""
    p = outfit(n); l = sew.pieces_of(p); q = sew.take(h, p, l == np.bincount(l).argmax()); F = sew.outward(q['P'], q['faces'])[0]; was = q['P']; a = along_arm(was); P = let_out(was.copy(), F, 0, hem, flare, sleeve); P += sew.vertex_normals(was, F) * (ease * S(NECK - .02, NECK - .1, was[:, 1]))[:, None]; P += np.stack([np.sign(P[:, 0]) * longer, -longer * np.ones(len(P)), np.zeros(len(P))], 1) * S(.2, .8, a)[:, None]; refs, w, off = worn.bind(h, P, worn.surface(h)); return dict(q, P=P, refs=refs, w=w, off=off)


if wants('cloth_oversized_01_v001'): save('cloth_oversized_01_v001', [('main', bigger('male_casualsuit06', .009, .075, .02, .003, .045))])
if wants('cloth_hoodie_01_v001'):
    P, F = pattern('male_casualsuit02'); a = along_arm(P); cuff = S(1.6, 1.8, a); low = P[a < .1][:, 1].min(); P = let_out(P, F, .009, .06, .012, .0); n = sew.vertex_normals(P, F); P += n * (.012 * S(.1, .5, a) * (1 - cuff))[:, None]; P -= n * (.006 * cuff)[:, None]; hem = S(low + .0, low - .04, P[:, 1]) * (a < .1); P, F = sew.drape(h, P, F, np.maximum.reduce([band(P, NECK - .08, NECK - .04), cuff * .95, hem * .85]), 26, subdivide=1, weight=.4)
    # The hood lies folded down the back; the pocket is a second layer on the front.
    t = np.linspace(0, 1, 25); u = np.linspace(0, 1, 13); H, HF = [], []
    for i, b in enumerate(u):
        for a_ in t:
            ang = (a_ - .5) * 2 * 2.3; back = (1 - np.cos(ang)) / 2 if False else (np.cos(ang) + 1) / 2; r = .066 + .055 * np.sin(b * np.pi * .9) * (.35 + .65 * back) + .01 * b; H.append([np.sin(ang) * r * 1.02, NECK - .02 + .035 * np.sin(b * np.pi) * (.4 + .6 * back) - .085 * b ** 1.5 * back - .05 * (1 - back) * (.3 + b * .5) + .008 * np.sin(ang * 3 + b * 4) * b, h.joint('neck01____head')[2] + .012 - np.cos(ang) * r * (1 + .25 * b)])
    for i in range(12):
        for j in range(24): k = i * 25 + j; HF.append([k, k + 1, k + 26, k + 25])
    H, HF = sew.thicken(np.array(H), HF, .006); uv, fuv = sew.flat_uv(H, HF, .22); hood = sew.piece(h, H, HF, uv, fuv, hides=[])
    uv, fuv = sew.flat_uv(P, F, .22); body = sew.piece(h, *sew.thicken(P, F, .004), *sew.flat_uv(*sew.thicken(P, F, .004), .22)) if False else None; P = sew.even_edges(P, F, 12); P2, F2 = sew.thicken(P, F, .004); uv, fuv = sew.flat_uv(P2, F2, .22); body = sew.piece(h, P2, F2, uv, fuv)
    from scipy.spatial import cKDTree
    gx, gy = np.meshgrid(np.linspace(-1, 1, 21), np.linspace(0, 1, 13)); half = .125 - .045 * S(.35, 1, gy); X = gx * half; Y = WAIST - .055 + gy * .16; tree = cKDTree(P[:, :2]); front = P[:, 2] > .02; tf = cKDTree(P[front][:, :2]); d, i = tf.query(np.stack([X.ravel(), Y.ravel()], 1), k=4); Z = (P[front][:, 2][i] / (d + .002)).sum(1) / (1 / (d + .002)).sum(1); edge = np.maximum(np.abs(gx), np.maximum(gy, 1 - gy) * 2 - 1).ravel(); K = np.stack([X.ravel(), Y.ravel(), Z + .003 + .010 * (1 - edge ** 6)], 1); KF = [[r * 21 + c, r * 21 + c + 1, (r + 1) * 21 + c + 1, (r + 1) * 21 + c] for r in range(12) for c in range(20)]; uv, fuv = sew.flat_uv(K, KF, .22); save('cloth_hoodie_01_v001', [('main', body), ('main', hood), ('main', sew.piece(h, K, KF, uv, fuv, hides=[]))])
if wants('cloth_joggers_01_v001'):
    P, F = legs(end=ANKLE + .045, ease=.01, wide=.022, taper=.75); P, F = sew.drape(h, P, F, np.maximum(band(P, WAIST - .12, WAIST - .06), S(ANKLE + .1, ANKLE + .06, P[:, 1]) * .95), 26, subdivide=1, weight=.3); finish('cloth_joggers_01_v001', P, F, 'legs', hem=.004)
if wants('cloth_wide_01_v001'):
    P, F = legs(end=ANKLE - .02, ease=.007, wide=.05); P, F = sew.drape(h, P, F, band(P, CROTCH + .02, WAIST - .08), 26, subdivide=1, weight=.35); finish('cloth_wide_01_v001', P, F, 'legs')
if wants('cloth_cargo_01_v001'):
    P, F = legs(end=ANKLE - .005, ease=.009, wide=.026, taper=.3); P, F = sew.drape(h, P, F, band(P, CROTCH, WAIST - .08), 22, subdivide=1, weight=.3); pockets = []; from scipy.spatial import cKDTree
    n = sew.vertex_normals(P, F); tree = cKDTree(P)
    for d in (1, -1):
        for (cy, hh, ww) in ((KNEE + .14, .075, .065),):
            gx, gy = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(-1, 1, 15)); outx = d * .3; zc = np.mean(P[(np.abs(P[:, 1] - cy) < .03) & (P[:, 0] * d > .0)][:, 2]); T = np.stack([np.full(gx.size, outx), cy + gy.ravel() * hh, zc + gx.ravel() * ww], 1); side = P[:, 0] * d > np.interp(P[:, 1], [KNEE, CROTCH], [.1, .12]); ts = cKDTree(P[side][:, 1:]); q, i = ts.query(T[:, 1:], k=5); X = (P[side][:, 0][i] / (q + .002)).sum(1) / (1 / (q + .002)).sum(1); edge = np.maximum(np.abs(gx), np.abs(gy)).ravel(); flap = (gy.ravel() > .45) * .004; T[:, 0] = X + d * (.003 + .014 * (1 - edge ** 5) + flap); Q = [[r * 13 + c, r * 13 + c + 1, (r + 1) * 13 + c + 1, (r + 1) * 13 + c][::d] for r in range(14) for c in range(12)]; uv, fuv = sew.flat_uv(T, Q, .22); pockets.append(('main', sew.piece(h, T, Q, uv, fuv, hides=[])))
    finish('cloth_cargo_01_v001', P, F, 'legs', extra=pockets)


def skirt(end, flare, pleats=0, deep=.0, rows=26, around=96, high=WAIST - .02):
    """A skirt cut as a ring round the waist and hips, wider towards the hem, with as many pleats as wanted."""
    T = h.P[sorted({i for q, g in zip(h.faces, h.groups) if g == 'helper-tights' for i in q if abs(h.P[i][0]) < .3 and along_arm(h.P[i][None])[0] < 0})]; P, F = [], []; ys = np.linspace(high, end, rows); hipy = CROTCH + .05; cz = np.array([(lambda b: (b[:, 2].max() + b[:, 2].min()) / 2)(T[np.abs(T[:, 1] - max(v, hipy)) < .03]) for v in ys]); rx = np.array([T[np.abs(T[:, 1] - max(v, hipy)) < .03][:, 0].max() for v in ys]); rz = np.array([np.ptp(T[np.abs(T[:, 1] - max(v, hipy)) < .03][:, 2]) / 2 for v in ys])
    for v, a, b, c in zip(ys, np.maximum.accumulate(rx), np.maximum.accumulate(rz), cz):
        k = S(high, end, v) * flare; fold = deep * S(high - .04, hipy - .08, v)
        for j in range(around): t = j / around * 2 * np.pi; w = fold * (np.sin(t * pleats) if pleats else 0); P.append([np.sin(t) * (a + .012 + k + w), v, c + np.cos(t) * (b + .012 + k + w)])
    for i in range(rows - 1):
        for j in range(around): a, b = i * around + j, i * around + (j + 1) % around; F.append([a, a + around, b + around, b])
    return np.array(P), F


for n, end, flare, pl, deep in (('cloth_skirt_01_v001', KNEE + .07, .07, 0, 0), ('cloth_midi_01_v001', KNEE - .2, .1, 24, .012)):
    if wants(n): P, F = skirt(end, flare, pl, deep); P, F = sew.drape(h, P, F, band(P, WAIST - .1, WAIST - .05), 26, weight=.3); finish(n, P, F, 'skirt', ('body',), weights=lambda P: sew.skirt_weights(h, P))
if wants('cloth_coat_01_v001'):
    p = outfit('toigo_suit_with_jacket_and_bowtie'); l = sew.pieces_of(p); box = {i: p['P'][sorted({v for f, q in zip(p['faces'], l) if q == i for v in f})] for i in set(l)}; coat = max((i for i in box if box[i][:, 1].min() > .3), key=lambda i: len(box[i])); shirt = [i for i in box if len(box[i]) == 806]; j = sew.take(h, p, l == coat); Q = j['P']; hemy = Q[:, 1].min(); print('jacket hem', hemy)
    # Everything below the waist is drawn down to the knee, easing out over the hips as it goes, so the front opening and its edge stay as they were cut.
    low = np.clip((WAIST - .02 - Q[:, 1]) / (WAIST - .02 - hemy), 0, 1); end = KNEE + .02; Q2 = Q.copy(); Q2[:, 1] = Q[:, 1] - low ** 1.15 * (hemy - end); f = S(0, 1, low); Q2[:, 0] *= 1 + .16 * f; Q2[:, 2] = Q[:, 2] * (1 + .25 * f); Q2 += sew.vertex_normals(Q, j['faces']) * .006
    refs, w, off = worn.bind(h, Q2, worn.surface(h)); j.update(P=Q2, refs=refs, w=w, off=off); save('cloth_coat_01_v001', [('main', j), ('inner', sew.take(h, p, np.isin(l, shirt)))], mixed)
