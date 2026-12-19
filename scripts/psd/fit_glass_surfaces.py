"""Fit transparent glass and fine strokes without hard palette cutoffs.

Read the Photoshop export in premultiplied sRGB. Apply a continuous
piecewise-linear basis across the glass and preserve separately modelled
diagonal rails, hand-authored symbols and outlines. The controls are
adaptive gradient stops, independent of the SVG's viewport scale.
"""
from concurrent.futures import ProcessPoolExecutor
import argparse
from pathlib import Path
import json
import math
import re

import cv2
import numpy as np
from PIL import Image
from vectorize_titles import AUTHORED, CUTOUTS, DESTINATION, premultiplied


def planes(im):
    h,w=im.shape[:2]
    # Denoise only flat glass. Preserve the peak and flanks of thin glints.
    smoothed=cv2.GaussianBlur(im,(5,5),.98)
    diff=np.max(np.abs(smoothed-im),axis=2)
    signal=im+np.clip(1-diff/9,0,1)[:,:,None]*(smoothed-im)
    return signal


def cross_sections(image):
    # Remove redundant controls from linear ramps, testing all four channels.
    # Keep a control on either side of any pronounced change of slope.
    h,w=image.shape[:2]
    diff=np.max(abs(image[2:]+image[:-2]-2*image[1:-1]),axis=2)
    feature=(np.minimum(diff,35).mean(1)+.055*np.max(cv2.blur(diff,(5,1)),axis=1))
    selected=set([0,h-1])
    selected.update(int(k)+1 for k in np.flatnonzero(feature>1.18))
    # Additional controls on gradual nonlinear illumination ramps.
    candidates=sorted(selected)
    queue=list(zip(candidates,candidates[1:]))
    while queue:
        i,j=queue.pop()
        if j-i<2:continue
        t=np.arange(1,j-i,dtype='float32')[:,None,None]/(j-i)
        ref=image[i,::3]*(1-t)+image[j,::3]*t
        delta=np.max(abs(image[i+1:j,::3]-ref),axis=2)
        score=delta.mean(axis=1)+.15*cv2.blur(delta,(3,1)).max(axis=1)
        a=score.argmax()
        if score[a]>1.35:
            k=int(i+1+a)
            selected.add(k)
            queue.extend([(i,k),(k,j)])
    return sorted(selected)


def horizontal_knots(z,tol):
    # Douglas-Peucker in colour space. Scale the coordinate axis so
    # vertical edges retain their colour extrema instead of being cut off.
    n=len(z)
    xx=np.arange(n,dtype='float32')*180
    channels=[]
    for i in (0,1,2,3):
        points=np.column_stack((xx,z[:,i]))
        v=cv2.approxPolyDP(points,tol if i!=3 else tol*1.16,False).reshape(-1,2)
        channels.append(np.rint(v[:,0]/180).astype(int))
    # Adjacent channels often select different controls for the same
    # inflection. Remove only controls that interpolate on all four axes.
    use=np.unique(np.concatenate(channels))
    for _ in range(3):
        l,m,r=use[:-2],use[1:-1],use[2:]
        if not len(m):break
        t=((m-l)/(r-l))[:,None]
        delta=np.max(np.abs(z[m]-((1-t)*z[l]+t*z[r])),axis=1)
        drop=(delta<tol*.74)&(delta<=np.r_[np.inf,delta[:-1]])&(delta<np.r_[delta[1:],np.inf])
        if not np.any(drop):break
        use=use[np.r_[True,~drop,True]]
    return use


def ramp(z,tol):
    w=len(z)
    pos=horizontal_knots(z,tol)
    a=z[pos,3]/255
    pigment=z[pos,:3]/np.maximum(.002,a[:,None])
    # A transparent endpoint inherits the colour of the nearest paint.
    # This avoids a dark fringe when SVG interpolates unassociated RGB.
    painted=np.flatnonzero(a>.018)
    if len(painted)==0:return [[0,'#000000',0],[1,'#000000',0]]
    zero=np.flatnonzero(a<.008)
    if len(zero):
        i=np.searchsorted(painted,zero)
        l,r=painted[np.maximum(0,i-1)],painted[np.minimum(len(painted)-1,i)]
        pigment[zero]=pigment[np.where(pos[zero]-pos[l]<pos[r]-pos[zero],l,r)]
    pigment=np.clip(np.rint(pigment),0,255).astype('uint8')
    return [[round((int(p)+.5)/w,7),'#'+c.tobytes().hex(),round(float(t),4)]
            for p,c,t in zip(pos,pigment,a)]


