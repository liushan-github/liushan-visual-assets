"""Rebuild the paired details in the material and 64-title exports.

Coordinates are Photoshop artboard coordinates. Gradients are sampled in
unobstructed portions of the same panel, including their original alpha.
"""
from pathlib import Path
import argparse
import json
import numpy as np
import cv2
from rebuild_directional_headers import ASSETS, box, poly, line, oval, fade, stops, swatch
from rebuild_navigation_details import Details


def ramp(h,x,ys):
    return [0,ys[0]+.5,0,ys[-1]+.5,[[round((y-ys[0])/(ys[-1]-ys[0]),6),
        *swatch(np.median(h.png[y,x-2:x+3],axis=0))] for y in ys]]


def reflected(axis,sign):
    return lambda x,y:(x if sign==1 else axis-x,y)


def message(h,n):
    compact='set64' in h.key
    origin=136 if compact else 63
    scale=.879 if compact else 1
    h.isolate(origin-5,32,origin+33,65)
    def p(x,y):
        return f'{origin+scale*x:.3f} {y:.3f}'
    # Keep the small open tail of the notification bubble.
    d=(f'M{p(8.8,57.2)}L{p(7,55.8)}H{origin+scale*3.1:.3f}'
       f'Q{p(.52,55.8)} {p(.52,53.2)}V{43.5}Q{p(.52,40.96)} {p(3,40.96)}'
       f'H{origin+scale*21:.3f}Q{p(23.6,40.96)} {p(23.6,43.5)}V53.2'
       f'Q{p(23.6,55.8)} {p(21,55.8)}H{origin+scale*16.6:.3f}'
       f'L{p(11.9,59.5)}H{origin+scale*10.9:.3f}')
    h.draw(d,'#00bdff',stroke=dict(width=1.22,join='round',cap='round'))
    for x in (5.7,12,18.3):
        h.draw(oval(origin+scale*x,48.45,1.24*scale,1.24),'#00bdff')
    h.draw(oval(origin+23*scale,40,3.95*scale,3.97),'#f12121')
    return [['消息框和红点',origin-25,17,82,58]]


def arrows(h,n):
    for sign in (1,-1):
        p=reflected(1899.97,sign)
        left,right=sorted([int(p(x,0)[0]) for x in (644,675)])
        h.isolate(left,46,right,75,clear=True)
        h.draw(box(left,46,right-left,29),ramp(h,680,[46,51,55,60,65,71,75]))
        for x in (647.4,659.45):
            d=line(*(p(x+dx,yy)for dx,yy in [(12.6,51.2),(8.1,51.2),(0,61),(8.1,70.95),(12.6,70.95)]))
            h.stroke(d,2.02,'#59adf5')
    # Thin bronze trapezoids are staggered, not all the same width.
    for sign in (1,-1):
        p=reflected(1900.45,sign)
        l,r=sorted([int(p(x,0)[0]) for x in (524,596)])
        if sign<0: l,r=1309,1376
        h.isolate(l,74,r,89,clear=True)
        for x0,x1,d0,d1 in [(528,535.66,8.2,9.02),(539.9,547.5,8.35,9.25),(553.7,579.56,8.53,10.28)]:
            h.draw(poly(p(x0,77.04),p(x1,77.04),p(x1+d1,85.85),p(x0+d0,85.85)),'#b97b39')
    return [['左双箭头',614,32,93,68],['右双箭头',1204,32,85,68],['铜色短杆',510,52,98,55],
            ['右铜色短杆',1292,48,109,61]]


