import { pbrCode } from './surfacePbr'
import { materials } from './citySurfaces'
import { avenue, leafSheets, leafShader, type Broadleaf } from './cityBranches'
import { motorPool, paintShader } from './cityVehicles'
import * as THREE from 'three'
import { curtainWall } from './cityFacade'
import type { Model, XYZ } from './model'
import type { ScenePalette, SceneStyle } from './optics'
import { cityInspection } from './cityScan'
import { luminousTrail } from './geometry'
import blocks from './cityBlocks.json'

// Survey coordinates are pixels in the 1696×664 reference view. Unproject each
// landmark onto its elevation plane so that the model has a stable world space.
const focal = 2280
const angle = THREE.MathUtils.degToRad(26.7)
const sin = Math.sin(angle), cos = Math.cos(angle)
const unit = .1
function project(X: number, Y: number, height = 0): XYZ {
  const v = Y - 332
  const z = (v * (focal - height * sin) + focal * height * cos) / (focal * sin + v * cos)
  const x = (X - 848) * (1 - (z * cos + height * sin) / focal)
  return [unit * x, unit * height, unit * z]
}

type Path = number[]
const lakes: Path[] = [
  [466,167,469,164,474,160,481,155,489,149,494,147,503,145,520,141,532,139,542,138,555,140,566,141,576,143,591,149,603,155,608,160,610,168,610,176,600,177,595,179,593,183,586,190,576,190,563,191,542,193,529,193,521,192,507,186,491,181,479,177,471,172,466,169],
  [642,197,647,191,653,189,655,186,667,183,684,184,687,189,693,192,690,199,684,201,667,202,653,205,648,202],
  [922,295,932,291,947,290,949,285,944,281,945,277,953,276,957,271,964,272,973,270,979,273,990,273,1004,282,1003,290,994,293,995,298,985,298,978,305,963,308,953,304,945,306,940,301,930,300],
  [812,294,817,290,832,287,840,293,842,302,854,305,856,311,846,315,833,311,824,313,822,307,814,305],
  [939,259,946,258,957,260,960,266,952,270,941,267],
  [918,273,927,272,938,276,935,281,923,279],
  [594,244,617,242,626,248,605,254,592,250],
]

const rivers: [number, Path][] = [
  [13, [953,-60,1050,-25,1165,10,1239,57,1288,84,1372,142,1415,163,1489,196,1543,216,1585,237,1625,281,1650,298,1711,326,1775,365]],
  [5, [1399,156,1440,164,1499,180,1540,191,1572,207,1614,234,1631,255,1649,296]],
  [3, [1608,231,1618,222,1625,202,1680,183,1738,164]],
  [8, [1790,399,1718,428,1640,473,1573,498,1543,518,1496,529,1468,542,1455,579,1436,615,1400,688]],
  [3, [1379,443,1416,442,1447,456,1469,456,1496,466,1576,489,1601,489]],
  [3, [1483,539,1439,530,1419,513,1396,508,1376,491,1331,470,1318,458]],
  [3, [1352,157,1378,155,1412,152,1458,151,1516,159,1523,174,1541,191]],
  [6, [1740,288,1691,291,1636,298,1598,300,1562,295,1534,298,1504,309,1472,319,1426,319,1409,307,1363,310,1346,300,1314,292]],
  [7, [1373,155,1288,151,1252,148,1211,141,1187,134,1136,113,1112,99,1075,90,1054,93]],
  [3, [1206,139,1191,149,1180,173,1167,186,1164,193,1145,200,1127,204,1128,210,1092,227,1054,254,1012,287,993,291]],
  [5, [1163,-34,1154,11,1134,26,1116,54,1080,76,1050,94,1025,100,998,116,986,120,978,138,955,149,925,151,903,154,889,149,883,151]],
  [3, [906,155,899,163,886,167,879,177,870,184,865,196,855,206,847,224,844,234]],
  [2.7, [889,149,875,146,860,152,843,151,811,150,793,147,764,151,731,152,692,162,659,171,643,182,624,179,614,178,604,181]],
  [2, [719,104,731,118,727,123,737,133,753,141,779,147,793,147]],
  [2, [753,141,748,140,743,136,732,138]],
  [1.8,[814,111,838,115,866,111,876,104,900,104,916,107,931,106,951,110,944,114,958,109,1000,112]],
  [2, [842,149,864,157,881,174,907,189,923,203]],
  [2.8,[545,191,550,199,568,204,593,202,605,194,614,197,631,192,649,198,669,211,680,226,696,232]],
  [2.8,[669,201,654,207,632,219,624,230,621,237,608,245,588,247,567,255,559,251]],
  [2.4,[610,206,629,208,635,215,629,221,607,220,596,225]],
  [3, [773,189,796,203,827,204,852,208,883,230,901,247,915,270,931,278,943,280]],
  [6, [869,223,868,231,889,235,894,244,911,252,949,260]],
  [6, [810,245,824,250,844,248,854,255,876,258,888,263,903,260,925,261]],
  [3.4,[749,410,773,395,802,391,818,378,825,376,855,363,883,358,899,350,918,344,929,332,941,304]],
  [8, [832,328,846,342,854,355,870,366,882,369,902,356,911,347]],
  [4, [344,620,404,572,470,547,496,536,533,532,560,512,599,503,665,469,716,445,752,421,766,412,782,401]],
  [2.6,[615,727,663,673,668,653,686,646,702,604,710,575,696,548,697,528,681,505,663,477]],
  [2.2,[932,707,960,650,959,613,952,572,923,525,906,510]],
  [2.7,[-45,216,27,237,97,242,147,253,170,279,200,285,255,294,297,295,352,292,398,286,451,277,498,264,540,251,575,243,633,230,688,225,772,211,804,210,864,205]],
  [1.8,[169,279,185,296,193,303,209,324,202,329,204,336]],
  [2.4,[101,33,152,61,186,102,221,138,247,163,267,185,294,209,322,236,355,273,371,300,387,309,427,327,453,353,468,373]],
  [3, [130,563,161,535,180,526,245,508,302,496,327,486,338,459,323,439,316,416,289,403,299,387]],
  [3, [356,447,374,460,391,471,406,488,429,495,447,495,468,489,483,477,480,455,453,444,439,442,424,438,425,429,449,422,469,427,480,441,515,438]],
]

// Street hierarchies in order of increasing carriageway width.
const localStreets: Path[] = [
 [18,74,95,185,159,263,184,322,231,396,284,455,324,492,400,574],
 [58,66,130,149,205,227,260,296,327,373,381,432,479,521,605,629],
 [160,10,204,63,272,153,312,209,353,253,401,300,511,418,607,493,699,546,837,646],
 [205,-10,259,50,322,111,394,181,435,211,508,266,664,402,722,447,799,497,847,542,925,637],
 [306,0,375,76,428,126,456,182,519,235,597,290,656,338,692,371,798,448,870,497,957,550,1117,641],
 [376,3,423,52,435,88,470,137,536,189,617,257,683,312,771,380,853,442,944,513,987,546,1105,661],
 [441,0,485,49,540,110,629,187,700,254,748,309,798,348,898,423,1008,492,1075,571,1165,632],
 [563,0,628,56,701,128,792,187,844,231,900,271,960,328,1037,394,1085,436,1148,480,1249,546,1384,609],
 [647,-8,718,48,756,72,834,128,944,198,1003,246,1063,301,1129,354,1191,397,1266,444,1340,477,1409,514,1484,558],
 [754,-24,775,44,788,76,813,111,872,151,945,201,1002,242,1050,272,1111,309,1197,377,1275,417,1320,457,1378,491,1469,535],
 [859,-16,894,50,945,89,1020,142,1077,191,1135,230,1215,290,1304,340,1361,384,1438,420,1516,458],
 [915,-2,987,57,1039,92,1088,122,1144,157,1172,187,1245,236,1324,290,1422,351,1504,396,1652,469],
 [1057,-14,1095,40,1193,111,1247,150,1280,168,1370,234,1445,282,1510,328,1582,367,1660,416],
 [1190,-17,1254,38,1344,96,1455,169,1535,217,1621,277,1705,328],
 [0,137,121,132,229,110,302,98,414,85,566,70,652,56,800,35,898,20,1003,5],
 [0,188,111,175,225,154,293,151,419,128,544,114,656,97,722,79,813,65,920,55,1026,47,1109,26],
 [0,250,73,240,200,219,260,199,374,184,451,180,528,169,636,146,722,126,815,114,908,96,995,81,1126,68,1230,56],
 [51,285,188,267,311,241,390,224,509,201,629,185,732,168,826,150,935,136,1027,119,1132,109,1229,96,1324,85,1410,71],
 [13,323,182,289,266,270,352,250,444,231,515,214,599,198,691,184,784,177,877,164,1000,142,1114,120,1263,112,1419,96],
 [44,385,151,362,252,340,368,320,463,299,550,276,661,256,738,242,796,234,894,218,1003,197,1129,175,1238,146,1301,143],
 [3,431,141,409,258,378,381,349,456,330,555,308,694,273,758,263,836,254,914,230,1005,213,1095,194,1209,165,1300,155,1418,131],
 [18,469,145,443,269,416,368,390,498,360,598,339,764,290,837,272,981,250,1104,223,1213,195,1344,159,1510,126],
 [18,516,158,478,263,449,377,429,487,400,609,363,715,337,830,301,910,288,1020,266,1118,236,1282,195,1398,166,1541,141],
 [74,558,157,526,296,490,427,451,550,415,693,371,819,330,942,304,1035,279,1181,242,1273,218,1350,196,1502,158],
 [137,590,239,562,362,531,533,470,658,435,727,414,876,365,969,340,1109,301,1245,255,1362,221,1456,199,1574,177],
 [213,646,281,592,387,553,490,521,623,475,782,427,908,383,1042,341,1188,292,1329,252,1474,213,1612,185],
 [459,645,570,585,685,536,812,486,924,448,1015,414,1149,369,1261,337,1362,300,1486,262,1642,216],
 [536,677,688,607,784,551,908,510,1036,469,1184,426,1274,395,1422,345,1544,305,1732,249],
 [930,693,1034,622,1118,567,1245,524,1314,497,1436,470,1504,437,1625,396,1786,335],
 [23,145,153,562,197,681], [91,123,141,243,227,434,296,619],
 [441,168,417,165,413,155,430,151,448,154,443,160,426,167,416,175,425,181,447,179,458,185,455,194,470,201,490,200],
 [1027,271,1094,222,1135,196,1164,165,1218,135,1238,126],
 [804,545,857,534,918,526,931,558,879,577,816,592,804,545],
]
const highways: Path[] = [
 [108,-12,179,76,228,134,264,182,313,232,366,294,415,342,454,379,514,423,562,461,610,500,662,536,741,593,857,679],
 [224,-10,309,75,370,129,416,181,458,214,513,239,548,253,579,275,639,325,738,401,814,449,874,494,982,561,1214,713],
 [464,-29,543,45,622,107,672,150,706,174,739,185,756,209,778,262,802,309,843,337,865,351,887,359,905,369,916,382,945,405,978,431,1089,504,1200,586,1315,691],
 [590,-27,711,53,786,100,797,114,797,127,794,139,778,156,749,181,744,192,745,201,754,222,771,255,791,294,801,311,843,337,865,351,887,359,905,369,916,382,945,405,978,431,1053,486,1157,558,1261,648],
 [763,-5,797,81,812,112,874,151,926,192,977,235,1033,277,1092,322,1195,390,1328,458,1487,551],
 [820,24,930,83,1004,122,1100,184,1159,233,1225,283,1315,347,1412,424,1535,499],
 [899,-6,983,45,1099,96,1182,143,1286,213,1409,302,1483,350,1578,413,1694,467],
 [-51,381,80,363,239,331,365,301,478,271,593,243,693,226,811,208,912,196,1017,180,1095,162,1167,136,1297,113,1417,108],
 [-62,570,95,541,240,517,395,485,557,460,638,433,741,402,799,381,842,359,865,351,904,343,937,336,988,323,1080,296,1196,257,1348,209,1463,184,1636,150],
 [432,611,553,538,633,485,714,439,782,414,882,385,1004,350,1130,310,1234,276,1328,249,1447,201,1599,168],
 [561,675,702,584,842,520,988,456,1108,399,1235,354,1382,311,1508,271,1654,218],
 [713,670,847,597,986,545,1092,503,1215,477,1319,457,1393,443,1469,416,1577,380,1703,335],
]

type Tint = (x: number, y: number) => THREE.Color

// A single indexed geometry for ground, the canals, parks and road network.
// Surface lighting is baked in world space, independent of the user's orbit.
const enum Surface {
  Land, Parcel, Lawn, Water, Road, Paving, Mark, Foliage, Timber, Lamp, CanalBank, Gold,
  Tile, Slate, Zinc, Solar, Enamel, Theme, Relief, Sky,
  Alloy, Grille, Shadow, Rubber, Stop, Go, Reflector, Glass, Pool, Leaves, Bark, SurveyOverlay, Coachwork, Hedge,
}

type StreetPoint=(offset:number,along?:number,dh?:number)=>XYZ
type StreetSection={at:StreetPoint,next:StreetPoint,half:number,index:number,approach:number,gap:number,axis:number,cap:number}
class CityMap {
  readonly streets:StreetSection[]=[]
  readonly trees:XYZ[]=[]
  readonly vehicles:Vehicle[]=[]
  readonly routes:THREE.CatmullRomCurve3[]=[]
  surface: number = Surface.Land
  readonly dayTags: number[] = []
  readonly streetUvs: number[]=[]
  private facadeUV: number[] = []
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  private vertex(p: XYZ, color: THREE.Color) {
    const index = this.positions.length / 3
    this.positions.push(...p)
    this.dayTags.push(this.surface)
    this.colors.push(color.r, color.g, color.b)
    return index
  }

  private blockLight(x:number, z:number, variation=0) {
    const scale = focal / (focal - z * cos / unit)
    const u = 848 + x * scale / unit
    const v = 332 + z * scale * sin / unit
    const a = pool(u,v)
    const b = Math.exp(-(((u - 815)/864)**2 + ((v - 256)/235)**2))
    const lakeside = Math.exp(-(((u-558)/156)**2 + ((v-162)/54)**2))
    const cbd = Math.exp(-(((u-941)/205)**2 + ((v-231)/116)**2))
    const sky = THREE.MathUtils.smoothstep(v,-18,135)
    return rgb(1+6*b+8*a, 7+19*b+34*a+12*lakeside+10*cbd,
      16+31*b+49*a+17*lakeside+13*cbd).multiplyScalar((.52+.48*sky)*(1+variation))
  }

  parcels() {
    this.surface = Surface.Parcel
    // Ground parcels with subtly different nocturnal light levels.
    const r = .56, c = Math.cos(r), s = Math.sin(r)
    for (let i=-24; i<=24; i++) {
      for (let j=-25; j<=25; j++) {
        const x = i*4.6*c + j*4.2*s, z = -i*4.6*s + j*4.2*c
        if (Math.abs(x)>100 || z>58 || z< -106) continue
        const variation = .105*Math.sin(4.38*i+5.115*j)+.043*Math.cos(i*4.623+j*.78)
        const start = this.positions.length/3
        for (const [u,v] of [[-2.17,-1.95],[-2.17,1.95],[2.17,1.95],[2.17,-1.95]]) {
          const a = x + u*c + v*s, b = z - u*s + v*c
          this.vertex([a,.0028,b], this.blockLight(a,b,variation))
        }
        this.indices.push(start,start+1,start+2,start+2,start+3,start)
      }
    }
  }

  terrain() {
    const stride = 117
    for (let j = 0; j < 72; j++) {
      for (let i = 0; i < stride; i++) {
        const x = (i - 58) * 3.2
        const z = (j - 36) * 4
        const c = this.vertex([x, 0, z], this.blockLight(x,z))
        if (i && j) this.indices.push(c-stride-1, c-1, c, c, c-stride, c-stride-1)
      }
    }
  }

