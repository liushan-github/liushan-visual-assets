"""Recover the paired TOP49 rails as connected line work.

Both 1920 x 90 smart-object previews have the same artwork. Their main plates
share a silhouette, while the two rail folds use different angles. Preserve
the measured dot fields separately from that geometry.
"""
from pathlib import Path
import numpy as np
import argparse

from rebuild_directional_headers import Header, ASSETS, poly, line, swatch
from rebuild_micro_edges import dot_fields


def ramp(y1, y2, samples):
    return [0,y1,0,y2, [[round((y-y1)/(y2-y1),5),c,a] for y,c,a in samples]]


def build(key, folder):
    h=Header(key)
    p=h.png
    if p.shape[:2]!=(90,1920):
        raise ValueError('The measured TOP49 plate requires the original 1920 x 90 cutout')
    # The perimeter wire is a continuous offset of the lower silhouette.
    # The glow originates at the bottom wire and fades toward the ends.
    rails=[(0,8.52),(131.88,8.52),(140.41,13.15),(220.12,13.15),(235.36,19.88),
           (418.17,19.88),(448.95,38.36),(525.65,38.36),(532.45,45.65),(560.43,45.65),
           (587.13,83.74),(1326.45,83.74),(1349.21,45.65),(1376.84,45.65),(1383.83,38.36),
           (1461.52,38.36),(1492.75,19.88),(1675.39,19.88),(1690.58,13.15),
           (1770.39,13.15),(1778.96,8.52),(1915.54,8.52)]
    samples=[(1,'#1791e4',.102),(10,'#1496ea',.14),(28,'#109af2',.215),
             (45,'#0d9ff5',.29),(62,'#0da0f7',.357),(84,'#0ba1f9',.439)]
    # Extend the plate right to the far side of its wire. This avoids
    # splitting the translucent stroke into two visibly different shades.
    vertices=np.array(rails,dtype=float)
    tangents=np.diff(vertices,axis=0)
    tangents/=np.linalg.norm(tangents,axis=1)[:,None]
    normals=np.column_stack((-tangents[:,1],tangents[:,0]))
    mitres=np.vstack([normals[0],normals])+np.vstack([normals,normals[-1]])
    outline=vertices+mitres*2.056/np.sum(mitres**2,axis=1)[:,None]
    h.draw(poly((0,1.17),*outline,(1915.54,1.17)),ramp(1,84,samples))
    # Recover the centre's translucent overlay from a clear cross-section,
    # undoing source-over to avoid adding the outer plate's alpha twice.
    pane=[]
    for y,x in [(1,225),(4,225),(12,315),(18,501),(26,496),(35,500),(45,573),
                (58,589),(69,590),(76,594),(80,594)]:
        fg=p[y,679].astype(float)
        bg=p[y,x].astype(float)
        a=(fg[3]-bg[3])/(255-bg[3])
        rgb=(fg[:3]*fg[3]-bg[:3]*bg[3]*(1-a))/(255*a)
        pane.append((y+.5,*swatch([*rgb,a*255])))
    h.draw(poly((577.45,1.17),(1334.12,1.17),(1283.56,82.8),(628.55,82.8)),
           ramp(1.5,80.5,pane))
    trim=ramp(8,84,[(8,'#43bdf5',.068),(13,'#4fcafa',.133),(20,'#54cdfd',.184),
                     (38,'#54ccfa',.405),(46,'#52ccfc',.50),(64,'#47c5ff',.713),(84,'#3ebfff',1)])
    h.stroke(line(*rails),2.07,trim)
    h.stroke('M577.45 1.17L628.56 83.92M1334.12 1.17L1283.32 83.92',1.49,
             ramp(1,84,[(1,'#12aeef',.052),(23,'#20bbff',.30),(52,'#30c7ff',.653),
                        (84,'#42d0ff',1)]))
    # Thin side echoes below the plate have a bell-shaped luminosity.
    for s in (1,-1):
        def mx(x):
            return x if s==1 else 1919.56-x
        d=line(*[(mx(x),y) for x,y in ((4,22.25),(133.78,22.25),(143.8,29.28),
                                       (223.07,29.28),(239.75,37.92),(428,37.92))])
        h.stroke(d,2.05,[mx(4),0,mx(428),0,[[0,'#5fd2ff',0],[.31,'#41cfff',.363],
                 [.523,'#2ccfff',.607],[.59,'#30d3ff',.51],[.83,'#38e4ff',.208],[1,'#3dedff',0]]])
    # Individual bevels at the bottom. The broad blue ribbon, illuminated
    # knife edge and three mint trapezoids are not symmetrical around x=960.
    blue=[628,0,1283,0,[[0,'#00a5ff',1],[.29,'#1fb7ff',1],[.493,'#3ac7ff',1],
                         [.69,'#21b9ff',1],[1,'#00a5ff',1]]]
    piece=[(626.87,81.18),(755.06,81.18),(759.55,77.32),(888.87,77.72),(900.01,80.09),
           (903.41,77.72),(915.27,77.72),(920.36,82.66),(996.76,82.66),(1001.86,77.72),
           (1014.16,77.72),(1017.15,80.24),(1028.13,77.72),(1147.14,77.72),(1150.31,81.57),
           (1284.85,81.57),(1282.63,84.55),(1123.11,84.55),(1114.18,87.55),(1102.12,87.55),
           (1096.25,84.43),(1027.73,84.43),(1019.28,88.83),(896.91,88.83),(891.42,84.16),
           (821.42,84.16),(813.47,87.5),(801.60,87.5),(793.07,84.16),(628.87,84.16)]
    h.draw(poly(*piece),blue)
    h.draw(poly((917.77,76.02),(1000.54,76.02),(995.32,80.73),(922.66,80.73)),'#00ffd7')
    for x in (816.82,1023.19):
        h.draw(poly((x,88.83),(x+6.23,86.02),(x+73.17,86.02),(x+76.91,88.83)),'#00ffd7')
    # dot_fields also creates holes for the earlier contour fallback. They
    # are unnecessary here: the round dots are drawn on transparent canvas.
    h.asset['retained']=''
    dot_fields(h)
    del h.asset['retained']
    if len(h.paths)<90:
        raise ValueError('Dot-field source layer changed')
    h.save(folder)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ASSETS/'psd-authored')
    folder=parser.parse_args().output
    folder.mkdir(exist_ok=True,parents=True)
    for group in ('material','set64'):
        build(f'main-{group}-049',folder)
