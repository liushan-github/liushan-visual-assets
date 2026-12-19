"""Draw the open fillets, blue glass keys and mirrored chevrons of both TOP38s.

All coordinates refer to the two 1920 x 114 Photoshop artboards. Use the
layer bounds for registration and text-free exports for colour measurements.
"""
import argparse
from pathlib import Path

from rebuild_directional_headers import Header, OUTPUT, box, fade, line, num, oval, poly, stops

BLUE = '#4ea1ff'
ICE = '#fafeff'
KEYS = ('main-material-038', 'main-set64-038')


def combs(h):
    # The two texture layers have the same period but separate crops. Measure
    # the pulse direction and compensate for the original antialias coverage.
    for offset in (88,1593):
        crop = box(offset,32,229,26)
        for i in range(16):
            c=offset+42.15+16.07*i
            # A single diagonal axis per hatch keeps the centreline sharp,
            # with each edge feathered independently of the glass keys.
            d=poly((c-30-2.2,30),(c-30+2.2,30),(c-60+2.2,60),(c-60-2.2,60))
            tint=[c-2.2,0,c,2.2,fade('#a2ffef',(0,0),(.13,.11),(.27,.277),
                    (.4,.329),(.6,.329),(.73,.277),(.87,.11),(1,0))]
            h.draw(d,tint,paintClip=dict(d=crop))


def glass(h):
    # Four independently positioned PS parallelograms. Both copies of each
    # key share a transverse reflection profile and a 1px outline.
    for x,shift in [(362,-17),(522,-17),(1234,13),(1394,13)]:
        width=143
        points=[(x,17),(x+width,17),(x+width+shift,70),(x+shift,70)]
        plate=poly(*points)
        # The main colour changes from a cold azure ridge to a translucent
        # dark well, then to a much brighter reflection near the lower lip.
        tones=[]
        for y in (18,20,22,24,26,28,30,35,39,43,48,52,56,58,60,62,64,66,68):
            pixel=h.png[y,x+64]
            tones.append([round((y-18)/50,5),'#'+bytes(pixel[:3]).hex(),round(float(pixel[3])/255,5)])
        h.draw(plate,[0,18.5,0,68.5,tones])
        # Express the rim distance normal to each tilted side, never in
        # screen-space rows. The two edge reflections do not overlap.
        slope=shift/53
        for side,sign in ((x,1),(x+width,-1)):
            d=sign*13.9/(1+slope*slope)**.5
            shine=[side,17,side+d,17-d*slope,fade('#0c8fff',
                  (0,.675),(.106,.553),(.196,.414),(.288,.293),(.396,.207),
                  (.521,.120),(.653,.048),(.81,.012),(1,0))]
            h.draw(plate,shine)
        # Keep the physical border inside its own knockout, including the tips.
        h.stroke(plate,1,BLUE,align='inside')


def brackets(h):
    # Original frames 10044, 10059, 10062, 10065. The lower bevels and
    # the right-hand beam have different anchor heights; align independently.
    for right in (False,True):
        for bottom in (False,True):
            def pt(x,y):
                return num(1888-x if right else x)+' '+num(97-y if bottom else y)
            # Trace each outer and inner tangent independently. The PSD
            # bottom trims are one pixel closer to the plate on both sides.
            outer = (1.2 if bottom else 2) if right else (2 if bottom else 1.13)
            inner = (2.2 if bottom else 3.2) if right else (3.2 if bottom else 2.13)
            shoulder = 11.65 if right else (11.2 if bottom else 10.38)
            top = 39 if (right or bottom) else 40
            edge = 712.18 if right else (712.42 if bottom else 711.95)
            foot = (733.8 if bottom else 734.15) if right else 733.27
            join = 16.67 if right else 17.05
            cy = shoulder*.54+outer*.46
            path=(f'M{pt(814,outer)}L{pt(748.86,outer)}'
                  f'C{pt(741.38,outer)} {pt(737.96,cy)} {pt(foot,shoulder)}'
                  f'L{pt(edge,top)}L{pt(edge+5.17,top)}L{pt(734.02,join)}'
                  f'L{pt(733.61,shoulder+1.76)}'
                  f'C{pt(738.04,cy+.8)} {pt(741.65,inner)} {pt(749.07,inner)}'
                  f'L{pt(753.22 if not right else 754.85,inner)}L{pt(757,6)}L{pt(797.1,6)}'
                  f'L{pt(802.61 if not right else 800.85,inner)}L{pt(814,inner)}Z')
            h.draw(path,ICE)


