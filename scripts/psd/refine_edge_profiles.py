"""Recover the sharp cores of diagonal rails from the sampled edge gradients.

Run after fit_title_edges. The paths and the high/low colours do not change.
For a steep transition we reduce its spread around the derivative centroid.
The integral of the edge contrast therefore stays constant to first order.
"""
import argparse
from pathlib import Path
import json
import math

import numpy as np
from vectorize_titles import DESTINATION, AUTHORED


def tighten(profile):
    x, y, u, v, stops = profile
    n = len(stops)
    offsets = np.array([s[0] for s in stops])
    if n < 6 or not np.allclose(offsets, np.linspace(0, 1, n), atol=.00001):
        return 0
    samples = np.array([[*bytes.fromhex(rgb[1:]), 151] for _, rgb, _ in stops])
    p = samples * np.array([s[2] for s in stops])[:, None]
    delta = np.diff(p, axis=0)
    strength = np.linalg.norm(delta,axis=1)
    # Preserve fades, diffuse highlights, and the paint at the strip ends.
    # An isolated transition has a compact peak with aligned colour changes.
    step = math.hypot(x-u, y-v)/(n-1)
    used = set()
    transitions = {}
    for center in np.argsort(-strength):
        peak = strength[center]
        if peak < 25:
            break
        if center in used or center==0 or center==n-2 or peak < max(strength[center-1], strength[center+1]):
            continue
        direction = delta[center]/peak
        projection = delta@direction
        def linked(j):
            return (j not in used and projection[j]>peak*.079 and
                    projection[j]>strength[j]*.58)
        lo = hi = int(center)
        while lo>0 and center-lo<3 and linked(lo-1):
            lo -= 1
        while hi<n-2 and hi-center<3 and linked(hi+1):
            hi += 1
        mass = projection[lo:hi+1]
        contrast = mass.sum()
        if hi==lo or contrast<50 or contrast*step/peak>1.44:
            continue
        if (lo and projection[lo-1]>.16*peak) or (hi<n-2 and projection[hi+1]>.16*peak):
            continue
        span = offsets[lo:hi+2]
        pivot = np.average((span[:-1]+span[1:])*.5, weights=mass)
        # Do not collapse the shoulder of a broad or low-contrast reflection.
        factor = .78 - .49*np.clip((peak-24)/52,0,1)*np.clip((1.54-contrast*step/peak)/.44,.22,1)
        transitions[lo] = (hi+1, pivot + factor*(span-pivot))
        used.update(range(lo,hi+1))
    if not transitions:
        return 0
    shifted = []
    i=0
    while i<n:
        if i in transitions:
            end, span = transitions[i]
            shifted.extend([[round(float(t),7),*stops[i+k][1:]] for k,t in enumerate(span)])
            i = end
            # Keep a constant-colour shelf between neighbouring inflections.
            if i in transitions:
                continue
        else:
            shifted.append(stops[i])
        i += 1
    if any(a[0]>=b[0] for a,b in zip(shifted,shifted[1:])):
        raise ValueError('Non-monotone gradient')
    profile[4]=shifted
    return len(transitions)


def refine(source, output, styles=None):
    count=0
    output.mkdir(parents=True,exist_ok=True)
    for path in sorted(source.glob('*.json')):
        if (styles and path.stem not in styles) or (AUTHORED/path.name).is_file():
            continue
        data=json.loads(path.read_text())
        if data.get('edgeProfileVersion')==2:
            continue
        total = 0
        for band in data.get('edgeBands',[]):
            total += sum(tighten(profile) for profile in band['profiles'])
        if total:
            data['edgeProfileVersion']=2
            (output/path.name).write_text(json.dumps(data,separators=(',',':')))
            count += 1
            print(path.stem,total)
    print('Updated',count,'styles')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('styles',nargs='*')
    parser.add_argument('--source',type=Path,default=DESTINATION)
    parser.add_argument('--output',type=Path,default=DESTINATION)
    opt=parser.parse_args()
    refine(opt.source,opt.output,opt.styles)
