"""Calibrate transparent SVG paints against a textless Photoshop layer export.

Only strokes and glints whose antialias coverage differs from the Photoshop
layer get a separate edge treatment. Use low-detail contours for the extent
of those regions. Fit the paint itself with adaptive gradient control points.
The generated vectors do not depend on the reference image at runtime.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from fit_glass_surfaces import cross_sections,horizontal_knots
from vectorize_titles import CUTOUTS,premultiplied

def compensating_stops(line, pos):
    """Subdivide only where SVG's straight colour interpolation causes a halo."""
    x=pos.astype('float64')
    rgba=line[pos]
    for _ in range(3):
        a=rgba[:,3:4]
        ink=rgba[:,:3]/np.maximum(.05,a)
        error=np.max(np.abs(np.diff(ink,axis=0)),axis=1)*abs(np.diff(a[:,0]))*.25
        insert=np.flatnonzero((error>1.4)&(np.minimum(a[1:,0],a[:-1,0])>.5))
        if not len(insert):break
        x=np.insert(x,insert+1,(x[insert]+x[insert+1])/2)
        rgba=np.insert(rgba,insert+1,(rgba[insert]+rgba[insert+1])/2,axis=0)
    a=rgba[:,3]/255
    rgb=rgba[:,:3]/np.maximum(.0001,a[:,None])
    painted=np.flatnonzero(a>.001)
    if not len(painted):return [[0,'#000000',0],[1,'#000000',0]]
    clear=np.flatnonzero(a<=.001)
    if len(clear):
        n=np.searchsorted(painted,clear)
        l=painted[np.maximum(n-1,0)]
        r=painted[np.minimum(n,len(painted)-1)]
        rgb[clear]=rgb[np.where(x[clear]-x[l]<x[r]-x[clear],l,r)]
    # A zero-coverage gap between differently coloured strokes needs
    # distinct colours on the two sides. Otherwise the nearer pigment
    # leaks into the disappearing line and creates periodic dark specks.
    middle=np.flatnonzero((a[1:-1]<=.001)&(a[:-2]>.001)&(a[2:]>.001))+1
    if len(middle):
        rgb[middle]=rgb[middle+1]
        rgb=np.insert(rgb,middle,rgb[middle-1],axis=0)
        a=np.insert(a,middle,0)
        x=np.insert(x,middle,x[middle]-.001)
    pigment=np.clip(np.rint(rgb),0,255).astype('uint8')
    xx=((x+.5)/len(line)).round(8).tolist()
    alpha=np.round(a.astype('float64'),5).tolist()
    return [[v,'#'+p.tobytes().hex(),t]for v,p,t in zip(xx,pigment,alpha)]