  area(path: Path, level: number, shade: Tint) {
    const boundary: THREE.Vector2[] = []
    const start = this.positions.length / 3
    for (let i = 0; i < path.length; i += 2) {
      const [x, y] = [path[i], path[i + 1]]
      const p = project(x, y, level)
      this.vertex(p, shade(x, y))
      boundary.push(new THREE.Vector2(p[0], p[2]))
    }
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(boundary, [])) {
      this.indices.push(start+a, start+b, start+c)
    }
  }

  // For landmark slabs the full outline is identifiable. Infer the roof's
  // elevation by intersecting the front corner and foot rays on one plumb line.
  landmark([x,y,width,depth,drop,lum,frontRise,sideRise]: number[], shadows:Foundations) {
    const v = y + frontRise - 332
    const z = project(x+width, y+frontRise+drop)[2]/unit
    const h = (z*(sin+v*cos/focal)-v)/(cos-v*sin/focal)
    const roof = [
      project(x,y,h),project(x+width,y+frontRise,h),
      project(x+width+depth,y+frontRise-sideRise,h),project(x+depth,y-sideRise,h),
    ]
    shadows.add(roof,h*unit)
    this.surface = h*.1
    const tint = (light:number) => {
      const value = lum*light
      return rgb(Math.max(value*.47,value-44),value*1.06,Math.min(value*1.62,value+51))
    }
    const quad = (a:XYZ,b:XYZ,c:XYZ,d:XYZ,lo:number,hi=lo,glass=false) => {
      if (glass) {
        const u = .05 + (x%3)*.08, v = .05+(y%3)*.04
        const u1 = u+Math.min(.57,.095*width), v1 = v+Math.min(.7,.045*drop)
        this.facadeUV.push(u,v,u1,v,u1,v1,u,v1)
      } else {
        this.facadeUV.push(.97,.97,.97,.97,.97,.97,.97,.97)
      }
      const start = this.vertex(a,tint(lo))
      this.vertex(b,tint(lo))
      this.vertex(c,tint(hi))
      this.vertex(d,tint(hi))
      this.indices.push(start,start+1,start+2,start+2,start+3,start)
    }
    quad(roof[0],roof[1],roof[2],roof[3],1.05,.90)
    const centre = roof.reduce<XYZ>((p,r)=>[p[0]+r[0]/4,p[1]+r[1]/4,p[2]+r[2]/4],[0,0,0])
    const inset = (scale:number,dy:number): XYZ[] =>
      roof.map(([a,b,c])=>[centre[0]+(a-centre[0])*scale,b+dy,centre[2]+(c-centre[2])*scale])
    const parapet = inset(.8,.012)
    const deck = inset(.77,.018)
    const podium = inset(1.19,.106-centre[1])
    const parapetHeight = drop>18 ? .093 : .061
    const service = inset(.41,parapetHeight)
    const equipment = inset(.41,.015)
    for (let i=0; i<4; i++) {
      const j = (i+1)%4
      quad(roof[i],roof[j],parapet[j],parapet[i],1.19,.97)
      quad([podium[i][0],0,podium[i][2]],[podium[j][0],0,podium[j][2]],podium[j],podium[i],.28,.58)
      quad(podium[i],podium[j],insetGround(roof[j]),insetGround(roof[i]),.77,.42)
      if (drop>11) quad(equipment[i],equipment[j],service[j],service[i],.39,.67)
    }
    function insetGround(p:XYZ):XYZ {return [p[0],.106,p[2]]}
    quad(deck[0],deck[1],deck[2],deck[3],.74,.68)
    if (drop>11) quad(service[0],service[1],service[2],service[3],1.05,.92)
    for (let i=0; i<4; i++) {
      const a = roof[i], b = roof[(i+1)%4]
      const nx = a[2]-b[2], nz = b[0]-a[0]
      const bias = .003 / Math.hypot(nx,nz)
      const at = (t:number,l:number):XYZ=>[
        a[0]+(b[0]-a[0])*t+nx*bias, l*a[1], a[2]+(b[2]-a[2])*t+nz*bias,
      ]
      const light = [.88,.47,.58,.67][i]
      quad([a[0],0,a[2]],[b[0],0,b[2]],b,a,light*.82,light*1.10,true)
      quad(at(0,0),at(.073,0),at(.073,1),at(0,1),light*.86,1.22)
      quad(at(.91,0),at(1,0),at(1,1),at(.91,1),.44,.79)
      quad(at(.1,.963),at(.93,.963),at(.93,1),at(.1,1),.96,1.17)
      for (let j=1; j<4; j++) {
        const k = j/4
        quad(at(.1,k),at(.91,k),at(.91,k+.012),at(.1,k+.012),light*(j===3?1.15:.69))
      }
    }
  }

  glint(x:number, y:number, radius:number, value:number) {
    const p = project(x, y, .81)
    const core = this.vertex(p, rgb(72+120*value,154+93*value,228+27*value))
    for (let i=0;i<=10;i++) {
      const t = Math.PI*2*i/10
      const a = Math.cos(t), b = Math.sin(t)
      const falloff = westLake(x+a*radius, y+b*radius*.65)
      const edge = this.vertex([p[0]+a*radius*unit,p[1],p[2]+b*radius*unit*1.32],falloff)
      if (i) this.indices.push(core,edge-1,edge)
    }
  }

  reservoir(path: Path, index: number) {
    // Split long shoreline triangles in world space to carry the variations
    // in water colour. Midpoints are shared across both sides of each edge.
    const points: THREE.Vector2[] = []
    for (let i=0;i<path.length;i+=2) {
      const [x,,z] = project(path[i], path[i+1], .59)
      points.push(new THREE.Vector2(x,z))
    }
    const start = this.positions.length/3
    const cache = new Map<number,number>()
    const half = (a: number, b: number) => {
      const key = Math.min(a,b)*65536 + Math.max(a,b)
      let m = cache.get(key)
      if (m===undefined) {
        m = points.length
        points.push(points[a].clone().lerp(points[b],.5))
        cache.set(key,m)
      }
      return m
    }
    const split = (a: number, b: number, c: number) => {
      const ab = points[a].distanceToSquared(points[b])
      const bc = points[b].distanceToSquared(points[c])
      const ca = points[c].distanceToSquared(points[a])
      const max = Math.max(ab,bc,ca)
      if (max < .46) {
        this.indices.push(start+a,start+b,start+c)
        return
      }
      if (max===bc) [a,b,c] = [b,c,a]
      else if (max===ca) [a,b,c] = [c,a,b]
      const m = half(a,b)
      split(a,m,c)
      split(b,m,c)
    }
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(points,[])) split(a,b,c)
    for (const p of points) {
      const {x,y:z} = p
      const ripple = Math.sin(x*4*z+z*3.74)*.068 + Math.sin(z*12+x*3)*.07
      if (index===0) {
        const scale = focal / (focal - z*cos/unit - .59*sin)
        const u = 848 + x*scale/unit, v = 332 + (z*sin/unit - .59*cos)*scale
        const wave = 49*ripple+Math.sin(.7*x+.8*z)*3.5 + Math.cos(2*x+z)*2
        this.vertex([x,.059,z],westLake(u,v,wave))
      } else {
        const level = .86 + ripple*.62 + Math.sin(.7*x+.8*z)*.08 + Math.cos(2*x*z)*.043
        this.vertex([x,.059,z],rgb(4+13*level,30+133*level,72+135*level))
      }
    }
  }

  strip(path: Path, width: number, level: number, shade: Tint, offset = 0) {
    // Work in ground space so a road keeps a constant physical width.
    const points: XYZ[] = []
    for (let i = 0; i < path.length-2; i+=2) {
      const x = path[i], y = path[i+1]
      const dx = path[i+2]-x, dy = path[i+3]-y
      const n = Math.ceil(Math.hypot(dx,dy) / 43)
      for (let j = 0; j < n; j++) points.push([x+dx*j/n,y+dy*j/n,level])
    }
    points.push([path[path.length-2],path[path.length-1],level])
    const trace = points.map(p=>project(...p))
    trace.forEach(([x, h, z], i) => {
      const back = trace[Math.max(0,i-1)]
      const next = trace[Math.min(trace.length-1,i+1)]
      const dx = next[0]-back[0], dz = next[2]-back[2]
      const normal = unit / Math.hypot(dx, dz)
      const c = shade(points[i][0],points[i][1])
      const a = (offset-width/2)*normal, b = (offset+width/2)*normal
      const k = this.vertex([x+dz*a, h, z-dx*a],c)
      this.vertex([x+dz*b, h, z-dx*b],c)
      if (i) this.indices.push(k-2,k-1,k, k,k-1,k+1)
    })
    return trace
  }

  // The low lakeside pavilions stand on stone bases. Their skirts extend
  // below the terraced public square and close the gap at a shoreline edge.
  plinth([u,v,w,d,h]:number[]) {
    const [x,,z] = project(u,v,h)
    const k = unit * (1 - (z * cos / unit + h*sin)/focal)
    const c = Math.cos(.56), s = Math.sin(.56)
    const a = w*k*.445+.055, b = d*k*.505+.054
    const base = this.positions.length/3
    for (const [y,light] of [[-.008,.31],[.077,.63],[.093,1]]) {
      for (const [i,j] of [[-a,-b],[-a,b],[a,b],[a,-b]]) {
        this.vertex([x+i*c+j*s,y,z-i*s+j*c],rgb(55*light,106*light,143*light))
      }
    }
    for (let i=0;i<8;i++) {
      const p = base+i, q = i%4===3?p-3:p+1
      this.indices.push(p,q,q+4,q+4,p+4,p)
    }
    this.indices.push(base+8,base+9,base+10,base+10,base+11,base+8)
  }

  // A low-poly tree has its own trunk, tapered crown and directional facets.
  // Small silhouettes grouped along the promenades keep the overview quiet.
  private tree(x:number,y:number,z:number,size:number,seed:number,light:number) {
    this.surface = Surface.Timber
    this.trees.push([x,y+size,z])
    const angle = seed*3.883
    const ring = (h:number,r:number,value:number) => {
      const start = this.positions.length/3
      for (let i=0;i<5;i++) {
        const t = angle+i*2*Math.PI/5
        const k = value*light*(1+.21*Math.cos(t))
        this.vertex([x+size*r*Math.cos(t),y+size*h,z+size*r*Math.sin(t)],rgb(29*k,107*k,127*k))
      }
      for (let i=0;i<5;i++) {
        const a = start + i, b = start + (i+1)%5
        this.indices.push(a,b,a-5,a-5,b,b-5)
      }
    }
    const foot = this.positions.length/3
    for (let i=0;i<5;i++) {
      const t = angle+i*2*Math.PI/5
      this.vertex([x+size*.061*Math.cos(t),y,z+size*.061*Math.sin(t)],rgb(5,20,30))
    }
    ring(.32,.065,.27)
    this.surface = Surface.Foliage
    ring(.48,.39,.72)
    const apex = this.vertex([x+size*.04,y+size,z],rgb(48*light,157*light,154*light))
    for (let i=0;i<5;i++) this.indices.push(foot+10+i,foot+10+(i+1)%5,apex)
  }

  grove(path:Path,level:number,spacing:number,width:number) {
    const points: THREE.Vector3[] = []
    for (let i=0;i<path.length;i+=2) points.push(new THREE.Vector3(...project(path[i],path[i+1],level)))
    const curve = new THREE.CatmullRomCurve3(points)
    const count = Math.max(1,Math.floor(curve.getLength()/spacing))
    const row = curve.getSpacedPoints(count)
    row.forEach(({x,y,z},i)=>{
      const k = focal/(focal-z*cos/unit)
      const u = 848 + x*k/unit, v = 332+z*sin*k/unit
      const light = (.21+.90*falloff(u,v))*(.82+.18*Math.cos(i*1.47))
      const seed = Math.sin(i*4.34+.3*x+z)
      this.tree(x+width*seed,y,z+width*Math.cos(i*7.3),.235+.053*Math.cos(i*4.7),i,light)
    })
  }

  private lamp(x:number,y:number,z:number,level:number) {
    const saved = this.surface
    this.surface = Surface.Lamp
    const tint = rgb(93*level,185*level,235*level)
    const foot = this.positions.length/3
    for (const [r,h,k] of [[.014,0,.085],[.011,.203,.34],[.028,.226,2.6]]) {
      for (const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]) {
        this.vertex([x+r*a,y+h,z+r*b],tint.clone().multiplyScalar(k))
      }
    }
    for (let i=0;i<8;i++) {
      const a = foot+i, b = i%4===3 ? a-3 : a+1
      this.indices.push(a,b,b+4,b+4,a+4,a)
    }
    this.indices.push(foot+8,foot+9,foot+10,foot+10,foot+11,foot+8)
    this.lamps.push([x,y+.023,z])
    this.surface = saved
  }

  readonly lamps: XYZ[] = []

  quay(path:Path,level:number, offset:number) {
    this.surface = Surface.Paving
    const points: THREE.Vector3[] = []
    for (let i=0;i<path.length; i+=2) points.push(new THREE.Vector3(...project(path[i],path[i+1],level)))
    const trace = new THREE.CatmullRomCurve3(points)
    const count = Math.max(3,Math.round(trace.getLength()*3.5))
    const samples = trace.getSpacedPoints(count)
    for (let i=0; i<samples.length; i++) {
      const p = samples[i]
      const diff = samples[Math.min(i+1,count)].clone().sub(samples[Math.max(0,i-1)]).normalize()
      const x = p.x+offset*diff.z, z = p.z-offset*diff.x
      const at = (d:number,h:number):XYZ=>[x+d*diff.z,p.y+h,z-d*diff.x]
      const t = this.vertex(at(-.078,0),rgb(36,72,110))
      this.vertex(at(.078,0),rgb(38,72,114))
      this.vertex(at(.078,.048),rgb(76,160,208))
      this.vertex(at(.062,.048),rgb(148,221,249))
      if(i) {
        for (let j=0; j<3; j++) {
          const k = t+j
          this.indices.push(k-4,k,k+1,k+1,k-3,k-4)
        }
      }
      if (i%6===2) this.lamp(...at(-.053,0),.88)
    }
  }

  // The arterial centreline is a smooth curve on the ground. Paint stays the
  // same width all the way through a bend and stops before a junction.
  boulevard(path: Path, half: number, level: number, crossings: Path) {
    const knots: THREE.Vector3[] = []
    for (let i=0; i<path.length; i+=2) {
      knots.push(new THREE.Vector3(...project(path[i],path[i+1],level)))
    }
    const junctions: THREE.Vector3[] = []
    for (let i=0; i<crossings.length; i+=2) {
      junctions.push(new THREE.Vector3(...project(crossings[i],crossings[i+1],level)))
    }
    const curve = new THREE.CatmullRomCurve3(knots)
    // Keep each hologram transit pulse on the exact road alignment, with
    // enough clearance above the pavement for its white centre line.
    const route = knots.map(p=>new THREE.Vector3(p.x,p.y+.079,p.z))
    if (this.routes.length%2) route.reverse()
    this.routes.push(new THREE.CatmullRomCurve3(route))
    const points = curve.getSpacedPoints(Math.ceil(curve.getLength()/.29))
    const section = points.map((p,i)=>{
      const front = points[Math.min(points.length-1,i+1)]
      const back = points[Math.max(0,i-1)]
      const dir = front.clone().sub(back).normalize()
      const at = (offset: number, along=0, dh=0): XYZ => [
        p.x + dir.z*offset + dir.x*along, p.y+dh, p.z - dir.x*offset + dir.z*along,
      ]
      const k = focal/(focal - p.z*cos/unit - sin*level)
      const u = 848 + k*p.x/unit
      const v = 332 + k*(p.z*sin/unit - cos*level)
      const light = .1+.9*falloff(u,v)
      const distance = Math.min(...junctions.map(j=>j.distanceTo(p)))
      return {at,light,distance}
    })
    const paint = (a:XYZ,b:XYZ,c:XYZ,d:XYZ,color:THREE.Color,far=color)=>{
      const start = this.vertex(a,color)
      this.vertex(b,color)
      this.vertex(c,far)
      this.vertex(d,far)
      this.indices.push(start,start+1,start+2,start+2,start+3,start)
    }
    const lane = rgb(85,139,198)
    const asphalt = rgb(32,54,87)
    const rim = rgb(88,152,214)
    for (let i=1;i<section.length;i++) {
      const {at:a, light:left, distance} = section[i-1]
      const {at:b, light:right, distance:next} = section[i]
      const strip = (x1:number,x2:number,h:number,tint:THREE.Color,high=h) => {
        this.streetUvs.push(this.dayTags.length,x1/half,x2/half,(i-1)*.29+1.)
        paint(a(x1,0,h),a(x2,0,high),b(x2,0,high),b(x1,0,h),
          tint.clone().multiplyScalar(left),tint.clone().multiplyScalar(right))
      }
      this.surface = Surface.Road
      strip(-half,half,0,asphalt)
      if (distance < .76 || next < .76) continue
      const approach=(distance<1.08)!==(next<1.08) ? (distance<next?1:-1) : 0
      const cap=section[i-2]?.distance<.76?1:section[i+1]?.distance<.76?-1:0
      this.streets.push({cap,at:a,next:b,half,index:i,approach,gap:distance,axis:this.routes.length-1})
      this.surface = Surface.Gold
      strip(-.015,.015,.006,lane)
      if ((i%3===2 || i%7===0) && distance>1.46) {
        const direction=(i%2===0?1:-1)
        const lane=direction*(half>.36&&i%3===0 ? .251 : .666)*half
        this.vehicles.push({centre:a(lane,0,.012),front:a(lane,-direction,.012)})
      } else if (distance>2.1 && i%11===4) {
        this.vehicles.push({centre:a(half*.24,0,.012),front:a(half*.24,-1,.012)})
      }
      if (i%10===3) this.lamp(...a((i%20===3 ? -1 : 1)*(half-.03),0,.012),.38+.6*left)
      for (const sign of [-1,1]) {
        this.surface = Surface.Paving
        strip(sign*half,sign*half, .001, rgb(12,26,53), -.083)
        strip(sign*half,sign*(half-.062),.011,rgb(42,74,115))
        this.surface = Surface.Mark
        strip(sign*(half-.07),sign*(half-.051),.015,rim)
        if (i%3===0 && distance>1.6) {
          strip(sign*(half*.48-.009),sign*(half*.48+.009),.006,lane)
        }
      }
      if (approach) {
        const bar = (l:number,r:number,y:number,d:number,col:THREE.Color) => {
          const color = col.clone().multiplyScalar(left)
          paint(a(l,y*approach,.018),a(r,y*approach,.018),
            a(r,(y+d)*approach,.018),a(l,(y+d)*approach,.018),color)
        }
        for (let n=-4;n<=4;n++) {
          const x = (half-.08)*n/4.4
          bar(x-.022,x+.022,-.10,.165,rgb(105,152,201))
        }
        bar(.025*approach,(half-.083)*approach,.125,.026,rim)
        const laneCentre = (half-.08)*.5*approach
        bar(laneCentre-.012,laneCentre+.012,.32,.15,lane)
        const tip = a(laneCentre,.246*approach,.018)
        const color = lane.clone().multiplyScalar(left)
        const j = this.vertex(tip,color)
        this.vertex(a(laneCentre-.05,.34*approach,.018),color)
        this.vertex(a(laneCentre+.05,.34*approach,.018),color)
        this.indices.push(j,j+1,j+2)
      }
    }
  }

  mesh(map:THREE.Texture|null = null) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3))
    geo.setIndex(this.indices)
    if (map) geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.facadeUV,2))
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, map, side: THREE.DoubleSide}))
    mesh.name = map ? '中央商务区 · 地标塔楼' : '城市地块 · 绿地水系与交通网'
    return mesh
  }
}

