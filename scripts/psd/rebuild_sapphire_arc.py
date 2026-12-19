"""Reconstruct TOP33's fine blue line, hanging plate and central glare from group exports."""
import argparse
from pathlib import Path
import numpy as np
from rebuild_directional_headers import Header, ASSETS, line, oval, fade
from rebuild_swept_rails import Curve
from vectorize_titles import premultiplied


def contour(h,wide):
    # Preserve each edition's small offset between the shoulders, center light
    # and outer limits. Measure red contrast to ignore blue plate bias.
    if wide:
        l,r=18,1889
        bend=[(500,31),(530,32),(550,33),(560,34.5),(570,36),(580,39),(590,43),
              (600,49),(610,56),(620,63),(630,69),(640,73),(650,76),(660,78),
              (670,79),(690,80),(710,80),(750,80.5),(810,81),(954,81)]
        right=[(1100,81),(1200,80),(1230,79),(1240,79),(1250,77),(1260,75),
               (1270,72),(1280,67),(1290,60),(1300,53),(1310,46.5),(1320,41),
               (1330,38),(1340,35.5),(1350,34),(1360,33),(1450,29)]
        ks=[l,227,410,510,548,573,596,623,651,685,740,820,1084,1166,1228,1254,1280,1303,1326,1353,1400,1500,1684,r]
    else:
        l,r=54,1867
        bend=[(500,30),(550,32),(570,33.5),(580,35),(590,37),(600,40),(610,44),
              (620,50.5),(630,57.5),(640,65),(650,70.5),(660,74),(670,77),
              (680,79),(690,79),(710,80),(750,80.5),(820,81),(960,81)]
        right=[(1920-x,y) for x,y in reversed(bend[:-1])]
        ks=[l,243,447,538,570,594,616,646,674,702,753,828,1092,1167,1218,1246,1274,1304,1326,1350,1382,1473,1677,r]
    signal=premultiplied(h.png)
    wire=np.maximum(signal[:,:,0]-1,0)
    return Curve(wire,[(l,16),*bend,*right,(r,16)],ks,3,[(830,1080)])


def hanging_plate(h,wide):
    # The shorter, round left shoulder and the bevel on the right really
    # differ in the supplied smart object. Keep both tangents independent.
    x0,x1=(815.17,1091.9) if wide else (826.15,1094.04)
    s=(x1-x0)/276.73
    def x(u):
        return f'{x0+s*u:.3f}'
    edge=(f'M{x(0)} 82.69C{x(4.8)} 97.8 {x(11.21)} 113.9 {x(19.82)} 113.9'
          f'C{x(75)} 114.19 {x(206)} 114.07 {x(255.94)} 113.88'
          f'C{x(257.47)} 113.84 {x(262.98)} 110.21 {x(266.26)} 107.43'
          f'C{x(270.67)} 103.73 {x(273.12)} 94.06 {x(276.73)} 82.69')
    plate=[0,83,0,114,[[0,'#095abb',.238],[.095,'#0b4f9e',.24],[.30,'#094d9d',.463],
                      [.48,'#0d53a6',.582],[.72,'#155db0',.616],[1,'#2069ba',.635]]]
    # Carry the wash out to the two outer edges so it does not divide
    # the translucent rim down the middle on magnification.
    fill=edge.replace(x(0),x(-.97)).replace(x(4.8),x(3.83))
    fill=fill.replace(x(276.73),x(277.7)).replace(x(273.12),x(274.09))
    fill=fill.replace(x(11.21),x(9.7)).replace(x(270.67),x(272))
    h.draw(fill+'Z',plate)
    rim=[0,83,0,114,[[0,'#0458b9',.028],[.15,'#0958b5',.253],[.35,'#1264c1',.642],
                     [.60,'#1b72ce',.965],[1,'#2884e0',1]]]
    h.stroke(edge,2,rim)


def flare(h,wide):
    cx=953.2 if wide else 960.04
    scale=1 if wide else .969
    # The lens bloom and narrow core have different aspect ratios. Keep
    # both in artist space, no Gaussian blur on the line itself.
    # Fit elliptical lobes against the original premultiplied channels.
    # The narrow horizontal spike sits slightly above the blue spill.
    for rx,ry,y,colour,a in [(124.86,14.95,81.15,'#1074ff',.779),
                            (71.21,25.43,80.42,'#1a58be',.905),
                            (49.94,17.31,81.03,'#46bdff',.998),
                            (90.84,8.06,80.86,'#29feff',.815),
                            (38.41,9.53,80.84,'#52ffee',.966),
                            (22.18,7.69,80.25,'#ffebf8',1),
                            (39.88,3.08,80.36,'#fff2ff',1),
                            (11.23,6.18,80.32,'#fff7fd',.5)]:
        h.light(cx,y,rx*scale,ry,fade(colour,(0,a),(.25,a*.87),(.49,a*.47),(.75,a*.11),(1,0)))


def build(key,out):
    h=Header(key)
    wide='material' in key
    contour_line=contour(h,wide)
    l,r=map(int,contour_line.ks[[0,-1]])
    rail=contour_line.path()
    # The top plate has a vertical wash. Do not approximate the silhouette
    # with color bands; use one path sharing the very same curve as the rail.
    wash=[0,1,0,81,[[0,'#0f3a68',.031],[.028,'#0f3a68',.086],[.114,'#0e376c',.094],
                    [.28,'#0b4889',.126],[.49,'#0955ac',.17],[.69,'#0366d3',.213],
                    [.899,'#0374f2',.25],[.94,'#005fc5',.317],[1,'#005dc2',.333]]]
    h.draw(rail+f'L{r+.9} 1.5H{l-.9}Z',wash)
    # A narrow return on each end fades vertically into the canvas.
    for x,delta in [(l,-1),(r,1)]:
        h.stroke(line((x+delta,1.95),(x,15.02)),2,[0,1.95,0,15.02,
                  [[0,'#0f5bb5',0],[.51,'#125fbc',.236],[1,'#1c71cd',.54]]])
    tint=[[0,'#1f75d5',.578],[.058,'#227ada',.68],[.145,'#2987ea',.84],
          [.233,'#2d8eef',1],[.764,'#2d8eef',1],[.848,'#2987ea',.86],
          [.942,'#227ada',.68],[1,'#1f75d5',.578]]
    h.stroke(rail.replace('M',f'M{l-1} 16.0L')+f'L{r+1} 16.0',2,[l,0,r,0,tint])
    groups=([580,591,603,615],[1324,1313,1301,1289]) if wide else (
            [599,610,621,633],[1320,1309,1298,1286])
    for group in groups:
        for x,y in zip(group,[50,57,65,72]):
            h.light(x,y,11.4,11.4,fade('#d0deeb',(0,.068),(.44,.021),(1,0)))
            h.draw(oval(x,y,2),'#c2e5ff')
    hanging_plate(h,wide)
    flare(h,wide)
    h.save(out)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-authored')
    out=parser.parse_args().output
    out.mkdir(exist_ok=True,parents=True)
    for edition in ('material','set64'):
        build(f'main-{edition}-033',out)
