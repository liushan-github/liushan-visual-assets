"""Fit the nested cubic rails on TOP26 and the gold double wave on TOP10."""
import argparse
from pathlib import Path
import numpy as np
import cv2
from rebuild_directional_headers import ASSETS, Header, line, poly, box, num, fade, stops, swatch
from vectorize_titles import premultiplied
from smooth_title_contours import color


def xy(x,y):
    return num(float(x))+' '+num(float(y))


def basis(x,knots):
    # Natural coordinates on a non-uniform cubic Hermite spline. Neighbouring
    # cubics share both value and slope, including at the mirror junction.
    n=len(knots)
    a=np.clip(np.searchsorted(knots,x,side='right')-1,0,n-2)
    delta=knots[a+1]-knots[a]
    t=(x-knots[a])/delta
    weights=np.zeros((len(x),2*n))
    seq=range(len(x))
    weights[seq,a]=(1+2*t)*(1-t)**2
    weights[seq,a+n]=delta*t*(1-t)**2
    weights[seq,a+1]=t*t*(3-2*t)
    weights[seq,a+1+n]=delta*t*t*(t-1)
    return weights


class Curve:
    def __init__(self,signal,anchors,knots,band=4,skip=None,dx=0):
        self.ks=k=np.array(knots,dtype=float)
        x=np.arange(k[0],k[-1])+.5
        expected=np.interp(x,*np.array(anchors).T)
        sample=np.round(expected).astype(int)[:,None]+np.arange(-band,band)
        y=np.clip(sample,0,len(signal)-1)
        z=signal[y,x.astype(int)[:,None]]
        floor=np.minimum(z[:,0:1],z[:,-1:])
        mass=np.maximum(0,z-floor)
        actual=(mass*(y+.5)).sum(1)/np.maximum(mass.sum(1),.01)
        good=(abs(actual-expected)<2.7)&(mass.sum(1)>6)
        if skip:
            for l,r in skip:
                ok=(x>=l)&(x<=r)
                actual[ok]=expected[ok]
                good[ok]=True
        b=basis(x,k)
        for tol in [1.25,.65,.4]:
            coef=np.linalg.lstsq(b[good],actual[good],rcond=None)[0]
            good&=abs(actual-b@coef)<tol
        self.coef=coef
        self.x=x
        self.height=b@coef
        self.mass=mass.sum(1)

    def path(self,start=None,end=None,dy=0,dx=0,reverse=False):
        k=self.ks
        indices=np.arange(len(k))
        if start is not None:indices=indices[k[indices]>=start]
        if end is not None:indices=indices[k[indices]<=end]
        levels=self.coef[:len(k)]
        slopes=self.coef[len(k):]
        def point(i,x):
            return xy(k[i]+x+dx,levels[i]+slopes[i]*x+dy)
        if reverse: indices=indices[::-1]
        outline='M'+point(indices[0],0)
        for i,j in zip(indices,indices[1:]):
            d=(k[j]-k[i])/3
            outline+='C'+point(i,d)+' '+point(j,-d)+' '+point(j,0)
        return outline


def surface(h,clip,levels,xs,source):
    rows=[]
    for y in levels:
        samples=[]
        for x in xs:
            pixel=source[y,x]
            samples.append([round((x+.5)/h.w,7),*color(pixel,np.array([35,98,220]))])
        rows.append(dict(y=y+.5,stops=samples))
    rows[0]['y']=levels[0]
    rows[-1]['y']=levels[-1]+1
    h.asset.setdefault('surfaces',[]).append(dict(clip=clip,rows=rows))


