"""Rebuild the 002 marker rows and utility icons on their original artboards."""
import math
import re
import numpy as np

from rebuild_navigation_details import Details, ASSETS, box, line, oval, poly

BLUE = '#0077ff'
INK = '#d5e4fa'


def tracks(h, compact):
    # Draw the two open tracks per side with true parallel diagonals.
    # Their tails retain the opacity falloff sampled along the long run.
    scale, offset = (.90535,78.9) if compact else (1,0)

    def point(x,y):
        return x*scale+offset,y

    def route(*pts):
        return poly(*(point(x,y) for x,y in pts))

    for right in (False,True):
        if right:
            h.isolate(1243 if compact else 1285,12,1920,62,clear=True)
            path = route((1288,44),(1317.5,44),(1323.5,50),(1340,50),
                         (1373.5,16),(1820,16),(1820,18),(1374.35,18),
                         (1340.85,52),(1322.65,52),(1316.65,46),(1288,46))
            inset = route((1289,36),(1334.6,36),(1354.55,15.65),
                          (1355.95,17.05),(1335.45,38),(1289,38))
            tab = route((1319,44),(1329,44),(1332.55,48),(1322.55,48))
            start,end,y = 1375,1819,16
        else:
            h.isolate(0,12,631 if compact else 610,62,clear=True)
            path = route((76,18),(521.75,18),(555.25,52),(572.75,52),
                         (578.75,46),(608,46),(608,48),(579.6,48),
                         (573.6,54),(554.4,54),(520.9,20),(76,20))
            inset = route((607,38),(560.65,38),(540,17.05),
                          (538.6,18.45),(559.8,40),(607,40))
            tab = route((567.15,44),(577.15,44),(573.55,48),(563.55,48))
            start,end,y = 77,520,18
        samples = []
        for t in np.linspace(0,1,17):
            x = int(point(start+t*(end-start),y)[0])
            samples.append([float(t),BLUE,round(float(h.png[y,x,3])/255,4)])
        h.draw(path,[point(start,y)[0],0,point(end,y)[0],0,samples])
        h.draw(inset+tab,BLUE)


def panel_marks(h, compact):
    # The background opacity varies horizontally through both chevron groups.
    for right in (False,True):
        x = ((1108 if right else 757) if compact else (1137 if right else 749))
        scale = (.905 if compact else 1)*(-1 if right else 1)
        end = x+scale*31
        h.isolate(math.floor(min(x,end))-3,42,math.ceil(max(x,end))+3,70)
        gradient = [x,0,end,0,[[0,'#002b5c',1],[.33,'#00428d',1],
                               [.65,'#005dc8',1],[1,BLUE,1]]]
        for step in (0,10,20):
            origin = x + scale*(step+.79)
            h.draw(line((origin,46),(origin+9.35*scale,56.06),(origin,66.08)),
                   gradient,stroke=dict(width=1.88 if compact else 1.97,cap='round',join='round'))

    # The long bar sits over the transition from translucent to opaque glass.
    start = 796 if compact else 792
    h.isolate(start,24,906,30,clear=True)
    colors = []
    for x in (*range(start,852,6),905):
        rgb = '#01389b'
        colors.append([round((x-start)/(905-start),5),rgb,round(float(h.png[24,x,3])/255,4)])
    h.draw(box(start,24,906-start,6),[start,0,905,0,colors])
    scale, offset = (.90535,78.9) if compact else (1,0)
    for i, x in enumerate((795,856,864,873,881,890,898)):
        h.draw(box(offset+x*scale,25,(53 if i==0 else 5)*scale,3), BLUE if i%2 else '#ffffff')


def hatching(h, compact):
    # Fit the position of each PS parallelogram independently from fractional
    # coverage. The pitch varies slightly, but all 42 edges share one slope.
    x, r = (763, 1101) if compact else (756, 1128)
    h.isolate(x, 4, r, 13, clear=True)
    sections = []
    for row in h.png[5:12, x:r, 3].astype(float)/255:
        spans = np.flatnonzero(np.diff(np.r_[False, row>.5, False])).reshape(21, 2)
        sections.append([(x+i+2-row[max(0,i-2):i+2].sum(),
                          x+j-2+row[j-2:j+2].sum()) for i,j in spans])
    samples = np.asarray(sections)
    shift = (samples[0]-samples[-1]).mean()*7/12
    h.draw(''.join(poly((u+shift,5), (v+shift,5), (v-shift,12), (u-shift,12))
                   for u,v in samples.mean(axis=0)), BLUE)


