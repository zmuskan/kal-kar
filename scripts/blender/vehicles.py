"""Builds the city's vehicles in Blender and exports them for the game.

    python scripts/blender/vehicles.py [auto motorcycle scooter hatchback sedan van]

Needs `pip install bpy numpy pillow` (Blender 5.3 as a module). Writes assets/blender/vehicles/*.blend and public/game/assets/vehicles/*.glb.
Sizes, seat heights and handlebars are the ones the game's riders and traffic were measured for: change them there too, or not at all.
"""
import json
import math
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix
import sheet
from pack import pack
from workshop import Model, Shell, curve, disc, rounded, skin

HERE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); OUT, SRC = f'{HERE}/public/game/assets/vehicles', f'{HERE}/assets/blender/vehicles'
rad = math.radians


def outline(n, ends, sides, count_power=5):
    """Directions round a plan view, thick at the corners and even down the sides. Returned as (sideways, lengthways) in -1..1."""
    dense = [(math.copysign(abs(math.sin(a)) ** (2 / count_power), math.sin(a)), math.copysign(abs(math.cos(a)) ** (2 / count_power), math.cos(a))) for a in np.linspace(0, math.pi / 2, 4000)]
    P = np.array(dense); d = np.hypot(*(np.diff(P, axis=0) * np.array([.42, 1])).T); turn = np.abs(np.diff(np.unwrap(np.arctan2(*np.diff(P * np.array([.42, 1]), axis=0).T)))); w = d + np.append(turn, 0) * .22; s = np.append(0, np.cumsum(w)); s /= s[-1]
    q = np.array([[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])] for t in np.linspace(0, 1, n + 1)]); q[-1] = (1, 0); q[0] = (0, 1); a = [tuple(p) for p in q]; b = [(x, -z) for x, z in a[::-1][1:]]; right = a + b; return right + [(-x, z) for x, z in right[::-1][1:-1]]


def rings(plan, levels):
    """levels: (half width, z front, z back, y as a function of z). The same directions at every level, so the surface flows upwards."""
    out = []
    for w, zf, zb, y in levels:
        c, l = (zf + zb) / 2, (zf - zb) / 2; r = []
        for x, z in plan: Z = c + z * l; r.append((x * w, y(Z) if callable(y) else y, Z))
        out.append(r)
    return out


def shrink(plan, w, zf, zb, y, crown, steps=(.82, .6, .36, .12)):
    """Closes a top: the rings draw in towards the middle and rise a little."""
    out = []
    for s in steps: d = min(w, (zf - zb) * .46) * (1 - s); out.append((w * s, zf - d, zb + d, (lambda z, s=s: (y(z) if callable(y) else y) + crown * (1 - s * s))))
    return rings(plan, out)


def alloy(m, x, y, z, r, half, side, spokes=5, dark=False):
    """A road wheel with a tyre, a barrel, spokes and a brake disc behind them. side is where the outside is."""
    rim = r * .66; m.tyre(x, y, z, r, half, rim); o = side * half
    if m.far: m.lathe([(rim, o * .8), (.001, o * .55)][::side], 'alloy', (x, y, z), 'x', 12); return
    barrel = [(rim * 1.03, o * .8), (rim * 1.0, o * .86), (rim * .95, o * .8), (rim * .9, o * .5), (rim * .88, -o * .7)]; m.lathe(barrel[::side], 'alloy', (x, y, z), 'x', 36)
    m.lathe([(rim * .7, -o * .05), (.001, -o * .05)][::side], 'disc', (x, y, z), 'x', 24, face=True); m.lathe([(rim * .9, -o * .6), (.001, -o * .6)][::side], 'gap', (x, y, z), 'x', 20)
    for i in range(spokes):
        a = i / spokes * math.tau
        with m.within(Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'X')):
            for s in ((-1, 1) if spokes < 7 else (0,)):
                w = .016 if spokes < 7 else .02; m.slab([(s * .02 - w, .03), (s * .02 + w, .03), (s * .042 + w * .9, rim * .96), (s * .042 - w * .9, rim * .96)], 'x', o * .62, .026, 'alloy' if not dark else 'steel', .006, 1)
            m.lathe([(.001, o * .84), (.006, o * .82), (.007, o * .6)][::-side], 'steel', (0, math.cos(.6) * .036, math.sin(.6) * .036), 'x', 6)
    m.lathe([(.001, o * .86), (.02, o * .85), (.026, o * .78), (.05, o * .74), (.054, o * .5)][::-side], 'alloy', (x, y, z), 'x', 20)


def spoked(m, y, z, r, half, count=18):
    """A motorcycle wheel: a laced rim, a hub, and a drum brake."""
    rim = r - half * 1.35; m.tyre(0, y, z, r, half, rim)
    if m.far: m.lathe([(rim * .98, -half * .4), (rim * .98, half * .4)], 'chrome', (0, y, z), 'x', 12); m.lathe([(rim * .98, half * .4), (rim * .98, -half * .4)], 'chrome', (0, y, z), 'x', 12); m.lathe([(.001, .05), (.06, .05), (.06, -.05), (.001, -.05)][::-1], 'cast', (0, y, z), 'x', 8); return
    m.lathe([(rim + .004, -half * .78), (rim - .004, -half * .8), (rim - .012, -half * .5), (rim - .018, 0), (rim - .012, half * .5), (rim - .004, half * .8), (rim + .004, half * .78)], 'chrome', (0, y, z), 'x', 36)
    m.lathe([(.001, -.062), (.014, -.06), (.016, -.05), (.062, -.046), (.066, -.02), (.034, -.014), (.034, .026), (.05, .03), (.05, .042), (.018, .046), (.014, .06), (.001, .062)], 'cast', (0, y, z), 'x', 20)
    for i in range(count):
        a = i / count * math.tau; s = 1 if i % 2 else -1; b = a + (.5 if i % 4 < 2 else -.5); m.tube([(s * .036, y + math.cos(b) * .048, z + math.sin(b) * .048), (s * .004, y + math.cos(a) * (rim - .012), z + math.sin(a) * (rim - .012))], .0024, 'chrome', 4, 1, cap=False)


def ring(m, x, y, z, r, t, region, axis='z', seg=24, bar=8):
    P = [(r + math.cos(a) * t, math.sin(a) * t) for a in [i / bar * math.tau for i in range(bar + 1)]]; m.lathe(P, region, (x, y, z), axis, seg, smooth=60)


def lamp(m, x, y, z, r, mat='front:roundlamp', deep=.05, rim='chrome', way=1):
    """A round lamp: bowl, bezel, and a domed lens with the reflector drawn on it."""
    m.lathe([(r * .5, -way * deep), (r * .95, -way * deep * .5), (r * 1.08, 0), (r * 1.1, way * .008), (r, way * .012)][::way], rim, (x, y, z), 'z', 24); m.lathe([(r, way * .01), (r * .75, way * (.01 + r * .12)), (r * .4, way * (.01 + r * .18)), (.001, way * (.01 + r * .2))][::way], mat, (x, y, z), 'z', 24, face=True)


def winker(m, x, y, z, s, way=1):
    m.tube([(x, y, z), (x + s * .05, y, z)], .008, 'rubber', 6)
    with m.place(x + s * .075, y, z): m.hull([(-.026, 0, .02, .016), (-.004, 0, .03, .024), (0, 0, .031, .025)][::1], 'plastic', 12); m.hull([(0, 0, .029, .023), (.014, 0, .027, .021), (.024, 0, .012, .01)] if way > 0 else [(-.05, 0, .012, .01), (-.04, 0, .027, .021), (-.026, 0, .029, .023)], 'amber', 12)


def mirror(m, s, base, up, w=.05, h=.036):
    """A stalk and a mirror that looks backwards."""
    m.tube([base, ((base[0] + up[0]) / 2 + s * .01, (base[1] + up[1]) / 2, base[2]), up], .005, 'plastic', 6)
    with m.place(up[0], up[1], up[2], ry=-s * .16):
        m.hull([(.03, 0, w * .35, h * .35), (.02, 0, w * .85, h * .85), (0, 0, w, h), (-.006, 0, w * 1.0, h)], 'plastic', 18, power=3)
        P = rounded([(-w * .92, -h * .88), (w * .92, -h * .88), (w * .92, h * .88), (-w * .92, h * .88)], h * .5, 4); m.raw([(x, y, -.0075) for x, y in P], [tuple(range(len(P)))[::-1]], 'mirror')


