"""Subpixel construction of the two editions of tabs 41–52.

A slanted slot has different coverage across its edges and end faces.
Measure the two axes separately, rather than sharpening the entire panel.
"""
from pathlib import Path
import argparse
import json
from rebuild_navigation_details import Details
from rebuild_directional_headers import ASSETS, poly, stops, fade

FOCUS={}


def window(h,name,x,y,w,d):
    FOCUS.setdefault(h.key,[]).append([name,x,y,w,d])


def slot(h,x,y,w,height,slope,ink,alpha,softness=.78):
    # Constant s = x - slope*y defines a long edge. The short edges
    # and the inclined ones have independent, continuous falloffs.
    v=softness*(1+slope*slope)**.5
    sx=x-v/2
    span=w+v
    d=span/(1+slope*slope)
    ramp=v/span
    first=y-softness/2
    last=y+height+softness/2
    e=softness/(last-first)
    shape=poly((sx-slope*softness/2,first),(sx+span-slope*softness/2,first),
               (sx+span+slope*(last-y),last),(sx+slope*(last-y),last))
    h.draw(shape,[sx,y,sx+d,y-slope*d,fade(ink,(0,0),(ramp,alpha),(1-ramp,alpha),(1,0))],
           paintMask=[0,first,0,last,fade('#ffffff',(0,0),(e,1),(1-e,1),(1,0))])


def chevrons(h):
    # Both sets shift together by five units in the compact layout.
    dx=-5 if 'set64' in h.key else 0
    for side in (1,-1):
        x=(601.65 if side==1 else 1300.85)+dx
        left=(551 if side==1 else 1281)+dx
        h.isolate(left,25,left+66,48,True)
        for j,alpha in enumerate([1,.604,.306,.106]):
            u=x-side*14.21*j
            half=8.93-(.38 if j==3 else 0)
            wide=6.17-(1.18 if j==3 else 0)
            def point(t,s):
                return u+t*side,36.72+s
            h.draw(poly(point(0,0),point(half*.96,-half),point(half*.96+wide,-half),
                        point(wide,0),point(half*.96+wide,half),point(half*.96,half)),
                   '#0482ff',alpha)
        window(h,'左向箭头组' if side==1 else '右向箭头组',left-16,10,98,62)


def gold_pointers(h):
    for i,x in enumerate([318.23,492.24,1517.26,1690.34]):
        y=44.14
        opacity=1 if i==2 else .502
        h.isolate(int(x)-4,32,int(x)+22,57,True)
        h.draw(poly((x,35.12),(x+7.05,35.12),(x+18.1,43.71),
                    (x+7.0,53.46),(x,53.46),(x+11.14,43.71)),
               [0,35.12,0,53.46,stops((0,'#40affd',opacity),(1,'#217cfa',opacity))])
        h.draw(poly((x,y-4.47),(x+5.33,y-.19),(x,y+4.43)),'#ffbd0a',opacity)
        window(h,'金色指针 '+str(i+1),int(x)-22,19,62,57)


def blue_tabs(h):
    # Clear the tilted aperture without touching the surrounding curved trim.
    for side,origin in [(1,546.52),(-1,1350.21)]:
        def xy(x,y):
            return origin+side*(x+.927*(y-47)),y
        h.asset['retained']+=poly(xy(-2.2,45),xy(60,45),xy(60,68.61),xy(-2.2,68.61))
        for i,(x,tint) in enumerate(zip([.02,16.94,33.11,48.55],
                                        ['#0e5fff','#0b7eff','#07a4ff','#05ceff'])):
            slot(h,origin+side*x-(10.11 if side<0 else 0),47.07,10.11,20.54,.928*side,tint,1,1.17)
        window(h,'左四条斜槽' if side==1 else '右四条斜槽',529 if side==1 else 1256,23,119,57)


def trapezoids(h):
    for i,(l,r,u,v,t,b) in enumerate([(521.68,591.5,511.02,599.29,47.83,62.45),
                                       (1298.61,1368.66,1290.98,1379.11,47,61.84)]):
        x=int(u)-5
        h.asset['retained']+=poly((l-1,t-1.65),(r+1,t-1.65),(v+2.9,b+1.55),(u-2.9,b+1.55))
        h.draw(poly((l,t),(r,t),(v,b),(u,b)),'#00b5ff')
        window(h,'左梯形' if not i else '右梯形',x-13,29,127,55)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-details')
    parser.add_argument('--focus',type=Path)
    opt=parser.parse_args()
    opt.output.mkdir(parents=True,exist_ok=True)
    for n,fn in {42:gold_pointers,45:blue_tabs,48:trapezoids,52:chevrons}.items():
        for series in ['material','set64']:
            h=Details(f'main-{series}-{n:03d}')
            fn(h)
            h.save(opt.output)
    if opt.focus:opt.focus.write_text(json.dumps(FOCUS,ensure_ascii=False))
