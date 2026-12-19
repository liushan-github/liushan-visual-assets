"""Author panel frames from the saved Photoshop group bounds and text-free exports.

The measured control points are local to each documented layer (see the layer
IDs in the builders). Structural edges, slants, and ornaments have their own
paths. Only smooth materials and light falloff are sampled from the PS cutout.
No bitmap, bitmap contours, or per-pixel geometry are used in the output.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

from author_cockpit_glass import compact_stops, rect, stop

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'src/assets'
SOURCE = ROOT / 'Photoshop无字切图/小标题加框'
CATALOG = {d['id']: d for d in json.loads((ASSETS / 'psd-titles/framed/catalog.json').read_text())}
HIERARCHY = json.loads((ASSETS / 'psd-title-hierarchy.json').read_text())


def disk(x, y, r):
    return f'M{x-r} {y}a{r} {r} 0 1 1 {r*2} 0a{r} {r} 0 1 1 {-r*2} 0Z'


def ramps(start, end, steps):
    return sorted({start + s for s in steps if start + s <= end} |
                  {end - s for s in steps if end - s >= start})


def gradient(start, end, steps):
    return [*start, *end, steps]


def profile(start, end, values, vertical=True):
    stops = [[round(i/(len(values)-1), 5), '#ffffff', v] for i, v in enumerate(values)]
    return gradient((0, start), (0, end), stops) if vertical else gradient((start, 0), (end, 0), stops)


def radial(x, y, rx, ry, steps, angle=0):
    return dict(type='radial', cx=x, cy=y, rx=rx, ry=ry, rotation=angle, stops=steps)


class Panel:
    def __init__(self, key, palette):
        self.palette = palette
        self.paths = []
        self.surfaces = []
        entry = CATALOG[key]
        self.w, self.h = entry['width'], entry['height']
        x0, y0 = entry['sourceBounds'][:2]

        def leaves(group):
            for layer in group:
                if layer.get('children'):
                    yield from leaves(layer['children'])
                else:
                    yield layer

        self.bounds = {
            row['id']: (x1-x0, y1-y0, x2-x0, y2-y0)
            for row in leaves(HIERARCHY[key]) for x1, y1, x2, y2 in [row['bounds']]
        }
        with Image.open(next(SOURCE.rglob(f'*__{key}.png'))) as source:
            if source.size != (self.w, self.h):
                raise ValueError(f'Source bounds have changed for {key}')
            self.pixels = np.asarray(source.convert('RGBA'), dtype=np.float64) / 255

    def add(self, d, paint, opacity=1, **style):
        solid = isinstance(paint, str)
        layer = [d, paint if solid else self.palette[0], opacity]
        if not solid or style:
            layer.append(None if solid else paint)
        if style:
            layer.append(style)
        self.paths.append(layer)

    def ramp(self, fixed, guides, *, vertical=False, tolerance=1.6):
        # Color stops lie at pixel centers. Path coordinates are independent,
        # including the fractional placement of the edges of the PSD strokes.
        pts = compact_stops([(s + .5, self.pixels[s, fixed] if vertical else self.pixels[fixed, s])
                             for s in guides], tolerance / 255)
        start, end = pts[0][0], pts[-1][0]
        stops = [stop((s-start) / (end-start), c) for s, c in pts]
        return gradient((0, start), (0, end), stops) if vertical else gradient((start, 0), (end, 0), stops)

    def surface(self, d, xs, ys, *, sample=None, tolerance=1.6):
        rows = []
        for y in ys:
            points = [(x+.5, sample(x, y) if sample else self.pixels[y, x]) for x in xs]
            stops = [stop(x/self.w, rgba) for x, rgba in compact_stops(points, tolerance / 255)]
            rows.append({'y': y+.5, 'stops': stops})
        self.surfaces.append({'clip': d, 'rows': rows})

    def halo(self, bounds, x, y, rx, ry, steps, angle=0, **style):
        self.add(rect(*bounds), radial(x, y, rx, ry, steps, angle), **style)

    def body(self, left, top, right, bottom, *, inset, top_glow=True, skip=None, sample_top=0):
        # Rectangular diffuse inner glow, sampled only in the roll-off and corners.
        # It continues behind the rim to avoid hairline cracks at fractional zoom.
        end = bottom - inset
        steps = [0, 4, 8, 13, 19, 25, 33, 43, 58, 74]
        xs = ramps(left+inset, right-inset, steps)
        ys = ramps(top+inset, end, steps) if top_glow else [top] + sorted(end-s for s in steps)
        shape = rect(left, top, right+1, bottom+1)
        self.surface(shape, xs, ys, sample=lambda x, y: self.pixels[max(top+inset, sample_top, y), skip(x) if skip else x], tolerance=1.1)
        # Extend the first and last controls beneath the stroke.
        self.surfaces[-1]['rows'][0]['y'] = top
        self.surfaces[-1]['rows'][-1]['y'] = bottom+1

    def save(self, key):
        data = {'authoredGeometry': True, 'palette': self.palette, 'paths': self.paths}
        if self.surfaces:
            data['surfaces'] = self.surfaces
        output = ASSETS / 'psd-authored' / (key + '.json')
        payload = json.dumps(data, separators=(',', ':'), allow_nan=False) + '\n'
        staged = output.with_suffix('.part')
        staged.write_text(payload, encoding='utf-8')
        staged.replace(output)
        print(f'{key}   {len(self.paths)} paths, {len(self.surfaces)} materials, {len(payload)} bytes')


def indigo(key):
    p = Panel(key, ['#2d82fe', '#27cfa0'])
    # Rectangles 3426/27 with the green-blue perimeter light of 3429.
    p.body(1, 77, 860, 596, inset=1, skip=lambda x: 146 if 32 < x < 144 else x)
    ys = [78, 86, 105, 130, 159, 180, 211, 247, 280, 319, 365, 410, 461, 502, 530, 556, 578, 595]
    p.add(rect(.41, 77, 2, 597.6), p.ramp(1, ys, vertical=True))
    p.add(rect(860, 77, 861.15, 597.55), p.ramp(860, ys, vertical=True))
    xs = ramps(2, 859, [0, 14, 32, 56, 82, 100, 120, 146, 178, 216, 280])
    p.add(rect(.44, 596.09, 861.14, 597.72), p.ramp(597, xs))
    # The last row is a partially covered sample. The geometry carries that
    # coverage, so keep the stroke fully opaque.
    for s in p.paths[-1][3][4]:
        s[2] = 1

    # Three colored light pools on rectangle 3077, separate from shine 3078.
    xs = [2, 6, 12, 19, 29, 40, 53, 67, 80, 97, 119, 142, 171, 200, 238, 286,
          325, 388, 450, 510, 574, 632, 694, 760, 803, 820, 835, 845, 854, 859]

    def blue(x, y):
        yy = max(7, min(75, y))
        if yy >= 70 and 43 < x < 96:
            return p.pixels[yy, 43] + (p.pixels[yy, 96]-p.pixels[yy, 43]) * ((x-43)/53)
        return p.pixels[yy, x]

    p.surface(rect(1, 6, 861, 77), xs, [5, 9, 16, 25, 34, 43, 50, 55, 60, 66, 70, 73, 76],
              sample=blue, tolerance=2.1)
    p.add(rect(.42, 0, 740, 1.3), p.ramp(0, [1, 16, 33, 51, 82, 114, 140, 176, 225, 325,
                                                  400, 450, 475, 500, 525, 552, 575, 602, 623, 641, 667, 698, 739]))
    p.add(rect(.47, 5.72, 861.13, 7), p.ramp(6, xs))
    ys = [7, 16, 23, 30, 37, 44, 50, 55, 60, 64, 67, 70, 72, 74, 75]
    p.add(rect(0, 6.2, 1, 76.9), p.ramp(0, ys, vertical=True))
    p.add(rect(1, 6.2, 2, 76.9), p.ramp(1, ys, vertical=True))
    p.add(rect(860, 6.2, 861.13, 77), p.ramp(860, ys, vertical=True))
    p.add(rect(.33, 75.63, 861.16, 77.7), p.ramp(76, [2, 19, 32, 45, 97, 113, 136, 164, 188, 215,
                                                      245, 273, 300, 340, 384, 416, 447, 485, 516,
                                                      556, 600, 668, 760, 821, 859]),
          paintMask=profile(75.63, 77.7, [.1, .58, 1, .67, .29, .09]))
    # The flare has an asymmetric blue tail and two bright intersecting axes.
    p.halo((7, 77, 138, 112), 72, 76.6, 55, 20, [
        [0, '#394bff', .95], [.15, '#3344ff', .76], [.31, '#2937df', .5],
        [.55, '#202ccc', .18], [1, '#182090', 0]])
    p.halo((45, 57, 98, 97), 71.9, 76.35, 18, 3.3, [
        [0, '#ffffff', 1], [.23, '#edfaff', .65], [.56, '#657eff', .45], [1, '#325aff', 0]], -39)
    p.halo((44, 68, 101, 85), 72, 76, 26, 1.65, [
        [0, '#ffffff', 1], [.22, '#ffffff', .83], [.6, '#f3fbff', .55], [1, '#b6dfff', 0]])
    p.halo((61, 66, 84, 86), 72.5, 76.1, 8.1, 5.5, [
        [0, '#ffffff', 1], [.29, '#ffffff', .99], [.57, '#ecfaff', .63], [1, '#bcf0ff', 0]], -17)
    p.add('M66.5 76Q71.6 75.8 76.5 72.6Q74 75.7 80.5 76Q73 76.4 68.9 80Q71.8 76.6 66.5 76Z',
          '#ffffff', .9)
    return p


def cobalt(key):
    p = Panel(key, ['#4e6bc3', '#30fff3'])
    # The upper bar and main glass are separate filled rectangles (3217, 3440).
    p.body(1, 73, 841, 577, inset=1, top_glow=False)
    ys = [74, 175, 217, 245, 270, 300, 334, 360, 389, 414, 439, 466, 494, 518, 542, 568, 575]
    p.add(rect(0, 73, 1, 578), p.ramp(0, ys, vertical=True))
    p.add(rect(1, 73, 2, 578), p.ramp(1, ys, vertical=True))
    p.add(rect(841, 73, 842, 578), p.ramp(841, ys, vertical=True))
    p.add(rect(842, 73, 843, 578), p.ramp(842, ys, vertical=True))
    xs = ramps(2, 840, [0, 15, 30, 50, 76, 100, 125, 156, 184, 216, 240, 265, 301])
    p.add(rect(.3, 577, 842.32, 578), p.ramp(577, xs))

    steps = [0, 2, 6, 10, 14, 19, 23, 28, 32, 40, 53]
    xs = ramps(2, 840, steps + [66, 80, 96, 118, 140, 164, 182, 205, 232, 263, 292, 345])
    ys = ramps(2, 71, steps[:9])
    p.surface(rect(1, 0, 842, 73), xs, [0, *ys, 73],
              sample=lambda x, y: p.pixels[max(2, min(y, 71)), 47 if 20 < x < 45 and 21 < y < 52 else x],
              tolerance=1.25)
    ys = [1, 6, 11, 18, 24, 31, 41, 49, 58, 64, 70, 72]
    p.add(rect(0, .16, 1, 73.22), p.ramp(0, ys, vertical=True))
    p.add(rect(1, .16, 2, 73.22), p.ramp(1, ys, vertical=True))
    p.add(rect(841, .13, 842, 73.23), p.ramp(841, ys, vertical=True))
    p.add(rect(842, .16, 843, 73.23), p.ramp(842, ys, vertical=True))
    p.add(rect(.5, 0, 842.42, 1.94), p.ramp(0, xs),
          paintMask=profile(0, 1.94, [1, 1, .53, .18, .04]))
    p.add(rect(.35, 71.68, 842.52, 73.9), p.ramp(72, xs),
          paintMask=profile(71.68, 73.9, [.1, .83, 1, .67, .26, .08]))
    # Right-facing pointer 3362. Keep the sharp tip separate from its halo.
    p.add('M28.35 30.28L38.47 36.87L28.35 43.54Z', '#30fff3',
          outerGlow={'color': '#30fff3', 'opacity': .79, 'radius': 6.9})
    return p


def turquoise(key):
    p = Panel(key, ['#0ef7ef', '#23d2cc'])
    # The light pools of 3371–74 and the three right-facing arrows share
    # their hue. Alpha, including the almost invisible upper falloff, differs.
    xs = [2, 8, 15, 22, 27, 37, 41, 52, 56, 67, 76, 87, 104, 127, 156, 197, 243,
          281, 319, 365, 425, 492, 553, 627, 700, 747, 793, 814, 842, 860]
    ys = [0, 12, 24, 31, 36, 40, 45, 49, 53, 58, 62, 68, 73, 78, 83, 88, 91, 93, 94, 95]
    def wash(x, y):
        # Disregard low-alpha color noise in the transparent areas.
        return np.array([14/255, 247/255, 239/255, p.pixels[y, x, 3]])

    p.surface(rect(1, 0, 861, 96), xs, ys, sample=wash, tolerance=1.7)
    p.surfaces[-1]['rows'][0]['y'] = 0
    p.surfaces[-1]['rows'][-1]['y'] = 96
    for i, layer in enumerate((3370, 3369, 3368)):
        x = round(28.02 + i*14.67, 3)
        cy = sum(p.bounds[layer][1::2])/2
        p.add(f'M{x} {cy-7.68}L{round(x+8.1, 3)} {cy}L{x} {cy+7.68}Z',
              '#0ef7ef', (.59, .8, 1)[i])
    # Narrow horizontal shine of rectangle 3366, brightest at the left.
    xs = [1, 10, 22, 34, 43, 58, 74, 91, 117, 145, 177, 203, 234, 269, 308,
          344, 375, 416, 481, 544, 596, 656, 718, 783, 860]
    p.add(rect(.83, 95.58, 861.4, 97.91), p.ramp(96, xs),
          paintMask=profile(95.58, 97.91, [.03, .5, .98, .72, .33, .15, 0]))

    # Rectangles 3421/24 share a narrow outline. The wide edge of 3424
    # fades inwards, brighter at bottom right than at bottom left.
    p.add(rect(1, 130, 859, 636), '#020107')
    p.add(rect(.82, 129.58, 859.1, 131.38), '#23d2cc',
          paintMask=profile(129.58, 131.38, [.1, .48, .96, .55, .05]))
    ys = [131, 451, 496, 498, 505, 517, 532, 547, 563, 575, 584, 595, 607, 619, 627, 632]
    p.add(rect(.84, 130.01, 2, 635.99), p.ramp(1, ys, vertical=True))
    p.add(rect(858, 130.01, 859.16, 635.99), p.ramp(858, ys, vertical=True))
    p.add(rect(1.98, 497.45, 3.85, 635.85), p.ramp(2, ys[3:], vertical=True))
    p.add(rect(856.12, 497.45, 858.02, 635.85), p.ramp(857, ys[3:], vertical=True))
    xs = ramps(4, 855, [0, 9, 18, 30, 42, 56, 70, 87, 108, 122, 147, 169, 187, 209, 236, 266, 301, 345])
    p.add(rect(1, 633.22, 859, 635.26), p.ramp(634, xs),
          paintMask=profile(633.22, 634.65, [.08, .24, .74, .99]))
    p.add(rect(1, 635, 859, 636.07), p.ramp(635, xs))
    p.add(rect(1, 636, 859, 637), p.ramp(636, xs))
    return p


def beacon(key):
    p = Panel(key, ['#1f76ec', '#87baff'])
    # Diffuse top-edge light 3388 with the off-center bloom of 3389.
    # The rail itself, the diagonal and both caps remain separate paths.
    field = 'M17 0H821V172H385V302H85V171H63L59.4 162.42L17 120.05Z'
    xs = [30, 37, 45, 53, 62, 73, 81, 91, 101, 113, 125, 138, 152, 166, 180, 191, 201, 207,
          213, 218, 221, 224, 227, 231, 234, 238, 241, 245, 250, 257, 265, 273, 289,
          315, 352, 395, 442, 499, 546, 588, 631, 672, 710, 755, 781, 810, 819]
    ys = [0, 42, 71, 86, 99, 110, 118, 125, 132, 138, 143, 148, 152, 154, 156, 158, 159,
          160, 161, 163, 164, 165, 167, 169, 172, 176, 181, 187, 193, 200, 210, 225, 245, 266, 299]

    def material(x, y):
        # Avoid sampling the left diagonal and the 3px bright shoulder. The
        # flare gets a wider profile than the center rail's 1px stroke.
        if x < 60 and y >= x+100:
            x = max(41, y-97) if y < 161 else 66
        if x < 110 and 161 <= y <= 163:
            y = 160 if y == 161 else 164
        taper = 1
        if x < 108 and y >= 164:
            # The shoulder's own halo crosses the frame boundary. Keep it
            # out of the clipped wash so its outer falloff remains smooth.
            taper = max(0, (x-64) / 44)
            x = 116
        rgba = p.pixels[y, x].copy()
        rgba[3] *= taper
        if x >= 110 and y == 163:
            rgba[3] = max(p.pixels[164, x, 3], (rgba[3]-.26)/.74)
        if y == 161 and 219 <= x <= 243:
            rgba[:3] = .58*rgba[:3] + .42*p.pixels[160, x, :3]
        if rgba[3] < .12:
            rgba[:3] = [.1, .46, .93]
        return rgba

    p.surface(field, xs, ys, sample=material, tolerance=2.6)
    # Bent line 3378 and the solid square at its origin. The corner under
    # the thick shoulder 3381 sits above the narrow horizontal line.
    p.add('M16.67 119.77L59.7 162.8', '#1f76ec', .86, stroke={'width': 1.12})
    p.add(rect(60, 161.7, 821.1, 163.96), p.ramp(162, [112, 129, 147, 164, 181, 196, 209,
          215, 220, 224, 228, 231, 234, 238, 243, 250, 265, 284, 311, 347, 405, 490, 625, 817]),
          paintMask=profile(161.7, 163.96, [.05, .51, .95, .64, .34, .08]))
    p.halo((209, 154, 252, 171), 231.12, 161.91, 19.1, 5.4, [
        [0, '#d4e9ff', .27], [.41, '#d0e6ff', .21], [1, '#cbdeff', 0]])
    p.add('M44.95 150.04L47.12 147.86L60.21 161.14H103.32V164.17H58.95Z', '#87baff',
          outerGlow={'color': '#73adfb', 'opacity': .48, 'radius': 8.8})
    p.add(rect(12.81, 115.75, 20.29, 123.2), '#87baff',
          outerGlow={'color': '#2577fe', 'opacity': .85, 'radius': 11.6, 'spread': 1.5})
    p.add(rect(821, 161.12, 883, 164.48), p.ramp(162, [821, 827, 833, 840, 847, 856, 864, 871, 877, 882]))
    # Shape 3443 is open. Its right side starts lower and the top left
    # extends diagonally into the negative space. Only the feet are mirrored.
    p.add('M14.63 148.64L29.98 163.99V692.29H881.27V183.58', '#1960c2',
          stroke={'width': 1.01, 'join': 'miter', 'cap': 'butt'})
    for layer in (3448, 3447):
        l, t, r, b = p.bounds[layer]
        if layer == 3448:
            outline = f'M{l+.06} {t}H{l+3.69}V691.49H{r}V694.92H{l+.06}Z'
        else:
            outline = f'M{r-.06} {t}H{r-3.69}V691.49H{l}V694.92H{r-.06}Z'
        p.add(outline, p.ramp(29, [634, 640, 646, 651, 657, 665, 672, 679, 687, 692], vertical=True))
    return p


def matrix(key):
    p = Panel(key, ['#0d83d5', '#31fff7'])
    # Rectangle 3455. Keep the glass transparent inside the dark outer rim.
    opening = rect(2.8, 67, 859.24, 514.04)
    p.add(rect(1.6, 67, 860.53, 515.07) + opening, '#112b56', .97)
    p.add(opening, '#041128', .706)
    # Header material of 3456. Leave out the pointer and the grid, and
    # sample the sloping blue light independently at its left-hand end.
    xs = [2, 12, 49, 66, 82, 104, 119, 138, 151, 166, 181, 202, 218, 241, 267, 299,
          346, 397, 457, 522, 592, 650, 683, 755, 804, 845, 859]
    ys = [0, 3, 13, 23, 31, 42, 50, 59, 65, 66]

    def material(x, y):
        if x > 688:
            return p.pixels[13, x]
        return p.pixels[min(65, max(2, y)), x]

    p.surface(rect(1.82, 1, 861, 67), xs, ys, sample=material, tolerance=1.65)
    rail = [2, 56, 137, 203, 270, 305, 333, 369, 394, 427, 457, 484, 514, 540, 592, 661, 778, 840]
    p.add(rect(1.43, 0, 861, 1), p.ramp(0, rail))
    p.add(rect(861, 0, 862, 66), p.ramp(861, [1, 14, 19, 20, 21, 34, 65], vertical=True))
    p.add(rect(1.81, 1, 840.1, 1.98), p.ramp(1, rail))
    p.add(rect(1.93, 65.62, 860.82, 68.34), p.ramp(66, xs),
          paintMask=profile(65.62, 68.34, [0, .48, .98, .73, .4, .18, 0]))

    # Shape 3457 has a regular fractional pitch. Each row is a compound
    # path with its own ramp, gaining luminance towards the lower right.
    centers = [round(693.52 + i*12.6, 2) for i in range(14)]
    for i in range(6):
        y = round(3.78 + i*10.86, 2)
        tiles = ''.join(rect(round(x-2.82, 2), y, round(x+2.82, 2), round(y+5.61, 2))
                        for x in centers)
        columns = [int(x) for x in (centers[:-1] if i == 0 else centers)]
        p.add(tiles, p.ramp(round(y+2.5), columns, tolerance=1.1))
    p.add('M841.53 0H861V20.44H860.61V1.55H841.53Z', '#37f0fa', .75)
    p.add('M849.97 4.73H857.39V12.15Z', '#37ffff')
    # Pointer 3461 and the opposing corner ends 3465/66. Their lower
    # edges differ by almost a pixel because of the Photoshop placement.
    p.add('M25.62 20.7L38.23 32.71L25.62 44.72V38.47L31.53 32.71L25.62 26.92Z',
          gradient((25.7, 20), (38.2, 43.7), [[0, '#51f7de', 1], [.53, '#19ebc1', 1], [1, '#45f3d6', 1]]),
          outerGlow={'color': '#38f5d1', 'opacity': .54, 'radius': 8.6})
    p.add('M.48 497.12L5.37 510.02L18.86 515.66H.48Z', '#0ad4f2')
    p.add('M860.57 496.02L855.43 509.29L842.03 514.64H860.57Z', '#0ad4f2')
    return p


def jade(key):
    p = Panel(key, ['#25d223', '#c6ffce'])
    p.body(1, 1, 856, 520, inset=1, top_glow=False, sample_top=70)
    ys = [1, 20, 47, 83, 118, 145, 179, 212, 240, 272, 303, 335, 364, 391, 414, 434, 456, 479, 502, 519]
    p.add(rect(.9, 1, 2, 521.83), p.ramp(1, ys, vertical=True))
    p.add(rect(856, 1, 857, 521.87), p.ramp(856, [65, *ys[3:]], vertical=True))
    xs = ramps(2, 855, [0, 20, 42, 67, 93, 123, 152, 177, 198, 220, 253, 281, 310, 342, 386])
    p.add(rect(1, 520.68, 857, 521.95), p.ramp(521, xs))

    # Shape 3390 is sheared on its left edge only. Its two bevels have
    # distinct slopes and the white shine on 3395 turns onto the lower rail.
    face = 'M4.62 3.26H857V63.4H40.79Z'
    p.add(face, p.ramp(335, [4, 6, 9, 12, 15, 19, 22, 28, 35, 42, 48, 51, 54, 57, 59, 61, 62], vertical=True))
    p.add(face, gradient((849, 34), (856.5, 34), [
        [0, '#0a4c0f', 0], [.62, '#0c540e', .43], [1, '#116e11', .86]]))
    p.add(face, gradient((21.35, 30), (36.9, 20.6), [
        [0, '#0e640e', .9], [.3, '#0d540d', .5], [.63, '#09450b', .2], [1, '#07370a', 0]]))
    xs = [6, 30, 65, 122, 162, 186, 216, 251, 309, 345, 373, 405, 441, 479, 502, 550, 627, 711, 765, 810, 855]
    p.add(rect(1, 0, 857, 1), p.ramp(0, xs))
    p.add(rect(1, 1, 857, 2.22), p.ramp(1, xs))
    p.add('M1.6 1.67H857.81V3.03H5.3Z', p.ramp(2, xs),
          paintMask=profile(1.67, 2.55, [.1, .56, 1, 1]))
    p.add('M3.5 3.01H857.05V3.36L590 4.02H5.03Z', p.ramp(3, xs))
    turn = profile(61.58, 64.92, [1, 1, 1, .87, .44, .13, 0, 0])
    p.add('M1.8 2L5.81 2.18L42.93 63.76L39.15 63.78Z', '#26d323', paintMask=turn)
    p.add('M1.8 2L4.65 2.16L41.46 63.11L39.13 63.78Z', gradient((2, 2), (39.5, 64.3), [
        [0, '#25d223', 1], [.12, '#2ad329', 1], [.3, '#4ad549', 1], [.5, '#7ee37d', 1],
        [.75, '#a5eda4', 1], [1, '#b0efaf', 1]]), paintMask=turn)
    p.add('M37.76 61.58H337.66V63.3H38.8Z', p.ramp(62, [43, 52, 72, 86, 106, 128, 154, 171, 197, 216, 248, 271, 320]),
          paintMask=profile(61.58, 62.75, [.03, .34, .98, 1]))
    p.add('M38.26 62.57H856.78V64.97H39.84Z',
          p.ramp(63, [43, 58, 83, 101, 125, 144, 168, 188, 204, 226, 247, *xs[8:]]),
          paintMask=profile(62.57, 64.97, [0, .53, 1, .95, .7, .4, .13]))
    p.add(rect(856.92, 2, 857.87, 64.32), '#189118')
    p.add('M90.37 26.74L100.68 33.58L90.37 40.34Z', '#25d223',
          outerGlow={'color': '#25d223', 'opacity': .85, 'radius': 6.8})
    return p


def silver(key):
    p = Panel(key, ['#7990a6', '#b7cbdb'])
    # 3449/3452 glass, solid 3-pixel side bars. Edge light is strongest in
    # the two lower corners and independently on the upper left of the title.
    p.body(3, 66, 868, 526, inset=2)
    ys = [68, 140, 178, 205, 249, 275, 316, 345, 363, 390, 415, 440, 466, 485, 500, 516, 524]
    p.add(rect(.68, 66.6, 4.94, 527.98), p.ramp(2, ys, vertical=True),
          paintMask=profile(.68, 4.94, [.04, .52, .88, 1, 1, 1, .83, .34, .02], False))
    p.add(rect(866.58, 66.6, 870.9, 527.98), p.ramp(868, ys, vertical=True),
          paintMask=profile(866.58, 870.9, [.04, .43, .89, 1, 1, 1, .87, .39, .04], False))
    xs = ramps(3, 868, [0, 20, 46, 71, 98, 130, 161, 186, 212, 251, 307, 342])
    p.add(rect(1.17, 524.53, 870.25, 528), p.ramp(526, xs),
          paintMask=profile(524.53, 525.5, [0, 1]))

    xs = ramps(3, 866, [0, 4, 9, 15, 20, 26, 34, 47, 65])
    ys = ramps(3, 62, [0, 5, 10, 15, 21, 27])
    p.surface(rect(1, 1, 869, 65), xs, [1, *ys, 65],
              sample=lambda x, y: p.pixels[max(3, min(y, 62)), 69 if 18 <= x < 64 and 13 < y < 59 else x],
              tolerance=1.1)
    ys = [1, 6, 10, 15, 20, 24, 30, 37, 45, 51, 55, 59, 63]
    p.add(rect(0, .76, 2.86, 67.2), p.ramp(1, ys, vertical=True),
          paintMask=profile(0, 2.86, [.95, .96, .98, 1, .74, .32, .05], False))
    p.add(rect(867.36, .52, 870.4, 67.28), '#7990a6')
    p.add(rect(.06, 0, 870.39, 3.19), p.ramp(1, [3, 30, 58, 78, 95, 112, 130, 146, 166,
                                                     181, 196, 218, 250, 268, 313, 867]),
          paintMask=profile(0, 3.19, [.42, .48, .81, 1, 1, .8, .38, .11]))
    p.add(rect(.06, 63.03, 870.42, 67.85), p.ramp(65, [3, 16, 39, 76, 145, 867]),
          paintMask=profile(63.03, 67.85, [.06, .39, .92, 1, 1, 1, .92, .31, .05]))

    # 3407: concentric annulus and disk, with a single, soft white backlight.
    l, t, r, b = p.bounds[3407]
    x, y = (l+r)/2, (t+b)/2
    # The center and annulus share the same center. A narrow highlight
    # along each polished edge keeps the center disk distinct from the halo.
    rim = [(0, 1), (5.38, 1), (6.01, .71), (6.4, .28), (6.82, 0),
           (12.65, 0), (13.08, .32), (13.53, .9), (13.92, 1), (15.73, 1),
           (16.25, .78), (16.59, .3), (16.96, 0)]
    p.add(disk(x, y, 16.96) + disk(x, y, 12.65) + disk(x, y, 6.82),
          radial(x, y, 16.96, 16.96, [[round(r/16.96, 6), '#b7cbdb', a] for r, a in rim]),
          outerGlow={'color': '#dcefff', 'opacity': .25, 'radius': 7.35})
    return p


def amber(key):
    p = Panel(key, ['#ef8820', '#ece020'])
    # The side edges lean by one unit over 516 units of height. These are the
    # outer and inner intersections of the four bevels of shapes 3480–3482.
    glass = ('M2.23 0H417.79L434.82 17.21L451.97 0H842.9L866.02 23.91'
             'L864.94 517H454.82L434.64 498.33L415.72 517H25.7L1.24 492.3Z')
    edge = [0, 4, 9, 16, 23, 30, 39, 49, 60, 76, 92]
    stops = [106, 124, 148, 172, 194, 220, 244, 266, 287, 303, 327, 352, 368,
             384, 400, 415, 454, 466, 491, 510, 532, 557, 589, 620, 653, 690, 725, 754]
    xs = sorted(ramps(4, 863, edge) + stops)
    ys = [0, 1, 2, 3, 4, *ramps(5, 510, edge), 511, 512, 513, 514, 515, 516]

    def glass_material(x, y):
        # 3483/84 occupy opposite corners. Mirror the glass of the free
        # corners there, keeping the solid orange plates on their own paths.
        if x >= 799 and y < 65:
            x = 798 if y < 6 else 867 - x
        if x < 65 and y > 448:
            if y > 510:
                return p.pixels[y, 76]
            y = 516 - y
        return p.pixels[y, x]

    p.surface(glass, xs, ys, sample=glass_material, tolerance=1.12)
    rows = p.surfaces[-1]['rows']
    rows.insert(0, dict(rows[0], y=0))
    rows.append(dict(rows[-1], y=517))

    p.add('M1.54 .35L2.78 .35L1.91 480L.64 463Z', '#cc751c')
    p.add('M865.59 31L866.92 36L865.89 515.2L864.6 514.48Z', '#cd751c')
    # Below the bright V's the glass is cut away all the way to the apex,
    # so the two yellow pointers remain isolated over a transparent recess.
    join = gradient((414.32, 0), (454.2, 0), [[0, '#ffffff', 0], [.103, '#ffffff', 1],
                                                   [.914, '#ffffff', 1], [1, '#ffffff', 0]])
    p.add('M416.94 1.03L418.04 .72L434.93 17.23L451.88 .08L452.72 1.91L434.91 19.55Z',
          '#dc8526', paintMask=join)
    p.add('M414.95 1.94L418.13 1.61L434.89 17.89L451.67 1.53L454.1 2.04L454.1 4.45'
          'L452.32 4.45L434.94 22.33L417.23 4.99L414.32 4.93Z', '#f6b551', paintMask=join)
    p.add('M416.67 512.04L434.61 494.34L452.38 511.43L454.13 511.43V514.43H451.73'
          'L434.64 498.66L418.12 515.09L414.33 514.95V512.04Z', '#f4ad47', paintMask=join)
    p.add('M424.14 .32H445.84L434.82 10.17Z', '#ece020')
    p.add('M424.28 515.94L434.73 506.36L445.24 515.92Z', '#ece020')
    p.add('M804.45 .95H844.72L866.92 22.76L866.8 62.42L856.59 52.11L856.63 27.39L839.62 10.22L814.77 10.22Z', '#ef8820')
    p.add('M.74 453.52L10.46 463.22L10.43 487.66L27 505.12L51.49 505.12L61.93 514.87'
          'L22.42 514.87L.78 492.57Z', '#ef8820')
    return p


def slanted_indicator(key):
    p = Panel(key, ['#299dff', '#06d3ff'])
    # 4549 is a clipped octagon. The upper-left corner carries a separate
    # triangular mark, the other three have round-ended luminous rails.
    frame = ('M1.47 13.68L13.86 1.33H856.42L870.75 15.6V681.64'
             'L855.93 697.25H14.94L1.47 683.36Z')
    # Two-unit metallic rails have a narrow, asymmetric bevel. Use the same
    # cross section along each edge while keeping all four miters straight.
    p.add(frame, '#06182d')
    blue = '#299dff'
    p.add('M13.5 0H856.82L855.15 3.07H14.77Z', blue,
          paintMask=profile(0, 3.07, [.63, .7, .85, 1, .71, .33, .02]))
    p.add('M14.29 698.87H856.2L855.23 695.82H15.62Z', blue,
          paintMask=profile(695.82, 698.87, [.06, .58, .88, 1, .74, .32, .04]))
    p.add('M0 13.72V683.63L3 682.44V14.9Z', blue,
          paintMask=profile(0, 3, [.51, .53, .8, 1, .81, .47, .12], False))
    p.add('M869 14.92V681.78L872 682V14.68Z', blue,
          paintMask=profile(869, 872, [.02, .26, .73, 1, .86, .74, .73], False))
    p.add('M0 13.7L13.42 0L14.99 2.88L2.94 15.23Z',
          gradient((6.69, 6.86), (8.97, 9.11), [
              [0, blue, .13], [.29, blue, .96], [.61, blue, 1], [.79, blue, .58], [1, blue, .01]]))
    p.add('M.12 683.29L14.68 698.49L16.42 696.36L2.85 681.39Z'
          'M855.03 696.24L870.02 681.09L871.76 682.62L856.53 698.48Z', blue, .76)
    p.add('M.46 .33H9.2L.46 9.13Z', '#06d3ff')
    rails = ['M822.55 2.34H856.13L869.76 15.9V48.26',
             'M869.84 647.44V680.9L855.46 694.84H823.98',
             'M2.46 648.07V681.29L16.16 694.81H49.79']
    for d in rails:
        p.add(d, '#06d3ff', .42, stroke={'width': 4.74, 'join': 'round', 'cap': 'round'})
        p.add(d, '#06d3ff', stroke={'width': 3.49, 'join': 'round', 'cap': 'round'})
    # Repeated sloping bars of 4555 are illuminated by one continuous ramp.
    bars = ''.join(f'M{left} 39.18h10.53l3.08 19.39h-10.53Z'
                   for left in [269.44, 285.19, 300.96, 316.72])
    p.add(bars, p.ramp(49, [272, 274, 277, 280, 288, 291, 294, 296, 304, 307, 311, 312, 320, 324, 327]))
    return p


def parallel_stripes(key):
    p = Panel(key, ['#00a8ff', '#00deff'])
    # One closed rail and an inner glow, both sharing the notched mask 4568.
    frame = ('M49.66 8.69H743.86L772.37 37.03H903.85L914.1 47.38V576.27'
             'L881.79 609.04H49.66Z')
    p.add(frame, '#00a8ff', .0353)
    p.add(frame, '#1787ff', innerGlow={'color': '#1787ff', 'radius': 22, 'opacity': .087, 'effectOnly': True})
    p.add(frame, '#00a8ff', .143, stroke={'width': 2, 'join': 'miter'})
    # Shape 4569 keeps the same pitch and inclination for all seven stripes.
    for i in range(7):
        x = round(754.14 + 17.84*i, 2)
        across = gradient((x, 0), (x+6.55, -6.55), [
            [0, '#00a8ff', 0], [.055, '#00a8ff', .22], [.107, '#00a8ff', .78], [.156, '#00a8ff', 1],
            [.846, '#00a8ff', 1], [.896, '#00a8ff', .76], [.952, '#00a8ff', .16], [1, '#00a8ff', 0]])
        p.add(f'M{x} 0h13.1l29.25 29.25h-13.1Z', across,
              paintMask=gradient((0, 0), (0, 29.25), [[0, '#ffffff', .55], [.018, '#ffffff', .59],
                  [.047, '#ffffff', 1], [.95, '#ffffff', 1], [.98, '#ffffff', .84], [1, '#ffffff', .05]]))
    p.add(rect(79.37, 79.14, 197.81, 83.54), p.ramp(81, [80, 92, 111, 125, 139, 153, 172, 184, 191, 196]))
    return p


def hex_rails(key):
    p = Panel(key, ['#006cc8', '#00ffff'])
    # 4698 has a completely transparent opening. Use an edge-only glow
    # following the beveled outline, so the width is constant on the slants.
    frame = 'M6.08 56.78L27.33 32.94H839.49L859.82 52.93V501.77L839.11 522.47H27.78L6.08 500.54Z'
    p.add(frame, '#052058', innerGlow={'color': '#052058', 'radius': 23, 'opacity': .97, 'effectOnly': True})
    p.add(frame, '#1a3f81', .49, stroke={'width': 2.56, 'join': 'miter'})
    p.add(frame, '#1a3f81', stroke={'width': 1.67, 'join': 'miter'})
    # Separately positioned corner overlays 4699–4702 are offset in both
    # axes, unlike the central title's symmetrical hexagon.
    for d in ['M4.01 75.66V57.21L24.92 34.15H40.81',
              'M828.65 31.8H844.28L863.94 53.39V71.22',
              'M1.36 481.8V499.56L21.04 521.27H36.33',
              'M825.03 519.19H840.86L862.1 495.64V477.06']:
        p.add(d, '#00ffff', .35, stroke={'width': 2.83, 'join': 'miter', 'cap': 'butt'})
        p.add(d, '#00ffff', stroke={'width': 1.57, 'join': 'miter', 'cap': 'butt'})
    title = 'M242.42 32.71L257.47 1.39H599.46L614.55 32.71L599.31 64.69H257.47Z'
    p.add(title, '#052666')
    p.add(title, '#006cc8', stroke={'width': 2.04, 'join': 'miter'})
    return p


def dotted_plate(key):
    p = Panel(key, ['#2845fc', '#4baae4'])
    # 4882–86: the corner rails have independently aligned endpoints.
    frame = rect(.99, 1.73, 856.86, 697.68)
    p.add(frame, '#06076b', 33/255)
    p.add(frame, '#0206a8', innerGlow={'color': '#0206d9', 'radius': 20, 'opacity': .164, 'effectOnly': True})
    p.add(frame, '#3755da', .19, stroke={'width': 2, 'join': 'miter'})
    for d in ['M1.96 56.23V3.05H55.17', 'M803.92 1.93H856.9V55.18',
              'M1.91 643.56V696.94H54.93', 'M802.85 696.99H855.97V643.64']:
        p.add(d, '#00a2ff', .57, stroke={'width': 2, 'join': 'miter'})
    plate = 'M229.57 3.14H644.76L608.29 49.14L266.45 48.52Z'
    p.add(plate, p.ramp(268, [4, 9, 15, 16, 17, 23, 28], vertical=True))
    p.add(plate, p.ramp(419, [17, 20, 25, 30, 35, 40, 47], vertical=True),
          paintMask=profile(4, 17, [0, .5, 1]))
    p.add('M266.72 48.54L229.58 3.08M644.6 3.1L608.05 49.23', '#2845fc', stroke={'width': 1.02, 'cap':'round'})
    p.add('M229 2H645.5L644.1 4.18H230.75Z', '#2845fc', paintMask=profile(2, 4.18, [.17, .52, .64, .73, .33, .03]))
    p.add('M265.4 47.41L609.56 48.19L608.1 50.13L266.87 49.39Z', '#2845fc',
          paintMask=gradient((266, 47.4), (265.9946, 49.64), [[0, '#ffffff', .04], [.42, '#ffffff', .86], [.63, '#ffffff', .68], [1, '#ffffff', 0]]))
    # 4907 is an array of fine vertical etched lines. A single gradient
    # across all strokes keeps the two ends softer than the middle.
    etched = ''.join(f'M{round(246.16 + 2.04*i, 2)} 4v12.72' for i in range(188))
    p.add(etched, gradient((246, 0), (630, 0), [
        [0, '#1d48aa', 0], [.23, '#1d48aa', .13], [.5, '#1d48aa', .2],
        [.77, '#1d48aa', .13], [1, '#1d48aa', 0]]), stroke={'width': 1.01, 'cap': 'butt'})
    # Two facing dot arrays. The bottom rows point inwards, with only
    # four circles on each side. Keep their measured fractional pitch.
    for xs in [[265.22, 271.04, 277.84, 283.65, 290.43, 296.23, 303.02],
               [612.15, 606.34, 599.57, 593.76, 586.97, 581.14, 574.37]]:
        for j, y in enumerate([19.93, 25.38, 30.85]):
            for x in xs[3 if j == 2 else 0:]:
                p.add(disk(x, y, 2.52), radial(x, y, 2.52, 2.52, [
                    [0, '#4baae4', 1], [.5, '#4baae4', 1], [.66, '#4baae4', .73],
                    [.84, '#4baae4', .27], [1, '#4baae4', 0]]))
    return p


def azure(key):
    p = Panel(key, ['#069dfd', '#46b2f9'])
    # Layer 4776: six-unit rounded corners and an inward cyan fade. The
    # difference between left/right stroke positions is visible in the cutout.
    frame = ('M6.94 .5H865.57A5.52 5.52 0 0 1 871.09 6.02V440.98A5.52 5.52 0 0 1 865.57 446.5'
             'H6.94A5.52 5.52 0 0 1 1.42 440.98V6.02A5.52 5.52 0 0 1 6.94 .5Z')
    xs = sorted(set(ramps(2, 869, [0, 3, 7, 10, 14, 18, 22, 27, 32, 55, 87])
                    + [142, 165, 187, 206, 225, 244, 264, 283, 311, 348, 385, 423, 446,
                       485, 522, 551, 584, 600, 619, 640, 663, 682, 699, 725, 744]))
    ys = [0, 2, 3, 4, 5, 6, 7, 10, 14, 18, 22, 26, 34, 44, 55, 67, 78, 85, 100, 112, 124,
          136, 148, 159, 170, 183, 196, 220, 396, 419, 423, 427, 432, 436, 440, 443, 446]

    def material(x, y):
        if (x < 8 or x >= 864) and (y < 6 or y > 440):
            return p.pixels[8, 3]
        # Exclude both independent slants and the bright rail of shape 4777.
        xx = 84 if 63 <= y <= 96 and 94 <= x <= 126 else x
        xx = 784 if 63 <= y <= 96 and 747 <= x <= 775 else xx
        return p.pixels[max(1, min(445, y)), xx]

    p.surface(frame, xs, ys, sample=material, tolerance=1.65)
    p.add(frame, '#069dfd', stroke={'width': 1.03, 'join': 'round'})
    # Shape 4777 is open, with a longer left incline and a slightly higher
    # starting point than the right end. The broad bloom is behind its spine.
    p.halo((167, 85, 683, 102), 423.5, 93.02, 232, 6.04, [
        [0, '#4bb6ff', 1], [.2, '#48b5ff', .94], [.4, '#49b5ff', .72],
        [.56, '#4bb4ff', .43], [.75, '#4bb4ff', .12], [1, '#4bb4ff', 0]])
    glint = [129, 169, 198, 214, 246, 272, 305, 331, 366, 387, 391, 402, 411, 420, 426,
             436, 449, 458, 472, 489, 508, 536, 569, 590, 614, 634, 674, 701, 740]
    p.add('M96.46 63.21L124.83 94.94H749.48L773.95 67.01', p.ramp(94, glint),
          stroke={'width': 1.94, 'join': 'miter', 'cap': 'butt'},
          paintMask=profile(94.48, 96, [1, .93, .91, .77]))
    p.halo((367, 86, 480, 101), 423.06, 93.16, 51, 4.73, [
        [0, '#e0f7ff', .91], [.27, '#e0f7ff', .72], [.52, '#c6ebff', .53],
        [.76, '#c3eaff', .2], [1, '#bfecff', 0]])
    return p


BUILDERS = {1: indigo, 2: cobalt, 3: turquoise, 4: beacon, 5: jade, 6: silver, 7: matrix, 8: amber,
            21: slanted_indicator, 23: parallel_stripes, 27: hex_rails, 30: azure, 34: dotted_plate}


if __name__ == '__main__':
    for number, build in BUILDERS.items():
        name = f'framed-{number:03}'
        build(name).save(name)