def plate(m, region, x, y, z, w=.34, way=1, tilt=0):
    with m.place(x, y, z, rx=tilt, ry=0 if way > 0 else math.pi): m.box(0, 0, 0, w + .02, w / 4 + .02, .008, 'plastic', .003, 1); m.quad((-w / 2, -w / 8, .0052), (w / 2, -w / 8, .0052), (w / 2, w / 8, .0052), (-w / 2, w / 8, .0052), region)


# ———————————————————————————————— The auto ————————————————————————————————
def auto(m):
    G, Y, seg = '#3d6b47', '#d9a02c', m.seg
    # The back: a tub on two wheels, with the engine under the seat.
    plan = outline(m.seg(11, 5), 0, 0, 5.5); m.node('body')
    tub = Shell(rings(plan, [(.56, -.36, -1.14, .36), (.60, -.34, -1.19, .375), (.628, -.32, -1.225, .43), (.64, -.31, -1.24, .55), (.64, -.31, -1.24, .72), (.637, -.31, -1.235, .88), (.63, -.315, -1.22, .97), (.62, -.33, -1.205, 1.0), (.60, -.35, -1.185, 1.005), (.58, -.37, -1.165, .99), (.575, -.375, -1.16, .9)]), G, cap=(True, False))
    if not m.far:
        for s in (1, -1): tub.hole(disc(-.72, .2, .262, 28), 'x', s, to=.36, tone=G); tub.sink(tub.cut(rounded([(-1.12, .60), (-1.0, .60), (-1.0, .84), (-1.12, .84)], .015), 'x', s, 'mesh'), .008, -.006, 'plastic')
        tub.cut([(-1.3, .90), (-.2, .90), (-.2, .955), (-1.3, .955)], 'x', 1, 'paint', Y, only=[0]); tub.cut([(-1.3, .90), (-.2, .90), (-.2, .955), (-1.3, .955)], 'x', -1, 'paint', Y, only=[0]); tub.cut([(-.62, .90), (.62, .90), (.62, .955), (-.62, .955)], 'z', -1, 'paint', Y, only=[0])
        tub.shut(rounded([(-.36, .47), (.36, .47), (.36, .82), (-.36, .82)], .03), 'z', -1); tub.sink(tub.cut(rounded([(-.28, .52), (.28, .52), (.28, .66), (-.28, .66)], .012), 'z', -1, 'grille'), .008, -.008, 'plastic')
        for s in (-1, 1): tub.sink(tub.cut(rounded([(s * .43, .60), (s * .57, .60), (s * .57, .82), (s * .43, .82)][::s], .02), 'z', -1, 'rear:tail', uv=(min(s * .43, s * .57), .56, max(s * .43, s * .57), .82)), .010, .008, 'chrome')
    m.shell(tub)
    if m.far: [m.quad(*[(x, y, -1.245) for x, y in ((s * .5 + .06, .62), (s * .5 - .06, .62), (s * .5 - .06, .8), (s * .5 + .06, .8))], 'rear:tail') for s in (-1, 1)]
    if not m.far:
        for s in (-1, 1): m.box(s * .50, .70, -.33, .1, .52, .02, 'paint', .006, 1, G)
        m.box(0, .62, -.335, .92, .5, .03, 'cabin', .004, 1); m.tube([(-.5, .42, -1.27), (0, .40, -1.29), (.5, .42, -1.27)], .022, 'steel', 10); [m.tube([(s * .42, .42, -1.18), (s * .42, .415, -1.275)], .014, 'steel', 6) for s in (-1, 1)]
        m.tube([(.30, .34, -1.0), (.30, .30, -1.18), (.30, .29, -1.30)], .022, 'steel', 10, cap=True); m.hull([(-.72, .36, .10, .10), (-.8, .34, .16, .11), (-1.08, .35, .16, .12), (-1.14, .36, .1, .08)][::-1], 'cast', 16)
        for s in (-1, 1): m.tube([(s * .2, .33, -.72), (s * .46, .2, -.72)], .03, 'frame', 8); m.box(s * .40, .27, -.6, .05, .06, .42, 'frame', .012); ring(m, s * .36, .33, -.80, .03, .008, 'steel', 'y', 12, 6)
    # Seats: three behind, one in front. The tops are at 1.04, where the riders sit.
    for x, z, w, d, back in ((0, -.68, 1.1, .52, True), (0, .10, .50, .36, False)):
        m.hull([(z + d / 2, .955, w / 2 * .92, .035), (z + d * .42, .965, w / 2 * .985, .068), (z, .968, w / 2, .072), (z - d * .42, .965, w / 2 * .985, .068), (z - d / 2, .955, w / 2 * .92, .035)][::-1], 'seat', 28, power=7)
        if back:
            with m.place(0, 1.24, -1.02, rx=math.pi / 2 - .12): m.hull([(-.24, 0, w * .46, .03), (-.21, 0, w * .49, .055), (0, 0, w * .5, .062), (.2, 0, w * .49, .055), (.24, 0, w * .45, .03)], 'seat', 28, power=7)
    m.box(0, .70, .10, .30, .42, .28, 'cabin', .015); m.tube([(-.24, 1.03, -.09), (-.24, 1.24, -.13), (0, 1.27, -.14), (.24, 1.24, -.13), (.24, 1.03, -.09)], .013, 'frame', 8, 18)
    if not m.far: m.tube([(-.55, 1.22, -.36), (.55, 1.22, -.36)], .014, 'steel', 8)
    # The floor, its sills and rubber mats.
    m.slab(rounded([(-.60, -.36), (.60, -.36), (.60, .45), (.46, .86), (-.46, .86), (-.60, .45)], .06), 'y', .43, .13, 'paint', .02, 2, G); m.slab([(-.55, -.32), (.55, -.32), (.55, .42), (.42, .78), (-.42, .78), (-.55, .42)], 'y', .50, .012, 'rubber', .004)
    for s in (-1, 1): m.slab([(-.34, .488), (.44, .488), (.44, .512), (-.34, .512)], 'x', s * .592, .03, 'steel', .005)
    # The nose: a shield with a headlamp in the middle.
    np_ = outline(m.seg(10, 5), 0, 0, 3.2); y0 = .40
    nose = Shell(rings(np_, [(.36, 1.02, .52, y0), (.42, 1.08, .48, .42), (.46, 1.135, .46, .50), (.50, 1.16, .46, .62), (.525, 1.165, .46, .76), (.54, 1.13, .46, .88), (.545, 1.07, .46, .965), (.54, 1.03, .47, .995), (.51, .99, .50, 1.0), (.49, .97, .52, .985)]), G, cap=(True, False))
    nose.drop(lambda f: f.calc_center_median().z < .60)
    if not m.far:
        nose.cut([(-.8, .90), (.8, .90), (.8, .955), (-.8, .955)], 'z', 1, 'paint', Y, only=[0], lean=.02); nose.hole(rounded([(-.16, .30), (.16, .30), (.20, .50), (.12, .62), (-.12, .62), (-.20, .50)], .05), 'z', 1, to=.86, tone=G)
        for s in (-1, 1): nose.sink(nose.cut(disc(s * .37, .74, .05, 18), 'z', 1, 'amber'), .008, .006, 'chrome'); nose.shut(rounded([(s * .24, .46), (s * .42, .52), (s * .44, .64), (s * .24, .64)][::s], .03), 'z', 1)
    m.shell(nose); lamp(m, 0, .755, 1.175, .098, deep=.09)
    skin(m, [[(x * .53, y, .60 + .05 * (1 - (x) ** 2) * (y - .5)) for x in np.linspace(1, -1, 7)] for y in (.99, .8, .6, .50)], 'cabin', .012); m.box(0, 1.005, .80, .92, .03, .34, 'plastic', .012); m.box(-.30, 1.07, .70, .16, .11, .10, 'plastic', .014); m.quad((-.23, 1.035, .649), (-.37, 1.035, .649), (-.37, 1.105, .649), (-.23, 1.105, .649), 'dial')
    if not m.far: m.box(.36, 1.13, .62, .13, .19, .10, 'greypaint', .012); m.quad((.41, 1.10, .569), (.31, 1.10, .569), (.31, 1.2, .569), (.41, 1.2, .569), 'permit'); m.tube([(.36, 1.0, .64), (.36, 1.06, .63)], .012, 'steel', 6)
    plate(m, 'plate1', 0, .585 - .02, 1.176, .26, 1, -.08); plate(m, 'plate1', 0, .735, -1.250, .32, -1)
    # The windscreen, bent slightly, in a painted frame.
    ws = lambda u, v: (u * (.525 + .015 * v), 1.0 + v * .81, 1.0 - .10 * u * u - v * (.36 - .06 * u * u)); N = 9
    skin(m, [[ws(u, v) for u in np.linspace(-.95, .95, N)] for v in np.linspace(.96, .05, 5)], 'glass', .006)
    m.tube([ws(u, v) for u, v in ((-1, 0), (-1, .5), (-1, 1), (-.6, 1.01), (0, 1.02), (.6, 1.01), (1, 1), (1, .5), (1, 0))], .021, 'paint', 8, 32, Y); m.tube([ws(u, .03) for u in (-1, -.5, 0, .5, 1)], .016, 'rubber', 8)
    if not m.far:
        p, q = np.array(ws(.22, .07)), np.array(ws(-.12, .56)); m.tube([p + (0, 0, .03), (p + q) / 2 + (0, .012, .03), q + (0, 0, .018)], .005, 'plastic', 5); m.lathe([(.001, .02), (.016, .018), (.018, 0)][::-1], 'plastic', tuple(p + (0, 0, .015)), 'z', 10)
        skin(m, [[np.array(ws(u, v)) + (0, .002, .006) for u in np.linspace(-.55, .55, 7)] for v in (.985, .87)], 'wit', .002)
    # The roof: canvas over hoops, down to the tub behind the seat and rolled up at the doors.
    Z = np.linspace(-1.195, .72, 30); A = np.linspace(0, 1, 23); grid = []
    for z in Z:
        t = np.clip((z + .68) / .44, 0, 1); t = t * t * (3 - 2 * t); low = 1.0 + .745 * t; e = max(0, (z - .5) / .22); b = max(0, (-1.0 - z) / .195); top = 1.96 - .03 * abs(z + .25) ** 2 - .035 * e * e - .05 * b * b; w = .632 - .02 * e; row = []
        for a in A:
            x = 1 - 2 * a; k = abs(x); cr = .17
            if k > .72: u = (k - .72) / .28; row.append((math.copysign(w, x), low + (top - cr - low) * (1 - u), z)) if u > .0001 else row.append((math.copysign(w, x), top - cr, z))
            else: h = k / .72; ang = min(1, max(0, (h - .62) / .38)) * math.pi / 2; X = (w - cr) * min(1, h / .62) + cr * math.sin(ang); row.append((math.copysign(X, x) if k > 1e-6 else 0, top - cr + cr * math.cos(ang) + .022 * (1 - min(1, h / .62) ** 2), z))
        hoop = .006 * math.exp(-min(abs(z - q) for q in (-1.16, -.62, -.05, .5)) ** 2 / .0016) if not m.far else 0; grid.append([(x * (1 + hoop), y + hoop, zz) for x, y, zz in row])
    skin(m, grid, 'canvas', .008, Y, 55, 'cabin')
    back = [[(-(1 - 2 * a) * .625, y, -1.19 + .012 * math.sin(a * math.pi)) for a in np.linspace(0, 1, 9)] for y in (1.775, 1.4, 1.2, 1.0)]; skin(m, [[(x, y + (0 if i else .15 * (1 - (abs(x) / .625) ** 5)), z) for x, y, z in r] for i, r in enumerate(back)], 'canvas', .008, Y, 50, 'cabin')
    m.box(0, 1.64, -1.196, .52, .17, .012, 'rubber', .02); m.box(0, 1.64, -1.2005, .47, .125, .012, 'frame', .015); m.quad((.5, 1.19, -1.202), (-.5, 1.19, -1.202), (-.5, 1.315, -1.202), (.5, 1.315, -1.202), 'wit')
    for s in (-1, 1):
        m.tube([(s * .60, .99, -.35), (s * .605, 1.80, -.35)], .015, 'frame', 8); m.tube([(s * .545, .97, .70), (s * .575, 1.3, .66), (s * .59, 1.79, .585)], .016, 'frame', 8)
        if not m.far:
            m.tube([(s * .598, 1.76, .60), (s * .602, 1.755, .1), (s * .605, 1.765, -.32)], .022, 'canvas', 8, 10, Y); m.tube([(s * .602, 1.30, -.33), (s * .61, 1.32, -.1), (s * .60, 1.03, -.02), (s * .60, .52, 0)] if s < 0 else [(s * .602, 1.18, -.33), (s * .602, 1.18, -.34)], .011, 'steel', 7); mirror(m, s, (s * .555, 1.14, .74), (s * .70, 1.22, .77), .058, .078); winker(m, s * .60, .955, -1.17, s * .2, -1)
            for z in (-.95, -.62): m.tube([(s * .634, 1.03, z), (s * .641, 1.05, z)], .012, 'steel', 6)
    # The front fork turns with the handlebar.
    m.node('steer', (0, .60, .90)); m.tube([(0, .30, 1.03), (0, .50, .97), (0, .98, .78), (0, 1.06, .75)], .024, 'frame', 10); m.tube([(-.30, 1.10, .60), (-.18, 1.115, .70), (0, 1.075, .745), (.18, 1.115, .70), (.30, 1.10, .60)], .012, 'frame', 8, 16)
    for s in (-1, 1): m.tube([(s * .235, 1.106, .655), (s * .32, 1.10, .585)], .019, 'rubber', 8, 1); m.tube([(s * .2, 1.115, .72), (s * .32, 1.10, .625)], .005, 'steel', 5) if not m.far else 0
    m.tube([(.085, .30, 1.02), (.085, .24, .98), (.085, .20, .98)], .018, 'frame', 8); m.tube([(0, .32, 1.03), (.085, .30, 1.02)], .022, 'frame', 8); m.guard(.98, .2, .245, 12, 168, .085, 'paint', G)
    m.node('wheel_f', (0, .2, .98), 'steer'); cartwheel(m, 0, .2, .98, 1)
    for s, n in ((1, 'wheel_rl'), (-1, 'wheel_rr')):
        if s < 0 and m.twin(n, 'wheel_rl', (s * .52, .2, -.72)): continue
        m.node(n, (s * .52, .2, -.72)); cartwheel(m, s * .52, .2, -.72, s)


