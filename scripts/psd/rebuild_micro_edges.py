"""Recover tiny regular motifs in the material and 64-title Photoshop sets.

Centres, ink area and slopes come from the individual Photoshop exports.
Radii and straight sides are geometric, not pixel-cell outlines.
"""
import argparse
from pathlib import Path
from math import cos, sin, pi, sqrt
import json

import cv2
import numpy as np
from rebuild_directional_headers import ASSETS, box, poly, line, oval, fade, stops, swatch
from rebuild_navigation_details import Details


def components(h,mask):
    count,labels,stats,_=cv2.connectedComponentsWithStats(mask.astype('uint8'))
    for i,(x,y,w,b,n) in enumerate(stats[1:].tolist(),1):
        if w>155 or b>48 or n<2:
            continue
        yy,xx=np.where(labels[y:y+b,x:x+w]==i)
        rgba=h.png[y+yy,x+xx]
        yield (x,y,w,b),xx+x+.5,yy+y+.5,rgba


def ticks(h):
    blue=h.key.endswith("050")
    r,g,b,a=h.png.transpose(2,0,1)
    mask=(a>11)&((b>160)&(g>108) if blue else (r>95)&(g>58))
    bands=[[],[]]
    for (x,y,w,ht),xx,yy,rgba in components(h,mask):
        if not (6<=w<=14 and 10<=ht<=16 and y>=53):
            continue
        bands[int(x>960)].append((xx,yy,rgba))
    for band in bands:
        if len(band)!=(20 if blue else 6):
            raise ValueError((h.key,len(band)))
        all_x=np.concatenate([p[0] for p in band])
        all_y=np.concatenate([p[1] for p in band])
        h.isolate(int(min(all_x)),int(min(all_y)),int(max(all_x))+1,int(max(all_y))+1,clear=True)
        for xx,yy,rgba in band:
            ink=rgba[:,3].astype(float)/255
            cx,cy=np.average([xx,yy],axis=1,weights=ink)
            # Match projected ink mass and covariance under the shear.
            ht=sqrt(12*np.average((yy-cy)**2,weights=ink)-1)
            shear=np.average((yy-cy)*(xx-cx),weights=ink)/np.average((yy-cy)**2,weights=ink)
            wd=ink.sum()/ht
            dx=ht*shear/2
            shape=poly((cx-dx-wd/2,cy-ht/2),(cx-dx+wd/2,cy-ht/2),
                       (cx+dx+wd/2,cy+ht/2),(cx+dx-wd/2,cy+ht/2))
            h.draw(shape,swatch(rgba[ink.argmax()])[0])


def dot_fields(h):
    compact='set64' in h.key
    stepped=h.key.endswith('012')
    r,g,b,a=h.png.transpose(2,0,1)
    mask=(a>10)&(b>148)
    if stepped:
        # Recover the two little chevron ladders on both sides, down to
        # the joint with the long horizontal rule at y=70.
        if compact:
            outer=[(614,9),(618.65,9),(645.85,39.15),(665,39.15),(678.75,54),(673.6,54),
                   (662.5,42),(643.15,42)]
            inner=[(624.5,29),(628.75,29),(643.55,45),(661,45),(685.1,70),(678.7,70),
                   (658,48),(640.55,48)]
            l,r,axis=531,689,948.05
        else:
            outer=[(591.15,9),(596.6,9),(626.6,39.15),(647.8,39.15),(662.55,54),(656.7,54),
                   (644,42),(623,42)]
            inner=[(602,29),(606.75,29),(623.55,45),(642.8,45),(669,70),(662.4,70),
                   (640.5,48),(620.9,48)]
            l,r,axis=501,675,960
        for sign in (1,-1):
            def px(x):
                return axis+(x-axis)*sign
            u,v=sorted((int(px(l)),int(px(r))))
            h.isolate(u,6,v,70,clear=True)
            for pts,top in ((outer,9),(inner,29)):
                paint=[0,top,0,pts[4][1],stops((0,'#b9d9ff',1),(.28,'#90acff',1),
                    (.68,'#4765ff',1),(1,'#052fff',1))]
                h.draw(poly(*[(px(x),y) for x,y in pts]),paint)
    else:
        mask &= g>152
    for (x,y,w,ht),xx,yy,rgba in components(h,mask):
        if not ((x<689 and x>478) or 1215<x<1440):
            continue
        if stepped:
            if not (9<=y<=64 and 3<=w<=6 and 3<=ht<=6): continue
        elif not (40<=y<=78 and w<=4 and ht<=4):
            continue
        ink=rgba[:,3].astype(float)/255
        if ink.sum()<1:continue
        cx,cy=np.average([xx,yy],axis=1,weights=ink)
        tint=swatch(rgba[ink.argmax()])[0]
        if not stepped:
            h.asset['retained']+=oval(cx,cy,1.975)
            tint='#40d2ff'
        ratio=.904 if stepped and compact else 1
        radius=sqrt(ink.sum()/pi/ratio)
        h.draw(oval(cx,cy,radius*ratio,radius),tint)


