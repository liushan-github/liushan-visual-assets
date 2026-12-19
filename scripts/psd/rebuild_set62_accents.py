"""Rebuild the TOP54 navigation symbols and TOP13 central flare in PSD coordinates."""
import cv2
import numpy as np

from rebuild_directional_headers import ASSETS, box, poly, oval, fade
from rebuild_navigation_details import Details
from smooth_title_contours import color
from vectorize_titles import premultiplied


def orange_arrows():
    h = Details('main-set62-054')
    # PS shapes 3, 3 copy, 3 copy 2, 3 copy 3. The two pairs point out.
    for left, right, bases, sign in ((935,967,[947,962],-1), (1320,1353,[1326.6,1341.6],1)):
        h.isolate(left,133,right,155)
        for x in bases:
            d = poly((x,137.15),(x+sign*6.25,144.1),(x,151.05))
            h.draw(d,'#ff8900',outerGlow=dict(color='#ffa52c',opacity=.42,radius=3.7))
    h.isolate(1986,115,2042,155,clear=True)
    h.isolate(2060,124,2092,152,clear=True)
    # Partly cloudy icon. The cloud is a single silhouette, hiding the bottom rays.
    h.draw(oval(2019.55,136.5,7.95,7.8), '#ffc700')
    h.stroke('M2018 119V125M2027 121.3L2023.6 125.9M2033.9 126.6L2028.1 129.1'
             'M2037 134.6L2030.8 134.5M2035.7 143.1L2030.1 140.5'
             'M2029.6 149.9L2026.5 144.8M2009.5 122.7L2012.8 127.5M2004.7 128.3L2007.6 131.6',
             2.25,'#ffc700')
    h.draw('M1998 152.2C1988.7 152.2 1988.5 138.3 1999.25 137.1'
           'C2001.3 127.6 2012.5 127.8 2015.3 137.2'
           'C2029 136.9 2029.5 152.2 2017.8 152.2Z','#ffffff')
    h.stroke('M2073 129H2067Q2064 129 2064 132V144Q2064 147 2067 147H2073',1.8,'#ffffff')
    h.draw('M2068 134.8H2078.6V130.8L2088 138.7L2078.6 146.7V142.8H2068Z','#ffffff')
    h.save(ASSETS/'psd-details')


def blue_flare():
    h = Details('main-set62-013')
    # The exposed sparkles have independent radial falloff. Keep them out of
    # the lens profiles, otherwise a highlight gets stretched to a vertical bar.
    x0,y0,x1,y1 = 1071,143,1249,283
    h.isolate(x0,y0,x1,y1,clear=True)
    plate = premultiplied(h.png[y0:y1,x0:x1])
    local = cv2.medianBlur(plate,5)
    residual = np.max(plate[:,:,:3]-local[:,:,:3],axis=2)
    peaks = (residual==cv2.dilate(residual,np.ones((5,5),'uint8'))) & (residual>11)
    ys,xs = np.where(peaks)
    for x,y in zip(xs.tolist(),ys.tolist()):
        if abs(y+y0-211)<11 or min(x,y,x1-x0-1-x,y1-y0-1-y)<3:
            continue
        # Exclude broad slopes on the body of the glint.
        k = residual[y-2:y+3,x-2:x+3]
        if k.mean()>.41*residual[y,x]:
            continue
        weights = np.maximum(0,k-.15*residual[y,x])
        ux,uy = np.arange(-2,3)@weights.sum(0)/weights.sum(), np.arange(-2,3)@weights.sum(1)/weights.sum()
        dx,dy = x0+x+.5+ux,y0+y+.5+uy
        r = max(1.35,min(3.35,1.1+np.count_nonzero(weights)*.155))
        tint = '#baffff' if y<65 else '#a8ceff'
        a = min(.78,float(residual[y,x])/155)
        h.light(dx,dy,r,r,fade(tint,(0,a),(.35,a*.52),(.68,a*.14),(1,0)),blendMode='screen')
        plate[y-1:y+2,x-1:x+2]=local[y-1:y+2,x-1:x+2]
    light=cv2.GaussianBlur(plate,(7,3),.94,sigmaY=.29)
    rows=[]
    offsets=[0,2,4,6,8,10,12,15,18,22,26,31,37,44,54,67,78,88]
    xs=sorted({88+sign*x for sign in (-1,1) for x in offsets}|{177})
    for yy in [143,156,164,171,177,183,188,192,195,198,200,202,204,205,*range(206,218),
               218,220,222,224,226,229,232,235,236,237,240,244,251,262,274,282]:
        samples=[[round((x0+x+.5)/h.w,7),*color(light[yy-y0,x],np.array([17,65,253]))] for x in xs]
        rows.append(dict(y=yy+.5,stops=samples))
    rows[0]['y']=y0
    rows[-1]['y']=y1
    h.asset['surfaces']=[dict(clip=box(x0,y0,x1-x0,y1-y0),rows=rows)]
    h.save(ASSETS/'psd-details')


if __name__=='__main__':
    orange_arrows()
    blue_flare()
