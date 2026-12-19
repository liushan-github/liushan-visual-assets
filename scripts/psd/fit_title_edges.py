"""Fit oblique title rails as true straight paths with transverse gradients.

The detected line only supplies a local coordinate frame. The actual RGBA
profile is fitted from the pixel centres projected onto its normal. Reject
junctions, icons and surfaces that vary too much along the tangent.
"""
import argparse
import json
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

from smooth_title_contours import color, pair, PRESERVE_BASE
from vectorize_titles import CUTOUTS, DESTINATION, premultiplied


def ribbon(src, p, q, normal, half):
    # Sample across the line, grouping source samples by their *signed*
    # distance to the edge, so a 1:12 line does not become 12-pixel steps.
    vec = q-p
    length = np.linalg.norm(vec)
    direction = vec/length
    count = max(15, int(length))
    t = (np.arange(count)+.5)*length/count
    cross = np.arange(-half-1, half+1, .5)
    pos = p + t[:,None,None]*direction + cross[:,None]*normal
    h,w = src.shape[:2]
    if pos[:,:,0].min()<0 or pos[:,:,0].max()>=w or pos[:,:,1].min()<0 or pos[:,:,1].max()>=h:
        return
    xy = pos.astype('int32').reshape(-1,2)
    dist = np.sum((xy+.5-p)*normal, axis=1)
    rgba = src[xy[:,1],xy[:,0]]
    # Kernel regression in the normal coordinate. The width suppresses
    # quantisation in near-axis segments but keeps a thin bright core.
    samples = np.linspace(-half,half,round(half*5)+1)
    weights = np.exp(-.5*((dist[None,:]-samples[:,None])/.32)**2)
    profile = (weights @ rgba)/np.maximum(.001,weights.sum(1,keepdims=True))
    active = abs(dist) <= half
    def residual(reconstructed):
        err = abs(rgba[active]-reconstructed)
        err[:,3] *= .64
        return err.max(1)

    def sample(values):
        return np.column_stack([np.interp(dist[active],samples,v) for v in values.T])

    worst = residual(sample(profile))
    contrast = np.max(np.ptp(profile,axis=0)*[1,1,1,.62])
    if contrast<40:
        return
    # A rail can fade from white through cyan to blue. In this case fit
    # additional profiles along the tangent with complementary alpha ramps.
    profiles = [profile]
    if length>28 and contrast>78 and 10<worst.mean()<44:
        along = np.sum((xy+.5-p)*direction, axis=1)
        nodes = np.linspace(0,length,max(3,int(length/18)+1))
        span = length/(len(nodes)-1)
        values = []
        rebuilt = np.zeros((np.count_nonzero(active),4))
        for pos in nodes:
            local = weights*np.exp(-.5*((along-pos)/max(4,span*.42))**2)
            v = (local @ rgba)/np.maximum(.0001,local.sum(1,keepdims=True))
            values.append(v)
            scale = np.maximum(0,1-abs(np.clip(along[active],0,length)-pos)/span)
            rebuilt += sample(v)*scale[:,None]
        diff = residual(rebuilt)
        if diff.mean() < .84*worst.mean():
            worst,profiles = diff,values
    if worst.mean()>min(17,contrast*.16) or np.mean(worst>32)>.16 or np.mean(worst>62)>.033:
        return
    if np.max(abs(profile[[1,-2]]-profile[[0,-1]]))>31:
        return
    delta = normal*half
    poly = np.array([p-delta,q-delta,q+delta,p+delta],dtype='float32')
    def rounded(values):
        return [round(float(i),4) for i in values]
    paint = dict(d='M'+'L'.join(pair(*v) for v in poly)+'Z', profiles=[])
    if len(profiles)>1:
        paint['tangent']=rounded((*p,*q))
    for values in profiles:
        anchor = values[values[:,3].argmax()]
        fallback = anchor[:3]*255/max(1,anchor[3])
        stops = [[round(i/(len(samples)-1),5),*color(value,fallback)] for i,value in enumerate(values)]
        paint['profiles'].append([*rounded((*poly[0], *poly[3])),stops])
    return (length*min(contrast,145)/(1+worst.mean()*.036),poly,paint)


def fit_edges(image):
    src = premultiplied(image)
    light = (.79*np.mean(src[:,:,:3],axis=2)+.21*src[:,:,3]).astype('uint8')
    lines = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD,.92,.61,1.4).detect(light)[0]
    if lines is None:
        return []
    candidates = []
    for p,q in lines.reshape(-1,2,2):
        vector = q-p
        length = np.linalg.norm(vector)
        if length<17 or min(abs(vector))<max(1.25,.011*length):
            continue
        normal = np.array([vector[1],-vector[0]])/length
        # On either slope LSD orients the segment with the brighter side
        # to the same side. Centre the ribbon on the luminous part.
        origin = p + normal*.96
        n = int(np.ceil(length/112))
        for i in range(n):
            start = origin + vector*max(i/n,.65/length)
            end = origin + vector*min((i+1)/n,1-.65/length)
            for half in (3.35,2.45):
                item = ribbon(src,start,end,normal,half)
                if item is not None:
                    candidates.append(item)
                    break
    # Non-overlap is required for the even-odd hole in the background.
    shapes = []
    bands = []
    for _,poly,paint in sorted(candidates,key=lambda item:-item[0]):
        # Trim the ends at T-junctions instead of discarding a whole line
        # just because its first two pixels meet another diagonal edge.
        direction = poly[1]-poly[0]
        length = np.linalg.norm(direction)
        direction /= length
        left,right = 0.,length
        for other in shapes:
            area,points = cv2.intersectConvexConvex(poly,other)
            if area<=.01:
                continue
            d = (points.reshape(-1,2)-poly[0])@direction
            if d.max()<min(10,length*.28):
                left = max(left,d.max()+.025)
            elif d.min()>length-min(10,length*.28):
                right = min(right,d.min()-.025)
            else:
                right = -1
                break
        if right-left<12:
            continue
        poly[[0,3]] += direction*left
        poly[[1,2]] += direction*(right-length)
        paint['d']='M'+'L'.join(pair(*v) for v in poly)+'Z'

        shapes.append(poly)
        bands.append(paint)
        if len(bands)>=70:
            break
    return bands


def build(job):
    src,dest,png=job
    vector=json.loads(src.read_text())
    cv2.setNumThreads(1)
    bands=fit_edges(np.asarray(Image.open(png).convert('RGBA')))
    vector.pop('edgeBands',None)
    vector.pop('edgeProfileVersion',None)
    if bands:
        vector['edgeBands']=bands
    (dest/src.name).write_text(json.dumps(vector,separators=(',',':')))
    return src.stem,len(bands)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('styles',nargs='*')
    parser.add_argument('--source',type=Path,default=DESTINATION)
    parser.add_argument('--output',type=Path,default=DESTINATION)
    parser.add_argument('--workers',type=int,default=2)
    opt=parser.parse_args()
    opt.output.mkdir(parents=True,exist_ok=True)
    refs={p.stem.split('__')[-1]:p for p in CUTOUTS.rglob('*.png')}
    jobs=[(p,opt.output,refs[p.stem]) for p in sorted(opt.source.glob('*.json'))
          if (not opt.styles or p.stem in opt.styles)
          and (p.stem in PRESERVE_BASE or '"contourFit":' in p.read_text())]
    with ProcessPoolExecutor(max_workers=opt.workers) as pool:
        for result in pool.map(build,jobs):
            print(*result,flush=True)