def blue(h):
    off=23 if 'set64' in h.key else 0
    src=premultiplied(h.png)
    full=np.pad(src,((off,0),(0,0),(0,0)))
    signal=np.maximum(full[:,:,0]-.16*full[:,:,2],0)
    guide=[(7,42),(95,44.5),(190,47),(310,51.6),(433,56.9),(528,63.6),(542,65),(555,69),
           (580,82.6),(604,96.7),(625,107),(640,113),(656,117),(670,117.25),(1213,116),
           (1227,115.5),(1236,113.5),(1265,104.6),(1280,96.7),(1305,81.5),(1320,73.6),
           (1340,63.7),(1355,61.6),(1380,59.4),(1491,52.6),(1679,45.6),(1818,42.8),(1882,42)]
    ks=[7,185,382,480,530,546,560,600,634,658,675,728,1150,1206,1224,1248,1275,1314,1338,1358,1400,1506,1675,1882]
    upper=Curve(signal,guide,ks,3,[(756,1148)])
    guide=[(12,49),(95,51),(190,54),(310,59),(433,66),(528,74.7),(542,77),(555,83),
           (580,97),(604,110),(625,120),(640,125),(656,126.5),(1208,126.5),(1225,126),
           (1250,122.4),(1280,110.6),(1305,95.7),(1320,86),(1340,75.7),(1355,72),(1380,69.1),
           (1460,62),(1540,57.9),(1679,52.1),(1818,50),(1870,50)]
    ks=[12,190,402,492,531,546,570,608,648,674,1214,1237,1260,1290,1337,1358,1430,1520,1690,1870]
    lower=Curve(signal,guide,ks,4)
    # Diffuse plate is fitted separately. Extend unoccluded samples just
    # beyond the outline so the clip supplies the single antialiased edge.
    hgt=np.interp(np.arange(h.w)+.5,upper.x,upper.height)-off
    clean=src.copy()
    for x in range(h.w):
        bottom=int(hgt[x]-3)
        if abs(x-942)>160: clean[bottom:,x]=src[bottom-1,x]
        else:
            bottom=int(hgt[x]-4)
            clean[bottom:,x]=src[bottom,x]
    for x,r,y,b in [(660,815,28,46),(1074,1229,28,46),(632,677,61,101),(1208,1252,61,101)]:
        u,v=y-off,b-off
        clean[u:v,x:r]=(clean[u-1,x:r]+
            np.arange(1,v-u+1)[:,None,None]*(clean[v,x:r]-clean[u-1,x:r])/(v-u+1))
    clean=cv2.GaussianBlur(clean,(9,3),1.7,sigmaY=.43)
    plate=upper.path(dy=-1.7-off)+'L1882 0H7Z'
    levels=[y-off for y in [0,12,23,28,32,38,44,51,58,64,72,80,88,96,102,107,110,113,116] if y>=off]
    xs=[7,42,75,104,134,165,220,290,376,471,508,530,548,560,580,598,620,640,660,681,728,
        800,870,900,923,940,956,987,1030,1090,1150,1200,1220,1240,1260,1280,1300,1320,1340,
        1360,1395,1468,1564,1660,1710,1742,1773,1806,1830,1850,1882]
    surface(h,plate,levels,xs,clean)
    rail='#539cff'
    fall=[0,0,h.w,0,fade(rail,(0,0),(.038,.14),(.063,.53),(.095,.98),(.16,1),
                                        (.865,1),(.893,.88),(.928,.31),(.966,.02),(1,0))]
    glint=[0,0,h.w,0,fade(rail,(0,0),(.05,.12),(.144,.52),(.22,.99),(.751,1),(.845,.63),(.92,.23),(.988,0),(1,0))]
    h.stroke(upper.path(dy=-off),1.42,glint)
    h.stroke(lower.path(dy=-off),1.79,fall)
    # Green dashed guide lies within the plate, parallel to its lower rim.
    h.draw(upper.path(546,1338,dy=-7-off),'#2e9c87',.61,stroke=dict(width=1.02,dash=[3.65,2.36]))
    for sign,origin in [(1,812),(-1,1077)]:
        def point(x,y):
            return origin-x*sign,y-off
        for i in range(12):
            u=i*12.45
            h.draw(poly(point(u,31),point(u+6.5,31),point(u+13.3,42),point(u+6.8,42)),
                   '#569fff',max(.009,(1-i/12)**1.75))
        for i in [2,1,0]:
            tip=(635.3+i*7.15) if sign==1 else (1247.6-i*7.15)
            w=21*sign
            h.draw(poly((tip,81-off),(tip+w,64-off),(tip+w,98-off)),
                   [tip,0,tip+w,0,fade('#00a3ff',(0,.7),(.54,.22),(1,0))])
    # Keep the hotspot separate from the geometric rail. The optical
    # effect overlaps the groove and extends past it; a constant-width
    # blurred stroke would widen both right through the side corners.
    h.light(941.8,116.7-off,338,23,fade('#008cff',(0,.08),(.55,.024),(1,0)))
    region=box(759,104-off,360,20)
    # The two contours meet in the optical strip; crop both locally.
    # Keep the plate body outside the strip and the rail below.
    for path in h.paths:
        if len(path)>4 and path[4].get('stroke'):
            path[4]['paintClip']=dict(d=box(0,0,h.w,h.h)+region,fillRule='evenodd')
    xs=[757,775,805,841,866,885,901,916,926,934,938,941,944,949,955,964,978,993,
        1015,1033,1056,1080,1101,1119]
    samples=src.copy()
    # Keep the dashed guide path distinct from the soft colours over it.
    samples[108-off:112-off,756:1122]=np.linspace(src[107-off,756:1122],src[112-off,756:1122],6)[1:5]
    surface(h,region,[y-off for y in [104,107,110,112,*range(113,124)]],xs,samples)
    for path in h.paths:
        if len(path)>4 and path[4].get('stroke',{}).get('dash'):
            del path[4]['paintClip']


