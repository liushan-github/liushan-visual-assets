"""Geometric rebuilds of the slotted TOP44 and TOP46 headers.

The two editions share the same Photoshop group exports at native size.
Small left/right differences in each group are retained individually.
"""
import argparse
from pathlib import Path
import numpy as np
from rebuild_swept_rails import surface
from vectorize_titles import premultiplied
from rebuild_directional_headers import Header, ASSETS, poly, line, oval, fade


def flash(h,x,y):
    for rx,ry,c,a in [(352,33,'#268bfc',.18),(247,13,'#269fff',.25),
                      (156,5.45,'#49ffff',.96),(96,4.3,'#81ffff',.98),
                      (38,2.24,'#ffffff',1),(14,1.65,'#ffffff',1)]:
        h.light(x,y,rx,ry,fade(c,(0,a),(.18,a*.94),(.55,a*.31),(1,0)))


def slots(h,x,y,step,number,width,height,sign,colour,alpha):
    for i in range(number):
        u=x-step*i*sign
        d=height*sign
        w=width*sign
        h.draw(poly((u,y),(u+w,y),(u+w+d,y+height),(u+d,y+height)),colour,alpha[i])


def circuits(h):
    # The original glass differs in opacity along the horizontal axis.
    # Read its interior directly, extending under the independently drawn
    # bevel. This avoids adding the glass and its own glow twice.
    src=premultiplied(h.png)
    xs=[115,125,198,328,461,504,572,617,648,659,670,681,696,731,779,815,854,879,901,
        918,931,942,952,962,972,987,1000,1021,1054,1090,1160,1215,1228,1241,1254,
        1292,1342,1424,1514,1630,1744,1790]
    for x in xs:
        end=round(np.interp(x,[115,649,687,1222,1254,1793],[22,22,66,66,28,28]))
        src[end+1:,x]=src[end,x]
    surface(h,'M115 .85H1793V30.4H1258Q1253.37 30.4 1250.46 33.72L1224.34 64.72'
              'Q1221.47 68.37 1217.15 68.37H693.08Q689.27 68.37 686.68 65.02'
              'L654.76 27.69Q652.1 24.42 648.35 24.37H115Z',
              [1,2,5,11,17,21,23,26,28,31,36,44,50,56,60,63,65,66,68],xs,src)
    for x in (605,1303):
        h.light(x,67,303,46,fade('#0050fe',(0,.15),(.7,.053),(1,0)))
    h.light(953,68.6,679,8.3,fade('#0074ff',(0,.42),(.59,.16),(.84,.06),(1,0)))
    h.light(953,68.45,669,2.9,fade('#0096ff',(0,.99),(.54,.22),(.76,.072),(1,0)))
    edge=('M115 24.37H648.35Q652.1 24.42 654.76 27.69L686.68 65.02'
          'Q689.27 68.37 693.08 68.37H1217.15Q1221.47 68.37 1224.34 64.72'
          'L1250.46 33.72Q1253.37 30.4 1257.65 30.4H1793')
    h.stroke(edge,1.52,[115,0,1793,0,fade('#13c0ef',(0,.018),(.28,.354),(.44,.49),
                                                 (.67,.54),(.87,.26),(1,.029))])
    fall=[1,.973,.942,.867,.785,.68,.56,.46,.34,.249,.17,.1,.04]
    slots(h,639.12,41.89,11.68,13,5.67,10.09,1,'#20aaed',fall)
    slots(h,1269.67,43.07,11.68,13,6.24,10.38,-1,'#20aaed',fall)
    for start,corner,drop,ring,tail,nose,tiny,sign in [
        (115,465.61,491.04,668.55,283,460.93,475.54,1),
        (1794,1443.76,1418.44,1240.74,1626,1448.42,1434.02,-1)]:
        h.stroke(line((start,39.51),(corner,39.51),(drop,65.43),(ring-4.0*sign,65.43)),1.02,
                 [start,0,ring,0,fade('#1a9ef5',(0,0),(.67,.68),(1,.976))])
        h.stroke(oval(ring,65.53,3.98),1.05,'#1c9ef9')
        h.stroke(line((tail,48.53),(nose,48.53),(tiny-2.07*sign,61.35)),1.03,
                 [tail,0,tiny,0,fade('#1ca7f8',(0,0),(.7,.69),(1,.96))])
        h.stroke(oval(tiny,63.55,3.06),1.05,'#1b9ef9')
    h.light(952,68.2,140,3.9,fade('#45eaff',(0,.98),(.42,.63),(1,0)))
    h.light(951.65,68.16,55,2.36,fade('#ffffff',(0,1),(.35,.78),(1,0)))


