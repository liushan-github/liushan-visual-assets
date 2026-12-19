"""Redraw the TOP6 folded emblem, trim, dial and thermometer in both editions."""
import argparse
from pathlib import Path

import numpy as np

from rebuild_directional_headers import ASSETS, box, line, poly, oval, stops, fade, swatch
from rebuild_navigation_details import Details


def folds(h, compact):
    # The two exports have the same height but different x transforms.
    scale = 37/41 if compact else 1
    def x(u):
        return (183 if compact else 44) + (u-44)*scale
    left, right = round(x(15)), round(x(111))
    h.isolate(left, 43, right, 83, clear=True)
    # The wave behind the logo peeks out on either side.
    for u in (16,19,22,25,28,31,34,37,40,88,90,92,95,98,101,104,107,110):
        ix = round(x(u))
        band = h.png[45:73,ix-1:ix+2,3].max(axis=1).astype(float)
        peaks = np.flatnonzero((band>=np.roll(band,-1)) & (band>np.roll(band,1)) & (band>16))
        for row in sorted(peaks,key=lambda j: -band[j])[:3]:
            intensity = round(min(.401,band[row]/234),3)
            h.light(ix+.15,45.5+int(row),1.49*scale,2.09,
                    fade('#f8e498',(0,intensity),(.58,intensity*.54),(1,0)))
    paint = [0,51,0,78,stops((0,'#ffffff',1),(.21,'#fff9d5',1),
                              (.5,'#ffec80',1),(.82,'#ffdf2a',1),(1,'#ffd900',1))]
    faces = [
        [(44,54.4),(57.05,50.72),(57.05,74.62),(44,70.8)],
        [(54.05,75.76),(58.65,76.03),(58.65,59.9),(65.28,57.98),(65.28,75.17),(54.05,78.15)],
        [(62.12,51.72),(73.1,54.22),(73.1,71.8),(66.81,69.9),(66.81,56.5),(62.12,56.73)],
        [(72.16,73.34),(74.8,73.16),(74.8,57.3),(85.12,55.27),(85.12,74.07),(72.16,77.15)],
    ]
    paths = [poly(*[(x(u),v) for u,v in face]) for face in faces]
    for path in paths:
        # Separate backlighting for each leaf, so inner edges stay sharp.
        h.draw(path, '#ffdb16', outerGlow=dict(color='#ffdf26', opacity=.88,
                                              radius=5.3, effectOnly=True))
    for path in paths:
        h.draw(path, paint)
    for path in (paths[0], paths[2], paths[3]):
        h.draw(path, '#c19604', outerGlow=dict(color='#382301', opacity=.48,
                                              dx=.21, dy=1.38, radius=2.0, effectOnly=True))
        h.draw(path, paint)

    cx = 178.79 if compact else 39.87
    h.isolate(int(cx)-8,83,int(cx)+18,98,clear=True)
    h.stroke(oval(cx,90.98,4.9*scale,4.9),1.98,'#fdd701',.4)
    h.draw(box(cx+5.65*scale,90,int(cx)+18-(cx+5.65*scale),2), '#fbd402',.16)


def trim(h, compact):
    # Recover the glow behind the regular sequence of dashes from the clear
    # rows immediately above and below them. Keep the full-width stroke axis.
    start,end=(171,1117) if compact else (31,1075)
    h.isolate(start,29,end,37,clear=True)
    rows = []
    for y,src in [(29,28),(37,37)]:
        stops_x = []
        for u in range(start,end+16,16):
            sample = np.median(h.png[src,u-5:u+6],axis=0)
            color, alpha = swatch(sample)
            stops_x.append([u/h.w,color,alpha])
        rows.append(dict(y=y,stops=stops_x))
    h.asset.setdefault('surfaces', []).append(dict(clip=box(start,29,end-start,8),rows=rows))
    hair = '#ba9e00'
    blocks = (173.22,478.03,781.85,1085.87) if compact else (33.52,370.18,705.82,1041.52)
    pitch = 2.24 if compact else 2.45
    for left in blocks:
        h.draw(''.join(box(left+i*pitch,29.73,pitch*.632,6.59) for i in range(13)), hair)
    rulers = (216.5,520.5,824.66) if compact else (81.58,417.21,752.94)
    dx = 22.931 if compact else 25.31
    for left in rulers:
        h.draw(''.join(box(left+i*dx,32.8,.44*dx,2)+box(left+(i+.538)*dx,32.8,.183*dx,2)
                       for i in range(11)), hair)


def gauges(h,compact):
    scale = .905 if compact else 1
    tx,clock = (1582.33,1745.09) if compact else (1589.99,1769.92)
    for cx,col in [(tx, '#5bdcf6'),(clock,'#00ffea')]:
        h.isolate(int(cx)-19,39,int(cx)+20,76,clear=True)
        disc = oval(cx,56.85,12.9*scale,12.97)
        h.draw(disc,[cx-9,47,cx+9,66,fade(col,(0,.223),(.58,.071),(1,0))])
        h.stroke(disc,.97,[cx-10,46,cx+9,67,
                           fade(col,(0,.97),(.41,.35),(.65,.65),(1,.95))])
    u,v = clock+.62,56.57
    h.stroke(oval(u,v,5.36*scale,5.39),1.94,'#00ffea')
    h.draw(line((u,53.98),(u,v),(u+3.07*scale,v)), '#00ffea',
           stroke=dict(width=1.48,join='round',cap='round'))
    # Use a bulb with a continuous arc rather than intersecting two circles.
    x = tx+.96*scale
    path = (f'M{x-2.02*scale} 56.38V52.1A{2.02*scale} 2.1 0 0 1 {x+2.02*scale} 52.1'
            f'V56.38A{3.55*scale} 3.55 0 1 1 {x-2.02*scale} 56.38Z')
    cyan = '#00c7ff'
    h.stroke(path,1.39,cyan)
    h.draw(oval(x,59.33,1.43*scale,1.43),cyan)
    h.draw(box(x-.67*scale,53,1.34*scale,6.36),cyan)
    for y in (51,53.16,55.34):
        h.draw(box(x-4.93*scale,y,2.48*scale,1.03),cyan)


def build(key, folder):
    h = Details(key)
    compact = 'set64' in key
    folds(h,compact)
    trim(h,compact)
    gauges(h,compact)
    h.save(folder)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-details')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for key in ('main-set64-006','main-material-006'):
        build(key,args.output)
