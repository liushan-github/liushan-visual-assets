"""Recover title ornaments from text-free exports, in original board coordinates.

Recreate the 800% review corrections after regenerating the panel catalog.
No raster data is kept in the output. The retained path clips original
contours, while the glass below new shapes uses sparse gradient samples.
"""
import argparse
import json
from pathlib import Path
from rebuild_directional_headers import ASSETS, Header, box, oval, fade, stops
from rebuild_navigation_details import Details
from rebuild_swept_rails import surface
from vectorize_titles import premultiplied


def cut(h, d):
    h.asset['retained']+=d


def pointers(h):
    src=premultiplied(h.png)
    # Both arrows have individual left-to-right alpha, and their tips
    # overlap. Recover the background from the unobscured vertical sides.
    x1,x2=63,154
    d=box(63,63,91,66)
    cut(h,d)
    # The overlaid wave crosses behind both tips. Sample its two
    # envelopes separately to avoid importing staircase pixels.
    for x in (63,79,101,123,139,154):
        for y in range(63,129):
            if y<92 or 77<x<121:
                v=max(63,min(128,y))
                src[y,x]=(src[v,58]*(154-x)+src[v,155]*(x-63))/91
    upper=src.copy()
    for y in range(63,93):
        upper[y,63]=src[y,75] if y<66 else src[y,130]
        upper[y,154]=src[y,142] if y<76 else src[y,182]
    glass='M63 63H154V91.34Q91 79 63 63Z'
    surface(h,glass,[63,64,66,70,78,88,91],[63,154],upper)
    lower='M63 63Q91 79 154 91.34V129H63Z'
    for j in range(63,92):
        src[j,154]=src[92,154]
        src[j,123]=src[92,123]
    surface(h,lower,[63,64,67,73,84,92,102,116,128],[63,123,154],src)
    h.draw('M88.2 79.4L116.74 102.49L88.2 124.2Z',
           [88,0,117,0,fade('#f5b114',(0,0),(.28,.172),(.59,.51),(.89,.892),(1,.984))])
    h.draw('M84 90.17L102.04 102.49L84 114.3Z',
           [84,0,102,0,fade('#eff6fd',(0,0),(.28,.22),(.59,.595),(.87,.89),(1,1))])
    for x,y,r in [(432.85,91.87,4.15),(661.42,106.58,6.63)]:
        h.isolate(round(x-r-4),round(y-r-2),round(x+r+4),round(y+r+3))
        h.draw(oval(x,y,r),[0,y-r,0,y+r,fade('#51b7ff',(0,1),(.35,.78),(.69,.42),(1,.02))])


def partials(out):
    h=Details('framed-017')
    pointers(h)
    h.save(out)


def correct_layers(source,out):
    keys=['framed-022','framed-033','framed-035','section-010','section-016',
          'section-022','section-031','section-037','section-scene-002','section-scene-006']
    for key in keys:
        file=key+'.json'
        a=json.loads((source/file).read_text())
        p=a['paths']
        if key=='framed-022':
            for j in range(6,12):
                start,end=(219,260) if j<9 else (592,551)
                p[j][3]=[start,0,end,0,fade('#00cdd4',(0,0),(.14,.061),(.3,.242),
                         (.53,.606),(.74,.858),(.96,1),(1,1))]
        elif key=='framed-033':
            for j,x,x2,end in [(0,13.73,32.96,.858),(1,15.1,23.35,.85)]:
                p[j][3]=[x,0,x2,0,fade('#0085f7',(0,0),(.27,end*.24),(.7,end*.71),(1,end))]
        elif key=='framed-035':
            if len(p)==156:
                p.append([box(260.3,47.96,299.7,3.38),'#2bccff',1,
                         [260.3,0,560,0,fade('#2bccff',(0,1),(.31,.74),(.61,.431),(.85,.148),(1,0))]])
        elif key=='section-010':
            # The white layer fill is covered by the dark blue layer effect.
            # Its alpha shares the native horizontal ramp of the plate.
            xs=[3,28,61,91,130,170,211,251,303,361,420,475,524,571,636,682,723,763,810,858,890,912]
            h=Header(key)
            src=premultiplied(h.png)
            surface(h,p[0][0],[3,4,5,8,28,65,82,83,84],xs,src)
            a['surfaces']=h.asset['surfaces']
            a['paths']=p[-2:]
            for q in a['paths']:
                q[4]['outerGlow']=dict(radius=13.9,color='#ffef64',opacity=.69)
        elif key=='section-016':
            for q in p[1:28]:
                q[4]['paintClip']=dict(d=p[0][0])
            for q in p[29:32]:
                q[4]['outerGlow']=dict(radius=5.5,color='#16f1c7',opacity=.46)
        elif key=='section-022':
            if len(p)==17:
                p.append([box(11,11,2,46)+box(794,11,2,46),'#189fed',1])
        elif key=='section-031':
            h=Header(key)
            for q in p[1:30]:
                q[4]['paintClip']=dict(d=p[0][0])
            # Subtract the glass coverage before adding the hairline.
            # The PS stroke has one fully sampled row and two soft shoulders.
            colors=[]
            for x in range(18,794,5):
                base=int(h.png[4,x,3])
                peak=int(h.png[3,x,3])
                coverage=max(0,(peak-base)/(255-base))
                colors.append([round((x+.5)/810,7),'#0efcff',round(coverage,5)])
            p[30:-4]=[[box(5,y-1,800,2),'#0efcff',1,[0,0,810,0,colors],
                    dict(paintMask=[0,y-1,0,y+1,fade('#ffffff',(0,0),(.5,1),(1,0))])]
                    for y in (3.5,62.5)]
        elif key=='section-037':
            p[5][2]=.08
            p[6][4]['outerGlow']=dict(radius=2.9,color='#00ccff',opacity=.23)
        elif key=='section-scene-002':
            p[104][4]['outerGlow']=dict(radius=5.3,color='#f4ed34',opacity=.43)
            p[104][1]='#dce31a'
        elif key=='section-scene-006':
            p[11][3]=[24,0,39,0,stops((0,'#0f79ff',1),(.5,'#1ba6ff',1),(1,'#2dc9ff',1))]
            p[12][3]=[42,0,56,0,stops((0,'#05cef8',1),(.58,'#0bfcfe',1),(1,'#15fafa',1))]
            for j in (11,12):
                p[j][4]['outerGlow']=dict(radius=8.6,color=p[j][1],opacity=.56)
        (out/file).write_text(json.dumps(a,separators=(',',':')))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=ASSETS/'psd-authored')
    opts=parser.parse_args()
    partials(ASSETS/'psd-details')
    correct_layers(opts.source,ASSETS/'psd-authored')