def rings(h, compact):
    # Each side contains 20 ellipse layers. The two dim rings next to the
    # outermost one overlap by one unit in the source. Preserve both.
    scale, offset = (.90535, 78.9) if compact else (1, 0)
    levels = {(39,427):.3, (39,428):.5, (39,516):.5, (48,447):.5, (48,469):.3, (48,497):.5}
    for mirror in (False, True):
        def position(x):
            return offset + scale*(1896-x if mirror else x)
        u,v = sorted((position(419),position(525)))
        h.isolate(math.floor(u)-4,34,math.ceil(v)+4,53,clear=True)
        for y, centers in [(39,[419,427,428,436,447,456,488,506,516,525]),
                           (48,[419,437,447,456,469,478,488,497,516,525])]:
            for p in centers:
                x = position(p)
                opacity = levels.get((y,p),1)
                h.draw(oval(x,y,3*scale,3)+oval(x,y,scale,1), BLUE, opacity)


def sun(h, compact):
    x,scale = (1477,.92) if compact else (1544,1)
    y = 46.1
    h.isolate(x-14,32,x+14,60,clear=True)
    h.draw(oval(x,y,6*scale,6)+oval(x,y,4*scale,4), INK)
    for i in range(8):
        angle = i*math.pi/4
        def point(radius):
            return x+math.cos(angle)*radius*scale,y+math.sin(angle)*radius
        h.draw(line(point(8.65),point(10.75)), INK,
               stroke=dict(width=1.97, join='round', cap='round'))


def fit_icon(d, x, y, scale):
    """Apply the independent horizontal transform to absolute XY pairs."""
    def point(m):
        return f'{x+float(m[1])*scale:.4f} {y+float(m[2]):.4f}'
    return re.sub(r'(-?[0-9.]+) (-?[0-9.]+)', point, d)


def account(h, compact):
    x,scale = (1604.5,.875) if compact else (1685,1)
    h.isolate(x-14,32,x+14,60,clear=True)
    # The lower arc is part of the silhouette, avoiding a seam at the collar.
    edge = oval(x,46,12*scale,12)
    relief = ('M-8 7.6C-7.4 5.2 -3.05 6.1 -2.84 3.44L-2.84 1.16'
              'Q-4.12 0.35 -4.12 -2.6L-4.12 -4.45'
              'C-4.12 -10.08 3.99 -10.08 3.99 -4.45L3.99 -2.6'
              'Q3.99 0.42 2.84 1.16L2.84 3.44'
              'C3.05 6.1 7.4 5.2 8 7.6'
              'C12.2 3.16 12.02 -3.81 7.56 -8.01'
              'C3.32 -12.01 -3.32 -12.01 -7.56 -8.01'
              'C-12.02 -3.81 -12.2 3.16 -8 7.6Z')
    h.draw(edge+fit_icon(relief,x,46,scale),INK)


def calendar(h, compact):
    x,scale = (195,20/22) if compact else (128,1)
    h.isolate(x-13,34,x+13,56,clear=True)
    outline = fit_icon(
        'M-9 1.76L-7 1.76L-7 1C-7 -0.34 -4.76 -0.34 -4.76 1L-4.76 1.76'
        'L4.76 1.76L4.76 1C4.76 -0.34 7 -0.34 7 1L7 1.76L9 1.76'
        'Q10.9 1.76 10.9 3.66L10.9 16Q10.9 17.96 9 17.96L-9 17.96'
        'Q-10.96 17.96 -10.96 16L-10.96 3.66Q-10.96 1.76 -9 1.76Z', x,36,scale)
    h.draw(outline+box(x-9.16*scale,42,18.38*scale,10.38),INK)
    h.draw(''.join(box(x+(i-1.86)*scale,y,3.72*scale,2.28)
                   for i in [-5.5,.14,5.54] for y in (44.12,48.07)),INK)


if __name__ == '__main__':
    for compact in (False,True):
        h = Details('main-set64-002' if compact else 'main-material-002')
        for detail in (tracks, hatching, rings, sun, account, calendar, panel_marks):
            detail(h,compact)
        h.save(ASSETS/'psd-details')