def ramp(src,curve,locations,channel=1,scale=1):
    points=[]
    for x in locations:
        y=int(np.interp(x+.5,curve.x,curve.height))
        near=src[max(0,y-2):y+3,x]
        p=near[near[:,channel].argmax()]
        hexcolor,alpha=color(p,np.array([255,219,68]))
        points.append([round((x-locations[0])/(locations[-1]-locations[0]),6),hexcolor,
                       min(1.,round(alpha*scale,4))])
    return [locations[0]+.5,0,locations[-1]+.5,0,points]


def gold(h):
    src=premultiplied(h.png)
    # Three independent paths with their own asymmetry: a fine interior
    # reflection, the lip of the metal and the detached taper below it.
    g=src[:,:,1]
    high=np.maximum(g-cv2.GaussianBlur(g,(1,19),0),0)
    a=[(234,54.4),(550,54.4),(577,57.7),(595,64),(608,72),(621,83),(637,95),
       (653,103),(676,108),(700,108.5),(1619,108.5),(1640,106.6),(1660,99.7),
       (1680,86.6),(1695,74),(1712,62.8),(1737,55.4),(1752,54.4),(2072,54.4)]
    inner=Curve(high,a,[234,465,548,572,598,621,645,669,695,830,1500,1616,1648,1682,1710,1748,1842,2072],4)
    b=[(193,67),(540,67),(550,68.5),(560,70.7),(580,77),(590,82.4),(600,90),(620,107),
       (630,113),(650,121.6),(672,125.2),(695,125.6),(1624,125.6),(1640,125.2),
       (1650,123),(1660,120.6),(1670,117),(1680,111.5),(1690,104.6),(1700,96),(1710,87),
       (1720,81),(1730,76),(1750,69),(1760,67),(1780,67),(2113,67)]
    lip=Curve(g,b,[193,330,470,534,560,581,604,628,654,680,730,980,1330,1540,1620,
                  1650,1674,1695,1715,1741,1776,1850,1960,2113],5)
    # The upper part of the bright lip overlaps the solid plate, so its
    # red/green centroid sits slightly above the lowest opaque pixel.
    c=[(198,94.4),(532,94.4),(550,97.4),(560,101),(580,110.5),(590,117),(610,134),
       (630,144),(650,150),(666,152.3),(694,152.5),(1615,153.5),(1645,152.9),
       (1660,150),(1680,144),(1700,135),(1710,127),(1730,111),(1750,102),(1770,96),
       (1790,95.2),(2110,95.2)]
    lower=Curve(g,c,[198,330,464,524,552,580,606,634,658,667,697,812,1537,1616,1645,1666,1694,1717,
                     1742,1769,1796,1900,2110],5,[(198,285),(947,1480),(2024,2110)])
    # Fit two boundaries to the actual cross-section. The central
    # hairline is only one pixel across but widens to three at the bends.
    from copy import copy
    def boundary(shape, ys):
        out=copy(shape)
        design=basis(shape.x,shape.ks)
        out.coef=np.linalg.lstsq(design,ys,rcond=None)[0]
        out.height=design@out.coef
        return out
    start=np.floor(lip.height-6).astype(int)
    v=src[start[:,None]+np.arange(13),lip.x.astype(int)[:,None]]
    alpha=v[:,:,3]/255
    bottom=start+alpha.sum(1)
    green=v[:,:,1]
    base=green[:,:2].mean(1)
    top=np.maximum(green.max(1),base+1)
    strength=np.maximum(0,green-alpha*base[:,None])/(top-base)[:,None]
    thickness=np.clip(strength.sum(1),.93,4.2)
    bottomEdge=boundary(lip,bottom)
    innerEdge=boundary(lip,bottom-thickness)
    # Extend the warm field to the rim. Remove both the bright lip and the
    # reflective stroke before fitting the surface to the exposed middle.
    body=src.copy()
    for x in range(193,2114):
        y=int(np.interp(x+.5,inner.x,inner.height))
        bot=int(np.interp(x+.5,lip.x,lip.height))
        body[y-2:y+3,x]=np.linspace(body[y-3,x],body[y+3,x],7)[1:6]
        v=body[bot-4,x].copy()
        body[bot-3:,x]=v
        body[:2,x]=body[2,x]
    body=cv2.GaussianBlur(body,(7,5),1.6,sigmaY=1.)
    x=[194,218,247,310,390,451,494,531,548,564,584,599,616,631,643,658,679,702,754,830,945,1040,1154]
    xs=sorted(set(x+[2306-t for t in x]))
    plate=innerEdge.path(dy=.36)+'L2113 1H193Z'
    surface(h,plate,[1,7,15,24,32,40,46,53,59,66,75,83,91,99,105,113,119,123,127],xs,body)
    h.stroke('M193.5 67V1.5H2112.5V67',1,[193,0,2113,0,stops((0,'#ffc567',1),(.5,'#ffffda',1),(1,'#ffc567',1))])
    points=[234,285,348,514,561,607,648,713,768,895,1020,1140,1281,1428,1531,1611,1697,1798,1912,2021,2071]
    h.stroke(inner.path(),1.04,ramp(src,inner,points,scale=1.08))
    points=[193,240,311,357,384,468,505,552,584,619,651,689,741,818,916,1071,1153,
            1267,1400,1490,1560,1617,1656,1691,1720,1760,1850,1905,2010,2090,2112]
    h.draw(innerEdge.path()+bottomEdge.path(reverse=True).replace('M','L')+'Z',
           ramp(src,lip,points,scale=1.1))
    # Taper the under-stripe into the hairline at each end. The short
    # flat cutoff at the bright end is intentional in the Photoshop layer.
    def taper(start,end,mirror):
        radii=np.interp(np.where(lower.x<1100,lower.x,2310-lower.x),
            [198,315,400,440,473,502,533,550,584,602,628,661,672],
            [.67,.48,.6,.91,1.6,2.14,2.43,2.6,3.05,3.25,2.8,2.47,2.45])
        inside=boundary(lower,lower.height-radii)
        outside=boundary(lower,lower.height+radii)
        path=inside.path(start,end)+outside.path(start,end,reverse=True).replace('M','L')+'Z' 
        # The thick band has a compact 5px core, then a thinner join.
        levels=[(198,0),(267,.015),(334,.23),(410,.64),(456,.72),(490,.75),
                (526,.97),(605,.98),(653,1),(666,1)]
        loc=[(2310-u if mirror else u,v)for u,v in levels]
        if mirror: loc.reverse()
        grad=[loc[0][0],0,loc[-1][0],0,[]]
        for u,v in loc:
            i=round(np.interp(u,lower.x,lower.height)-.5)
            c,_=color(src[i,u],np.array([255,221,64]))
            if (u<1100 and u>655) or (u>1100 and u<1657):c='#fffef7' 
            grad[-1].append([round((u-loc[0][0])/(loc[-1][0]-loc[0][0]),5),c,v])
        h.draw(path,grad)
    taper(198,667,False)
    taper(1645,2110,True)
    h.draw('M667 152.5H1124M1188 153.5H1645',
           [667,0,1645,0,fade('#ffdc40',(0,.79),(.12,.29),(.35,0),(.63,0),(.89,.28),(1,.85))],
           stroke=dict(width=1))


def build(key,out):
    h=Header(key)
    (gold if key.endswith("010") else blue)(h)
    h.save(out)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-authored')
    opt=parser.parse_args()
    opt.output.mkdir(exist_ok=True,parents=True)
    for title in ['main-material-026','main-set64-026','main-set62-010']:
        build(title,opt.output)
