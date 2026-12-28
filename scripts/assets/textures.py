"""Makes the game's textures from the CC0 MakeHuman ones. Skin becomes a map of differences from the average skin, so that the
game can lay it over any skin colour. Hair, brows and lashes are kept as light grey, so that any colour can dye them."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as blur, sobel, zoom

SRC = os.environ.get('MHPACKS', '/tmp/bl/src/ara3d-data/package') + '/assets/textures/'; ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = ROOT + '/public/game/assets/textures/'; os.makedirs(OUT, exist_ok=True)
HEAD = (.635, .17, 1., 1.)  # the part of the skin sheet that holds the head: the same numbers are in scripts/blender/body.py
load = lambda n, mode='RGB': np.asarray(Image.open(SRC + n).convert(mode)).astype(np.float32) / 255
def keep(a, name, q=82, size=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize(size, Image.LANCZOS) if size else im; im.save(OUT + name + '.webp', quality=q, method=6, alpha_quality=88); print(name, im.size, os.path.getsize(OUT + name + '.webp') // 1024, 'KB')
def normals(h, k):
    dx, dy = sobel(h, 1) * k, sobel(h, 0) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5

def skin(name, src):
    a = load(src) ** 2.2; H = a.shape[0]; yy, xx = np.mgrid[0:H, 0:H] / H
    red = (a[..., 0] > a[..., 1] * 3.2) & ((yy > .84) | (xx < .17)); flat = np.where(red[..., None], a[~red].mean(0), a)
    s = H * .055; base = np.stack([blur(flat[..., i], s, mode='nearest') for i in range(3)], -1); d = flat / np.maximum(base, .01)
    calm = np.zeros((H, H)); 
    for x, y, r in ((.323, .297, .03), (.437, .297, .03), (.38, .598, .035)): calm = np.maximum(calm, np.clip(1.6 - np.hypot(xx - x, yy - y) / r, 0, 1))
    calm[(xx > .245) & (xx < .445) & (yy > .635) & (yy < .84)] = 1; calm = blur(calm, H * .003)[..., None]; d = d * (1 - calm) + calm
    d = np.where(red[..., None], a / a[red].mean(0) * [1.25, .30, .28], d)
    x0, y0, x1, y1 = [int(v * H) for v in HEAD]; g = d.mean(-1); fine = g - blur(g, H * .004); rng = np.random.default_rng(4); pores = blur(rng.normal(size=(H, H)), 1.1); pores /= pores.std()
    keep((d * .62) ** (1 / 2.2), f'skin_{name}_body', 76, (1024, 1024)); face = d[y0:y1, x0:x1]; keep((face * .62) ** (1 / 2.2), f'skin_{name}_head', 86, (768, 1744))
    if name in ('f', 'm_old'): keep(normals(blur(fine, 1)[y0:y1, x0:x1] * 1.1 + pores[y0:y1, x0:x1] * .010, 1.5), f'skin_{"old" if "old" in name else "all"}_normal', 80, (640, 1454))
skin('f', 'skin_young_caucasian_female_bare.jpg'); skin('m', 'skin_young_caucasian_male_bare.jpg'); skin('f_old', 'skin_old_caucasian_female_bare.jpg'); skin('m_old', 'skin_old_caucasian_male_bare.jpg')

# How much hair is painted on the scalp: the difference between the skin with it and without. It softens every hairline.
a, b = (load(n).mean(-1) for n in ('skin_young_african_female.jpg', 'skin_young_african_female_bare.jpg')); H = a.shape[0]; x0, y0, x1, y1 = [int(v * H) for v in HEAD]; k = np.clip((b - a) / np.maximum(b, .05) * 1.7 - .06, 0, 1)[y0:y1, x0:x1]; keep(k, 'scalp', 80, (384, 872))
e = load('eyes_grey.png'); keep(e, 'eyes', 88, (512, 512))
t = load('teeth_teeth_base.png', 'RGBA'); keep(t[..., :3], 'teeth', 80, (512, 512))
for i in range(1, 13): b = load(f'eyebrows_eyebrow{i:03d}.png', 'RGBA'); g = b[..., :3].mean(-1); g = g / max(.01, np.average(g, weights=b[..., 3] + 1e-6)) * .75; keep(np.dstack([g, g, g, b[..., 3]]), f'brow_{i:02d}', 80, (256, int(256 * b.shape[0] / b.shape[1])))
for i in (1, 3, 4): b = load(f'eyelashes_eyelashes{i:02d}.png', 'RGBA'); keep(b, f'lash_{i:02d}', 80, (256, int(256 * b.shape[0] / b.shape[1])))
for f in sorted(os.listdir(SRC)):
    if f.startswith('hair_') and '_dye' in f:
        b = load(f, 'RGBA'); g = b[..., :3].mean(-1); w = b[..., 3] > .5; g = g / g[w].mean() * .62; keep(np.dstack([g, g, g, b[..., 3]]), f[:-4].replace('_dye', ''), 80, (1024, int(1024 * b.shape[0] / b.shape[1])))
if os.environ.get('ALL'):
    for f in sorted(os.listdir(SRC)):
        if f.startswith('outfit_') and '_dye' in f: b = load(f); keep(b, f[:-4].replace('_dye', ''), 78, (1024, 1024))
        elif f.startswith('outfit_') and '_normal' in f: keep(load(f), f[:-4], 78, (1024, 1024))
        elif f.startswith('outfit_shoes'): keep(load(f), f[:-4], 80, (512, 512))

# Weaves for the clothes made in this project. Each tile is 6 cm of cloth and repeats without a join.
def weave(name, h, tone=.09, k=2.2, seed=3):
    n = h.shape[0]; rng = np.random.default_rng(seed); wear = sum(np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * np.exp(-(np.add.outer(np.fft.fftfreq(n) ** 2, np.fft.fftfreq(n) ** 2)) * s))) * w for s, w in ((9e2, 3), (6e3, 6))); wear /= np.abs(wear).max(); a = .86 + tone * (h - h.mean()) / h.std() * .5 + .035 * wear; keep(np.dstack([a] * 3), f'weave_{name}', 78)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; m = np.stack([-dx, dy, np.ones_like(h)], -1); keep(m / np.linalg.norm(m, axis=-1, keepdims=True) * .5 + .5, f'weave_{name}_normal', 82)
n = 256; Y, X = np.mgrid[0:n, 0:n] / n * 2 * np.pi
weave('plain', np.maximum(np.sin(X * 32) * np.sign(np.sin(Y * 16)), 0) * .5 + np.maximum(np.sin(Y * 32) * np.sign(np.sin(X * 16)), 0) * .5, .05, 1.6)
weave('knit', np.abs(np.sin(X * 16)) ** .6 * (.7 + .3 * np.cos(Y * 32 + 2.2 * np.abs(np.sin(X * 16)))), .06, 1.6)
weave('twill', .5 + .5 * np.sin((X + Y) * 32) * (.8 + .2 * np.sin(X * 32)), .06, 1.5)

# Where a beard grows, on the head's own picture: red is the whole beard, green the moustache, blue the chin. Down the face is left to right here.
w, hh = 384, 872; yy, xx = np.mgrid[0:hh, 0:w] / np.array([hh, w])[:, None, None]; lat = np.abs(yy - .417); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
cheek = np.interp(lat, [0, .03, .06, .1, .135, .165], [.70, .705, .755, .745, .69, .60]); lips = 1 - sm(.85, 1.15, np.hypot((xx - .765) / .030, lat / .036)); under = np.interp(lat, [0, .08, .16], [.955, .94, .86])
full = sm(-.012, .02, xx - cheek) * (1 - sm(-.02, .03, xx - under)) * (1 - sm(.150, .172, lat)) * (1 - lips); tash = sm(.694, .722, xx + lat * .10) * (1 - sm(.738, .756, xx - lat * .42)) * (1 - sm(.030, .050, lat)) * (1 - lips); chin = sm(.79, .815, xx) * (1 - sm(.88, .94, xx)) * (1 - sm(.018, .046, lat)); side = sm(.030, .040, lat) * (1 - sm(.044, .060, lat)) * sm(.72, .75, xx) * (1 - sm(.84, .9, xx)); ring = np.maximum(tash, np.maximum(chin, side * .8)); full = blur(full, 5); grain = np.random.default_rng(2).random((hh, w)) * .16; full, tash, ring = (np.clip(k * (1.08 - grain), 0, 1) for k in (full, blur(tash, 2.5), blur(ring, 3.5)))
keep(np.dstack([full, tash, ring]), 'beard', 88)
rng = np.random.default_rng(9); fur = np.stack([blur(rng.random((256, 256)), s, mode='wrap') for s in (.75, 1.1)], -1); fur = (fur - fur.min((0, 1))) / np.ptp(fur, (0, 1)); fur = np.argsort(np.argsort(fur.reshape(-1, 2), 0), 0).reshape(256, 256, 2) / 65536; keep(np.dstack([fur, fur[..., :1]]), 'fur', 92)