function rgb(r: number, g: number, b: number) {
  return new THREE.Color().setRGB(Math.min(1,r/255),Math.min(1,g/255),Math.min(1,b/255),THREE.SRGBColorSpace)
}
function pool(x: number, y: number) {
  return Math.exp(-(((x-815)/356)**2 + ((y-222)/187)**2))
}
function falloff(x: number, y: number) {
  return Math.exp(-(((x-811)/585)**2 + ((y-300)/238)**2))
}
function roadBed(x: number, y: number) {
  const a = falloff(x, y)
  return rgb(2+a*19, 7+a*24, 15+a*44)
}
function edging(x: number, y: number) {
  const a = falloff(x,y)
  return rgb(3+a*72, 9+a*107, 19+a*149)
}
function river(x: number, y: number) {
  const estuary = THREE.MathUtils.smoothstep(x,1070,1460)*Math.exp(-(((y-215)/200)**2))
  const a = pool(x,y)*.81+falloff(x,y)*.33+estuary*.14
  return rgb(1+a*4, 9+a*121, 19+a*173)
}
// Two light pools illuminate the shallow eastern shore and the western inlet.
function westLake(u:number,v:number, wave=0) {
  const east = Math.exp(-(((u-588)/43)**2+((v-162)/17)**2))
  const west = Math.exp(-(((u-481)/12)**2+((v-166)/15)**2))
  const lobe = Math.exp(-(((u-529)/38)**2+((v-146)/10)**2))
  const b = THREE.MathUtils.smoothstep(u,475,608)
  return rgb(14+10*east+6*west+wave*.25,94+49*east+23*west+11*lobe+wave,165+19*b+3*east+wave*.53)
}

function buildGround(shadows: Foundations,facade:THREE.Texture, daylight: Daylight) {
  const map = new CityMap()
  map.terrain()
  map.parcels()
  const parks = [
    [249,331,369,303,417,344,458,380,512,422,402,459,370,426,354,428,302,399],
    [164,358,246,335,275,356,291,381,303,400,202,427],
    [393,126,497,137,559,138,523,208,511,223,461,209,418,181],
    [564,139,616,137,679,166,690,173,652,192,627,181,607,175],
    [565,252,620,240,686,270,690,288,646,305,613,294],
    [660,122,761,97,828,147,847,154,803,185,744,181,688,150],
    [790,107,871,99,992,114,950,144,881,148,831,132],
    [811,151,877,155,938,189,812,206,749,185],
    [494,244,599,221,615,228,545,253],
    [811,299,865,280,938,259,974,263,1023,282,970,320,932,337,850,309],
    [995,128,1069,105,1104,116,1066,149,1005,153],
    [1110,300,1256,249,1297,281,1196,306,1232,316,1169,345,1123,321],
    [1084,301,1185,370,1239,352,1196,331,1135,297],
    [838,464,930,439,1022,438,1060,471,964,504,901,506],
    [1333,373,1431,344,1487,369,1385,398],
    [442,424,504,405,543,439,484,461],
  ]
  map.surface = Surface.Lawn
  for (const path of parks) {
    map.area(path,.055,(x,y)=>{
      const a = falloff(x,y)
      return rgb(1+26*a, 7+61*a, 13+66*a+32*pool(x,y))
    })
  }
  map.surface = Surface.Water
  for (const [width,path] of rivers) {
    map.surface = Surface.CanalBank
    map.strip(path,width+2,.105,(x,y)=>river(x,y).multiplyScalar(.45))
    map.surface = Surface.Water
    map.strip(path,width,.16,river)
    if (width>4) map.strip(path,.58,.208,(x,y)=>river(x,y).multiplyScalar(1.8),-width*.37)
  }
  map.surface = Surface.Lawn
  map.area([397,144,458,137,500,141,519,140,539,136,581,138,618,138,651,164,620,187,582,207,522,215,481,205,433,189],.533,
    (x,y)=>rgb(14+pool(x,y)*14,40+pool(x,y)*44,70+pool(x,y)*59))
  map.surface = Surface.CanalBank
  map.strip([...lakes[0],466,167],4.5,.558,()=>rgb(12,50,84))
  lakes.forEach((path,i) => {
    map.surface = Surface.Water
    map.reservoir(path,i)
    map.surface = Surface.CanalBank
    map.strip([...path,path[0],path[1]],.68,.64,(x,y)=>i===0 ? westLake(x,y,5) : river(x,y).multiplyScalar(1.6))
  })
  for (const street of localStreets) {
    map.surface = Surface.Road
    daylight.roads.push({points:map.strip(street, 3.65, .32, roadBed),primary:false})
    map.surface = Surface.Paving
    map.strip(street, .57, .372, (x,y)=>edging(x,y).multiplyScalar(.71), 1.6)
  }
  for (const street of highways) {
    map.surface = Surface.Paving
    map.strip(street, 7.8, .422, edging)
    map.surface = Surface.Road
    daylight.roads.push({points:map.strip(street, 6.55, .475, roadBed),primary:true})
    map.surface = Surface.Mark
    map.strip(street, .53, .525, (x,y)=>edging(x,y).multiplyScalar(.72))
  }
  // Lakeside esplanade, landscaped paths and the edge of the central square.
  const paths = [
    [409,144,441,139,492,136,530,138],
    [433,143,445,143,462,141,472,142,479,144,480,149,475,154,468,159,461,164,459,169,462,174,469,178,476,182,479,188,476,192,482,198,492,202],
    [427,145,441,145,451,147,454,150,447,152,436,152,419,152],
    [417,171,434,170,439,172,443,177,461,178,463,181,457,185,457,189,463,191,472,188,475,190,471,196],
    [496,195,499,193,506,193,516,195,521,197,537,196,547,195,556,196,563,194,573,194,585,191,592,196,602,198,610,201],
    [603,182,628,191,626,196,616,199,605,196,608,191,600,189],
    [473,141,458,148,452,158,456,169,466,179,486,190,522,201,564,204,594,197,602,183,620,181],
    [430,151,425,147,439,145,447,148,445,152,430,151],
    [438,157,428,156,419,159,422,162,435,164,448,162,446,158,438,157],
    [432,169,443,167,453,171,449,175,439,178,432,174,432,169],
    [478,184,480,190,496,198,524,207,552,210,581,204],
    [484,209,501,215,518,218,532,219,565,217,596,211],
    [808,284,860,272,921,255,945,254,1003,270],
    [754,194,774,183,807,182,816,195,797,204,774,206,766,200],
    [925,327,938,339,962,331,990,330,1015,338],
    [921,479,939,463,976,451,1022,446,1054,471,987,490,945,499,921,479],
    [396,457,415,464,439,480,458,476,464,468,450,452,437,448,422,440],
    [321,454,337,454,352,470,348,483,324,494,288,502,275,492,281,476,300,464,321,454],
  ]
  map.surface = Surface.Paving
  for (const path of paths) {
    const shore = path[0]<620 && path[1]<200
    if (!shore) map.strip(path,2.4,.715,(x,y)=>roadBed(x,y).multiplyScalar(1.4))
    map.strip(path,.9,.77,(x,y)=>shore ? rgb(41,79,118) : edging(x,y).multiplyScalar(1.26))
  }
  const viaducts = [
    [462,213,485,229,531,246,551,258,600,292],
    [594,238,660,227,752,215,806,209,917,197,1014,180,1079,167,1137,151,1188,130],
    [598,-25,699,45,779,94,788,101,795,110,797,119,796,128,791,138,782,148,755,175,748,183,745,193],
  ]
  const deck: Tint = (x,y)=>{
    const a = pool(x,y)
    return rgb(7+a*59,12+a*87,28+a*142)
  }
  for (const path of viaducts) {
    map.surface = Surface.Road
    map.strip(path, 6, 1.1, deck)
    map.surface = Surface.Mark
    map.strip(path, .72, 1.2, (x,y)=>deck(x,y).multiplyScalar(1.76), 2.3)
    map.strip(path, .72, 1.2, (x,y)=>deck(x,y).multiplyScalar(1.37), -2.3)
  }
  map.surface = Surface.Water
  for (const [x,y,radius,intensity] of [
    [490,160,2.6,.58],[491,162,1.9,.55],[493,157,1.3,.36],[501,163,1.7,.52],
    [506,159,2.1,.63],[509,156,3.2,.72],[511,156,1.8,.46],[522,145,1.8,.44],
    [532,165,1.7,.52],[549,152,1.5,.63],[557,144,3.4,.96],[560,144,2.4,.64],
    [565,151,1.65,.62],[565,155,1.8,.55],[551,180,1.8,.55],[553,185,1.65,.72],
    [557,185,2,.72],[561,185,1.65,.58],[563,185,1.65,.61],[582,177,1.8,.65],
  ]) map.glint(x,y,radius,intensity)
  for (const [x,y] of [[433,151],[438,157],[433,170],[445,175],[466,190],[478,143],[482,182],[489,203],[549,152],[565,151],[582,177],[551,180],[557,185]]) {
    map.strip([x-1.1,y,x+.7,y-.1],1.6,.86,()=>rgb(84,138,184))
  }
  map.strip([493,157,489,160,492,162],1.45,.86,()=>rgb(91,159,211))
  map.strip([554,145,557,143,561,144,559,146,555,146,554,145],1.55,.86,()=>rgb(113,184,226))
  for (const [x,y,length] of [[657,190,4],[664,192,3],[671,194,4]]) {
    map.strip([x,y,x+length,y-.65],1.7,.72,()=>rgb(113,195,217))
  }
  // Paved plaza, canal crossing and four planted traffic islands.
  map.surface = Surface.Lawn
  map.area([899,291,945,269,989,279,1001,296,981,307,964,330,932,339,924,327,920,307],.579,
    (x,y)=>rgb(14+5*pool(x,y),48+44*pool(x,y),77+55*pool(x,y)))
  map.area([811,293,828,286,847,298,841,313,828,311,817,302],.7,()=>rgb(90,157,191))
  map.strip([715,449,784,406,844,371,889,353,938,341],3.7,.70,()=>rgb(14,89,132))
  for (const island of [
    [842,344,855,351,845,353],
    [872,342,900,340,880,344],
    [894,352,904,358,911,360,914,356,913,350,904,349],
    [873,359,881,362,870,363,864,357],
  ]) map.area(island,.85,()=>rgb(12,91,129))
  map.surface = Surface.Paving
  map.strip([814,293,818,291,827,294,835,298,844,305,841,310,829,312,822,307,814,301,814,293],2.1,.83,()=>rgb(110,176,207))
  map.strip([963,316,972,312,976,308,1005,287],2.3,.91,()=>rgb(15,83,126))
  map.strip([939,287,931,288,923,292,919,296],2.6,.93,()=>rgb(56,89,134))

  map.strip([918,295,925,301,929,308,934,316],1.3,.95,()=>rgb(20,53,90))
  map.strip([905,285,919,281,938,276,952,271],1.9,.96,()=>rgb(100,166,202))

  map.surface=Surface.SurveyOverlay
  map.strip([793,348,830,337,869,325],1.65,1.42,()=>rgb(41,81,126))
  map.strip([819,383,837,389,874,408,888,419,902,426],2.5,1.53,()=>rgb(27,64,98))
  map.strip([880,412,901,428,917,440],1.6,1.54,()=>rgb(47,85,124))
  map.strip([821,312,831,319,856,333,882,341,897,346,921,338],1.9,1.5,()=>rgb(26,63,103))
  map.strip([809,300,818,306,826,308,832,311,835,305],2.5,1.56,()=>rgb(110,176,207))
  map.strip([934,289,947,289,950,287],2.65,1.53,()=>rgb(19,141,186))
  map.strip([944,301,949,302,956,300],2.4,1.56,()=>rgb(81,151,184))
  map.strip([735,392,744,393,753,392,764,389,780,384],1.9,1.52,()=>rgb(87,136,178))




  map.surface=Surface.Paving
  // Ground-level streets at the water's edge and pedestrian arcades.
  const arcades = [
    [797,355,812,347,835,337,842,343],
    [814,347,824,355,838,351],
    [835,292,850,290,866,286,885,281,903,277],
    [845,297,867,309,883,309,899,303,919,295],
    [865,318,878,324,885,326,898,321],
    [884,326,899,332,906,330,918,324],
    [938,314,949,317,964,316,980,310],
    [745,395,762,386,797,378,809,368],
  ]
  for (const path of arcades) {
    map.strip(path,1.9,.81,()=>rgb(43,77,115))
    map.strip(path,.26,.85,()=>rgb(79,146,187),.71)
  }
  // Planted medians and shoreline walks are modelled above the water.
  const walks: [Path,number,number][] = [
    [[478,151,463,156,458,165,463,174,479,180,503,187,528,195,550,195,575,193,587,192,599,182,609,179,615,170],.82,-.12],
    [[478,151,496,144,526,138,554,138,580,142,599,149,610,156,615,170],.82,.12],
    [[944,274,939,280,944,286,932,288,919,294,924,300,944,307,962,310,979,307,991,301,1008,286],.82,-.105],
    [[944,274,958,269,978,268,995,272,1006,279,1008,286],.82,.105],
    [[638,194,650,207,671,208,688,204,697,198],.88,-.12],
    [[930,306,931,318,936,326,944,329,962,324,974,319],1.12,-.1],
    [[822,339,833,345,841,352,843,355],.87,-.06],
  ]
  for (const [path,h,offset] of walks) map.quay(path,h,offset)
  const belts = [
    [461,150,447,157,449,165,464,176,483,185,505,190,515,193],
    [516,194,541,198,562,198,586,195,601,184,613,181],
    [431,146,451,142,476,143,489,142],
    [412,153,421,168,434,181,449,187,471,200,489,210],
    [570,139,594,144,609,149,618,157,623,174],
    [948,309,957,311,970,311,982,305,989,301],
    [929,308,931,319,937,329,952,326,963,322,970,318],
    [955,270,965,267,983,267,999,275,1009,283],
    [915,298,910,292,905,292,893,296],
    [870,309,880,310,887,309,891,306],
    [873,323,881,327,893,332],
    [813,343,824,338,832,338],
    [808,306,815,310,823,313,835,316],
    [906,329,911,335,922,332,927,331],
    [744,380,772,374,794,370,817,366,834,362],
    [823,331,832,337,838,344,847,349],
    [888,345,913,343,923,342],
    [896,355,912,360,927,355,931,349],
    [935,362,960,383,985,401],
    [833,382,851,375,870,371,884,373,895,379],
    [874,403,894,398,905,396,917,389],
    [937,433,957,439,973,436,988,430],
    [421,409,435,422,450,428,479,429],
    [358,418,382,427,402,444,436,474,455,481,476,471],
    [246,356,265,373,283,391,310,403],
    [351,292,393,284,425,275,458,270],
    [1097,316,1116,330,1159,358,1170,369],
    [1246,334,1299,317,1354,301,1395,303],
    [925,103,970,117,1007,128,1033,144],
    [836,124,854,135,885,138,916,137,947,130],
    [1011,104,1032,99,1066,87,1094,73],
    [1122,97,1160,109,1195,136,1231,143],
    [930,486,960,471,990,462,1015,454,1044,466],
  ]
  for (const path of belts) map.grove(path,.87,.35,.099)
  // The centre of the interchange sits north of the office-tower footprints.
  // Each pair of paths shares the survey point of its intersection.
  map.boulevard([603,444,671,423,741,402,799,381,842,359,865,351,904,343,937,336,988,323,1074,296],
    .47,1.47,[741,402,865,351,937,336])
  map.boulevard([745,193,753,217,773,254,793,294,810,314,843,337,865,351,887,359,905,369,916,382,945,405,978,431],
    .46,1.51,[865,351])
  map.boulevard([600,292,642,325,683,357,707,378,741,402,778,427,820,453,866,485],
    .395,1.55,[741,402])
  map.boulevard([919,296,925,316,937,336,955,355,997,392],
    .32,1.54,[937,336])
  map.surface = Surface.Paving
  const landmarks = new CityMap()
  for (const entry of blocks) {
    if (entry.length===8) landmarks.landmark(entry,shadows)
    else if (entry[0]>=800 && entry[0]<=942 && entry[1]>=277 && entry[1]<=370 && entry[4]<=5) map.plinth(entry)
  }
  const base = map.mesh()
  const towers = landmarks.mesh(facade)
  daylight.lamps = map.lamps
  daylight.trees = map.trees
  daylight.vehicles = map.vehicles
  daylight.streets = map.streets
  daylight.routes = map.routes
  daylight.base = base
  daylight.towers = towers
  daylight.groundTags = new Uint8Array(map.dayTags)
  daylight.streetUvs = map.streetUvs
  daylight.heights = new Float32Array(landmarks.dayTags)
  return [base,towers,streetLightPools(map.lamps)]
}

// The small, tileable curtain-wall pattern is generated from mullions,
// spandrels and lit panes. Mipmaps prefilter it when the camera pulls back.
function proceduralMap(size: number, sample: (x:number,y:number)=>number[]) {
  const data = new Uint8ClampedArray(size*size*4)
  for (let j=0; j<size; j++) {
    for (let i=0; i<size; i++) data.set(sample(i,j),(j*size+i)*4)
  }
  const texture = new THREE.DataTexture(new Uint8Array(data.buffer),size,size,THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = true
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}
function streetLightPools(lamps:XYZ[]) {
  const positions:number[] = [], uv:number[] = [], indices:number[] = []
  for (const [x,y,z] of lamps) {
    const start = positions.length/3
    const r = .38
    positions.push(x-r,y,z-r, x-r,y,z+r, x+r,y,z+r, x+r,y,z-r)
    uv.push(0,0,0,1,1,1,1,0)
    indices.push(start,start+1,start+2,start+2,start+3,start)
  }
  const map = proceduralMap(64,(u,v)=>{
    const r = Math.hypot(u-31.5,v-31.5)/32
    return [47,174,252,106*Math.max(0,1-r)**2]
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  }))
  mesh.name = '岸边与道路 · 灯光'
  return mesh
}