def blue_tabs(h):
    # Side ribbons become transparent beyond the lower corners.
    h.draw('M115.5 55.58H187Q203 55.58 217 44.5Q231 34.25 248 34.25H593L626 67L671 70L692 87H1210L1235 70H1275L1314 34.25H1594'
           'Q1612 34.25 1628 47Q1640 55.58 1658 55.58H1795V89H115.5Z',
           [0,34,0,89,fade('#0aa1f3',(0,.13),(.72,.03),(1,0))])
    h.light(953,86.4,533,22,fade('#005aff',(0,.085),(.64,.035),(1,0)))
    h.light(953,86.5,505,3.4,fade('#047aff',(0,.19),(.69,.15),(1,0)))
    # The dark top rail, broad lower lip and central blue overlay.
    top=('M624.7 3.25Q639 3.25 650.6 14.94L697.12 61.53Q709.2 73.31 726 73.31'
         'H1179.5Q1196.9 73.31 1208.74 61.33L1255.77 14Q1266.3 3.25 1282.72 3.25')
    h.draw('M115.56 2.1L624.7 2.42Q639.5 2.42 651.24 14.29L697.12 61.53'
           'Q709.2 73.31 726 73.31H1179.5Q1196.9 73.31 1208.74 61.33L1255.13 13.36'
           'Q1265.96 2.42 1282.72 2.42L1794.83 2.1V11.1H1540Q1527 11.1 1519 20'
           'L1511 28Q1504 36.89 1494 36.89'
           'H1315Q1310 36.89 1305.94 41.35L1279 66.2Q1274.6 70.75 1269 70.75H1237'
           'Q1230 70.75 1225 75.8L1217 83.8Q1213.6 87.44 1208.7 87.44H696.9'
           'Q692.4 87.44 688.8 83.85L680.3 75.5Q675.5 70.75 669.2 70.75H637.8'
           'Q631.87 70.75 627.24 67.76L600.08 41.18Q595.61 37.18 590.6 37.18H421'
           'Q401 37.18 393 27.3L385 19.05Q377.21 11.1 363.85 11.1H115.56Z',
           [0,2,0,87,[[0,'#0c96ef',0],[.13,'#0c96ef',.142],[.38,'#0ca3f5',.418],
                       [.81,'#0baafa',.76],[1,'#0aadff',.863]]])
    pane=('M667.23 31.59L697.12 61.53Q709.2 73.31 726 73.31H1179.5'
          'Q1196.9 73.31 1208.74 61.33L1238.22 31.51Q1232.1 31.4 1225 25'
          'L1211 11.01Q1201 1 1187 1H716Q702 1 692.2 10.65L677.6 25.21'
          'Q672.9 29.73 667.23 31.59Z')
    # Derive the central blue glass from a clear column between the tabs.
    paint=[]
    for y in [2,5,10,15,21,26,32,36,44,53,61,68,71]:
        r,g,b,a=map(int,h.png[y,775])
        paint.append([(y-2)/69,f'#{r:02x}{g:02x}{b:02x}',round(a/255,4)])
    h.draw(pane,[0,2,0,71,paint])
    h.stroke(top,1.83,[0,4,0,74,fade('#03d5ff',(0,0),(.45,.49),(1,1))])
    for s in (1,-1):
        def mx(x):return x if s==1 else 1906.87-x
        def route(segments):
            return ''.join(command+' '.join(f'{mx(x):.3f} {y}' for x,y in pts) for command,*pts in segments)
        brim=route([('M',(394,35.41)),('L',(590.6,35.41)),('Q',(596.32,35.41),(600.59,39.46)),
            ('L',(627.55,66.38)),('Q',(631.87,70.75),(637.8,70.75)),('L',(669.2,70.75)),
            ('Q',(675.5,70.75),(680.3,75.5)),('L',(688.8,83.85)),('Q',(692.4,87.44),(696.9,87.44))])
        h.stroke(brim,3.77,[mx(394),0,mx(697),0,[[0,'#0faaf1',0],[.447,'#19acf2',.035],
               [.625,'#9dd8f4',.749],[.77,'#b1defe',.948],[.93,'#e2efff',1],[1,'#bfe4ff',1]]])
        trace=route([('M',(124,43.86)),('L',(425.12,54.47)),('Q',(439,54.8),(449.42,64.71)),
            ('Q',(460.9,75.3),(477.5,75.3)),('L',(619.97,75.3)),('Q',(628,75.3),(634.71,80.81)),
            ('Q',(642,86.51),(650.22,86.51)),('L',(696.92,86.51))])
        h.stroke(trace,1.04,[mx(124),0,mx(701),0,[[0,'#05c9fb',0],[.45,'#05c9fb',.94],
                                                    [.8,'#06c2ff',.993],[1,'#06a8ff',1]]])
    h.stroke('M696.9 87.44H1209.97',3.77,[697,0,1210,0,[[0,'#bfe4ff',1],[.18,'#07baff',1],
                                            [.83,'#16c5ff',1],[1,'#bfe4ff',1]]])
    for x,t in [(116,229.7),(1793.6,1629.6)]:
        k=6 if x<t else -6
        h.draw(poly((x,17),(t,17),(t-k,23),(x,23)),[x,0,t,0,fade('#04bdfd',(0,.01),(1,.5))])
    for x,s in [(577.61,1),(1337.81,-1)]:
        slots(h,x,44.65,17.47,7,8.72,14.7,s,'#1ce7ef',[1,1,.924,.809,.694,.591,.515])
    h.light(952.3,87,236,27,fade('#65baff',(0,.218),(.54,.071),(1,0)))
    flash(h,952.38,86.88)
    h.light(953.4,86.9,62,2.35,fade('#fffaff',(0,1),(.3,.8),(1,0)))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-authored')
    out=parser.parse_args().output
    out.mkdir(exist_ok=True,parents=True)
    for edition in ('material','set64'):
        for key,f in [('044',circuits),('046',blue_tabs)]:
            item=Header(f'main-{edition}-{key}')
            f(item)
            item.save(out)