def transverse(band):
    # Fit a bounded transition. An overcompressed stop range creates a
    # solid false-colour shelf on either side of a semitransparent stroke.
    # Blend the measured distances back into the fitted positions while
    # retaining the original colour and alpha of every shoulder.
    for x,y,u,v,stops in band['profiles']:
        n=round(math.hypot(x-u,y-v)*5)
        if len(stops)<n+1 or not n:continue
        # Only an extremum shared by two adjusted flanks can be repeated.
        remove=len(stops)-(n+1)
        repeated=[j for j in range(len(stops)-1) if stops[j][1:]==stops[j+1][1:]]
        repeated.sort(key=lambda i:-(stops[i+1][0]-stops[i][0]))
        if len(repeated)<remove: continue
        dup=set(repeated[:remove])
        step=0
        for j,s in enumerate(stops):
            s[0]=round(.35*s[0]+.65*step/n,7)
            if j not in dup:step+=1
        if not all(a[0]<b[0] for a,b in zip(stops,stops[1:])):
            raise ValueError('Invalid transverse gradient')


def register(band,image):
    # Verify the hue, opacity and direction along the complete strip.
    # Trim occluded ends and never extend a straight line around a bend.
    poly=np.array([float(x) for x in re.findall(r'-?[0-9.]+',band['d'])]).reshape(4,2)
    axis=poly[1]-poly[0]
    length=np.linalg.norm(axis)
    # A tangent-varying strip across an illuminated hub cuts through
    # intersecting lines. Keep only straight, isolated diagonal strokes.
    rail=band['profiles']
    if len(rail)!=1 or length<17 or min(abs(axis))<max(5,.145*length):return False
    p=np.array(rail[0][:2])
    vec=np.array(rail[0][2:4])-p
    w=np.linspace(0,1,21)
    count=max(6,round(length))
    t=(np.arange(count)+.5)/count
    uv=poly[0]+axis*t[:,None,None]+vec*w[:,None]-.5
    target=cv2.remap(image,uv.astype('float32'),None,cv2.INTER_LINEAR)
    def sample(paint):
        a=paint[4]
        colors=np.array([[*bytes.fromhex(s[1][1:]),255]for s in a])*np.array([s[2]for s in a])[:,None]
        return np.array([np.interp(w,[s[0] for s in a],c)for c in colors.T]).T
    values=np.array([sample(s)for s in rail])
    result=values[0]
    diff=abs(result-target)
    error=(diff.mean(axis=(1,2))*.7+diff.max(axis=(1,2))*.3)
    contrast=np.ptp(values,axis=1).max()
    if contrast<65 or np.median(error)>8 or error.max()>15:return False
    # Compare both shoulders and the two ends to the continuous surface.
    # Never paint over a neighbouring mark, even for a single sample.
    if max(diff[:,[0,-1]].max(),diff[[0,-1]].max())>24:return False
    return True


def build(job):
    path,output,ref,tolerance=job
    src=json.loads(path.read_text())
    if src.get('glassFit') or (AUTHORED/path.name).exists():return
    if path.stem in {'main-set62-051','main-material-021','main-set64-021'}:return
    cv2.setNumThreads(1)
    image=planes(premultiplied(np.asarray(Image.open(ref).convert('RGBA'))))
    h,w=image.shape[:2]
    # A low-amplitude glass panel has little contrast to hide RGB rounding.
    if path.stem.startswith('framed-') or path.stem in {'main-set62-038','main-set62-057'}:
        tolerance=min(.88,tolerance)
    levels=cross_sections(image)
    rows=[dict(y=i+.5,stops=ramp(image[i],tolerance)) for i in levels]
    count=sum(len(r['stops']) for r in rows)
    if count>13000:
        # Large repeating textures are separate paths in the detail layer.
        tol=min(7.6,tolerance*(count/11000)**.72)
        rows=[dict(y=i+.5,stops=ramp(image[i],tol)) for i in levels]
    count=sum(len(r['stops']) for r in rows)
    for b in src.get('edgeBands',[]):transverse(b)
    if 'edgeBands' in src:
        src['edgeBands']=[b for b in src['edgeBands'] if register(b,image)]
    src.pop('contourClip',None)
    src.update(paths=[],glassFit=1,contourFit=2,edgeProfileVersion=3,
               surfaces=[dict(rows=rows,interpolation='premultiplied')])
    (output/path.name).write_text(json.dumps(src,separators=(',',':')))
    return path.stem,len(rows),count


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=DESTINATION)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--workers',type=int,default=2)
    parser.add_argument('--tolerance',type=float,default=3.35)
    parser.add_argument('keys',nargs='*')
    opt=parser.parse_args()
    refs={f.stem.split('__')[-1]:f for f in CUTOUTS.rglob('*.png')}
    opt.output.mkdir(parents=True,exist_ok=True)
    jobs=[(f,opt.output,refs[f.stem],opt.tolerance)for f in sorted(opt.source.glob('*.json'))
          if not opt.keys or f.stem in opt.keys]
    with ProcessPoolExecutor(max_workers=opt.workers) as pool:
        for result in pool.map(build,jobs):
            if result:print(*result,flush=True)
