"""Reconstruct the engraved diagonal texture and purple shoulder curves."""
import numpy as np
import cv2
from rebuild_navigation_details import Details
from rebuild_swept_rails import Curve, surface
from rebuild_directional_headers import ASSETS, Header, poly, line, oval, box, fade, stops
from vectorize_titles import premultiplied


def texture():
    h=Details('main-set62-033')
    src=premultiplied(h.png)
    # The dark groove repeats at x+y = 2 (mod 4). The relief fades at
    # the lips, so recover both the crest and trough on each sample row.
    levels=[4,8,14,22,31,42,49,55,61,66,69,72,74,76,78,80,81]
    xaxis=[420,493,580,667,720,752,786,821,856,890,936,990,1065,1120,1140,1174,
           1215,1270,1326,1379,1420,1460,1520,1570,1620,1680,1745,1812,1870]
    # The two shoulders reflect across x=1135.5. The secondary rim is
    # continuous where the texture runs into the lower glass surface.
    edge=('M471 6.1C570 11.1 671 17.8 742 31.9C768 37.1 785 41.1 810 50.75'
          'C868 73.15 908 79 1030 79H1241C1363 79 1403 73.15 1461 50.75'
          'C1486 41.1 1503 37.1 1529 31.9C1600 17.8 1701 11.1 1800 6.1')
    clip=edge+'V4H471Z'
    h.asset['retained']+=clip
    colors=src.copy()
    # Sample only the bright phase of the diagonal texture, keeping
    # samples clear of the bright rim even close to the two tips.
    for y in levels:
        left=round(np.interp(y+3,[4,7,11,18,22,29,38,47,55,61,68,73,76,78],
                               [470,491,560,640,680,725,770,800,820,840,870,900,935,1020]))
        for x in xaxis:
            anchor=min(2271-left-7,max(left+5,x))
            q=anchor+(3-y-anchor)%4
            colors[y,x]=np.median(src[min(y,76),q-4:q+5:4],axis=0) if y<=76 else colors[76,x]
    surface(h,clip,levels,xaxis,colors)
    grooves=''.join(line((i,0),(i-84,84)) for i in range(470,1885,4))
    h.draw(grooves,[0,4,0,82,stops((0,'#010a19',.49),(.7,'#02122a',.45),
           (.91,'#071f3b',.4),(1,'#1a4277',.20))],
           stroke=dict(width=.65),paintClip=dict(d=clip))
    h.stroke(edge,2.05,[471,0,1800,0,stops((0,'#214f77',.68),(.25,'#1d5e9c',1),
             (.5,'#1e7cd8',.98),(.75,'#1d5e9c',1),(1,'#214f77',.66))])
    for cx,cy in [(745.5,68.55),(760.55,70.4),(777.42,71.53),(792.52,73.4)]:
        for x in (cx,2271-cx):
            h.isolate(int(x)-4,int(cy)-3,int(x)+5,int(cy)+4)
            h.draw(oval(x,cy,2.43),'#1864bd',outerGlow=dict(radius=2.4,color='#146fde',opacity=.34))
    # Reconstruct the very narrow peak from each scanline so neither
    # end of the cyan specular band terminates on an old contour.
    flare=box(991,79,300,12)
    h.asset['retained']+=flare
    surface(h,flare,list(range(79,91)),[991,1008,1026,1048,1064,1080,1092,1104,
            1114,1125,1137,1144,1154,1167,1178,1193,1208,1225,1245,1268,1291],src)
    # Both curved arrows on the refresh key have the same outline.
    h.isolate(1027,91,1053,114)
    h.draw('M1031.1 100.48Q1033.24 91.4 1043.83 93.68L1044.3 92.32'
           'Q1044.65 91.1 1045.65 92.4L1049.1 98.05Q1049.7 98.97 1048.45 99.21'
           'L1041.45 100.91Q1040.9 100.94 1041.12 99.92L1041.75 98.02'
           'Q1035.1 95.01 1031.1 100.48Z'
           'M1049.14 103.64Q1047 112.72 1036.41 110.44L1035.94 111.8'
           'Q1035.59 113.02 1034.59 111.72L1031.14 106.07Q1030.54 105.15 1031.79 104.91'
           'L1038.79 103.21Q1039.34 103.18 1039.12 104.2L1038.49 106.1'
           'Q1045.14 109.11 1049.14 103.64Z','#e4f2ff')
    h.save(ASSETS/'psd-details')


