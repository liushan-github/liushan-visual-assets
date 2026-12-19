"""Author the navigation and directional title families from Photoshop group exports.

Coordinates are in the text-free artboard, including export padding. The two
editions have different layer transforms. Keep their registration independent.
No tracing, embedded bitmaps, or font dependencies in the exported SVG.
"""
from pathlib import Path
import argparse
import json
import math

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'src/assets'
OUTPUT = ASSETS / 'psd-authored'
CUTOUTS = ROOT / 'Photoshop无字切图'


def num(value):
    return f'{value:.4f}'.rstrip('0').rstrip('.') or '0'


def line(*points):
    return 'M' + 'L'.join(f'{num(x)} {num(y)}' for x, y in points)


def poly(*points):
    return line(*points) + 'Z'


def box(x, y, w, h):
    return poly((x, y), (x+w, y), (x+w, y+h), (x, y+h))


def oval(x, y, rx, ry=None):
    ry = ry or rx
    command = f'A{num(rx)} {num(ry)} 0 1 0 '
    return (f'M{num(x-rx)} {num(y)}{command}{num(x+rx)} {num(y)}'
            f'{command}{num(x-rx)} {num(y)}Z')


def stops(*args):
    return [[t, c, a] for t, c, a in args]


def fade(color, *levels):
    return [[t, color, a] for t, a in levels]


def radial(x, y, rx, ry, colors, angle=0):
    return dict(type='radial', cx=x, cy=y, rx=rx, ry=ry, stops=colors, rotation=angle)


class Header:
    def __init__(self, key):
        self.key = key
        base = ASSETS / 'psd-vectors' / (key + '.json')
        self.paths = []
        self.asset = dict(authoredGeometry=True, palette=json.loads(base.read_text())['palette'], paths=self.paths)
        self.png = np.array(Image.open(next(CUTOUTS.rglob('*__' + key + '.png'))).convert('RGBA'))
        self.h, self.w = self.png.shape[:2]

    def draw(self, d, paint, opacity=1, **style):
        if isinstance(paint, str):
            color, gradient = paint, None
        else:
            gradient = paint
            colors = paint[4] if isinstance(paint, list) else paint['stops']
            color = max(colors, key=lambda s: s[2])[1]
        path = [d, color, opacity]
        if gradient or style:
            path.append(gradient)
        if style:
            path.append(style)
        self.paths.append(path)

    def stroke(self, d, width, paint, opacity=1, align='center', **style):
        self.draw(d, paint, opacity, stroke=dict(width=width, align=align, join='miter'), **style)

    def light(self, x, y, rx, ry, colors, angle=0, **style):
        # Use an oversize extent with a transparent outer stop for rotated ellipses.
        r = max(rx, ry)
        self.draw(box(x-r, y-r, 2*r, 2*r) if angle else oval(x, y, rx, ry),
                  radial(x, y, rx, ry, colors, angle), **style)

    def save(self, folder):
        (folder / (self.key + '.json')).write_text(json.dumps(self.asset, separators=(',', ':')))
        print(self.key, len(self.paths), 'paths')


