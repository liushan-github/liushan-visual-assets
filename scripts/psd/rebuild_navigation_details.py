"""Replace isolated icon layers, preserving the other legacy title geometry.

Run from any directory after the Photoshop exports. The per-style output
contains a single even-odd clip for the retained artwork, and editable paths
for each replacement region, in artboard coordinates.
"""
import argparse
import json
import math
import re
from pathlib import Path
import numpy as np

from rebuild_directional_headers import ASSETS, Header, box, line, poly, oval, sunlight, fade, stops, swatch

CATALOG = {entry['id']: entry for entry in json.loads((ASSETS/'psd-titles/main/catalog.json').read_text())}
TREE = json.loads((ASSETS/'psd-title-hierarchy.json').read_text())
WHITE = '#ffffff'


def layers(nodes):
    for node in nodes:
        if node['kind'] == 'artwork':
            yield node
        else:
            yield from layers(node['children'])


def local_path(d, cx, cy, scale):
    # All coordinates are absolute pairs in a local 20-unit icon grid.
    def pt(m):
        return f'{cx+float(m[1])*scale:.3f} {cy+float(m[2])*scale:.3f}'
    return re.sub(r'(-?[0-9.]+) (-?[0-9.]+)', pt, d)


class Details(Header):
    def __init__(self, key):
        super().__init__(key)
        self.rois = []
        self.asset.pop('authoredGeometry')
        self.asset['retained'] = box(0, 0, self.w, self.h)
        self.variant = int(key[-3:]) - (52 if 'set64' in key else 0)

    def isolate(self, x, y, r, b, clear=False):
        if any(l<=x and t<=y and r<=u and b<=v for l,t,u,v in self.rois):
            return
        if any(x<u and r>l and y<v and b>t for l,t,u,v in self.rois):
            raise ValueError(f'Overlapping cut-outs in {self.key}: {x, y, r, b}')
        self.rois.append((x, y, r, b))
        window = box(x, y, r-x, b-y)
        self.asset['retained'] += window
        if clear:
            return
        # Reconstruct the panel under each glyph from the two unoccluded
        # sides. Measure the gradient axis in premultiplied color space.
        sides = self.png[y:b, [x, r-1]].astype(float)
        signal = sides.copy()
        signal[:, :, :3] *= sides[:, :, 3:]/255
        across = abs(signal[:, 1]-signal[:, 0]).mean()
        vertical = np.ptp(signal.mean(axis=1), axis=0).mean()
        if sides[:, :, 3].max() < 2:
            return
        if across > vertical:
            colors = [swatch(np.median(sides[:, i], axis=0)) for i in (0, 1)]
            paint = [x+.5, 0, r-.5, 0, [[i, *c] for i, c in enumerate(colors)]]
        else:
            colors = np.mean(sides, axis=1)
            paint = [0, y+.5, 0, b-.5, [[i/6, *swatch(colors[round(i*(b-y-1)/6)])] for i in range(7)]]
        self.draw(window, paint)

    def top7_buttons(self):
        """The four inset buttons are identical glass panels with upright glyphs."""
        compact = 'set64' in self.key
        # Artwork bounds are inset 1-2px from the PS layer effect bounds.
        corners = ((440,548,463),(560,668,583),(1320,1428,1343),(1440,1548,1463)) if compact else (
            (336,458,362),(471,593,497),(1327,1449,1353),(1462,1584,1488))
        y, end = (55.45,84.6) if compact else (116,149)
        factor = .888 if compact else 1.
        for x, right, cx in corners:
            w = right-x
            cy = (y+end)/2
            # Subtle horizontal glow, top and bottom bevel, two lens-shaped sides.
            clip = (f'M{x+.98} {y}H{right-.98}Q{right+.98} {cy} {right-.98} {end}'
                    f'H{x+.98}Q{x-.98} {cy} {x+.98} {y}Z')
            self.draw(clip, [x,0,right,0,fade('#00d6e7',(0,.03),(.48,.21),(1,.03))])
            self.draw(clip, [0,y,0,end,fade('#00d6e7',(0,.368),(.07,.21),(.26,.015),
                                             (.73,.015),(.91,.18),(1,.395))])
            # Half-pixel grid, aligned to the PS texture rather than to the outer frame.
            offset = 9.5 if compact else 6.25
            lines = ''.join(line((u,y+.75),(u,end-.75)) for u in np.arange(x+offset,right-3,9.55))
            lines += ''.join(line((x+1,v),(right-1,v)) for v in (cy-10.3,cy-.85,cy+8.7))
            self.stroke(lines,.67,WHITE,.041)
            for u in (x+1,right-1):
                self.light(u,cy,8*factor,24*factor,fade('#0defff',(0,.58),(.3,.23),(.7,.058),(1,0)))
                self.light(u,cy,.95*factor,14*factor,fade('#25faff',(0,.7),(.4,.35),(1,0)))
            # The flame's shoulders are cubic curves, not a faceted pixel outline.
            fire = local_path('M-1.85 -8.2C-1.35 -4.6 -6.1 -3.6 -6.1 1.58'
                              'C-6.1 5.1 -3.6 7.7 0.05 7.7C3.63 7.7 6.1 5.1 6.1 1.68'
                              'Q6.1 -0.6 4.45 -2.98Q3.65 -1.2 2.1 -1.06'
                              'Q2.53 -5.27 -1.85 -8.2Z',cx,cy+.48,factor)
            self.draw(fire,WHITE,stroke=dict(width=1.43*factor,join='round'))

    def top7_sides(self):
        """TOP7's cyan rails, folded side plates and central wing joints."""
        compact = 'set64' in self.key
        # The upper blue panel and its bevel turn down at different positions.
        # Their lower intersection is traced by one continuous luminous stroke.
        if compact:
            outer,mid,xmax,top,bottom = 141.7,994.5,779,37,108
            cap,tip,rise,base = 405.6,424.25,85.22,96.91
            edge,seat,trim,foot = 47.65,91.16,671.25,755.6
            face,fold,bevel = 85.58,416.15,91.02
            startx,starty,bendx,bendy,endy = 682.45,45.71,757.15,89.31,91.99
            scale=.888
        else:
            outer,mid,xmax,top,bottom = 0,960,718,95,176
            cap,tip,rise,base = 297.1,318.1,149.5,162.45
            edge,seat,trim,foot = 107,156.02,596.8,691.2
            face,fold,bevel = 149.87,309.45,156.07
            startx,starty,bendx,bendy,endy = 609.1,105,693.15,154.15,157
            scale=1.
        for flip in (False,True):
            if compact and flip:
                startx,bendx,bendy,endy=682.9,757.9,89.38,91.95
            def ux(u):
                return u if not flip else 2*mid-u
            def line7(*points):
                return line(*[(ux(x),y) for x,y in points])
            def shape(*points):
                return line7(*points)+'Z'
            def ramp(x,r,colors):
                return [ux(x),0,ux(r),0,colors]
            def sample(y,x,r):
                knots=[]
                for t in np.linspace(0,1,12):
                    u=int(ux(x+(r-x)*t))
                    value=np.median(self.png[int(y),max(0,u-2):min(self.w,u+3)],axis=0)
                    if not compact:
                        value[1:3] -= [2,2.3]
                    knots.append([round(float(t),5),*swatch(value)])
                return ramp(x,r,knots)
            lo,hi=sorted((ux(math.floor(outer)),ux(xmax)))
            self.isolate(int(lo),top,int(hi),bottom,clear=True)
            self.draw(box(lo,top,hi-lo,bottom-top),[0,top,0,bottom,
                      fade('#060105',(0,.06),(.16,.14),(.75,.14),(.93,.07),(1,.035))])
            # A separate falloff under the lower wire tracks its halo even
            # where the outer bevel fades to transparent at the ends.
            self.draw(shape((tip-8*scale,base),(xmax,base),(xmax,base+10*scale),
                            (tip-8*scale,base+10*scale)),
                      [0,base,0,base+7*scale,stops((0,'#20def2',.5),(.13,'#14adbd',.29),
                      (.28,'#0097ac',.14),(.64,'#049aae',.045),(1,'#00a3b3',0))],
                      paintMask=ramp(tip-8*scale,xmax,fade(WHITE,(0,0),(.022,1),(.84,1),(1,0))))
            self.draw(shape((outer,edge),(trim,edge),(foot,base),(tip,base),
                            (tip-10.3*scale,seat),(outer,seat)),sample(edge+1.7,outer+2,trim-2))
            # The raised facet is translucent toward the far end of the rail.
            self.draw(shape((outer,face),(fold,face),(fold+10.1*scale,bevel),
                            (foot-11*scale,bevel),(foot,base),(tip,base),
                            (tip-10.3*scale,seat),(outer,seat)),
                      ramp(outer,foot,stops((0,'#01316b',.8),(.26,'#15599d',.84),
                           (.45,'#1b69ae',1),(.67,'#1269bc',.97),(1,'#006acb',.93))))
            rail=line7((outer,rise),(cap,rise),(tip,base),(foot,base))
            # The halo is kept separate from the crisp 1.45-unit core.
            self.stroke(rail,4.15*scale,'#0eeeff',.99,
                        outerGlow=dict(color='#16d9fe',opacity=.334,radius=7.15*scale,effectOnly=True))
            self.stroke(rail,1.37*scale,ramp(outer,foot,stops(
                (0,'#063778',.51),(.19,'#0785b0',.74),(.43,'#18dbeb',.99),
                (.51,'#16f2f6',1),(.74,'#53faff',1),(.9,'#61f4ff',.86),(1,'#93e5ff',.42))))
            # The lighter decorative trapezoid shares a slope with the leading edge.
            xx,yy = (681.8,60.3) if compact else (608,120.92)
            self.draw(shape((xx,yy),(xx+46.8*scale,yy+28.3*scale),
                            (xx+29.45*scale,yy+28.3*scale),(xx,yy+10*scale)),'#cde4ff',.75)
            self.draw(shape((xx,yy+16.25*scale),(xx+20*scale,yy+28.3*scale),
                            (xx,yy+28.3*scale)),'#cae7ff',.27)
            # Reconstruct the mirrored end of the title plate to remove the
            # remaining serration along the top diagonal and its lower turn.
            wing=shape((startx+2,edge),(xmax,edge),(xmax,endy),(bendx,bendy))
            self.draw(wing,[0,edge,0,endy,stops((0,'#00275f',.92),(.36,'#003b88',.92),
                                            (.75,'#0054bb',.926),(1,'#006be3',.95))])
            crest=line7((xmax,starty),(startx,starty),(bendx,bendy),(xmax,endy))
            self.stroke(line7((startx,starty),(bendx,bendy),(xmax,endy)),4.8*scale,'#00e8f8',.99,
                        outerGlow=dict(color='#25e9f6',opacity=.64,radius=8.6*scale,effectOnly=True))
            self.stroke(line7((startx,starty),(xmax,starty)),3.25*scale,'#11beec',.9,
                        outerGlow=dict(color='#13cfe5',opacity=.37,radius=7.2*scale,effectOnly=True))
            self.stroke(crest,2.05*scale,[0,starty,0,endy,
                        stops((0,'#18bcfa',1),(.2,'#15d6e9',1),(.82,'#22dbea',1),(1,'#0ebdf4',.98))])
        self.top7_buttons()

    def amber_rails(self):
        # TOP7's three-pixel rails are sheared at the ends. Position the
        # mirror around the artwork centre (not the canvas of the compact PSD).
        compact = 'set64' in self.key
        x, y, mid, slant = (142,96,994.5,3.65) if compact else (0,161,960,4.2)
        segments = ([(x,330.15),(334.1,351.5),(355.4,372.8),(376.3,394.2),(397.35,415.4)]
                    if compact else [(x,212),(216,236),(240,260),(263.8,284),(287.7,307.9)])
        for side in (1,-1):
            def mirror(u):
                return u if side==1 else 2*mid-u
            left,right = sorted((mirror(x),mirror(math.ceil(segments[-1][1]+slant))))
            self.isolate(int(left),y,int(right),y+3,clear=True)
            for i,(a,b) in enumerate(segments):
                d=poly((mirror(a),y),(mirror(b),y),(mirror(b+slant),y+3),
                       (mirror(a+slant if i else a),y+3))
                self.draw(d,*swatch(self.png[y+1,int(mirror((a+b)/2))]))

    def rail(self):
        """Recover the smooth one-pixel outer wire from its subpixel coverage."""
        compact = 'set64' in self.key
        a, b, c, end, lo, hi = ((126, 393.7, 404.8, 538, 38, 65) if compact else
                                 (20, 321.3, 333.65, 484, 65, 94))
        for mirror in (False, True):
            img = self.png[:, ::-1] if mirror else self.png
            def ux(x):
                return self.w-x if mirror else x
            left, right = sorted((ux(a-2), ux(end)))
            self.isolate(left, lo, right, hi, clear=True)
            # Fit the outer bowed edge with a single constrained cubic in x.
            xs = np.arange(a+1, int(b)-1)
            mask = img[lo:hi, xs, 0] > 160
            weights = mask * img[lo:hi, xs, 3]
            ys = np.average(np.arange(lo, hi)[:, None]+np.full((1,len(xs)), .5), axis=0, weights=weights)
            coefs = np.polyfit((xs+.5-a)/(b-a), ys, 3)
            start, last = np.polyval(coefs, [0, 1])
            slope, slope2 = np.polyval(np.polyder(coefs), [0, 1])
            y1, y2 = (57.36, 59.9) if compact else (86.49, 89.42)
            wire = (f'M{ux(a)} {start:.4f}C{ux(a+(b-a)/3):.3f} {start+slope/3:.4f} '
                    f'{ux(b-(b-a)/3):.3f} {last-slope2/3:.4f} {ux(b)} {last:.4f}'
                    f'L{ux(c)} {y1}L{ux(end)} {y2}')
            self.stroke(wire, .96 if compact else 1.075, WHITE)
            self.stroke(line((ux(c+5), y1+1.1), (ux(end), y2+1.72)), 1,
                        [ux(c), 0, ux(end), 0, fade(WHITE, (0, .02), (1, .4))])

    def mint_accents(self):
        compact = 'set64' in self.key
        left, y, end, step = (565, 79, 964, 23.06) if compact else (496, 57, 945, 26)
        factor = .888 if compact else 1
        def px(v):
            return 567+(v-499)*factor if compact else v
        def py(v):
            return 80+(v-68)*factor if compact else v
        def shape(*coords):
            return poly(*[(px(x), py(y)) for x, y in coords])
        low, high = (37, 100) if compact else (19, 90)
        lx = 578 if compact else 509
        self.isolate(lx, low, end, high, clear=True)
        self.isolate(left, y+4, lx, high, clear=True)
        # Restore the full tonal roll-off above the dots, rather than cutting
        # the glow off at the icon bounds. No samples touch the bright line.
        levels = [low, py(26), py(30), py(32), py(34), py(36), py(42), py(51), py(63), high]
        sampled = []
        for v in levels:
            knots = []
            for x in (lx,lx+44,lx+88,lx+148,lx+212,lx+283,end):
                py_sample = max(low, min(int(v),int(py(45))))
                if v > py(45):
                    py_sample = int(py(85))
                color, alpha = swatch(np.median(self.png[py_sample, x:x+7], axis=0))
                knots.append([round((x+.5)/self.w,7),color,alpha])
            sampled.append(dict(y=v,stops=knots))
        self.asset.setdefault('surfaces', []).append(dict(clip=box(lx,low,end-lx,high-low),rows=sampled))
        line_y = 49.3 if compact else 33
        self.draw(box(lx,line_y-1.25,px(818)-lx,2.5),[lx,0,px(818),0,
                  fade('#acffea',(0,.93),(.25,.91),(.59,.43),(.86,.08),(1,0))])
        self.draw(shape((499,81),(513,68),(647,68),(655,76),(762,76),(768,70),(818,70),
                        (824,76),(915,76),(910,81)), [px(500), 0, px(914), 0,
                   stops((0, '#25b88c', 1), (.46, '#1dd9a2', 1), (1, '#13ffbd', 1))])
        self.draw(shape((678,68),(762,68),(758,72),(680,72)), [px(678), 0, px(762), 0,
                   stops((0, '#25bc91', 1), (1, '#13ffbd', 1))])
        for x in (646, 657):
            self.draw(shape((x,58),(x+5,58),(x+17,72),(x+12,72)), '#13edb1')
        for x in (915, 926):
            self.draw(shape((x,90),(x+5,90),(x+17,76),(x+12,76)), '#14dda7')
        dot_x, dot_y = (589.95, 64.85) if compact else (525, 51.12)
        for i, strength in enumerate([1, .82, .56, .34, .135]):
            cx = dot_x + step*i
            self.light(cx, dot_y, 12*factor, 12*factor,
                       fade('#29f4ce', (0, strength*.43), (.52, strength*.12), (1, 0)))
            self.draw(oval(cx, dot_y, 4*factor), '#83e9cf', strength)

    def center_lens(self):
        # Center, reflection, white line, cyan rim, and optional amber chevron.
        cx, flare, cy, rim, amber, extent = {
            'main-design-009': (960.25,122,134.5,139.6,147,108),
            'main-set64-061': (976.35,118.6,129.72,134.25,140.7,95),
            'main-design-010': (959.5,122,137.5,142.5,None,133),
            'main-set64-062': (960.9,88.8,102.8,107.3,None,116),
        }[self.key]
        scale = .89 if 'set64' in self.key else 1
        left, right = round(cx-extent), round(cx+extent)
        top, bottom = round(flare-39*scale), self.h
        self.isolate(left, top, right, bottom, clear=True)

        def path(y, rise):
            return [(left, y), (cx-rise, y), (cx, y+rise), (cx+rise, y), (right, y)]

        # The underlying cool lighting continues below both the white inset
        # and the cyan rim. Interpolate across the small diamond's footprint.
        outline = poly((left, top), (right, top), *reversed(path(rim, 8.2*scale)))
        lower = poly(*path(rim, 8.2*scale), (right, bottom), (left, bottom))
        def field(clip, levels, below):
            rows = []
            for y in levels:
                knots = []
                for u in (-extent,-extent*.77,-extent*.51,-35,-21,-13,-7,-3,0,3,7,13,21,35,extent*.51,extent*.77,extent):
                    offset = u
                    sy = min(self.h-1, int(round(y-.5)))
                    if not below and y >= cy-8.5*scale and abs(u)<13:
                        # Avoid sampling through the white keyline and insert.
                        offset = 13 if u>=0 else -13
                    if below:
                        sy = max(sy, round((amber+11*scale if amber else rim+3)))
                        if abs(u)<13:
                            offset = 13 if u>=0 else -13
                    else:
                        sy = min(sy, int(rim)-2)
                        if abs(sy+.5-cy) < 1:
                            sy = int(cy)-2
                    sx = round(cx+offset-.5)
                    color, alpha = swatch(np.median(self.png[sy,sx-1:sx+2],axis=0))
                    knots.append([round((cx+u)/self.w,7),color,alpha])
                rows.append(dict(y=round(y,3),stops=knots))
            self.asset.setdefault('surfaces', []).append(dict(clip=clip,rows=rows))
        levels = [top] + [flare+v*scale for v in (-24,-15,-10,-7,-4.5,-2.5,-1.5,-.5,.5,1.5,2.5,4.5)]
        levels += [cy-4*scale, cy-1.8*scale, cy+2*scale, rim+9*scale]
        field(outline, sorted(set(levels)), False)
        field(lower, [rim-1, rim+18*scale, rim+30*scale, rim+51*scale, bottom], True)
        # Underlight, reflected line, and a sharp white edge are separate.
        if amber:
            gold = line(*path(amber, 8.95*scale))
            hcolor = [left, 0, right, 0, fade('#ffb330', (0,.54),(.32,.97),(.5,1),(.68,.97),(1,.54))]
            self.stroke(gold, 3.1*scale, hcolor, outerGlow=dict(color='#ffbb6b',opacity=.98,radius=11*scale))
        rimline = line(*path(rim, 8.4*scale))
        self.stroke(rimline, 2.15*scale, '#53eaff', .89,
                    outerGlow=dict(color='#3ddcff',opacity=.66,radius=4*scale))
        # Keep the inner diamond hollow. A filled shape here erases the highlight.
        half = 8.05*scale
        self.stroke(line((left,cy),(cx-half,cy))+line((cx+half,cy),(right,cy)),
                    scale, '#f5ffff', .78)
        def diamond(r):
            return poly((cx,cy-r),(cx+r,cy),(cx,cy+r),(cx-r,cy))
        self.stroke(diamond(half), 1.04*scale, WHITE, .96)
        self.draw(diamond(4.3*scale), [cx,cy-4*scale,cx,cy+4*scale,
                  stops((0,'#ffccaa',1),(1,'#ffb358',1))])

    def panels(self):
        compact = 'set64' in self.key
        if self.variant == 7:
            self.top7_sides()
            return
        if self.variant in (9,10):
            self.center_lens()
        if self.variant == 10:
            self.rail()
            return
        if self.variant == 3:
            self.mint_accents()
            return
        # Common stretches of unbroken paint. Keep the thin outer strokes
        # outside these zones. Sampling only the unoccluded face preserves
        # the same smooth ramp beneath several separate icons.
        areas = {
            4: [(2, 6, 310, 41, 200), (1640, 6, 1919, 44, 1815)],
            5: [(0, 2, 393, 60, 100), (1520, 2, 1920, 60, 1860)],
            6: [(0, 63, 317, 127, None), (1602, 63, 1920, 127, None)],
            8: [(1090, 14, 1920, 101, 1432)],
            9: [(0, 69, 302, 121, 112), (1611, 69, 1920, 121, 1812)]
        } if not compact else {
            4: [(125, 6, 385, 38, 282), (1550, 6, 1824, 38, 1730)],
            5: [(122, 54, 452, 99, 250), (1490, 54, 1822, 99, 1773)],
            6: [(125, 57, 406, 112, None), (1548, 57, 1828, 112, None)],
            8: [(1100, 14, 1849, 90, 1444)],
            9: [(120, 74, 391, 119, 254), (1563, 74, 1823, 119, 1760)]
        }
        for x, y, r, b, ref in areas[self.variant]:
            self.isolate(x, y, r, b, clear=True)
            if ref:
                samples = []
                for i in range(9):
                    v = round(y+i*(b-1-y)/8)
                    color, alpha = swatch(np.median(self.png[v, ref-6:ref+6], axis=0))
                    samples.append([i/8, color, alpha])
                paint = [0, y+.5, 0, b-.5, samples]
            else:
                # The upper edge is free of the glyphs and the bottom glow.
                samples = []
                for i in range(9):
                    u = round(x+i*(r-x-1)/8)
                    color, alpha = swatch(np.median(self.png[y+2:y+5, max(x,u-2):min(r,u+3)].reshape(-1,4),axis=0))
                    samples.append([i/8, color, alpha])
                paint = [x+.5, 0, r-.5, 0, samples]
            if self.variant == 4:
                fade_x = ((x,r) if x < 480 else (r,x))
                paint[4] = [[t,c,min(1, a*1.27)] for t,c,a in paint[4]]
                self.draw(box(x, y, r-x, b-y), paint, paintMask=[fade_x[0],0,fade_x[1],0,
                          fade(WHITE, (0,.35),(.52,.75),(1,1))])
            else:
                self.draw(box(x, y, r-x, b-y), paint)
        if self.variant == 8:
            for x in ([1560, 1686] if compact else [1617.5, 1759.5]):
                t, b = (40, 79) if compact else (44, 87)
                self.stroke(line((x, t), (x, b)), 1, [0,t,0,b,fade(WHITE,(0,0),(.5,.49),(1,0))])

    def glyph(self, name, bounds):
        x, y, r, b = bounds
        w, ht = r-x, b-y
        cx, cy = (x+r)/2, (y+b)/2
        scale = w/20
        c = WHITE

        def d(path):
            return local_path(path, cx, cy, scale)

        def thin(path, weight=1.75):
            self.draw(path, c, stroke=dict(width=weight*scale, join='round', cap='round'))

        def ring(radius=9, dx=0, dy=0):
            return oval(cx+dx*scale, cy+dy*scale, radius*scale)

        if name.startswith('晴转多云'):
            # Disc bounds from the right-facing lit rim; exclude the drifting
            # cloud on its left when measuring the center.
            if not any(l<=cx<u and t<=cy<v for l,t,u,v in self.rois):
                self.isolate(x-1, y-1, r+1, b+1, clear=self.variant == 10)
            art = self.png[y:b, x:r]
            yy, xx = np.where((art[:, :, 0] >= 190) & (art[:, :, 1] > 72) & (art[:, :, 3] > 168))
            radius = ht*.291
            sunlight(self, round(x+xx.max()+.95-radius, 2), (y+float(yy.min()+yy.max())/2+.5),
                     round(radius/16.6, 4))
            return
        if name.startswith('隔离线') and self.variant == 10:
            self.isolate(x-1, y-1, r+1, b+1, clear=True)
            self.stroke(line((cx+.5, y+2), (cx+.5, b-1)), .95, [0, y+2, 0, b-1,
                        fade(WHITE, (0, 0), (.5, .98), (1, 0))])
            return
        if name == '椭圆 563' and self.variant == 4:
            self.isolate(x-1, y-1, r+1, b+1)
            self.draw(ring(8.55), [x, y, r, b, stops((0, '#ff3134', 1), (1, '#ff7774', 1))])
            return
        if name.startswith('down ') or name.startswith('bottom'):
            self.isolate(x-2, y-2, r+2, b+2)
            thin(line((x+.6, y+1), (cx, b-1), (r-.6, y+1)), 2.05)
            return
        if name not in ('shut_circle', '关机', 'question-circle', 'distributed', 'piechart (1)', 'all',
                        'layer', 'set-circle', 'dingwei', 'icon_notice', 'temperature', 'windSpeed',
                        'water-source') and not (name == '图层 2' and self.variant == 10):
            return
        self.isolate(x-2, y-2, r+2, b+2, clear=self.variant == 10)
        if self.variant in (6,7,9):
            # Common PS glyphs are shared, but the two collections have
            # different artboard scales and slightly different pin offsets.
            compact = 'set64' in self.key
            if name == 'question-circle':
                cx+=.105 if compact else .15
                cy-=.14 if compact else .19
                thin(ring(9.05),1.74)
                thin(d('M-2.37 -2.38C-2.32 -5.09 2.3 -5.3 2.3 -2.31'
                       'C2.3 -0.45 -0.2 -0.17 -0.2 1.65'),1.61)
                self.draw(ring(1.025,-.2,4.42),WHITE)
                return
            if name == 'distributed':
                cx-=.25 if compact else 0
                cy+=.29 if compact else .06
                scale=.888 if compact else 1.
                thin(d('M-6.55 -6.14L-8.28 -6.14L-9.45 8.9L9.58 8.9L8.5 -6.14L-1.8 -6.14'
                       'M-8.5 0.58L-0.33 0.58L-0.22 -6.14M-0.33 0.58L2.36 8.84'
                       'M0.65 3.7L3.43 1.11L8.94 1.11'),1.81)
                self.draw(d('M-4.08 -3.12C-4.45 -3.12 -7.29 -5.66 -7.29 -7.44'
                            'C-7.29 -11.44 -0.89 -11.44 -0.89 -7.44'
                            'C-0.89 -5.73 -3.82 -3.12 -4.08 -3.12Z')
                          +ring(1.36,-4.08,-7.46), WHITE)
                return
            if name == 'shut_circle':
                cx+=0 if compact else .10
                cy+=.15 if compact else -.24
                thin(d('M-3.75 -8.39C-13.09 -4.14 -9.90 9.17 0 9.17'
                       'C9.90 9.17 13.09 -4.14 3.75 -8.39M0 -9.2L0 .83'),1.77)
                return
            if name in ('windSpeed','water-source','temperature'):
                c = '#ffff00' if self.variant==6 else WHITE
                if self.variant==9:
                    self.light(cx,cy,18*scale,18*scale,
                               fade('#05f9ed',(0,.32),(.44,.17),(.74,.032),(1,0)))
                if name=='water-source':
                    scale=ht/20
                    thin(d('M0 -8.85Q-3.82 -5.53 -3.82 -2.53C-3.82 2.39 3.82 2.39 3.82 -2.53'
                           'Q3.82 -5.53 0 -8.85ZM-5.4 2.96C-6.83 6.26 6.83 6.26 5.4 2.96'
                           'M-9.19 4.31C-10.72 10.56 10.72 10.56 9.19 4.31'),1.83)
                    return
                if name=='temperature':
                    thin(d('M2.88 -7.07C2.88 -10.15 7.15 -10.15 7.15 -7.07L7.15 1.69'
                           'C10.71 4.48 8.84 9.06 5.01 9.06C1.03 9.06 -0.6 4.48 2.88 1.69Z'
                           'M5.02 -2.63L5.02 4.67M.04 -5.17C-5.28 -5.17 -6.92 2.24 -2.29 4.58'
                           'M0 -9.3L0 -7.89M-6.72 -6.53L-5.62 -5.38M-9.13 0L-7.82 0M-6.69 6.54L-5.57 5.41'),1.63)
                    self.draw(ring(1.99,5,5.14),c)
                    return
                # Each blade has a rounded outer lobe and straight inner sides.
                blade=[(-5.05,-.98),(-5.05,-5.21),(-5.05,-8.49),(-1.49,-8.98),(-1.49,-.98)]
                for _ in range(4):
                    a,b0,c0,u,v=[(cx+t*scale,cy+q*scale) for t,q in blade]
                    thin(line(a,b0)+f'Q{c0[0]} {c0[1]} {u[0]} {u[1]}L{v[0]} {v[1]}Z',1.84)
                    blade=[(-q,t) for t,q in blade]
                return
        if name == 'dingwei':
            c = '#b9f7ff' if self.variant == 8 else WHITE
            scale = ht/24
            self.draw(d('M0 12C-2 10 -10 2 -10 -2C-10 -15.2 10 -15.2 10 -2C10 2 2 10 0 12Z')
                      +ring(4.05, 0, -2.05), c)
        elif name == 'icon_notice':
            self.draw(d('M-1.8 -8Q0 -12 1.8 -8Q7 -6 7 -1L7 4L9 6L9 7L-9 7L-9 6L-7 4L-7 -1Q-7 -6 -1.8 -8Z'
                        'M-2.4 8L2.4 8Q0 12 -2.4 8Z'), c)
        elif name in ('shut_circle', '关机'):
            thin(d('M-3.5 -8C-13.4 -3.8 -9.8 9.5 0 9.5C9.8 9.5 13.4 -3.8 3.5 -8M0 -9.5L0 1'))
        elif name == 'question-circle':
            thin(ring(9.05))
            thin(d('M-2.5 -3.2C-2.2 -6.4 3.2 -6 2.7 -2.5C2.5 -1 0 -1 0 1.2'))
            self.draw(ring(1.05, 0, 4.6), c)
        elif name == 'distributed':
            thin(d('M-8 -5L-9 8L9 8L7.6 -5L-1 -5M1 -5L1 2L3.4 8M-8 1L1 1L4 -0.5L8 -0.5'))
            self.draw(d('M-4 -1C-16 -12 7 -12 -4 -1Z')+ring(1.35, -4, -6), c)
        elif name == 'layer':
            thin(d('M0 -8.8L8.5 -3L0 3L-8.5 -3ZM-6 1L-8.5 3L0 8.8L8.5 3L6 1'))
        elif name == 'piechart (1)':
            thin(ring(8.8)+d('M0 -8.5L0 0L8.5 0M0 0L6.1 6.1'), 1.56)
        elif name == 'all':
            self.stroke(''.join(box(cx+u*scale, cy+v*scale, 7*scale, 7*scale)
                                for u in (-8.7, 1.7) for v in (-8.7, 1.7)), 1.72*scale, c)
        elif name == 'set-circle':
            teeth = []
            for n in range(6):
                for deg, dist in ((-13, 9.3), (13, 9.3), (23, 7.35), (37, 7.35)):
                    t = math.radians(30+60*n+deg)
                    teeth.append((cx+dist*scale*math.cos(t), cy+dist*scale*math.sin(t)))
            thin(poly(*teeth)+ring(2.95), 1.77)
        elif name == '图层 2':
            thin(ring(4.3, 0, -4)+d('M-9 9L-9 7Q-9 3 -5 3L5 3Q9 3 9 7L9 9'), 2.05)
        else:
            c = '#ffff00' if self.variant == 6 else WHITE
            if name == 'windSpeed':
                blade = [(-5, -1.1), (-5, -9), (-1.1, -9), (-1.1, -1.1), (-5, -1.1)]
                # Four curved vanes around a hollow hub, all clockwise.
                for _ in range(4):
                    points = [(cx+scale*u, cy+scale*v) for u,v in blade]
                    tip = points[2]
                    thin(line(points[0]) + f'Q{points[1][0]} {points[1][1]} {tip[0]} {tip[1]}'
                         + line(*points[2:]).replace('M', 'L'), 1.68)
                    blade = [(-v, u) for u,v in blade]
            elif name == 'temperature':
                thin(d('M3 -7C3 -10 7 -10 7 -7L7 2C12 5 8 10 5 9C1 9 -1 5 3 2Z'
                       'M5 -3L5 5M-1 -6C-8 -5 -8 5 -1 6M-7 -6L-6 -5M-9 0L-8 0M-7 6L-6 5'), 1.3)
                self.draw(ring(1.55, 5, 5.4), c)
            else:
                thin(d('M0 -8C-3 -4 -4 -3 -3.3 -1C-2 3 2 3 3.3 -1C4 -3 3 -4 0 -8Z'
                       'M-5.4 2C-8 6 8 6 5.4 2M-8 4C-13 10 13 10 8 4'), 1.63)


def build(key, folder):
    h = Details(key)
    h.panels()
    if h.variant == 7:
        h.amber_rails()
    ox, oy = CATALOG[key]['sourceBounds'][:2]
    for node in layers(TREE[key]):
        x, y, r, b = node['bounds']
        h.glyph(node['name'], (x-ox, y-oy, r-ox, b-oy))
    if not h.paths:
        raise ValueError(key)
    h.save(folder)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ASSETS/'psd-details')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for series, first in [('design', 3), ('set64', 55)]:
        for i in range(first, first+8):
            if i in (4,56):
                continue
            build(f'main-{series}-{i:03d}', args.output)


if __name__ == '__main__':
    main()
