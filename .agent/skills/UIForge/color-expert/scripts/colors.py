"""Opaque sRGB, D65 OKLab and deterministic UI token generation."""
import math
import re


def linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def rgb(color):
    if not isinstance(color, str) or not re.fullmatch('#[a-fA-F0-9]{6}', color):
        raise ValueError(f'Expected opaque sRGB #RRGGBB, got {color!r}')
    return tuple(linear(channel / 255) for channel in bytes.fromhex(color[1:]))


def encode(channels):
    def byte(c):
        c = min(1, max(0, c))
        return round(255 * (12.92*c if c <= .0031308 else 1.055*c**(1/2.4)-.055))
    return '#' + bytes(map(byte, channels)).hex()


def multiply(matrix, vector):
    return tuple(sum(x*y for x, y in zip(row, vector)) for row in matrix)


def lab(color):
    l, m, s = multiply(((.4122214708,.5363325363,.0514459929),
                        (.2119034982,.6806995451,.1073969566),
                        (.0883024619,.2817188376,.6299787005)), rgb(color))
    l, m, s = l**(1/3), m**(1/3), s**(1/3)
    return (.2104542553*l+.793617785*m-.0040720468*s,
            1.9779984951*l-2.428592205*m+.4505937099*s,
            .0259040371*l+.7827717662*m-.808675766*s)


def gamut(light, chroma, hue):
    """Map OKLCH (radians) to sRGB by reducing chroma along a fixed ray."""
    if not 0 <= light <= 1 or not 0 <= chroma <= 1 or not math.isfinite(hue):
        raise ValueError('Invalid OKLCH coordinates')
    low, high = 0, chroma
    best = (light**3,)*3
    for step in range(22):
        c = high if step == 0 else (low+high)/2
        a, b = c*math.cos(hue), c*math.sin(hue)
        l = (light+.3963377774*a+.2158037573*b)**3
        m = (light-.1055613458*a-.0638541728*b)**3
        s = (light-.0894841775*a-1.291485548*b)**3
        channels = (4.0767416621*l-3.3077115913*m+.2309699292*s,
                    -1.2684380046*l+2.6097574011*m-.3413193965*s,
                    -.0041960863*l-.7034186147*m+1.707614701*s)
        if min(channels) >= -1e-7 and max(channels) <= 1.0000001:
            best, low = channels, c
            if step == 0:
                break
        else:
            high = c
    return encode(best)


def contrast(a, b):
    def luminance(color):
        r, g, blue = rgb(color)
        return .2126*r + .7152*g + .0722*blue
    lo, hi = sorted((luminance(a), luminance(b)))
    return (hi+.05)/(lo+.05)


# Machado, Oliveira & Fernandes (2009), severity 1.0, linear sRGB.
MATRICES = {
    'protan': ((.152286,1.052583,-.204868),(.114503,.786281,.099216),
               (-.003882,-.048116,1.051998)),
    'deutan': ((.367322,.860646,-.227968),(.280085,.672501,.047413),
               (-.011820,.042940,.968881)),
    'tritan': ((1.255528,-.076749,-.178779),(-.078411,.930809,.147602),
               (.004733,.691367,.303900)),
}


def simulate(color, mode):
    return encode(multiply(MATRICES[mode], rgb(color)))


STOPS = (50,100,200,300,400,500,600,700,800,900,950)
LIGHT = (.98,.95,.89,.81,.72,.63,.54,.45,.37,.28,.18)
WEIGHT = (.12,.25,.45,.65,.88,1,.95,.82,.68,.5,.32)
STATES = ('primary','hover','active','secondary','accent','success','warning','error','info')
SURFACES = ('background','surface','raised')


def generate(seed, direction='distinctive'):
    _, a, b = lab(seed)
    hue = math.atan2(b, a) if math.hypot(a,b) > .001 else 0
    offset, accent, factor = {'familiar': (25, 160, .72),
                              'distinctive': (-48, 145, 1),
                              'experimental': (120, 240, 1.25)}[direction]
    strength = min(.26, math.hypot(a,b)*factor)
    families = {'neutral': (hue, min(.018, strength*.12)),
                'primary': (hue, strength),
                'secondary': (hue+math.radians(offset), strength*.7),
                'accent': (hue+math.radians(accent), strength)}
    for name, angle in zip(('success','warning','error','info'), (150,75,26,250)):
        families[name] = (math.radians(angle), .16)
    palette = {'brand': seed, 'white':'#ffffff', 'black':'#000000'}
    for name, (angle, amount) in families.items():
        for stop, light, weight in zip(STOPS, LIGHT, WEIGHT):
            palette[f'{name}-{stop}'] = gamut(light, amount*weight, angle)

    themes = {}
    for mode, dark in [('light', False), ('dark', True)]:
        roles = dict(zip(SURFACES, ('neutral-950','neutral-900','neutral-800')
                         if dark else ('neutral-100','white','neutral-50')))
        def accessible(family, target, ratio, exclude=()):
            candidates = [f'{family}-{stop}' for stop in STOPS]
            if family == 'primary' and not exclude:
                candidates.append('brand')
            valid = [k for k in candidates if all(
                contrast(palette[k], palette[roles[s]]) >= ratio for s in SURFACES)]
            if 'brand' in valid:
                return 'brand'
            valid = [k for k in valid if all(math.dist(lab(palette[k]), lab(palette[other])) > .05
                                             for other in exclude)]
            return min(valid, key=lambda k: abs(lab(palette[k])[0]-target))
        for role, target, minimum in [('text',.18,7), ('muted',.46,4.5),
                                      ('border',.56,3), ('disabled',.49,4.5)]:
            roles[role] = accessible('neutral', 1-target if dark else target, minimum)
        roles['focus'] = accessible('accent', .81 if dark else .37, 3)
        for state in STATES:
            family = 'primary' if state in ('hover','active') else state
            target = {'hover':.37, 'active':.28}.get(state,.45)
            exclude = {'hover': ['primary'], 'active': ['primary','hover']}.get(state, [])
            fill = accessible(family, {'hover':.81,'active':.89}.get(state,.72) if dark else target,
                              3, [roles[k] for k in exclude])
            roles[state] = fill
            roles['on-'+state] = max(('white','black'), key=lambda k:
                                     contrast(palette[k], palette[fill]))
        roles.update(selected=roles['primary'], **{'on-selected':roles['on-primary'],
                     'disabled-surface':roles['surface'], 'secondary-text':roles['muted']})
        for i, family in enumerate(('primary','secondary','accent','info','warning'),1):
            roles[f'chart-{i}'] = accessible(family,.78 if dark else .45,3)
        themes[mode] = roles
    return {'palette':palette, 'themes':themes, 'direction':direction}


def checks(doc, aaa=False):
    palette = doc['palette']
    for color in palette.values():
        rgb(color)
    for mode in ('light','dark'):
        roles = doc['themes'][mode]
        for ref in roles.values():
            rgb(palette[ref])
        text = 7 if aaa else 4.5
        pairs = [('on-'+role, role, text) for role in (*STATES,'selected')]
        pairs.append(('disabled','disabled-surface',text))
        for surface in SURFACES:
            for role in ('text','secondary-text','muted','disabled','border','focus',
                         *STATES,'selected',*(f'chart-{i}' for i in range(1,6))):
                minimum = text if role in ('text','secondary-text','muted','disabled') else 3
                pairs.append((role,surface,minimum))
        for fg, bg, minimum in pairs:
            value = contrast(palette[roles[fg]], palette[roles[bg]])
            yield dict(theme=mode, foreground=fg, background=bg, ratio=value,
                       minimum=minimum, passed=value >= minimum)
