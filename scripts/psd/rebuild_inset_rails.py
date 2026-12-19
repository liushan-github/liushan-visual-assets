"""Recreate the etched glass on the two TOP21 exports, retaining their canopy."""
import argparse
from pathlib import Path

import numpy as np
from rebuild_directional_headers import ASSETS, box, line, poly, fade, radial
from rebuild_navigation_details import Details


def cut_band(vertices,m,c,sign):
    """Clip a convex panel against a sloping line x - my = c."""
    result=[]
    for a,b in zip(vertices[-1:]+vertices,vertices):
        u=sign*(a[0]-m*a[1]-c)
        v=sign*(b[0]-m*b[1]-c)
        if (u>0)!=(v>0):
            t=u/(u-v)
            result.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
        if v>=0:
            result.append(b)
    return result


def etched(h,corners,period,slope,intercept,thickness,tint,opacity):
    # Measure pitch on a horizontal scanline. A strip becomes a single closed
    # vector quadrilateral except where it meets the edge of the panel.
    values=[x-y*slope for x,y in corners]
    a=int(np.floor((min(values)-intercept)/period))
    b=int(np.ceil((max(values)-intercept)/period))
    outlines=[]
    for i in range(a,b+1):
        c=intercept+i*period
        strip=cut_band(corners,slope,c-thickness/2,1)
        strip=cut_band(strip,slope,c+thickness/2,-1)
        if len(strip)>=3:outlines.append(poly(*strip))
    h.draw(''.join(outlines),tint,opacity)


def central(h):
    panel=[(679.06,38),(1209.58,38),(1185.56,99.15),(1178.19,99.15),
           (1161.5,141.8),(986.55,141.8),(982.32,139.06),(905.32,139.06),
           (900.93,141.8),(730.96,141.8),(710.37,99.15),(702.66,99.15)]
    body=poly(*panel)
    h.draw(body,[0,38,0,141.8,[[0,'#0961ec',.112],[.225,'#1877eb',.278],
                  [.51,'#1d81ef',.59],[.775,'#1c83f0',.872],[1,'#1783f6',1]]])
    # End the texture just above the inset light. Short strips terminating
    # near a corner are clipped against the two shoulder facets separately.
    field=panel
    etched(h,field,11.948,-1,790.4,2.22,'#001433',.327)
    for x in (901.47,955.06):
        for i in range(8):
            h.draw(box(x+4.41*i,44.32,1.89,6.02),
                   [0,44,0,51,[[0,'#05a1ff',1],[.49,'#58c4ff',1],[1,'#0096ff',1]]])
    # Thin white edge rails have different slopes on either side.
    for x,y,u,v,w in [(703.2,100.5,721.92,141.16,3.17),(708.24,100.5,726.98,141.16,1.21),
                        (1181.98,100.5,1165.54,141.16,3.12),(1179.55,100.5,1163.05,141.16,1.11)]:
        h.draw(poly((x,y),(x+w,y),(u+w,v),(u,v)),'#ffffff')
    for rx,ry,c,a in [(243,76,'#2a9dff',.269),(143,13,'#009bff',.65),(155,4,'#00faff',.95),
                       (60,25,'#59ceff',.9),(35,10,'#68f9ff',.99),(16,4,'#f5ffff',.995)]:
        h.draw(body,radial(939.23,139.11,rx,ry,fade(c,(0,a),(.32,a*.79),(.72,a*.128),(1,0))))
    for dx in [-44,-32,-15,-8,4,14,34,39]:
        h.draw(poly((939.15,138.9),(938.3+dx,114.2),(940.7+dx,114.2)),
               [0,114,0,139,fade('#c0faff',(0,0),(1,.129))])
    h.stroke('M905.55 140.32H981.9',.82,'#16e8f1',.616)


def glass(h,x,sign,cyan=False):
    def pt(u,y):return x+u*sign,y
    shape=[pt(0,52.38),pt(163.47,52.38),pt(171.16,73.76),pt(168.21,73.76),
           pt(173.7,86.79),pt(13.02,86.31)]
    tint='#00effa' if cyan else '#238beb'
    h.draw(poly(*shape),[0,52.32,0,86.57,fade(tint,(0,0),(.22,.159),(.61,.608),(1,1))])
    if not cyan:
        etched(h,[shape[0],shape[1],shape[3],shape[4],shape[5]],6.075,sign*1.289,
               414.88 if sign==1 else 1332.04,1.92,[0,52,0,86,fade('#051e45',(0,0),(.3,.19),(1,.231))],1)
    h.stroke(line(*shape),.928,[x,0,x+sign*175,0,fade('#01abff',(0,.005),(.45,.35),(1,1))])
    h.stroke(line(pt(171.36,75),pt(176.39,87.52)),1.13,'#ffffff')


def lower_buttons(h):
    for x,y,width,ht in [(297.47,96.69,123.65,26.14),(309.63,125.49,123.37,26.99)]:
        u,v=x+width,y+ht
        points=[(x,y),(u,y),(u+5.49,v-13.02),(u+2.88,v-13.02),(u+8.03,v),(x+10.86,v-.43)]
        h.draw(poly(*points),[0,y,0,v,fade('#238beb',(0,.012),(.39,.398),(.84,.857),(1,1))])
        h.stroke(line(*points),.94,[x,0,u+4,0,fade('#00a7ff',(0,0),(.39,.32),(1,.989))])
        h.stroke(line((u+5.26,v-11.61),(u+10.73,v+.56)),1.17,'#02f5ff')


def build(key,out):
    h=Details(key)
    h.isolate(0,38,h.w,h.h,clear=True)
    h.isolate(602,0,1287,38,clear=True)
    h.isolate(0,0,602,4,clear=True)
    h.isolate(1287,0,h.w,4,clear=True)
    for s in (1,-1):
        def x(u):return u if s==1 else 1888.85-u
        clip=poly((x(602),2),(x(664.36),2),(x(678.9),38),(x(602),38))
        h.draw(clip,[0,2,0,38,fade('#2386df',(0,.00),(.47,.038),(1,.114))])

        panel=poly((x(155),38),(x(678.8),38),(x(701.26),93.55),(x(177.02),93.55))
        h.draw(panel,[x(155),0,x(700),0,fade('#2289e9',(0,.002),(.55,.087),(1,.114))])
        h.draw(panel,radial(x(643),94,504,64,fade('#208be7',(0,.227),(.54,.088),(1,0))))
        h.stroke(line((x(180),93.78),(x(701.32),93.78)),1.09,
                 [x(180),0,x(700),0,fade('#00a6ff',(0,0),(.34,.104),(.77,.581),(1,1))])
        detail=line((x(459.13),38.24),(x(466.39),45.52),(x(604.76),45.52),
                    (x(613.45),54.17),(x(621.75),54.17))
        h.stroke(detail,.82,'#318bcd',.81)
        h.stroke(line((x(496.55),43.33),(x(496.55),48.22)),1.61,'#328bd6',.906)
    central(h)
    h.stroke('M140 2H664.36L701.28 93.79M1748.85 2H1224.49L1187.4 93.79',1.06,
             [140,0,1748.85,0,fade('#00abff',(0,0),(.116,.25),(.322,.99),(.674,.99),(.884,.25),(1,0))])
    glass(h,240.62,1,True)
    glass(h,471.54,1)
    glass(h,1415.38,-1)
    lower_buttons(h)
    h.save(out)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-details')
    out=parser.parse_args().output
    out.mkdir(exist_ok=True,parents=True)
    for edition in ('material','set64'):
        build(f'main-{edition}-021',out)