def sunlight(h, x, y, scale=1):
    """Sun, backlight and low drifting cloud. (x,y) is the solar disc center."""
    def light(dx, dy, rx, ry, color, alpha, angle=0):
        h.light(x+dx*scale, y+dy*scale, rx*scale, ry*scale,
                fade(color, (0, alpha), (.28, alpha*.84), (.62, alpha*.38), (1, 0)), angle)

    h.light(x, y, 27*scale, 27*scale, fade('#ff4d1d', (0, .97), (.54, .94), (.65, .48),
                                                   (.75, .22), (.9, .045), (1, 0)))
    r = 16.6 * scale
    disc = oval(x, y, r)
    h.draw(disc, radial(x+6*scale, y-2*scale, 25*scale, 24*scale,
                        stops((0, '#ef691b', 1), (.43, '#f28014', 1), (.76, '#ff9c1e', 1), (1, '#ffb43e', 1))))
    h.draw(disc, radial(x-9*scale, y-12*scale, 19*scale, 23*scale,
                        stops((0, '#fffda4', 1), (.26, '#fff369', .96), (.63, '#ffd947', .66), (1, '#ffcd40', 0)), 20))
    light(-9, 5, 21, 11, '#fff2e4', .68, -18)
    light(-13, 6, 16, 8, '#f5f3ff', .44, -18)
    light(3, 10, 16, 7, '#ffdedb', .48, 3)
    light(-3, 1, 9.4, 7.8, '#fff9fc', .57)
    light(-17, 3, 8.4, 6.1, '#fff7fe', .45, -27)
    light(-11, 10, 11.4, 5.5, '#fff6ee', .42, -14)
    light(2, 4, 7.6, 5, '#fff6ea', .47, 12)
    for dx, dy, rx, ry, a in [(-26, 11, 5, 3.3, .22), (-21, 14, 3, 2.8, .17),
                             (-7, 16, 7, 4, .22), (10, 16, 8, 4, .28),
                             (9, 7, 12, 6, .23), (7, 1, 10, 4, .18)]:
        light(dx, dy, rx, ry, '#ffe8e4', a, -26)


def navigation_icons(h, compact):
    # Draw three turbine blades in the active tab and use cut-outs for the
    # three other pictograms. Keep each tab's own icon anchor.
    x, y, r = (736.6, 69.35, 8.65) if compact else (690, 75.9, 9.85)
    def point(t, radius):
        return x+r*radius*math.cos(math.radians(t)), y+r*radius*math.sin(math.radians(t))

    for start in [-150, -30, 90]:
        a, b = point(start+4, 1), point(start+118.8, 1)
        c, d = point(start+60, .49), point(start-3, .49)
        blade = (line(a) + f'A{num(r)} {num(r)} 0 0 1 {num(b[0])} {num(b[1])}'
                 f'L{num(c[0])} {num(c[1])}A{num(r*.49)} {num(r*.49)} 0 0 0 {num(d[0])} {num(d[1])}Z')
        h.draw(blade, '#ffffff')
    h.draw(oval(x, y, .385*r), '#ffffff')
    x, y, w = (910, 62, 7) if compact else (885, 67, 8)
    ink = '#ffffff'
    h.draw(''.join(box(x+i*(w+2), y+j*(w+2), w, w) for i in [0, 1] for j in [0, 1]), ink, .8)
    x, y, s = (1074, 62, 16/18) if compact else (1070, 67, 1)
    h.draw(box(x, y, 18*s, 18*s) + ''.join(box(x+i*s, y+3.25*s, 2.15*s, ht*s)
                                          for i, ht in [(3.2, 11.5), (8, 4.8), (12.5, 6.3)]), ink, .8)
    x, y, s = (1235, 61, 20/22) if compact else (1251, 66, 1)
    def shape(*coords):
        return poly(*[(x+u*s, y+v*s) for u, v in coords])
    h.draw(shape((1, 0), (16, 0), (17, 1), (17, 5.2), (21.8, 3), (21.8, 15), (17, 12.8),
                 (17, 17), (16, 18), (1, 18), (0, 17), (0, 1))
           + box(x+3*s, y+3*s, 3.6*s, 1.8*s)
           + shape((17, 7.3), (20, 6), (20, 12), (17, 10.7)), ink, .8)
    x, y, s = (1393, 59, 16/18) if compact else (1429.85, 64, 1)
    shield = shape((9, 0), (18, 3.05), (18, 15.9), (9, 23), (0, 15.9), (0, 3.05))
    cuts = shape((6.5, 5.5), (7.6, 6), (6.5, 8.4), (6.5, 15.8), (5.1, 15.8),
                 (5.1, 10.6), (4.4, 11.4), (3.7, 10.1))
    cuts += box(x+8*s, y+5.95*s, 5.35*s, 3.95*s) + box(x+9.2*s, y+7*s, 3*s, 1.75*s)
    cuts += shape((10, 9.9), (11.3, 9.9), (11.3, 10.9), (14, 10.9), (14, 12), (12.1, 12),
                  (14.5, 14.2), (13.6, 15.2), (11.3, 13), (11.3, 16), (10, 16), (10, 13),
                  (7.75, 15.2), (7, 14.2), (9.1, 12), (7.3, 12), (7.3, 10.9), (10, 10.9))
    h.draw(shield+cuts, ink, .8)