def cartwheel(m, x, y, z, s, r=.2, half=.052):
    """A small pressed-steel wheel."""
    rim = r * .62; m.tyre(x, y, z, r, half, rim, 32); o = s * half
    if m.far: m.lathe([(.001, o * .6), (rim, o * .8)][::-s], 'steel', (x, y, z), 'x', 10); return
    m.lathe([(rim * 1.05, o * .8), (rim * .97, o * .84), (rim * .9, o * .6), (rim * .72, o * .3), (rim * .52, o * .55), (rim * .36, o * .62), (rim * .32, o * .95), (rim * .2, o * 1.05), (.001, o * 1.08)][::s], 'steel', (x, y, z), 'x', 28); m.lathe([(rim * 1.05, -o * .8), (rim * .9, -o * .6), (rim * .6, -o * .3), (.001, -o * .3)][::-s], 'under', (x, y, z), 'x', 20)
    for i in range(4): a = i * math.pi / 2 + .4; m.lathe([(.001, o * .78), (.009, o * .74), (.01, o * .4)][::-s], 'chrome', (x, y + math.cos(a) * rim * .6, z + math.sin(a) * rim * .6), 'x', 6)


# ———————————————————————————————— Cars ————————————————————————————————
CARS = {
    'hatchback': dict(W=.808, front=1.93, back=-1.93, axles=(1.19, -1.23), r=.288, belt=.945, nose=.735, tail=.985, cowl=.98, roof=1.49, top=(.62, .20, -1.46), base=(.752, 1.02, -1.80), plate='plate4', spokes=5,
        win=[[(.76, 1.0), (.235, 1.375), (-.29, 1.405), (-.31, .985)], [(-.40, .985), (-.38, 1.405), (-1.02, 1.385), (-1.20, 1.28), (-1.29, 1.05), (-1.24, 1.0)]], quarter=None),
    'sedan': dict(W=.815, front=1.96, back=-2.03, axles=(1.22, -1.24), r=.29, belt=.935, nose=.72, tail=.985, cowl=.98, roof=1.455, top=(.60, .22, -.92), base=(.752, 1.04, -1.52), plate='plate5', spokes=8,
        win=[[(.78, .99), (.25, 1.345), (-.29, 1.375), (-.31, .975)], [(-.40, .975), (-.38, 1.375), (-.80, 1.355), (-1.05, 1.21), (-1.14, 1.03), (-1.10, .99)]], quarter=None),
    'van': dict(W=.755, front=1.92, back=-1.90, axles=(1.24, -1.12), r=.272, belt=.99, nose=.80, tail=.995, cowl=1.34, roof=1.84, top=(.665, 1.02, -1.80), base=(.735, 1.52, -1.885), plate='plate6', spokes=0,
        win=[[(1.30, 1.04), (.985, 1.60), (.985, 1.68), (.46, 1.70), (.44, 1.03)]], quarter=None),
}


