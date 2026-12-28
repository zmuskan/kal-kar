"""Paints the trim sheet that every vehicle shares: rubber, chrome, seats, canvas, lamps, plates.

One picture for colour, one for roughness and metal, one for relief. Everything is drawn here, so there is no licence to clear.
Run through vehicles.py. Regions are (x, y, w, h) in pixels from the top left of a 1024 square.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SIZE = 1024
REGION = {
    'tyre': (0, 0, 512, 128), 'seat': (0, 128, 256, 256), 'canvas': (256, 128, 256, 256), 'grille': (512, 0, 256, 128), 'mesh': (768, 0, 128, 128),
    'dial': (896, 0, 128, 128), 'headlamp': (512, 128, 256, 128), 'roundlamp': (768, 128, 128, 128), 'disc': (896, 128, 128, 128), 'tail': (512, 256, 256, 128),
    'amber': (768, 256, 64, 64), 'red': (832, 256, 64, 64), 'clear': (768, 320, 64, 64), 'reflector': (832, 320, 64, 64), 'fins': (896, 256, 128, 128),
    'chrome': (0, 384, 128, 128), 'steel': (128, 384, 128, 128), 'alloy': (256, 384, 128, 128), 'cast': (384, 384, 128, 128), 'plastic': (512, 384, 128, 128),
    'frame': (640, 384, 128, 128), 'rubber': (768, 384, 128, 128), 'under': (896, 384, 128, 128), 'gap': (0, 512, 64, 64), 'mirror': (64, 512, 64, 64), 'tan': (0, 576, 128, 128),
    'cabin': (128, 512, 256, 192), 'plate1': (384, 512, 256, 64), 'plate2': (640, 512, 256, 64), 'plate3': (384, 576, 256, 64), 'plate4': (640, 576, 256, 64), 'plate5': (384, 640, 256, 64), 'plate6': (640, 640, 256, 64),
    'livery': (0, 704, 768, 192), 'wit': (0, 896, 768, 96), 'cardboard': (768, 704, 256, 192), 'greypaint': (896, 512, 128, 192), 'permit': (768, 896, 256, 96),
}


def font(size, bold=True):
    for p in (f'/usr/share/fonts/truetype/dejavu/DejaVuSans{"-Bold" if bold else ""}.ttf', f'/usr/share/fonts/truetype/liberation/LiberationSans-{"Bold" if bold else "Regular"}.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def noise(rng, w, h, cell, amount):
    small = Image.fromarray((rng.random((max(2, h // cell + 1), max(2, w // cell + 1))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
    return (np.asarray(small, 'float32') / 255 - .5) * 2 * amount


class Sheet:
    def __init__(self):
        self.rng = np.random.default_rng(8)
        self.colour = Image.new('RGB', (SIZE, SIZE), (90, 90, 90)); self.rough = Image.new('L', (SIZE, SIZE), 128); self.metal = Image.new('L', (SIZE, SIZE), 0); self.height = Image.new('L', (SIZE, SIZE), 128)

    # A plain surface with a little life in it. rough and metal are 0..1.
    def plain(self, name, rgb, rough, metal=0, vary=.05, grain=0, wear=.06):
        x, y, w, h = REGION[name]; big, fine = noise(self.rng, w, h, 32, 1), noise(self.rng, w, h, 2, 1)
        c = np.clip(np.array(rgb, 'float32')[None, None] * (1 + big[..., None] * vary + fine[..., None] * vary * .5), 0, 255)
        self.colour.paste(Image.fromarray(c.astype('uint8')), (x, y)); self.rough.paste(Image.fromarray((np.clip(rough + big * wear + fine * wear * .5, .02, 1) * 255).astype('uint8')), (x, y))
        self.metal.paste(int(metal * 255), (x, y, x + w, y + h)); self.height.paste(Image.fromarray(np.clip(128 + fine * grain, 0, 255).astype('uint8')), (x, y))

    # Draws the same shape on several maps at once: colour, roughness, metal, height.
    def draw(self, name, fn):
        x, y, w, h = REGION[name]; layers = [('RGB', self.colour), ('L', self.rough), ('L', self.metal), ('L', self.height)]; tiles = [im.crop((x, y, x + w, y + h)).resize((w * 2, h * 2)) for _, im in layers]
        fn(*[ImageDraw.Draw(t) for t in tiles], w * 2, h * 2)
        for (_, im), t in zip(layers, tiles): im.paste(t.resize((w, h), Image.LANCZOS), (x, y))

    def paint(self):
        P = self.plain
        P('tyre', (30, 30, 32), .86, grain=5); P('seat', (46, 40, 37), .56, grain=9); P('canvas', (214, 208, 194), .84, vary=.035, grain=14); P('grille', (24, 25, 27), .6); P('mesh', (22, 22, 24), .7); P('dial', (20, 21, 23), .4)
        P('headlamp', (150, 156, 160), .2, .7); P('roundlamp', (166, 172, 176), .16, .7); P('disc', (150, 150, 150), .34, .9); P('tail', (120, 14, 12), .22, vary=.03); P('amber', (226, 118, 20), .25, vary=.02); P('red', (164, 18, 14), .24, vary=.02)
        P('clear', (226, 224, 214), .2, vary=.02); P('reflector', (190, 24, 16), .3, vary=.02); P('fins', (120, 122, 124), .5, .7); P('chrome', (214, 216, 218), .13, 1, vary=.03, wear=.05); P('steel', (150, 152, 154), .36, .9, vary=.06, wear=.1); P('alloy', (168, 171, 174), .34, .75, vary=.03)
        P('cast', (104, 105, 106), .58, .7, vary=.09, grain=16, wear=.1); P('plastic', (33, 34, 36), .66, grain=12); P('frame', (24, 25, 27), .42, .3); P('rubber', (26, 26, 27), .82, grain=6); P('under', (30, 28, 26), .92, vary=.16, grain=14); P('gap', (9, 9, 10), .9)
        P('mirror', (176, 188, 196), .05, 1, vary=.01, wear=.01); P('tan', (120, 96, 72), .7, grain=8); P('cabin', (58, 57, 56), .78, grain=8); P('cardboard', (158, 120, 80), .88, vary=.06, grain=6); P('greypaint', (96, 98, 98), .45, .3); P('livery', (228, 220, 204), .62, vary=.01); P('wit', (201, 158, 64), .66, vary=.04); P('permit', (238, 234, 222), .6, vary=.02)

        def tyre(c, r, m, z, w, h):  # u runs along the tread, v from one sidewall to the other
            n = 8
            for v0, v1 in ((.02, .24), (.76, .98)):
                for k in (.12, .3, .82): y = (v0 + (v1 - v0) * k) * h; z.line((0, y, w, y), fill=170, width=3)
                y = (v0 + (v1 - v0) * .56) * h
                for i in range(2): f = font(26); c.text((w * (.06 + .5 * i), y - 15), 'KAAL  2.75-18', font=f, fill=(52, 52, 54)); z.text((w * (.06 + .5 * i), y - 15), 'KAAL  2.75-18', font=f, fill=190)
            for y in (.36, .5, .64): z.line((0, y * h, w, y * h), fill=40, width=9); c.line((0, y * h, w, y * h), fill=(12, 12, 13), width=9)
            for i in range(n * 2):
                x = (i + .5) * w / n / 2
                for a, b, s in ((.25, .35, 14), (.37, .49, -12), (.51, .63, 12), (.65, .75, -14)): z.line((x, a * h, x + s, b * h), fill=50, width=6); c.line((x, a * h, x + s, b * h), fill=(13, 13, 14), width=6)
        self.draw('tyre', tyre)

        def seat(c, r, m, z, w, h):
            for i in range(9):
                x = (i + .5) * w / 9; z.rectangle((x - w / 24, 0, x + w / 24, h), fill=150); z.line((x + w / 18, 0, x + w / 18, h), fill=70, width=6); c.line((x + w / 18, 0, x + w / 18, h), fill=(30, 26, 24), width=4)
                for j in range(30): y = (j + .3) * h / 30; c.line((x + w / 18 - 7, y, x + w / 18 - 7, y + h / 60), fill=(122, 104, 84), width=2)
        self.draw('seat', seat)

        def canvas(c, r, m, z, w, h):
            for y in (.03, .5, .97): c.line((0, y * h, w, y * h), fill=(120, 114, 100), width=5); z.line((0, y * h, w, y * h), fill=70, width=5); [c.line((i * w / 40, y * h - 9, i * w / 40 + 7, y * h - 9), fill=(250, 246, 232), width=2) for i in range(40)]
        self.draw('canvas', canvas)

        def grille(c, r, m, z, w, h):
            for i in range(6): y = (i + .5) * h / 6; c.rectangle((0, y - 9, w, y + 3), fill=(60, 62, 65)); z.rectangle((0, y - 9, w, y + 3), fill=220); c.rectangle((0, y + 4, w, y + 14), fill=(6, 6, 7))
        self.draw('grille', grille)

        def mesh(c, r, m, z, w, h):
            s = 16
            for j in range(h // s + 1):
                for i in range(w // s + 1): x, y = i * s + (j % 2) * s / 2, j * s; c.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(4, 4, 5)); z.ellipse((x - 6, y - 6, x + 6, y + 6), fill=40)
        self.draw('mesh', mesh)

        def dial(c, r, m, z, w, h):
            c.ellipse((6, 6, w - 6, h - 6), fill=(12, 13, 15), outline=(170, 172, 174), width=8)
            for i in range(11): a = np.radians(140 + i * 26); R = w * .4; c.line((w / 2 + np.cos(a) * R, h / 2 + np.sin(a) * R, w / 2 + np.cos(a) * R * .82, h / 2 + np.sin(a) * R * .82), fill=(230, 230, 224), width=5)
            c.line((w / 2, h / 2, w * .3, h * .66), fill=(226, 74, 40), width=6); c.ellipse((w * .46, h * .46, w * .54, h * .54), fill=(200, 200, 200)); c.text((w * .37, h * .64), 'km/h', font=font(20), fill=(200, 200, 196))
        self.draw('dial', dial)

        def bowl(c, r, z, x, y, R):
            for k in range(12, 0, -1): q = k / 12; g = int(120 + 120 * (1 - q) ** 1.4); c.ellipse((x - R * q, y - R * q, x + R * q, y + R * q), fill=(g, g, int(g * .97)))
            c.ellipse((x - R * .26, y - R * .26, x + R * .26, y + R * .26), fill=(255, 250, 232)); c.ellipse((x - R, y - R, x + R, y + R), outline=(70, 73, 76), width=5)
        def headlamp(c, r, m, z, w, h):
            c.rectangle((0, 0, w, h), fill=(58, 61, 65)); bowl(c, r, z, w * .34, h * .5, h * .42); bowl(c, r, z, w * .72, h * .5, h * .34)
            for i in range(9): c.line((w * .02, h * (.1 + i * .1), w * .1, h * (.1 + i * .1)), fill=(96, 99, 103), width=3)
        self.draw('headlamp', headlamp)
        def roundlamp(c, r, m, z, w, h):
            c.rectangle((0, 0, w, h), fill=(140, 144, 148)); bowl(c, r, z, w / 2, h / 2, w * .48)
            for i in range(1, 12): c.line((i * w / 12, 0, i * w / 12, h), fill=(176, 178, 176), width=2); z.line((i * w / 12, 0, i * w / 12, h), fill=170, width=5)
        self.draw('roundlamp', roundlamp)
        def disc(c, r, m, z, w, h):
            c.ellipse((4, 4, w - 4, h - 4), fill=(168, 168, 168)); c.ellipse((w * .27, h * .27, w * .73, h * .73), fill=(70, 71, 72))
            for i in range(24): a = i * np.pi / 12; R = w * (.34 + .07 * (i % 3) / 1.2); x, y = w / 2 + np.cos(a) * R, h / 2 + np.sin(a) * R; c.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(26, 26, 26))
        self.draw('disc', disc)
        def tail(c, r, m, z, w, h):
            c.rectangle((0, 0, w, h * .62), fill=(148, 16, 12)); c.rectangle((0, h * .62, w * .5, h), fill=(214, 108, 20)); c.rectangle((w * .5, h * .62, w, h), fill=(208, 206, 198))
            for i in range(1, 24): z.line((i * w / 24, 0, i * w / 24, h), fill=165, width=5); c.line((i * w / 24, 0, i * w / 24, h * .62), fill=(120, 12, 10), width=2)
            c.line((0, h * .62, w, h * .62), fill=(60, 10, 8), width=5); c.ellipse((w * .18, h * .12, w * .4, h * .52), fill=(196, 34, 22)); c.ellipse((w * .6, h * .12, w * .82, h * .52), fill=(196, 34, 22))
        self.draw('tail', tail)
        def fins(c, r, m, z, w, h):
            for i in range(9): y = (i + .5) * h / 9; c.rectangle((0, y - 6, w, y + 6), fill=(24, 24, 25)); z.rectangle((0, y - 6, w, y + 6), fill=20)
        self.draw('fins', fins)

        # Plates. "KK" is no Indian state, so none of these can be somebody's.
        for i, (say, taxi) in enumerate([('KK 01 AT 2048', 1), ('KK 05 KL 7321', 0), ('KK 03 AJ 1184', 0), ('KK 02 PS 5506', 0), ('KK 04 CH 9075', 0), ('KK 01 PC 3310', 1)]):
            def plate(c, r, m, z, w, h, say=say, taxi=taxi):
                c.rectangle((0, 0, w, h), fill=(224, 176, 40) if taxi else (236, 236, 230)); c.rounded_rectangle((6, 6, w - 6, h - 6), 10, outline=(24, 24, 26), width=5); c.rectangle((14, 34, 46, 100), fill=(28, 62, 140)); c.text((18, 76), 'IND', font=font(14), fill=(240, 240, 240)); c.ellipse((20, 44, 40, 64), outline=(200, 214, 240), width=3)
                f = font(54); q = c.textlength(say, font=f); c.text((52 + (w - 66 - q) / 2, 30), say, font=f, fill=(18, 18, 20)); z.text((52 + (w - 66 - q) / 2, 30), say, font=f, fill=200); r.rectangle((0, 0, w, h), fill=90)
            self.draw(f'plate{i + 1}', plate)

        def livery(c, r, m, z, w, h):
            c.rectangle((0, h * .8, w, h), fill=(150, 62, 38)); c.rectangle((0, h * .74, w, h * .78), fill=(201, 158, 64)); c.text((w * .05, h * .1), 'ABHI PARCEL', font=font(150), fill=(60, 44, 36)); c.text((w * .052, h * .55), 'kal nahi, aaj hi  ·  Nilgiri Lane', font=font(52, False), fill=(120, 74, 50))
            for i in range(3): c.polygon([(w * .84 + i * 60, h * .16), (w * .87 + i * 60, h * .16), (w * .895 + i * 60, h * .34), (w * .87 + i * 60, h * .52), (w * .84 + i * 60, h * .52), (w * .865 + i * 60, h * .34)], fill=(150, 62, 38))
        self.draw('livery', livery)
        def wit(c, r, m, z, w, h):
            f = font(104); q = c.textlength('BAS PAANCH MINUTE', font=f); c.text(((w - q) / 2 + 4, 36), 'BAS PAANCH MINUTE', font=f, fill=(94, 40, 24)); c.text(((w - q) / 2, 32), 'BAS PAANCH MINUTE', font=f, fill=(250, 244, 226))
            for x in (40, w - 110): c.polygon([(x, 96), (x + 35, 50), (x + 70, 96), (x + 35, 142)], fill=(150, 44, 32)); c.polygon([(x + 17, 96), (x + 35, 72), (x + 53, 96), (x + 35, 120)], fill=(250, 226, 150))
        self.draw('wit', wit)
        def permit(c, r, m, z, w, h):
            c.rectangle((10, 10, w - 10, h - 10), outline=(60, 80, 60), width=4); c.text((30, 26), 'CITY PERMIT', font=font(48), fill=(46, 70, 50)); c.text((30, 92), 'Seats 3 · Meter se chalega', font=font(30, False), fill=(70, 66, 60)); c.text((30, 134), 'No. KK-AT-2048', font=font(28, False), fill=(70, 66, 60))
        self.draw('permit', permit)
        def cabin(c, r, m, z, w, h):
            c.rectangle((0, 0, w, h * .16), fill=(40, 40, 41))
            for i in range(6): x = (i + .5) * w / 6; z.line((x, h * .2, x, h), fill=80, width=5); c.line((x, h * .2, x, h), fill=(44, 43, 42), width=4)
        self.draw('cabin', cabin)
        def box(c, r, m, z, w, h):
            c.rectangle((0, h * .46, w, h * .56), fill=(186, 156, 112)); c.line((w * .5, 0, w * .5, h * .46), fill=(120, 90, 58), width=4); r.rectangle((0, h * .46, w, h * .56), fill=70)
        self.draw('cardboard', box)

    # Each region bleeds outwards by copying its own edge, so that small mipmaps do not mix neighbours' colours at the seams: UVs stay 4% inside.
    def save(self, folder, quality=86):
        os.makedirs(folder, exist_ok=True)
        h = np.asarray(self.height.filter(ImageFilter.GaussianBlur(.8)), 'float32') / 255
        dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 3, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 3; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        orm = Image.merge('RGB', (Image.new('L', (SIZE, SIZE), 255), self.rough, self.metal)); out = {'colour': self.colour, 'orm': orm, 'normal': Image.fromarray(((n * .5 + .5) * 255).astype('uint8'))}
        for k, im in out.items(): im.save(f'{folder}/vehicle_sheet_{k}_v001.webp', quality=quality if k == 'colour' else 82, method=6); im.save(f'/tmp/sheet_{k}.png')
        return {k: f'{folder}/vehicle_sheet_{k}_v001.webp' for k in out}
