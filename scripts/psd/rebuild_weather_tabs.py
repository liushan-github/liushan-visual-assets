"""TOP04. Reconstruct the weather emblem, alert button and folded tabs.

Coordinates are measured on the material artboard. In Set64 the Photoshop
group has the same vertical scale but a 1739/1920 horizontal transform.
"""
import math
import re

from rebuild_directional_headers import ASSETS, box, line, oval, poly, stops, fade, radial, swatch
from rebuild_navigation_details import Details


class Weather(Details):
    def __init__(self,key):
        super().__init__(key)
        self.compact='set64' in key
        self.s=1739/1920 if self.compact else 1.

    def x(self,t):
        return 78.56+t*self.s if self.compact else t

    def shape(self,*pts):
        return poly(*[(self.x(x),y) for x,y in pts])

    def contour(self,d):
        return re.sub(r'([0-9.]+) ([0-9.]+)',lambda m:f'{self.x(float(m[1])):.3f} {m[2]}',d)

    def weather(self):
        # The sun is a hollow outer ring with individual triangular rays.
        cx,cy=self.x(219.65),29.95
        s=self.s
        self.stroke(oval(cx,cy,s*10.14,10.14),1.53,'#faa531')
        for n in range(12):
            t=math.radians(-90+n*30)
            def on(a,r):
                return (cx+s*math.cos(a)*r,cy+math.sin(a)*r)
            self.draw(poly(on(t-.083,10.63),on(t,12.62),on(t+.083,10.63)),'#faa531')
        self.draw(oval(cx,cy,8.21*s,8.21),radial(cx+.58*s,24.87,8.16*s,9.51,
                  stops((0,'#ffc35d',1),(.26,'#f4b54c',1),(.57,'#f7984c',1),
                        (.76,'#f7984c',1),(1,'#f28122',1))))
        self.light(cx+.42*s,23.88,2.6*s,1.65,fade('#fffde9',(0,1),(.37,.84),(1,0)))
        # A single outline joins all three cloud lobes. The lower blue
        # reflection and small curled fold sit inside this outline.
        body=self.contour('M195.9 46.59C192.13 46.59 189.72 43.82 189.72 40.52'
            'C189.72 36.52 192.48 34.12 196.13 34.12L197.97 34.12'
            'C199.11 25.55 210.15 23.17 215.41 31.01'
            'C218.19 29.79 223.32 30.9 224.04 35.91'
            'C227.67 35.87 229.46 38.44 229.46 41.19'
            'C229.46 44.41 227.07 46.59 224.17 46.59Z')
        self.draw(body,[0,26.5,0,46.57,stops((0,'#c0e7fa',1),(.48,'#c0e7fa',1),
                  (.78,'#95daf8',1),(1,'#a4e6fd',1))])
        self.draw(self.contour('M190.54 38.96Q191.94 34.47 198.78 35.12'
            'Q199.85 26.98 206.9 27.03Q212.11 26.9 215.29 32.4'
            'Q222.63 30.06 223.43 36.71Q226.94 36.74 228.7 39.1'
            'C224.75 43.41 220.17 43.24 214.29 42.23'
            'C210.74 44.16 202.2 44.44 200.58 39.07'
            'C199.56 43.38 192.41 43.12 190.54 38.96Z'),'#c0e7fa')
        self.stroke(body,.84,[0,26.4,0,46.58,stops((0,'#88b3e0',1),(.33,'#caefff',1),
                   (.68,'#9edfff',1),(1,'#80b2df',1))])
        self.light(self.x(209.52),30.06,4.71*s,2.83,fade('#ffffff',(0,1),(.62,1),(1,0)))
        self.draw(self.contour('M205.8 40.02C207.98 35.95 216.24 36.19 214.93 43.05'
            'Q214.53 45.05 214.92 46.68L209.03 46.68'
            'C214.77 45.27 215.24 38.17 209.24 38.65Q207.1 38.73 205.8 40.02Z'),
            [0,37.15,0,46.6,stops((0,'#9ec7ec',1),(.45,'#7eacdf',1),(1,'#6d95cb',1))])

    def bell(self):
        x=self.x(1694)
        self.draw(oval(x,36,12*self.s,12),'#ffa200')
        self.draw(oval(x,42.29,1.87*self.s,1.82),'#ffffff')
        self.draw(self.contour('M1687.95 39.69Q1687.95 38.78 1689.6 37.19'
           'L1689.6 32.95Q1689.6 29.34 1692.85 28.76'
           'C1692.83 26.89 1695.17 26.89 1695.15 28.76'
           'Q1698.4 29.34 1698.4 32.95L1698.4 37.19'
           'Q1700.05 38.78 1700.05 39.69Q1700.05 40.06 1699.5 40.06'
           'L1688.5 40.06Q1687.95 40.06 1687.95 39.69Z'),'#ffffff')

    def base(self):
        # Keep the outer fades. Recompose the stacked glass using the
        # unoccluded top sample and the two independent panel gradients.
        l,r=round(self.x(116)),round(self.x(1808))
        self.isolate(l,0,r,92,clear=True)
        self.draw(box(l,1,r-l,73),[0,1,0,74,[[t,*swatch(self.png[round(1+72*t),100])]
                   for t in (0,.16,.32,.51,.68,.84,1)]])
        for right in (False,True):
            def u(x):
                return self.x(1923-x if right else x)
            tint=[u(117),0,u(716),0,stops((0,'#00b6ff',0),(.15,'#00b6ff',.045),
                 (.34,'#009dff',.113),(.59,'#0079f4',.216),(.84,'#0065ec',.317),
                 (1,'#005ae8',.36))]
            panel=poly((u(117),12),(u(697.15),12),(u(715.65),58),(u(117),58))
            self.draw(panel,tint)
            if not right:
                self.stroke(line((u(117),12.5),(u(697.39),12.5),(u(715.18),57.5),(u(117),57.5)),
                   1,[u(117),0,u(715),0,fade('#006afa',(0,0),(.21,.142),
                          (.45,.355),(.68,.656),(.93,.934),(1,1))])
            for i in range(4):
                x=270.08+108.99*i
                offset=1 if right else 0
                p=poly((u(x)+offset,21.5),(u(x+92.52)+offset,21.5),
                       (u(x+104.04)+offset,48.5),(u(x+12.24)+offset,48.5))
                if i==3 and not right:
                    self.draw(p,[0,22,0,48,stops((0,'#4760ff',1),(.22,'#3e71ff',1),
                              (.51,'#2a96ff',1),(.8,'#16baff',1),(1,'#0fc9ff',1))])
                    self.draw(self.shape((609.8,52),(702.07,52),(703.98,54),(610.92,54)),
                              [0,52.5,0,53.5,stops((0,'#4760ff',1),(1,'#2a96ff',1))])
                self.stroke(p,1,'#006afa')
        for right in (False,True):
            def u(x):
                return self.x(1959.9-x if right else x)
            end=self.x(1189.91 if right else 732.28)
            end2=self.x(1188.07 if right else 734.17)
            self.draw(poly((u(390),68),(end,68),(end2,73),(u(390),73)),
                [0,68,0,73,stops((0,'#475fff',.32),(.1,'#475fff',.32),(.3,'#3e71ff',.96),
                          (.52,'#3189ff',.96),(.71,'#23a4ff',.96),(1,'#16bcff',.96))],
                paintMask=[u(390),0,u(622),0,fade('#ffffff',(0,0),(.1,.042),(.3,.43),
                            (.53,.817),(.74,.96),(1,1))])

    def central(self):
        # Two overlapping trapezoids. Their lower hems are aligned to
        # separate Photoshop rows, including the two free-standing feet.
        p=self.shape((706.15,1.5),(1216.79,1.5),(1184.29,82.51),(738.65,82.51))
        q=self.shape((724.2,6.19),(1199.88,6.19),(1169.55,90.51),(755.2,90.51))
        self.draw(p,[0,2,0,82,stops((0,'#008dff',.007),(.25,'#00acf4',.024),
                   (.53,'#008ff0',.109),(.77,'#006dec',.247),(1,'#0061e9',.387))])
        self.draw(q,[0,6,0,91,fade('#0063ea',(0,.003),(.25,.008),(.5,.021),(.76,.106),(1,.25))])
        self.stroke(q,1,[0,6,0,91,fade('#0096ff',(0,.016),(.22,.088),(.56,.224),(1,.714))])
        self.stroke(p,1,[0,1,0,83,fade('#0096ff',(0,.38),(.31,.45),(.72,.679),(1,.848))])
        self.draw(box(self.x(706.09),1,510.75*self.s,1),'#0096ff')
        for side in (False,True):
            def ux(x):
                return self.x(1924-x if side else x)
            self.draw(poly((ux(739),85),(ux(750),85),(ux(752),91),(ux(741),91)),'#0077ff')


if __name__=='__main__':
    for series in ('material','set64'):
        header=Weather(f'main-{series}-004')
        header.base()
        header.central()
        header.weather()
        header.bell()
        header.save(ASSETS/'psd-details')