def car(m, kind):
    c = CARS[kind]; W, F, B, r, van = c['W'], c['front'], c['back'], c['r'], kind == 'van'; seg = m.seg; plan = outline(seg(20, 8), 0, 0, 5.2 if not van else 6.5); belt, cowl = c['belt'], c['cowl']; bw, bf, bb = c['base']; tw, tf, tb = c['top']
    deck = lambda z: float(np.interp(z, [B, B + .25, bb, 0, cowl, cowl + (F - cowl) * .5, F - .1, F], [c['tail'] - .02, c['tail'], c['tail'], belt, belt, belt - (belt - c['nose']) * .34, c['nose'] + .015, c['nose'] - .02])); low = lambda z: float(np.interp(z, [B, B + .35, F - .4, F], [.30, .21, .19, .24]))
    at = lambda f: (lambda z: low(z) + (deck(z) - low(z)) * f)
    L = [(W - .09, F - .16, B + .12, at(0)), (W - .035, F - .06, B + .05, at(.035)), (W - .012, F - .022, B + .02, at(.10)), (W - .004, F - .004, B + .004, at(.22)), (W, F, B, at(.38)), (W, F - .003, B + .002, at(.52)), (W - .001, F - .014, B + .012, at(.66)), (W, F - .034, B + .026, at(.765)), (W - .006, F - .05, B + .034, at(.80)), (W - .016, F - .072, B + .042, at(.88)), (W - .028, F - .10, B + .054, at(.945)), (W - .045, F - .135, B + .075, at(.985)), (W - .075, F - .18, B + .11, at(1))]
    if m.far: L = [L[i] for i in (0, 2, 4, 7, 9, 12)]
    body = Shell(rings(plan, L) + shrink(plan, W - .075, F - .18, B + .11, at(1), .018, (.8, .55, .3, .08) if not m.far else (.5, .08)), '#ffffff')
    body.cut(rounded([(-bw + .035, bb + .05), (bw - .035, bb + .05), (bw - .035, bf - .11), (-bw + .035, bf - .11)], .24, 6), 'y', 1, 'cabin', lean=.35)
    if not m.far:
        for s in (-1, 1):
            for z in c['axles']: body.hole(disc(z, r + .005, r + .062, 32), 'x', s, to=.44, lip=.024, flare=.007)
            y0, y1 = .315, belt + .06
            if van:
                body.shut(rounded([(.42, y0), (.42, y1), (1.34, y1), (1.34, .80), (.86, y0)][::-1], .03), 'x', s); body.shut(rounded([(-.62, y0), (.385, y0), (.385, y1), (-.62, y1)], .02), 'x', s)
            else:
                body.shut(rounded([(-.345, y0), (.70, y0), (.80, .52), (.79, y1), (-.355, y1)], .03), 'x', s); body.shut(rounded([(-.375, y0), (-.80, y0), (-.99, .64), (-1.2, .80), (-1.22, y1), (-.375, y1)], .03), 'x', s)
            body.cut([(B + .5, .2), (F - .45, .2), (F - .45, .268), (B + .5, .268)], 'x', s, 'plastic', only=[0])
            for z in ((.50,) if van else (-.23, -1.08)): body.sink(body.cut(rounded([(z - .075, .795), (z + .075, .795), (z + .075, .835), (z - .075, .835)], .018), 'x', s, 'paint', uv=False), .006, -.012)
        body.shut(rounded([(B + .27, .72), (B + .40, .72), (B + .40, .85), (B + .27, .85)], .03), 'x', 1)
        if van: body.sink(body.cut(rounded([(-.475, .60), (.475, .60), (.475, .74), (-.475, .74)], .02), 'z', 1, 'grille'), .010, -.012, 'plastic')
        else:
            body.shut(rounded([(-.55, F - .20), (-.69, cowl + .03), (.69, cowl + .03), (.55, F - .20)], .10, 6), 'y', 1, lean=.25)
            body.sink(body.cut(rounded([(-.36, .575), (.36, .575), (.40, .665), (-.40, .665)], .02), 'z', 1, 'grille'), .012, -.012, 'chrome')
        body.sink(body.cut(rounded([(-.46, .285), (.46, .285), (.40, .40), (-.40, .40)], .03), 'z', 1, 'mesh', uv=(-.46, .1, .46, .56)), .010, -.016, 'plastic')
        for s in (-1, 1):
            if van: P = rounded([(.50, .60), (.68, .60), (.68, .75), (.50, .75)], .05); U = (.46, .57, .80, .78)
            else: P = rounded([(.445, .605), (.80, .635), (.80, .74), (.62, .735), (.47, .675)] if kind == 'hatchback' else [(.42, .60), (.80, .62), (.80, .70), (.60, .71), (.44, .665)], .02); U = (.43, .57, .80, .76)
            Q = [(s * x, y) for x, y in P][::s]; U = (U[0], U[1], U[2], U[3]) if s > 0 else (-U[0], U[1], -U[2], U[3]); body.sink(body.cut(Q, 'z', 1, 'front:headlamp', uv=U, lean=.03, until=F - .36), .009, -.004, 'plastic')
            body.sink(body.cut(disc(s * .60, .345, .045, 18), 'z', 1, 'front:roundlamp'), .010, -.012, 'plastic')
            T = [(.56, .66), (.80, .66), (.80, .955), (.66, .955)] if kind == 'hatchback' else [(.44, .73), (.80, .70), (.80, .89), (.46, .875)] if kind == 'sedan' else [(.55, .60), (.74, .60), (.74, .90), (.55, .90)]
            a, b = min(p[0] for p in T), max(p[0] for p in T); Q = [(s * x, y) for x, y in rounded(T, .022)][::s]; body.sink(body.cut(Q, 'z', -1, 'rear:tail', uv=(s * a, .60 if kind != 'sedan' else .68, s * b, .96 if kind != 'sedan' else .90), lean=.03, until=B + .27), .008, .005, 'plastic'); body.cut(rounded([(s * .46, .345), (s * .66, .345), (s * .66, .38), (s * .46, .38)][::s], .01), 'z', -1, 'rear:reflector')
        body.shut(rounded({'hatchback': [(-.50, .56), (.50, .56), (.545, 1.1), (-.545, 1.1)], 'sedan': [(-.40, .62), (.40, .62), (.425, 1.1), (-.425, 1.1)], 'van': [(-.53, .50), (.53, .50), (.53, 1.1), (-.53, 1.1)]}[kind], .04), 'z', -1); body.cut([(-.9, .2), (.9, .2), (.9, .33), (-.9, .33)], 'z', -1, 'plastic', only=[0])
        if kind == 'sedan': body.shut(rounded([(-.62, bb - .03), (-.62, B + .14), (.62, B + .14), (.62, bb - .03)], .06), 'y', 1, lean=.4)
    else:
        for s in (-1, 1):
            for z in c['axles']: body.hole(disc(z, r + .005, r + .062, 10), 'x', s, to=.44, lip=0)
            a, b = ((.50, .70) if van else (.45, .80)); Q = [(s * a, .60), (s * b, .62), (s * b, .74), (s * a, .69)][::s]; body.cut(Q, 'z', 1, 'front:headlamp', lean=.03, until=F - .36)
            a, b, e, g = (.55, .74, .60, .90) if van else (.44, .80, .72, .88) if kind == 'sedan' else (.62, .80, .66, .95); body.cut([(s * a, e), (s * b, e), (s * b, g), (s * a, g)][::s], 'z', -1, 'rear:red', lean=.03, until=B + .27)
        body.cut([(-.40, .58), (.40, .58), (.40, .67), (-.40, .67)], 'z', 1, 'grille'); body.cut([(-.44, .28), (.44, .28), (.40, .40), (-.40, .40)], 'z', 1, 'plastic')
    m.shell(body)
    # Everything above the waist.
    y0, y1 = belt - .03, c['roof'] - .075; mix = lambda a, b, t: a + (b - a) * t; H = []
    for t in ((0, .12, .3, .5, .7, .88, 1) if not m.far else (0, .5, 1)): q = .012 * math.sin(math.pi * t); H.append((mix(bw, tw, t ** 1.25) + q, mix(bf, tf, t) + q, mix(bb, tb, t ** 1.15) - q, mix(y0, y1, t) if t else (lambda z: min(y0, deck(z) - .04))))
    for d, h in (((.012, .028), (.035, .05), (.075, .064), (.13, .072)) if not m.far else ((.05, .055),)): H.append((tw - d, tf - d * 1.35, tb + d * 1.2, y1 + h))
    e = H[-1]; roofplan = outline(seg(18, 8), 0, 0, 7); house = Shell(rings(roofplan, H) + shrink(roofplan, e[0], e[1], e[2], e[3], .012, (.75, .4, .08) if not m.far else (.08,)), '#ffffff', cap=(False, True))
    for s in (-1, 1):
        for i, w in enumerate(c['win']): house.window(rounded(w, [.03] * len(w), 3) if not m.far else w, 'x', s, seal=.013 if not m.far else .001)
        if not van and not m.far: house.cut([(-.325, .97), (-.385, .97), (-.365, 1.42), (-.305, 1.42)], 'x', s, 'plastic', only=[0])
        if van:
            if not m.far: house.shut([(-.62, .9), (.385, .9), (.385, 1.72), (-.62, 1.72)], 'x', s, only=[0])
            house.cut([(-1.70, 1.10), (.32, 1.10), (.32, 1.60), (-1.70, 1.60)], 'x', s, 'livery', only=[0])
    wx = lambda y: mix(bw, tw, ((y - y0) / (y1 - y0)) ** 1.25); a, b = belt + .045, y1 - .012; k = .885
    house.window(rounded([(-wx(a) * k, a), (wx(a) * k, a), (wx(b) * k, b), (-wx(b) * k, b)], .05), 'z', 1, seal=.017 if not m.far else .001, lean=.2)
    a, b = (belt + .10, y1 - .035) if not van else (1.12, 1.62); k = .80; house.window(rounded([(-wx(a) * k, a), (wx(a) * k, a), (wx(b) * k, b), (-wx(b) * k, b)], .06), 'z', -1, seal=.015 if not m.far else .001, lean=.2)
    if van and not m.far: house.shut(rounded([(-.60, .9), (.60, .9), (.58, 1.74), (-.58, 1.74)], .05), 'z', -1, only=[0], lean=.2)
    m.shell(house); m.node('body')
    # Seats, a dashboard and a wheel to steer by: what you see through the glass.
    if not m.far:
        for z in (.12, -.78) if not van else (.62,):
            for x in (-.34, .34):
                with m.place(x, belt + .09, z - .18, rx=math.pi / 2 - .18): m.hull([(-.12, 0, .20, .05), (.06, 0, .21, .055), (.17, 0, .17, .05), (.2, 0, .1, .02)], 'seat', 16, power=4)
                m.hull([(z - .27, belt + .29, .10, .03), (z - .25, belt + .30, .125, .055), (z - .21, belt + .30, .125, .055), (z - .19, belt + .29, .10, .03)], 'seat', 14, power=3.5); [m.tube([(x + q, belt + .19, z - .21), (x + q, belt + .28, z - .23)], .005, 'steel', 5) for q in (-.05, .05)]
        d = cowl - .16; m.hull([(d - .22, belt + .015, .60, .03), (d - .16, belt + .03, .62, .045), (d + .1, belt + .01, .62, .03)], 'plastic', 16, power=5)
        with m.place(-.34, belt + .06, d - .34, rx=-.42): ring(m, 0, 0, 0, .165, .012, 'plastic'); m.lathe([(.001, -.02), (.05, -.012), (.055, .01), (.001, .012)][::-1], 'plastic', (0, 0, 0), 'z', 14); [m.box(q * .08, -abs(q - 0) * .0, 0, .13, .025, .012, 'plastic', .004) for q in (-1, 1)]
        for x in (-.10, .42): m.tube([(x, belt + .035, bf - .02), (x - .24, belt + .075, bf - .085), (x - .46, belt + .06, bf - .06)], .006, 'plastic', 5, 8)
    # Fittings.
    for s in (-1, 1):
        z = c['win'][0][0][0] - .05
        m.casts = False
        with m.place(s * (bw + .055), belt + .085, z + .02): m.hull([(-.05, 0, .07, .052), (-.035, 0, .08, .062), (.03, 0, .072, .055), (.07, -.004, .03, .025)], 'paint', 18, power=3.4); P = rounded([(-.068, -.05), (.068, -.05), (.068, .05), (-.068, .05)], .03, 4); m.raw([(x, y, -.0515) for x, y in P], [tuple(range(len(P)))[::-1]], 'mirror')
        m.tube([(s * (bw - .03), belt + .035, z + .01), (s * (bw + .03), belt + .055, z + .02)], .016, 'plastic', 8)
        m.casts = True
        if not m.far:
            for z in ((.50,) if van else (-.23, -1.08)): m.tube([(s * (W + .000), .815, z - .07), (s * (W + .022), .817, z - .045), (s * (W + .022), .817, z + .045), (s * (W + .000), .815, z + .07)], .0085, 'paint' if not van else 'plastic', 8, 10)
            m.box(s * (W + .001), .56, -.13, .012, .035, 1.42, 'plastic' if van else 'paint', .005) if not van else m.tube([(s * (W + .003), .86, -1.55), (s * (W + .003), .86, -.63)], .008, 'steel', 6)
    py = .475 if not van else .47; plate(m, c['plate'], 0, py, F + .004, .40); plate(m, c['plate'], 0, .72 if kind != 'sedan' else .70, B - .004 if kind != 'hatchback' else B - .006, .40, -1)
    if not m.far:
        m.box(0, .795 if kind != 'sedan' else .775, B - .004, .46, .022, .024, 'chrome' if not van else 'plastic', .006); m.tube([(.35, .24, B + .3), (.35, .235, B + .06), (.35, .23, B - .015)], .024, 'steel', 12)
        if not van: m.lathe([(.001, .010), (.034, .008), (.040, 0)][::-1], 'chrome', (0, .625, F - .012), 'z', 20); m.tube([(0, y1 + .07, tb + .28), (0, y1 + .16, tb + .06)], .004, 'plastic', 5)
        if kind == 'hatchback': m.slab(rounded([(-.53, tb + .10), (.53, tb + .10), (.50, tb - .075), (-.50, tb - .075)], .05), 'y', y1 + .050, .022, 'paint', .009); m.box(0, y1 + .036, tb - .062, .22, .014, .014, 'rear:red', .004); m.tube([(0, belt + .09, bb - .015), (.16, belt + .15, bb + .012), (.30, belt + .16, bb + .018)], .006, 'plastic', 5)
        if kind == 'sedan': m.box(0, belt + .125, bb + .10, .24, .016, .03, 'rear:red', .004)
    if van:
        R = y1 + .10; z = np.linspace(-1.5, .7, 5)
        for s in (-1, 1): m.tube([(s * .56, R + .04, -1.6), (s * .56, R + .04, .8)], .013, 'steel', 7); [m.tube([(s * .56, R + .04, q), (s * .60, R - .05, q)], .011, 'steel', 6) for q in (z if not m.far else ())]
        for q in z: m.tube([(-.56, R + .04, q), (.56, R + .04, q)], .010, 'steel', 6)
        for x, h, q, w, l, t in ((-.22, .28, -.95, .52, .62, .05), (.30, .20, -1.05, .38, .44, -.08), (.05, .22, -.25, .70, .46, .03), (-.18, .16, -.98, .36, .4, .3)):
            up = R + .055 + h / 2 + (.28 if t > .2 else 0); m.box(x, up, q, w, h, l, 'cardboard', .008, 1, turn=Matrix.Rotation(t, 4, 'Y'))
        if not m.far:
            for q in (-.95, -.25): m.tube([(-.57, R + .04, q), (-.50, R + .36, q), (0, R + (.52 if q < -.5 else .30), q), (.50, R + (.27 if q < -.5 else .28), q), (.57, R + .04, q)], .007, 'canvas', 5, 16)
    for z, a in zip(c['axles'], 'fr'):
        for s, b in ((1, 'l'), (-1, 'r')):
            x = s * (W - .098)
            if a + b != 'fl' and m.twin(f'wheel_{a}{b}', 'wheel_fl', (x, r, z), turned=s < 0): continue
            m.node(f'wheel_{a}{b}', (x, r, z)); alloy(m, x, r, z, r, .088, s, c['spokes']) if c['spokes'] else cartwheel(m, x, r, z, s, r, .082)
    m.node('body')


