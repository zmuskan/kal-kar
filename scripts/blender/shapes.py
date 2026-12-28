"""Which MakeHuman targets make each named shape. The game reads the names, never a position in a list."""
import numpy as np
from mh import target as T, both as B

E = lambda n: (T('expression/units/african/' + n) + T('expression/units/asian/' + n) + T('expression/units/caucasian/' + n)) / 3
RACES = ['african', 'asian', 'caucasian']; MIX = [.22, .3, .48]
mac = lambda race, sex, age: T(f'macrodetails/{race}-{sex}-{age}')
uni = lambda sex, age, muscle='average', weight='average': T(f'macrodetails/universal-{sex}-{age}-{muscle}muscle-{weight}weight')
mean = lambda sex, age: sum(m * mac(r, sex, age) for r, m in zip(RACES, MIX))


def base(): return mean('female', 'young') + uni('female', 'young')


def shapes(P, EYE):
    """name -> offsets. A name that ends in _F or _M is used for that body only."""
    S = {}; F0, M0 = base(), mean('male', 'young') + uni('male', 'young'); S['Body_Male'] = M0 - F0
    for sex, k in (('female', 'F'), ('male', 'M')):
        a = uni(sex, 'young')
        S[f'Body_Heavy_{k}'] = uni(sex, 'young', 'average', 'max') - a; S[f'Body_Light_{k}'] = uni(sex, 'young', 'average', 'min') - a
        S[f'Body_Strong_{k}'] = uni(sex, 'young', 'max') - a; S[f'Body_Soft_{k}'] = uni(sex, 'young', 'min') - a
        S[f'Body_Old_{k}'] = mean(sex, 'old') + uni(sex, 'old') - mean(sex, 'young') - a
        for r in RACES: S[f'Face_{r.capitalize()}_{k}'] = (mac(r, sex, 'young') - mean(sex, 'young')) * np.clip((P[:, 1:2] - EYE[1] + 1.55) / .5, 0, 1)  # the head only, fading out down the neck
    for w, n in (('max', 'Tall'), ('min', 'Short')): S['Body_' + n] = T(f'macrodetails/height/female-young-averagemuscle-averageweight-{w}height')
    S['Body_Child'] = mean('female', 'child') * .5 + mean('male', 'child') * .5 + uni('female', 'child') * .5 + uni('male', 'child') * .5 - F0
    pair = lambda name, up, down: S.update({f'{name}_Up': up, f'{name}_Down': down})
    ud = lambda n, f=T, a='incr', b='decr': (f(f'{n}-{a}'), f(f'{n}-{b}'))
    def add(name, *each): pair(name, sum(k * p[0] for k, p in each), sum(k * p[1] for k, p in each))
    add('Body_Neck', (.5, ud('neck/neck-scale-horiz')), (.5, ud('neck/neck-scale-depth')))
    add('Body_Shoulders', (.6, ud('torso/measure-shoulder-dist')), (.35, ud('torso/torso-vshape')))
    add('Body_Chest', (.45, ud('torso/measure-bust-circ')), (.4, ud('torso/torso-scale-depth')))
    add('Body_Torso', (.55, ud('torso/torso-scale-vert')))
    add('Body_Waist', (.6, ud('torso/measure-waist-circ')))
    add('Body_Hips', (.55, ud('torso/measure-hips-circ')), (.35, ud('hip/hip-scale-horiz')))
    add('Body_ArmLength', (.45, ud('arms/*-upperarm-scale-vert', B)), (.45, ud('arms/*-lowerarm-scale-horiz', B)))
    add('Body_UpperArms', (.7, ud('arms/measure-upperarm-circ')))
    add('Body_Forearms', (.7, ud('arms/*-lowerarm-fat', B)), (.4, ud('arms/*-lowerarm-muscle', B)))
    add('Body_LegLength', (.5, ud('legs/upperlegs-height')), (.5, ud('legs/lowerlegs-height')))
    add('Body_Thighs', (.6, ud('legs/measure-thigh-circ')))
    add('Body_Calves', (.65, ud('legs/measure-calf-circ')))
    add('Face_Width', (.7, ud('head/head-scale-horiz')), (.35, ud('head/head-fat')))
    add('Face_Forehead', (.8, ud('forehead/forehead-scale-vert')))
    add('Face_Cheekbones', (.9, ud('cheek/*-cheek-bones', B)))
    add('Face_Cheeks', (.9, ud('cheek/*-cheek-volume', B)))
    add('Face_Jaw', (.8, ud('chin/chin-bones')), (.35, ud('chin/chin-width')))
    add('Face_Chin', (.6, ud('chin/chin-height')), (.5, ud('chin/chin-prominent')))
    add('Face_EyeSize', (.7, ud('eyes/*-eye-scale', B)))
    add('Face_EyeTilt', (.8, ud('eyes/*-eye-corner2', B, 'up', 'down')), (.35, ud('eyes/*-eye-corner1', B, 'down', 'up')))
    add('Face_EyeGap', (.7, ud('eyes/*-eye-trans', B, 'out', 'in')))
    # MakeHuman has no target that moves the eyes up and down the face, so this one is made here: a soft patch round both sockets.
    p = np.maximum(0, 1 - np.hypot((np.abs(P[:, 0]) - .32) / .62, (P[:, 1] - EYE[1]) / .42)); lift = np.zeros_like(F0); lift[:, 1] = p * p * (3 - 2 * p) * .05 * (P[:, 2] > EYE[2] - .35); pair('Face_EyeHeight', lift, -lift)
    add('Face_BrowHeight', (.8, ud('eyebrows/eyebrows-trans', T, 'up', 'down')))
    add('Face_BrowTilt', (.9, ud('eyebrows/eyebrows-angle', T, 'up', 'down')))
    add('Face_NoseBridge', (.7, ud('nose/nose-greek')), (.35, ud('nose/nose-width1')))
    add('Face_NoseWidth', (.6, ud('nose/nose-scale-horiz')), (.5, ud('nose/nose-nostrils-width')))
    add('Face_NoseLength', (.7, ud('nose/nose-scale-vert')))
    add('Face_NoseTip', (.8, ud('nose/nose-point', T, 'up', 'down')), (.3, ud('nose/nose-volume')))
    add('Face_LipFull', (.75, ud('mouth/mouth-lowerlip-volume')), (.75, ud('mouth/mouth-upperlip-volume')), (.3, ud('mouth/mouth-scale-vert')))
    add('Face_LipWidth', (.65, ud('mouth/mouth-scale-horiz')))
    add('Face_Ears', (.6, ud('ears/*-ear-scale', B)), (.4, ud('ears/*-ear-wing', B)))
    add('Face_NoseHump', (.8, ud('nose/nose-hump')))
    add('Face_EyeOpen', (.6, ud('eyes/*-eye-height2', B)), (.4, ud('eyes/*-eye-height1', B)), (.4, ud('eyes/*-eye-height3', B)))
    for n in ('oval', 'round', 'square', 'diamond', 'triangular', 'rectangular'): S['Face_' + n.capitalize()] = T('head/head-' + n)
    S['Face_Monolid'] = B('eyes/*-eye-epicanthus-in') * .9 + B('eyes/*-eye-eyefold-concave') * .8; S['Face_Hooded'] = B('eyes/*-eye-eyefold-convex') + B('eyes/*-eye-eyefold-angle-down') * .6
    S['Face_Uneven'] = T('nose/nose-trans-in') * .25 + T('mouth/mouth-trans-out') * .25 + T('eyes/l-eye-corner2-up') * .5 + T('cheek/r-cheek-volume-incr') * .5 + T('ears/l-ear-scale-incr') * .3
    # What a face does, rather than what it is.
    for s, k in (('left', 'L'), ('right', 'R')):
        S['Expr_Blink' + k] = E(f'eye-{s}-closure'); S['Expr_Squint' + k] = E(f'eye-{s}-slit'); S['Expr_Wide' + k] = E(f'eye-{s}-opened-up')
        S['Expr_BrowUp' + k] = E(f'eyebrows-{s}-up'); S['Expr_BrowDown' + k] = E(f'eyebrows-{s}-down'); S['Expr_BrowInner' + k] = E(f'eyebrows-{s}-inner-up')
    for n, t in (('Smile', 'mouth-corner-puller'), ('Frown', 'mouth-depression'), ('MouthOpen', 'mouth-open'), ('Part', 'mouth-parling'), ('Pucker', 'mouth-pursing'), ('Press', 'mouth-compression')): S['Expr_' + n] = E(t)
    return S