function wallTexture() {
  const map = proceduralMap(256,(x,y)=>{
    if (x>=224 || y>=224) return [255,255,255,255]
    const row = Math.floor(y/14), col = Math.floor(x/28)
    const cell = (31*row + 17*col + 9*col*row +row*row)%37
    const u = x%28, v = y%14
    const reflection = 211+cell*.55 + Math.sin(x*.062)*11
    if (v<2) return [97,136,173,255]
    if (u<2) return [141,170,212,255]
    if (v===13 || cell<7) return [221,255,255,255]
    if (u===2 || u===27) return [198,235,249,255]
    return [reflection-14,reflection+10,reflection+25,255]
  })
  map.name = '幕墙 · 分格玻璃与层间梁'
  return map
}

// A single mesh for soft contact shadows. Each footprint uses local UVs so
// the falloff follows its own corners, including the hand-surveyed towers.
class Foundations {
  readonly roofs: XYZ[][] = []
  private positions: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  add(corners:XYZ[], height:number) {
    this.roofs.push(corners.map(([x,,z])=>[x,height,z]))
    const start = this.positions.length/3
    const [cx,cz] = corners.reduce(([x,z],p)=>[x+p[0]/4,z+p[2]/4],[0,0])
    const spread = 1.54 + Math.min(.48,height*.24)
    for (const [x,,z] of corners) {
      this.positions.push(cx+(x-cx)*spread+height*.051,.022,cz+(z-cz)*spread-height*.034)
    }
    this.uv.push(0,0,0,1,1,1,1,0)
    this.indices.push(start,start+1,start+2,start+2,start+3,start)
  }

  mesh() {
    const map = proceduralMap(64,(x,y)=>{
      const r = (Math.abs(x-31.5)**5 + Math.abs(y-31.5)**5)**.2
      const alpha = 1-THREE.MathUtils.smoothstep(r,14,31)
      return [1,10,26,alpha*185]
    })
    map.name = '接地阴影衰减'
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    geometry.setIndex(this.indices)
    const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    }))
    mesh.name = '楼群 · 接地阴影'
    mesh.material.forceSinglePass = true
    return mesh
  }
}

// Bake the roof, parapet and wall reflections into one unit-height prism.
// High rises get additional raised roof details and bands of lit windows.
function buildingGeometry(tower: boolean, midrise:boolean) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [], uv: number[] = []
  const quad = (a: XYZ,b: XYZ,c: XYZ,d: XYZ,bottom: number,top = bottom,face = -1) => {
    const start = positions.length/3
    positions.push(...a, ...b, ...c, ...d)
    if (face<0) {
      uv.push(.97,.97,.97,.97,.97,.97,.97,.97)
    } else {
      const left = (face%2)*.105, low = Math.floor(face/2)*.107
      const right = left + (tower ? .75 : .43)
      const high = low + (tower ? .75 : midrise ? .435 : .162)
      uv.push(left,low,right,low,right,high,left,high)
    }
    for (const k of [bottom,bottom,top,top]) {
      colors.push(k**1.54,k**1.2,k**.91)
    }
    indices.push(start,start+1,start+2,start+2,start+3,start)
  }
  const box = (r: number, y0: number, y1: number, light: number) => {
    const corners = [[-r,-r],[-r,r],[r,r],[r,-r]]
    const bottom: XYZ[] = corners.map(([x,z])=>[x,y0,z])
    const top: XYZ[] = corners.map(([x,z])=>[x,y1,z])
    for (let i=0; i<4; i++) {
      const next = (i+1)%4
      const intensity = [.58,.615,.212,.32][i]*light
      quad(bottom[i],bottom[next],top[next],top[i],intensity*(tower ? .38 : .55),intensity,!y0?i:-1)
      if (!y0) {
        const at = (t:number,y:number,dilation = 1.003): XYZ => [
          (corners[i][0]*(1-t)+corners[next][0]*t)*dilation, y,
          (corners[i][1]*(1-t)+corners[next][1]*t)*dilation,
        ]
        const l = tower ? .058:.069
        quad(at(0,0),at(l,0),at(l,1),at(0,1),.4,1.28)
        if (tower) {
          quad(at(.46,0),at(.52,0),at(.52,1),at(.46,1),.15,.38)
          for(let j=1;j<=3;j++) {
            const y = j/4
            quad(at(.085,y),at(.915,y),at(.915,y+.015),at(.085,y+.015),intensity*.58)
          }
        }
      }
    }
    quad(top[0],top[1],top[2],top[3],light)
    if (!y0) quad(bottom[0],bottom[3],bottom[2],bottom[1],.15)
  }
  box(.5,0,1,1)
  if (tower) {
    box(.521,.969,1.005,1.26)
    box(.384,1.005,1.015,.7)
    box(.215,1.015,1.041,1.06)
    box(.551,.02,.105,.7)
  } else if (midrise) {
    box(.411,1,1.037,.56)
    box(.175,1.037,1.085,.84)
  } else {
    box(.405,1,1.012,.51)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  return geo
}

// Standard records contain roof centre (u,v), footprint (w,d), elevation and luminosity.
// The individually surveyed eight-value records are batched with the city map.
function buildings(tier:number, map:THREE.Texture, shadows:Foundations) {
  const rows = blocks.filter(entry => entry.length===6 && (entry[4]>=12 ? 2 : entry[4]>=5 ? 1 : 0)===tier)
  const group = new THREE.InstancedMesh(
    buildingGeometry(tier===2,tier===1),
    new THREE.MeshBasicMaterial({vertexColors: true, map}), rows.length,
  )
  group.name = ['沿街建筑群','中层住宅 · 设备平台','高层 · 玻璃幕墙'][tier]
  const matrix = new THREE.Matrix4(), size = new THREE.Vector3()
  rows.forEach(([u,v,w,d,h,brightness],i)=>{
    const [x,,z] = project(u,v,h)
    const k = unit * (1 - (z * cos / unit + h*sin)/focal)
    matrix.makeRotationY((v > 440 && u > 1150) ? .47 : .56)
    matrix.scale(size.set(w*k*.89, h*unit+.007, d*k*1.01))
    matrix.setPosition(x,-.002,z)
    group.setMatrixAt(i,matrix)
    const m = matrix.elements
    const footprint = (a:number,b:number):XYZ=>[x+.5*(a*m[0]+b*m[8]),0,z+.5*(a*m[2]+b*m[10])]
    shadows.add([footprint(-1,-1),footprint(-1,1),footprint(1,1),footprint(1,-1)],h*unit)
    const l = brightness * (1.05 + .10*pool(u,v)*THREE.MathUtils.smoothstep(340-v,0,162))
    group.setColorAt(i, rgb(Math.max(l*.53,l-36), l*1.046, Math.min(l*1.51,l+52)))
  })
  return group
}

// Project the reconstructed city along the sun rays onto a horizontal
// receiver plane. The highest intersection along a ray is the occluder. The city
// does not move so this only needs to be calculated on first use.
function sunlight(roofs:XYZ[][], trees:XYZ[],vehicles?:Vehicle[]) {
  const detail=!!vehicles
  const size=detail?2048:3072
  const width=detail?32:226
  const field = new Uint8Array(size*size)
  const point = (x:number,h:number,z:number):XYZ=>[
    ((x+1.41*h)/width+.50)*size,
    ((z+3.81*h)/width+(detail?.39:.55))*size,
    h*31.875,
  ]
  function face([ax,ay,az]:XYZ,[bx,by,bz]:XYZ,[cx,cy,cz]:XYZ) {
    const i0 = Math.max(0,Math.floor(Math.min(ax,bx,cx)))
    const j0 = Math.max(0,Math.floor(Math.min(ay,by,cy)))
    const i1 = Math.min(size,Math.ceil(Math.max(ax,bx,cx)))
    const j1 = Math.min(size,Math.ceil(Math.max(ay,by,cy)))
    const det = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if (Math.abs(det)<.0001) return
    for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) {
      const u = ((by-cy)*(i+.5-cx)+(cx-bx)*(j+.5-cy))/det
      const v = ((cy-ay)*(i+.5-cx)+(ax-cx)*(j+.5-cy))/det
      if (u>=0 && v>=0 && u+v<=1) {
        const index = j*size+i
        field[index] = Math.max(field[index],Math.round(az*u+bz*v+cz*(1-u-v)))
      }
    }
  }
  for (const corners of roofs) {
    if(detail) {
      const [x,y,z]=corners[0]
      if(x>19||z>24||x+1.41*y< -19||z+3.81*y< -17)continue
    }
    const high = corners.map(p=>point(...p))
    const base = corners.map(([x,,z])=>point(x,0,z))
    face(high[0],high[1],high[2])
    face(high[2],high[3],high[0])
    for(let i=0;i<4;i++) {
      const j = (i+1)%4
      face(base[i],high[i],high[j])
      face(base[i],base[j],high[j])
    }
  }
  for (const [x,y,z] of trees) {
    const r = y*.41
    const a=point(x-r,y*.75,z),b=point(x+r,y*.75,z)
    const c=point(x,y*.75,z-r),d=point(x,y*.75,z+r)
    const t=point(x,y,z)
    face(a,b,c)
    face(a,b,d)
    face(b,c,t)
    face(b,d,t)
  }
  // The near cascade also resolves the windscreen, roof and bonnet.
  if(vehicles) for(const {centre:[x,y,z],front:[a,,b]} of vehicles) {
    const dx=a-x,dz=b-z
    const at=(u:number,v:number,h:number)=>point(x+u*dz+v*dx,y+h,z-u*dx+v*dz)
    const profile=[[-.112,.03],[-.054,.071],[.037,.071],[.112,.026]]
    for(let i=1;i<profile.length;i++) {
      const [u,h]=profile[i-1],[v,g]=profile[i]
      const p=at(-.045,u,h),q=at(.045,u,h),r=at(.045,v,g),s=at(-.045,v,g)
      face(p,q,r)
      face(p,r,s)
    }
  }
  const map = new THREE.DataTexture(field,size,size,THREE.RedFormat)
  map.name = detail?'近景日照深度':'建筑日照深度'
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// A cluster stores the crown's density and diffuse transmission. Paint each
// twig into a small mipmapped texture once; sloping branch fans at different
// heights supply the volume when viewed from above or from street level.
function canopyMask() {
  const size=192
  const pixels=new Uint8Array(size*size*2)
  let state=713
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  function leaf(x:number,y:number,r:number,luma:number,slant:number) {
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++) {
      const u=(i-x)/r,v=(j-y)/r
      if(i<0||j<0||i>=size||j>=size||u*u+v*v+.94*(u+slant*v)**2>1)continue
      const offset=(j*size+i)*2
      pixels[offset]=Math.round(255*Math.min(1,luma*(1+.166*v)))
      pixels[offset+1]=255
    }
  }
  for(let k=0;k<158;k++) {
    const a=k*2.39996,d=Math.sqrt(random())
    const x=96+Math.cos(a)*d*74,y=96+Math.sin(a)*d*69
    const tone=.44+.21*(1-d)+.22*random()+.104*Math.sin(a)
    for(let j=0;j<41;j++) {
      const r=18*Math.sqrt(random()),b=random()*2*Math.PI
      leaf(x+r*Math.cos(b),y+r*Math.sin(b),1.27+2.57*random(),
        tone*(.56+.31*random()+.26*j/41),random()-.5)
    }
  }
  const texture=new THREE.DataTexture(pixels,size,size,THREE.RGFormat)
  texture.name='林冠 · 细枝与叶簇'
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

const citySunVertex = `
  varying vec3 point;
  varying vec2 tile;
  varying float code;
  varying float tenant;
  varying vec3 paint;
  #ifdef BUILDINGS
    varying vec3 outward;
  #endif
  #if !defined(USE_INSTANCING) || !defined(BUILDINGS)
    attribute float dayTag;
  #endif
  void main() {
    vec4 location = vec4(position,1.);
    tile = uv;
    paint = vec3(0.);
    #ifdef USE_INSTANCING
      location = instanceMatrix*location;
      #ifndef BUILDINGS
      code = dayTag;
      paint = instanceColor;
      #else
      code = length(instanceMatrix[1].xyz);
      #endif
      tenant = fract(sin(dot(instanceMatrix[3].xz,vec2(12.719,78.232)))*243.37);
    #else
      code = dayTag;
      tenant = fract(dayTag*23.84);
    #endif
    #ifdef BUILDINGS
      #ifdef USE_INSTANCING
      outward=normalize(mat3(instanceMatrix)*normal);
      #else
      outward=normal;
      #endif
    #endif
    point = (modelMatrix*location).xyz;
    gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
  }
`