def lens(h):
    # The transparent blue plate behind the white open rails.
    panel=('M750.4 15H1132.1Q1137.5 15 1140.35 19.5L1153.15 38.64'
           'Q1158.8 47.54 1153.3 58.66L1142.63 76.35Q1139.92 82 1133.8 82'
           'H753.2Q747.5 82 744 77.2L733.03 59.65Q725.4 48.58 732.55 37.4'
           'L744.32 18.89Q746.92 15 750.4 15Z')
    colors=[]
    for y in (16,49,53,57,61,64,67,70,73,75,77,79,81):
        p=h.png[y,885]
        colors.append([round((y-16)/65,5),'#'+bytes(p[:3]).hex(),round(float(p[3])/255,5)])
    h.draw(panel,[0,16.5,0,81.5,colors])
    # Separate hairlines, with breaks directly inside the blue fillets.
    h.draw('M772 15H1117V16H969V19H918V16H772Z'
           'M772 80H918V77H969V80H1117V81H772Z',BLUE)
    h.stroke('M729.43 39.89L744.02 19.69Q746.97 15.48 752.18 15.52L763.94 16.03',
             1.18,BLUE)
    h.stroke('M729.42 56.07L743.93 76.81Q746.48 80.56 751.73 80.53L763.02 80.14',
             1.06,BLUE)
    h.stroke('M1124 16.96L1134.57 16.59Q1139.95 16.35 1142.6 20.31L1157.55 40.82',
             1,BLUE)
    h.stroke('M1125 81.05L1135.57 81.45Q1140.86 81.62 1143.45 77.91L1159.48 56.92',
             1,BLUE)
    # Three 45 degree teeth on each side. The common join is a vertex,
    # avoiding antialias gaps between the two halves of a chevron.
    for x,sign in [(711,1),(1176,-1)]:
        for i in range(3):
            start=x+sign*12*i
            h.draw(poly(*[(start+sign*u,v) for u,v in
                        [(0,44),(9,44),(14,49),(9,54),(0,54),(5,49)]]),BLUE)


def indicators(h):
    for x in (906,916):
        h.draw(poly((x,99),(x+7,99),(x+13,105),(x+7,111),(x,111),(x+6,105)),'#f8faff',.302)
    # Tiny cut-out cloud in front of a solid sun. The rays are separate
    # round-ended lines to preserve the gaps at high zoom.
    color='#f8fbff'
    h.draw('M967.63 98.8C969.94 95.28 975.27 95.99 976.07 100.32'
           'Q976.46 102.08 975.3 104.13L972.42 104.24'
           'Q971.26 100.68 967.63 100.41Z',color)
    h.draw('M967.55 99.15C963.67 99.15 960.91 102.03 960.91 105.78'
           'C960.91 109.44 963.67 112.06 967.46 112.06H975.12'
           'C980.37 112.06 981.08 103.86 975.15 103.69H973.47'
           'C972.77 101.13 970.59 99.15 967.55 99.15Z'
           'M967.52 100.95C964.82 100.95 962.67 103.07 962.67 105.76'
           'C962.67 108.32 964.75 110.29 967.52 110.29H975.13'
           'C978.21 110.29 978.12 105.56 975.1 105.56H971.9'
           'C971.75 102.98 970.26 100.95 967.52 100.95Z',color)
    h.draw('M971.89 93.89V94.91M966.96 96.03L967.74 96.84M976.17 96.89L976.92 96.09'
           'M977.66 100.92H978.7',color,stroke=dict(width=1.75,cap='round'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=OUTPUT)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    for name in KEYS:
        header=Header(name)
        for layer in (combs,glass,brackets,lens,indicators):
            layer(header)
        header.save(args.output)
