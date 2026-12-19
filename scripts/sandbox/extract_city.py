"""Reconstruct the city roof inventory from the layered artwork's city export.

Run with python3 scripts/sandbox/extract_city.py (numpy + opencv-python). Stores
footprints and estimated elevations in the coordinate system of city.ts. The
runtime contains no raster texture, depth image or camera-facing billboard.
"""
from pathlib import Path
import json
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'src/assets/scenes/city-twin.webp'
OUT = ROOT / 'src/components/sandbox/three/cityBlocks.json'


def districts():
    # Upper limits of visible facades in each cluster, estimated in the
    # perspective view. These prevent a solid signature from several buildings
    # touching each other from turning into one massive high-rise.
    m = np.full((664,1696), 4, np.uint8)
    areas = [
        (18,[117,144,186,141,205,166,134,171]),
        (17,[304,69,363,65,375,93,321,102]),
        (21,[356,97,420,88,435,107,374,121]),
        (15,[161,257,210,256,228,285,172,280]),
        (15,[281,267,326,257,346,280,304,292]),
        (20,[370,294,405,292,493,381,482,393]),
        (27,[444,265,557,242,587,258,472,286]),
        (22,[536,226,597,230,618,251,557,258]),
        (14,[682,214,761,209,766,228,699,239]),
        (28,[772,197,902,168,934,190,824,219]),
        (19,[934,143,983,125,993,145,950,157]),
        (24,[972,157,1041,144,1053,164,993,184]),
        (26,[1085,136,1148,112,1151,142,1097,162]),
        (27,[1024,91,1090,77,1104,85,1053,108,1012,120]),
        (20,[1130,97,1166,88,1203,123,1168,132]),
        (15,[778,219,862,207,890,243,813,277,780,236]),
        (19,[868,204,947,215,969,246,899,260]),
        (19,[819,273,936,251,951,274,848,303]),
        (28,[827,306,867,300,936,293,921,343,852,330]),
        (27,[964,298,1035,266,1061,292,1014,308]),
        (30,[1072,285,1140,263,1193,305,1163,326,1108,337]),
        (22,[1022,309,1038,304,1138,376,1108,403]),
        (22,[1183,359,1247,365,1248,393,1196,389]),
        (20,[1185,162,1233,140,1261,154,1200,183]),
        (19,[1250,121,1317,120,1336,147,1276,148]),
        (20,[1200,474,1250,483,1314,520,1288,540,1198,502]),
        (23,[849,352,878,344,914,352,974,379,969,409,934,388,888,372,844,384]),
        (26,[821,363,869,366,976,417,926,450,812,434]),
        (19,[734,371,756,359,771,376,746,392]),
        (21,[648,277,719,258,782,259,803,306,762,318,716,309,696,292]),
        (18,[615,319,680,304,736,358,698,373]),
        (24,[524,300,599,300,694,362,718,406,687,393,650,353,565,380,523,351]),
        (22,[456,350,476,358,538,392,493,396]),
        (21,[615,541,671,535,683,574,631,588]),
        (20,[829,534,906,519,928,535,921,557,848,563]),
    ]
    for level, points in areas:
        cv2.fillPoly(m, [np.array(points).reshape(-1,2).astype('int32')], level)
    return m


