"""Reconstruct repeated elements and small symbols in the 62-title collection.

Coordinates include transparent export padding. Record the two independent
Photoshop layer transformations; do not force symmetry about the artboard.
"""
import numpy as np
from rebuild_navigation_details import Details
from rebuild_directional_headers import ASSETS, box, poly, swatch
from rebuild_swept_rails import surface
from vectorize_titles import premultiplied


def trim(h,d):
    h.asset['retained']+=d


def slot(h,x,y,w,height,shift):
    # The two end faces are horizontal; the shift sets the actual slope.
    points=[(x,y),(x+w,y),(x+w+shift,y+height),(x+shift,y+height)]
    colors=[]
    for t in [0,.33,.67,1]:
        q=t*.88+.06
        a=round(x+shift*q+w/2-.5)
        b=round(y+height*q-.5)
        colors.append([t,*swatch(np.median(h.png[b,a-1:a+2],axis=0))])
    h.draw(poly(*points),[0,y,0,y+height,colors])


def ticks(h):
    for mirror in (0,1):
        u=lambda x:2310-x if mirror else x
        trim(h,poly((u(410),85),(u(728),85),(u(748),107),(u(410),107)))
        for i in range(24):
            x=419.43+i*13.088
            slot(h,u(x+5.12*mirror),89.1,5.05,14.82,-14.03 if mirror else 14.03)


def luminous(h,n):
    # Intensity changes quickly across the horizontal light but slowly along
    # it. A sparse nonuniform gradient mesh follows the measured PS falloff.
    if n==11:
        x0,x1,y0,y1=395,1277,148,195
        xs=[395,439,562,643,698,727,751,768,777,785,791,795,797,799,805,811,818,829,841,876,922,972,1113,1276]
        rows=[148,151,155,158,161,163,165,166,167,168,169,170,171,172,173,174,175,176,178,181,183,186,190,194]
    elif n==23:
        x0,x1,y0,y1=224,642,153,254
        xs=[224,245,277,308,336,350,361,371,379,384,390,397,404,414,437,468,508,536,570,597,628,641]
        rows=[153,154,155,156,157,158,160,163,166,173,177,188,198,214,231,246,253]
    elif n==61:
        x0,x1,y0,y1=976,1178,108,175
        xs=[976,1014,1045,1061,1082,1096,1107,1113,1119,1124,1127,1130,1133,1136,1139,
            1142,1145,1149,1154,1161,1170,1177]
        rows=[108,114,120,125,129,132,135,137,139,141,143,145,146,147,148,149,150,
              151,153,155,157,159,161,163,166,170,174]
    d=box(x0,y0,x1-x0,y1-y0)
    trim(h,d)
    surface(h,d,rows,xs,premultiplied(h.png))


def main():
    for n in [7,11,23,61]:
        h=Details(f'main-set62-{n:03d}')
        if n==7:
            ticks(h)
        else:
            luminous(h,n)
        h.save(ASSETS/'psd-details')


if __name__=='__main__':
    main()