const citySunFragment = `
  ${pbrCode}
  varying vec3 point;
  varying vec2 tile;
  varying float code;
  varying float tenant;
  varying vec3 paint;
  #ifdef BUILDINGS
    varying vec3 outward;
  #endif
  uniform sampler2D solar, fineSolar, urban, leaves, sprays;
  uniform vec3 primary, secondary;
  const vec3 sun = normalize(vec3(-1.41,1.,-3.81));
  float hash(vec2 p) {
    vec3 m = fract(p.xyx*vec3(.10811,.10317,.09731));
    m += dot(m,m.yzx+17.31);
    return fract((m.x+m.y)*m.z);
  }
  float grain(vec2 p) {
    vec2 a=floor(p), t=fract(p);
    t=t*t*(3.-2.*t);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),t.x),
      mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),t.x),t.y);
  }
  float shaded(vec2 uv,float y) {
    return smoothstep(.013,.11,texture2D(solar,uv).r*8.-y);
  }
  float closeShadow(vec2 uv,float y) {
    return smoothstep(.017,.098,texture2D(fineSolar,uv).r*8.-y);
  }
  float sunshine(vec3 p) {
    vec2 closeUv=(p.xz+p.y*vec2(1.41,3.81))/32.+vec2(.5,.39);
    if(min(closeUv.x,closeUv.y)>.012 && max(closeUv.x,closeUv.y)<.988) {
      vec2 dx=vec2(.78,.31)/2048.,dy=vec2(-dx.y,dx.x);
      float blocked=closeShadow(closeUv,p.y)*4.;
      blocked+=2.*(closeShadow(closeUv+dx,p.y)+closeShadow(closeUv-dx,p.y)
                  +closeShadow(closeUv+dy,p.y)+closeShadow(closeUv-dy,p.y));
      blocked+=closeShadow(closeUv+dx+dy,p.y)+closeShadow(closeUv+dx-dy,p.y)
             +closeShadow(closeUv-dx-dy,p.y)+closeShadow(closeUv-dx+dy,p.y);
      return 1.-blocked*.0625;
    }
    vec2 q=(p.xz+p.y*vec2(1.41,3.81))/226.+vec2(.5,.55);
    if (min(q.x,q.y)<0. || max(q.x,q.y)>1.) return 1.;
    vec2 r=vec2(.000208,.000121);
    return 1.-.25*(shaded(q+r,p.y)+shaded(q-r,p.y)+
      shaded(q+vec2(-r.y,r.x),p.y)+shaded(q+vec2(r.y,-r.x),p.y));
  }
  // All palette swatches here are sRGB. The final lighting buffer is linear.
  vec3 tint(vec3 c) {return pow(max(c,vec3(.0001)),vec3(2.2));}
  // Low-angle light and a cooler sky illuminate different sides of the city.
  vec3 sky(vec3 d) {
    float h = clamp(abs(d.y),0.,1.);
    float alignment = max(0.,dot(normalize(d.xz),normalize(sun.xz)));
    float aureole = pow(alignment,8.0);
    vec3 horizon = mix(vec3(.52,.59,.69),vec3(1.04,.608,.317),aureole);
    vec3 air = mix(horizon,vec3(.137,.245,.394),smoothstep(0.,.88,h));
    air+=vec3(1.4,.74,.221)*pow(max(dot(d,sun),0.),33.);
    return air;
  }
  float cloud(vec2 p) {
    vec2 wind = vec2(p.x*.027-p.y*.019,p.x*.011+p.y*.018);
    return smoothstep(.12,.76,grain(wind)*.75+grain(wind*2.37)*.25);
  }
  vec3 light(vec3 albedo,vec3 n,float lit) {
    float up=clamp(n.y,0.,1.);
    float direct=max(dot(n,sun),0.);
    float bounce = max(-n.x+.31*n.y,0.);
    vec3 skylight=mix(vec3(.083,.141,.226),vec3(.171,.212,.279),up);
    vec3 sunbeam=vec3(3.82,1.517,.53)*lit*direct;
    vec3 indirect=vec3(.11,.044,.015)*bounce;
    return tint(albedo)*(skylight+sunbeam+indirect);
  }
  ${materials}
  ${curtainWall}
  ${paintShader}
  ${leafShader}
  vec3 building(vec3 eye,vec3 n,float lit) {
    float high=smoothstep(.36,1.98,code);
    float y=clamp(point.y/max(.05,code),0.,1.);
    float seed=tenant;
    float process=grain(point.xz*2.);
    vec3 concrete=mix(vec3(.485,.482,.452),vec3(.793,.747,.674),seed);
    vec3 ray=reflect(-eye,n);
    vec3 result;
    if (n.y>.67) {
      vec3 roof=mix(vec3(.46,.462,.479),vec3(.806,.767,.72),seed);
      roof=mix(roof,concrete,.48*high);
      float cap=smoothstep(1.016,1.042,point.y/max(code,.04));
      roof=mix(roof,vec3(.363,.394,.412),cap);
      float vents=grain(point.xz*12.);
      if(tile.y>2.) {
        vec2 q=abs(vec2(tile.x/.74,tile.y-3.)-.5);
        roof*=mix(.91,1.16,smoothstep(.388,.486,max(q.x,q.y)));
        if(q.x<.19 && q.y<.23) roof*=.71;
      }
      result=cityWall(roof,n,eye,lit,point.xz,.11)*(.84+.22*vents+.14*process);
      result+=lit*pow(max(0.,dot(ray,sun)),7.)*vec3(.197,.084,.033)*seed*seed;
      // Bitumen panels with sealed seams and mineral run-off.
      vec2 t=mat2(.848,.531,-.531,.848)*point.xz*vec2(3.9,6.3);
      vec2 width=fwidth(t);
      vec2 seam=abs(fract(t+.5)-.5);
      vec2 joint=smoothstep(.018-.45*width,.018+.45*width,seam);
      float close=1.-smoothstep(.22,.48,max(width.x,width.y));
      result*=1.+close*(.123*(hash(floor(t))-.5)-.33*(1.-joint.x*joint.y));
    } else if(tile.x<.9) {
      result=facade(eye,n,lit,seed,y,high,concrete);
    } else {
      vec3 metal=mix(concrete,vec3(.317,.343,.36),1.-step(.11,y));
      result=cityWall(metal,n,eye,lit,wallUv(point,n),high*.67);
      if(y>.95 && seed<.26 && high>.5) result+=secondary*.092;
      if(y>.96 && high>.63) result+=vec3(.135,.063,.022)*lit;
    }
    if(tile.x>1.39) return vec3(2.46,.062,.024);
    if(tile.x>1.23) result+=mix(vec3(.328,.163,.052),primary,.093)*(1.-abs(n.y));
    return result*(.54+.46*smoothstep(.0,.28,y));
  }
  vec3 ground(vec3 eye,vec3 n,float lit) {
    vec2 p = point.xz;
    float smoothNoise = grain(p*.31);
    float broken = grain(p*2.6);
    float details = grain(p*15.5);
    float variation = .785+smoothNoise*.204+broken*.116+details*.08;
    vec3 base;
    if (code<1.5) {
      vec2 plots = mat2(.847,.531,-.531,.847)*p/vec2(4.6,4.2);
      float id=hash(floor(plots+.5));
      float built=texture2D(urban,p/226.+vec2(.5,.55)).r;
      float forest=grain(p*.062)*.65+smoothNoise*.35;
      vec3 dry=mix(vec3(.216,.27,.23),vec3(.429,.444,.329),forest);
      vec3 wet=mix(vec3(.119,.217,.178),vec3(.319,.369,.263),broken);
      base=mix(wet,dry,smoothstep(.02,.70,forest));
      base*=.91+grain(p*.15)*.13;
      vec3 cement=mix(vec3(.246,.265,.259),vec3(.426,.402,.369),id);
      base=mix(base,cement,smoothstep(.38,.78,built));
      if(built>.822) base=mix(base,vec3(.454,.453,.45),.40);
      base*=variation;
      // Staggered plaza paving immediately outside each occupied footprint.
      vec2 paver=mat2(.848,.531,-.531,.848)*p*vec2(8.6,12.);
      vec2 pixel=fwidth(paver);
      paver.x+=mod(floor(paver.y),2.)*.5;
      vec2 joint=abs(fract(paver+.5)-.5);
      vec2 edge=smoothstep(.021-.4*pixel,.021+.4*pixel,joint);
      float plaza=smoothstep(.48,.93,built)*(1.-smoothstep(.23,.54,max(pixel.x,pixel.y)));
      base*=1.+plaza*(.132*(hash(floor(paver))-.5)-.23*(1.-edge.x*edge.y));
      return urbanGarden(eye,n,lit,built,base);
    } else if (code<2.5) {
      base=mix(vec3(.139,.254,.222),vec3(.397,.437,.254),smoothNoise)*variation;
      return urbanGarden(eye,n,lit,.0,base);
    } else if (code<3.5) {
      float wave=grain(p*vec2(3.,14.))-.5;
      float close=1.-smoothstep(.015,.07,length(fwidth(p)));
      float wind=grain(vec2(p.x*16.+p.y*9.,p.y*73.+3.*wave))-.5;
      float ripple = wave + .84*close*wind;
      vec3 waterNormal = normalize(vec3((broken-.5)*.081+wind*.049*close,1.,ripple*.134));
      float reflection = pow(1.-abs(dot(eye,waterNormal)),3.);
      vec3 ray=reflect(-eye,waterNormal);
      float sunlit = pow(max(dot(ray,sun),0.),120.)*.93+pow(max(dot(ray,sun),0.),37.)*.32;
      vec3 water=mix(vec3(.056,.205,.268),vec3(.094,.313,.356),smoothNoise);
      // Compress reflected solar radiance on narrow waterways. The direct
      // sun should scintillate on wavelets, not turn a whole canal white.
      vec3 reflected=mix(tint(sky(ray)),cityReflection(ray,.177),nearSurface()*.48);
      float vista=smoothstep(82.,208.,distance(cameraPosition,point));
      reflected/=1.+mix(3.8,.54,vista)*max(reflected.r,max(reflected.g,reflected.b));
      vec3 surface=mix(light(water,waterNormal,lit),reflected,.13+.49*reflection);
      float tower=0.;
      for (int j=1; j<=9; j++) {
        float stepDist=.37*float(j);
        vec3 probe=point+stepDist*ray;
        float h=8.*texture2D(urban,probe.xz/226.+vec2(.50,.55)).g;
        tower=max(tower,smoothstep(probe.y,probe.y+.37,h));
      }
      surface=mix(surface,tint(vec3(.376,.465,.522)),tower*.62);
      float glint=.065*pow(max(0.,dot(ray,sun)),26.)*smoothstep(.18,.47,wind)*close;
      return surface*(.89+.14*broken+.151*ripple)*(.67+.33*lit)+vec3(1.,.76,.52)*glint
        +sunlit*lit*vec3(.082,.045,.021)*(.61+.66*wind+1.74*vista);
    } else if (code<4.5 || abs(code-28.)<.4) {
      base=vec3(.22,.231,.242)*(.907+.127*details);
      float wear = grain(p*vec2(11.,17.))-.5;
      float grit = grain(p*vec2(139.,101.))-.5;
      base*=1.+.13*wear+.32*grit*(1.-smoothstep(.008,.024,length(fwidth(p))));
      vec3 r=reflect(-eye,n);
      vec2 uv=tile*2.-1.;
      float beam=code>27.5?max(.0,exp(-dot(uv,uv)*4.)-.018):.0;
      vec3 original=light(base,n,lit)+.012*tint(sky(r))*(.76+.29*wear);
      return roadFinish(eye,n,lit,original,false,false)+vec3(.046,.023,.011)*beam;
    } else if (code<5.5) {
      base=vec3(.425,.436,.446)*(.87+.15*details);
      return cityWall(base,n,eye,lit,wallUv(point,n),.0);
    } else if (code<6.5) {
      base=vec3(.709,.687,.604);
      return roadFinish(eye,n,lit,light(base,n,lit),true,false);

    } else if (code<9.5) {
      base=vec3(.438,.45,.457);
    } else if (code<10.5) {
      base=vec3(.36,.454,.38)*variation;
      return urbanGarden(eye,n,lit,.07,base);
    } else if(code<11.5) {
      base=vec3(.922,.706,.274);
      return roadFinish(eye,n,lit,light(base,n,lit),true,true);
    } else if(code<12.5) {
      base=vec3(.431,.32,.266)*(.87+.21*smoothNoise);
    } else if(code<13.5) {
      return cityWall(vec3(.346,.374,.377),n,eye,lit,wallUv(point,n),.0);
    } else if(code<14.5) {
      base=vec3(.423,.438,.457);
    } else if(code<15.5) {
      base=vec3(.104,.144,.201);
    } else if(code<16.5) {
      base=vec3(.715,.723,.73);
    } else if(code<17.5) {
      base=mix(vec3(.411),sqrt(primary),.27);
    } else if(code>19.5) {
      if(code<20.5) {
        vec3 reflection=reflect(-eye,n);
        return cityWall(vec3(.58,.591,.602),n,eye,lit,wallUv(point,n),2.)+cityReflection(reflection,.324)*.056;
      }
      if(code<21.5) {
        float f=point.y*127.;
        float louvre=.95+.33*cos(f*6.283)*(1.-smoothstep(.12,.62,fwidth(f)));
        return cityWall(vec3(.263,.286,.323)*louvre,n,eye,lit,wallUv(point,n),1.);
      }
      if(code<22.5) return light(vec3(.123,.145,.173),n,lit);
      if(code<23.5) return light(vec3(.071,.074,.08),n,lit);
      if(code<24.5) return vec3(4.7,.05,.003);
      if(code<25.5) return vec3(.02,2.94,.71);
      if(code<26.5) return vec3(3.31,2.66,1.55);
      if(code>33.5)return twigLight(eye,lit);
      if(code>32.5) {
        vec3 foliage=mix(vec3(.188,.293,.141),vec3(.369,.391,.212),smoothNoise);
        float leaves=grain(point.xz*71.+point.y*39.);
        return light(foliage,n,lit)*(.54+.5*broken+.65*leaves);
      }
      if(code>31.5) {
        vec3 gloss=tint(sky(reflect(-eye,n)));
        vec3 paint=vec3(.276,.31,.364);
        return light(paint,n,lit)+.053*gloss/(1.+gloss);
      }
      if(code>29.5) return barkFinish(eye,n,lit);
      if(code>28.5) {
        vec2 cluster=texture2D(leaves,tile).rg;
        if(cluster.g<.46)discard;
        float textureLight=cluster.r/max(cluster.g,.001);
        float top=.46*tile.y+.37*smoothNoise+.17*broken;
        vec3 leaf=mix(vec3(.105,.207,.182),vec3(.47,.52,.253),smoothstep(.34,.83,top));
        vec3 normal=normalize(vec3((tile.x-.5)*1.18,.14+tile.y,(tile.y-.57)*1.08+(.51-textureLight)*1.78));
        float transmitted=.047*pow(max(0.,dot(-eye,sun)),3.)*lit;
        return light(leaf,normal,lit)*(.163+2.05*textureLight*textureLight)
          +vec3(.82,.63,.13)*transmitted*textureLight;
      }
      return light(vec3(.132,.206,.279),n,lit)+.11*tint(sky(reflect(-eye,n)));
    } else {
      base=mix(vec3(.138,.229,.249),vec3(.254,.303,.267),grain(p*.025))*(.92+.18*smoothNoise);
    }
    if(code==9. || code==14.)return cityWall(base,n,eye,lit,wallUv(point,n),1.);
    return light(base,n,lit);
  }
  void main() {
    vec3 eye=normalize(cameraPosition-point);
    #ifndef BUILDINGS
    // The survey's baked leaf cones and lake sparkle decals belong to the
    // hologram. Their day replacements are generated in world space below.
    if(abs(code-31.)<.3 || (code>6.55&&code<8.45))discard;
    if(abs(code-3.)<.4&&point.y>.077&&point.y<.089)discard;
    if(abs(code-2.)<.4&&point.y>.069)discard;
    if(abs(code-19.)<.4) {
      vec3 d=-eye;
      float glare=pow(max(dot(d,sun),0.),44.);
      vec3 haze=sky(d);
      haze+=glare*vec3(.56,.235,.085);
      gl_FragColor=vec4(tint(haze),1.);
      #include <colorspace_fragment>
      return;
    }
    #endif
    vec3 n = normalize(cross(dFdx(point),dFdy(point)));
    float lit = sunshine(point+.015*n)*(.60+.56*cloud(point.xz));
    #ifdef BUILDINGS
      // Preserve the direction of flat panels across both triangles. Reusing
      // mesh normals avoids differentiating an already differentiated vector
      // when antialiasing the narrow mullions at grazing angles.
      if(dot(outward,outward)>.01)n=normalize(outward)*sign(dot(outward,n));
      vec3 rgb=building(eye,n,lit);
    #else
      vec3 rgb=code>39.5 ? vehicle(eye,n,lit) : ground(eye,n,lit);
    #endif
    // The atmosphere grows warmer and more opaque towards the sunset.
    float east = max(0.,dot(-normalize(eye.xz),normalize(sun.xz)));
    float distanceAlongView = dot(-normalize(eye.xz),point.xz);
    float back = smoothstep(-56.,116.,distanceAlongView);
    float veil = .036+.66*back*back;
    float smallClouds = grain(point.xz*.067+grain(point.xz*.015));
    float rays = grain(vec2((point.x*.913-point.z*.411)*.185,.5));
    veil*=.84+.215*smallClouds+.143*rays;
    veil*=smoothstep(22.,261.,distance(cameraPosition,point));
    float beyond=smoothstep(86.,480.,length(point.xz));
    veil=mix(veil,1.,beyond);
    vec3 blue = vec3(.068,.127,.218);
    vec3 orange=vec3(.902,.439,.218);
    float gold=pow(east,17.)*back;
    vec3 haze = mix(blue,orange,clamp(gold*1.7,0.,1.));
    rgb=mix(rgb,haze,clamp(veil,0.,.985));
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
  }
`

// Full colour scene details. Their geometry is separate from the night model,
// so they do not change the reference silhouette or the offline GLB.
type Vehicle = {centre:XYZ,front:XYZ}
class CityDetails {
  private points:number[]=[]
  private surfaces:number[]=[]
  private indices:number[]=[]
  readonly trees:XYZ[]=[]
  private mappedQuads:number[]=[]
  private avenueTrees:Broadleaf[]=[]
  private plantable?:(x:number,z:number)=>boolean

  private polygon(kind:Surface, vertices:XYZ[]) {
    const start=this.points.length/3
    if(kind===Surface.Pool) this.mappedQuads.push(start)
    for (const v of vertices) {
      this.points.push(...v)
      this.surfaces.push(kind)
    }
    for(let j=1;j<vertices.length-1;j++) this.indices.push(start,start+j,start+j+1)
  }