def center_plans(mask):
    # Individually measured rows in the central financial district. Roof
    # boundaries here touch each other or the expressway in the reference.
    for road in [
        [609, -7, 719,54, 773,89, 793,106, 798,119, 793,138, 776,158,
         750,182, 745,194, 750,216, 773,258, 790,294, 807,316, 831,336],
        [812,106, 853,127, 877,145],
        [1005,293, 1045,260, 1103,215],
        [448,275, 512,262, 574,245, 685,224, 800,209, 904,202],
    ]:
        line = np.array(road).reshape(-1,2).astype('int32')
        cv2.polylines(mask,[line],False,0,5)
    for lake in [
        [465,162,491,145,532,136,568,138,613,155,617,181,590,196,535,196,475,181],
        [644,191,669,182,691,187,690,200,663,204,644,201],
        [933,293,950,290,949,280,968,269,995,275,1004,285,992,297,967,307,936,298],
    ]:
        poly = np.array(lake).reshape(-1,2).astype('int32')
        cv2.fillPoly(mask,[poly],0)
    result = []
    # First and last roof, number of buildings, footprint, exposed height, light.
    for x1,y1,x2,y2,count,w,d,h,l in [
        (807,112,848,142,7,6,7,6,210),
        (807,120,840,144,5,6,7,5,195),
        (957,142,985,128,5,4,5,11,162),
        (995,162,1038,149,5,6,6,23,150),
        (986,150,1015,174,4,6,7,13,156),
        (1094,145,1137,118,7,5,6,18,96),
        (1095,149,1143,123,6,5,6,16,116),
        (1018,104,1067,80,6,5,6,12,94),
        (870,183,903,175,5,6,6,24,220),
        (799,198,853,192,7,4,6,16,213),
        (781,221,829,213,8,4,6,8,208),
        (890,211,906,225,4,5,7,13,213),
        (923,215,950,237,4,6,8,14,196),
        (878,220,905,241,5,4,7,16,211),
        (850,283,929,260,6,9,8,16,204),
        (838,289,864,309,4,6,7,18,196),
        (837,305,864,322,4,5,7,19,202),
        (894,297,919,309,3,5,6,22,199),
        (903,316,914,309,2,6,6,29,193),
        (994,300,1042,271,8,6,6,17,161),
        (1127,264,1181,303,6,6,8,20,92),
        (779,292,796,304,3,5,7,24,201),
        (688,289,706,296,3,5,6,13,179),
        (704,275,759,293,7,4,7,16,183),
        (685,233,727,219,6,5,6,13,187),
        (454,276,515,253,6,5,6,19,121),
        (469,282,539,255,6,5,6,16,117),
        (427,325,465,351,6,6,7,18,97),
        (486,367,514,361,5,6,6,16,101),
        (553,343,621,350,6,5,6,21,141),
        (648,344,699,379,6,5,7,17,153),
        (743,374,762,369,3,7,8,17,164),
        (867,349,898,356,4,5,7,20,171),
        (850,368,879,373,4,7,9,22,170),
        (919,356,959,385,4,6,8,18,148),
        (885,386,929,413,5,6,7,17,140),
        (923,405,967,421,4,5,8,19,136),
        (813,390,838,401,4,5,7,13,157),
        (811,406,837,421,4,6,8,14,155),
        (812,423,840,439,4,5,7,12,140),
        (917,419,962,433,4,5,7,17,134),
        (861,427,905,444,5,5,7,11,141),
        (1196,368,1235,360,4,6,7,19,90),
        (626,547,657,537,3,6,7,12,51),
    ]:
        for i in range(count):
            x = round(x1+(x2-x1)*i/(count-1))
            y = round(y1+(y2-y1)*i/(count-1))
            result.append([x,y,w,d,h+(i%3)-1,l+(i%3)*6-6])
    return result


def fill_clusters(output, gray, red, green, local, contrast):
    cap = districts()
    m = np.ones(gray.shape, np.uint8)
    def occupy(x,y,w,d,h):
        x,y,w,d,h = map(int,(x,y,w,d,h))
        hw = max(2, round(.44*w+.1*d))
        r = max(1, round(.17*w+.20*d))
        cv2.rectangle(m,(x-hw,y-r),(x+hw,y+r+round(h*.72)),0,-1)

    adjusted = center_plans(m)
    for x,y,w,d,h,l in adjusted:
        occupy(x,y,w,d,h)
    for x,y,w,d,h,l in sorted(output,key=lambda r:-r[5]):
        height = int(cap[y,x])
        if height > 4:
            if h > 5:
                h = min(round(h*1.38),height)
                w = min(w,9)
                d = min(d,9)
            elif w>3 and d>3:
                h = 6
        else:
            h = min(h,4)
            if h>2:
                h -= 1
        if 628 < x < 635 and y==284:
            h = 62
        if m[y,x] or h==62:
            adjusted.append([x,y,w,d,h,l])
            occupy(x,y,w,d,h)

    mask = (gray >= 9) & (red > green*.51) & (contrast>.27)
    support = cv2.boxFilter(mask.astype('uint8'),-1,(5,3),normalize=False)
    hot = (gray == cv2.dilate(gray,np.ones((3,5),np.uint8))) & mask & (support>=5)
    ys,xs = np.where(hot)
    for idx in np.argsort(-gray[ys,xs]):
        x, y = int(xs[idx]), int(ys[idx])
        if not m[y,x] or not 2<x<1692 or not 1<y<629:
            continue
        l = float(gray[y,x])
        height = int(cap[y,x])
        strip = gray[y:y+height,x-2:x+3]
        run = (strip.mean(axis=1) > max(l*.43, local[y,x]*.85))
        end = np.flatnonzero(~run)
        extent = int(end[0]) if len(end) else height
        if extent <= 1 and support[y,x]<7:
            continue
        if extent > 6:
            h = extent
            w = 4 if h<10 else 5
            d = w
        else:
            h = 2 if extent <4 else 3
            w, d = (2,6) if extent <4 else (3,7)
        adjusted.append([x,y+1,w,d,h,round(l*.96)])
        occupy(x,y+1,w,d,h)
    return central_towers(separate_footprints(adjusted))


