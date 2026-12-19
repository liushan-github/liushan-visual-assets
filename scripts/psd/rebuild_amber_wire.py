"""Material and 64-title TOP10. Redraw each wire as a single continuous path.

The upper shoulder and lower chamfer are asymmetric in the Photoshop export.
The compact set has different horizontal scaling, but the same line weights.
"""
from rebuild_directional_headers import ASSETS, line, poly, oval, stops, fade
from rebuild_navigation_details import Details
from rebuild_micro_edges import ticks


def build(key):
    h = Details(key)
    compact = 'set64' in key
    # Retain the subpixel tick fits, replacing the rest of the asset completely.
    ticks(h)
    h.asset.pop('retained')
    h.asset['authoredGeometry'] = True
    sx = 1625/1795 if compact else 1
    sy = -1 if compact else 0
    def px(x):
        return 120+(x-45)*sx if compact else x

    def shape(*xy):
        return poly(*[(px(x),y+sy) for x,y in xy])

    def wire(*xy):
        return line(*[(px(x),y+sy) for x,y in xy])

    # The diagonal vector of the opacity ramp is measured in premultiplied
    # samples from the unlit area of the amber plate.
    x0 = px(942)
    panel = shape((677.2,22.96),(1206.4,22.96),(1226.44,47.6),
                  (1208.72,77.52),(1196.3,76.78),(1186.1,81.1),
                  (702.15,81.1),(693.35,76.73),(680.05,77.47),(661.12,43.25))
    h.draw(panel,[x0,23+sy,x0-.78/sx,81+sy,fade('#8a5107',
           (0,.862),(.25,.716),(.74,.403),(1,.236))])
    h.stroke(wire((666.75,36.71),(677.63,22.91),(1206.31,22.91),
                  (1217.26,36.71)),3.15,
             [x0,21.38+sy,x0,24.55+sy,stops((0,'#dc9a43',1),
              (.36,'#ffb95f',1),(.73,'#ffb95f',1),(1,'#fcb75e',1))])

    amber = '#ad6200'
    # Protruding upper rule, two parallel branch wires, right-angle pads.
    h.stroke(wire((368.6,56.75),(377.35,48.396),(571.75,48.396),(581.96,59.674),
                  (637.53,59.674)),1.465,amber)
    h.stroke(wire((1248.22,56.688),(1303.51,56.688),(1313.55,45.407),
                  (1509.25,45.407),(1517.73,53.45)),1.413,amber)
    h.stroke(wire((226.72,60.63),(229.83,64.57),(238,72.891),(409.01,72.891),
                  (412.96,80.78),(574.12,80.78),(578.13,84.47)),1.44,amber)
    h.stroke(wire((1306.98,81.72),(1311.27,77.805),(1472.06,77.805),
                  (1476.04,69.903),(1647.30,69.903),(1656.86,60.06),
                  (1658.13,57.95)),1.493,amber)
    # The lower wire crosses the artboard and turns up under both terminal caps.
    h.stroke(wire((151,54.318),(563.68,54.318),(585.83,81.103),
                  (1300.93,81.103),(1322.97,54.005),(1735.51,54.005)),1.51,amber)
    for x,y in [(637.6,58.23),(1248.25,56.72)]:
        h.draw(oval(px(x),y+sy,2.39*sx,2.47),amber)

    # These two sets of small slashes have uneven pitch. Use the actual
    # PS stroke bounds rather than spacing them by a fixed CSS transform.
    h.draw(shape((61.16,50.98),(150.92,50.98),(153.91,56.36),(64.78,56.36)),amber)
    h.draw(shape((1735.47,49.39),(1824.87,49.39),(1821.42,54.76),(1731.87,54.76)),amber)
    for side,top,centres in [(1,50.91,[46.1,51.73,56.73]),(-1,49.42,[1829.26,1834.24,1839.62])]:
        for cx in centres:
            u=cx+side*3.52
            h.draw(shape((cx-1.05,top),(cx+1.05,top),
                         (u+1.05,top+5.45),(u-1.05,top+5.45)),amber)

    # The narrow reflection and the broad orange spill are different PS layers.
    # Keep the glint independent of the sharp wire beneath it.
    glint = px(940.7)
    h.light(glint,81.40+sy,212*sx,4.25,fade('#ff9000',(0,.85),(.28,.625),
            (.51,.294),(.72,.081),(.865,.034),(1,0)))
    h.light(glint,81.44+sy,87*sx,2.08,stops((0,'#fff4df',.926),
            (.22,'#ffe5c0',.83),(.58,'#ffcd92',.393),(.86,'#ffbe76',.094),(1,'#ffae45',0)))
    h.save(ASSETS/'psd-authored')


if __name__ == '__main__':
    for series in ('material','set64'):
        build(f'main-{series}-010')
