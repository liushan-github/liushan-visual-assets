"""Restore the optical profiles on small panel lights at PSD coordinates."""
import json
from rebuild_directional_headers import ASSETS, Header, box, fade

BASE=ASSETS/'psd-authored'


def light(path, radius, opacity):
    path[4]['outerGlow']=dict(color=path[1],opacity=opacity,radius=radius)


def vertical(path, low, high, profile):
    path[4]['paintMask']=[0,low,0,high,fade('#ffffff',*profile)]


def restore(key):
    target=BASE/(key+'.json')
    artwork=json.loads(target.read_text())
    paths=artwork['paths']
    if key=='section-040':
        # The bottom hairline lies on translucent glass. Solve the
        # compositing equation for coverage and avoid adding its base twice.
        src=Header(key).png
        samples=[]
        for x in range(18,802,12):
            a=int(src[60,x,3])
            b=int(src[62,x,3])
            samples.append(((x+.5)/806,max(0,(b-a)/(255-a))))
        p=paths[1]
        p[0]=box(3,60.5,800,3)
        p[3]=[0,0,806,0,fade('#0dfcff',*samples)]
        p[4].pop('stroke',None)
        vertical(p,60.5,63.5,[(0,0),(1/3,.153),(2/3,1),(1,0)])
    elif key=='section-scene-005':
        # Preserve the three measured rows of indicator lights. Only the
        # first row has no full-intensity sample in the original export.
        source=Header(key).png
        for i,y,x in [(15,20,28),(18,20,41),(19,20,54),
                      (14,24,28),(17,24,41),(16,24,54),
                      (9,27,28),(20,27,41),(12,27,54)]:
            profile=[(0,0),(1/3,(int(source[y,x,0])-10)/245),
                     (2/3,(int(source[y+1,x,0])-10)/245),(1,0)]
            p=paths[i]
            # Fractional end coverage differs in the three columns.
            samples=[]
            for dx in range(-5,6):
                bright=sum(int(source[j,x+dx,0])-10 for j in (y,y+1))
                peak=sum(int(source[j,x,0])-10 for j in (y,y+1))
                samples.append(((dx+5)/10,bright/peak))
            p[0]=box(x-4.5,y-.5,10,3)
            p[3]=[x-4.5,0,x+5.5,0,fade('#ffffff',*samples)]
            vertical(p,y-.5,y+2.5,profile)
        paths[13][0]=box(19.5,30.5,43,5)
        paths[13][3]=[19.5,0,62.5,0,fade('#ffffff',(0,0),(1/43,.706),(2/43,1),
                                               (41/43,1),(42/43,.706),(1,0))]
        vertical(paths[13],30.5,35.5,[(0,0),(.2,.735),(.4,1),(.6,1),(.8,.665),(1,0)])
    elif key=='section-scene-006':
        # The glow is behind the hairline, with a narrower white core.
        p=paths[5]
        p[0]=box(24,33.5,405,6)
        vertical(p,33.5,39.5,[(0,0),(1/6,.22),(2/6,.46),(.5,.86),(4/6,.37),(5/6,.18),(1,0)])
        for i,y,x in [(4,36.5,24),(7,36.5,24),(6,42.5,-15)]:
            p=paths[i]
            p[0]=box(x,y-1,405,2)
            vertical(p,y-1,y+1,[(0,0),(.5,1),(1,0)])
    elif key=='section-037':
        light(paths[2],2.55,.55)
        light(paths[6],2.6,.56)
        paths[6][2]=.93
    elif key=='section-012':
        paths[1][2]=.78
        light(paths[1],1.73,.54)
        for i in (2,4,6,8):
            paths[i][4]['outerGlow'].update(radius=4.2,opacity=.96)
    elif key=='section-022':
        for i in (1,2,3,4):
            light(paths[i],1.96,.51)
            paths[i][2]=.92
        p=paths[17]
        p[2]=.78
        if len(p)==3:p.extend([None,{}])
        light(p,2.1,.39)
    target.write_text(json.dumps(artwork,separators=(',',':')))


if __name__=='__main__':
    for n in ('012','022','037','040','scene-005','scene-006'):
        restore('section-'+n)