def separate_footprints(rows):
    # Ground-plane clearance. Use the same camera and scale as city.ts to
    # check the projected bases against arterial roads and the waterfront.
    from math import radians, sin, cos, floor
    angle = radians(26.7)
    s, c, focal = sin(angle), cos(angle), 2280
    mask = np.ones((664,1696), np.uint8)
    center_plans(mask)
    # The illuminated central carriageways and crossings can be mistaken
    # for rooftops, especially in the narrow curved approach from the north.
    # Reject these at the inferred *ground* position, not the measured roof.
    carriageway = np.zeros((664,1696),np.uint8)
    for road in [
        [603,444,671,423,741,402,799,381,842,359,865,351,904,343,937,336,988,323,1074,296],
        [745,193,753,217,773,254,793,294,810,314,843,337,865,351,887,359,905,369,916,382,945,405,978,431],
        [600,292,642,325,683,357,707,378,741,402,778,427,820,453,866,485],
        [919,296,925,316,937,336,955,355,997,392],
    ]:
        cv2.polylines(carriageway, [np.int32(road).reshape(-1,2)],False,1,7)
    for road in [
        [460,212,520,241,548,254,650,332,738,401,814,449],
        [693,226,811,208,912,196,1017,180,1095,162],
        [652,163,676,152,751,151,863,149,956,152],
        [642,432,747,399,866,367,991,321,1080,296],
        [735,182,775,229,793,291,824,325,892,369,976,432],
    ]:
        line = np.array(road).reshape(-1,2).astype('int32')
        cv2.polylines(mask,[line],False,0,5)
    result = []
    cells = {}
    for u,v,w,d,h,l in sorted(rows,key=lambda item: -item[4]):
        z = ((v-332)*(focal-h*s)+focal*h*c)/(focal*s+(v-332)*c)
        k = 1 - (z * c + h*s)/focal
        x = (u - 848)*k
        gx, gz = round(848+x/(1-z*c/focal)), round(332+z*s/(1-z*c/focal))
        if 0<=gx<1696 and 0<=gz<664:
            if carriageway[gz,gx] or (not mask[gz,gx] and h<8):
                continue
        rot = .47 if v>440 and u>1150 else .56
        a, b = x*cos(rot)-z*sin(rot), z*cos(rot)+x*sin(rot)
        half_w, half_d = w*k*.45, d*k*.505
        i, j = floor(a/22), floor(b/22)
        overlap = 0
        for I in range(i-1,i+2):
            for J in range(j-1,j+2):
                for A,B,W,D in cells.get((I,J),[]):
                    ox = min(half_w*2, W*2, W+half_w-abs(a-A))
                    oz = min(half_d*2, D*2, D+half_d-abs(b-B))
                    if ox>0 and oz>0:
                        overlap = max(overlap, ox*oz/(4*half_w*half_d))
        if overlap > .43:
            continue
        cells.setdefault((i,j),[]).append((a,b,half_w,half_d))
        result.append([u,v,w,d,h,l])
    return result