def navigation(h):
    compact = h.key == 'main-set64-053'
    cyan = '#00f2f1'
    # Two beveled plates share the same hue, but their left edges and
    # lower limits differ. The top line follows the rear plate.
    if compact:
        x, y, corner, top, top_y, end, front, front_y, fx = 119.4, 95.9, 649.6, 701.9, 34.5, 1825, 641.4, 86, 114
        lower, knee, anchor, ay = 108.17, 661.8, 707, 55
        orange, white, cy, factor = 632.25, 645.55, 47.45, .89
        tabs = [726.4, 890.8, 1054.2, 1217.15, 1380.55]
        ty, by, delta, length = 51.49, 87, 25.6, 152.65
        sun = (1643.6, 37.6, .89)
    else:
        x, y, corner, top, top_y, end, front, front_y, fx = 0, 105, 591.9, 650.95, 36, 1917, 582.85, 94, 0
        lower, knee, anchor, ay = 119, 606.25, 657, 59
        orange, white, cy, factor = 572.65, 587.75, 50.45, 1
        tabs = [679.2, 863.9, 1047.9, 1231.2, 1415.1]
        ty, by, delta, length = 55, 95, 28.9, 171.45
        sun = (1711.65, 38.2, 1)
    edge = line((x, y), (corner, y), (top, top_y))
    h.stroke(edge, 3, cyan, 1, outerGlow=dict(color=cyan, radius=20, opacity=.68, effectOnly=True))
    back = poly((x, 0), (corner+y*.855-1.68, 0), (corner-0.68, y-1.18), (x, y-1.18))
    h.draw(back, [0, 0, 0, y, fade(cyan, (0, 0), (.1, .008 if compact else .014),
                                      (.25, .076 if compact else .086), (.36, .14 if compact else .154),
                                      (.5, .263), (.65, .38), (.78, .462), (.9, .54), (1, .55))])
    h.draw(poly((fx, 0), (front+.85*front_y, 0), (front, front_y), (fx, front_y)),
           [0, 0, 0, front_y, fade(cyan, (0, 0), (.32, .065), (.63, .123), (1, .20))])
    h.stroke(edge+f'L{end} {top_y}', 3, [x, 0, end, 0, fade(cyan, (0, 1), (.21, .99),
                                                            (.35, .771), (.6, .43), (.89, .076), (1, 0))])
    h.stroke(line((x, lower), (knee, lower), (anchor, ay)), 3,
             [x, 0, knee, 0, fade(cyan, (0, 0), (.25, .19), (.68, .733), (1, 1))])
    h.draw(oval(anchor, ay, 3.55*factor), '#3fffff')
    for pos, size, color, alpha in [(orange, 1, '#ffaf3b', 1), (white, .655, '#ffffff', .5)]:
        t = size*factor
        triangle = poly((pos-11.4*t, cy), (pos, cy-10*t), (pos, cy+10*t))
        if size == 1:
            h.light(pos-4*t, cy, 20*t, 19*t, fade('#ffb441', (0, .30), (.45, .104), (1, 0)))
        h.draw(triangle, color, alpha)
    for n, left in enumerate(tabs):
        right = left+length
        button = poly((left, ty), (right, ty), (right-delta, by), (left-delta, by))
        border = '#ffaf00' if n == 0 else '#00efee'
        if n == 0:
            h.draw(button, [left-delta, 0, right, 0, stops(
                (0, '#ffa200', 1), (.16, '#fb8e0d', 1), (.33, '#f87717', 1), (.44, '#f6691c', 1),
                (.53, '#f6691c', 1), (.68, '#f97617', 1), (.84, '#fc9010', 1), (1, '#ffa000', 1))])
        else:
            # Inner highlight follows just the top and left-facing bevel.
            h.draw(button, '#2c9494', .244)
            bevel_width = 12*factor
            corner = (left + bevel_width*.51, ty+bevel_width)
            vertical = poly((left, ty), (right, ty), (right-bevel_width*.72, ty+bevel_width), corner)
            slope = delta/(by-ty)
            norm = math.sqrt(1+slope*slope)
            horizontal = poly((left, ty), corner, (left-delta+bevel_width*norm, by), (left-delta, by))
            tint = fade('#00f1f0', (0, .318), (.25, .283), (.5, .185), (.79, .049), (1, 0))
            h.draw(vertical, [left, ty, left, ty+bevel_width, tint])
            h.draw(horizontal, [left, ty, left+bevel_width/norm, ty+slope*bevel_width/norm, tint])
        h.stroke(button, 1, [left-delta, 0, right, 0, fade(
            border, (0, .47), (.21, .83), (.42, 1), (.57, .99), (.79, .65), (1, .32))], align='inside')
    navigation_icons(h, compact)
    sunlight(h, *sun)