def arrowheads(h,n):
    compact='set64' in h.key
    for sign in (1,-1):
        cx=(742.52 if compact else 713.07) if sign==1 else (1187.9 if compact else 1195.96)
        cy=41.18 if sign==1 else 39.98
        scale=.905 if compact else 1
        def p(x,y):
            return cx+scale*sign*x,cy+y
        l,r=sorted(int(p(x,0)[0])for x in (-4,15))
        h.isolate(l,26,r,56)
        glow=[cx,0,p(6,0)[0],0,fade('#eff7ff',(0,.91),(.38,.64),(1,0))]
        h.draw(poly(p(0,0),p(5.8,-10.4),p(3.43,0),p(5.8,10.4)),glow)
        h.draw(poly(p(7,0),p(11.9,-4.2),p(11.9,4.2)),[p(7,0)[0],0,p(12,0)[0],0,
               fade('#b8edff',(0,.57),(1,0))])
    return [['左短箭头',694,16,89,53],['右短箭头',1151,15,83,55]]


def green(h,n):
    compact='set64' in h.key
    scale=.905 if compact else 1
    axis=1912.9 if compact else 1939.2
    for s in (1,-1):
        def p(x,y):
            v=551.1+(x-522)*scale if compact else x
            return (v if s==1 else axis-v,y)
        # Cover the gaps in the old pixel reconstruction together with
        # all six bars to remove specks between parallel edges.
        area=poly(*(p(*q)for q in [(514,100),(637,100),(657,131),(632,131),(520,119)]))
        h.asset['retained']+=area
        h.draw(area,[0,100,0,131,fade('#203f69',(0,.1),(.42,.22),(1,.035))])
        if s==-1:
            h.light(p(659,0)[0],131,54,28,fade('#69dea5',(0,.23),(.4,.098),(1,0)),paintClip=dict(d=area))
        for i,ht in enumerate([10,13,14,18,21,26]):
            start=522.15+20*i
            d=ht*.652
            w=10.85
            def outline(m):
                return poly(p(start-m*.65-m,103-m),p(start+w-m*.65+m,103-m),
                            p(start+w+d+m*.65+m,103+ht+m),p(start+d+m*.65-m,103+ht+m))

            def ink(t):
                x,y=p(start+t*d+w*.5,103+ht*t)
                return swatch(h.png[int(y),int(x)])[0]
            h.draw(outline(0),[p(start,0)[0],0,p(start+d+w,0)[0],0,
                     stops((0,ink(.08),1),(.5,ink(.5),1),(1,ink(.93),1))])
    return [['左侧六枚绿条',511,90,159,51],['右侧六枚绿条',1243,89,158,58]]


def violet(h,n):
    # Reconstruct the two ellipses from the measured vertical sections
    # of the original glass. Keep their centre lines independent.
    h.isolate(702,46,1180,111,clear=True)
    background=ramp(h,703,[46,51,56,62,67,72,76,81,86,92,98,104,109,110])
    for i,y in enumerate([92,98,104,109,110],-5):
        background[4][i][1:]=swatch(h.png[y,718])
    clip=dict(d=box(702,46,478,65))
    for cx,cy,rx,ry,strength in [(942.9,70.98,235.4,41.5,1),(942.5,72.72,220.18,38.94,.73)]:
        shape=oval(cx,cy,rx,ry)
        if strength==1:
            h.draw(box(702,46,478,65)+shape,background,fillRule='evenodd',paintClip=clip)
            # Source plate is the union of a translucent base and a
            # slightly more opaque ellipse, sampled separately.
            h.draw(shape,ramp(h,930,[46,52,58,64,72,78,84,92,100,106,110]),paintClip=clip)
        h.stroke(shape,1.03,[0,50,0,111,stops((0,'#6523ff',0),(.18,'#993cff',.47*strength),
                    (.46,'#edb3fc',.66*strength),(.60,'#edcffa',.76*strength),
                    (.79,'#d9a2f9',.62*strength),(1,'#ba53ec',.17*strength))],paintClip=clip)
    for x,s in [(814.5,1),(1068.5,-1)]:
        h.draw(oval(x,80.5,9.45)+poly((x-4.7*s,80.5),(x+2.5*s,75.9),(x+2.5*s,85.1)),
               '#ffffff',fillRule='evenodd')
    return [['左紫色双弧',693,35,138,81],['右紫色双弧',1053,37,151,79],['内外弧收束',794,68,157,50]]