# ———————————————————————————————— Two wheels ————————————————————————————————
def scooter(m):
    m.node('body'); C = 'paint'; hull = Matrix()
    # The back body, one smooth shell: the seat sits on it and the wheel hides under it.
    st = [(.075, .47, .075, .13), (.05, .49, .10, .19), (-.06, .525, .145, .205), (-.22, .55, .178, .195), (-.42, .575, .190, .170), (-.60, .610, .168, .128), (-.74, .650, .115, .075), (-.815, .672, .055, .036)]; n = m.seg(28, 10); R = []
    for z, y, w, h in curve(st, m.seg(24, 7)): R.append([(math.copysign(abs(math.cos(a)) ** .8, math.cos(a)) * w, y + math.copysign(abs(math.sin(a)) ** .85, math.sin(a)) * h, z) for a in [i / n * math.tau for i in range(n)]])
    b = Shell(R)
    if not m.far:
        for s in (-1, 1):
            b.shut(rounded([(-.02, .42), (-.30, .44), (-.62, .55), (-.68, .66), (-.02, .66)], .04), 'x', s); b.cut([(-.10, .585), (-.62, .625), (-.62, .637), (-.10, .600)], 'x', s, 'chrome'); b.sink(b.cut(rounded([(-.32, .47), (-.20, .465), (-.20, .55), (-.32, .55)], .02), 'x', s, 'mesh'), .006, -.006, 'plastic')
        b.sink(b.cut(rounded([(-.085, .625), (.085, .625), (.105, .70), (-.105, .70)], .02), 'z', -1, 'rear:tail', lean=.08), .007, .004, 'chrome')
    m.shell(b)
    if m.far: m.quad((.06, .63, -.80), (-.06, .63, -.80), (-.06, .70, -.80), (.06, .70, -.80), 'rear:red')
    m.hull([(.06, .735, .075, .02), (.03, .755, .125, .042), (-.12, .758, .148, .050), (-.34, .762, .152, .050), (-.56, .775, .132, .046), (-.70, .782, .10, .034), (-.74, .775, .06, .015)][::-1], 'seat', 24, power=3.4)
    if not m.far: m.tube([(.15, .69, -.50), (.165, .745, -.66), (.11, .775, -.83), (0, .782, -.865), (-.11, .775, -.83), (-.165, .745, -.66), (-.15, .69, -.50)], .0115, 'chrome', 8, 26)
    # Floorboard and leg shield.
    m.slab(rounded([(-.185, .02), (.185, .02), (.215, .42), (-.215, .42)], .04), 'y', .283, .05, C, .014); m.slab(rounded([(-.165, .04), (.165, .04), (.19, .40), (-.19, .40)], .03), 'y', .309, .010, 'rubber', .003)
    if not m.far: [m.box(x, .3155, .22, .012, .005, .30, 'rubber', .002, 1) for x in np.linspace(-.14, .14, 7)]
    grid = [[(math.sin(u * 1.15) / math.sin(1.15) * w, y, z - (1 - math.cos(u * 1.15)) * .13 + .01) for u in np.linspace(1, -1, 13)] for y, z, w in curve([(.965, .455, .155), (.90, .482, .200), (.78, .505, .222), (.62, .510, .222), (.46, .490, .216), (.34, .455, .205), (.28, .42, .195)], 12)]
    skin(m, grid, C, .022, inside='plastic')
    if not m.far: m.tube([(0, .60, .525), (0, .78, .525), (0, .90, .505)], .012, 'chrome', 8, squash=.6); m.box(0, .72, .445, .20, .22, .06, 'plastic', .02); m.tube([(0, .80, .41), (0, .775, .385), (0, .75, .40)], .006, 'chrome', 6); m.quad((-.07, .885, .517), (.07, .885, .517), (.065, .92, .508), (-.065, .92, .508), 'chrome')
    # Engine, belt case, silencer and stand.
    m.slab(rounded([(-.60, .16), (-.60, .33), (-.38, .36), (-.02, .33), (.0, .22), (-.1, .17)][::-1], .06), 'x', .13, .075, 'cast', .016); m.slab(rounded([(-.52, .20), (-.52, .30), (-.12, .295), (-.1, .22)][::-1], .035), 'x', .170, .02, 'steel', .006); m.hull([(-.42, .30, .10, .08), (-.2, .32, .12, .10), (-.05, .30, .09, .07)], 'cast', 12)
    m.tube([(-.05, .26, -.02), (-.13, .20, -.10), (-.165, .205, -.25)], .017, 'steel', 8);
    with m.place(-.175, 0, 0): m.hull([(-.72, .265, .022, .026), (-.68, .260, .044, .050), (-.30, .215, .042, .048), (-.24, .206, .02, .022)], 'steel', 16); m.box(-.046, .245, -.48, .012, .055, .26, 'plastic', .005, turn=Matrix.Rotation(.12, 4, 'X')) if not m.far else 0
    m.tube([(.10, .30, -.50), (.13, .24, -.52)], .02, 'cast', 8); m.tube([(.115, .52, -.44), (.115, .26, -.53)], .024, 'steel', 8); m.guard(-.52, .24, .285, 95, 200, .065, 'plastic', rows=12)
    if not m.far:
        ring(m, .115, .39, -.485, .028, .007, 'chrome', 'y', 14, 6); m.tube([(.10, .17, -.10), (.12, .20, .06), (.19, .235, .08)], .009, 'chrome', 6); plate(m, 'plate2', 0, .53, -.822, .20, -1, .1); m.tube([(0, .60, -.78), (0, .50, -.82)], .008, 'plastic', 5)
        for s in (-1, 1): winker(m, s * .085, .665, -.77, s * .55, -1)
    m.node('stand', (0, .22, -.12)); m.tube([(-.07, .21, -.14), (-.11, .10, -.15), (-.15, .012, -.17), (-.19, .010, -.17)], .011, 'frame', 6); m.tube([(.07, .21, -.14), (.11, .10, -.15), (.15, .012, -.17), (.19, .010, -.17)], .011, 'frame', 6)
    # What turns with the bars.
    m.node('steer', (0, .80, .50)); m.tube([(0, .97, .455), (0, .60, .56), (0, .50, .59)], .022, 'frame', 8)
    m.hull([(.33, 1.035, .06, .025), (.35, 1.03, .12, .045), (.42, 1.005, .165, .062), (.49, .975, .150, .070), (.545, .945, .110, .070), (.585, .925, .080, .062)], C, 22, power=2.6); lamp(m, 0, .925, .578, .066, deep=.04)
    m.tube([(-.335, 1.045, .375), (-.22, 1.045, .415), (-.1, 1.025, .43), (.1, 1.025, .43), (.22, 1.045, .415), (.335, 1.045, .375)], .011, 'frame', 8, 16)
    for s in (-1, 1): m.tube([(s * .225, 1.045, .413), (s * .345, 1.045, .371)], .0185, 'rubber', 10, 1); mirror(m, s, (s * .20, 1.05, .43), (s * .315, 1.235, .42), .058, .04)
    if not m.far:
        m.tube([(-.20, 1.048, .435), (-.33, 1.042, .425)], .005, 'chrome', 5); m.tube([(.20, 1.048, .435), (.33, 1.042, .425)], .005, 'chrome', 5); [winker(m, s * .11, .975, .52, s * .3, 1) for s in (-1, 1)]
        with m.place(0, 1.062, .385, rx=-1.05): m.lathe([(.055, 0), (.055, .012), (.048, .014), (.001, .014)][::1], 'dial', (0, 0, 0), 'z', 24, face=True)
    for s in (-1, 1): m.tube([(s * .035, .52, .585), (s * .062, .46, .60), (s * .064, .26, .625), (s * .06, .24, .66)], .014, 'steel', 8)
    m.guard(.66, .24, .278, 12, 172, .070, C, rows=22, seg=8, crown=.03, lip=.055)
    for nme, z in (('wheel_f', .66), ('wheel_r', -.52)): m.node(nme, (0, .24, z), 'steer' if nme[-1] == 'f' else 'body'); cartwheel(m, 0, .24, z, 1, .24, .046); m.lathe([(rr, xx) for rr, xx in ((.001, -.045), (.05, -.043), (.095, -.030), (.10, -.02))], 'steel', (0, .24, z), 'x', 24) if not m.far else 0