def swatch(pixel):
    r, g, b, a = map(int, pixel)
    return '#%02x%02x%02x' % (r, g, b), round(a/255, 5)


def sample_ramp(image, points):
    """A few stops along a visible, unoccluded lighting axis."""
    (x, y), (u, v) = points[0], points[-1]
    dist = max(abs(x-u), abs(y-v))
    return [x+.5, y+.5, u+.5, v+.5, [
        [round(max(abs(x-i), abs(y-j))/dist, 6), *swatch(image[j, i])] for i, j in points]]


def light_surface(h, edges, xs, ys):
    """Interpolate diffuse light; do not include sharp outside edges in the stops."""
    rows = []
    for y in ys:
        samples = []
        for x in xs:
            color, a = swatch(h.png[y, x])
            samples.append([round((x+.5)/h.w, 7), color, a])
        rows.append(dict(y=y+.5, stops=samples))
    h.asset.setdefault('surfaces', []).append(dict(clip=edges, rows=rows))


def blue_rails(h):
    """TOP51, two angled rails, a 4px dotted rhythm, and a central lens flare."""
    a = h.png
    # The broad translucent reflection and the much narrower specular highlight
    # share a ridge but have different intensity profiles above and below it.
    xs = [609, 647, 690, 748, 805, 842, 865, 880, 897, 910, 922, 932, 939, 945,
          954, 964, 978, 994, 1010, 1032, 1062, 1104, 1160, 1200, 1230, 1261, 1295]
    body = poly((652, 1), (1229, 1), (1262, 35), (1228, 71.8),
                (651, 71.8), (619, 34))
    rows = [2, 21, 29, 36, 45, 54, 60, 64, 67, 69, 70, 71]
    light_surface(h, body, xs[1:-2], rows)
    # Clean samples above the clipped shoulder where the original turns back.
    top = h.asset['surfaces'][0]['rows']
    for row in top:
        if row['y'] < 23:
            row['stops'][0][1:] = ['#00a7ff', .027]
            row['stops'][-1][1:] = ['#0000ff', .018]
    top[0]['y'] = 1
    for x1, x2, edge_x in [(606.5, 652, 619), (1227, 1296.5, 1262)]:
        h.draw(poly((x1, 71.8), (x2, 71.8), (edge_x, 34)),
               [0, 35, 0, 72, fade('#0c67dc', (0, 0), (.61, .072), (1, .23))])
    # At the outer ends the chrome turns up, ending in tangent quarter arcs.
    h.stroke('M0 51.5H593.2Q599.9 51.5 604.7 56.3L617 68.6Q621.7 73.3 628.2 73.3'
             'M1248.2 73.3Q1254.5 73.3 1259.25 68.6L1271.6 56.25Q1276.35 51.5 1283 51.5H1900',
             3, sample_ramp(a, [(x, 51) for x in [0, 90, 160, 245, 340, 454, 520, 585,
                                                    1295, 1378, 1480, 1560, 1660, 1780, 1899]]))
    light_surface(h, box(627.9, 71.5, 620.6, 6.5), xs[1:-2], [71, 72, 73, 74, 75, 76, 77])
    for flip in [False, True]:
        def pos(x):
            return (1879.65-x) if flip else x

        def cut(start, end):
            return poly((pos(start), 9.9), (pos(end), 9.9), (pos(end-15.1), 25.15), (pos(start-15.1), 25.15))

        h.draw(cut(186, 606.9), sample_ramp(a, [(round(pos(x)), 12) for x in [190, 284, 370, 427, 502, 562, 602]]))
        h.draw(cut(610, 612.15)+cut(614.55, 616.7) if not flip else
               cut(609.95, 612.15)+cut(614.2, 616.33), '#23b4eb')
        start, last = (1280.24, 1668) if flip else (210.16, 600)
        dots = ''.join(box(start+i*4, 38.31, 2.05, 2.08) for i in range(int((last-start)/4)+1))
        anchors = [1281, 1377, 1461, 1553, 1669] if flip else [211, 319, 407, 515, 599]
        h.draw(dots, sample_ramp(a, [(x, 39) for x in anchors]))


