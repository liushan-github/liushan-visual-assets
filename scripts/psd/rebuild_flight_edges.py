"""TOP22, rebuild the two tapered wing tips, inset arrows and diagonal ticks."""
import numpy as np

from rebuild_navigation_details import Details
from rebuild_directional_headers import ASSETS, poly, line, fade, stops


def wings(h, right):
    # Shape 541 and its copy have different gradients and an offset axis.
    def u(x):
        return 1887.74-x if right else x
    def hull(*pts):
        return poly(*[(u(x),y) for x,y in pts])

    for x,y,rx,ry,strength in [(177.2,55.8,22,23,.24),(192.5,63,21,20,.152)]:
        h.light(u(x),y,rx,ry,fade('#397cff',(0,strength),(.27,strength*.82),
                (.51,strength*.44),(.75,strength*.136),(1,0)))
    tint = [(148,'#4a7dc0'),(162,'#5a97e4'),(176,'#65a5f6'),(185,'#68aaf7'),
            (200,'#63a3f5'),(225,'#62a2f5'),(250,'#62a1f4'),(290,'#5792de'),
            (330,'#497cbd'),(375,'#386297'),(420,'#2c507a'),(460,'#294d78')] if right else [
            (148,'#294d77'),(162,'#2a4d78'),(175,'#335b90'),(181,'#4273ac'),
            (187,'#4f86c8'),(200,'#4c81c4'),(225,'#4d81c5'),(250,'#4e83c8'),
            (290,'#5188cf'),(330,'#548ed7'),(375,'#5791dd'),(460,'#5c99ea')]
    h.draw(hull((148.05,122.1),(186.98,50.08),(460.56,98.53),(190.42,56.05)),
           [u(148),0,u(460),0,[[(x-148)/312,c,1]for x,c in tint]])
    h.draw(hull((173.37,48.15),(184.48,50.62),(174.35,68.85)),'#c7f5ff')
    h.draw(hull((185.72,67.96),(192.42,59.21),(200.62,62.91)),'#c7f5ff')


def ticks(h,right):
    # Shapes 547 and rectangle 27 lie on a vertical blue gradient.
    def u(x):
        return 1898-x if right else x
    def hull(*pts):
        return poly(*[(u(x),y) for x,y in pts])
    h.draw(hull((604,27.3),(724.62,27.15),(716.23,40.02),(604,32.2)),
           [u(607),0,u(670),0,fade('#134ba8',(0,0),(.18,.129),(.47,.47),
           (.72,.78),(.92,.94),(1,1))])
    for points in [
        [(727.56,27.49),(735.36,27.07),(727.34,40.61),(719.22,40.18)],
        [(738.35,27.27),(746.46,27.67),(738.2,41.03),(730.32,40.66)],
        [(749.95,27.78),(757.77,27.32),(749.73,41.59),(741.67,41.23)]]:
        h.draw(hull(*points),[1140 if right else 719,0,1180 if right else 759,0,
               stops((0,'#1e79fa',1),(.4,'#195dbd',1),(.75,'#14407e',1),(1,'#102e59',1))])


def flecks(h,right):
    # Two glints on the steep shoulder of the panel.
    def u(x):
        return 1897.58-x if right else x
    def hull(*pts):
        return poly(*[(u(x),y) for x,y in pts])
    h.light(u(408.7),52.2,8.5,6.3,fade('#499bfd',(0,.285),(.5,.148),(1,0)))
    h.draw(hull((400.55,49.86),(411.36,51.56),(414.46,60.43),(410.26,53.42)),'#e5fdff')