def arc(cx,cy,r,start,end):
    def pt(a):
        return (cx+r*cos(a*pi/180),cy+r*sin(a*pi/180))
    x,y=pt(start)
    u,v=pt(end)
    return f'M{x:.4f} {y:.4f}A{r} {r} 0 {int(end-start>180)} 1 {u:.4f} {v:.4f}'


def globe(h,cx,cy):
    # The sea is the central disc shared with the home variant.
    # Smooth the coastline along the contour with quadratic tangents.
    a=h.png
    top,left=int(cy)-22,int(cx)-22
    y,x=np.ogrid[:44,:44]
    mask=(a[top:top+44,left:left+44,1]>64)&((x+left+.5-cx)**2+(y+top+.5-cy)**2<=20.8**2)
    contours=cv2.findContours(mask.astype('uint8'),cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)[0]
    for contour in contours:
        if cv2.contourArea(contour)<4:continue
        pts=cv2.approxPolyDP(contour,.68,True).reshape(-1,2)+[left+.5,top+.5]
        mids=(pts+np.roll(pts,-1,axis=0))*.5
        d=line(mids[-1])+''.join(f'Q{x} {y} {u} {v}' for (x,y),(u,v) in zip(pts,mids))+'Z'
        h.draw(d,'#0d527b')


def rings(h):
    for cx,side in ((201.7,1),(1697.,-1)):
        cy=47
        h.asset['retained']+=oval(cx,cy,46.7)
        # The two wings pass under the circles. Rebuild only the visible
        # annulus of the background, leaving the outside halo transparent.
        def p(x,y): return cx+side*x,y
        h.draw(poly(p(-46.7,25.05),p(-29,26.65),p(-29,52.35),p(-46.7,53.05)),
               [0,24,0,52.9,stops((0,'#294872',.7),(1,'#163662',.78))])
        for y,t in [(25.05,26.65),(53.05,52.35)]:
            h.stroke(line(p(-46.7,y),p(-29,t)),1.24,'#55dae7',.52)
        # Clip the background to the same aperture used in the retained layer.
        disk=oval(cx,cy,46.76)
        for path in h.paths[-3:]:
            if len(path)==4: path.append({})
            path[4]['paintClip']=dict(d=disk)
        h.draw(box(cx-47,48,94,44),
               [0,48,0,92,stops((0,'#07317b',.91),(.65,'#042576',.93),(1,'#081d49',.05))],
               paintClip=dict(d=disk),
               paintMask=[cx-40*side,0,cx+40*side,0,fade('#ffffff',(0,0),(.4,.14),(.73,.88),(1,1))])
        for y,tint in [(42.66,'#25ebff'),(49,'#609cfa')]:
            h.stroke(line(p(31,y),p(47,y)),1.55,tint,paintClip=dict(d=disk))
        h.draw(oval(cx,cy,30.5),[0,16,0,77,stops((0,'#061f39',1),(.41,'#012852',1),(1,'#032e55',1))])
        h.light(cx,cy,37.9,37.9,fade('#0063a7',(0,.03),(.55,.05),(.79,.3),(1,0)))
        h.stroke(oval(cx,cy,26.2),4.36,[0,19,0,76,stops((0,'#02c1ca',1),(.48,'#0c7394',1),(1,'#0d4172',1))])
        for rad,width,angles,tint in [
              (44.6,.94,[(321,398),(72,154),(195,277)],'#0a5db6'),
              (35.72,1.06,[(261,341),(26,102),(149,220)],'#0b60b4'),
              (32.5,2.26,[(309,385),(63,144),(185,265)],'#32fdfe'),
              (21.84,.88,[(304,385),(63,143),(185,266)],
               [0,24,0,70,stops((0,'#43ffff',1),(.5,'#1ad7ed',1),(1,'#73bcff',1))])]:
            curves=''.join(arc(cx,cy,rad,t0,t1) for t0,t1 in angles)
            h.draw(curves,tint,stroke=dict(width=width,cap='round',join='round'))
        if side==1:
            h.draw('M191.2 42.52L199.65 34.57Q201 33.27 202.4 34.57L210.8 42.62'
                   'Q211.65 43.77 210.25 44.12H209.4V53.12Q209.4 54.12 208.2 54.12H203.5V49.32'
                   'Q203.5 48.12 202.15 48.12H200Q198.85 48.12 198.85 49.32V54.12H194.2Q192.8 54.12 192.8 52.92'
                   'V44.12H191.7Q190.45 43.92 191.2 42.52Z',[0,34,0,54,stops((0,'#03ffff',1),(1,'#0a67ff',1))])
        else:
            globe(h,cx,cy)


def build(k,folder):
    h=Details(k)
    fn={'040':rings,'050':ticks,'010':ticks,'012':dot_fields,'049':dot_fields}[k[-3:]]
    fn(h)
    h.save(folder)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-details')
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    for number in [40,50,12]:
        for series in ['material','set64']:
            build(f'main-{series}-{number:03d}',args.output)