def striped_wings(h):
    """TOP28. The two wings have parallel hatching and mirrored raised tabs."""
    dy = 5 if h.key == 'main-material-028' else 0
    palette = '#0b2d49'
    base_y = dy-5
    def p(x, y):
        return x, y+base_y

    def xy(coords):
        return [p(*pair) for pair in coords]

    # The two exported groups contain separate ramps. Reading the center
    # insert from the merged cutout would apply its backing plate twice.
    edition = '大标题PSD素材' if dy else '大标题合集-64个'
    groups = ROOT / 'Photoshop按层级切图' / edition / 'TOP28 [9805]'
    accent = np.asarray(Image.open(groups / '中间点缀 [9801]/_本组.png').convert('RGBA'))
    plate = np.asarray(Image.open(groups / '底部+线条 [9773]/_本组.png').convert('RGBA'))
    if dy:
        h.draw(box(112, 0, 1651, 6), [0, 0, 0, 6, fade('#030c17', (0, .06), (1, .12))])
    # The left and right strokes do not meet at the same y or at mirrored x.
    left = [(258.4, 30.1), (560.5, 73.72), (584.4, 55.36), (648.8, 57.98), (669.65, 69.8)]
    right = [(1205.1, 69.8), (1223.3, 57.96), (1285.45, 56.7), (1309.66, 72.13), (1609.3, 30.06)]
    body = poly(*xy([(110, 6), (110, 9), *left, *right, (1763, 8), (1763, 6)]))
    body_ramp = sample_ramp(plate, [(838, y+base_y) for y in (7, 15, 24, 32, 42, 52, 61, 68)])
    h.draw(body, body_ramp, paintMask=[110, 0, 1763, 0, fade('#ffffff', (0, 0), (.072, .155),
            (.145, .43), (.235, .776), (.275, 1), (.725, 1), (.85, .44), (.92, .158), (1, 0))])
    lower = poly(*xy([*left[1:], *right[:-1], (1360, 104), (504, 104)]))
    h.draw(lower, [0, base_y+58, 0, base_y+103, fade('#050f15', (0, .54), (.28, .62),
                                                      (.48, .49), (.78, .24), (1, .11))],
           paintMask=[550, 0, 1320, 0, fade('#ffffff', (0, .87), (.07, .68), (.16, 1),
                                            (.84, 1), (.93, .68), (1, .87))])
    if dy:
        for x in (483, 1390):
            h.light(x, 76, 125, 31, fade('#050f15', (0, .32), (1, 0)),
                    paintClip=dict(d=box(0, 75.4, 1920, 29)))
    for side, start, end, mid, phase, boundary in [
            (0, 73.62, 560.55, 339, 1.92, left), (1, 1309.65, 1830.85, 1541, -3.045, right)]:
        shape = ([(start, 30.1), *left[:2], (end, 75.45), (start, 75.45)] if not side else
                 [*right[-2:], (end, 30.1), (end, 75.63), (start, 75.63)])
        wing = poly(*xy(shape))
        def wing_x(t):
            return end-(end-start)*t if side else start+(end-start)*t
        h.draw(wing, [wing_x(0), 0, wing_x(1), 0, stops(
            (0, '#0d4c6c', .18), (.145, '#0d4c6c', .30), (.32, '#0b4969', .51),
            (.51, '#0c476a', .68), (.60, '#0b4363', .665), (.72, '#093650', .578),
            (.86, '#072233', .502), (1, '#051015', .57))])
        # Phase from the first Fourier component on the corresponding PS export.
        # The gap between ribs is measured horizontally, not along the normal.
        pitch = 6.32
        ribs = []
        for i in range(math.floor(start/pitch), math.ceil((end+90)/pitch)):
            x = i*pitch+phase
            ribs.append(line(p(x-29, 29), p(x-77, 77)))
        h.stroke(''.join(ribs), 1.33, [wing_x(0), 0, wing_x(1), 0, fade('#00020b', (0, .78), (.34, .54), (.65, .49), (1, .52))], paintClip=dict(d=wing))
        low, peak, high = ((1216, 1309.66, 1663) if side else (208, 560.5, 658))
        h.stroke(line(*xy(boundary)), 1.82,
                 [low, 0, high, 0, fade('#18c5e8', (0, 0), (.08 if side else .25, .54 if side else .11), ((peak-low)/(high-low), .95), (.75 if side else .88, .10 if side else .61), (1, 0))])
    # The center field is a double trapezoid, not a curved radial highlight.
    outer = [(632.5, 6.4), (1242.8, 6.4), (1185.5, 68.3), (689.2, 68.3)]
    inner = [(652.9, 6.5), (1222.25, 6.5), (1166.6, 67.8), (708, 67.8)]
    h.draw(poly(*xy(outer))+poly(*xy(inner)), [0, dy, 0, dy+63, fade('#0a4a6c', (0, 0), (1, .73))])
    h.stroke(line(*xy([outer[0], outer[3], outer[2], outer[1]])), 1,
             [0, dy, 0, dy+63, fade('#1482b4', (0, 0), (1, .84))])
    h.draw(poly(*xy(inner)), sample_ramp(accent, [(320, y+base_y) for y in [7, 15, 22, 33, 42, 51, 61, 66]]))
    for y, width, opacity in [(68.4, 2, .76), (74.45, 1, .77)]:
        h.stroke(line(p(667, y), p(1207, y)), width, [667, 0, 1207, 0,
                 fade('#25b6d7', (0, 0), (.5, opacity), (1, 0))])
    for side in (0, 1):
        def q(x, y):
            return p(1875.75-x if side else x, y)

        def tab(*points):
            return poly(*(q(x, y) for x, y in points))

        h.draw(tab((432, 34.35), (592, 26), (578.9, 38.83)),
               [q(432, 0)[0], 0, q(592, 0)[0], 0, stops((0, '#00c9ff', 1), (1, '#0056eb', 1))])
        for x, y, w, ht, color in [(601.35, 24.6, 5.1, 16.8, '#1f455e'),
                                  (611.5, 24.55, 6.05, 17.45, '#20fcef'), (623.15, 23, 9.85, 20, '#ffab3f')]:
            slope = .94 if color == '#ffab3f' else 1.05
            h.draw(tab((x, y), (x+w, y), (x+w-ht*slope, y+ht), (x-ht*slope, y+ht)), color)
        shift = .7 if side else 0
        h.stroke(line(q(440, 41.55+shift), q(560.5, 54.7+shift)), 1.9,
                 [q(440, 0)[0], 0, q(560.5, 0)[0], 0, fade('#214983', (0, .18), (1, 1))])
        h.stroke(line(q(531.95, 51.6+shift), q(560.5, 54.7+shift)), 1.9, '#68d5dd')
        for i in range(3):
            x = 672.55+i*8.15
            h.draw(tab((x, 69.9), (x+5.6, 69.9), (x+2.25, 74), (x-3.35, 74)), '#29bde0', .26+i*.325)


STYLES = {**{'main-'+series+'-'+number: builder for series in ('material', 'set64')
             for number, builder in [('051', blue_rails), ('028', striped_wings)]},
          'main-design-001': navigation, 'main-set64-053': navigation}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=OUTPUT)
    parser.add_argument('styles', nargs='*')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for key in args.styles or STYLES:
        header = Header(key)
        STYLES[key](header)
        header.save(args.output)


if __name__ == '__main__':
    main()