  private rim(kind:Surface,bottom:XYZ[],top:XYZ[]) {
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      this.polygon(kind,[bottom[i],bottom[j],top[j],top[i]])
    }
  }

  private crown(x:number,y:number,z:number,r:number,seed:number) {
    // Ignore any patch where the trunk would enter a carriageway or canal.
    if(!this.plantable?.(x,z))return
    const radius=r*(.94+.19*Math.cos(seed*4.72))
    const cy=Math.max(y,radius+.12)
    if(Math.hypot(x,z)<14) {
      this.avenueTrees.push({x,y:cy,z,r:radius,seed})
      this.trees.push([x,cy+radius,z])
      return
    }
    const trunk=.054*radius
    const foot=(u:number,v:number,h:number):XYZ=>[x+u,h,z+v]
    for(const side of [-1,1]) {
      this.polygon(Surface.Bark,[foot(-trunk,side*trunk,.025),foot(trunk,-side*trunk,.025),
        foot(trunk*.48,-side*trunk*.48,cy),foot(-trunk*.48,side*trunk*.48,cy)])
      const dx=radius*.5*Math.cos(seed),dz=radius*.5*Math.sin(seed)
      this.polygon(Surface.Bark,[foot(-trunk,0,cy*.47),foot(trunk,0,cy*.47),
        foot(dx*side+trunk*.33,dz*side,cy),foot(dx*side-trunk*.33,dz*side,cy)])
    }
    for(let k=0;k<9;k++) {
      const spin=seed+2.39996*k
      const u=Math.cos(spin),v=Math.sin(spin)
      const slope=k<5?-.34+.32*Math.sin(k*2+seed):k===8?1.41:-1.1
      const dx=u*radius*(k===8?0:.49),dz=v*radius*(k===8?0:.49)
      const length=radius*(k<5?.914:.801)
      const rise=radius*(k<5?.02+.28*Math.sin(spin):k===8?.81:.46)
      const at=(i:number,j:number):XYZ=>[
        x+dx+length*(i*v+j*u*Math.sin(slope)),cy+rise+length*j*Math.cos(slope),
        z+dz+length*(-i*u+j*v*Math.sin(slope)),
      ]
      this.mappedQuads.push(this.surfaces.length)
      this.polygon(Surface.Leaves,[at(-1,-1),at(-1,1),at(1,1),at(1,-1)])
    }
    this.trees.push([x,cy+radius,z])
  }

  // All dimensions are in model units. Work in the measured footprint,
  // including the shear retained in the individually surveyed buildings.
  private local(at:(x:number,z:number,y:number)=>XYZ) {
    const rect=(x:number,z:number,w:number,d:number,y:number):XYZ[]=>[
      at(x-w*.5,z-d*.5,y),at(x-w*.5,z+d*.5,y),at(x+w*.5,z+d*.5,y),at(x+w*.5,z-d*.5,y),
    ]
    const box=(x:number,z:number,w:number,d:number,y:number,h:number,body:Surface,cap=body)=>{
      const upper=rect(x,z,w,d,y+h)
      this.rim(body,rect(x,z,w,d,y),upper)
      this.polygon(cap,upper)
    }
    const plate=(x:number,z:number,w:number,d:number,y:number,kind:Surface)=>
      this.polygon(kind,rect(x,z,w,d,y))
    const disc=(x:number,z:number,r:number,y:number,kind:Surface)=>{
      this.polygon(kind,Array.from({length:10},(_,j)=>at(x+r*Math.sin(j*Math.PI*.2),z+r*Math.cos(j*Math.PI*.2),y)))
    }
    return {box,plate,disc,rect}
  }

  private architecture(corners:XYZ[],seed:number,landmark:boolean,stepped=false,infill=false) {
    const [a,b,c,d]=corners
    const w=Math.hypot(a[0]-d[0],a[2]-d[2]), l=Math.hypot(a[0]-b[0],a[2]-b[2])
    const h=a[1], high=h>=1.2
    const short=Math.min(w,l)
    if(short<.23)return
    const at=(u:number,v:number,y:number):XYZ=>{
      const k=u/w+.5,t=v/l+.5
      return [
        (1-k)*((1-t)*a[0]+t*b[0])+k*((1-t)*d[0]+t*c[0]),y,
        (1-k)*((1-t)*a[2]+t*b[2])+k*((1-t)*d[2]+t*c[2]),
      ]
    }
    const {box,plate,disc}=this.local(at)
    const skin=seed>.5?Surface.Zinc:Surface.Paving
    const main=landmark?h+.018:infill?h:h*1.037+.006
    const deck=high && !landmark && !infill ? h*1.015+.007 : main
    const service=landmark?h+(h>1.88?.093:.061):infill?h:h*(high?1.041:1.085)+.006
    const r=stepped?.345:.494, lip=stepped?h*.944:landmark?h:infill?h:h*(high?1.005:1)+.006
    const q=.303
    const roof=stepped?lip:deck
    const height=short*.048
    const offset=stepped?.003:.008
    for(const sign of [-1,1]) {
      box(sign*w*r,0,.018,l*(r*2+offset),lip-.017,height+.014,skin,Surface.Alloy)
      box(0,sign*l*r,w*(r*2-.01),.018,lip-.017,height+.014,skin,Surface.Alloy)
    }
    // Mechanical well, screened chiller racks, exhaust fans and their ducts.
    const step=stepped?.071:Math.min(.133,short*.159)
    const x=w*(stepped?.316:.313)
    const rack=Math.max(1,Math.min(4,Math.floor(.58*l/step)))
    const start=roof-.016
    if(!stepped) {
      const sw=w*(infill?.36:.275),dl=l*(.148+.16*seed)
      box(0,0,sw,dl,infill?deck-.006:Math.min(deck,service-.005),
        (infill?.006:Math.max(service-deck,.005))+.052,Surface.Grille,Surface.Zinc)
      plate(0,0,sw*.87,dl*.85,service+.054,Surface.Paving)
      if(seed>.6&&h>1.56) {
        box(-w*.043,0,.026,.026,service+.039,.113,Surface.Grille)
        box(-w*.043,0,.012,.012,service+.15,.183,Surface.Alloy)
        box(-w*.043,0,.014,.014,service+.33,.017,Surface.Stop)
      }
    }
    for(const sign of [-1,1]) {
      if(stepped&&sign<0)continue
      if(sign===1&&seed<.55&&!stepped) {
        for(let i=-1;i<2;i++) {
          box(x,i*l*.178,step*.94,l*.165,start,.047,Surface.Grille,Surface.Solar)
          plate(x,i*l*.178,step*.9,.006,start+.049,Surface.Alloy)
        }
        continue
      }
      box(sign*x,0,step*.97,rack*step,start,.078,Surface.Grille,Surface.Alloy)
      for(let i=0;i<rack;i++) {
        const z=(i-(rack-1)*.5)*step
        disc(sign*x,z,step*.387,start+.08,Surface.Rubber)
        disc(sign*x,z,step*.114,start+.082,Surface.Zinc)
        plate(sign*x,z,.006,step*.77,start+.084,Surface.Zinc)
        plate(sign*x,z,step*.77,.006,start+.084,Surface.Zinc)
      }
      if(!stepped) {
        for(const z of [-q*l,q*l]) {
          const joint=sign*w*.115
          box(sign*x,z,.023,.082,deck-.02,.057,Surface.Alloy)
          box(sign*w*.215,z,w*.21,.021,deck+.012,.025,Surface.Zinc,Surface.Alloy)
          box(joint,z*.77,.021,.165*l,deck+.012,.025,Surface.Zinc,Surface.Alloy)
        }
      }
    }
    // Recessed double doors and a projecting entrance supported on columns.
    const face=stepped?.516:landmark?.504:.505
    const side=stepped?1:seed<.27?-1:1
    const plinth=landmark?.106:stepped||infill?.032:high?h*.105:.075
    const awning=plinth+.173
    box(0,side*l*face,w*.44,.022,plinth-.024,.195,Surface.Glass)
    box(0,side*(l*face+.066),w*.62,.154,awning,.018,Surface.Grille,Surface.Alloy)
    box(0,side*(l*face+.041),w*.27,.01,awning-.012,.009,Surface.Reflector)
    for(const sign of [-1,1]) {
      box(sign*w*.25,side*(l*face+.121),.015,.015,.018,awning-.018,skin)
      box(sign*w*.11,side*(l*face+.014),.008,.009,plinth,.16,Surface.Alloy)
      if(!stepped) {
        for(const t of [-1,1])box(sign*w*.494,t*l*.494,.026,.026,.041,h-.047,skin)
      }
    }
    box(0,side*(l*face+.08),w*.49,.158,.006,plinth*.5,Surface.Slate,Surface.Paving)
    box(0,side*(l*face+.05),w*.448,.101,plinth*.5,plinth*.5,Surface.Paving)
    box(0,side*(l*face+.014),.009,.008,plinth,.16,Surface.Alloy)
    if(w>.47)for(const sign of [-1,1]) {
      const v=side*(l*face+.096),u=sign*w*.399
      box(u,v,w*.229,.135,.003,.071,Surface.Paving,Surface.Zinc)
      box(u,v,w*.204,.111,.075,.057,Surface.Hedge)
      box(u+w*.027,v,w*.143,.078,.124,.029,Surface.Hedge)
      box(sign*w*.317,v+side*.09,.02,.02,.009,.107,Surface.Grille,Surface.Reflector)
    }
    if(stepped) {
      // The setback roof supports the antenna pedestal and a screened
      // maintenance deck with a low guardrail around its perimeter.
      const deck=h*1.002
      box(0,0,w*.108,l*.101,h*.989,.034+h*.013,Surface.Grille,Surface.Zinc)
      for(const sign of [-1,1]) {
        box(sign*w*.214,0,.009,l*.408,deck+.041,.009,Surface.Alloy)
        box(0,sign*l*.214,w*.437,.009,deck+.041,.009,Surface.Alloy)
        for(let i=-2;i<=2;i++) {
          box(sign*w*.214,l*.105*i,.009,.01,h*.992,.051+h*.01,Surface.Zinc)
          box(w*.105*i,sign*l*.214,.009,.01,h*.992,.051+h*.01,Surface.Zinc)
        }
        const shift=w*sign*.137
        box(shift,0,w*.115,l*.278,h*.988,.056+h*.013,Surface.Grille,Surface.Paving)
        for(const z of [-.068,.068]) {
          disc(shift,l*z,w*.043,h*1.001+.058,Surface.Shadow)
          plate(shift,l*z,w*.084,.007,h*1.001+.059,Surface.Alloy)
        }
        // Thin sun-break fins cast the horizontal shadow band of the
        // mechanical floors without hiding the underside from below.
        for(const level of [.086,.54,.931]) {
          const scale=level<.1?.52:level<.8?.466:.405
          for(let i=0;i<3;i++) {
            const y=h*level+i*.018
            const cap=i===1?Surface.Grille:Surface.Zinc
            box(w*sign*scale,0,w*.035,l*scale*1.4,y,.007,Surface.Grille,cap)
            box(0,l*sign*scale,w*scale*1.4,l*.035,y,.007,Surface.Grille,cap)
            for(const t of [-1,1]) {
              const corner=(x:number,z:number,h:number)=>at(x*w*t,z*l*sign,h)
              const u=scale*.7
              const ring=(h:number)=>[corner(u-.013,scale-.017,h),corner(u+.013,scale+.017,h),
                corner(scale+.017,u+.013,h),corner(scale-.017,u-.013,h)]
              this.rim(Surface.Grille,ring(y),ring(y+.007))
              this.polygon(cap,ring(y+.007))
            }
          }
        }
      }
      for(const side of [-1,1])for(let i=-2;i<=2;i++) {
        const u=i*.123
        for(const [offset,lo,hi] of [[.455,.091,.538],[.395,.558,.93]]) {
          box(w*u,l*side*offset,.012,.011,h*lo,h*(hi-lo),skin)
          box(w*side*offset,l*u,.011,.012,h*lo,h*(hi-lo),skin)
        }
      }
      return
    }
    if(!high || infill) return
    const levels=Math.round(h/.161)
    if(seed>.48) {
      // Alternating balcony slabs, recessed opaque fascia and fine rails.
      for(let j=2;j<levels-1;j+=2) {
        const y=h*j/levels
        const u=w*(j%4===0?.175:-.175)
        const v=side*(l*.5+.034)
        box(u,v,w*.49,.085,y-.013,.016,Surface.Slate,Surface.Paving)
        box(u,v+side*.034,w*.49,.009,y,.047,Surface.Glass,Surface.Alloy)
        for(const t of [-1,1]) box(u+t*w*.239,v,.009,.079,y,.047,Surface.Grille,Surface.Alloy)
      }
    } else {
      for(const t of [-1,1])for(let i=-2;i<=2;i++) {
        box(t*w*.503,l*i*.17,.014,.015,plinth,h*.969-plinth,skin)
      }
    }
  }

  private street({at:a,next:b,half,index,approach,gap,axis}:StreetSection) {
    const {box,plate}=this.local(a)
    for(const sign of [-1,1]) {
      const edge=half+.015
      const rail=sign*(edge+.061)
      const rib=(x:number,y:number,u:number,v:number,kind:Surface)=>
        this.polygon(kind,[a(sign*x,0,y),b(sign*x,0,y),b(sign*u,0,v),a(sign*u,0,v)])
      // Continuous footwalk, cast kerb, expansion plates and double rails.
      rib(half-.008,.014,edge+.072,.014,Surface.Paving)
      rib(edge+.072,.014,edge+.072,-.092,Surface.Grille)
      rib(edge+.072,-.092,half,-.092,Surface.Zinc)
      rib(edge+.064,.083,edge+.064,.074,Surface.Slate)
      rib(edge+.054,.083,edge+.066,.083,Surface.Alloy)
      rib(edge+.061,.05,edge+.061,.045,Surface.Zinc)
      box(rail,0,.011,.011,.011,.074,Surface.Zinc)
      plate(sign*(edge+.03),0,.087,.005,.015,Surface.Shadow)
      if(index%4===0) {
        plate(sign*(half-.028),.124,.032,.084,.017,Surface.Shadow)
        for(let i=-2;i<=2;i++)plate(sign*(half-.028),.124+i*.014,.033,.004,.019,Surface.Zinc)
      }
      if(index%6===0) {
        box(sign*(half-.02),0,.103,.126,-.176,.116,Surface.Paving)
        box(sign*(half-.02),0,.149,.212,-.106,.031,Surface.Zinc)
      }
    }
    if(index%5===0 && gap>1.45 && index%10!==3) {
      const side=index%10===0?1:-1,offset=side*(half+.042)
      box(offset,0,.025,.025,.013,.082,Surface.Grille)
      box(offset,0,.012,.012,.094,.318,Surface.Alloy)
      box(offset-side*.079,0,.17,.011,.402,.012,Surface.Zinc)
      box(offset-side*.176,0,.074,.029,.396,.023,Surface.Slate)
      box(offset-side*.176,0,.063,.024,.391,.006,Surface.Reflector)
      // Warm, irregular pools of light, recessed into the actual asphalt.
      plate(offset-side*.18,0,.249,.289,.002,Surface.Pool)
    }
    if(approach) {
      const pole=(half+.039)*approach
      const head=half*.45*approach
      const z=.11*approach
      box(pole,z,.03,.03,.013,.096,Surface.Zinc)
      box(pole,z,.017,.017,.102,.287,Surface.Alloy)
      box((pole+head)*.5,z,Math.abs(pole-head)+.107,.014,.373,.016,Surface.Zinc)
      box(head,z,.147,.026,.302,.066,Surface.Grille)
      box(head,z-.013*approach,.136,.007,.312,.047,Surface.Zinc)
      for(const side of [-1,1]) {
        box(head+side*.043,z-.017*approach,.007,.009,.308,.065,Surface.Grille)
        box(head+side*.042,z+.036*approach,.041,.042,.352,.004,Surface.Shadow)
      }
      box(head,z,.149,.039,.365,.008,Surface.Alloy)
      for(let i=-1;i<=1;i++) {
        const active=axis%2?i===-1:i===1
        const kind=active?(axis%2?Surface.Stop:Surface.Go):Surface.Grille
        const face=z+.022*approach
        box(head+i*.042,face,.036,.016,.318,.034,Surface.Rubber)
        const lens:XYZ[]=Array.from({length:10},(_,j)=>a(head+i*.042+.012*Math.sin(j*.628319),
          face+.009*approach,.335+.012*Math.cos(j*.628319)))
        this.polygon(kind,lens)
      }
      const x=(half+.034)*-approach
      box(x,z,.012,.012,.014,.204,Surface.Alloy)
      box(x,z,.114,.013,.193,.084,Surface.Theme)
      box(x,z,.093,.015,.228,.012,Surface.Enamel)
    }
  }

  // Pair the two kerb ends in each quadrant and sweep a curved corner
  // between them. Carriageways sit at slightly different survey heights.
  private crossings(streets:StreetSection[]) {
    for(const [u,v] of [[741,402],[865,351],[937,336]]) {
      const hub=project(u,v,1.566)
      const arms=streets.filter(s=>s.cap).map(s=>{
        const end=s.cap>0?s.at:s.next
        const [x,,z]=end(0)
        const gap=Math.hypot(x-hub[0],z-hub[2])
        return {end,s,gap,angle:Math.atan2(z-hub[2],x-hub[0])}
      }).filter(a=>a.gap<1.16).sort((a,b)=>a.angle-b.angle)
      if(arms.length!==4)continue
      for(const [i,{end:a,s:p}] of arms.entries()) {
        const {end:b,s:q}=arms[(i+1)%4]
        const left=-p.cap*p.half,right=q.cap*q.half
        const curve=(t:number,step:number,h:number):XYZ=>{
          const m=a(left-p.cap*step),n=b(right+q.cap*step)
          const c=a(left-p.cap*step,-p.cap*.36),d=b(right+q.cap*step,-q.cap*.36)
          const w=1-t
          const axis=(k:number)=>w*w*w*m[k]+3*w*w*t*c[k]+3*w*t*t*d[k]+t*t*t*n[k]
          return [axis(0),axis(1)+h,axis(2)]
        }
        for(let j=0;j<8;j++) {
          const t=j/8,f=(j+1)/8
          const strip=(width:number,h:number,next:number,rise:number,kind:Surface)=>
            this.polygon(kind,[curve(t,width,h),curve(f,width,h),curve(f,next,rise),curve(t,next,rise)])
          this.polygon(Surface.Road,[hub,curve(t,0,.001),curve(f,0,.001)])
          strip(-.009,.014,.087,.014,Surface.Paving)
          strip(.087,.014,.087,-.089,Surface.Grille)
          strip(.074,.081,.085,.081,Surface.Alloy)
          strip(.076,.082,.076,.073,Surface.Slate)
          strip(.076,.049,.076,.043,Surface.Zinc)
          if(j%2===1)this.polygon(Surface.Zinc,[curve(t,.076,.014),curve(t+.016,.076,.014),
            curve(t+.016,.076,.081),curve(t,.076,.081)])
        }
        for(const sign of [-1,1]) {
          for(let j=0;j<4;j++) {
            const guide=(offset:number,d:number):XYZ=>{
              const e=a(p.half*.477*sign+offset,-d*p.cap*.62,.009)
              return [e[0],.16,e[2]]
            }
            const t=.04+.165*j
            this.polygon(Surface.Mark,[guide(-.005,t),guide(.005,t),guide(.005,t+.069),guide(-.005,t+.069)])
          }
        }
      }
    }
  }

  private automobile({centre,front}:Vehicle,paint:Surface,van:boolean) {
    const dx=front[0]-centre[0],dz=front[2]-centre[2]
    const at=(x:number,z:number,y:number):XYZ=>[
      centre[0]+z*dx+x*dz,centre[1]+y,centre[2]+z*dz-x*dx,
    ]
    const {box,plate}=this.local(at)
    const height=van?.121:.089
    plate(0,0,.113,.236,-.008,Surface.Rubber)
    const outline=(w:number,back:number,front:number,y:number,s:number):XYZ[]=>[
      at(-w+s,back,y),at(-w,back+s,y),at(-w,front-s,y),at(-w+s,front,y),
      at(w-s,front,y),at(w,front-s,y),at(w,back+s,y),at(w-s,back,y),
    ]
    const panel=(low:XYZ[],top:XYZ[],face:Surface,corner=face)=>{
      for(let i=0;i<8;i++) {
        const j=(i+1)%8
        this.polygon(i%2 ? face : corner,[low[i],low[j],top[j],top[i]])
      }
    }
    const under=outline(.049,-.117,.119,.011,.013)
    const side=outline(.055,-.125,.125,.032,.014)
    const bonnet=outline(.051,-.121,.12,.058,.012)
    panel(under,side,Surface.Grille)
    panel(side,bonnet,paint)
    this.polygon(paint,bonnet)
    const lower=outline(.05,van?-.116:-.092,van?.092:.075,.058,.007)
    const roof=outline(.043,van?-.112:-.068,van?.068:.041,height,.008)
    panel(lower,roof,Surface.Glass,paint)
    this.polygon(paint,roof)
    if(!van)plate(0,0,.067,.052,height+.001,Surface.Glass)
    else {
      for(const x of [-.039,.039])box(x,-.022,.005,.153,height,.004,Surface.Zinc)
    }
    for(const side of [-1,1]) {
      for(const end of [-1,1]) {
        const x=.047*side,z=.081*end
        // Wheel faces are octagons on the same local axle, including hubs.
        const wheel=(r:number,w:number,material:Surface)=>this.polygon(material,
          Array.from({length:8},(_,j)=>at(x+side*w,z+r*Math.cos(j*Math.PI/4),.015+r*Math.sin(j*Math.PI/4))))
        this.polygon(Surface.Rubber,[at(x-.009,z-.017,.003),at(x+.009,z-.017,.003),
          at(x+.009,z+.017,.003),at(x-.009,z+.017,.003)])
        wheel(.018,.01,Surface.Rubber)
        wheel(.01,.012,Surface.Alloy)
        box(side*.034,end*.124,.023,.005,.037,.01,end>0?Surface.Reflector:Surface.Stop)
      }
      box(.05*side,.051,.02,.009,.059,.01,paint)
      this.polygon(paint,[at(.051*side,-.021,.059),at(.051*side,-.011,.059),
        at(.044*side,-.011,height),at(.044*side,-.021,height)])
      if(van)this.polygon(paint,[at(.051*side,-.077,.059),at(.051*side,-.069,.059),
        at(.044*side,-.069,height),at(.044*side,-.077,height)])
      box(0,side*.126,.034,.004,.019,.011,Surface.Enamel)
    }
    box(0,.127,.048,.003,.034,.014,Surface.Shadow)
  }

  // Surveyed canal centrelines. The physical banks descend in four steps
  // from the path to the water, with weathered coping and scattered scrub.
  private canalBanks(near:CityDetails,streets:StreetSection[], hubs:XYZ[]) {
    const routes=rivers.filter(([,path])=>(path[0]===749&&path[1]===410)||(path[0]===832&&path[1]===328))
    const decks=streets.map(edge=>({p:edge.at(0),w:edge.half+.168}))
    for(const [w,path] of routes) {
      const knots:THREE.Vector3[]=[]
      for(let i=0;i<path.length;i+=2)knots.push(new THREE.Vector3(...project(path[i],path[i+1],.16)))
      const trace=new THREE.CatmullRomCurve3(knots)
      const samples=trace.getSpacedPoints(Math.ceil(trace.getLength()/.116))
      const section=samples.map((p,i)=>{
        const ahead=samples[Math.min(i+1,samples.length-1)],behind=samples[Math.max(0,i-1)]
        const v=ahead.clone().sub(behind).normalize()
        const half=w*.052+.024*Math.sin(i*.096)+.012*Math.sin(i*.296)
        const at=(u:number,f:number,h:number):XYZ=>[p.x+u*v.z+f*v.x,h,p.z-u*v.x+f*v.z]
        return {at,half}
      })
      for(let i=1;i<section.length;i++) {
        const {at:a,half:p}=section[i-1],{at:b,half:q}=section[i]
        this.polygon(Surface.Water,[a(-p,0,.031),a(p,0,.031),b(q,0,.031),b(-q,0,.031)])
        for(const sign of [-1,1]) {
          const edge=(l:number,low:number,r:number,high:number,kind:Surface)=>{
            this.polygon(kind,[a(sign*(p+l),0,low),a(sign*(p+r),0,high),
              b(sign*(q+r),0,high),b(sign*(q+l),0,low)])
          }
          edge(-.001,.022,.019,.058,Surface.Slate)
          edge(.019,.058,.045,.058,Surface.Paving)
          edge(.045,.058,.104,.045,Surface.CanalBank)
          edge(.104,.045,.199,.005,Surface.CanalBank)
          const [x,,z]=a(sign*(p+.085),0,0)
          if(Math.abs(x)>10.7||Math.abs(z)>11.5)continue
          if(hubs.some(p=>(p[0]-x)**2+(p[2]-z)**2<1.64))continue
          if(decks.some(({p,w})=>(p[0]-x)**2+(p[2]-z)**2<w*w))continue
          const sparse=Math.sin(i*.515+sign)+Math.sin(i*3.41)
          if(sparse>-.22) {
            const r=.055+.027*Math.cos(i*1.559)
            this.avenueTrees.push({x,y:.053+r*.52,z,r,seed:i*17.331})
          }
          if(i%2===0) {
            const {box}=near.local(a)
            box(sign*(p+.041),0,.019,.026,.044,.067,Surface.Bark,Surface.Paving)
          }
        }
      }
    }
  }

  private horizon() {
    // Real rolling relief beyond the surveyed edge prevents an abrupt cutoff
    // when the camera is tilted down to street level or zoomed far out.
    const slices=112
    let previous=-1
    for(let k=0;k<=15;k++) {
      const start=this.points.length/3
      const r=118+k*(k+4)*1.84
      for(let i=0;i<slices;i++) {
        const a=2*Math.PI*i/slices
        const x=r*Math.sin(a), z=r*Math.cos(a)
        const hills=.44+.15*Math.cos(x*.041)+.14*Math.cos(z*.057)+.09*Math.sin((x-z)*.138)
        const h=-.78+Math.min(75,Math.max(0,r-146)*.31)*hills
        this.points.push(x,h,z)
        this.surfaces.push(Surface.Relief)
      }
      if(previous>=0) {
        for(let i=0;i<slices;i++) {
          const j=(i+1)%slices
          this.indices.push(previous+i,previous+j,start+j,start+j,start+i,previous+i)
        }
      }
      previous=start
    }
    // Drawn with depth testing in the same batch as the hills.
    const dome=new THREE.IcosahedronGeometry(1260,1)
    const p=dome.getAttribute('position')
    for(let i=0;i<p.count;i++) {
      this.indices.push(this.points.length/3)
      this.points.push(p.getX(i),p.getY(i),p.getZ(i))
      this.surfaces.push(Surface.Sky)
    }
    dome.dispose()
  }

  build(roofs:XYZ[][],neighbours:XYZ[][],setbacks:number,plantable:(x:number,z:number)=>boolean,streets:StreetSection[],vehicles:Vehicle[],canopies:XYZ[],material:THREE.Material) {
    const deckEdges=streets.map(({at,half})=>({p:at(0),r:(half+.158)**2}))
    const hubs=[project(741,402,1.52),project(865,351,1.52),project(937,336,1.52)]
    this.plantable=(x,z)=>plantable(x,z)&&!hubs.some(p=>(p[0]-x)**2+(p[2]-z)**2<1.48)&&!deckEdges.some(({p,r})=>(x-p[0])**2+(z-p[2])**2<r)
    const near=new CityDetails()
    let s=57381
    const random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
    for (const [x,y,z] of canopies) {
      const r=.103+random()**2*.139
      this.crown(x,y-.06,z,r,random()*6.28)
      if(random()>.59)this.crown(x+r*.58,y-.082,z-r*.64,r*.76,random()*6.28)
    }
    // Broadleaf stands on the long lake banks, set back from the walkways.
    for (const [u,v,w,d] of [[433,161,14,11],[473,193,15,5],[519,201,18,3],[582,140,6,3],[625,162,8,9],[613,177,8,3],[947,322,10,6],[974,316,7,6],[997,272,8,3],[849,349,5,3],[903,350,8,3]]) {
      for (let j=0;j<Math.round(w*d*.72);j++) {
        const t=random()*Math.PI*2, distance=Math.sqrt(random())
        const [x,,z]=project(u+Math.cos(t)*distance*w,v+Math.sin(t)*distance*d)
        const r=.131+.128*random()
        this.crown(x,r*.89+.09,z,r,random()*6.28)
      }
    }
    const surveyed=blocks.filter(row=>row.length===8).length
    for(const [index,corners] of roofs.entries()) {
      const [a,b,c,d]=corners
      const h=a[1]
      const middle=(p:XYZ,q:XYZ,rise:number):XYZ=>[(p[0]+q[0])*.5,h+rise,(p[2]+q[2])*.5]
      const span=Math.hypot(a[0]-d[0],a[2]-d[2])
      const depth=Math.hypot(a[0]-b[0],a[2]-b[2])
      const seed=random()
      if(h>.496 && Math.hypot(a[0],a[2])<26) {
        near.architecture(corners,seed,index<surveyed)
      } else if (h<.42 && seed<.53) {
        const kind=seed<.17?Surface.Tile:seed<.31?Surface.Slate:Surface.Zinc
        const eaves:XYZ[]=corners.map(([x,,z])=>[x,h+.009,z])
        const height=.03+Math.min(.094,Math.min(span,depth)*.2)
        const [p,q,r,t]=span<depth ? eaves : [eaves[1],eaves[2],eaves[3],eaves[0]]
        const m=middle(p,t,height),n=middle(q,r,height)
        this.polygon(kind,[p,q,n,m])
        this.polygon(kind,[t,r,n,m])
        this.polygon(Surface.Paving,[p,t,m])
        this.polygon(Surface.Paving,[q,r,n])
      } else if(h>1.25 || (h<.45 && seed>.78)) {
        const equipment = h>1.25
        const top=equipment ? h*1.041+.01 : h*1.013+.008
        const offset=equipment ? .15 : .55
        const cap = (factor:number,y:number):XYZ[]=>corners.map(([x,,z])=>[
          (x-a[0])*factor + a[0]+(c[0]-a[0])*(.5-factor*.5), y,
          (z-a[2])*factor + a[2]+(c[2]-a[2])*(.5-factor*.5),
        ])
        const bottom=cap(offset,top), upper=cap(offset,top+(equipment ? .062 : .018))
        this.rim(Surface.Slate,bottom,upper)
        this.polygon(equipment?Surface.Paving:Surface.Solar,upper)
      }
      if(seed>.79 && Math.hypot(a[0],a[2])<55) {
        const x=a[0]+(a[0]-b[0])*.26, z=a[2]+(a[2]-b[2])*.26
        const radius=.122+random()*.132
        this.crown(x,radius*1.2,z,radius,seed*39.)
      }
    }
    for(const [index,corners] of neighbours.entries()) {
      const [x,h,z]=corners[0]
      if(h>.65 && Math.hypot(x,z)<21 || index<setbacks) {
        near.architecture(corners,(index*.61803399)%1,false,index<setbacks,true)
      }
    }
    // Pocket gardens near the interior plazas. Survey masks keep the
    // irregular rows on land and clear of building doors and streets.
    for(const [x,z,w,l] of [[3,-8,9,7],[-4,4,10,8],[4,1,6,4],[0,-12,16,15],[-11,2,9,12]]) {
      for(let j=0;j<w*l*1.14;j++) {
        const u=x+w*(random()-.5),v=z+l*(random()-.5)
        if(!this.plantable(u,v))continue
        const radius=.11+.088*random()
        this.crown(u,.173+radius,v,radius,random()*6.28)
      }
    }
    // Place small tree avenues outside the bridge's edge. Leave an opening
    // around each signal so its lamp remains visible to approaching drivers.
    for(const edge of streets) {
      near.street(edge)
      if(edge.gap<1.67 || edge.index%2===0)continue
      for(const sign of [-1,1]) {
        if(random()<.23)continue
        const [x,,z]=edge.at(sign*(edge.half+.33+.056*random()))
        const r=.109+.087*random()
        this.crown(x,.197+r,z,r,random()*6.28)
        if(this.plantable(x,z) && edge.index%3!==1) {
          const at=(x0:number,z0:number,y:number):XYZ=>[x+x0,y,z+z0]
          const {box}=near.local(at)
          box(0,0,.224,.206,.014,.052,Surface.Paving,Surface.Grille)
          if(Math.hypot(x,z)<12) {
            for(let j=0;j<4;j++) {
              const angle=j*1.571
              this.avenueTrees.push({x:x+.072*Math.sin(angle),y:.066,z:z+.072*Math.cos(angle),r:.048,seed:angle+x})
            }
          } else box(.017,.013,.212,.175,.065,.047,Surface.Hedge)
        }
        if(random()<.4)this.crown(x+.094,.14,z+.153,r*.636,random()*6.28)
      }
    }
    near.crossings(streets)
    this.canalBanks(near,streets,hubs)
    const local:Vehicle[]=[]
    for(const vehicle of vehicles) {
      if(Math.hypot(vehicle.centre[0],vehicle.centre[2])<14) { local.push(vehicle);continue }
      const coat=random()
      const paint=coat<.35?Surface.Enamel:coat<.61?Surface.Coachwork:coat<.72?Surface.Tile:coat<.84?Surface.Theme:Surface.Grille
      near.automobile(vehicle,paint,random()>.845)
    }
    this.horizon()
    const city=this.batch(material,'实景 · 屋顶与林冠')
    // No sub-pixel fans, rails or traffic geometry in the overview. Keep
    // the emissive headlights and street trees independent of this LOD.
    const lod=new THREE.LOD()
    lod.userData.runtimeOnly=true
    const details=near.batch(material,'实景 · 机房、立面与车道')
    details.add(motorPool(local,material))
    city.add(avenue(this.avenueTrees,material))
    lod.addLevel(details,0)
    lod.addLevel(new THREE.Group(),134,.067)
    city.add(lod)
    return city
  }

  private batch(material:THREE.Material,name:string) {
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3))
    const uv=new Uint8Array(this.surfaces.length*2)
    for(const i of this.mappedQuads)uv.set([0,0,0,1,1,1,1,0],i*2)
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
    geometry.setAttribute('dayTag',new THREE.Uint8BufferAttribute(this.surfaces,1))
    geometry.setIndex(this.indices)
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name=name
    mesh.userData.runtimeOnly=true
    return mesh
  }
}

