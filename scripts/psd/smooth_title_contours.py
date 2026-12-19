"""Re-fit the contour fallback, keeping sharp geometry separate from light.

Run after vectorize_titles.py. The input is the original contour JSON. Output
remains editable SVG paint instructions; no bitmaps, fonts or blur filters.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import re
import shutil

import cv2
import numpy as np
from PIL import Image
from vectorize_titles import AUTHORED, CUTOUTS, DESTINATION, premultiplied

NUMBER = re.compile(r'[MLHV]|[0-9.]+')
# Matched-size and 8x comparisons found a colour or transparency regression
# on these flat panels. Keep the original base, still fit diagonal trims.
PRESERVE_BASE = frozenset({
    'framed-010', 'framed-011', 'framed-014', 'framed-015', 'framed-020', 'framed-029',
    'main-set62-017', 'main-set62-035', 'main-set62-038', 'main-set62-046',
    'main-set62-048', 'main-set64-062', 'section-scene-003', 'section-scene-004',
})


def fmt(n):
    return f'{n:.2f}'.rstrip('0').rstrip('.')


def pair(x, y):
    return fmt(x)+' '+fmt(y)


def polygon(text):
    tokens = iter(NUMBER.findall(text))
    x, y = float(next(tokens)), float(next(tokens))
    points = [(x,y)]
    for token in tokens:
        if token == 'H':
            x = float(next(tokens))
        elif token == 'V':
            y = float(next(tokens))
        else:
            x = float(next(tokens) if token=='L' else token)
            y = float(next(tokens))
        points.append((x,y))
    return points


def color(pixel, default):
    alpha = min(255, max(0, float(pixel[3])))
    rgb = default if alpha<2 else pixel[:3]*255/alpha
    return '#'+bytes(np.clip(rgb+.5,0,255).astype('uint8')).hex(), round(alpha/255,4)


def knots(profile, cap):
    # Split broad ramps before narrow ornamental peaks, which have their
    # own contour paths. A changed slope at an isolated point has low area.
    indices = np.arange(len(profile),dtype='float32')
    def gap(left,right):
        if right-left<2:
            return 0,left,right,left
        f = ((indices[left+1:right]-left)/(right-left))[:,None]
        error = np.max(abs(profile[left+1:right]-(profile[left]+f*(profile[right]-profile[left]))),axis=1)
        mid = int(np.argmax(error))
        value = min(1.,(np.minimum(error/np.maximum(1,error[mid]),1).sum()/18)**.65)*float(error[mid])
        return float(value),left,right,left+mid+1
    selected={0,len(profile)-1}
    queue=[gap(0,len(profile)-1)]
    while len(selected)<cap:
        best=max(queue)
        value,left,right,mid=best
        if value<2.25:
            break
        selected.add(mid)
        queue.remove(best)
        queue.extend([gap(left,mid),gap(mid,right)])
    return np.array(sorted(selected))


def fit_light(rgba):
    h,w = rgba.shape[:2]
    src = premultiplied(rgba)
    # Sample the illumination field. Local symbols and hard edges are masked
    # out below instead of being rebuilt as hundreds of tiny ramp stops.
    broad = cv2.GaussianBlur(src, (11,3), .82, sigmaY=.28)
    # Dither in flat panels must not consume the stops reserved for the lens.
    soft = cv2.GaussianBlur(src, (25,5), 5.0, sigmaY=1.0)
    weak = np.clip(1-np.max(abs(broad-soft),axis=2)/3,0,1)
    broad += weak[:,:,None]*(soft-broad)
    valid = np.max(abs(src-broad),axis=2)<8
    # Select horizontal profiles by visible residual over the whole width.
    columns = np.arange(0,w,max(1,w//220))
    sample = broad[:, columns]
    weight = valid[:, columns]
    def score(a,b):
        if b-a<2:
            return -1, a, b, a
        ratios = np.arange(1,b-a,dtype='float32')[:,None,None]/(b-a)
        delta = abs(sample[a+1:b]-(sample[a]+ratios*(sample[b]-sample[a])))
        error = np.max(delta,axis=2)*weight[a+1:b]
        importance = (np.minimum(error,36).mean(axis=1)+.16*np.minimum(
            cv2.blur(error,(4,1)).max(axis=1),77)) * min(1, ((b-a)/14)**.52)
        j = int(importance.argmax())
        return float(importance[j]),a,b,a+1+j
    levels = {0,h-1}
    # A thin specular highlight can be brighter than the surrounding strokes.
    # Fit its own transverse profile instead of slicing its core into bands.
    light = np.mean(src[:,:,:3],axis=2)
    peak = cv2.GaussianBlur(light,(21,5),4, sigmaY=1.12)
    py,px = np.unravel_index(np.argmax(peak),peak.shape)
    focus = w>=700 and h<=340 and peak[py,px]>102 and .17*w < px < .83*w
    if focus:
        levels.update(int(t) for t in py+np.array([-18,-12,-8,-6,-4,-3,-2,-1,0,1,2,3,4,6,8,12,18]) if 0<=t<h)
    seed=sorted(levels)
    edges = [score(a,b) for a,b in zip(seed,seed[1:])]
    limit = min(56,max(16,h*3//4)) + (10 if focus else 0)
    while len(levels)<limit:
        best=max(edges)
        residual,a,b,split=best
        if residual<1.44:
            break
        levels.add(split)
        edges.remove(best)
        edges.extend([score(a,split),score(split,b)])
    rows = []
    rebuilt = np.zeros_like(broad)
    ii = np.arange(w)
    for y in sorted(levels):
        profile = broad[y]
        use = knots(profile, 81)
        if focus and abs(y-py)<25:
            l,r = max(0,px-144), min(w,px+145)
            use = np.union1d(use,l+knots(profile[l:r],32))
        points = profile[use]
        anchor = points[np.argmax(points[:,3])]
        fallback = anchor[:3]*255/max(1,anchor[3])
        # SVG interpolates RGB independently of the alpha gradient.
        colors = np.minimum(255,points[:,:3]*255/np.maximum(1,points[:,3:]))
        colors[points[:,3]<2]=fallback
        rebuilt[y,:,3] = np.interp(ii,use,points[:,3])
        for c in range(3):
            rebuilt[y,:,c] = np.interp(ii,use,colors[:,c])*rebuilt[y,:,3]/255
        if rows:
            t = np.arange(1,y-prev,dtype='float32')[:,None,None]/(y-prev)
            rebuilt[prev+1:y] = rebuilt[prev]+t*(rebuilt[y]-rebuilt[prev])
        rows.append(dict(y=0 if y==0 else h if y==h-1 else y+.5,
                    stops=[[round((int(x)+.5)/w,7),*color(profile[x],fallback)] for x in use]))
        prev=y
    # Photoshop dithers the alpha channel of several additive glows.
    # In premultiplied space the visible blue is almost constant while
    # neighbouring alpha values can differ by more than 100/255.
    def visible(arr):
        return np.maximum(np.max(abs(arr[:,:,:3]),axis=2), abs(arr[:,:,3])*.49)
    error = visible(src-rebuilt)
    # Do not replace the contour of a hard edge or any narrow bright stroke.
    grad = np.maximum(np.max(abs(np.diff(src,axis=0,prepend=src[0:1])),axis=2),
                      np.max(abs(np.diff(src,axis=1,prepend=src[:,:1])),axis=2))
    # Protect abrupt edges, but allow a bright, smooth focus (large
    # derivative without large second derivative) to retain its gradient.
    dy = np.max(abs(cv2.filter2D(src,-1,np.array([[1.],[-2.],[1.]]))),axis=2)
    dx = np.max(abs(cv2.filter2D(src,-1,np.array([[1.,-2.,1.]]))),axis=2)
    bad = (error>27) | ((np.maximum(dx,dy)>109)&(error>9)) | ((error>17)&(grad>50))
    # Local light grains should stay continuous. Abrupt silhouettes,
    # vivid inflections and edges with large foreground contrast stay sharp.
    peak_error = np.max(abs(src[:,:,:3]-rebuilt[:,:,:3]),axis=2)
    bad &= (peak_error>17) | (error>42) | ((grad>106) & (error>14))
    # Suppress isolated one-dot dither without touching hairlines.
    bad = (bad & (cv2.boxFilter(bad.astype('float32'),-1,(5,3))>.13)) | (error>44)
    if focus:
        # Detect diffuse, horizontally continuous light. A vertical bright
        # edge or a high-contrast interruption stays on the contour layer.
        yy,xx=np.ogrid[:h,:w]
        band=(abs(xx-px)<144)&(abs(yy-py)<28)
        active = (peak_error<30) & (error<65)
        protected = cv2.blur(active.astype('float32'),(11,3))>.75
        bad &= ~(band & protected)
    bad = cv2.dilate(bad.astype('uint8'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
    bad = cv2.morphologyEx(bad,cv2.MORPH_CLOSE,np.ones((3,5),'uint8'))
    if not np.any(bad):
        return dict(rows=rows),None,bad
    if np.count_nonzero((bad==0)&(src[:,:,3]>6))<.12*np.count_nonzero(src[:,:,3]>6):
        return None,None,None
    boundary = []
    surface_edges = []
    # A smooth shared vector boundary separates the lighting field from the
    # fitted contours. There is no tiled clipping or bitmap mask.
    padded = cv2.copyMakeBorder(bad,4,4,4,4,cv2.BORDER_REPLICATE)
    for contour in cv2.findContours(padded,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)[0]:
        v = cv2.approxPolyDP(contour,.85,True).reshape(-1,2).astype(float)-3.5
        if len(v)<3:
            continue
        vec = np.roll(v,-1,axis=0)-v
        offsets = vec*np.minimum(.49,1.45/np.maximum(1,np.linalg.norm(vec,axis=1)))[:,None]
        mids = v+offsets
        ins = v-np.roll(offsets,1,axis=0)
        def curved(shift):
            return 'M'+pair(*(mids[-1]+shift[-1]))+''.join(
                'L'+pair(*(a+o))+'Q'+pair(*(point+o))+' '+pair(*(mid+o))
                for a,point,mid,o in zip(ins,v,mids,shift))+'Z'
        boundary.append(curved(np.zeros_like(v)))
        # At opaque joints, trap colors by a fifth of a point under the
        # foreground to prevent hairline gaps between antialiased SVG clips.
        unit = vec / np.maximum(1,np.linalg.norm(vec,axis=1))[:,None]
        tangent = unit + np.roll(unit,1,axis=0)
        inward = tangent[:,[1,0]]*np.array([1,-1])
        alpha = src[np.clip(v[:,1].astype(int),0,h-1),np.clip(v[:,0].astype(int),0,w-1),3]/255
        surface_edges.append(curved(inward*(alpha**2*.15)[:,None]))
    clip = ''.join(boundary)
    if not clip:
        return None,None,None
    return dict(rows=rows,clip=f'M-8 -8H{w+8}V{h+8}H-8Z'+''.join(surface_edges)),clip,bad


def build(args):
    key,source,output,png=args
    cv2.setNumThreads(1)
    if key in PRESERVE_BASE:
        if source.resolve() != output.resolve():
            shutil.copyfile(source/(key+'.json'),output/(key+'.json'))
        return key,'preserved base'
    vector = json.loads((source/(key+'.json')).read_text())
    if 'contourFit' in vector or any(re.search('[^MLHVZ .0-9]',p[0]) for p in vector['paths']):
        return key,'already fitted'
    image = np.asarray(Image.open(png).convert('RGBA'))
    surface, retained, bad = fit_light(image)
    if not surface:
        return key,'no lighting'
    vector['surfaces'] = [surface]
    vector['contourFit'] = 1
    if not retained:
        vector['paths']=[]
        (output/(key+'.json')).write_text(json.dumps(vector,separators=(',',':')))
        return key, 'surface'
    vector['contourClip'] = retained
    updated = []
    kept = cv2.integral(bad)
    for path in vector['paths']:
        output_d = []
        for part in path[0].split('M')[1:]:
            points = polygon(part[:-1])
            before = 'M'+part
            xs,ys = zip(*points)
            l,t = max(0,int(min(xs))-4),max(0,int(min(ys))-4)
            r,b = min(image.shape[1],int(max(xs))+5),min(image.shape[0],int(max(ys))+5)
            if kept[b,r]-kept[b,l]-kept[t,r]+kept[t,l]==0:
                continue
            output_d.append(before)
        if output_d:
            updated.append([''.join(output_d),*path[1:]])
    if not updated:
        return key,'no contours'
    vector['paths'] = updated
    text = json.dumps(vector,separators=(',',':'))
    (output/(key+'.json')).write_text(text)
    return key,len(text),len(surface['rows'])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('styles',nargs='*')
    p.add_argument('--source',type=Path,default=DESTINATION)
    p.add_argument('--output',type=Path,default=DESTINATION)
    p.add_argument('--workers',type=int,default=3)
    opt=p.parse_args()
    opt.output.mkdir(parents=True,exist_ok=True)
    cutouts={path.stem.split('__')[-1]:path for path in CUTOUTS.rglob('*.png')}
    jobs=[(key,opt.source,opt.output,cutouts[key]) for key in sorted(opt.styles or cutouts)
          if not (AUTHORED/(key+'.json')).exists()]
    with ProcessPoolExecutor(max_workers=opt.workers) as pool:
        for result in pool.map(build,jobs):
            print(*result,flush=True)
