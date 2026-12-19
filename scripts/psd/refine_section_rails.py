"""Reconstruct the three scene ornaments and repair two PSD trim layers.

Uses the original artwork coordinates in Photoshop无字切图. These seven
ornaments are independent of the generated contour artwork. For 001, 017,
030 and 041 run after rebuild_section_details.py, which supplies the PSD shapes.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from rebuild_directional_headers import Header, OUTPUT, box, fade, poly, stops


def blue_bezel(output):
    h=Header('section-scene-001')
    # The two rectangular lighting layers meet near y=25.4 and 53.0.
    # The diffuse blue glow behind the two bezels is asymmetric, so fit the
    # uncluttered colour stops on each side independently, avoiding icons.
    xs=[0,6,12,16,19,25,26,28,31,39,41,44,45,49,52,65,72,78,85,95,111,129,151,180,210,
        232,255,272,296,318,344,370,383,395,404,411,415,428,432,434,439,440,448,
        451,453,455,460,465,469,473,479]
    rows=[]
    for y in [0,6,10,13,15,16,17,20,23,24,25,26,29,32,34,36,38,40,42,44,46,
              49,52,53,54,56,59,61,62,63,66,69,73,76]:
        samples=[]
        for x in xs:
            # Exclude the shoulders of the outer bevel from the light layer.
            if 17<=y<=25 or 52<=y<=61:
                if 20<=x<=31 or 448<=x<=459:
                    continue
            if y<=29 or y>=49:
                if 39<=x<=44 or 435<=x<=440:
                    continue
            p=h.png[y,x]
            samples.append([round((x+.5)/h.w,7),'#'+bytes(p[:3]).hex() if p[3]>0 else '#1986fa',
                            round(float(p[3])/255,5)])
        rows.append(dict(y=0 if y==0 else 77 if y==76 else y+.5,stops=samples))
    h.asset['surfaces']=[dict(rows=rows)]
    for flip in (False,True):
        def fx(x):
            return centre2-x if flip else x
        def shape(coords):
            return poly(*[(fx(x),y) for x,y in coords])
        centre2=480.75
        outer=shape([(21.16,24.28),(30.85,17.88),(24.63,25.15),
                     (24.63,52.24),(31.02,60.23),(21.16,54.71)])
        h.draw(outer,[0,18,0,60,stops((0,'#43afff',.32),(.44,'#3fa7ff',.259),
                                      (.66,'#44afff',.26),(1,'#46b1ff',.319))])
        centre2=480.08
        inner=shape([(33.03,27.22),(44.04,21.71),(38.18,29.81),
                     (38.18,50.04),(43.61,57.59),(33.03,52.77)])
        h.draw(inner,[0,22,0,57,stops((0,'#0080ef',1),(.28,'#0093f1',1),
               (.52,'#00abf4',1),(.8,'#00c7f8',1),(1,'#00d6fa',1))])
        # Slightly rounded corners at all three arrow tips, in PSD coordinates.
        centre2=480.73
        def pt(x,y):
            return f'{fx(x):.3f} {y}'
        d=(f'M{pt(54.17,33.55)}Q{pt(54.17,31.15)} {pt(56.3,32.55)}'
           f'L{pt(62.54,37.64)}Q{pt(64.02,39)} {pt(62.54,40.16)}'
           f'L{pt(56.3,45.16)}Q{pt(54.17,46.38)} {pt(54.17,44.18)}Z')
        h.draw(d,[0,32,0,45,stops((0,'#5acfff',1),(.5,'#52ccff',1),(1,'#5acfff',1))])
    h.save(output)


def sloped_glint(output):
    h=Header('section-scene-003')
    # PS layers 589,590,591. Do not overpaint the ends of the hairline.
    h.draw(box(0,24,405,1),[0,0,405,0,fade('#abb2bf',(0,.62745),(4/405,.62745),
        (4/405,.38824),(401/405,.38824),(401/405,.62745),(1,.62745))])
    # The sharp parallelograms and the reflected glow have separate falloffs.
    h.draw('M10 3H71V14H6Z',[8,0,71,0,fade('#2fb3e9',(0,.337),(.19,.248),
           (.34,.16),(.51,.071),(.64,.035),(.76,.014),(1,0))])
    h.light(6.56,8.45,11.2,16.2,fade('#20a9ff',(0,.485),(.26,.41),(.5,.236),
            (.73,.085),(.92,.012),(1,0)),21.8)
    h.draw('M9.6 3H13.94L9.81 14H5.5Z',[0,3,0,14,stops(
        (0,'#1990e4',1),(.45,'#27aaee',1),(1,'#3dccf7',1))])
    h.draw('M7 1H12L6 16H1Z',[0,1,0,16,stops(
        (0,'#4dc6ff',1),(.12,'#62cdff',1),(.26,'#8cdaff',1),
        (.45,'#d0f1ff',1),(.58,'#f1faff',1),(.72,'#feffff',1),(1,'#feffff',1))])
    h.save(output)


def led_grid(output):
    h=Header('section-scene-004')
    # Figure 11, 38x28. The PS antialiasing samples originate in the
    # translucent LED artwork, not in the two horizontal 1px rules.
    h.draw(box(0,0,777.94,1)+box(0,56,777.94,1),'#66e4ff',128/255)
    # Each LED has a bright core, then a short, graded fringe. Fit it
    # along two axes, preserving a fully defined square in the middle.
    for col in range(4):
        for row in range(max(0,2-col),3):
            x=42+col*10
            y=16+row*10
            window=h.png[y+1,x-1:x+9,3]
            start=0 if col==0 else -1
            end=8 if col==3 else 9
            core=window[1+start:1+end]
            # The leading and trailing slopes occupy less than a pixel.
            # Leave straight segments in the interior to avoid aliased bumps.
            points=sorted(set([0,1,2,len(core)//2,len(core)-3,len(core)-2,len(core)-1]))
            values=[((j+.5)/len(core),min(1,float(core[j])/255)) for j in points]
            tint=[x+start,0,x+end,0,fade('#00ffff',*values)]
            top = y if row==0 else y-1
            bottom = y+8 if row==2 else y+9
            ramps = ([(y,.82),(y+1.25,1)] if row==0 else
                     [(y-.5,.226),(y+.5,.68),(y+1.5,1)])
            ramps.extend([(y+6.5,1),(y+7.5,.933)] if row==2 else
                         [(y+6.5,1),(y+7.5,.67),(y+8.5,.22)])
            depth=[0,top,0,bottom,fade('#ffffff',
                   *[(round((t-top)/(bottom-top),5),a) for t,a in ramps])]
            h.draw(box(x+start,top,end-start,bottom-top),tint,paintMask=depth)
    h.save(output)


def repair_ends(output):
    for key in ['section-001','section-017','section-030','section-041']:
        p=OUTPUT/(key+'.json')
        ob=json.loads(p.read_text())
        paths=ob['paths']
        if key=='section-001':
            # Preserve the tapered paint mask of the original, but calibrate
            # its blue-cyan stroke against the unoccluded left shoulder.
            paths[2][1]='#1ab4e0'
            paths[2][3]=[4,0,540,0,stops((0,'#1ab4e0',1),(.21,'#19bfda',1),
                       (.51,'#20dafe',1),(1,'#20eeff',1))]
        elif key=='section-017':
            # PSD's grouped stroke has a dark blue tint. The previous white
            # stroke had been applied twice with the child opacity instead.
            if len(paths)==5:
                panel1,_,panel2,_,dot=paths
                panel1[0]='M3.3897 4H854.3489V80H3.3897Z'
                panel2[0]='M60.4585 4H854.3489V80H60.4585Z'
                def rule(d,col,seq):
                    return [d,col,1,[59,0,799,0,fade(col,*seq)]]
                ob['paths']=[panel1,panel2,
                    rule(box(59.2,3,739.35,1),'#0a3e79',[(0,.108),(.19,.226),
                         (.39,.294),(.62,.294),(.82,.237),(1,.027)]),
                    rule(box(59.2,4,739.35,1),'#50b0f8',[(0,.144),(.2,.203),
                         (.46,.218),(.72,.211),(.91,.136),(1,.013)]),
                    rule(box(59.2,79,739.35,1),'#50b0f8',[(0,.156),(.2,.23),
                         (.46,.256),(.72,.236),(.91,.165),(1,.019)]),
                    [box(59.1,5,1.05,74),'#169fe9',.15],dot]
        elif key=='section-030':
            # The source's yellow-green panel edge is a different layer
            # from the tall blue gradient plate and the yellow arrow.
            edge=[box(3,3,4,60),'#cff33e',1]
            if edge not in paths:
                paths.append(edge)
        else:
            # The original open path was intended to be stroked inside.
            # Draw both brackets as closed fills to keep the corners joined.
            assert len(paths)==18
            for j in range(1,12):
                y=(59,54,49,44,39,33,28,23,18,13,8)[j-1]+.5
                d=f'M7 {y}H798.7'
                alpha=fade('#0dfcff',(0,.26),(.102,.225),(.194,.187),(.362,.093),
                           (.50,.038),(.662,.112),(.828,.205),(1,.28))
                paths[j]=[d,'#0dfcff',1,[7,0,798.7,0,alpha],
                          dict(stroke=dict(width=.5,cap='butt',join='miter'))]
            for j,d,x,x2 in [(12,'M23 4H3V64H23V60H7V8H23Z',3,23),
                              (13,'M782 3.54H802.66V64.42H782V60.39H798.7V7.56H782Z',802.66,782)]:
                paths[j]=[d,'#0dfcff',1,[x,0,x2,0,fade('#0dfcff',(0,.949),(.17,.835),
                          (.42,.587),(.7,.32),(1,.179))]]
        (output/p.name).write_text(json.dumps(ob,separators=(',',':')))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=OUTPUT)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    for maker in (blue_bezel,sloped_glint,led_grid,repair_ends):
        maker(args.output)