// Distances to the actual building footprints, used for pavement boundaries
// and approximate reflections along the lake's edge.
function urbanField(roofs:XYZ[][]) {
  const size=1536
  const pixels=new Uint8Array(size*size*2)
  const scale=size/226
  for (const [a,b,c,d] of roofs) {
    const x=(a[0]+c[0])*.5*scale+.5*size, z=(a[2]+c[2])*.5*scale+.55*size
    const w=Math.hypot(a[0]-d[0],a[2]-d[2]), l=Math.hypot(a[0]-b[0],a[2]-b[2])
    const dx=(d[0]-a[0])/w, dz=(d[2]-a[2])/w
    const radius=(Math.max(w,l)*.75+1.9)*scale
    const i0=Math.max(0,Math.floor(x-radius)),i1=Math.min(size,Math.ceil(x+radius))
    const j0=Math.max(0,Math.floor(z-radius)),j1=Math.min(size,Math.ceil(z+radius))
    for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++) {
      const u=(i+.5-x)/scale,v=(j+.5-z)/scale
      const distance=Math.max(Math.abs(u*dx+v*dz)-w*.5,Math.abs(u*dz-v*dx)-l*.5)
      if(distance>=1.9)continue
      const idx=(j*size+i)*2
      pixels[idx]=Math.max(pixels[idx],Math.min(255,255-134*distance))
      if(distance<.08) pixels[idx+1]=Math.max(pixels[idx+1],a[1]*31.875)
    }
  }
  const field = new THREE.DataTexture(pixels,size,size,THREE.RGFormat)
  field.magFilter=field.minFilter=THREE.LinearFilter
  field.needsUpdate=true
  return field
}

// A chamfered curtain-wall tower with a podium, mechanical floors, a recessed
// crown and a slender antenna. The setbacks are full geometry on every side.
function steppedTower() {
  const xyz:number[]=[],uv:number[]=[],index:number[]=[]
  const corners=[[-.5,-.35],[-.5,.35],[-.35,.5],[.35,.5],[.5,.35],[.5,-.35],[.35,-.5],[-.35,-.5]]
  const ring=(scale:number,y:number):XYZ[]=>corners.map(([x,z])=>[x*scale,y,z*scale])
  const side=(lower:number,y:number,upper:number,h:number,kind:number)=>{
    const a=ring(lower,y),b=ring(upper,h)
    for(let i=0;i<8;i++) {
      const start=xyz.length/3,j=(i+1)%8
      xyz.push(...a[i],...a[j],...b[j],...b[i])
      const u=kind || (i%2 ? .16 : .82)
      if(kind) uv.push(u,y,u,y,u,h,u,h)
      else uv.push(0,3+y,u,3+y,u,3+h,0,3+h)
      index.push(start,start+1,start+2,start+2,start+3,start)
    }
  }
  side(1.03,0,1.03,.085,0)
  side(1.03,.085,.907,.091,1)
  side(.907,.091,.907,.538,0)
  side(.907,.538,.907,.554,1)
  side(.907,.554,.784,.558,1.31)
  side(.784,.558,.784,.93,0)
  side(.784,.93,.784,.943,1.31)
  side(.784,.943,.552,.948,1)
  side(.552,.948,.552,.997,0)
  side(.552,.997,.045,1,1.31)
  side(.045,1,.016,1.074,1)
  side(.016,1.074,.016,1.081,1.48)
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  return geo
}

