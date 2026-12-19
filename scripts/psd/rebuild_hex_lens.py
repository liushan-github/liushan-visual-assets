"""Rebuild the isometric wire lattice, tapered cyan rails and lens of style 4.

Both source documents contain a different placement of the same ornament.
Retain the navigation marks and transition into the existing outer panels at
full-width sections of the rail. All vector coordinates are local to the artboard.
"""
import argparse
import math
from pathlib import Path

import numpy as np

from rebuild_navigation_details import ASSETS, Details, CATALOG, TREE, layers
from rebuild_directional_headers import box, line, poly, fade, stops, swatch, num


class Lens:
    def __init__(self, h):
        self.h = h
        self.compact = 'set64' in h.key
        self.cx, self.scale, self.dy = (974.4, .888, .24) if self.compact else (958, 1, 0)
        self.l, self.r = (562, 1386) if self.compact else (494, 1422)
        self.clip = {'d': box(self.l, 0, self.r-self.l, h.h)}
        h.isolate(self.l, 0, self.r, h.h, clear=True)

    def x(self, x):
        return round(self.cx + self.scale*(x-958), 4)

    def y(self, y):
        return round(y*self.scale+self.dy, 4)

    def p(self, x, y):
        return self.x(x), self.y(y)

    def rail(self, y):
        def pt(x, v):
            return f'{num(self.x(x))} {num(self.y(y+v))}'
        start = f'M{self.l} {self.y(y)}'
        end = f'L{self.r} {self.y(y)}'
        if y >= 95:
            start = (f'M{self.l} {self.y(y-21.7)}L{pt(518,-11.9)}'
                     f'C{pt(537,-4.25)} {pt(555,0)} {pt(583,0)}')
            end = (f'L{pt(1333,0)}C{pt(1361,0)} {pt(1379,-4.25)} {pt(1398,-11.9)}'
                   f'L{self.r} {self.y(y-21.7)}')
        return (start + f'L{pt(857.7, 0)}'
                f'C{pt(864, 0)} {pt(868.8, -.8)} {pt(876.4, -2.79)}'
                f'L{pt(898.4, -8.45)}C{pt(905.7, -10.32)} {pt(910, -11)} {pt(916.5, -11)}'
                f'L{pt(999.5, -11)}C{pt(1006, -11)} {pt(1010.3, -10.32)} {pt(1017.6, -8.45)}'
                f'L{pt(1039.6, -2.79)}C{pt(1047.2, -.8)} {pt(1052, 0)} {pt(1058.3, 0)}'
                +end)

    def background(self):
        # Mask out the PS wire, specular highlights and pointer before fitting
        # the broad colour field. Two smooth ramps meet underneath the thick
        # lower rail. They preserve the abrupt change in panel transparency.
        h = self.h
        a = h.png.astype(float)
        yy, xx = np.indices(a.shape[:2])
        x = (xx+.5-self.cx)/self.scale + 958
        y = (yy+.5-self.dy)/self.scale
        z = np.abs(x-958)
        slope = np.clip((z-50)/43, 0, 1)
        def outer(dist):
            t = np.maximum(dist-375, 0)
            return np.where(t < 65, .002818*t*t, 11.9 + (t-65)*.4083)
        baseline = 87 + slope*11 - outer(z)
        valid = ((abs(y-baseline) > 2.6) & (abs(y-baseline+10) > 1.45)
                 & (abs(y-baseline-13) > 1.65)
                 & ~((z > 335) & (y > 37) & (y < 58) & (a[...,0] > 28))
                 & ~((z < 215) & (abs(y-85.8) < 1.95))
                 & ~((z < 75) & (y > 89) & (y < 94))
                 & ~((z < 27) & (abs(y-128) < 14)))
        boundary = self.rail(98)+f'L{self.r} 0H{self.l}Z'
        xs = [self.l+1] + [self.x(958+offset) for offset in
              (-441, -417, -396, -372, -346, -310, -267, -221, -168, -132, -105, -82, -63, -49, -36, -24,
               -15, -8, -3, 4, 10, 18, 28, 42, 56, 72, 92, 121, 156, 206, 265, 309, 346, 372, 396, 417, 441)] + [self.r-1]
        surfaces = h.asset.setdefault('surfaces', [])
        for upper, levels in [(True, [0, 2, 4, 11, 22, 32, 44, 55, 64, 71, 76, 80, 83, 86, 90, 94, 98, 101]),
                              (False, [84, 89, 94, 97, 101, 105, 109, 113, 118, 128, 142, 160])]:
            clip = boundary if upper else boundary+self.clip['d']
            visible = valid & ((y < baseline) if upper else (y > baseline))
            rows = []
            for level in levels:
                row = []
                for u in xs:
                    sx = int(u)
                    rail = 87 + 11*np.clip((abs(u-self.cx)/self.scale-50)/43, 0, 1)
                    rail -= outer(abs(u-self.cx)/self.scale)
                    at = min(level, rail-3) if upper else max(level, rail+3)
                    v = min(h.h-1, int(self.y(at)))
                    if level in (0, 2, 4):
                        v = level
                    if not upper and abs(u-self.cx) < 28 and level > 113:
                        v = int(self.y(112 if level < 125 else 144))
                    rx = 4 if abs(u-self.cx) < 80 else 9
                    ry = 0 if level < 6 else 2
                    for extra in (0, 3, 6):
                        roi = np.s_[max(v-ry-extra, 0):v+ry+1+extra, sx-rx:sx+rx+1]
                        pixels = a[roi][visible[roi]]
                        if len(pixels):
                            break
                    if not len(pixels):
                        pixels = a[v, sx:sx+1]
                    # The compact document often encodes the same light as
                    # darker RGB with higher alpha. Interpolate premultiplied
                    # light first so partial coverage cannot create black pits.
                    quantile = 33 if level < 74 else 47
                    color = np.percentile(pixels, quantile, axis=0)
                    if color[3] > 0:
                        signal = pixels[:, :3]*pixels[:, 3:]
                        color[:3] = np.clip(np.percentile(signal, quantile, axis=0)/color[3], 0, 255)
                    row.append([round((u+.5)/h.w, 7), *swatch(np.rint(color))])
                rows.append(dict(y=min(h.h, self.y(level)) if level else 0, stops=row))
            surfaces.append(dict(clip=clip, rows=rows))

    def lattice(self):
        # The horizontal repeat is six cells per placed cube layer. A shifting
        # half-cell alternates between levels. Each centre has four diagonals
        # and a single continuous axial wire, not a bitmap pattern tile.
        h = self.h
        pitch, cy, step = (20.89, 38.5, 18.64) if self.compact else (23.45, 43.45, 20.98)
        strokes = []
        for row in range(-2, 3):
            v = cy + row*step
            for col in range(-15, 15):
                u = self.cx + pitch*(col + (.5 if row%2 == 0 else 0))
                dx, dy = pitch/2, step/3
                strokes.append(line((u, v-2*dy), (u, v+2*dy)))
                strokes.append(line((u-dx, v-dy), (u+dx, v+dy)))
                strokes.append(line((u-dx, v+dy), (u+dx, v-dy)))
        mask = [self.x(610), 0, self.x(1306), 0, fade('#ffffff', (0, .03), (.14, .74), (.23, 1),
                                             (.77, 1), (.86, .76), (1, .03))]
        h.stroke(''.join(strokes), round(1.08*self.scale, 4),
                 [0, self.y(2), 0, self.y(84), fade('#d7f5ff', (0, 0), (.14, .019), (.35, .064),
                   (.5, .086), (.64, .071), (.84, .035), (1, 0))],
                 paintMask=mask, paintClip=self.clip)

    def rays(self):
        h = self.h
        def beam(a, b, weight, colour, opacity, glow=False):
            p, q = self.p(*a), self.p(*b)
            h.stroke(line(p, q), round(weight*self.scale, 4), [*p, *q, fade(colour,
                   (0, 0), (.28, opacity*.43), (.68, opacity), (.92, opacity*.7), (1, 0))],
                   paintClip=self.clip)
            if glow:
                dx, dy = q[0]-p[0], q[1]-p[1]
                h.light(round(p[0]+dx*.6, 3), round(p[1]+dy*.6, 3), round(math.hypot(dx, dy)*.49, 3),
                        4.8, fade(colour, (0, opacity*.49), (.55, opacity*.18), (1, 0)),
                        round(math.degrees(math.atan2(dy, dx)), 4), paintClip=self.clip)

        for a, b, width, tint, strength in [
                ((944, 0), (866, 96), 1.7, '#abffe6', .29),
                ((905, 23), (885, 45), 2, '#ffe2ab', .107),
                ((929, 22), (874, 79), .92, '#66fff4', .15),
                ((957, 4), (892, 86), .8, '#a5fff7', .25),
                ((964, 1), (914, 81), 1.45, '#6ffdfa', .19),
                ((965, 3), (936, 85), 1.7, '#fff3e1', .22),
                ((981, 5), (1000, 85), 1.72, '#fff1e3', .24),
                ((983, 8), (1016, 87), 1.42, '#79f9ed', .17),
                ((994, 8), (1040, 98), .84, '#9effed', .28),
                ((1000, 16), (1066, 98), 1.7, '#d2ffde', .29),
                ((1009, 33), (1070, 83), 1.1, '#4ffff4', .13),
                ((1011, 10), (1138, 92), 1.27, '#54fff8', .095),
                ((1026, 13), (1186, 96), 1.4, '#bdfff7', .17),
                ((1035, 8), (1256, 98), .9, '#63f4f6', .1),
                ((922, 6), (728, 102), 1.05, '#90e5ff', .091),
                ((914, 10), (706, 93), .9, '#9cfbff', .11),
                ((938, 10), (821, 89), 1.14, '#54fff8', .11),
                ((864, 18), (526, 81), 2, '#7fffd8', .10),
                ((846, 16), (641, 64), 2.15, '#fff099', .086),
                ((1077, 9), (1402, 70), 1.9, '#70ffd9', .12),
                ((1070, 7), (1272, 53), 1.47, '#ffee90', .11),
                ((780, 57), (741, 80), 1.61, '#68fff3', .25),
                ((1137, 55), (1177, 80), 1.87, '#66fff6', .32),
                ((1025, 75), (1043, 60), 2.3, '#b9fcdf', .28),
                ((853, 62), (873, 78), 1.6, '#68fff4', .17),
                ((957, 81), (969, 111), 1.28, '#6efefe', .097),
                ((930, 65.8), (1012, 65.8), 1.85, '#ffe8c5', .207)]:
            beam(a, b, width, tint, strength, width > 1.3)
        for x, y, radius in [(1053, 70, 2.1), (1060, 78.5, 2.7), (841, 71, 1.6), (855, 71, 1.9)]:
            h.light(*self.p(x, y), radius, radius, fade('#bdeae6', (0, .29), (1, 0)))
        h.draw(box(self.x(968), self.y(9), 5.9*self.scale, 29*self.scale), [0, self.y(9), 0, self.y(38),
                fade('#ffb3aa', (0, 0), (.68, .06), (1, .21))])

    def highlights(self):
        h = self.h
        def horizontal(tint, center, strength):
            return [self.l, 0, self.r, 0, fade(tint, (0, 0), (.078, 0), (.15, .2), (.3, .58),
                    (.4, strength), (.5, center), (.6, strength), (.72, .56), (.85, .20), (.922, 0), (1, 0))]
        # The paired chevrons occupy their own Photoshop layers. Their
        # slants converge at the same angle on both sides of the panel.
        for left, width, opacity in [(508.8, 17.2, .34), (540.5, 16.3, .19), (570.1, 16.3, .09)]:
            for mirror in (False, True):
                pts = [(left, 40), (left+width, 40), (left+width+20.4, 54.1), (left+20.4, 54.1)]
                h.draw(poly(*[self.p(1916.6-x if mirror else x, y) for x, y in pts]), '#dbfff9', opacity)
        h.stroke(self.rail(87.94), round(1.91*self.scale, 4), horizontal('#dcffff', .8, .83))
        h.stroke(self.rail(98), round(4.02*self.scale, 4), [self.l, 0, self.r, 0, stops(
            (0, '#11faff', .98), (.36, '#04feff', 1), (.5, '#01ffff', 1),
            (.64, '#04feff', 1), (1, '#11faff', .98))])
        h.stroke(self.rail(110.98), round(1.93*self.scale, 4), [self.l, 0, self.r, 0,
               fade('#18f7ff', (0, .86), (.041, .44), (.1, .055), (.19, 0), (.81, 0), (.9, .055), (.959, .44), (1, .86))])
        h.stroke(self.rail(110.98), round(1.85*self.scale, 4), [self.x(800), 0, self.x(1116), 0,
               fade('#20faff', (0, 0), (.17, .024), (.31, .39), (.5, .29), (.69, .39), (.83, .024), (1, 0))])
        h.draw(poly(*[self.p(*point) for point in [(908,89), (1008,89), (1027,94), (889,94)]]),
               [0, self.y(89), 0, self.y(94), fade('#c8ffff', (0,.32), (.29,.53), (.75,.66), (1,.39))])
        # Concentric cyan and warm-white highlights have independent axes.
        for rx, ry, opacity, hue in [(185, 7, .20, '#00fcff'), (125, 3.4, .36, '#13ffff'),
                (84, 1.64, 1, '#ffffff'), (45, 2.3, .38, '#ffffff'),
                (20, 7.7, .59, '#ccffee'), (7.6, 6.65, 1, '#ffffff')]:
            h.light(*self.p(956.3, 85.77), round(rx*self.scale, 4), round(ry*self.scale, 4),
                    fade(hue, (0, opacity), (.29, opacity*.93), (.65, opacity*.46), (1, 0)))
        h.light(*self.p(956.3, 85.65), 32*self.scale, 3.25*self.scale,
                fade('#ffffff', (0, .91), (.19, .86), (.5, .36), (1, 0)))
        h.light(*self.p(957.5, 98), 54*self.scale, 11*self.scale,
                fade('#16fef7', (0, .177), (.39, .14), (1,0)))
        h.light(*self.p(956.5,85.7), 2.4, 8.6, fade('#ffffff', (0,1), (.5,.83), (1,0)), -24)
        h.light(*self.p(958.1,127.4), 24.2*self.scale, 15.3*self.scale,
                fade('#f6c586', (0, .37), (.31, .233), (.65, .043), (1, 0)))
        h.draw(poly(self.p(943.5,123.12), self.p(972.5,123.12), self.p(958,133.25)), '#ffc105')


def build(key, output):
    h = Details(key)
    h.panels()
    ox, oy = CATALOG[key]['sourceBounds'][:2]
    for layer in layers(TREE[key]):
        x, y, r, b = layer['bounds']
        h.glyph(layer['name'], (x-ox, y-oy, r-ox, b-oy))
    lens = Lens(h)
    lens.background()
    lens.lattice()
    lens.rays()
    lens.highlights()
    h.save(output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ASSETS/'psd-details')
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    for title in ('main-design-004', 'main-set64-056'):
        build(title, options.output)