def motorcycle(m):
    m.node('body'); C = 'paint'; n = m.seg(28, 10)
    st = [(-.13, .845, .055, .045), (-.10, .86, .085, .070), (0, .885, .112, .088), (.14, .905, .138, .098), (.27, .905, .142, .098), (.36, .890, .115, .085), (.405, .875, .065, .055)]; R = [[(math.copysign(abs(math.cos(a)) ** .85, math.cos(a)) * w, y + math.copysign(abs(math.sin(a)) ** .85, math.sin(a)) * h, z) for a in [i / n * math.tau for i in range(n)]] for z, y, w, h in curve(st, m.seg(22, 7))]
    t = Shell(R)
    if not m.far:
        for s in (-1, 1): t.sink(t.cut(rounded([(-.03, .80), (.17, .815), (.17, .90), (.02, .90)], .035), 'x', s, 'rubber'), .006, .004, 'rubber'); t.sink(t.cut(rounded([(.20, .875), (.33, .87), (.33, .915), (.20, .92)], .018), 'x', s, 'chrome'), .005, .003, 'chrome')
    m.shell(t)
    if not m.far: m.lathe([(.040, 0), (.040, .012), (.034, .018), (.001, .020)], 'chrome', (0, .998, .20), 'y', 20)
    m.hull([(-.08, .835, .085, .022), (-.12, .845, .115, .042), (-.24, .845, .128, .046), (-.42, .858, .128, .046), (-.62, .876, .118, .042), (-.78, .888, .095, .032), (-.82, .885, .06, .014)], 'seat', 24, power=3.4)
    # Frame: a backbone, a cradle and a rear loop.
    F = 'frame'; m.tube([(0, .93, .46), (0, .82, .30), (0, .78, -.02), (0, .76, -.24)], .022, F, 8); m.tube([(0, .90, .47), (0, .62, .37), (0, .33, .28), (0, .24, .20)], .020, F, 8)
    for s in (-1, 1): m.tube([(s * .03, .24, .20), (s * .08, .225, .05), (s * .09, .25, -.16), (s * .085, .36, -.24), (s * .08, .60, -.27), (s * .07, .76, -.25)], .014, F, 7, 18); m.tube([(s * .06, .78, -.10), (s * .09, .79, -.35), (s * .10, .815, -.62), (s * .07, .84, -.80)], .013, F, 7); m.tube([(s * .085, .36, -.20), (s * .095, .325, -.42), (s * .10, .31, -.62)], .017, F, 8); m.tube([(s * .085, .52, -.26), (s * .095, .79, -.48)], .011, F, 6)
    # Side panels and the box under the seat.
    for s in (-1, 1): m.slab(rounded([(-.10, .56), (-.36, .60), (-.40, .73), (-.08, .75)][::-1], .035), 'x', s * .105, .035, C, .012); m.quad(*[(s * .1235, y, z) for z, y in ((-.15, .64), (-.33, .655), (-.33, .69), (-.15, .675))][::-s], 'chrome') if not m.far else 0
    m.box(0, .66, -.24, .17, .16, .26, 'plastic', .02)
    # Engine: crankcase, finned barrel and head, leaning slightly forward.
    m.hull([(-.20, .36, .085, .075), (-.14, .36, .115, .105), (.04, .345, .125, .105), (.17, .34, .110, .085), (.22, .34, .07, .05)], 'cast', 20, power=3)
    for s in (-1, 1): m.lathe([(.001, .152), (.045, .150), (.082, .138), (.092, .118), (.092, .06)][::-1] if s > 0 else [(.001, -.152), (.045, -.150), (.082, -.138), (.092, -.118), (.092, -.06)], 'steel', (0, .35, .055), 'x', 26); m.lathe([(.001, .140), (.055, .134), (.066, .118), (.066, .06)][::-1] if s > 0 else [(.001, -.140), (.055, -.134), (.066, -.118), (.066, -.06)], 'cast', (0, .37, -.115), 'x', 20)
    with m.place(0, .44, .10, rx=.16):
        m.box(0, .10, 0, .12, .22, .13, 'fins' if m.far else 'cast', .012)
        if not m.far: [m.box(0, .035 + i * .024, 0, .178 if i < 7 else .16, .007, .185 if i < 7 else .16, 'alloy', .003, 1) for i in range(9)]
        m.box(0, .255, 0, .13, .055, .14, 'steel', .02)
        if not m.far: m.tube([(.075, .16, .02), (.115, .17, .05), (.11, .30, .02), (.06, .42, -.04)], .005, 'rubber', 5)
    m.tube([(0, .60, .03), (0, .62, -.06), (0, .63, -.13)], .026, 'rubber', 10); m.hull([(-.10, .575, .032, .035), (-.02, .575, .034, .04)], 'cast', 12)
    # Exhaust on the right, chain on the left.
    m.tube([(-.06, .56, .19), (-.095, .53, .28), (-.125, .38, .29), (-.135, .25, .20), (-.145, .225, .02), (-.150, .24, -.20)], .019, 'chrome', 12, 30)
    with m.place(-.155, 0, 0): m.hull([(-.90, .345, .026, .026), (-.88, .342, .036, .036), (-.80, .332, .044, .044), (-.45, .280, .044, .044), (-.24, .248, .028, .028), (-.18, .24, .019, .019)], 'chrome', 18); m.lathe([(.020, 0), (.001, .002)][::-1], 'gap', (0, .345, -.902), 'z', 12) if not m.far else 0
    m.slab(rounded([(-.02, .30), (-.02, .42), (-.62, .375), (-.67, .31), (-.62, .25)], .03), 'x', .118, .028, 'plastic', .008)
    for s in (-1, 1):
        m.tube([(s * .125, .315, -.62), (s * .115, .56, -.52), (s * .105, .80, -.44)], .012, 'chrome', 8, 4)
        if not m.far: P = [(s * (.121 - .009 * q / 7) + math.cos(q * math.tau * 1.0) * .022, .40 + q * .046, -.585 + q * .0185 + math.sin(q * math.tau) * .022) for q in np.linspace(0, 7, 57)]; m.tube(P, .0052, 'chrome', 5, 84, cap=False)
        else: m.tube([(s * .122, .40, -.585), (s * .108, .72, -.455)], .024, 'steel', 6)
        m.tube([(s * .08, .28, .05), (s * .16, .275, .05), (s * .255, .28, .05)], .009, F, 6); m.tube([(s * .19, .283, .05), (s * .262, .287, .05)], .017, 'rubber', 8, 1)
        if not m.far: m.tube([(s * .10, .36, -.36), (s * .17, .38, -.36), (s * .22, .385, -.36)], .013, 'rubber', 7); m.tube([(s * .15, .285, .06), (s * .165, .30, .14), (s * .15, .30, .20), (s * .18, .30, .20)], .006, 'chrome', 6); winker(m, s * .07, .79, -.80, s * .7, -1)
    # The tail.
    m.guard(-.62, .31, .36, 60, 178, .072, C, rows=22, seg=8, crown=.024, lip=.03); m.tube([(.10, .82, -.56), (.115, .90, -.72), (.07, .93, -.90), (-.07, .93, -.90), (-.115, .90, -.72), (-.10, .82, -.56)], .011, 'chrome', 8, 24)
    with m.place(0, .765, -.90): m.hull([(-.035, 0, .045, .024), (-.02, 0, .06, .034), (.02, 0, .062, .036), (.06, .02, .03, .02)], 'plastic', 14, power=4); m.box(0, 0, -.034, .10, .05, .02, 'rear:red', .008)
    plate(m, 'plate3', 0, .645, -.962, .20, -1, .16); m.tube([(0, .83, -.79), (0, .81, -.86), (0, .78, -.90), (0, .64, -.95)], .016, 'plastic', 8)
    m.node('stand', (.09, .25, -.02)); m.tube([(.09, .25, -.02), (.17, .12, -.05), (.245, .012, -.09)], .011, F, 7); m.box(.25, .009, -.09, .05, .014, .04, F, .004)
    # Front end.
    m.node('steer', (0, .80, .56))
    for s in (-1, 1):
        m.tube([(s * .098, .99, .485), (s * .098, .66, .628)], .019, 'chrome', 10, 1); m.tube([(s * .098, .70, .610), (s * .098, .315, .775)], .027, 'steel', 12, 1); m.tube([(s * .098, .315, .775), (s * .06, .31, .78)], .014, 'steel', 7)
        if not m.far: m.tube([(s * .098, .86, .541), (s * .098, .72, .602)], .031, 'rubber', 12, 9)
    m.box(0, .965, .495, .25, .032, .075, 'steel', .012, turn=Matrix.Rotation(-.4, 4, 'X')); m.box(0, .80, .565, .25, .034, .075, F, .012, turn=Matrix.Rotation(-.4, 4, 'X'))
    m.hull([(.45, .925, .03, .03), (.47, .925, .062, .062), (.52, .925, .092, .092), (.575, .925, .102, .102), (.592, .925, .104, .104)], 'frame', 26, power=2); lamp(m, 0, .925, .592, .096, deep=.02)
    m.tube([(-.40, 1.075, .30), (-.26, 1.112, .375), (-.13, 1.105, .455), (-.05, 1.03, .485), (.05, 1.03, .485), (.13, 1.105, .455), (.26, 1.112, .375), (.40, 1.075, .30)], .0115, 'chrome', 10, 34)
    for s in (-1, 1): m.tube([(s * .285, 1.107, .361), (s * .41, 1.071, .295)], .0185, 'rubber', 10, 1); mirror(m, s, (s * .25, 1.115, .385), (s * .33, 1.30, .40), .060, .042)
    if not m.far:
        for s in (-1, 1): m.tube([(s * .26, 1.108, .40), (s * .33, 1.095, .385), (s * .40, 1.07, .34)], .005, 'chrome', 6); m.box(s * .268, 1.11, .375, .035, .035, .04, 'plastic', .01); winker(m, s * .105, .87, .56, s * .8, 1); m.tube([(s * .24, 1.10, .40), (s * .15, 1.0, .55), (s * .05, .90, .55)], .0045, 'rubber', 5)
        for x in (-.052, .052):
            with m.place(x, 1.035, .515, rx=-1.0): m.lathe([(.001, -.04), (.034, -.034), (.043, 0), (.043, .012), (.038, .014)], 'chrome', (0, 0, 0), 'z', 20); m.lathe([(.040, .012), (.001, .0125)], 'dial', (0, 0, 0), 'z', 20, face=True)
        for s in (-1, 1): m.tube([(s * .06, .31, .78), (s * .068, .46, .85), (s * .055, .67, .80)], .006, 'chrome', 5)
    m.guard(.78, .31, .345, 38, 178, .062, C, rows=24, seg=8, crown=.022, lip=.028)
    m.node('wheel_f', (0, .31, .78), 'steer'); spoked(m, .31, .78, .31, .044); m.node('wheel_r', (0, .31, -.62)); spoked(m, .31, -.62, .31, .050); m.lathe([(.055, .066), (.085, .068), (.085, .074), (.055, .074), (.055, .066)], 'steel', (0, .31, -.62), 'x', 28) if not m.far else 0


