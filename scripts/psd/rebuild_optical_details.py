"""Recover the four flare centres, and narrow etched blue strips on set62."""
from rebuild_navigation_details import Details
from rebuild_swept_rails import surface
from rebuild_directional_headers import ASSETS, box, fade, line, poly, stops
from vectorize_titles import premultiplied
import numpy as np


def replace_flares(n,centers):
    h=Details('main-set62-%03d'%n)
    src=premultiplied(h.png)
    for cx,cy in centers:
        x,y=int(cx),int(cy)
        x0,x1=x-93,x+93
        y0,y1=max(0,y-42),min(y+49,h.h-1)
        if n==17:
            y0,y1=(98,197) if cy<190 else (162,h.h-1)
            if cy<190: x0=1188
            else: x1=1188
        cut=box(x0,y0,x1-x0,y1-y0)
        h.asset['retained']+=cut
        # Sample the slowly changing background panels. Include original
        # one-pixel horizontal and vertical rules as individual knots.
        levels=set(range(y0,y1,7))|set(range(y-5,y+5))|{y0,y1}
        xs=set(range(x0,x1,9))|{x0,x1}
        for vector,origin,axis,cap in [(src[y0:y1,x0:x1],x0,0,x1),
                                      (src[y0:y1,x0:x1],y0,1,y1)]:
            diff=np.max(abs(np.diff(np.median(vector,axis=axis),axis=0)),axis=1)
            for j in np.flatnonzero(diff>5):
                p=origin+j
                (xs if axis==0 else levels).update([p,p+1])
        # The original optical streak is brightest at y=cy. Remove the
        # noisy core from the glass and replace it with continuous lobes.
        rgb=src.copy()
        for row in range(y0,y1+1):
            d=abs(row+.5-cy)
            radius=round(np.interp(d,[0,2,8,20,35],[55,49,33,24,14]))
            l,r=x-radius,x+radius
            t=np.linspace(0,1,r-l+1)[:,None]
            endpoints=rgb[row,l]*(1-t)+rgb[row,r]*t
            rgb[row,l:r+1]=endpoints
        surface(h,cut,sorted(levels),sorted(xs),rgb)
        # Preserve the vertical wire tracks beneath the star.
        if n==17:
            if cy<190:
                h.stroke('M1188 143H1339L1352 129M1262 196L1314 144L1361 191'
                         'M1261 166H1270V176H1261ZM1339 99V196',
                         .82,'#4679f6',.17)
            else:
                h.stroke('M1049 217.5H1132M1076 162V233M1116 162V233'
                         'M1162 166H1181V198H1162ZM1162 180H1181M1162 184H1181',
                         .86,'#649afa',.21)
            for xg in ([1191,1227,1232,1260,1264,1269,1339] if cy<190 else [1057,1095,1153]):
                h.stroke(line((xg,y0),(xg,min(y1,233))),.85,'#5d9bfc',.14)
        # Rotated radial gradients describe each diffraction ray. Lengths
        # and angles differ between the two original optical elements.
        if n==17:
            rays=[(3,64,2.45,.56),(-14,56,1.65,.32),(-25,40,2.1,.24),
                  (-43,65,4.7,.66),(-44,29,.91,.86),(32,41,2.5,.5),
                  (41,34,1.75,.58),(87,21,1.5,.32)]
            tint='#469dff'
            h.light(cx,cy,62,36,fade('#1b5cff',(0,.89),(.31,.35),(.65,.14),(1,0)))
        else:
            rays=[(37,57,5,.3),(38.5,42,1.6,.73),(-37,53,3.5,.41),(-37,40,1.4,.76),
                  (74,47,2.3,.86),(-74,48,3,.74),(-21,30,4.6,.22),(26,51,3.6,.37)]
            tint='#71deff'
            h.light(cx,cy,78,23,fade('#185bff',(0,.87),(.4,.32),(.75,.1),(1,0)))
        for angle,major,minor,amount in rays:
            if n==20: amount*=.74
            h.light(cx,cy,major,minor,fade(tint,(0,amount),(.28,amount*.63),(.64,amount*.22),(1,0)),angle)
        h.light(cx,cy,56 if n==17 else 82,3.6,fade('#3389ff',(0,.75),(.4,.53),(.74,.16),(1,0)))
        h.light(cx,cy,30 if n==17 else 60,1.4,fade('#87ffff',(0,1),(.4,.51),(.85,.06),(1,0)))
        h.light(cx,cy,14,12,fade('#57ebff',(0,1),(.32,.68),(.63,.22),(1,0)))
        h.light(cx,cy,4.3,4.3,fade('#ffffff',(0,1),(.36,.98),(.62,.51),(1,0)))
    h.save(ASSETS/'psd-details')