def align_towers(towers):
    # Fit each measured corner within its two-pixel annotation tolerance.
    # Correlate the bright wall and the shaded return with the original.
    gray = cv2.imread(str(SOURCE), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    result = []
    for row in towers:
        x,y,w,d,h,l,a,b = row
        v, u = np.indices((h+a+b+2,w+d+2),dtype=float)
        u-=.5
        v-=.5+b
        du = u*a/w
        dv = a-(u-w)*b/d
        top = np.maximum(-u*b/d,-b+(u-d)*a/w)
        front = (u>=0)&(u<=w)&(v>=du)&(v<=du+h)
        side = (u>w)&(u<=w+d)&(v>=dv)&(v<=dv+h)
        roof = (v>=top)&(v<np.minimum(du,dv))
        target = np.full_like(v,l*.22)
        target[front]=l*.72
        target[side]=l*.38
        target[roof]=l
        mask = front|side|roof
        weights = mask.astype(float)+.3
        def cost(offset):
            dx,dy = offset
            j,i = y-b-1+dy,x-1+dx
            data = gray[j:j+v.shape[0],i:i+v.shape[1]]
            return float(np.mean(weights*np.minimum(85,np.abs(target-data))))+0.35*(dx*dx+dy*dy)
        dx,dy = min(((dx,dy) for dx in range(-2,3) for dy in range(-2,3)),key=cost)
        result.append([x+dx,y+dy,w,d,h,l,a,b])
    return result


def central_towers(rows):
    """Reconstruct obscured towers from measured roof corners and facade drop."""
    mask = np.ones((664, 1696), np.uint8)
    # Remove the automatically fitted solids from the measured sites only.
    for site in [
        [731,373,771,365,783,383,744,395],
        [836,348,865,337,892,346,916,352,910,387,891,403,862,409,834,395],
        [907,349,935,351,977,381,969,405,939,396,911,379],
        [808,388,826,388,845,420,844,441,819,452,808,439],
        [889,390,938,391,976,413,976,443,936,454,886,452,878,437,901,429],
        [780,289,799,297,805,324,784,320],
        [806,289,846,275,895,260,928,254,949,269,938,283,920,293,925,340,892,343,854,341,819,311],
        [968,296,1044,260,1055,286,999,318,973,318],
    ]:
        cv2.fillPoly(mask,[np.array(site,np.int32).reshape(-1,2)],0)
    fitted = [row for row in rows if mask[row[1],row[0]]]
    # Roof left corner, front and return widths, facade drop in the reference,
    # light level, slope offsets of the two visible roof edges.
    measured = [
        [733,375,6,9,10,135,2,2],[740,371,9,5,19,163,2,1],
        [756,371,7,3,19,180,2,2],[766,380,7,4,6,150,1,1],
        [855,352,9,4,14,191,5,2],[863,353,5,5,12,200,3,2],
        [875,354,5,4,11,199,3,2],[885,355,5,4,12,193,3,2],
        [894,360,6,4,12,200,4,2],[852,364,9,4,12,194,1,2],
        [841,369,10,5,19,221,2,2],[851,373,9,4,14,194,4,2],
        [860,372,4,5,23,177,3,2],[867,370,6,3,22,159,4,2],
        [880,372,4,5,20,164,4,2],[885,374,6,3,17,181,4,2],
        [916,354,4,4,20,166,3,2],[928,366,5,3,13,154,4,2],
        [940,374,7,3,14,161,4,2],[955,383,6,4,15,146,4,2],
        [965,381,3,2,13,139,3,1],
        [814,389,5,3,12,183,2,1],[820,390,5,2,12,174,2,1],
        [810,404,7,3,10,156,4,1],[820,411,10,2,11,165,6,1],
        [833,420,8,3,10,161,5,1],[811,424,7,2,7,144,3,1],
        [822,430,5,2,7,151,4,1],[828,433,5,2,6,136,4,1],
        [890,400,10,3,8,155,6,1],[900,405,6,3,8,137,4,1],
        [909,409,8,3,8,157,5,2],[924,404,6,2,9,151,4,1],
        [940,403,9,2,11,163,6,1],[950,411,5,2,12,132,3,1],
        [957,416,6,2,12,141,4,1],[924,420,6,3,8,142,4,2],
        [935,414,4,2,15,149,3,2],[943,420,5,2,14,148,4,1],
        [951,424,4,3,12,148,3,2],[900,427,7,2,18,145,5,1],
        [906,434,6,3,13,162,4,1],[917,426,4,2,12,158,4,1],
        [921,430,6,3,11,147,4,1],[890,431,6,3,9,128,4,1],
        [784,293,7,3,26,222,4,2],[793,305,7,3,17,211,4,2],
        [815,288,10,5,11,204,6,2],[835,280,5,4,10,223,2,2],
        [845,276,7,4,9,223,2,1],[855,275,6,3,10,219,2,2],
        [846,284,9,4,12,227,4,2],[862,282,8,3,12,221,4,2],
        [869,274,6,4,11,215,3,2],[876,279,5,3,10,215,3,2],
        [888,269,6,4,9,214,3,2],[895,274,3,4,10,205,2,2],
        [906,267,9,4,10,211,5,2],[917,262,4,3,7,210,2,2],
        [922,258,9,4,5,216,3,2],[925,264,8,3,9,216,4,2],
        [835,307,6,3,15,221,3,1],[845,316,7,3,13,205,4,2],
        [858,321,7,3,17,222,5,2],[864,304,8,3,14,191,5,2],
        [892,296,4,3,31,206,2,2],[897,303,8,3,6,170,2,2],
        [901,315,4,3,24,212,3,1],[910,297,5,3,34,209,3,1],
        [916,307,4,3,24,211,3,2],
        [984,301,7,3,8,165,4,2],[997,301,4,3,13,183,2,1],
        [999,292,3,4,12,175,3,2],[1006,288,3,4,14,178,3,2],
        [1012,283,4,3,17,168,3,2],[1020,275,4,3,18,154,3,2],
        [1011,294,3,3,15,155,3,1],[1018,291,3,3,13,150,3,2],
        [1025,293,4,3,12,150,3,1],[1033,288,4,3,13,136,3,1],
        [1038,274,4,3,13,143,3,2],
    ]
    # Shoreline podiums, the commercial centre and the low buildings between
    # the office towers. These are regular prisms, with the long side facing
    # either the promenade or the central boulevard.
    podiums = [
        [847,301,4,5,3,169],[853,303,4,7,3,175],[858,307,4,7,4,161],
        [865,300,4,7,2,174],[871,302,5,8,2,186],[876,303,4,7,2,165],
        [875,298,4,8,3,175],[881,300,4,7,2,173],[882,294,4,7,2,215],
        [887,297,4,9,3,168],[892,294,4,7,2,165],[893,299,4,6,2,167],
        [907,285,8,4,2,188],[910,282,6,4,2,156],[914,281,6,3,2,163],
        [922,279,7,4,2,150],[928,280,5,4,2,157],[935,278,8,3,2,161],
        [838,292,4,6,2,145],[833,290,4,4,3,179],[831,294,4,4,3,204],
        [846,379,7,8,5,173],[857,379,5,9,4,155],[875,405,4,9,3,153],
        [878,401,3,9,3,165],[871,409,4,9,3,171],[863,411,5,8,3,163],
        [887,406,3,8,3,118],[886,413,4,7,3,154],[895,416,4,6,3,161],
        [900,419,4,6,3,160],[904,422,4,6,3,153],[910,423,4,6,3,138],
        [838,401,5,9,3,125],[832,397,4,7,4,128],[864,422,6,5,3,131],
        [887,424,4,6,3,138],[881,426,5,5,3,148],[874,430,4,8,3,132],
        [871,437,4,6,5,147],[876,442,4,5,3,135],[904,447,4,6,3,129],
        [913,447,7,4,3,115],[924,437,4,7,3,141],[929,439,4,5,3,137],
        [903,390,5,5,2,141],[917,394,4,8,3,132],[924,398,3,6,2,138],
        [988,303,10,5,3,142],[987,309,6,5,3,134],[999,313,4,3,2,158],
        [1002,305,4,6,2,163],[993,308,4,3,3,147],
    ]
    return fitted + podiums + align_towers(measured)


def footprints():
    img = cv2.imread(str(SOURCE))
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype('float32')
    assert gray.shape == (664, 1696)
    blue, green, red = cv2.split(img.astype('float32'))
    local = cv2.GaussianBlur(gray, (0, 0), 6)
    ambient = cv2.GaussianBlur(gray, (0, 0), 16)
    contrast = (gray - local) / (ambient + 1)
    # Bright roof islands. Suppress cyan shorelines and prominent road markings.
    roof = (contrast > .32) & (gray > 9) & (blue < gray * 1.84 + 5)
    roof &= red > green * .51
    _, labels, components, centers = cv2.connectedComponentsWithStats(roof.astype('uint8'))
    # Towers are manually located in the landmark area where many roof islands
    # join adjacent facades. Elsewhere estimate height from visible vertical runs.
    output = []
    for label, (x, y, width, depth, area) in enumerate(components[1:], start=1):
        if area < 3 or width + depth < 4 or depth > 50 or width > 39:
            continue
        u, v = centers[label]
        if 624 < u < 640 and 280 < v < 334:
            continue
        ys, xs = np.where(labels[y:y+depth, x:x+width] == label)
        if area / (width * depth) < .24:
            continue
        lum = gray[ys + y, xs + x]
        if width > 10 and area < width * 1.75 and depth < 4:
            continue
        # Components large enough to contain multiple adjacent roofs are split
        # at prominent local maxima.
        region = np.zeros((depth, width), np.float32)
        region[ys, xs] = lum
        peaks = (region == cv2.dilate(region, np.ones((5, 5), np.uint8))) & (region > .7 * lum.max())
        py, px = np.nonzero(peaks)
        points = []
        for i in np.argsort(-region[py, px]):
            X, Y = px[i], py[i]
            if all((X-a)**2 + (Y-b)**2 > 32 for a, b in points):
                points.append((X, Y))
            if len(points) >= 1 + area // 46 or depth > width * 1.5:
                break
        dist = np.array([(a-xs)**2 + (b-ys)**2 for a, b in points]).argmin(axis=0)
        for idx, (a, b) in enumerate(points):
            sub = dist == idx
            if sub.sum() < 3:
                continue
            X, Y = xs[sub], ys[sub]
            top, high = Y.min(), Y.max()
            part_lum = lum[sub]
            w = np.ptp(X) + 1
            h = high - top + 1
            if w < 2 and h < 4:
                continue
            # Principal orientation: north-east roofs are broad, the
            # perpendicular roofs are narrow and deeper in the image.
            spread = np.mean((X-X.mean())*(Y-Y.mean()))
            side = np.clip(h - w * .52, .0, 35)
            z = part_lum.max()
            row = int(y + top)
            col = int(round(x + X[Y < top + max(2, w//3)].mean()))
            height = 1.5 + side * .95
            if h > 4 or w > 3:
                strip = gray[row:row+37, max(0,col-1):col+2]
                end = np.where(strip.max(axis=1) < z * .41)[0]
                if len(end) and end[0] > h and h > 3 and end[0] < (h+4)*1.8:
                    height += min(12, end[0]-h) * .7
            tall = height > 5
            if tall:
                major = max(3., .8*w)
                minor = max(2.6, .63*w)
            else:
                col = x + X.mean()
                major = max(3., w * .95)
                minor = max(2.3, min(9., area**.5 * .79))
            if spread > 0 and h > 2:
                major, minor = minor, major
            v = row + min(major*.14+minor*.18, h/2)
            output.append([round(col), round(v), round(major), round(minor),
                           round(height), round(float(z*.55 + part_lum.mean()*.45))])
    output.extend([[632, 284, 7, 7, 62, 155], [621, 313, 9, 7, 26, 119]])
    return fill_clusters(output, gray, red, green, local, contrast)


if __name__ == '__main__':
    blocks = footprints()
    print(len(blocks), 'buildings')
    OUT.write_text('[\n' + ',\n'.join(json.dumps(s, separators=(',', ':')) for s in blocks) + '\n]\n')