// Infill is restricted to open sites in the colour pass. The survey, roads,
// waterfront and parks retain their original coordinates in both modes.
function infill(base:THREE.Mesh,tags:Uint8Array,existing:XYZ[][]) {
  const n=1536, scale=n/226
  const occupied=new Uint8Array(n*n)
  const {index,attributes:{position}}=base.geometry
  const xOf=(x:number)=>(x+113)*scale
  const zOf=(z:number)=>(z+124)*scale
  const cover=(a:number,b:number,c:number) => {
    const x=xOf(position.getX(a)),y=zOf(position.getZ(a))
    const u=xOf(position.getX(b)),v=zOf(position.getZ(b))
    const s=xOf(position.getX(c)),t=zOf(position.getZ(c))
    const keepClear=tags[a]===Surface.Water || tags[a]===Surface.Road || tags[a]===Surface.Paving
    const det=(v-t)*(x-s)+(s-u)*(y-t)
    if(Math.abs(det)<.025)return
    const l=Math.max(0,Math.floor(Math.min(x,u,s)))
    const r=Math.min(n,Math.ceil(Math.max(x,u,s)))
    const bottom=Math.max(0,Math.floor(Math.min(y,v,t)))
    const top=Math.min(n,Math.ceil(Math.max(y,v,t)))
    for(let j=bottom;j<top;j++) for(let i=l;i<r;i++) {
      const a=((v-t)*(i+.5-s)+(s-u)*(j+.5-t))/det
      const b=((t-y)*(i+.5-s)+(x-s)*(j+.5-t))/det
      if(a>=0 && b>=0 && a+b<=1) occupied[j*n+i]|=keepClear?3:1
    }
  }
  if(index) for(let i=0;i<index.count;i+=3) {
    const a=index.getX(i)
    if(tags[a]>Surface.Parcel) cover(a,index.getX(i+1),index.getX(i+2))
  }
  const bounds=(x:number,z:number,halfX:number,halfZ:number,write:boolean)=>{
    const x0=Math.floor(xOf(x-halfX)),x1=Math.ceil(xOf(x+halfX))
    const z0=Math.floor(zOf(z-halfZ)),z1=Math.ceil(zOf(z+halfZ))
    if(x0<0 || x1>=n || z0<0 || z1>=n)return false
    for(let j=z0;j<=z1;j++) for(let i=x0;i<=x1;i++) {
      if(write) occupied[j*n+i]=3
      else if(occupied[j*n+i]) return false
    }
    return true
  }
  for(const [a,b,c,d] of existing) {
    const x=(a[0]+c[0])/2,z=(a[2]+c[2])/2
    bounds(x,z,Math.max(Math.abs(x-a[0]),Math.abs(x-b[0])),Math.max(Math.abs(z-a[2]),Math.abs(z-d[2])),true)
  }
  const transforms:THREE.Matrix4[]=[]
  const roofs:XYZ[][]=[]
  const skyline:THREE.Matrix4[]=[]
  function foundation(x:number,z:number,w:number,d:number,h:number,t:number,target:THREE.Matrix4[]) {
    const ct=Math.cos(t),st=Math.sin(t)
    const dx=(ct*w+st*d)*.5,dz=(st*w+ct*d)*.5
    if(!bounds(x,z,dx,dz,false))return false
    bounds(x,z,dx*.85,dz*.85,true)
    target.push(new THREE.Matrix4().makeRotationY(t).scale(new THREE.Vector3(w,h,d)).setPosition(x,0,z))
    const corner=(a:number,b:number):XYZ=>[x+a*w*ct+b*d*st,h,z-a*w*st+b*d*ct]
    roofs.push([corner(-.5,-.5),corner(-.5,.5),corner(.5,.5),corner(.5,-.5)])
    return true
  }
  // Select the nearest completely unoccupied site to each commercial node.
  for (const [x,z,w,h] of [
    [-5,5,1.17,5.8],[-6,7,1.04,3.9],[-4,8,.98,3.4],
    [4,.5,1.02,4.8],[.8,-12.5,1.18,5.4],[2,-12,.99,3.8],
    [-19,-5,1.28,4.9],[-22,-1,.92,2.95],[-13,-15,1.06,4.3],
    [-14,-25,1.26,4.1],[-8,-27,1.37,5.7],[-6,-26,1.01,3.62],
    [13,-24,1.34,5.08],[15,-22,1.15,3.94],[20,4,1.21,4.12],
    [25,9,1.26,3.39],[27,4,1.33,3.92],[22,-17,.93,3.56],
    [37,-12,1.05,3.29],[36,-11,1.01,2.91],[-34,-12,1.23,3.8],
  ]) {
    for(let j=0;j<460;j++) {
      const r=Math.sqrt(j)*.196,theta=j*2.399963
      const size=w*(1-.26*j/460)
      if(foundation(x+r*Math.cos(theta),z+r*Math.sin(theta),size,size*.96,h,.56,skyline))break
    }
  }
  let seed=172973
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  // Courtyards and staggered mid-rise clusters are aligned to each district.
  const axes=.56,ca=Math.cos(axes),sa=Math.sin(axes)
  for(let i=-24;i<=24;i++)for(let j=-28;j<=28;j++) {
    const a=i*5.4,b=j*4.4
    const X=a*ca+b*sa,Z=b*ca-a*sa
    if(Math.abs(X)>109 || Z>80 || Z< -115) continue
    const radius=Math.hypot(X,Z)
    const district=random(), dense=district>.54
    const t=axes+.12*Math.sin(i*.57+j*.35)+.045*Math.cos(i*4)
    const ct=Math.cos(t),st=Math.sin(t)
    const floorHeight=.19+.43*random()**1.6
    const ridge=1.72*Math.exp(-((X+15)**2+(Z+28)**2)*.0039)+
      1.46*Math.exp(-((X-31)**2+(Z+16)**2)*.0038)+
      1.56*Math.exp(-((X+1)**2+(Z+8)**2)*.0079)
    const high=district>.71 ? ridge*(.62+.95*random()) : 0
    const variation=1+.22*Math.sin(i*.92+j*.71)
    const columns=dense?5:4,rows=dense?4:3
    for(let m=0;m<columns;m++)for(let k=0;k<rows;k++) {
      if(random()<.08+.13*(radius>82?1:0))continue
      const u=(m-(columns-1)/2)*5.2/columns,v=(k-(rows-1)/2)*4.15/rows
      const x=X+u*ct+v*st+(random()-.5)*.16,z=Z+v*ct-u*st+(random()-.5)*.13
      const w=(.31+random()*.29)*(dense ? .94 : 1.21)
      const d=(.43+random()*.40)*(dense ? .94 : 1.2)
      const h=Math.min(3.6,(floorHeight*(.68+random()*.66)+high*(.46+random()*.75))*variation)
      foundation(x,z,w,d,h,t,transforms)
    }
  }
  // A compact closed solid per peripheral building. The daylight shader
  // resolves the glass and roof housing without thousands of extra meshes.
  const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0)
  const uv=box.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,.74*uv.getX(i),3+uv.getY(i))
  const plantable=(x:number,z:number)=>{
    const i=Math.floor(xOf(x)),j=Math.floor(zOf(z))
    return i>0&&i<n&&j>0&&j<n&&(occupied[j*n+i]&2)===0
  }
  return {roofs,setbacks:skyline.length,plantable,make:(material:THREE.Material)=>{
    const mesh=new THREE.InstancedMesh(box,material,transforms.length)
    transforms.forEach((transform,i)=>mesh.setMatrixAt(i,transform))
    mesh.userData.runtimeOnly=true
    mesh.name='实景 · 沿街社区与远景楼群'
    return mesh
  },towers:(material:THREE.Material)=>{
    const mesh=new THREE.InstancedMesh(steppedTower(),material,skyline.length)
    skyline.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.userData.runtimeOnly=true
    mesh.name='实景 · 街区核心与高层群'
    return mesh
  }}
}

// Lamps and headlamps are individual, depth-tested points in world space.
// Optical spread is evaluated analytically and narrows as the camera recedes.
function roadLights(vehicles:Vehicle[],lamps:XYZ[]) {
  const position:number[]=[],power:number[]=[]
  let state=1690
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const emit=(x:number,y:number,z:number,flux:number,type=0)=>{
    if(y<.179&&Math.hypot(x,z)<24)return
    const color=type===0?[1.,.438,.144]:type===1?[1.,.86,.621]:[1.,.088,.022]
    position.push(x,y,z)
    power.push(flux*color[0],flux*color[1],flux*color[2])
  }
  for(const [x,y,z] of lamps)emit(x,y+.203,z,.76+random()*.61)
  for(const {centre,front} of vehicles) {
    const dx=front[0]-centre[0],dz=front[2]-centre[2]
    if(Math.hypot(centre[0],centre[2])<14) {
      for(const side of [-.028,.028])for(const end of [1,-1]) {
        const d=end*.116
        emit(centre[0]+dx*d+dz*side,centre[1]+.025,centre[2]+dz*d-dx*side,end===1?.64:.441,end===1?1:2)
      }
      continue
    }
    for(const side of [-.032,.032])for(const end of [1,-1]) {
      const d=end*.131
      emit(centre[0]+dx*d+dz*side,centre[1]+.051,centre[2]+dz*d-dx*side,end===1 ? 1.01 : .737,end===1?1:2)
    }
  }
  function path(knots:number[],elevation:number) {
    const points:THREE.Vector3[]=[]
    for(let j=0;j<knots.length;j+=2)points.push(new THREE.Vector3(...project(knots[j],knots[j+1],elevation)))
    return new THREE.CatmullRomCurve3(points)
  }
  const illuminate=(curve:THREE.CatmullRomCurve3,density:number,level:number,suburban:boolean)=>{
    const points=curve.getSpacedPoints(Math.max(2,Math.floor(curve.getLength()/density)))
    for(let i=1;i<points.length;i++) {
      const p=points[i],q=points[i-1]
      const tangent=p.clone().sub(q).normalize()
      const half=suburban ? .128 : .27
      const f=.52+.48*Math.sin(1.75+p.z*.27+p.x*.41)
      const intensity=level*(.54+.78*f)*(.45+.6*random())
      if(i%2===0) {
        const side=i%4===0?1:-1
        emit(p.x+side*tangent.z*half,p.y+.115,p.z-side*tangent.x*half,intensity*.83)
      }
      for(const side of [-1,1]) {
        if(random()>(suburban ? .17 : .68))continue
        const jitter=(random()-.5)*density
        emit(p.x+side*tangent.z*half*.54+tangent.x*jitter,p.y+.039,
          p.z-side*tangent.x*half*.54+tangent.z*jitter,intensity*(side===1 ? .87 : .75),side===1?1:2)
      }
    }
  }
  for(const [i,line] of highways.entries()) {
    if(i===2)continue
    illuminate(path(line,.61),.701+random()*.34,.34+random()*.34,false)
  }
  for(const [i,line] of localStreets.entries()) {
    if(i%3===2)illuminate(path(line,.39),1.51,.28,true)
  }

  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3))
  geometry.setAttribute('flux',new THREE.Float32BufferAttribute(power,3))
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 flux;
      varying vec3 light;
      void main() {
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float scale=clamp(projectionMatrix[1][1]*33./max(1.,clip.w),.22,4.);
        float distanceFalloff=1.-smoothstep(174.,342.,clip.w)*.84;
        gl_PointSize=clamp((4.+2.35*flux.r)*pow(scale,.61),2.,13.);
        light=flux*distanceFalloff;
        gl_Position=clip;
      }
    `,
    fragmentShader:`
      varying vec3 light;
      void main() {
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float halo=exp(-r*17.);
        float core=exp(-r*138.);
        gl_FragColor=vec4(light*(.164*halo+1.64*core),1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const points=new THREE.Points(geometry,material)
  points.name='实景 · 路灯与往返车流'
  points.renderOrder=2
  points.userData.runtimeOnly=true
  return points
}

class Daylight {
  streets:StreetSection[]=[]
  lamps:XYZ[]=[]
  private signals?:THREE.Points
  trees:XYZ[]=[]
  vehicles:Vehicle[]=[]
  roads:{points:XYZ[]; primary:boolean}[]=[]
  routes:THREE.CatmullRomCurve3[]=[]
  private props?:THREE.Mesh
  private districts?:THREE.InstancedMesh
  private skyline?:THREE.InstancedMesh
  base!: THREE.Mesh
  towers!: THREE.Mesh
  groundTags!: Uint8Array
  streetUvs:number[]=[]
  heights!: Float32Array
  private swaps: {mesh:THREE.Mesh;night:THREE.Material;day:THREE.ShaderMaterial}[] = []
  private lightsOff: THREE.Object3D[] = []
  private physical = false
  private palette = {
    primary: {value:new THREE.Color()},
    secondary: {value:new THREE.Color()},
  }
  private shade?: THREE.DataTexture
  private roadClearance:{mesh:THREE.InstancedMesh,day:Float32Array,night:Float32Array}[]=[]

  // Tiny rooftop survey marks on a deck are retained in the hologram.
  // Omit their physical building instances, including pitched roofs, where
  // the footprint intersects a drivable lane or one of its pavements.
  private clearDecks() {
    const decks=this.streets.map(({at,half})=>({point:at(0),half}))
    const blocked=new Set<number>()
    const taken=(x:number,z:number,margin:number)=>Math.hypot(x,z)<45&&
      decks.some(({point,half})=>(x-point[0])**2+(z-point[2])**2<(half+margin)**2)
    let index=blocks.filter(row=>row.length===8).length
    for(const obj of this.root.children) {
      if(!(obj instanceof THREE.InstancedMesh))continue
      const night=new Float32Array(obj.instanceMatrix.array)
      const day=night.slice()
      let changed=false
      const placeholder=new THREE.Matrix4().makeTranslation(0,-20,0)
      for(let i=0;i<obj.count;i++,index++) {
        const [a,b,c,d]=this.shadows.roofs[index]
        if(a[1]>.49)continue
        const radius=.404*Math.min(Math.hypot(a[0]-b[0],a[2]-b[2]),Math.hypot(a[0]-d[0],a[2]-d[2]))
        if(taken((a[0]+c[0])*.5,(a[2]+c[2])*.5,radius+.053)) {
          blocked.add(index)
          placeholder.toArray(day,i*16)
          changed=true
        }
      }
      if(changed)this.roadClearance.push({mesh:obj,day,night})
    }
    return blocked
  }

  constructor(private root:THREE.Group,private shadows:Foundations) {}

  private initialize(refresh?:()=>void) {
    const blocked = this.clearDecks()
    const survey=this.shadows.roofs.filter((_,i)=>!blocked.has(i))
    const urban = infill(this.base,this.groundTags,survey)
    const footprints = [...survey,...urban.roofs]
    const field = urbanField(footprints)
    this.base.geometry.setAttribute('dayTag',new THREE.BufferAttribute(this.groundTags,1))
    const uv=new Float32Array(this.groundTags.length*2)
    for(let j=0;j<this.streetUvs.length;j+=4) {
      const [i,l,r,y]=this.streetUvs.slice(j,j+4)
      uv.set([l,y,r,y,r,y+.29,l,y+.29],2*i)
    }
    this.base.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
    this.streetUvs.length=0
    this.towers.geometry.setAttribute('dayTag',new THREE.BufferAttribute(this.heights,1))
    const foliage=canopyMask(),twigs=leafSheets(refresh)
    const make = (isBuilding:boolean,side:THREE.Side) => new THREE.ShaderMaterial({
      uniforms:{...this.palette,solar:{value:this.shade},fineSolar:{value:null},urban:{value:field},leaves:{value:foliage},...twigs},
      defines:isBuilding ? {BUILDINGS:1} : {},
      vertexShader:citySunVertex,fragmentShader:citySunFragment,side,
    })
    const land = make(false,THREE.DoubleSide)
    const tower = make(true,THREE.DoubleSide)
    const blocks = make(true,THREE.FrontSide)
    for (const obj of this.root.children) {
      if (!(obj instanceof THREE.Mesh)) continue
      if (obj.material.blending===THREE.AdditiveBlending) {
        this.lightsOff.push(obj)
      } else if (obj===this.base || obj===this.towers || obj instanceof THREE.InstancedMesh) {
        const day = obj===this.base ? land : obj===this.towers ? tower : blocks
        if(obj!==this.base)obj.geometry.computeVertexNormals()
        this.swaps.push({mesh:obj,night:obj.material,day})
      }
    }
    const extras = new CityDetails()
    this.props=extras.build(survey,urban.roofs,urban.setbacks,urban.plantable,this.streets,this.vehicles,this.trees,land)
    this.districts=urban.make(blocks)
    this.skyline=urban.towers(blocks)
    this.skyline.geometry.computeVertexNormals()
    this.signals=roadLights(this.vehicles,this.lamps)
    this.root.add(this.props,this.districts,this.signals,this.skyline)
    this.shade=sunlight(footprints,extras.trees)
    const closeShade=sunlight(footprints,extras.trees,this.vehicles)
    for (const mat of [land,tower,blocks]) {
      mat.uniforms.solar.value=this.shade
      mat.uniforms.fineSolar.value=closeShade
    }
    // Retain both sets of materials so the viewer disposes all GPU resources,
    // even if the user switches mode before navigating to another model.
    const resources = new THREE.Mesh(new THREE.BufferGeometry(),
      Array.from(new Set(this.swaps.flatMap(s=>[s.night,s.day]))))
    resources.userData.runtimeOnly = true
    resources.visible = false
    this.root.add(resources)
  }

  setStyle(palette:ScenePalette|null,style:SceneStyle,refresh?:()=>void) {
    this.palette.primary.value.set(palette?.primaryColor ?? '#3899bc')
    this.palette.secondary.value.set(palette?.secondaryColor ?? '#2d7394')
    const active = style==='physical'
    if (this.physical===active) return
    if (!this.shade) this.initialize(refresh)
    for (const {mesh,night,day} of this.swaps) mesh.material = active ? day : night
    for (const {mesh,day,night} of this.roadClearance) {
      mesh.instanceMatrix.array.set(active?day:night)
      mesh.instanceMatrix.needsUpdate=true
    }
    for (const obj of this.lightsOff) obj.visible=!active
    if (this.signals) this.signals.visible=active
    if (this.props) this.props.visible=active
    if (this.districts) this.districts.visible=active
    if (this.skyline) this.skyline.visible=active
    this.physical=active
  }
}

export function buildCity(): Model {
  const root = new THREE.Group()
  root.name = '智慧城市'
  const shadows = new Foundations()
  const facade = wallTexture()
  const daylight = new Daylight(root,shadows)
  root.add(...buildGround(shadows,facade,daylight), ...[0,1,2].map(tier=>buildings(tier,facade,shadows)), shadows.mesh())
  const inspection = cityInspection(root,daylight.roads,shadows.roofs)
  const pulses = daylight.routes.map((path,i)=>{
    const colors = [0x44efff,0x68c3ff,0x77ffe0,0x249bff]
    const advance = luminousTrail(root,path,.076,colors[i])
    const offset = [.38,.64,.22,.76][i]
    const speed = [7.1,5.2,6.3,3.8][i] / path.getLength()
    advance(offset)
    return (t:number)=>advance(t*speed+offset)
  })
  return {
    root,
    camera:{
      eye:[0,focal*unit*sin,focal*unit*cos], target:[0,0,0],
      fov:2*THREE.MathUtils.radToDeg(Math.atan(332/focal)), aspect:1696/664,
    },
    anchors:[
      project(1696*.366,664*.49,25),
      project(1696*.525,664*.34,14),
      project(1696*.617,664*.63,4),
    ],
    background:'#010710',
    inspection,
    setStyle:(palette,style,refresh)=>{
      daylight.setStyle(palette,style,refresh)
      inspection.setStyle(palette,style)
    },
    update:(time)=>{ inspection.update(time); for(const pulse of pulses) pulse(time) },
  }
}