def purple():
    h=Header('main-set62-028')
    src=premultiplied(h.png)
    g=src[:,:,1]
    front=[(187,18),(650,18),(689,19),(710,21.3),(730,27.4),(750,35.8),(770,47.3),
           (790,63.7),(800,73.2),(820,89),(840,100),(860,107),(880,112),(909,113.7),
           (1395,113.7),(1420,111),(1450,101.5),(1470,92),(1490,77.5),(1510,59.4),(1530,44),
           (1550,32.5),(1570,25.5),(1600,19.6),(1628,18),(2108,18)]
    curve=Curve(g,front,[187,345,555,657,698,734,771,796,821,850,880,911,977,1335,
                          1397,1430,1465,1506,1537,1580,1632,1757,1981,2108],4,[(187,246),(2070,2108)])
    signal=np.maximum(g-cv2.GaussianBlur(g,(1,15),0),0)
    left=Curve(signal,[(209,20),(222,24.5),(230,28),(248,38),(263,50),(275,61),(290,72),
                       (304,79.5),(326,87),(352,91),(379,91.6),(817,91.6)],
               [209,238,269,304,338,366,476,716,817],4)
    right=Curve(signal,[(1480,91.5),(1920,91.5),(1950,89.7),(1970,84.5),(2000,69.4),
                       (2018,55.6),(2030,44.8),(2050,31.8),(2066,24.2),(2079,20)],
                [1480,1670,1886,1924,1951,1983,2011,2036,2079],4)
    for i,(wing,x1,x2) in enumerate([(left,209,817),(right,1480,2079)]):
        top=wing.path()+f'L{x2} 17H{x1}Z'
        glass=src.copy()
        for x in range(x1,x2+1):
            y=max(23,int(np.interp(x+.5,wing.x,wing.height))-2)
            glass[y:,x]=src[y-1,x]
            glass[:21,x]=src[21,x]
            # Remove the intersecting luminous foreground before extending
            # the rear panel. The two panels converge at different heights.
            m=min(x,2290-x)
            if m>628:
                a=np.interp(m,[628,700,770,810,817],[1,.77,.39,.05,0])
                glass[:,x]=src[:,620]*a
                glass[:22,x]=src[22,620]*a
                glass[88:,x]=src[87,620]*a
        if not i:
            for x1a,x2a in [(309,390),(448,529)]:
                glass[:,x1a:x2a]=np.linspace(glass[:,x1a],glass[:,x2a],x2a-x1a,axis=1)
        xs=sorted({*range(x1,x2,22),x2})
        surface(h,top,[17,26,42,57,69,81,87,92],xs,glass)
        h.light(376 if not i else 1916,92,161,32,fade('#b6aaeb',(0,.064),(.56,.03),(1,0)))
        h.stroke(wing.path(),2.38,[x1,0,x2,0,stops(*[(t if not i else 1-t,c,a) for t,c,a in
              ([(0,'#6d30de',0),(.07,'#7e3dea',.54),(.19,'#9e6ded',.95),(.3,'#9e71ed',1),
                (.6,'#834fec',1),(.87,'#622ec7',.58),(1,'#461789',0)][::1 if not i else -1])])])
    body=curve.path(dy=.15)+'L2108 1H187Z'
    plate=src.copy()
    for x in range(187,2109):
        y=int(np.interp(x+.5,curve.x,curve.height))
        plate[y-9:,x]=src[y-10,x]
    xs=sorted(set([188,225,347,479,642,682,710,736,755,775,796,808,833,850,873,901,958,1087,
                     1210,1351,1401,1435,1455,1480,1501,1524,1548,1592,1628,1751,1925,2054,2107]))
    surface(h,body,[1,7,15,21,29,37,51,66,81,94,100,105,110,115],xs,plate)
    shine=[(0,'#390e8c',.25),(.065,'#6933dd',.97),(.21,'#8656f1',1),
           (.256,'#b391ff',1),(.302,'#f6edff',1),(.37,'#945afd',1),(.5,'#662ede',1),
           (.624,'#965bf8',1),(.703,'#fbf7ff',1),(.747,'#ad8afa',1),(.87,'#672add',1),(1,'#481783',.06)]
    h.draw(curve.path(dy=-4.25),[187,0,2108,0,fade('#6a2be4',(0,0),(.22,0),(.34,.31),(.65,.3),(.8,0),(1,0))],
           stroke=dict(width=7.2),paintClip=dict(d=body))
    h.stroke(curve.path(),2.49,[187,0,2108,0,stops(*shine)])
    # Location and weather icons. Do not bake their shadows into the panel.
    for d in ['M348.7 67.6L340 59A11.5 11.5 0 1 1 357.4 59Z'+oval(348.7,52.7,3.6),
              'M478.8 68C468.6 68 469 55.7 477.6 53.5Q478.5 47.3 484.3 48.8'
              'C488.6 42.5 498.2 45.2 498.7 53.4C506 57 504.3 68 497 68Z']:
        h.draw(d,'#8f68d9',outerGlow=dict(radius=12,color='#9964fc',opacity=.61))
        h.stroke(d,.62,'#c190fc',.85)
    h.save(ASSETS/'psd-authored')


if __name__=='__main__':
    texture()
    purple()