def boundary(errors, threshold):
    # Close small holes and move the join out of the bright stroke.
    hot=(errors>=threshold).astype('uint8')
    hot=cv2.morphologyEx(hot,cv2.MORPH_CLOSE,np.ones((5,5),'uint8'))
    hot=cv2.dilate(hot,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    pad=5
    groups=cv2.findContours(cv2.copyMakeBorder(hot,pad,pad,pad,pad,cv2.BORDER_REPLICATE),
                            cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)[0]
    curves=[]
    for group in groups:
        poly=cv2.approxPolyDP(group,1.15,True).reshape(-1,2)
        if len(poly)<3:continue
        # At a cropped frame/halo the join should continue outside the
        # artboard. Otherwise the feather fades into black on that edge.
        curves.append('M'+'L'.join(f'{x-pad+.5:g} {y-pad+.5:g}'for x,y in poly)+'Z')
    return ''.join(curves),hot

def fit(image,threshold,selection,*,smooth_ramp=False,detail=None):
    levels=cross_sections(image)
    # Half-covered arrow tips may occupy just one column. Do not
    # average their vertical curvature across the title's full width.
    bends=np.max(abs(image[2:]+image[:-2]-2*image[1:-1]),axis=(1,2))
    levels=sorted(set(levels)|set(1+np.flatnonzero(bends>max(4,threshold*3))))
    if smooth_ramp:
        # A long low-contrast fade can bend by several levels between
        # controls even if its second derivative never exceeds one level.
        pending=list(zip(levels,levels[1:]))
        while pending:
            a,b=pending.pop()
            if b-a<2:continue
            weight=np.arange(1,b-a,dtype='float32')[:,None,None]/(b-a)
            residual=image[a+1:b]-(image[a]*(1-weight)+image[b]*weight)
            peak=np.max(np.abs(residual),axis=(1,2))
            if peak.max()>.85:
                mid=int(peak.argmax())+1+a
                levels.append(mid)
                pending.extend([(a,mid),(mid,b)])
        levels.sort()
    if selection is not None:
        keep=cv2.dilate(selection,np.ones((7,7),'uint8')).astype(bool)
        active=np.flatnonzero(np.any(keep,axis=1))
        # Include both endpoints of every run. Otherwise an oblique line or
        # the far end of a vertical gradient can jump over a narrow highlight.
        levels=sorted((set(levels)&set(active))|set(active[np.r_[True,np.diff(active)>1]])|
                      set(active[np.r_[np.diff(active)>1,True]]))
    else:keep=None
    rows=[]
    for y in levels:
        z=image[y]
        taps=horizontal_knots(z,threshold)
        if detail:
            left,right,tol=detail
            taps=np.unique(np.r_[taps[(taps<left)|(taps>=right)],
                                 left+horizontal_knots(z[left:right],tol)])
        if keep is not None:
            valid=keep[y]
            ends=np.flatnonzero(valid[1:]!=valid[:-1])
            taps=np.unique(np.r_[taps[valid[taps]],ends,ends+1,0,len(z)-1])
        rows.append(dict(y=float(y)+.5,stops=compensating_stops(z,taps)))
    return dict(interpolation='premultiplied',rows=rows)

def recover_grain(surface, signed, left, top, right, bottom):
    """Refine just the existing light/shadow bands, retaining adjacent stops."""
    w = signed.shape[1]
    for row in surface['rows']:
        y = int(row['y'])
        if not top <= y < bottom:
            continue
        line = signed[y]
        local = left + horizontal_knots(line[left:right], .28)
        stops = compensating_stops(line, local)
        original = row['stops']
        row['stops'] = ([s for s in original if s[0] < (left+.25)/w] +
                        stops + [s for s in original if s[0] > (right-.25)/w])

def build(job):
    key,ref,source,dest,residuals,tol,limit=job
    cv2.setNumThreads(1)
    file=key+'.json'
    authored=(source/'psd-authored'/file).exists()
    layer='psd-authored' if authored else 'psd-vectors'
    src=json.loads((source/layer/file).read_bytes())
    signed=premultiplied(np.asarray(Image.open(ref).convert('RGBA')))
    # These two fades are visible just above the noise floor: the shadow
    # under the first lamp, and the thin light at the bottom of the panel.
    faint_edge=key in ('main-set64-051','section-scene-006')
    selection=None
    finish=None
    if authored or (source/'psd-details'/file).exists():
        errors=cv2.imread(str(residuals/(key+'.png')))[:,:,2]
        assert errors.shape==signed.shape[:2]
        if key in ('main-set62-039','main-set62-032','main-set62-041','main-set64-053',
                   'section-022','section-010','section-scene-002','framed-033'):
            limit=4
        if faint_edge:
            limit=3
        if key=='main-set62-023':
            # The old inlay replaces the underside of the white rail with
            # a smooth fill. Use the same layer bounds for its fine texture.
            errors[153:254,224:642]=limit
        clip,area=boundary(errors,limit)
        if clip:
            finish=dict(clip=clip)
            if authored:selection=area
    if not authored:
        assert src.get('glassFit')
        src.pop('edgeBands',None)
        src['glassFit']=2
    # Suppress sub-byte noise in broad fills only. Preserve local extrema
    # throughout glints, cloud textures and transparent diagonal strokes.
    averaged=cv2.GaussianBlur(signed,(3,3),.65)
    delta=np.max(np.abs(averaged-signed),axis=2,keepdims=True)
    image=signed+np.clip(1-delta/2.3,0,1)*(averaged-signed)
    tolerance=tol if not authored else min(tol,1.05)
    if key in ('main-set62-032','main-set62-039','main-set62-041','framed-033',
               'section-022','section-010','section-scene-002','main-set64-053'):
        tolerance=.69
    if key in ('main-material-008','main-set64-008','main-set62-061','main-set64-060'):
        tolerance=.92
    if faint_edge:
        tolerance=.58
    long_fade = faint_edge or key in ('main-set62-032', 'main-set62-023')
    surface=fit(image,tolerance,selection,smooth_ramp=long_fade)
    count=sum(len(r['stops']) for r in surface['rows'])
    if count>22000 and tolerance>1:
        surface=fit(image,min(3.25,tolerance*(count/18000)**.67),selection,
                    smooth_ramp=long_fade)
        count=sum(len(r['stops']) for r in surface['rows'])
    if key in ('main-set62-030','main-set62-015'):
        # Low-contrast amber glass. Retain the slight colour variation
        # that separates the light columns from the diagonal filaments.
        # Dither is small relative to a thin beam. Protect those beams
        # with a high-pass residual and spend controls on broad changes.
        low=cv2.GaussianBlur(signed,(5,5),.94)
        delta=np.max(abs(signed-low),axis=2,keepdims=True)
        stable=low+np.clip((delta-1.1)/5.5,0,1)*(signed-low)
        if key=='main-set62-030':
            # Retain the fine filaments and shading across the central disc.
            centre=signed.shape[1]//2
            weight=np.clip((224-abs(np.arange(signed.shape[1])-centre))/48,0,1)
            stable+=weight[None,:,None]*(image-stable)
            surface=fit(stable,1.68,selection,smooth_ramp=True,
                        detail=(centre-208,centre+208,.72))
        else:
            surface=fit(stable,.46,selection)
        count=sum(len(r['stops']) for r in surface['rows'])
    if key in ('main-scene-005','main-set64-060'):
        # The fine light rays under the flare and the semitransparent
        # cloud tips are both lost when flat glass is denoised.
        w=image.shape[1]
        left,right=(1510,1688) if key=='main-set64-060' else (w//2-115,w//2+115)
        x=np.arange(w)
        blend=np.clip(np.minimum(x-left,right-x)/24,0,1).astype("float32")[None,:,None]
        texture=image+blend*(signed-image)
        surface=fit(texture,.92,selection,smooth_ramp=True,detail=(left,right,.42))
        count=sum(len(r['stops']) for r in surface['rows'])
    if key == 'main-set62-023':
        recover_grain(surface, signed, 224, 149, 642, 255)
    if key == 'main-scene-001':
        mid = signed.shape[1] // 2
        recover_grain(surface, signed, mid-166, 102, mid+166, 165)
    count=sum(len(r['stops']) for r in surface['rows'])
    if authored:
        assert finish
        finish['surface']=surface
    else:
        src['surfaces']=[surface]
    if finish:src['edgeFinish']=finish
    (dest/layer/file).write_text(json.dumps(src,separators=(',',':')))
    return key,len(surface['rows']),count,len(finish['clip']) if finish else 0

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ['source','output','measurements','titles']:
        p.add_argument('--'+name,type=Path,required=True)
    p.add_argument('--tolerance',type=float,default=1.38)
    p.add_argument('--limit',type=int,default=7)
    p.add_argument('--workers',type=int,default=2)
    opt=p.parse_args()
    for d in ('psd-authored','psd-vectors'):(opt.output/d).mkdir(exist_ok=True,parents=True)
    refs={f.stem.split('__')[-1]:f for f in CUTOUTS.rglob('*.png')}
    keys=json.loads(opt.titles.read_text())
    jobs=[(k,refs[k],opt.source,opt.output,opt.measurements,opt.tolerance,opt.limit) for k in sorted(keys)]
    with ProcessPoolExecutor(max_workers=opt.workers) as pool:
        for record in pool.map(build,jobs):print(*record,flush=True)