def panels(h, right):
    # A single uninterrupted stroke follows the lower edge of each shoulder.
    # Our window ends on a straight segment outside the central glow.
    if not right:
        far, end=130.8,658
        chain=[(far,25.48),(426.86,79.41),(416.64,53.11),(612.91,85.38),
               (640.02,56.08),(end,56.93)]
        stops_x=[(141,0),(188,.14),(245,.293),(276,.48),(319,.31),(403,.25),
                 (429,.19),(484,.36),(516,.36),(540,.83),(568,.99),
                 (607,.93),(616,.95),(623,1),(632,.89),(639,.58),(651,.31),(658,.06)]
        rail=[(481.74,54.16),(609.23,75.24)]
        accent=[(574.18,69.48),(607.57,75.14)]
        short=[(609.06,75.27),(611.5,75.75)]
    else:
        far,end=1771.5,1240
        chain=[(far,25.48),(1472.96,79.56),(1482.99,53.12),(1287.9,85.34),
               (1258.66,55.66),(end,56.76)]
        stops_x=[(1240,.062),(1259,.294),(1268,.53),(1279,.837),(1288,.91),
                 (1319,.971),(1331,.94),(1359,.206),(1396,.16),(1436,.315),
                 (1474,.29),(1514,.206),(1584,.15),(1680,.092),(1749,0)]
        rail=[(1289.88,78.02),(1419.27,54.17)]
        accent=[(1291.47,77.32),(1324.9,71.31)]
        short=[(1287.74,78.14),(1290.16,77.71)]
    # Keep the Photoshop light texture intact at the middle of the panel.
    if right:
        h.asset['retained'] += poly((1131,24),(1920,24),(1920,133),(end,133),(end,44),(1131,44))
    else:
        h.asset['retained'] += poly((0,24),(767,24),(767,44),(end,44),(end,133),(0,133))
    shape=poly(*chain,(end,44),(1131 if right else 767,44),(1131 if right else 767,25.48))
    ramp=stops((0,'#083462',.161),(.17,'#093768',.35),(.327,'#0a3b73',.555),
               (.5,'#0c3e7e',.754),(.66,'#0e428a',.92),(.775,'#104594',1),
               (.9,'#124a9d',1),(1,'#134ea4',1))
    h.draw(shape,[0,25.48,0,85.38,ramp])
    left,right_x=stops_x[0][0],stops_x[-1][0]
    for width,col,op in [(7.5,'#2381ff',.064),(5.4,'#2384ff',.094),(4.25,'#2086ff',.14),
                         (3.42,'#2086ff',.192),(2.8,'#36a7ff',.285),(2.33,'#5cd1ff',.295)]:
        glow=[left,0,right_x,0,[[(x-left)/(right_x-left),col,op*t]for x,t in stops_x]]
        h.stroke(line(*chain),width,glow)
    # The long outer rule tapers to a point. The inner rule retains its
    # full width around the chamfer and into the centre.
    core=[left,0,right_x,0,[[(x-left)/(right_x-left),'#def5f9' if t>.67 else '#d4e9ff',t]
                             for x,t in stops_x]]
    points=np.asarray(chain,dtype=float)
    tangent=np.diff(points,axis=0)
    tangent/=np.linalg.norm(tangent,axis=1)[:,None]
    normal=np.column_stack((-tangent[:,1],tangent[:,0]))
    miter=(normal[:-1]+normal[1:])/(1+(normal[:-1]*normal[1:]).sum(axis=1))[:,None]
    offsets=np.vstack((np.zeros(2),miter,normal[-1]))*.955
    # The retained central flare is soft. Feather the last straight section
    # into it to avoid a visible brightness jump at the boundary of the clip.
    direction=-1 if not right else 1
    join=(end+direction*14,chain[-1][1]-.712)
    for width,alpha in [(4.3,.049),(3.33,.067),(2.63,.091),(1.92,.063),(1.2,.059),(.7,.039)]:
        h.stroke(line(join,chain[-1]),width,[join[0],0,end,0,
                 fade('#e5edff',(0,0),(1,alpha*(.81 if right else 1)))])
    h.draw(poly(*(points+offsets),*(points-offsets)[:0:-1]),core)
    h.stroke(line(*rail),1.96,'#3b64a4')
    h.stroke(line(*accent),2.05,'#ffffff')
    h.stroke(line(*short),2.04,'#ffffff')


def build(key):
    h=Details(key)
    for right in (False,True):
        panels(h,right)
        wings(h,right)
        ticks(h,right)
        flecks(h,right)
    h.save(ASSETS/'psd-details')


if __name__=='__main__':
    for series in ('material','set64'):
        build(f'main-{series}-022')