BUILD = {'auto': auto, 'motorcycle': motorcycle, 'scooter': scooter, 'hatchback': lambda m: car(m, 'hatchback'), 'sedan': lambda m: car(m, 'sedan'), 'van': lambda m: car(m, 'van')}


def surfaces(files):
    """Five materials for everything on the road. Paint is white here and coloured by the game; the rest reads the shared sheet."""
    im = {k: bpy.data.images.load(p) for k, p in files.items()}; im['orm'].colorspace_settings.name = im['normal'].colorspace_settings.name = 'Non-Color'; out = {}
    for name in ('paint', 'sheet', 'glass', 'front', 'rear'):
        mat = bpy.data.materials.new(name); mat.use_nodes = True; t = mat.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); mat.use_backface_culling = True; col = t.nodes.new('ShaderNodeVertexColor'); col.layer_name = 'Shade'; out[name] = mat
        if name == 'paint': p.inputs['Roughness'].default_value = .34; p.inputs['Metallic'].default_value = .12; p.inputs['Coat Weight'].default_value = .8; p.inputs['Coat Roughness'].default_value = .08; t.links.new(col.outputs['Color'], p.inputs['Base Color'])
        elif name == 'glass': p.inputs['Base Color'].default_value = (.018, .024, .026, 1); p.inputs['Roughness'].default_value = .05; p.inputs['Metallic'].default_value = 0; p.inputs['Alpha'].default_value = .72; mat.surface_render_method = 'BLENDED'
        else:
            tex = {k: t.nodes.new('ShaderNodeTexImage') for k in im}; [setattr(n, 'image', im[k]) for k, n in tex.items()]; mix = t.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1; t.links.new(tex['colour'].outputs['Color'], mix.inputs[6]); t.links.new(col.outputs['Color'], mix.inputs[7]); t.links.new(mix.outputs[2], p.inputs['Base Color'])
            s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(tex['orm'].outputs['Color'], s.inputs[0]); t.links.new(s.outputs[1], p.inputs['Roughness']); t.links.new(s.outputs[2], p.inputs['Metallic']); nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(tex['normal'].outputs['Color'], nm.inputs['Color']); t.links.new(nm.outputs[0], p.inputs['Normal'])
            if name != 'sheet': t.links.new(tex['colour'].outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1
    return out


def main(which):
    s = sheet.Sheet(); s.paint(); files = s.save(OUT); report = {}; os.makedirs(SRC, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    for name in which:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); mats = surfaces(files); m = Model(f'vehicle_{name}'); BUILD[name](m); m.far = True; m.at = 'far'; BUILD[name](m); m.shade(dirt=.22 if name != 'sedan' else .12)
        P = np.vstack([p for n, f in m.nodes.items() if n != 'far' for p, *_ in f]); lo, hi = P.min(0), P.max(0); root, tris = m.finish(sheet.REGION, sheet.SIZE, mats, bpy.context.scene.collection)
        for o in bpy.data.objects: o.select_set(True)
        glb = f'{OUT}/vehicle_{name}_01_v001.glb'; bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='NAME', export_vertex_color_name='Shade', export_image_format='AUTO', export_animations=False, export_extras=False)
        info = pack(glb, {'colour': 'vehicle_sheet_colour_v001.webp', 'orm': 'vehicle_sheet_orm_v001.webp', 'normal': 'vehicle_sheet_normal_v001.webp'})
        for i in bpy.data.images: i.filepath = bpy.path.relpath(i.filepath, start=SRC) if i.filepath else i.filepath
        bpy.context.scene.unit_settings.system = 'METRIC'; bpy.ops.wm.save_as_mainfile(filepath=f'{SRC}/vehicle_{name}_01_v001.blend', compress=True)
        report[name] = {**info, 'near': sum(v for k, v in tris.items() if k != 'far'), 'far': tris['far'], 'size': [round(float(v), 3) for v in hi - lo], 'from': [round(float(v), 3) for v in lo], 'nodes': [k for k in tris if k != 'far']}; print(name, json.dumps(report[name]), f'{time.time() - t:.1f}s', flush=True)
    return report


