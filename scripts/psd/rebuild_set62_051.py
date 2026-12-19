"""Reconstruct group 51's faceted badges, three tabs and dotted connections.

All coordinates refer to the 2307 x 92 text-free Photoshop export.
"""
import numpy as np

from rebuild_directional_headers import ASSETS, box, poly, line, oval, fade, swatch
from rebuild_navigation_details import Details


def surface(h, top, bottom, x, width=5, extra=()):
    """Sample a vertical material profile in an unobstructed column.

    Preserve the abrupt transitions at the edges of the glass strips.
    """
    ys = sorted(set(range(top,bottom,3)) | {top,bottom-1} |
                {y for y in (37,38,39,40,41,59,60,61,63,64,71,72,73,74,*extra) if top<=y<bottom})
    stops = []
    for y in ys:
        value = np.median(h.png[y,x:x+width],axis=0)
        if x==1348 and y in (59,60):
            value = np.median(h.png[y,1188:1197],axis=0)
        stops.append([round((y-top)/(bottom-top-1),5),*swatch(value)])
    return [0,top+.5,0,bottom-.5,stops]


def hexagon(x,y,w,h):
    return poly((x,y-h/2),(x+w/2,y-h/4),(x+w/2,y+h/4),
                (x,y+h/2),(x-w/2,y+h/4),(x-w/2,y-h/4))


def emblem(h):
    h.isolate(289,33,336,74,clear=True)
    # Use columns outside the shadow, interpolating the underlying blue flare.
    h.draw(box(289,33,47,41),surface(h,33,74,287,5,(65,66,67,68,69,70)))
    h.light(311.5,54,19,20,fade('#000b36',(0,.45),(.54,.35),(.7,.10),(.87,.012),(1,0)))
    h.draw(hexagon(311.5,52,23,26),[0,39,0,65,
        [[0,'#01eaed',1],[.25,'#09c6ef',1],[.55,'#1598f2',1],
         [.79,'#1d77f6',1],[1,'#1f69f8',1]]])


def tabs(h):
    h.isolate(1589,33,2030,66,clear=True)
    h.draw(box(1589,33,441,33),surface(h,33,66,1589))
    for index,(x,marker) in enumerate(((1599.4,1632),(1740.4,1765),(1879.4,1909))):
        d=poly((x,60.5),(x+19.6,38.5),(x+140.6,38.5),(x+121,60.5))
        if index:
            h.stroke(d,1,'#3c6bc0')
        else:
            # The active tab has a stronger upper bevel and a translucent fill.
            h.draw(d,[0,39,0,60,[[0,"#65e7ff",.50],[.4,"#51bffe",.50],[1,"#379bee",.50]]])
            h.stroke(d,1,'#3c6bc0',.41)
        h.draw(hexagon(marker,49,12,14),[0,42,0,56,
            [[0,'#1f60f6',1],[.32,'#1680f2',1],[.65,'#09c3ef',1],[1,'#00ebed',1]]])


def dotted_rows(h):
    # The original PS stroke has a 3.647 px pitch. Model the individual
    # points to retain the dash phase on both sides of each change in slope.
    dots = []
    for start,y,count in [(1069.73,74.5,60),(1300.72,60,45),
                          (1477.74,47.5,25),(1387.72,70.5,36)]:
        dots.extend((start+3.647*i,y) for i in range(count))
    for x,y,count in [(1284.9,74.5,5),(1461.2,60,5),(1387.7,70.5,3)]:
        dots.extend((x+2.57*i,y-2.59*i) for i in range(1,count+1))
    h.draw(''.join(oval(x,y,.61) for x,y in dots),'#9ad5ff',.76)


def bridge(h):
    # Clear the connector in one piece and rebuild both slanting junctions.
    h.isolate(1066,33,1579,78,clear=True)
    h.draw(box(1066,33,513,45),surface(h,33,78,1348,21,(58,62,73)))
    left = [(1066.5,78),(1081,63.5),(1144,63.5),(1154,53.5),(1242,53.5),(1262.5,33)]
    right = [(1509.5,78),(1530.5,57),(1555.5,57),(1579,33.5)]
    for pts,edge,x in ((left,1066,1051),(right,1579,1585)):
        # The outer translucent glass sits over the same background bands.
        # Compose its RGBA stops analytically to avoid doubling opacity.
        glass = surface(h,33,78,x)
        for item in glass[4]:
            y=33+round(44*item[0])
            bg = np.median(h.png[y,1188:1197] if y in (59,60) else h.png[y,1348:1369],axis=0)/255
            desired = np.median(h.png[y,x:x+5],axis=0)/255
            alpha = (desired[3]-bg[3])/(1-bg[3])
            color = (desired[:3]*desired[3]-bg[:3]*bg[3]*(1-alpha))/max(.001,alpha)
            item[1:] = swatch(np.r_[np.clip(color,0,1),alpha]*255)
        h.draw(poly((edge,78),*pts,(edge,33)),glass)
        edge_line = pts if edge==1066 else [(1515.5,72),*pts[1:]]
        h.stroke(line(*edge_line),1,'#00e8e6',.35)
    h.draw(poly((1249,54),(1269,34),(1289,34),(1269,54)),[0,34,0,54,
           [[0,'#1e60f5',.5],[.5,'#10a6f0',.5],[1,'#01e7ed',.5]]])
    h.draw(poly((1086,60),(1092,53),(1154.5,53),(1147.5,60)),
           [0,53.5,0,59.5,[[0,'#3a9bea',1],[.5,'#5bcfff',.34],[1,'#4bb5ff',.75]]])
    dotted_rows(h)


if __name__ == '__main__':
    header = Details('main-set62-051')
    emblem(header)
    tabs(header)
    bridge(header)
    header.save(ASSETS/'psd-details')