def lamps(h,n):
    pix=h.png
    mask=(pix[:,:,0]>147)&(pix[:,:,1]>100)
    count,labels,stats,centres=cv2.connectedComponentsWithStats(mask.astype('uint8'))
    for (x,y,w,ht,area),(u,v)in zip(stats[1:].tolist(),centres[1:]):
        if not (66<=y<88 and 4<=w<=5 and ht<=5): continue
        xx,yy=np.meshgrid(np.arange(x-1,x+w+1),np.arange(y-1,y+ht+1))
        glow=pix[yy,xx].astype(float)
        weight=np.maximum(glow[:,:,0]*glow[:,:,3]/255-96,0)
        cx,cy=np.average([xx+.5,yy+.5],axis=(1,2),weights=np.stack([weight,weight]))
        cap=oval(cx,cy,2.82)
        h.asset['retained']+=cap
        h.draw(cap,'#694768',.75)
        h.light(cx,cy,4.2,4.2,fade('#ffab3f',(0,.84),(.34,.68),(.57,.29),(1,0)))
        h.draw(oval(cx,cy,1.86),'#ffab3f')
    return [['琥珀色灯珠左侧',550,39,91,79],['琥珀色灯珠右侧',1260,40,91,79]]


def sparks(h,n):
    compact='set64' in h.key
    # Recover isolated particles from the difference to the local glow.
    g=h.png[:,:,1].astype(float)*h.png[:,:,3]/255
    contrast=g-cv2.GaussianBlur(g,(7,7),1.8)
    from rebuild_swept_rails import surface
    from vectorize_titles import premultiplied
    src=premultiplied(h.png)
    l,r=(204,407) if compact else (143,362)
    for y,t in [(9,39),(44,62)]:
        panel=box(l,y,r-l,t-y)
        h.asset['retained']+=panel
        # Suppress the points in the source before the light layer is added.
        clean=src.copy()
        for j in range(y,t+1):
            for x in range(l,r+1,11):
                clean[j,x]=np.quantile(src[j,x-9:x+10],.32,axis=0)
        surface(h,panel,list(range(y,t+1,2))+([t] if (t-y)%2 else []),
                list(range(l,r+1,11))+[r+1],clean)
    count,lab,stats,centres=cv2.connectedComponentsWithStats((contrast>23).astype('uint8'))
    for (x,y,w,t,m),(cx,cy) in zip(stats[1:],centres[1:]):
        if not (x>(200 if compact else 150) and x<(411 if compact else 365)
                and 10<y<61 and w<6 and t<6 and m>1):continue
        cx+=.5;cy+=.5

        opacity=np.clip(contrast[y:y+t,x:x+w].max()/108,.36,1)
        h.light(cx,cy,5.4,5.4,fade('#00c5ff',(0,opacity),(.15,opacity*.97),
                                            (.28,opacity*.51),(.45,opacity*.16),(1,0)))
    return [['散射蓝点',191 if compact else 143,8,149,62],['光带下方散射点',280 if compact else 228,16,142,63]]


def build(out):
    focus={}
    for n,fn in [(3,green),(8,sparks),(9,message),(15,violet),(30,lamps),(31,arrows),(37,arrowheads)]:
        for family in ['material','set64']:
            h=Details(f'main-{family}-{n:03d}')
            focus[h.key]=fn(h,n)
            h.save(out)
    return focus


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--output',type=Path,default=ASSETS/'psd-details')
    p.add_argument('--focus',type=Path)
    opts=p.parse_args()
    opts.output.mkdir(parents=True,exist_ok=True)
    windows=build(opts.output)
    if opts.focus:
        opts.focus.write_text(json.dumps(windows,ensure_ascii=False,indent=2))