def etched():
    h=Details('main-set62-040')
    src=premultiplied(h.png)
    # left/right substrate, measured pitch of the groove field and its phase
    specs=[(True,909.5,1407.5,26.6,68.45,1,8.66,6.18),
           (False,223,395,21,59.53,1,7.88,1.34),
           (False,444,616,21,59.53,1,7.86,3.23),
           (False,1490,1662,21,59.53,-1,7.88,.4),
           (False,1707,1879,21,59.53,-1,7.88,4.65)]
    for central,x0,x1,y0,y1,d,pitch,phase in specs:
        if central:
            clip=poly((896,14.5),(1421,14.5),(1409,26.5),(1380,26.5),
                      (1338,y1),(979,y1),(937,26.5),(908,26.5))
            levels=[14,18,24,32,41,51,57,62,64,65,66,67,68]
            xs=[897,970,1008,1040,1080,1105,1120,1130,1140,1149,1158,
                1167,1176,1186,1196,1211,1236,1276,1308,1347,1419]
            left,right=978,1338
        else:
            # The lower lip steps outward by five pixels on the outside.
            # The two right-hand panels mirror this notch.
            shift=(y1-y0)*d
            t=x0+4.7 if d>0 else x1-4.7
            def tab(x,y):
                return (t+(x+y-y0)*d,y)
            rim=[tab(0,24),tab(0,y1),tab(170,y1),tab(170,53),tab(164.7,53),tab(164.7,24)]
            clip=poly(*rim)
            h.stroke(line(*rim),.89,[0,24,0,60,fade('#62cafa',(0,0),(.39,.39),(1,.8))])
            levels=[21,25,29,35,40,45,49,51,52,53,54,55,56,57,58,59]
            left,right=sorted([rim[1][0],rim[2][0]])
            peak=round(left+(70 if d>0 else 101))
            xs=sorted(set([min(x0,int(left)),max(x1,int(right))]+
                    [peak+q for q in [-68,-41,-27,-20,-13,-9,-4,0,4,9,13,20,27,41,68]]))
        rgb=src.copy()
        for y in levels:
            if central: l,r=980,1336
            else: l,r=int(x0+(y-y0)*d)+4,int(x1+(y-y0)*d)-4
            for x in xs:
                a=min(r-4,max(l+4,x))
                # Recover the upper envelope. Direct sampling would bake
                # in a second pattern on top of the editable vector lines.
                rgb[y,x]=np.quantile(src[y,a-4:a+5],.84,axis=0)
        h.asset['retained']+=clip
        surface(h,clip,levels,xs,rgb)
        lines=''.join(line((v,0),(v-d*72,72))
                      for v in np.arange(phase,x1+110,pitch)
                      if x0-110<v<x1+110)
        h.draw(lines,[0,y0,0,y1,fade('#001130',(0,.14 if central else 0),
               (.2,.23),(.8,.25),(.96,.22),(1,0))],stroke=dict(width=1.23),
               paintClip=dict(d=clip))
        h.stroke(line((left,y1),(right,y1)),.83,'#48aeff',.73)
        if central:
            h.stroke(line((896,14.5),(908,26.5),(937,26.5),(979,y1))+
                     line((1421,14.5),(1409,26.5),(1380,26.5),(1338,y1)),.91,'#3c9cce',.45)
            h.light(1158.5,68.9,51,2.3,fade('#bcffff',(0,.92),(.29,.62),(.7,.13),(1,0)))
        else:
            h.light(peak,58.3,11,1.85,fade('#62e6ff',(0,1),(.33,.34),(1,0)))
    h.save(ASSETS/'psd-details')


if __name__=='__main__':
    etched()
    replace_flares(17,[(1269.15,141.8),(1142.3,234.1)])
    replace_flares(20,[(1531.8,83.0),(1154.4,171.0)])