def manifest(report):
    """What the game can load, with its size and budget. Tests compare this with the files."""
    path = f'{HERE}/public/game/assets/manifest.json'; all_ = json.load(open(path)) if os.path.exists(path) else {'assets': []}; keep = {a['id']: a for a in all_['assets']}
    for name, r in report.items(): keep[f'vehicle_{name}_01'] = {'id': f'vehicle_{name}_01', 'path': f'vehicles/vehicle_{name}_01_v001.glb', 'type': 'vehicle', 'version': 1, 'license': 'project', 'author': 'Kal Kar', 'source': 'scripts/blender/vehicles.py', 'blend': f'assets/blender/vehicles/vehicle_{name}_01_v001.blend', 'bytes': r['bytes'], 'triangles': {'near': r['near'], 'far': r['far']}, 'size': r['size'], 'materials': sorted(r['materials']), 'nodes': r['nodes'], 'lods': ['near', 'far'], 'rig': None, 'animations': [], 'morphTargets': [], 'dependencies': [f'vehicles/vehicle_sheet_{k}_v001.webp' for k in ('colour', 'orm', 'normal')]}
    with open(path, 'w') as f: json.dump({'unit': 'metre', 'forward': '+z', 'assets': [keep[k] for k in sorted(keep)]}, f, indent=1); f.write('\n')


if __name__ == '__main__': manifest(main([a for a in sys.argv[1:] if a in BUILD] or list(BUILD)))
