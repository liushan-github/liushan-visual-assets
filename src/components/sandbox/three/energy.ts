import { pipeInspection } from './energyScan';
import { pbrCode } from './surfacePbr';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { luminousTrail } from './geometry';
import type { Model, XYZ } from './model';
import type { ScenePalette, SceneStyle } from './optics';

type XZ = [number, number];
type Batch = { geometry: THREE.BufferGeometry; matrices: THREE.Matrix4[]; colors: THREE.Color[] };

// Plant coordinates use the two road directions as X and Z. One unit projects to
// about 8 pixels at the centre of the original view, before perspective.
export function buildEnergy(): Model {
  const root = new THREE.Group();
  root.name = '智慧能源 · 联合发电站';
  const batches = new Map<string, Batch>();
  const lines: number[] = [], lineColors: number[] = [];
  const glints: number[] = [], glintColors: number[] = [];
  const bulbs: number[] = [], bulbColors: number[] = [];
  const axis = new THREE.Vector3(0, 1, 0);
  const upright = new THREE.Quaternion();
  const sky = 0x70cdff, steel = 0x477fb4, deep = 0x162b58, rail = 0x76d3fe;
  const ice = 0xbbefff, ink = 0x08152d;

  // Bake the cool (Z) and warm (X) sides of the plant into the shared
  // geometry. The roof, eaves and base receive different levels of fill.
  function metal(geometry: THREE.BufferGeometry, polished = false) {
    const normals = geometry.getAttribute('normal'), pos = geometry.getAttribute('position');
    const colors: number[] = [];
    for (let i = 0; i < normals.count; i++) {
      const x = normals.getX(i), y = normals.getY(i), z = normals.getZ(i);
      const H = THREE.MathUtils.clamp(pos.getY(i)+.5,0,1);
      let r = .35, g = .37, b = .55;
      if (y > .95) { r = .82; g = .74; b = .6; }
      else if (y < -.95) { r = .12; g = .16; b = .22; }
      else {
        const tint = Math.abs(z);
        const shine = polished ? Math.pow(Math.max(0, .4*x + .916*z), 60) * .77
          + Math.pow(Math.max(0, .975*x - .22*z), 48) * .55 : 0;
        r = (.078 + H*.56) * (1 - tint*.04) + shine;
        g = (.16 + H*.83) * (1 - tint*.32) + shine;
        b = (.24 + H*.57) * (1 + tint*.27) + shine;
        if (polished) {
          const shadow = .31+.28*Math.sin(7*Math.atan2(x,z)+.7)+.32*(1-H);
          r *= 1-shadow*.7;
          g *= 1-shadow*.76;
          b *= 1-shadow*.61;
        }
      }
      colors.push(r, g, b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }
  const solids = metal(new THREE.BoxGeometry());
  const lights = new THREE.BoxGeometry();
  const barrel = metal(new THREE.CylinderGeometry(1, 1, 1, 28), true);
  const pipe = metal(new THREE.CylinderGeometry(1, 1, 1, 8), true);
  const cap = metal(new THREE.SphereGeometry(1, 16, 8), true);
  function place(key: string, geometry: THREE.BufferGeometry, color: number, position: XYZ, scale: XYZ, rotation = upright) {
    let batch = batches.get(key);
    if (!batch) {
      batch = { geometry, matrices: [], colors: [] };
      batches.set(key, batch);
    }
    batch.matrices.push(new THREE.Matrix4().compose(new THREE.Vector3(...position), rotation, new THREE.Vector3(...scale)));
    batch.colors.push(new THREE.Color(color));
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, bright = false) {
    place(bright ? '导光带' : '厂房与构架', bright ? lights : solids, c, [x,y,z], [w,h,d]);
  }
  function drum(x: number, y: number, z: number, r: number, h: number, c: number) {
    if (r > .29) place('罐体', barrel, c, [x,y,z], [r,h,r]);
    else place('管柱', pipe, c, [x,y,z], [r,h,r]);
  }
  function bar(a: XYZ, b: XYZ, radius: number, c: number, round = true) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const mid = start.clone().lerp(end, .5), delta = end.sub(start);
    const len = delta.length();
    if (!len) return;
    const r = round ? radius : radius * 2;
    place(round ? '管柱' : '厂房与构架', round ? pipe : solids, c, [mid.x,mid.y,mid.z],
      [r,len,r], new THREE.Quaternion().setFromUnitVectors(axis, delta.normalize()));
  }
  function line(a: XYZ, b: XYZ, c: number) {
    const {r,g,b: blue} = new THREE.Color(c);
    lines.push(...a,...b);
    lineColors.push(r,g,blue,r,g,blue);
  }
  function strip(points: XYZ[], c: number) {
    for (let i=1; i<points.length; i++) line(points[i-1], points[i], c);
  }
  function spark(x: number, y: number, z: number, c = ice) {
    const color = new THREE.Color(c);
    if (color.r+color.g+color.b>1.55) {
      bulbs.push(x,y,z);
      bulbColors.push(color.r,color.g,color.b);
    }
    glints.push(x,y,z);
    glintColors.push(color.r,color.g,color.b);
  }
  // Sweep the entire centreline, including elbows, in one indexed mesh.
  // Parallel-transporting the section keeps the seam continuous through
  // changes in direction. Collars and valve stems are separate metal parts.
  const sweepPos:number[]=[],sweepRGB:number[]=[],sweepIndex:number[]=[];
  const linework:PipeRun[]=[];
  const inspection=pipeInspection();
  function conduit(points: XYZ[],r: number,c: number,flanges=true,curved=false) {
    linework.push({points,r,curved});
    const route=points.map(p=>new THREE.Vector3(...p));
    const path=[route[0]];
    for(let i=1;i<route.length-1;i++) {
      const a=route[i-1],b=route[i],d=route[i+1];
      if (curved) { path.push(b); continue; }
      const cut=Math.min(a.distanceTo(b)*.43,b.distanceTo(d)*.43,r*2.45);
      const p=a.clone().sub(b).setLength(cut).add(b);
      const q=d.clone().sub(b).setLength(cut).add(b);
      for(let j=0;j<=5;j++) {
        const t=j/5;
        path.push(p.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(q,t*t));
      }
    }
    path.push(route[route.length-1]);
    const segments=r<.12?8:12;
    inspection.add(path,r,segments);
    const tint=new THREE.Color(c);
    const tangent=new THREE.Vector3(),normal=new THREE.Vector3(),binormal=new THREE.Vector3();
    const count=sweepPos.length/3;
    for(let i=0;i<path.length;i++) {
      const p=path[i];
      tangent.subVectors(path[Math.min(path.length-1,i+1)],path[Math.max(i-1,0)]).normalize();
      if (!i) {
        if (Math.abs(tangent.y)<.9) normal.set(0,1,0);
        else normal.set(1,0,0);
      }
      normal.addScaledVector(tangent,-normal.dot(tangent)).normalize();
      binormal.crossVectors(tangent,normal);
      const start=count+i*segments;
      for(let j=0;j<segments;j++) {
        const theta=j*Math.PI*2/segments,cs=Math.cos(theta),sn=Math.sin(theta);
        const x=normal.x*cs+binormal.x*sn,y=normal.y*cs+binormal.y*sn,z=normal.z*cs+binormal.z*sn;
        sweepPos.push(p.x+x*r,p.y+y*r,p.z+z*r);
        const light=Math.max(0,x*.29+y*.84+z*.46);
        const gleam=Math.pow(Math.max(0,x*.36+y*.59+z*.72),12);
        const level=.21+light*.69+gleam*.48;
        sweepRGB.push(tint.r*level*.69,tint.g*level,tint.b*(level*.93+.1));
        if(i) {
          const a=start+j,b=start+(j+1)%segments;
          sweepIndex.push(a-segments,b-segments,b,a-segments,b,a);
        }
      }
    }
    const end=count+(path.length-1)*segments;
    for(let j=1;j<segments-1;j++) {
      sweepIndex.push(count,count+j+1,count+j,end,end+j,end+j+1);
    }
    if (!flanges) return path;
    for(let i=1;i<route.length;i++) {
      const a=route[i-1],b=route[i],len=a.distanceTo(b);
      if (len<r*10) continue;
      for (const t of [Math.min(.28,.61/len),1-Math.min(.28,.61/len)]) {
        const from=a.clone().lerp(b,t-r*.32/len),to=a.clone().lerp(b,t+r*.32/len);
        bar([from.x,from.y,from.z],[to.x,to.y,to.z],r*1.27,steel);
      }
    }
    return path;
  }

  // Sample the swept centreline itself, including the short fillets at
  // elbows. Keep the emitters separate from the daytime metal pipework.
  const flows=new THREE.Group();
  flows.name='能源输送 · 管线流向';
  flows.userData.runtimeOnly=true;
  const pulses:((time:number)=>void)[]=[];
  function trace(path:THREE.Vector3[],radius:number,color:number) {
    const curve=new THREE.CurvePath<THREE.Vector3>();
    for(let i=1;i<path.length;i++) curve.add(new THREE.LineCurve3(path[i-1],path[i]));
    const pulse=luminousTrail(flows,curve,radius*.78,color);
    const period=curve.getLength()/7.5;
    const phase=.16+pulses.length*.218;
    pulses.push(time=>pulse((phase+time/period)%1));
  }

  function ring(x: number, y: number, z: number, radius: number, c: number, n = 28) {
    const points: XYZ[] = [];
    for (let i=0; i<=n; i++) {
      const angle = Math.PI * 2*i/n;
      points.push([x+Math.sin(angle)*radius,y,z+Math.cos(angle)*radius]);
    }
    strip(points,c);
  }

  // Soft pool lights and contact darkening are procedural, on the floor.
  const halo = new Uint8Array(64*64*4);
  for (let i=0; i<4096; i++) {
    const dist = Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    halo.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-dist),2.2))],i*4);
  }
  const falloff = new THREE.DataTexture(halo,64,64);
  falloff.magFilter = THREE.LinearFilter;
  falloff.minFilter = THREE.LinearFilter;
  falloff.needsUpdate = true;
  // A small, generated metal finish adds panel seams, rolls off the lit
  // centre and leaves contact shading at the base, including on the back.
  function finish(style: 'facade' | 'roof' | 'glass') {
    const pixels = new Uint8Array(128*128*4);
    for (let i=0; i<128*128; i++) {
      const x = ((i%128)+.5)/128, y = (Math.floor(i/128)+.5)/128;
      const edge = Math.min(x,1-x,y,1-y);
      const flare = Math.exp(-Math.pow((x-.18)/.19,2)-Math.pow((y-.16)/.27,2));
      const band = i%8===0 ? .84 : 1;
      const f = style==='roof'
        ? .68 + .28*Math.sin(x*Math.PI)*Math.sin(y*Math.PI)
        : (.45+.44*Math.pow(Math.sin(y*2.55),.75)+flare*.11)*band;
      if (style==='glass') {
        const ref=Math.sin((x-.24*y)*22)*.14;
        const s=Math.min(1,edge*28);
        const level=(.89-.61*y+ref)*s;
        const shine=Math.exp(-Math.pow((x-.65*y-.17)*13,2))*.21;
        const light=Math.min(1,level+shine);
        pixels.set([Math.max(0,light*169),Math.max(0,light*234),Math.max(0,light*250+5),255],i*4);
      } else {
        const level = f*(.67+.33*Math.min(1,edge*22));
        pixels.set([level*230,level*255,Math.min(255,level*264+flare*64),255],i*4);
      }
    }
    const texture = new THREE.DataTexture(pixels,128,128);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.needsUpdate=true;
    return texture;
  }
  const spot = new THREE.PlaneGeometry().rotateX(-Math.PI/2);
  function pool(x: number, z: number, w: number, d: number, c: number, y = .09) {
    place('地面光晕',spot,c,[x,y,z],[w,1,d]);
  }
  // Soft rectangular contact shadows sit on the same slab as each object.
  // They stay attached to the footings from every camera angle.
  const shadePixels=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++) {
    const d=Math.max(Math.abs(i%64-31.5),Math.abs(Math.floor(i/64)-31.5))/32;
    const t=THREE.MathUtils.clamp((1-d)*3.35,0,1);
    shadePixels.set([255,255,255,Math.round(203*t*t*(3-2*t))],i*4);
  }
  const shade = new THREE.DataTexture(shadePixels,64,64);
  shade.magFilter=THREE.LinearFilter;
  shade.minFilter=THREE.LinearFilter;
  shade.needsUpdate=true;
  function contact(x:number,z:number,w:number,d:number,y=.114) {
    place('接触阴影',spot,0x020717,[x+.21,y,z-.16],[w*1.17+1.2,1,d*1.17+1.2]);
  }
  function plinth(x: number, z: number, w: number, d: number, c = 0x253d62) {
    contact(x,z,w+.41,d+.41);
    box(x,.064,z,w+.48,.115,d+.48,ink,true);
    box(x,.14,z,w,.16,d,c);
    box(x,.237,z,w-.26,.04,d-.26,0x111d36,true);
  }

  function flood(x: number, y: number, z: number, w: number, h: number, c: number, faceX = false) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,faceX?-Math.PI/2:0));
    place('立面投光',spot,c,[x,y,z],[w,1,h],q);
  }

  // The site has a curved frontage and a stepped luminous perimeter.
  const border: XZ[] = [[-63.2,43.3],[-67.5,4],[-68,-58.8],[-36,-58.5],[47,-46.5],[48,.4]];
  for (let i=1; i<=36; i++) {
    const t=i/36, s=1-t;
    border.push([48*s*s+2*42.5*t*s+22.3*t*t,.4*s*s+2*32.6*t*s+47.1*t*t]);
  }
  function loop(scale: number,y: number): XYZ[] {
    return [...border,border[0]].map(([x,z])=>[x*scale,y,z*scale]);
  }
  function podium(scale: number,y: number,depth: number,c: number) {
    const shape = new THREE.Shape(border.map(([x,z])=>new THREE.Vector2(x*scale,-z*scale)));
    const geo = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).rotateX(-Math.PI/2);
    const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c}));
    mesh.name = '沙盘基台';
    mesh.position.y = y-depth;
    root.add(mesh);
  }
  podium(1.033,-1.04,.48,0x101835);
  podium(1.019,-.62,.44,0x0e1a30);
  podium(1,0,.66,0x0b1731);
  for (const [scale,y,color] of [[1,.01,0x235dff],[1.006,-.32,0x3c8ece],[1.016,-.62,0x30e6ce],
    [1.023,-.88,0x459aba],[1.03,-1.03,0x92beed],[1.042,-1.52,0xd667ff]]) strip(loop(scale,y),color);
  for(const [s,y,c] of [[.998,.05,0x020412],[1.043,-1.5,0x07030c]]) {
    const path=loop(s,y);
    const delta=new THREE.Vector3();
    for(let i=1;i<path.length;i++) {
      const a=new THREE.Vector3(...path[i-1]),b=new THREE.Vector3(...path[i]);
      const n=Math.ceil(a.distanceTo(b)/.67);
      for(let j=0;j<n;j++) {
        delta.lerpVectors(a,b,j/n);
        pool(delta.x,delta.z,s>1?5:4,s>1?5:4,c,y+.02);
      }
    }
  }
  const wall = loop(.999,.08);
  for (let i=1; i<wall.length; i++) {
    const start = new THREE.Vector3(...wall[i-1]), end = new THREE.Vector3(...wall[i]);
    const steps=Math.ceil(start.distanceTo(end)/.94);
    for (let j=0; j<steps; j++) {
      const {x,z} = start.clone().lerp(end,j/steps);
      box(x,.18,z,.084,.37,.084,steel);
      spark(x,.4,z,0x6397ff);
    }
  }
  strip(loop(.999,.28),0x243d77);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(720,720),new THREE.MeshBasicMaterial({color:0x0e182c}));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-1.62;
  floor.name='展台';
  root.add(floor);
  for (let i=-118;i<=118;i++) {
    line([-135,-1.6,i],[135,-1.6,i],0x121f36);
    line([i,-1.6,-135],[i,-1.6,135],0x121f36);
    for (let j=-116;j<=116;j++) {
      if (i>=-66 && i<=48 && j>=-55 && j<=46) continue;
      spark(i,-1.59,j,i%3 || j%3 ? 0x24385b : 0x365da2);
    }
  }
  for (let x=-65.5; x<48; x+=.93) {
    for (let z=-55; z<47; z+=.93) {
      if (x+z>68 || (x>19 && z<-45) || (x<-7 && z>43) || (x<-63 && z>21)) continue;
      spark(x,.009,z,0x1c3154);
    }
  }
  function road(points: XZ[], w = .76, c = 0x365b86) {
    for (let i=1;i<points.length;i++) {
      const [x1,z1]=points[i-1], [x2,z2]=points[i];
      const len = Math.hypot(x2-x1,z2-z1);
      const q = new THREE.Quaternion().setFromAxisAngle(axis,Math.atan2(x2-x1,z2-z1));
      place('导光带',lights,c,[(x1+x2)/2,c===0x365b86?.038:.058,(z1+z2)/2],[w,.056,len+w*.52],q);
      if (len>3) {
        const px=(z2-z1)/len*w*.43,pz=(x1-x2)/len*w*.43;
        const start=.53/len;
        for(const s of [-1,1]) {
          const X=x1+px*s,Z=z1+pz*s;
          line([X+(x2-x1)*start,.099,Z+(z2-z1)*start],
            [X+(x2-x1)*(1-start),.099,Z+(z2-z1)*(1-start)],0x27446a);
        }
        const dashes=Math.floor(len/1.66);
        for(let k=0;k<dashes;k++) {
          const t=(k+.5)/dashes;
          line([x1+(x2-x1)*t,.102,z1+(z2-z1)*t],
            [x1+(x2-x1)*(t+.28/len),.102,z1+(z2-z1)*(t+.28/len)],0x53779a);
        }
      }
    }
  }
  road([[-63,13],[-27,13],[-27,37],[-24,40],[-19,40]]);
  road([[-59,-54],[-59,39],[-28,39]]);
  road([[-58,-25],[30,-25],[32,-23],[32,8],[34,9],[43,9],[44,8],[44,-.4],[32,-.4]]);
  road([[23,46],[23,25.57],[21.84,24.1],[-19,24.1],[-20,23],[-20,-49]]);
  road([[18.8,24],[18.8,-30],[20,-32],[46,-32]]);
  road([[-58,5],[31.5,5]],.64);
  road([[-57,-2],[32,-2]],.73);
  road([[-35,-37],[45,-37]]);
  road([[-25,-52],[-25,10],[11,10],[12,11],[12,24]]);
  road([[18.8,9.2],[33,9.2]]);
  road([[19,17.43],[37.9,17.43]],.84,0x22476a);
  road([[21.9,24.1],[38.52,24.1]],.67,0x386fb9);
  road([[35.2,-32],[35.2,0],[46.5,0]]);
  road([[46.7,-37],[46.7,-1]]);
  road([[-8,-37],[-8,5]]);
  road([[6,-52],[6,-25]]);
  road([[13,-25],[13,-3]]);
  road([[-36,7],[-36,38]]);
  for (const [x,z,w,d] of [[29.1,16.87,18.64,13.75],[16.46,43.6,11.52,5.26],[-9,40,9,5],[5,21,7,5]]) {
    box(x,.058,z,w,.048,d,0x354b71,true);
    box(x,.087,z,w-.35,.046,d-.35,0x162b4a,true);
  }

  // Trapezoidal apron follows the curved fence at the southeastern corner.
  const apron = new THREE.Shape([[38.42,10.05],[43.42,10.05],[43.84,10.74],[42.19,15.22],
    [38.83,22.48],[38.42,22.48]].map(([x,z])=>new THREE.Vector2(x,-z)));
  const cast = new THREE.Mesh(new THREE.ExtrudeGeometry(apron,{depth:.11,bevelEnabled:false}).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0x304768}));
  cast.name='东南装卸区';
  root.add(cast);
  strip([[38.48,.122,10.22],[43.34,.122,10.22],[43.66,.122,10.77],[42.02,.122,15.22],
    [38.77,.122,22.37],[38.48,.122,22.37]],0x3d5c8a);
  // The two main turbine halls meet at a stepped parapet. Each floor has
  // individual panes, mullions, lintels and a narrow raised roof lip.
  function hall(x: number,z: number,w: number,d: number,h: number,n: number,
    color: number,roof: number,glazeX = true,glazeZ = true,y = .14) {
    contact(x,z,w,d,.131);
    box(x,y+h/2,z,w,h,d,color);
    box(x,y+h,z,w+.14,.11,d+.14,steel);
    place('分区屋面',lights,roof,[x,y+h+.069,z],[w-.22,.045,d-.22]);
    const level=h/n;
    for (let i=0;i<n;i++) {
      const bottom=y+i*level;
      box(x,bottom+.055,z,w+.08,.07,d+.08,steel);
      for (const sign of [-1,1]) {
        const front=z+sign*(d/2+.03), side=x+sign*(w/2+.03);
        line([x-w/2,bottom+.13,front],[x+w/2,bottom+.13,front],0x4a89cd);
        line([side,bottom+.13,z-d/2],[side,bottom+.13,z+d/2],0x5598bd);
        for (const onX of [true,false]) {
          if ((onX && !glazeX) || (!onX && !glazeZ)) continue;
          const span=onX ? d : w;
          const count=Math.max(2,Math.round(span/1.85));
          const gap=(span-.5)/count;
          const width=gap*.59, height=Math.min(.39,level*.34);
          for (let k=0;k<count;k++) {
            const shift=-span/2+.25+gap*(k+.5);
            const X=onX ? side : x+shift, Z=onX ? z+shift : front, Y=bottom+level*.49;
            const dx=onX ? 0 : width/2, dz=onX ? width/2 : 0;
            place('窗格',lights,(k+i)%8 ? 0x265288 : 0x4284bd,[X,Y,Z],
              [onX?.05:width,height,onX?width:.05]);
            const ax=onX ? sign*.03 : 0, az=onX ? 0 : sign*.03;
            line([X-dx+ax,Y-height/2,Z-dz+az],[X+dx+ax,Y-height/2,Z+dz+az],0x459bc3);
            line([X-dx+ax,Y+height/2,Z-dz+az],[X+dx+ax,Y+height/2,Z+dz+az],0x396a8d);
            for (const t of [-1,-.33,.33,1])
              line([X+dx*t+ax,Y-height/2,Z+dz*t+az],[X+dx*t+ax,Y+height/2,Z+dz*t+az],0x4586a8);
          }
        }
      }
    }
  }
  // Recessed sectional doors, canopies and downpipes at the loading docks.
  function portal(x:number,z:number,w:number,h:number,side=false) {
    const panel=(offset:number,y:number,depth:number,width:number,height:number,d:number,c:number,lit=false)=>
      box(x+(side?depth:offset),y,z+(side?offset:depth),side?d:width,height,side?width:d,c,lit);
    panel(0,.12,.28,w+.37,.18,.78,0x37618a);
    panel(0,h/2+.14,.09,w,h,.115,0x112743);
    panel(0,h/2+.17,.16,w-.17,h-.13,.075,0x224769);
    for(let k=0;k<8;k++) panel(0,.22+h*.111*k,.218,w-.17,.021,.034,0x35688b,true);
    for(const s of [-1,1]) {
      panel(s*w/2,h/2+.14,.17,.083,h+.12,.2,steel);
      panel(s*w/2,.45,.36,.064,.57,.066,rail);
    }
    panel(0,h+.23,.35,w+.24,.082,.73,0x4074ab);
    panel(0,h+.17,.67,w+.2,.051,.048,0x4cbbef,true);
    pool(x+(side?.46:0),z+(side?0:.46),1.83,1.81,0x1266bd,.189);
  }
  portal(17.49,40.36,1.47,1.37);
  portal(19.23,40.36,1.47,1.37);
  portal(13.81,40.36,.98,1.14);
  portal(-39.21,2.04,1.53,1.75);
  portal(-36.31,1.52,1.31,1.55);
  portal(-7.58,9.38,1.49,1.37);
  portal(17.28,20.76,1.21,1.17);
  portal(9,20.81,1.19,1.48);
  portal(-24.99,34.12,2.08,1.74,true);
  hall(14.31,33.8,3.34,13.12,6.04,4,0x4a63a8,0x33598b,true,false);
  hall(19.02,33.8,6.08,13.12,3.22,3,0x3560a9,0x3a70a3,true,false);
  for (const x of [12.79,15.86,21.93]) {
    const h=x>20?3.28:6.08;
    drum(x,h*.5,40.49,.051,h,0x4b7fbe);
    for (const y of [.34,1.67,h-.14]) drum(x,y,40.49,.087,.072,sky);
  }
  // Small rooftop ducts, curbs and louvres on the plant's service side.
  function vent(x:number,y:number,z:number,w:number,d:number) {
    box(x,y+.047,z,w+.12,.094,d+.12,0x1c3e70);
    box(x,y+.156,z,w,.18,d,0x376188);
    box(x,y+.261,z,w-.085,.046,d-.08,0x102c4e,true);
    for(let k=1;k<8;k++) {
      const Z=z+d*(k/8-.5);
      box(x,y+.291,Z,w-.09,.043,d*.073,steel);
    }
    box(x,y+.29,z,w*.07,.044,d-.08,steel);
  }
  for(const z of [28.77,30.82]) vent(17.34,3.47,z,1.52,1.51);
  for(const z of [37.12,38.61]) vent(13.59,6.28,z,.88,.94);
  for(const z of [14.13,20.96]) {
    for(const x of [22.56,24.04]) vent(x,2.62,z-.87,.96,.68);
    for(let i=0;i<12;i++) {
      const X=22.89+1.19*i;
      line([X,2.619,z-1.56],[X,2.619,z+1.56],0x2a4572);
    }
  }
  for(const z of [28.04,39.76]) line([16.1,3.48,z],[21.91,3.48,z],0x4072ad);
  for(const x of [16.34,21.79]) line([x,3.48,27.52],[x,3.48,40.09],0x39689f);
  for (let i=0; i<=3; i++) {
    const h=.18+i*1.064;
    box(19.02,h,40.409,6.11,.045,.073,0x356fd8,true);
    box(22.129,h,33.8,.047,.053,13.1,0x457cac,true);
    if (i!==3) box(22.122,h+.73,33.8,.051,.066,13.1,0x14315c,true);
  }
  for (const h of [3.48,4.97,6.18]) {
    box(16.07,h,33.8,.076,.057,13.14,0x4995be,true);
    box(14.31,h,40.42,3.38,.049,.061,0x4286d1,true);
  }
  // Distinct roof finishes and raised blue fascias separate the two long
  // parallel machine halls in the oblique view and in the small preview.
  for (const [z,front] of [[14.13,false],[20.96,true]] as const) {
    const x=29.58,w=16.16,d=3.37,h=2.36;
    hall(x,z,w,d,h,2,front?0x2e6fe7:0x467b95,front?0x2a4270:0x13213e,true,true);
    for(const X of [25.31,33.82]) portal(X,z+d/2,.87,1.06);
    for(const s of [-1,1]) {
      const Z=z+s*(d/2+.072);
      box(x,2.61,Z,w+.14,.095,.067,front?0x3269d4:0x17418f,true);
      box(x,2.36,Z,w+.13,.145,.082,front?0x1a58cb:0x1f5aba,true);
      box(x,2.19,Z,w+.13,.087,.085,front?0x165ecd:0x2d65ac,true);
      box(x,.96,Z,w+.14,.063,.084,front?0x347dd4:0x2869a8,true);
      line([x-w/2,1.36,Z+s*.06],[x+w/2,1.36,Z+s*.06],front?0x2979e7:0x538bb5);
      box(x+s*(w/2+.06),2.63,z,.096,.064,d+.14,0x4271af,true);
    }
    for (let i=0;i<10;i++) {
      const X=x+(i-4.5)*(w-.48)/9;
      box(X,1.06,z+d/2+.072,.057,1.76,.052,0x3384cb);
    }
    pool(30.2,z+1.89,24,2.96,front?0x1d67ca:0x103f6b,.136);
    flood(29.6,.79,z+1.84,25,3.13,front?0x005ac9:0x002438);
    flood(37.74,.76,z,5.46,3.53,front?0x073463:0x0d5383,true);
  }
  flood(13.5,2.08,40.51,12,6,0x0a2391);
  flood(18.81,2.46,40.49,9.61,6,0x0a2798);
  flood(22.19,3.44,32.4,17,6.54,0x051934,true);
  flood(16.13,4.67,31.6,17,6,0x030f1d,true);
  pool(15.5,40.25,9,4.5,0x0058ff);
  pool(21.7,34,5,14,0x107efe);
  pool(36.8,17.5,8,13,0x144690,.14);
  pool(16.5,43.4,21,12,0x2c5ec8,.14);
  pool(19.83,44.5,6,5,0x207dbc,.57);
  pool(38.3,17.66,20,12,0x112f54,.14);
  box(19.83,.26,44.5,2.7,.31,1.35,sky);
  box(19.83,.45,44.5,2.3,.07,1.02,0x235789,true);
  box(10.82,.305,43.2,1.17,.4,5.35,0x335287);
  box(10.82,.52,43.2,.9,.04,5.02,ink,true);
  for (let i=0;i<=4;i++) {
    const z=40.7+1.23*i;
    for (const x of [10.13,11.5]) {
      box(x,.31,z,.11,.58,.11,steel);
      box(x,.61,z,.15,.09,.15,sky);
    }
  }
  for(const x of [10.15,11.52]) line([x,.63,40.7],[x,.63,45.62],sky);
  hall(34.19,28.9,4.72,3,1.55,1,0x3b62b4,0x364c78,false,false);
  box(33.42,1.85,28.9,.2,.14,3,steel);
  for(const [x,w] of [[32.68,1.21],[34.8,2.41]]) {
    box(x,1.84,28.9,w,.14,2.91,0x5972ac);
  }
  const roofVertices: number[] = [], roofColors: number[] = [];
  function curvedRoof(x: number,z: number,w: number,d: number,h: number,depth: number,c: number,open=false) {
    if (!open) {
      contact(x,z,w,d);
      box(x,h*.5,z,w,h,d,0x33579a);
      for (const dir of [-1,1]) {
        const X=x+dir*(w/2+.035);
        box(X,h*.5,z,.07,h*.79,d*.92,deep);
        for (let i=-2; i<3; i++) line([X,.07,z+i*.17*d],[X,h,z+i*.17*d],steel);
        box(x,h,z+dir*d/2,w,.095,.1,rail,true);
      }
    }
    const points: XYZ[] = [];
    for (let i=0;i<=16;i++) {
      const z0=z-d/2 + d*i/16, y=h+depth*Math.sin(Math.PI*i/16);
      points.push([x+w/2,y,z0]);
      if (i===0) continue;
      const [,prevY,prevZ]=points[i-1];
      for(const [s,j] of [[-1,0],[-1,1],[1,1],[1,1],[1,0],[-1,0]]) {
        const t=(i+j-1)/16;
        const tint = new THREE.Color(c).multiplyScalar(.39+.56*Math.cos(t*4.8)**2);
        tint.lerp(new THREE.Color(0x9bdcff),Math.max(0,(t-.5)*2)**2);
        roofVertices.push(x+s*w/2,j?y:prevY,j?z0:prevZ);
        roofColors.push(tint.r,tint.g,tint.b);
      }
      for(const s of [-1,1]) {
        const X=x+s*w/2;
        roofVertices.push(X,h,z,X,prevY,prevZ,X,y,z0);
        roofColors.push(.04,.1,.24,.04,.1,.2,.04,.1,.22);
      }
    }
    strip(points,rail);
    if(!open) flood(x,.3,z+d/2+.08,w*1.9,3.2,0x0a44e9);
  }
  curvedRoof(27.72,33.6,5.41,4.7,1.22,.33,0x416995);
  curvedRoof(26.31,28.65,3.27,2.1,1.1,.26,0x5484ac);
  curvedRoof(-42,9.6,11.8,4,1.62,.42,0x456e95);
  curvedRoof(-39.14,34.6,28.2,6.02,3.32,.35,0x325a9d);
  box(-39.14,3.48,37.61,28.24,.25,.23,ice,true);
  box(-24.96,3.56,34.6,.21,.33,6.21,ice,true);

  // Light troughs sunk into the apron and across the tank yard.
  for (const [x,z,w,d] of [[39,9.13,9.65,.31],[44.02,4.13,.31,8.25],[39,-.5,9.8,.25],
    [41.05,-5.95,10.35,.27],[41,-16.5,10.26,.31],[31.96,5.14,.21,6.9],
    [27.07,8.94,9.76,.34],[41.4,-33.76,11.31,.4]]) {
    box(x,.077,z,w,.064,d,0x284cb2,true);
    pool(x,z,w+7,d+4,0x0a1c54,.18);
  }
  // Air handling walls and small process sheds to the east.
  for (const [x,z,w,d,h] of [[2,-18.3,13.8,4.25,2.18],[11.3,-9.43,7.35,4.8,3.45],
    [26.26,-6.12,9.21,4.13,2.58],[40.84,-11.49,10.86,4.92,3.18],[40.24,-30.67,11.93,5.62,3.27]]) {
    hall(x,z,w,d,h,2,0x5794db,0x2f4b7f,false,true);
    if (z < -15) {
      box(x,h+.33,z,w+.35,.35,d+.34,deep);
      box(x,h+.53,z,w+.35,.05,d+.34,0x18254c,true);
    } else {
      const height=z < -10 ? 4.12 : 2.09;
      for(let k=0;k<8;k++) {
        const X=x+(k-3.5)*(w-.36)/8;
        box(X,h+.31,z+d*.18,(w-.57)/8,.16,d*.56,0x426f9e);
        line([X,h+.42,z-.14],[X,h+.42,z+d*.45],0x436f9d);
      }
      box(x,h+.408,z+d*.46,w+.15,.11,.14,0x91cbfa,true);
      box(x,h+height*.5,z-d*.32,w-.18,height,.63,0x3d85ef);
      for (let s=-1;s<2;s+=2) box(x+s*w/4,h+height+.18,z-d*.32,w*.43,.23,.94,0x3b72be);
      pool(x,z+d*.52,w+6,5,0x185fc6);
      box(x,h+.21,z+d/2,w+.19,.131,.22,0x92deff,true);
      box(x,h+.18,z+d/2-.79,w+.1,.15,1.44,0x417abd);
      for(const dir of [-1,1]) {
        box(x+dir*(w*.5-.06),h+height*.5,z-d*.32,.29,height+.19,.77,steel);
        box(x+dir*(w*.5-.06),h+height+.23,z-d*.32,.32,.11,.87,sky);
      }
      flood(x,h+.05,z+d/2+.15,w*1.69,3.31,0x167ffa);
      flood(x,h+height*.52,z-d*.32+.39,w*1.97,height*1.72,0x0554c8);
      for (let i=0;i<=4;i++) spark(x+w*(i/4-.5),h+.25,z+d/2+.15,ice);
    }
  }
  curvedRoof(40.92,-3.03,9.48,3.95,2.98,.35,0x3268bd);
  flood(40.65,2.62,-.89,14,3.1,0x0b56d1);
  for (let i=0;i<10;i++) {
    const X=36.57+i*.96;
    box(X,1.65,-1.02,.78,1.9,.1,0x11203a);
    box(X,2.63,-1.02,.83,.069,.12,sky);
  }
  for(let i=0;i<5;i++) {
    const x=33.12,z=4.85-i*1.18;
    box(x,.57,z,.15,1.12,.18,steel);
    box(x,1.09,z,.21,.14,.21,sky);
    bar([x-.52,1.2,z],[x+.52,1.2,z],.075,steel);
    box(x,.116,z,.38,.199,.34,steel);
  }
  for (const z of [-23.2,-38.78,-43.6]) {
    box(40,.36,z,12,.49,2.8,0x254d89);
    for (let n=0;n<3;n++) box(40,.682,z+n*.69-.69,11.9,.091,.32,0x326bc1);
  }
  for (const [x,z,w,d] of [[-17,-11,7,6],[-5,-8,6,4],[5,-5,6,4],[26,27,5,2],
    [-10,21.2,12,3],[-1,23.6,4.7,4.2],[34,-30,4,2],[-23.5,-45,9,2.5]]) {
    plinth(x,z,w,d);
    for (let i=-2;i<=2;i++) box(x,.61,z+i*d*.162,w-.25,.69,d*.144,0x305890);
  }
  // The main switch house. Split facade bands wrap the entire building.
  hall(-43.5,-10.39,14.03,24.7,7.82,3,0x5b9dda,0x36587c,false,false);
  for (const h of [1.19,4.4,6.52,7.74]) {
    box(-43.5,h,2.02,12.55,.25,.17,0x102a57,true);
    box(-36.44,h,-10.4,.17,.28,22.5,0x0f2a54,true);
    box(-43.5,h+.23,2.11,12.86,.085,.14,sky);
    box(-36.36,h+.23,-10.39,.14,.07,22.83,sky);
  }
  for (const x of [-46.57,-41.22]) {
    box(x,9.64,-11.67,3.91,3.29,22.27,0x5a9ee8);
    box(x,11.32,-11.67,4.07,.107,22.47,sky);
    box(x,11.4,-11.67,3.76,.052,22.2,0x123467,true);
    for (let i=-5;i<=5;i++) {
      box(x+1.965,9.6,-11.67+i*2.02,.09,3.11,.08,sky);
      line([x-1.9,11.45,-11.67+i*2.02],[x+1.9,11.45,-11.67+i*2.02],steel);
    }
  }
  for (let i=0;i<4;i++) {
    const X=-34.78+i*.14, Z=-1.5-i*5.8;
    box(X,2.05,Z,4.34,3.99,5.67,0x417ab5);
    box(X,4.08,Z,4.66,.135,5.92,sky);
    box(X+2.2,2.42,Z,.16,.44,5.6,0x143153);
    for(let n=0;n<6;n++) line([X+2.29,1.99,Z+n*.81-2],[X+2.29,2.86,Z+n*.81-2],steel);
  }
  for (let k=0;k<7;k++) {
    const z=1.71-k*4.03;
    box(-36.24,4.47,z,.4,8.01,.32,0x4d98ca);
    if (k%2) box(-35.97,5.59,z,.58,.81,.95,deep);
  }
  flood(-44,3.4,2.36,24,11,0x142f71);
  for (let j=0;j<6;j++) {
    const Y=1+j*1.26;
    box(-43.5,Y+.09,2.19,14.4,.058,.133,steel);
    for(const X of [-50.35,-49.9,-37.14,-36.65]) box(X,Y-.17,2.17,.097,1.35,.129,sky);
    line([-50.48,Y+.21,2.31],[-36.41,Y+.21,2.31],0x5a9ed8);
  }
  for (let i=0;i<11;i++) {
    const z=1.2-i*2.09;
    box(-32.12,2.06,z,.11,3.99,.081,steel);
    box(-36.31,7.49,z,.26,.88,.17,0x4c76aa);
    line([-36.12,4.1,z],[-36.12,7.98,z],0x659cc2);
  }
  for(let j=0;j<12;j++) {
    const x=-49.97+j*1.18;
    line([x,.34,2.291],[x,7.87,2.291],0x376fa8);
  }
  for (const x of [-46.57,-41.22]) {
    for(const z of [-20.41,-17.9]) vent(x,11.44,z,1.89,1.66);
    for(const s of [-1,1]) {
      box(x+1.99*s,9.18,-11.68,.05,.082,22.24,0x4489c3,true);
      box(x+1.99*s,10.43,-11.68,.05,.057,22.24,0x5c95c4,true);
    }
  }
  for(const z of [-2.61,-16.47]) {
    box(-43.81,11.33,z,7.73,.49,.73,0x438cb7);
    box(-43.81,11.62,z,7.91,.12,.81,sky);
  }
  flood(-36,7.1,-11,32,9,0x106da9,true);
  pool(-36.1,3.7,19,10,0x246afa);
  pool(-31,-12,12,25,0x136cbc);

  // Tapered truss mast with four legs, cross bracing and antenna platforms.
  function mast(x: number, z: number, y: number, h: number) {
    const posts = (k: number): XYZ[] => {
      const r=.78+Math.max(0,1-k/3)*.65;
      return [[x-r,y+k*h/7,z-r],[x+r,y+k*h/7,z-r],[x+r,y+k*h/7,z+r],[x-r,y+k*h/7,z+r]];
    };
    for (let k=0;k<=7;k++) {
      const corners=posts(k), above=posts(k+1);
      for (let i=0;i<4;i++) {
        const n=(i+1)%4;
        bar(corners[i],corners[n],.085,sky);
        if (k===7) {
          spark(...corners[i],0x5bafff);
          continue;
        }
        bar(corners[i],above[i],.191,0x439fff);
        bar(corners[i],above[n],.089,sky);
        line(corners[n],above[i],rail);
      }
      if (k===2 || k===7) box(x,y+h*k/7,z,2.53,.17,2.53,0x478bd0);
    }
  }
  box(-41.1,11.47,-9.86,3.81,.19,3.71,0x3c81c9);
  mast(-41.1,-9.86,11.48,12.86);
  flood(-41.1,16.2,-8.63,4.2,13,0x1270c7);
  function lattice(x: number,z: number,w: number,d: number,h: number,nx: number,nz: number,ny: number,thick: number,c: number) {
    contact(x,z,w,d);
    const x0=x-w/2,z0=z-d/2;
    for (let i=0;i<=nx;i++) for (let j=0;j<=nz;j++) {
      const X=x0+i*w/nx, Z=z0+j*d/nz;
      if (i>0 && i<nx && j>0 && j<nz) continue;
      box(X,h/2,Z,thick*1.6,h,thick*1.6,c);
      box(X,.18,Z,thick*2.8,.36,thick*2.8,steel);
      for (let k=0;k<=ny;k++) {
        const y=k*h/ny;
        const bay=(x1: number,z1: number) => {
          bar([X,y,Z],[x1,y,z1],thick*.6,c,false);
          if (k === ny) return;
          const top=(k+1)*h/ny;
          bar([X,y,Z],[x1,top,z1],thick*.35,c,false);
          bar([x1,y,z1],[X,top,Z],thick*.31,c,false);
        };
        if (i<nx && (j===0 || j===nz)) bay(X+w/nx,Z);
        if (j<nz && (i===0 || i===nx)) bay(X,Z+d/nz);
      }
    }
  }
  lattice(25.76,-21.82,7.24,7.76,10.23,5,4,5,.135,0x66a8ff);
  for (let i=0;i<3;i++) {
    const x=23.71+i*2.23;
    drum(x,4.12,-21.4,.92,7.93,0x2a509c);
    for (const y of [2.21,5.51,7.93]) ring(x,y,-21.4,.97,sky);
    conduit([[x,7.97,-21.36],[x,8.55,-21.36],[x,8.55,-28],[x,.32,-28]],.31,steel);
    spark(x,8.24,-28,ice);
  }
  for (let j=0;j<5;j++) {
    const z=-25.7+1.94*j;
    bar([22.12,10.17,z],[29.4,10.17,z],.066,sky);
    box(29.41,5.09,z,.29,10.21,.29,0x4785cb);
    spark(29.41,10.32,z,ice);
  }
  for (let j=0;j<4;j++) {
    const Z=-23.75+j*1.37;
    conduit([[29.4,5.31,Z],[32.42,5.31,Z],[32.42,.19,Z]],.206,steel);
    for (let k=0;k<3;k++) drum(32.42,.74+k*1.51,Z,.27,.101,sky);
  }
  pool(25.2,-17.6,16,16,0x195dff);
  flood(24.8,6.1,-17.84,12,13,0x0b3588);

  // Turbine, stack house and hyperbolic cooling tower.
  hall(-46,29.18,10.24,7.56,6.82,2,0x4a65d8,0x273f8b,false,false);
  box(-40.81,6.92,29.18,.17,.36,7.98,ice,true);
  flood(-45.29,5.16,33.14,14.48,6.5,0x0c2a94);
  box(-46,6.97,33.03,10.5,.23,.12,0x5496ec,true);
  function stack(x: number,z: number,y: number,h: number,r: number) {
    drum(x,y+h*.44,z,r,h*.88,0x437cf0);
    drum(x,y+h*.93,z,r*.74,h*.14,0x5ba7d6);
    drum(x,y+h+.01,z,r*.63,.023,ink);
    for (let k=0;k<5;k++) {
      const Y=y+h*(k+.31)/5;
      drum(x,Y,z,r*1.09,.12,steel);
      ring(x,Y+.063,z,r*1.07,0x65bcfa);
    }
    for (const a of [0,1.57,3.14,4.71]) {
      const X=x+Math.cos(a)*r, Z=z+Math.sin(a)*r;
      bar([X,y,Z],[X,y+h*.96,Z],r*.058,sky);
    }
    ring(x,y+h,z,r*.75,rail);
  }
  stack(-44.38,28.79,6.86,10.08,1.33);
  for(const X of [-46.6,-44.2]) {
    conduit([[X,.02,33.83],[X,4.92,33.83],[X,4.92,32.27]],.215,sky);
  }
  for(const x of [-56,-54,-26]) {
    box(x,.25,36.45,.25,.19,6.98,steel);
    box(x,.38,36.45,.15,.036,6.95,sky);
  }
  for (const x of [-50,-48,-46,-34.8,-32.41,-30,-27.8]) {
    const z=38.34;
    conduit([[x,.14,z],[x,3.21,z],[x,3.21,z-1.55]],.178,sky);
    box(x,.104,z,.55,.19,.57,steel);
  }
  // Section of the cooling tower, including its inner lining, the flared
  // throat and the separate inspection rail around the mouth.
  const tx=-30.21,tz=24.73;
  lattice(tx,tz,5.15,5.15,3.95,3,3,2,.099,0x3875b7);
  drum(tx,3.54,tz,2.34,2.04,0x2e6cbb);
  const section = [[2.37,3.43],[2.32,4.65],[2.09,5.19],[1.82,5.94],[1.72,6.35],
    [1.78,6.94],[2.12,9.75],[2.25,10.32],[2.25,10.57],[2.07,10.57],[2,10.32],
    [1.94,9.75],[1.6,6.94],[1.54,6.35],[1.62,5.94],[1.91,5.19],[2.16,4.65],[2.19,3.43],[2.37,3.43]];
  const shell = new THREE.LatheGeometry(section.map(([r,y])=>new THREE.Vector2(r,y)),48);
  const plating:number[]=[];
  for(let i=0; i<shell.getAttribute('position').count; i++) {
    const angle=Math.floor(i/section.length)*Math.PI/24, k=i%section.length;
    const shine=Math.pow(Math.max(Math.cos(angle-.41),0),44);
    const edge=Math.pow(Math.max(Math.cos(angle-1.34),0),82);
    const glow=k===4 || k===7 ? 1.72 : 1;
    const color=new THREE.Color(k>9?0x0b2359:k<5?0x154593:0x143994);
    if (k<10) {
      color.lerp(new THREE.Color(0x1588ff),shine*.81);
      color.lerp(new THREE.Color(k<6?0xe154ad:0x3361c6),edge*.38);
      color.multiplyScalar(glow);
    }
    plating.push(color.r,color.g,color.b);
  }
  shell.setAttribute('color',new THREE.Float32BufferAttribute(plating,3));
  const cooling = new THREE.Mesh(shell,new THREE.MeshBasicMaterial({vertexColors:true}));
  cooling.name='双曲线冷却塔';
  cooling.position.set(tx,0,tz);
  root.add(cooling);
  for (const [h,r] of [[3.48,2.42],[4.62,2.36],[6.38,1.81],[9.74,2.19],[10.5,2.3],[10.81,2.29]])
    ring(tx,h,tz,r,h>10?0x65b9fe:0x499be6,32);
  for (let j=0;j<24;j++) {
    const a=Math.PI*j/12;
    const p=(r: number,h: number):XYZ=>[tx+r*Math.sin(a),h,tz+r*Math.cos(a)];
    strip(section.slice(0,9).map(([r,y])=>p(r+.016,y)),j%3===0?0x3173cf:0x2250a1);
    line(p(2.26,10.5),p(2.26,10.82),0x4883af);
  }
  for (const z of [tz-2.56,tz-2.92]) bar([tx,.2,z],[tx,10.57,z],.067,steel);
  pool(tx,tz,5,5,0x1247a8,10.33);
  spark(tx-.22,10.78,tz-2.19,ice);
  spark(tx+.42,10.78,tz-2.19,ice);
  spark(tx-2.22,10.76,tz-.13,0xff66d9);
  spark(tx-2.22,10.76,tz+.14,0xff66d9);
  for (const [x,z,w,d] of [[-39.6,39.69,35.3,.35],[-22.02,28.71,.34,22.15],[-39.75,17.7,35.54,.35],[-57.4,28.74,.42,22.12]])
    box(x,.63,z,w,.33,d,0xc6f6ff,true);
  pool(-30,37,21,10,0x004aff);
  stack(-1.72,36.67,0,14.33,.43);
  flood(-1.72,8.01,37.13,2.92,13.41,0x092e88);
  stack(1.89,20.05,0,16.48,.35);
  flood(1.89,11.9,20.42,1.79,15.7,0x158ad4);
  lattice(-1,38.24,4.25,3.15,3.17,3,2,2,.071,steel);
  box(-1,3.62,38.24,4.58,1.92,3.38,0x3265ca);
  flood(-1,3.5,39.94,6.87,5.4,0x0d268c);
  for (const z of [37.62,38.74]) line([-3.32,4.59,z],[1.32,4.59,z],steel);
  for (const x of [-3.07,-1.02,1.11]) {
    line([x,4.59,36.57],[x,4.59,39.97],steel);
    box(x,3.61,39.96,.041,1.97,.047,0x4479ae);
  }
  for (let i=0;i<5;i++) {
    const X=2.3+i*.99;
    const Z=34.8;
    drum(X,2.72,Z,.36,5.42,0x357af4);
    drum(X,5.46,Z,.41,.13,sky);
    conduit([[X,5.4,Z],[X,5.83,Z],[X,5.83,32.31],[X,.21,32.31]],.21,steel);
    spark(X+.2,5.67,Z+.26,ice);
    ring(X,4.95,Z,.366,steel,14);
  }
  lattice(2.8,31.57,4.04,2.32,5.42,3,2,2,.097,0x478ffa);
  flood(4,2.68,35.21,7,8,0x0634a7);
  for (let i=0;i<3;i++) {
    const X=1.55+i*1.23;
    drum(X,4.68,31.6,.56,2.96,0x508cdc);
    drum(X,6.17,31.6,.59,.06,sky);
    spark(X,6.27,31.6,ice);
    ring(X,5.96,31.6,.57,sky,16);
  }
  // Two horizontal ducts with round end caps in the central utility trench.
  for (const z of [16.15,24.44]) {
    drum(-11.03,.49,z,.32,.94,steel);
    const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
    place('换热器',barrel,0x3764b2,[-11.03,1.03,z],[1.85,.8,1.85],q);
  }
  place('换热器',barrel,0x305697,[-11.03,1.01,20.34],[1.74,8,1.74],
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2));
  for (const x of [-13.06,-8.92]) {
    box(x,.71,20.3,.32,1.22,9.35,0x3873ba);
    line([x,1.36,15.62],[x,1.36,24.94],rail);
  }

  // Pressure vessels, inspection ports and small connecting pipes.
  function tank(x: number,z: number,h: number,r: number) {
    contact(x,z,2*r,2*r,.284);
    drum(x,.3+h*.417,z,r,.838*h,0x1a4d92);
    place('压力容器封头',cap,0x396aa1,[x,.28+h*.835,z],[r,h*.174,r]);
    drum(x,h+.29,z,.56*r,.09,0x4671a1);
    drum(x,h+.35,z,.39*r,.06,0xffffff);
    place('发光孔盖',barrel,0xf2faff,[x,h+.4,z],[.364*r,.038,.364*r]);
    for (const y of [.35,h*.81+.3,h+.33]) ring(x,y,z,y>h ? .57*r : 1.04*r,0x305781,16);
    for (const s of [-1,1]) {
      const X=x+s*r*.65, Z=z+r*.79;
      line([X,.4,Z],[X,h*.82,Z],0x417092);
    }
    if (r>1) {
      drum(x,.39,z,r*1.03,.154,0x223c67);
      drum(x,.3+h*.789,z,r*1.022,.062,0x345785);
      drum(x,.3+h*.807,z,r*1.03,.034,0x4b74ac);
      ring(x,h+.351,z,.63*r,0x6894bd);
      ring(x,h+.403,z,.4*r,rail);
      for(let n=0;n<10;n++) {
        const a=n*Math.PI*.2;
        drum(x+Math.sin(a)*r*.5,h+.366,z+Math.cos(a)*r*.5,.034,.051,rail);
      }
      const p=(a:number,b:number):XYZ=>[x+Math.sin(a)*r*1.061,b,z+Math.cos(a)*r*1.061];
      const feed:XYZ[]=[];
      for(let i=0;i<=12;i++) {
        const t=i/12;
        feed.push(p(.41+t*1.8,.47+(h*.79)*t));
      }
      conduit(feed,.052,0x6e9cb8,false,true);
      const start=feed[0];
      bar(start,[x+(start[0]-x)*.85,start[1],z+(start[2]-z)*.85],.06,steel);
      const end=feed[feed.length-1];
      bar(end,[x+(end[0]-x)*.82,end[1],z+(end[2]-z)*.82],.061,steel);
    }
    spark(x,h+.51,z);
    for(let n=0;n<3;n++) {
      const a=n*Math.PI*2/3;
      spark(x+.45*r*Math.sin(a),h+.436,z+.45*r*Math.cos(a),0x56adff);
    }
  }
  for (const [x,z,cols,rows,r,h] of [[26.84,4.26,2,3,1.24,2.12],[12.8,-25.31,1,6,.86,1.55],
    [7.31,6.85,2,2,.91,1.62],[-11.47,-8.05,2,1,1.17,2.05],[-44.8,-48,2,1,1.06,1.8],
    [-7.81,-45.04,2,2,.92,1.83],[5,-43.4,2,2,.99,1.91]]) {
    const spacing = r*2.31;
    plinth(x,z,cols*spacing+.35,rows*spacing+.35);
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
      tank(x+(i-(cols-1)/2)*spacing,z+(j-(rows-1)/2)*spacing,h,r);
    }
    for(const s of [-1,1]) {
      const X=x+s*cols*spacing/2;
      const back=z-rows*spacing*.47,front=z+rows*spacing*.47;
      conduit([[X,.17,back],[X,.58,back],[X,.58,front],[X,.17,front]],.066,0x4575a3,false);
      if (cols>1) {
        for(let j=0;j<rows;j++) {
          const Z=z+(j-(rows-1)/2)*spacing;
          bar([X,.58,Z],[X-s*.4*r,.58,Z],.069,steel);
          box(X,.33,Z,.185,.51,.209,steel);
        }
      }
    }
    pool(x,z,cols*spacing+5,rows*spacing+4,0x154c72,.29);
  }
  for (let n=0;n<6;n++) {
    const z=1.3+n*.81;
    drum(30.83,.48,z,.193,.72,sky);
    bar([30.83,.72,z],[30.41,.72,z],.116,rail);
    spark(30.83,.87,z,0x72e6ff);
  }
  conduit([[30.41,.18,1.21],[30.41,.72,1.21],[30.41,.72,5.55],[30.41,.18,5.55]],.123,sky);
  // Switchgear racks and high-voltage busbars.
  function switchyard(x: number,z: number,w: number,d: number,h: number,nx: number,nz: number) {
    plinth(x,z,w+1.25,d+1.25);
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
      const X=x+w*(i/(nx-1)-.5), Z=z+d*(j/(nz-1)-.5);
      const y=h*(1-.11*((i+j)%3));
      box(X,y*.34,Z,.42,y*.65,.42,0x418dcd);
      drum(X,y*.72,Z,.146,y*.58,sky);
      for (let k=0;k<5;k++) drum(X,y*(.45+k*.079),Z,.235,.109,0x3996d3);
      spark(X,y+.05,Z,rail);
      if (j===0) bar([X,y*.46,z-d/2],[X,y*.46,z+d/2],.076,steel);
      if (i===0) bar([x-w/2,y*.44,Z],[x+w/2,y*.44,Z],.094,sky);
    }
    pool(x,z,w+5,d+5,0x0a83d9,.28);
  }
  for(const [x,z,w,d,h,n,m] of [[14.11,3.52,1.23,5.12,4.75,2,5],[-15.49,-28.57,6.6,2.9,4.6,6,3],
    [-16.07,-44.13,4.34,4,5.06,5,4],[-2.43,-31.24,6.21,3.34,5.72,5,3],[2.4,-46.21,6.2,1.83,4.6,6,2],
    [-53,-46.64,7.4,2.88,3.32,8,3],[-34,-48.67,3.73,2.6,4.32,4,3],[-47,-38,4,2,4,4,2],
    [-9,36.5,3.28,3.18,2.6,4,3]]) switchyard(x,z,w,d,h,n,m);
  lattice(4.61,13.03,6.24,3.85,6.34,4,2,3,.116,0x337dba);
  box(4.61,6.39,13.03,6.55,.18,4.16,steel);
  curvedRoof(4.42,12.95,7.16,4.49,6.5,.367,0x6191c8,true);
  for (const z of [10.74,15.16]) box(4.42,6.51,z,7.16,.079,.083,rail,true);
  for (const x of [2.63,4.56,6.38]) {
    drum(x,2.51,12.87,.57,4.44,0x2c659c);
    drum(x,4.73,12.87,.6,.157,steel);
    for(const y of [.38,2.04,4.58]) ring(x,y,12.87,.596,sky);
    conduit([[x,4.72,12.87],[x,5.6,12.87],[x,5.6,13.97],[x,.31,13.97]],.128,sky);
  }
  hall(16.13,17.94,4.19,5.67,3.56,3,0x2d7798,0x2e5b7b,true,false);
  hall(10.85,17.86,6.36,5.83,4.73,4,0x2e7ab6,0x2c5876,true,false);
  hall(-8.72,5.94,8.84,6.83,4.78,3,0x4188e7,0x396fa8,true,true);
  for (const y of [1.27,2.47,3.66,4.79]) {
    box(10.82,y,20.85,6.42,.077,.094,0x568abc,true);
    box(14.1,y,17.88,.082,.078,5.92,0x437d91,true);
  }
  flood(10.39,2.66,20.92,8.9,7.95,0x164999);
  flood(18.28,1.28,17.74,8,4,0x044357,true);
  for (const x of [-11.72,-9.43,-7.31,-5.12]) {
    box(x,5.11,4.72,1.77,.39,3.01,steel);
    for (let i=0;i<5;i++) box(x,5.36,3.66+i*.54,1.63,.097,.17,0x2b527e);
  }
  // Steel gallery over the boiler roof, with paired circulation lines.
  grating(-7.18,2.78,2.13,8.28,5.22);
  for (let i=0;i<4;i++) {
    const x=-7.8+i*.44;
    const supply=conduit([[x,.4,-2.56],[x,5.64,-2.56],[x,5.64,7.14],[x,4.98,7.14]],.134,i%2?sky:steel);
    if(i===2) trace(supply,.134,0x5affeb);
    drum(x,5.83,4.63,.15,.66,steel);
    ring(x,6.18,4.63,.213,rail,10);
  }
  for(let i=0;i<5;i++) {
    const z=-.97+1.75*i;
    box(-6.08,5.54,z,.102,1.08,.12,rail);
    box(-7.18,6.06,z,2.3,.102,.12,sky);
    spark(-6.08,6.16,z,rail);
  }
  flood(-4.19,4.32,6.31,10.8,6.29,0x1071a1,true);
  flood(-8.05,3.32,9.47,11.9,7.43,0x124b96);
  for(let i=0;i<5;i++) {
    const X=-4.09+i*1.19;
    drum(X,2.29,15,.51,4.44,0x3f7cb3);
    drum(X,4.53,15,.54,.19,rail);
    conduit([[X,4.52,15],[X,4.87,15],[X,4.87,9],[X,.19,9]],.167,sky);
    spark(X,4.73,15,ice);
  }
  for(let j=0;j<4;j++) {
    const z=15.73+j*.4;
    conduit([[-3.56,.2,z],[-3.56,1.24,z],[7.12,1.24,z],[7.12,4.31,z],[8.47,4.31,z]],.148,sky);
  }
  // Galvanized pipe racks. Standard bays have cross-members under the
  // pipes and a braced portal at both ends and at most every 6.8 units.
  function bridge(a: XZ,b: XZ,y: number,drop=true) {
    const [x,z]=a,[u,v]=b,dx=u-x,dz=v-z,length=Math.hypot(dx,dz);
    const pt=(t:number,height:number,s:number): XYZ=>
      [x+dx*t-dz/length*s,height,z+dz*t+dx/length*s];
    const bays=Math.ceil(length/1.66);
    const frames=Math.max(1,Math.ceil(length/6.8));
    for(const sign of [-.54,.54]) {
      bar(pt(0,y,sign),pt(1,y,sign),.058,0x33618c,false);
      bar(pt(0,y+.94,sign),pt(1,y+.94,sign),.04,0x4087ba,false);
      for(let i=0;i<bays;i++) {
        const m=i/bays,n=(i+1)/bays;
        line(pt(m,y,sign),pt(n,y+.94,sign),0x36669a);
        line(pt(m,y+.94,sign),pt(n,y,sign),0x294979);
        line(pt(m,y,sign),pt(m,y+.94,sign),0x4677a7);
      }
    }
    for(let i=0;i<=frames;i++) {
      const t=i/frames;
      for(const s of [-.56,.56]) {
        const [X,,Z]=pt(t,0,s);
        box(X,.147,Z,.39,.29,.38,0x285084);
        box(X,.335,Z,.29,.126,.3,steel);
        box(X,(y+.94)/2,Z,.122,y+.94,.122,0x3a759b);
        if(i>0) line(pt(t,y-.81,s),pt(t-.71/length,y,s),steel);
        if(i<frames) line(pt(t,y-.81,s),pt(t+.71/length,y,s),steel);
      }
      bar(pt(t,y,-.67),pt(t,y,.67),.078,steel,false);
      bar(pt(t,y+.91,-.55),pt(t,y+.91,.55),.031,steel,false);
      line(pt(t,.33,-.56),pt(t,y-.13,.56),0x336397);
      line(pt(t,.33,.56),pt(t,y-.13,-.56),0x336397);
    }
    for(let i=0;i<bays;i++) bar(pt((i+.5)/bays,y,-.53),pt((i+.5)/bays,y,.53),.045,steel,false);
    for (const s of [-.315,0,.315]) {
      const start=pt(0,y+.21,s),finish=pt(1,y+.21,s);
      const low=pt(1,.26,s);
      const c=s===0?0x336499:0x24517a;
      if (drop) {
        const trunk=conduit([start,finish,low],.115,c,false);
        if(s===0 && length>=45) trace(trunk,.115,0x75eaff);
      } else bar(start,finish,.115,c);
    }
  }
  bridge([-63,38],[-63,-37],3.12,false);
  bridge([-63,-37],[23,-37],3.12,false);
  bridge([-36,-15],[15,-15],4.67);
  bridge([-28,-36],[-28,24],3.61);
  bridge([-27,20],[-5,20],2.68);
  bridge([-3.48,-15],[-3.48,8],2.61);
  bridge([-6,8],[3,8],4.42);
  bridge([-12,25],[-12,37],2.04);
  for (const s of [-.315,0,.315]) {
    conduit([[-63+s,3.33,-36.13],[-63+s,3.33,-37+s],[-62.14,3.33,-37+s]],.115,0x386a9e,false);
    conduit([[22.15,3.33,-37+s],[23+s,3.33,-37+s],[23+s,3.33,-36.11]],.115,0x386a9e,false);
  }

  // Walkways with toe boards and intermediate guardrail posts.
  function grating(x: number,z: number,w: number,d: number,h: number) {
    contact(x,z,w,d);
    box(x,h,z,w,.16,d,0x305578);
    for(const s of [-1,1]) box(x,h+.106,z+s*(d/2-.027),w,.105,.051,steel);
    for(let i=0;i<Math.ceil(d/.22);i++) {
      const Z=z-d/2+i*.22;
      line([x-w/2,h+.09,Z],[x+w/2,h+.09,Z],0x6597ac);
    }
    for(const s of [-1,1]) {
      const X=x+s*w/2;
      for (let i=0;i<=5;i++) {
        const Z=z-d/2+d*i/5;
        bar([X,i%5 ? h : .12,Z],[X,h+.75,Z],.04,sky);
        if (i===0 || i===5) box(X,.2,Z,.26,.24,.26,steel);
      }
      for(const y of [h+.35,h+.76]) line([X,y,z-d/2],[X,y,z+d/2],rail);
      for(const y of [h+.35,h+.76]) line([x-w/2,y,z+s*d/2],[x+w/2,y,z+s*d/2],rail);
    }
    for(const t of [-1,1]) bar([x-w/2,.26,z-t*d/2],[x+w/2,h,z-t*d/2],.046,steel);
  }
  function manifold(x: number, z: number, n: number, h: number, c: number) {
    const W=n*.56;
    plinth(x,z,W+.45,1.51);
    for(let i=0;i<n;i++) {
      const X=x+(i-(n-1)/2)*.56;
      drum(X,h*.58,z,.111,h,c);
      drum(X,h*.79,z,.199,.18,sky);
      box(X,h*.91,z,.24,.21,.22,steel);
      ring(X,h*1.09,z,.191,0x7ddff5,8);
      line([X-.18,h*1.09,z],[X+.18,h*1.09,z],rail);
    }
    bar([x-W*.5,h*.35,z],[x+W*.5,h*.35,z],.193,steel);
    bar([x-W*.5,h*.64,z],[x+W*.5,h*.64,z],.091,c);
  }

  // Two-level manifold between the heat exchangers and the switch house.
  grating(-2.48,11.78,2.86,4.9,2.7);
  grating(-3.55,6.4,3.74,3.84,4.24);
  grating(5.16,18.54,3.32,3.13,3.68);
  grating(9.7,21.96,3.05,1.89,3.28);
  grating(15.83,21.85,3.89,1.68,1.44);
  for(let i=0;i<4;i++) {
    const X=14.42+i*.58;
    conduit([[X,3.73,17.64],[X,4.24,17.64],[X,4.24,21.27],[X,1.17,21.27]],.116,i%2?sky:steel);
    drum(X,2.51,21.27,.155,.18,rail);
    ring(X,2.63,21.27,.178,sky,8);
    spark(X,3.94,21.32);
  }
  flood(15.58,2.92,21.69,6.47,5.75,0x00698b);
  flood(9.68,3.05,22.99,6.38,5.25,0x086985);
  for(let i=0;i<3;i++) {
    const x=-3.03+i*1.51;
    drum(x,1.63,16.83,.46,3.11,0x4a80ae);
    ring(x,2.89,16.83,.48,rail);
    conduit([[x,3.08,16.83],[x,3.74,16.83],[x,3.74,14.32]],.125,sky);
  }
  flood(-.68,3.43,17.38,9.1,7.44,0x116689);
  grating(-15.08,30.32,2.7,3.53,1.66);
  manifold(16.6,21.85,4,1.19,sky);
  manifold(9.62,21.93,6,1.92,sky);
  manifold(2.31,18.91,6,2.49,sky);
  manifold(-3.05,4.14,7,2,sky);
  manifold(-17.5,31.12,4,1.75,sky);
  manifold(-32.9,8.68,6,1.92,steel);
  manifold(15.03,-14.25,5,1.33,steel);
  manifold(30.4,-15.37,6,1.33,steel);
  for(let i=0;i<4;i++) {
    const z=10.8+i*.63, X=-3.74+i*.48, H=5.25+.25*(i%2);
    conduit([[X,1.23,z],[X,H,z],[X,H,7.18],[X,4.25,7.18]],.144,i%2?steel:sky);
    conduit([[.8+i*1.52,3.7,15.35],[.8+i*1.52,3.7,18.12],[3.28+i*.42,3.7,18.12],
      [3.28+i*.42,.61,18.12]],.114,i%2?sky:steel);
    const feeder=conduit([[8.36,4.96,16.78+i*.42],[8.36,5.47,16.78+i*.42],[10.49-i*.42,5.47,16.78+i*.42],
      [10.49-i*.42,5.47,21.93],[10.49-i*.42,.5,21.93]],.126,i%2?sky:steel);
    if(i===0) trace(feeder,.126,0x6fffee);
    conduit([[-1.73,.37,z],[-1.73,2.04,z],[2.18,2.04,z],[2.18,5.29,z],[6.33,5.29,z],
      [6.33,.43,z]],.126,steel);
  }
  for(const [x,y,z,w] of [[15.31,3.94,19.49,2.56],[9.91,5.16,19.4,2.22],[-7.19,5.31,1.29,2.17]]) {
    box(x,y+.09,z,w,.18,.21,steel);
    for(const s of [-1,1]) box(x+s*w*.425,y+.07,z,.117,.44,.19,sky);
  }
  for(const [x,z] of [[-2.29,12.26],[2.91,17.92],[9.64,20.88],[-3.3,5.2],[16,21.74],[6.4,17.97]])
    pool(x,z,8,7,0x177ca1,.26);
  for(const [x,z,w,d] of [[-23,3.18,2,8.49],[-16.15,7.63,5.21,3.1],[-21.7,-19.34,6.1,4.1],
    [-35.27,-31.71,8.24,4.1],[3.84,-11.27,6.18,4.1],[23.3,-38.46,12,3.8],[20.94,-45.5,11,3.6],
    [-55.76,-6.24,3.84,8.7],[-51.29,4.62,7.41,2.91],[-19.7,34.63,5.67,2.44],[-4.02,27.19,5.68,3.42],
    [9.87,35.56,3.24,7.54],[-36.7,27,4.1,2.41]]) {
    plinth(x,z,w,d);
    for(let i=0;i<4;i++) {
      const Z=z+d*(i-1.5)/4;
      bar([x-w*.45,.46,Z],[x+w*.45,.46,Z],Math.min(.25,d*.09),0x295b86);
      line([x-w*.45,.71,Z],[x+w*.45,.71,Z],0x355574);
    }
    for(const s of [-1,1]) box(x+s*w*.44,.34,z,.21,.51,d-.17,steel);
  }
  // Service connections in the inner courtyards and the low yard beyond the
  // switch house are also present when the camera travels behind the hall.
  bridge([-28,3],[-13.26,3],2.27,false);
  box(-13.28,2.82,3,.33,1.28,1.51,steel);
  box(-13.48,2.82,3,.09,1.1,1.31,deep);
  bridge([-22,-28],[-22,3],2.88);
  bridge([-27,15],[-13,15],1.89);
  bridge([-61,-24],[-36,-24],2.9);
  bridge([23,-37],[23,-25.78],3.12);
  for (let i=0;i<3;i++) {
    const z=-4.84+i*.47;
    conduit([[-31.93,2.32,z],[-20.45,2.32,z],[-20.45,2.32,-10.8+i*.39],
      [-17.97,2.32,-10.8+i*.39],[-17.97,.42,-10.8+i*.39]],.149,0x3d658c);
    const returnLine=conduit([[-25.5,.48,6.92+i*.49],[-25.5,2.8,6.92+i*.49],[-13.69,2.8,6.92+i*.49],
      [-13.69,1.74,6.92+i*.49],[-10.12,1.74,6.92+i*.49]],.135,0x385a7c);
    if(i===1) trace(returnLine,.135,0x75ddff);
    conduit([[-6.14,1.36,10.81+i*.51],[-15.45,1.36,10.81+i*.51],[-15.45,.46,10.81+i*.51]],.156,0x375679);
    conduit([[5.9+i*.59,.5,26],[5.9+i*.59,1.83,26],[5.9+i*.59,1.83,32.34],[5.9+i*.59,.5,32.34]],.143,0x365982);
  }
  for (const [x,z,w,d,h] of [[-50.36,-28.71,9,3.8,2.13],[-53.15,21.22,5.6,3.22,2.25],
    [-15.83,39.4,7.1,2.83,1.4],[-26.52,-49.14,8.26,3.1,1.36],[-38.63,-42.28,6.16,2.82,1.82],
    [12.04,-39.72,7.4,3.29,1.86],[-15.84,1.66,6.1,3.15,1.54],[-31.7,-31.25,5.39,2.76,1.92]]) {
    hall(x,z,w,d,h,1,0x2d5e8b,0x223f64,true,true);
    for(const s of [-1,1]) box(x+s*w*.22,h+.43,z,w*.34,.37,d*.57,0x284e86);
  }
  for (const [x,z] of [[-33.5,-19.3],[-35.38,-1.22],[-41.6,12.04],[-22.44,1.51],[4.26,1.21],[31.8,-28.41]]) {
    drum(x,1.42,z,.114,2.81,steel);
    box(x,2.82,z,.32,.21,.36,sky);
    spark(x,3.05,z);
    pool(x,z,5,5,0x164c7e,.12);
  }

  for (const [x,z] of [[-48.91,-54.2],[-40.31,-42.21],[-13.1,-41.41],[13,-34.8],[37.7,-37.71]]) {
    for (let i=0;i<3;i++) {
      const X=x+i*.63;
      drum(X,1.43,z,.141,2.85,sky);
      drum(X,3.2,z,.055,.78,rail);
      if(!i) spark(X,3.64,z);
    }
  }
  for(const [x,z,h] of [[29.05,-17.69,10.27],[22.51,-17.69,10.28],[4.25,15.08,6.31],[-50.48,2.56,7.81]]) {
    for (const s of [-1,1]) bar([x+s*.32,.2,z],[x+s*.32,h+.21,z],.037,sky);
    for(let i=0;i<=h/.34;i++) {
      const y=.22+i*.34;
      line([x-.32,y,z],[x+.32,y,z],0x89d0ef);
    }
  }
  for(const z of [-41.8,-34.4]) {
    const x=39.72;
    for (let j=0;j<6;j++) box(x-4.7+j*1.84,.62,z,1.65,.22,1.68,0x3e72ac);
    for (const X of [34.3,45.15]) box(X,.51,z,.16,.98,2.29,sky);
  }
  for(const [x,z,w,d] of [[-58,-47,7,5],[-20.44,42.84,6,2],[-35.3,6.45,7.6,2.1],[9.6,27.8,5.66,3.34],
    [29.8,-42.54,5.77,5.22],[-51.89,16.12,8.27,2.09],[-43.22,-34.15,6.1,2.5]]) {
    plinth(x,z,w,d);
    for (let k=0;k<4;k++) {
      const X=x+(k-1.5)*w/4;
      box(X,.57,z,w*.202,.62,d-.34,0x295699);
      line([X,.89,z-d*.43],[X,.89,z+d*.43],0x3c79ab);
    }
  }
  // Utility cabinets on the rear side of the east heat-exchanger walls.
  for (const [x,z,w,d] of [[26.26,-9.12,8.93,1.02],[40.84,-14.73,10.39,1.21],[11.3,-12.57,7.19,1.17]]) {
    plinth(x,z,w+.29,d+.29);
    for (let i=0;i<5;i++) {
      const X=x+w*((i+.5)/5-.5);
      box(X,.87,z,w*.187,1.24,d,0x2b5d8c);
      box(X,.81,z-d/2-.026,w*.157,.76,.06,0x13294e);
      for (let k=0;k<4;k++) {
        const y=.55+k*.15;
        line([X-w*.077,y,z-d/2-.07],[X+w*.077,y,z-d/2-.07],steel);
      }
      spark(X,1.32,z-d/2-.04,0x55b5f8);
    }
  }
  for (const [name,batch] of batches) {
    const material = name==='接触阴影'
      ? new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
      : batch.geometry === spot
      ? new THREE.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
      : new THREE.MeshBasicMaterial({
        map: batch.geometry===solids ? finish('facade') : name==='分区屋面' ? finish('roof') :
          name==='窗格' ? finish('glass') : null,
        vertexColors:batch.geometry.hasAttribute('color') && name!=='发光孔盖',
      });
    const mesh = new THREE.InstancedMesh(batch.geometry,material,batch.matrices.length);
    mesh.name = name;
    if(name==='接触阴影') mesh.renderOrder=-1;
    batch.matrices.forEach((m,i)=>{
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,batch.colors[i]);
    });
    root.add(mesh);
  }
  function coloredGeometry(vertices: number[],colors: number[]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    return geometry;
  }
  const runs=coloredGeometry(sweepPos,sweepRGB);
  runs.setIndex(sweepIndex);
  const piping = new THREE.Mesh(runs,new THREE.MeshBasicMaterial({vertexColors:true}));
  piping.name='循环管网 · 弯头与支管';
  root.add(piping);
  const vaults = new THREE.Mesh(coloredGeometry(roofVertices,roofColors),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  vaults.name='拱形屋面';
  root.add(vaults);
  const wiring = new THREE.LineSegments(coloredGeometry(lines,lineColors),
    new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.72}));
  wiring.name = '边线与桥架';
  root.add(wiring);
  const beacons = new THREE.Points(coloredGeometry(glints,glintColors),
    new THREE.PointsMaterial({vertexColors:true,transparent:true,size:.26,depthWrite:false}));
  beacons.name = '设备灯与定位点';
  root.add(beacons);
  const bloom = new THREE.Points(coloredGeometry(bulbs,bulbColors),new THREE.PointsMaterial({
    size:4.82,map:falloff,vertexColors:true,depthWrite:false,transparent:true,opacity:.365,blending:THREE.AdditiveBlending,
  }));
  bloom.name='设备灯光晕';
  root.add(bloom);
  const native = root.children.slice();
  inspection.attach(flows,runs);
  root.add(flows);
  let day: ReturnType<typeof daylightPlant> | undefined;
  const pitch = THREE.MathUtils.degToRad(21);
  const side = 104*Math.cos(pitch)/Math.SQRT2;
  return {
    root,
    camera: {
      eye: [side,104*Math.sin(pitch),side], target: [0,0,0],
      fov: 2*THREE.MathUtils.radToDeg(Math.atan(304/840)), aspect: 1080/608,
    },
    inspection,
    anchors: [[-33,4.4,2.2],[19.1,4,28.2],[24,4.2,-3.5]],
    background: '#0a121f',
    fog: {color:'#0a121f',near:124,far:254},
    setStyle(palette:ScenePalette|null,style:SceneStyle) {
      const sunlight=style==='physical';
      flows.visible=!sunlight;
      inspection.setStyle(palette);
      if(sunlight && !day) day=daylightPlant(root,native,border,linework);
      if(day) { day.scene.visible=sunlight; day.tint(palette); }
      for(const object of native) object.visible=!sunlight;
    },
    update(elapsed) {
      beacons.material.opacity=.82+.15*Math.sin(elapsed*2.2);
      if(day?.scene.visible) day.clock.value=elapsed;
      if(flows.visible) inspection.update(elapsed);
      if(flows.visible) for(const advance of pulses) advance(elapsed);
    },
  };
}


type PipeRun={points:XYZ[];r:number;curved:boolean};

// A separate sweep for the close views. The tube uses analytic radial normals
// and axial UVs, so the light stays continuous through the bends and the
// insulation jackets meet around the entire circumference.
function physicalRuns(runs:PipeRun[]) {
  const pos:number[]=[],norm:number[]=[],uv:number[]=[],index:number[]=[];
  const axis=new THREE.Vector3(),n=new THREE.Vector3(),bitangent=new THREE.Vector3();
  const from=new THREE.Vector3(),to=new THREE.Vector3();
  for(const {points,r,curved} of runs) {
    const route=points.map(p=>new THREE.Vector3(...p)),path=[route[0]];
    const sides=r<.1?8:r<.14?12:16;
    for(let i=1;i<route.length-1;i++) {
      if(curved) {path.push(route[i]);continue;}
      const a=route[i-1],b=route[i],c=route[i+1];
      const cut=Math.min(r*2.45,a.distanceTo(b)*.43,b.distanceTo(c)*.43);
      const head=a.clone().sub(b).setLength(cut).add(b);
      const foot=c.clone().sub(b).setLength(cut).add(b);
      const elbow=new THREE.QuadraticBezierCurve3(head,b,foot);
      path.push(...elbow.getPoints(r<.1?4:8));
    }
    path.push(route[route.length-1]);
    let length=0;
    for(let k=0;k<path.length;k++) {
      const p=path[k],start=pos.length/3;
      if(k>0) length+=p.distanceTo(path[k-1]);
      from.subVectors(p,path[Math.max(0,k-1)]).normalize();
      to.subVectors(path[Math.min(path.length-1,k+1)],p).normalize();
      axis.addVectors(from,to).normalize();
      if(k===0) n.set(0,Math.abs(axis.y)>.84?0:1,Math.abs(axis.y)>.84?1:0);
      n.addScaledVector(axis,-n.dot(axis)).normalize();
      bitangent.crossVectors(axis,n);
      for(let j=0;j<=sides;j++) {
        const t=2*Math.PI*j/sides,c=Math.cos(t),s=Math.sin(t);
        const x=n.x*c+bitangent.x*s,y=n.y*c+bitangent.y*s,z=n.z*c+bitangent.z*s;
        pos.push(p.x+r*x,p.y+r*y,p.z+r*z);
        norm.push(x,y,z);uv.push(j/sides,length);
        if(k && j<sides) {
          const b=start+j,a=b-sides-1;
          index.push(a,a+1,b+1,a,b+1,b);
        }
      }
      if(!k||k===path.length-1) {
        for(let j=1;j<sides-1;j++) index.push(start,start+j+(k?0:1),start+j+(k?1:0));
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  return geo;
}

// Tileable surface masks. R carries fissures and repairs, G contains oxide
// run-off trails, B stores the fine aggregate of concrete and zinc plating.
function weatheredFinish() {
  const size=768;
  const data=new Uint8Array(size*size*4).fill(255);
  let seed=763;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const pixel=(x:number,y:number)=>4*((Math.round(x)+size*4)%size+size*((Math.round(y)+size*4)%size));
  for(let i=2;i<data.length;i+=4) data[i]=103+random()*114;
  function split(x:number,y:number,a:number,n:number,child:boolean) {
    const value=(child?125:42)+random()*47;
    for(let i=0;i<n;i++) {
      a+=random()*.41-.205;
      x+=Math.cos(a);y+=Math.sin(a);
      const k=pixel(x,y);
      data[k]=value;
      data[pixel(x+1,y)]=Math.min(data[pixel(x+1,y)],value+56);
      if(random()<.065) data[pixel(x,y+1)]=value;
      if(!child&&random()<.036) split(x,y,a+1.26,Math.floor(random()*42+8),true);
    }
  }
  for(let i=0;i<45;i++) split(random()*size,random()*size,random()*6.28,Math.floor(32+random()*167),false);
  for(let i=0;i<830;i++) {
    const x=random()*size,y=random()*size,h=5+random()**2*90,w=1+random()*6;
    const fill=22+random()*120;
    for(let j=0;j<h;j++) {
      const edge=w*(1-j/h)*(.63+.38*random());
      for(let k=-edge;k<=edge;k++) {
        const at=pixel(x+k,y-j)+1;
        data[at]=Math.max(0,data[at]-fill*(1-Math.abs(k)/(edge+1))*(1-j/h));
      }
    }
  }
  for(let i=0;i<9100;i++) {
    const x=random()*size,y=random()*size,v=random()<.6?35:242;
    for(let j=0;j<random()*8;j++) data[pixel(x+random()*2,y+random()*2)+2]=v;
  }
  const tex=new THREE.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}

// The plant is static. Project its triangles once into a height atlas along
// the sun vector, so orbiting the camera doesn't require another depth pass.
function sunlightAtlas(group: THREE.Group) {
  const size=2048;
  const field=new Float32Array(size*size).fill(-5);
  const v=new THREE.Vector3(),m=new THREE.Matrix4();
  const coords=new Float32Array(65536*3);
  group.updateMatrixWorld(true);
  for(const mesh of group.children) {
    if(!(mesh instanceof THREE.Mesh) || mesh.userData.noShadow) continue;
    const pos=mesh.geometry.getAttribute('position'),idx=mesh.geometry.index?.array;
    const num=idx ? idx.length : pos.count;
    const count=mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
    const work=pos.count*3>coords.length ? new Float32Array(pos.count*3) : coords;
    for(let k=0;k<count;k++) {
      if (mesh instanceof THREE.InstancedMesh) mesh.getMatrixAt(k,m);
      else m.copy(mesh.matrixWorld);
      for(let i=0;i<pos.count;i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(m);
        work[3*i]=(v.x+2.31*v.y+82)*(size/150);
        work[3*i+1]=(v.z+.76*v.y+76)*(size/150);
        work[3*i+2]=v.y;
      }
      for(let i=0;i<num;i+=3) {
        const a=(idx?idx[i]:i)*3,b=(idx?idx[i+1]:i+1)*3,c=(idx?idx[i+2]:i+2)*3;
        const x=work[a],z=work[a+1],bx=work[b],bz=work[b+1],cx=work[c],cz=work[c+1];
        const det=(bx-x)*(cz-z)-(bz-z)*(cx-x);
        if(Math.abs(det)<.001) continue;
        const left=Math.max(0,Math.ceil(Math.min(x,bx,cx)-.5)),right=Math.min(size-1,Math.floor(Math.max(x,bx,cx)-.5));
        const low=Math.max(0,Math.ceil(Math.min(z,bz,cz)-.5)),high=Math.min(size-1,Math.floor(Math.max(z,bz,cz)-.5));
        for(let j=low;j<=high;j++) for(let l=left;l<=right;l++) {
          const dx=l+.5-x,dz=j+.5-z;
          const u=(dx*(cz-z)-dz*(cx-x))/det;
          const w=((bx-x)*dz-(bz-z)*dx)/det;
          if(u<0||w<0||u+w>1) continue;
          const y=work[a+2]*(1-u-w)+work[b+2]*u+work[c+2]*w;
          const n=j*size+l;
          if(y>field[n]) field[n]=y;
        }
      }
    }
  }
  const texture=new THREE.DataTexture(field,size,size,THREE.RedFormat,THREE.FloatType);
  texture.needsUpdate=true;
  return texture;
}

const plantVertex = `
varying vec3 p,n,base,part,origin;
varying vec2 faceUV;
uniform vec3 surface;
void main() {
  vec4 point = vec4(position,1.);
  vec3 N = normal;
  faceUV = uv;
  base = surface;
  part=vec3(0.);origin=vec3(0.);
  #ifdef USE_INSTANCING
    point=instanceMatrix*point;
    mat3 im=mat3(instanceMatrix);
    origin=instanceMatrix[3].xyz;
    part=vec3(length(im[0]),length(im[1]),length(im[2]));
    N=im*(N/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
    base*=instanceColor;
  #endif
  p=(modelMatrix*point).xyz;
  n=normalize(mat3(modelMatrix)*N);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const plantFragment = pbrCode + `
varying vec3 p,n,base,part,origin;
varying vec2 faceUV;
uniform sampler2D shadeMap, gritMap, foliage, wear;
uniform float kind;
float dust(vec2 x) { return texture2D(gritMap,x*(1./256.)).r; }
float stain(vec2 p) {
  return dust(p)*.49+dust(p*2.21)*.26+dust(p*5.03)*.16+dust(p*11.3)*.09;
}
float shadow(vec3 point) {
  vec2 uv=(point.xz+vec2(2.31,.76)*point.y+vec2(82.,76.))/150.;
  if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1)))) return 1.;
  // Blend depth comparisons rather than interpolating heights across a
  // silhouette. The quadratic kernel remains continuous at texel borders.
  vec2 samplePoint=uv*vec2(textureSize(shadeMap,0))-.5;
  ivec2 cell=ivec2(floor(samplePoint+.5));
  vec2 t=samplePoint-vec2(cell);
  vec2 a=.5*(.5-t)*(.5-t), b=.75-t*t;
  vec3 wx=vec3(a.x,b.x,1.-a.x-b.x),wz=vec3(a.y,b.y,1.-a.y-b.y);
  float s=0.;
  for(int i=0;i<3;i++) for(int j=0;j<3;j++) {
    float height=texelFetch(shadeMap,cell+ivec2(i-1,j-1),0).r;
    s+=smoothstep(-.087,.039,point.y+.042-height)*wx[i]*wz[j];
  }
  return s;
}
float lineAt(float x,float width) {
  float aa=max(fwidth(x),.001);
  float t=abs(fract(x+.5)-.5);
  return (1.-smoothstep(max(0.,width-aa*.5),width+.5*aa,t))*(1.-smoothstep(.42,1.,aa));
}
void main() {
  if(kind==9.) {
    float fade=exp(-19.*dot(faceUV-.5,faceUV-.5));
    gl_FragColor=vec4(base,.37*fade);
    return;
  }
  if(kind==8.) {
    float fade=smoothstep(.04,.5,distance(faceUV,vec2(.5)));
    float horizon=smoothstep(110.,260.,length(cameraPosition-p));
    gl_FragColor=vec4(.009,.007,.004,.61*(1.-fade)*(1.-horizon));
    return;
  }
  vec3 N=normalize(n);
  if(!gl_FrontFacing) N=-N;
  vec3 L=normalize(vec3(-2.31,1.,-.76));
  vec3 E=normalize(cameraPosition-p);
  vec3 R=reflect(-E,N);
  vec3 col=base,lit=vec3(0.);
  float h=length(cameraPosition-p);
  float direct=max(dot(N,L),0.);
  float sun=shadow(p+.058*N);
  float spec=.022;
  vec2 wall=vec2(abs(N.x)>abs(N.z)?p.z:p.x,p.y);
  vec2 coord=abs(N.y)>.63?p.xz:wall;
  
  float grain=dust(coord*15.);
  float weather=stain(coord*.97);
  float damp=stain(coord*.27);
  float streak=stain(wall*vec2(7.8,.59));
  vec3 skin=texture2D(wear,coord*vec2(.16,.153)).rgb;
  col*=.71+.22*grain+.31*weather+.39*(skin.b-.62);
  if(kind==1.||kind==10.) {
    spec=.64;
    vec2 chimney = p.xz-vec2(-44.38,28.79);
    float level=-1.;
    if(dot(chimney,chimney)<2.41) level=(p.y-6.86)/10.08;
    if(distance(p.xz,vec2(-1.72,36.67))<.51) level=p.y/14.33;
    if(distance(p.xz,vec2(1.89,20.05))<.44) level=p.y/16.48;
    if(level>.0) {
      col=level>.465 && fract((level-.465)*5.59)<.5 ? vec3(.44,.065,.031) : vec3(.62,.6,.53);
      col*=.49+.45*streak+.52*weather;
      if(level>.998 && N.y>.85) col=vec3(.02,.02,.021);
      spec=.08;
    }
    if(kind==10.) {
      float weld=lineAt(faceUV.y*.82,.012);
      float lap=lineAt(faceUV.x-.11,.014);
      float bead=lineAt(faceUV.y*.82+.014,.006);
      col*=.97-.25*weld-.19*lap+.26*bead;
      col*=.88+.21*dust(vec2(faceUV.y*52.,.5));
      float index=abs(fract(faceUV.y*.29)-.5);
      if(index<.027) col*=vec3(.32,.5,.55);
      if(index<.019) col=mix(col,vec3(.138,.243,.241),.8);
    }
    float rust=smoothstep(.6,.8,streak*.34+weather*.21+grain*.18+(1.-skin.g)*.61);
    col=mix(col,vec3(.19,.071,.024),rust);
    float gallery=stain(vec2(atan(R.x,R.z)*13.,R.y*6.));
    float reflection=.22+.83*smoothstep(-.18,.19,R.y)+.51*pow(max(0.,1.-abs(R.y-.06)),8.);
    reflection*=.84+.32*gallery+.13*lineAt(R.y*5.1,.035);
    col*=reflection;
    col+=.08*smoothstep(.2,1.,R.y)*vec3(.59,.73,.95);
    spec*=1.-rust;
    // Under the pipe bridge the painted iron sees a bright strip of sky
    // and broken reflections from nearby rails. The enamel wears at edges.
    if(h<18.){
      vec2 pitting=coord*46.;
      float chips=stain(pitting)*.5+dust(pitting*3.1)*.18+grain*.32;
      float fres=pow(1.-abs(dot(N,E)),3.);
      float worn=smoothstep(.64,.91,chips)*(.29+.71*fres);
      col=mix(col,vec3(.44,.357,.262),worn*.42);
      float film=exp(-abs(R.y-.43)*16.)*(.37+.63*gallery);
      vec3 stripe=vec3(.68,.815,.98)*film;
      float falloff=1.-smoothstep(10.,18.,h);
      lit+=spec*falloff*(stripe*.29+vec3(.113,.137,.17)*fres);
    }
  } else if(kind==12.) {
    vec2 s=(faceUV-.5)*vec2(part.z,part.y);
    float mesh=max(lineAt(s.x*4.2,.063),lineAt(s.y*2.68,.045));
    mesh=max(mesh,lineAt(s.x/.94,.032));
    if(mesh<.21) discard;
    col*=.34+mesh*.67;
  } else if(kind==11.) {
    float grating=max(lineAt(p.x*14.6,.11),lineAt(p.z*4.8,.035));
    col=mix(vec3(.048,.057,.065),col,grating);
    spec=.25*grating;
  } else if(kind==2.) {
    vec2 uv=faceUV;
    float pane=floor(uv.x*3.);
    float office=dust(origin.xz*17.+origin.y*3.9);
    float blind=dust(origin.zx*23.+vec2(origin.y,pane));
    float frame=max(lineAt(uv.x*3.,.022),lineAt(uv.y,.035));
    float skirt=smoothstep(.0,.11,min(uv.y,1.-uv.y));
    float bars=lineAt(uv.y*12.,.09)*step(.27,blind);
    float mirrored=stain(vec2((R.x+R.z)*41.,R.y*16.));
    vec3 sky=mix(vec3(.027,.066,.098),vec3(.4,.56,.68),smoothstep(-.36,.36,R.y));
    col=sky*(.41+.35*mirrored+uv.y*.24)*(.64+.36*skirt);
    col=mix(col,vec3(.136,.17,.192),frame);
    float fluorescent=step(.75,office)*(.34+.56*blind);
    lit=mix(vec3(.012,.029,.049)*blind,vec3(.96,.42,.116),fluorescent);
    lit*=(1.-frame)*(.48+.52*skirt)*(.62+.38*uv.y)*(1.-.23*bars);
    lit+=vec3(.046,.064,.08)*pow(1.-abs(dot(E,N)),3.);
    spec=.31;
  } else if(kind==3.) {
    vec2 uv=p.xz*.24+.007*(weather-.5);
    vec2 d=abs(fract(uv)-.5);
    float joint=max(d.x,d.y);
    col*=.73+.28*dust(floor(uv)+.5);
    col*=1.-.31*smoothstep(.478,.499,joint);
    col*=.71+.5*damp;
    col*=.45+.55*skin.r;
    col*=.72+.45*skin.b;
    col*=1.-.09*lineAt(uv.y-.006,.003);
    float tar=smoothstep(.56,.74,weather*.65+damp*.35);
    col*=1.-tar*.63;
    spec+=tar*.54;
  } else if(kind==4.) {
    float grass=stain(p.xz*.064);
    col=mix(vec3(.044,.068,.031),vec3(.21,.166,.081),smoothstep(.28,.72,grass));
    col*=(.17+weather*1.49)*(.36+damp*1.28)*(.59+.83*grain);
    vec2 outer=abs(p.xz+vec2(9.,5.));
    float d=abs(max(outer.x-70.,outer.y-62.));
    if(d<2.6+.24*(weather-.5)) {
      col=vec3(.062,.063,.065)*(.24+.57*weather+.81*grain);
      col*=.67+.42*smoothstep(.21,.53,abs(d-1.21));
      if(d>2.29 && d<2.37) col=vec3(.48,.46,.43)*weather;
      if(d<.091&&fract((p.x+p.z)*.14)>.51) col=vec3(.69,.49,.18)*weather;
    }
  } else if(kind==5.) {
    vec4 leaf=texture2D(foliage,faceUV);
    if(leaf.a<.47) discard;
    col*=leaf.rgb*(.21+1.3*faceUV.y)*(.43+1.09*dust(faceUV*118.));
    direct=.053+.72*max(.0,dot(L,N))+.27*faceUV.y;
    sun=.37+.63*sun;
    spec=.0;
  } else if(kind==6.) {
    if(N.y<.2) col*=.35+streak*.86;
    else {
      float across=part.x<part.z?p.x:p.z;
      float along=part.x<part.z?p.z:p.x;
      float folded=lineAt(across*4.85,.082);
      float rim=lineAt(across*4.85+.074,.045);
      float seam=lineAt(along*.76,.017);
      col*=.61+.51*weather+.2*skin.b;
      col*=1.-.38*folded+.38*rim-.22*seam;
      col=mix(col,vec3(.153,.058,.018),smoothstep(.61,1.,damp*.46+weather*.54+(1.-skin.g)*.45));
      spec=.15+.26*grain+.32*rim;
    }
  } else {
    if(N.y<.75) {
      float edge=min(faceUV.y,1.-faceUV.y);
      col*=.66+.35*streak+.12*grain;
      if(part.y>.9 && max(part.x,part.z)>1.05) {
        float panel=lineAt(wall.x*.71,.016);
        float rib=lineAt(wall.x*6.39,.106);
        float folded=lineAt(wall.x*6.39-.1,.052);
        float anchor=lineAt(wall.x*1.42,.019)*lineAt(wall.y*1.78,.023);
        col*=1.-.26*panel-.17*rib+.21*folded-.44*anchor;
        col*=.91+.09*dust(vec2(floor(wall.x*1.42)+.5,2.));
        spec+=.052*folded;
      }
      col*=.56+.44*smoothstep(.0,.156,edge);
      col*=.48+.52*smoothstep(.08,1.46,p.y);
      float rust=smoothstep(.37,.72,(1.-skin.g)*.7+streak*.16+weather*.15+(1.-edge)*.086);
      col=mix(col,vec3(.127,.049,.017),rust*.46);
    } else if(p.y<.09) {
      float wheel=abs(abs(faceUV.x-.5)-.25);
      col*=.43+.49*weather+.66*damp;
      col*=.21+.79*skin.r;
      col*=.65+.57*skin.b;
      col*=1.-.35*lineAt(wall.x*.436,.012)*smoothstep(.6,.81,damp);
      col*=.67+.33*smoothstep(.041,.13,wheel);
      if(part.x<1.45 && part.z>3.4) {
        float s=abs(faceUV.x-.5)*part.x;
        float t=faceUV.y*part.z;
        float width=max(.009,fwidth(s));
        float frame=(1.-smoothstep(.006,.021+width*.39,abs(s-part.x*.45)))*min(1.,.018/width);
        float stripe=lineAt(t*.744,.181)*(1.-smoothstep(.012,.024,s));
        float fade=(.31+.39*weather)*skin.r*smoothstep(.23,.53,skin.b);
        col=mix(col,vec3(.67,.61,.47),max(frame,stripe)*fade);
        col*=1.-.23*smoothstep(.433,.5,abs(faceUV.x-.5));
      }
      spec=.26;
    } else col*=.67+.51*weather;
  }
  vec3 ambient=mix(vec3(.109,.123,.161),vec3(.253,.342,.443),.49+.5*N.y);
  vec3 rgb=col*(ambient+sun*direct*vec3(2.31,1.17,.49));
  rgb+=vec3(1.,.64,.31)*sun*spec*pow(max(0.,dot(normalize(L+E),N)),36.);
  rgb*=.66+.34*smoothstep(.05,2.8,p.y+1.32*N.y);
  // Retain local paint, hazard markings and weld beads. The scanned
  // materials supply the substrate, relief and spatial reflectance.
  if(pbrReady>.5 && kind!=5. && kind!=7. && kind!=12. && h<115.){
    bool alloy=kind==1.||kind==6.||kind==10.||kind==11.;
    bool poured=kind==3.;
    bool grass=kind==4.;
    bool paving=kind==0.&&p.y<.115;
    float weight=1.-smoothstep(56.,115.,h);
    float material=alloy?2.:grass?3.:paving?0.:1.;
    vec2 tex=coord;
    if(material==1.) {
      // Modulate the mapping across long wall runs without moving the seams.
      tex=mat2(.978,.208,-.208,.978)*tex;
      tex+=.084*vec2(weather,damp);
    }
    if(kind==10.)tex=vec2(faceUV.x*2.,faceUV.y*1.3);
    if(kind==1.&&min(part.x,part.z)<.39)tex=faceUV*.52+origin.xy*.55;
    if(grass){
      vec2 perimeter=abs(p.xz+vec2(9.,5.))-vec2(70.,62.);
      if(abs(max(perimeter.x,perimeter.y))<2.6){grass=false;material=0.;paving=true;}
    }
    float repeatSize=alloy?1.07:paving?2.9:grass?2.5:1.93;
    PbrSurface skinP=samplePbr(material,tex/repeatSize,p,N);
    if(material==1. || paving){
      vec2 scaled=mat2(.57,.89,-.89,.57)*tex/(repeatSize*1.74);
      PbrSurface large=samplePbr(material,scaled,p,N);
      float w=smoothstep(.16,.83,damp+.63*(weather-.5))*.77;
      skinP.normal=normalize(mix(skinP.normal,large.normal,w));
      skinP.albedo=mix(skinP.albedo,large.albedo,w);
      skinP.ao=mix(skinP.ao,large.ao,w);
      skinP.roughness=mix(skinP.roughness,large.roughness,w);
    }
    // A finer brushed finish on intact pipe cladding and the valve spindles.
    if(alloy){
      PbrSurface plating=samplePbr(8.,tex*.95,p,N);
      float clean=smoothstep(.12,.47,base.b+.32*base.g);
      float painted=smoothstep(.04,.27,abs(base.r-base.b));
      float rust=smoothstep(.48,.78,skinP.albedo.r*2.3+skinP.roughness*.52);
      float peel=clamp(.06+.32*rust+.14*streak,.05,.57);
      float variance=dot(skinP.albedo,vec3(3.2,8.8,1.9));
      vec3 coat=base*(.76+.39*variance)*(.74+.59*skin.b);
      coat*=.64+.74*plating.albedo;
      skinP.albedo=mix(coat,skinP.albedo,peel*(1.-.66*painted));
      skinP.metalness=mix(.47,.82,clean)*(1.-.78*painted)*(1.-.58*rust);
      skinP.normal=normalize(mix(skinP.normal,plating.normal,.32+.4*clean));
      skinP.roughness=clamp(.16+.39*skinP.roughness+.24*plating.roughness+.05*rust-.14*clean,.188,.73);
      skinP.albedo*=clamp(.65+.26*col/max(base,vec3(.014)),.49,1.15);
    } else if(kind==2.){
      float edge=max(lineAt(faceUV.x*3.,.02),lineAt(faceUV.y,.035));
      float grazing=pow(1.-abs(dot(N,E)),4.);
      vec3 reflection=pbrReflection(R,.061+grain*.022);
      rgb=mix(rgb,rgb*.61+reflection*vec3(.132,.18,.21)*(.59+1.28*grazing),.83*weight*(1.-edge));
    }else{
      vec3 relative=skinP.albedo*(paving?9.1:grass?3.8:2.13);
      skinP.albedo=col*clamp(relative,.18,2.63);
      if(grass)skinP.albedo*=vec3(.88,1.03,.87);
      skinP.normal=normalize(mix(N,skinP.normal,grass?.52:paving?.66:.5));
      skinP.roughness=clamp(skinP.roughness-(paving?.32:poured?.15:.06),.21,.95);
    }
    if(kind!=2.){
      vec3 sky=ambient*(.61+.46*sun);
      vec3 shaded=pbrLighting(skinP,E,L,sun*vec3(6.83,3.54,1.54),sky);
      float amount=alloy?.69:material==1.?.55:.74;
      if(kind==11.)amount=.37;
      if(kind==0.&&part.y<.035)amount=.5;
      rgb=mix(rgb,shaded,amount*weight);
    }
  }
  float haze=kind==7.?1.:smoothstep(92.,344.,h);
  float glow=pow(max(0.,dot(E,-L)),3.);
  vec3 air=mix(vec3(.287,.329,.386),vec3(1.,.629,.303),glow);
  vec2 climate=E.xz*12.+vec2(34.,73.)*E.y;
  air*=.91+.18*stain(climate);
  air=mix(air,vec3(.093,.152,.239),smoothstep(.0,.53,-E.y));
  rgb=mix(rgb+lit,air,haze);
  rgb+=glow*vec3(.094,.048,.011)*smoothstep(85.,157.,h);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}`;

// The daylight representation reuses the same measured geometry and camera.
// Only instantiate it on demand, outside of the exported holographic scene.
function daylightPlant(root: THREE.Group, native:THREE.Object3D[], border:XZ[],linework:PipeRun[]) {
  let state=364;
  function random() {state=(1664525*state+1013904223)>>>0;return state/4294967296;}
  const clock={value:0};
  const grit=new THREE.DataTexture(Uint8Array.from({length:65536},()=>random()*256),256,256,THREE.RedFormat);
  grit.wrapS=grit.wrapT=THREE.RepeatWrapping;
  grit.magFilter=THREE.LinearFilter;
  grit.minFilter=THREE.LinearMipMapLinearFilter;
  grit.generateMipmaps=true;
  grit.needsUpdate=true;
  // Leaf clusters are drawn once. Crossed cards give depth
  // through the canopy without thousands of separately drawn leaves.
  function leafTexture() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=384;
    const pen=canvas.getContext('2d')!;
    // Draw ragged leaf clusters around a denser, shaded interior.
    for(let cluster=0;cluster<75;cluster++) {
      const a=random()*6.28,r=Math.sqrt(random())*129;
      const shade=131+random()*88;
      for(let i=0;i<106;i++) {
        const b=random()*6.28,d=Math.pow(random(),.66)*(35+random()*24);
        const x=192+Math.cos(a)*r+Math.cos(b)*d;
        const y=192+Math.sin(a)*r+Math.sin(b)*d;
        const c=Math.floor((shade+random()*35)*(1.13-.5*y/384));
        pen.fillStyle='rgb('+c+','+c+','+c+')';
        pen.beginPath();pen.arc(x,y,1.5+random()*5.6,0,6.29);pen.fill();
      }
    }
    return new THREE.CanvasTexture(canvas);
  }
  const foliage=leafTexture(),wear=weatheredFinish();
  const scene=new THREE.Group();
  scene.name='智慧能源 · 暮色工业园';
  scene.userData.runtimeOnly=true;
  root.add(scene);
  const map={value:null as THREE.DataTexture|null};
  const surfaces=new Map<string,THREE.ShaderMaterial>();
  const primary=-1,secondary=-2;
  const painted:{mesh:THREE.InstancedMesh;i:number;key:number}[]=[];
  function surface(kind:number,c=0xffffff) {
    const id=kind+'-'+c;
    let mat=surfaces.get(id);
    if(!mat) {
      mat=new THREE.ShaderMaterial({vertexShader:plantVertex,fragmentShader:plantFragment,
        uniforms:{kind:{value:kind},surface:{value:new THREE.Color(c)},shadeMap:map,gritMap:{value:grit},foliage:{value:foliage},wear:{value:wear}},
        side:THREE.DoubleSide});
      surfaces.set(id,mat);
    }
    return mat;
  }
  function colorAt(mesh:THREE.InstancedMesh,i:number,key:number) {
    if(key<0) painted.push({mesh,i,key});
    mesh.setColorAt(i,new THREE.Color(key<0?0xffffff:key));
  }
  const mat=new THREE.Matrix4(),scale=new THREE.Vector3(),pos=new THREE.Vector3(),raw=new THREE.Color();
  for(const item of native) {
    if(!(item instanceof THREE.Mesh)) continue;
    const name=item.name;
    if(name==='接触阴影') {
      const copy=item.clone();
      copy.material=item.material.clone();
      copy.material.opacity=.68;
      copy.userData.noShadow=true;
      scene.add(copy);
      continue;
    }
    if(name==='立面投光'||name==='地面光晕') continue;
    if(!item.geometry.attributes.normal) item.geometry.computeVertexNormals();
    if(item instanceof THREE.InstancedMesh) {
      const type=name==='窗格'?2:name==='分区屋面'?6:['管柱','罐体','压力容器封头','换热器'].includes(name)?1:0;
      const solid=name==='压力容器封头'?new THREE.SphereGeometry(1,32,8,0,Math.PI*2,0,Math.PI*.51):
        name==='罐体'?new THREE.CylinderGeometry(1,1,1,28):item.geometry;
      const mesh=new THREE.InstancedMesh(solid,surface(type),item.count);
      mesh.name=name;
      for(let i=0;i<item.count;i++) {
        item.getMatrixAt(i,mat);
        item.getColorAt(i,raw);
        scale.setFromMatrixScale(mat);
        pos.setFromMatrixPosition(mat);
        const {x:w,y:h,z:d}=scale,id=raw.getHex();
        let key=0xa6b1b4;
        if(name==='分区屋面') key=w>12?0x657b86:0x768890;
        else if(name==='管柱') key=h<.23?0x565f64:w>.12?0xb7c1c8:0x889ba4;
        else if(name==='罐体') key=h>4?0xebe8de:0xbec6c6;
        else if(name==='压力容器封头') key=0xc4c9c7;
        else if(name==='发光孔盖') key=primary;
        else if(name==='导光带') {
          if(pos.y<.08) {
            key=0x58616a;
            mat.scale(new THREE.Vector3(1.36,1,1));
          } else if(pos.y<.3) key=0xa6a9a2;
          else if(id===0xc6f6ff) key=0xb8b8ad;
          else if(id===0x11203a) key=0x344759;
          else key=w>4||d>4?primary:0x74838a;
        } else if(name==='厂房与构架') {
          if(Math.abs(w-.084)<.001&&Math.abs(h-.37)<.002&&pos.z>44.3&&pos.x>21.95&&pos.x<25.15) {
            mat.setPosition(pos.x,-2,pos.z);
          }
          if(pos.y<.31) key=0x8a8e8b;
          else if(w>2&&d>2&&h>1.26) key=0xe3e3d9;
          else if(w>2&&h>1.22) key=0xc1c9c7;
          else if(h<.24&&Math.max(w,d)>3) key=id===0x477fb4?0x677882:primary;
          else if(Math.max(w,d)<.32&&h>1.25) key=0x6a7c87;
          else if(Math.min(w,d)<.22) key=0x798f9d;
          else if(id===0x70cdff) key=secondary;
          else key=0x93a4ac;
        }
        mesh.setMatrixAt(i,mat);
        colorAt(mesh,i,key);
      }
      scene.add(mesh);
    } else {
      let color=0x8c9695,kind=0;
      if(name==='沙盘基台') { color=item.position.y>-.7?0xa8a89c:0x989997;kind=3; }
      if(name==='展台') {color=0x779251;kind=4;}
      if(name==='拱形屋面') {color=0x8c9592;kind=6;}
      if(name==='双曲线冷却塔') {color=0xcecabe;kind=6;}
      if(name.startsWith('循环管网')) {color=0xc5cdd0;kind=10;}
      let geometry=kind===10?physicalRuns(linework):item.geometry;
      if(kind===4) {
        geometry=new THREE.PlaneGeometry(860,860).rotateX(-Math.PI/2);
      }
      const clone=new THREE.Mesh(geometry,surface(kind,color));
      clone.position.copy(item.position);
      if(kind!==4) clone.rotation.copy(item.rotation);
      clone.name=name;
      clone.userData.noShadow=kind===3||kind===4;
      scene.add(clone);
    }
  }
  const hardware=new Map<string,{geo:THREE.BufferGeometry,kind:number,list:{matrix:THREE.Matrix4,key:number}[]}>();
  const cube=new THREE.BoxGeometry(),tube=new THREE.CylinderGeometry(1,1,1,16);
  const crown=new THREE.IcosahedronGeometry(1,0),branch=new THREE.PlaneGeometry();

  function add(key:string,geo:THREE.BufferGeometry,kind:number,point:XYZ,size:XYZ,tint:number,rot:XYZ=[0,0,0]) {
    let parts=hardware.get(key);
    if(!parts) {parts={geo,kind,list:[]};hardware.set(key,parts);}
    const matrix=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));
    matrix.scale(new THREE.Vector3(...size)).setPosition(...point);
    parts.list.push({matrix,key:tint});
  }
  const slab=(p:XYZ,s:XYZ,c:number)=>add('基础与路缘',cube,0,p,s,c);
  const column=(p:XYZ,r:number,h:number,c:number)=>add('管系与阀体',tube,1,p,[r,h,r],c);
  const hex=new THREE.CylinderGeometry(1,1,1,6),wheel=new THREE.TorusGeometry(1,.105,12,60);
  const sleeve=new THREE.CylinderGeometry(1,1,1,12);
  const bevel=new THREE.CylinderGeometry(.64,1,1,18);
  const axisZ:XYZ=[Math.PI/2,0,0],axisX:XYZ=[0,0,Math.PI/2];
  const brass=0xc29451,iron=0x475258,zinc=0xb7b9b6,gasket=0x202627;
  const stud=(p:XYZ,r:number,len:number,rot:XYZ=[0,0,0])=>add('紧固件',hex,1,p,[r,len,r],zinc,rot);
  const collar=(p:XYZ,r:number,len:number,c:number,rot:XYZ=[0,0,0])=>add('连接套',sleeve,1,p,[r,len,r],c,rot);
  const rod=(a:XYZ,b:XYZ,r:number,c:number)=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const v=end.clone().sub(start);
    const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0,1,0),v.clone().normalize()));
    collar(start.lerp(end,.5).toArray(),r,v.length(),c,[rot.x,rot.y,rot.z]);
  };
  const labels3D:[XYZ,number,number,number,number][]=[];
  const rim=new THREE.TorusGeometry(1,.045,9,56);
  const barrel=new THREE.CylinderGeometry(1,1,1,48);
  function instrument(x:number,y:number,z:number,r:number,tilt=0) {
    const s=Math.sin(tilt),c=Math.cos(tilt);
    add('表壳',barrel,1,[x,y,z],[r,.074,r],iron,[Math.PI/2,0,-tilt]);
    add('表圈',barrel,1,[x+s*.032,y,z+c*.032],[r*1.01,.027,r*1.01],zinc,[Math.PI/2,0,-tilt]);
    add('仪表压圈',rim,1,[x+s*.046,y,z+c*.046],[r*.94,r*.94,r*.94],0xd7dad9,[0,tilt,0]);
    labels3D.push([[x+s*.047,y,z+c*.047],r*1.74,r*1.74,tilt,Math.round(x*10)%2===0?0:5]);
    stud([x,y-r,z],r*.204,r*.52);
  }
  // Handwheel, gland packing, threaded stem, pressure gauge and split flanges.
  let valveGroup=0;
  for(const [x,z,y,n] of [[14.42,21.27,2.9,4],[9.23,21.93,3.91,4],[-7.8,-2.56,2.61,4],[2.3,34.8,2.24,5]]) {
    for(let i=0;i<n;i++) {
      const X=x+i*(x>13?.58:x>8?.42:x<0?.44:.99),Y=y+i%2*.31;
      column([X,Y,z],.17,.34,0x47616b);
      add('阀盖',bevel,1,[X,Y,z+.169],[.142,.151,.142],0x576f77,axisZ);
      collar([X,Y,z+.241],.106,.045,zinc,axisZ);
      collar([X,Y,z+.278],.069,.052,iron,axisZ);
      stud([X,Y,z+.326],.052,.056,axisZ);
      collar([X,Y,z+.422],.028,.198,brass,axisZ);
      for(let k=0;k<4;k++) collar([X,Y,z+.376+k*.024],.031,.009,iron,axisZ);
      add('阀门手轮',wheel,1,[X,Y,z+.533],[.185,.185,.185],0xd3461c);
      for(let k=0;k<3;k++) {
        const a=k*2.094+i*.36;
        rod([X,Y,z+.487],[X+.178*Math.sin(a),Y+.178*Math.cos(a),z+.533],.014,0xd0441c);
      }
      collar([X,Y,z+.511],.051,.076,0xb73315,axisZ);
      stud([X,Y,z+.563],.029,.03,axisZ);
      collar([X,Y,z+.549],.039,.009,0x756351,axisZ);
      for(const dx of [-.082,.082]){
        stud([X+dx,Y,z+.265],.014,.035,axisZ);
        collar([X+dx,Y,z+.262],.019,.006,gasket,axisZ);
      }
      for(const sign of [-1,1]) {
        const H=Y+sign*.226;
        column([X,H,z],.196,.032,gasket);
        for(const s of [-1,1]) column([X,H+s*.027,z],.199,.043,s===sign?iron:secondary);
        for(let k=0;k<8;k++) {
          const a=.3927+k*.785398,U=X+Math.sin(a)*.163,V=z+Math.cos(a)*.163;
          stud([U,H,V],.019,.153);
          collar([U,H+.077,V],.012,.013,0x77736e);
          for(const side of [-1,1])collar([U,H+.053*side,V],.026,.009,0x575856);
        }
      }
      if(i%2===1) {
        collar([X,Y+.44,z+.18],.022,.146,brass,axisZ);
        instrument(X,Y+.44,z+.273,.116);
      } else {
        slab([X,Y+.394,z+.142],[.248,.124,.048],iron);
        labels3D.push([[X,Y+.394,z+.168],.226,.104,0,1+valveGroup++%2*3]);
      }
    }
  }
  // One service flange on each substantial run, including horizontal pipes.
  for(const {points,r} of linework) {
    if(r<.114||points.length<3) continue;
    const start=new THREE.Vector3(),end=new THREE.Vector3();
    let longest=0;
    for(let i=1;i<points.length;i++) {
      const a=new THREE.Vector3(...points[i-1]),b=new THREE.Vector3(...points[i]);
      if(a.y!==b.y||a.distanceTo(b)<Math.max(2.87,longest)) continue;
      longest=a.distanceTo(b);start.copy(a);end.copy(b);
    }
    if(!longest) continue;
    const dir=end.clone().sub(start).normalize();
    const mid=start.lerp(end,.39);
    const tilt:XYZ=Math.abs(dir.x)>.99?axisX:axisZ;
    collar(mid.toArray(),r*1.26,r*.62,gasket,tilt);
    for(const sign of [-1,1]) {
      const q=mid.clone().addScaledVector(dir,r*.19);
      if(sign<0) q.addScaledVector(dir,-r*.38);
      collar(q.toArray(),r*1.37,r*.285,0x88969b,tilt);
    }
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      stud([mid.x-dir.z*r*1.19*Math.sin(a),mid.y+r*1.19*Math.cos(a),mid.z+dir.x*r*1.19*Math.sin(a)],
        r*.119,r*.94,tilt);
    }
  }
  // Deck grating and handrails anchored to the six steel portals.
  for(const [x,z,w,d,h] of [[-2.48,11.78,2.86,4.9,2.7],[-3.55,6.4,3.74,3.84,4.24],
    [5.16,18.54,3.32,3.13,3.68],[9.7,21.96,3.05,1.89,3.28],[15.83,21.85,3.89,1.68,1.44],
    [-15.08,30.32,2.7,3.53,1.66],[-7.18,2.78,2.13,8.28,5.22]]) {
    add('检修格栅',cube,11,[x,h+.092,z],[w-.028,.021,d-.038],0x7d8584);
    // Raised webs catch light as the camera moves past the platform.
    for(let j=1;j<Math.floor(w*14.6);j++){
      const X=(Math.floor((x-w*.5)*14.6)+j)/14.6;
      add('格栅扁钢',cube,1,[X,h+.112,z],[.012,.022,d-.039],0x858585);
    }
    for(let j=1;j<Math.floor(d*4.8);j++){
      const Z=(Math.floor((z-d*.5)*4.8)+j)/4.8;
      add('格栅扁钢',cube,1,[x,h+.113,Z],[w-.026,.015,.012],0x938981);
    }
    for(const sign of [-1,1]){
      const X=x+w*.5*sign,Z=z+d*.5*sign;
      slab([X,h+.139,z],[.049,.083,d],0xca8d31);
      slab([x,h+.169,Z],[w,.079,.068],0xca8d31);
      for(const H of [h+.42,h+.757]) {
        collar([X,H,z],.025,d+.06,0xc4963c,axisZ);
        collar([x,H,Z],.025,w+.061,0xc4963c,axisX);
      }
      for(let j=1;j<=3;j++) collar([x-w*.5+j*w*.25,h+.46,Z],.021,.61,iron);
    }
  }
  // Bolted inspection hatches, lift handles and level tubes on each vessel.
  for(const [x,z,cols,rows,r,h] of [[26.84,4.26,2,3,1.24,2.12],[12.8,-25.31,1,6,.86,1.55],
    [7.31,6.85,2,2,.91,1.62],[-11.47,-8.05,2,1,1.17,2.05]]) {
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
      const X=x+(i-(cols-1)/2)*2.31*r,Z=z+(j-(rows-1)/2)*2.31*r;
      const Y=h+.4;
      if(r<1) {
        for(let k=0;k<10;k++) {
          const phase=k*Math.PI*.2;
          stud([X+Math.sin(phase)*r*.483,h+.361,Z+Math.cos(phase)*r*.483],.031,.061);
        }
      }
      for(const sign of [-1,1]) {
        slab([X+sign*.111,Y+.068,Z],[.048,.109,.046],0x727779);
        if(r<1) column([X,.355+(sign>0?.757:.1)*h,Z],r*1.036,.033,0x677073);
      }
      collar([X,Y+.104,Z],.025,.254,zinc,axisX);
      collar([X+.45*r,Y-.035,Z-.46*r],.041,.24,brass);
      instrument(X+.45*r,Y+.117,Z-.46*r,.092,.36);
      const U=X+.847*r,V=Z+.625*r;
      collar([U,1.02,V],.034,.917,0x656363);
      for(let k=0;k<3;k++) {
        const H=.622+k*.404;
        rod([U,H,V],[X+.76*r,H,Z+.57*r],.047,zinc);
      }
      if(j===rows-1) labels3D.push([[X,1.15,Z+r+.018],.524,.286,0,2]);
    }
  }
  for(const [x,z,w,d,h] of [[14.31,33.8,3.34,13.12,6.04],[19.02,33.8,6.08,13.12,3.22],
    [29.58,14.13,16.16,3.37,2.36],[29.58,20.96,16.16,3.37,2.36],[-43.5,-10.39,14.03,24.7,7.82],
    [-46,29.18,10.24,7.56,6.82],[26.26,-6.12,9.21,4.13,2.58],[40.84,-11.49,10.86,4.92,3.18]]) {
    slab([x,h+.014,z],[w+.18,.216,d+.18],primary);
    slab([x,.302,z],[w+.112,.34,d+.104],0x54636b);
    for(const s of [-1,1]) {
      slab([x+w*s/2,h/2,z+d/2],[.138,h,.19],primary);
    }
  }
  for(let i=0;i<5;i++) {
    slab([22.55+i*.217,.105,26.21],[.122,.028,.52],0xe9e4dd);
    slab([36.1+i*.217,.125,9],[.122,.028,.64],0xe9e4dd);
  }
  const fixtures:number[]=[];
  for (const [x,z] of [[14,23.1],[20.37,-19],[18.1,10.6],[-15.1,-1.1],[38.4,9.77],[22.28,28.07],
    [23.76,37.36],[-16.77,24.86],[-40.6,13.57],[-29,-35.15]]) {
    column([x,1.16,z],.047,2.31,0x65747a);
    column([x,.25,z],.104,.47,0x415770);
    slab([x+.126,2.3,z],[.378,.1,.146],0x414f5a);
    slab([x+.187,2.235,z],[.209,.05,.119],0xfef3bd);
    fixtures.push(x+.187,2.2,z);
  }
  const bark=new THREE.CylinderGeometry(.41,1,1,5,1,true);
  const stalk=new THREE.CylinderGeometry(.4,1,1,3,1,true);
  const leafCloud=new THREE.PlaneGeometry(1,1,2,2);
  const leaves=leafCloud.getAttribute('position');
  for(let i=0;i<leaves.count;i++) {
    const x=leaves.getX(i),y=leaves.getY(i);
    leaves.setZ(i,.23-1.11*(x*x+y*y));
  }
  leafCloud.computeVertexNormals();
  function tree(x:number,z:number,y:number,h:number,far=false) {
    const width=h*(.52+random()*.51);
    const dye=[0x394629,0x6a733b,0x80743c,0x303b27,0x565e36][Math.floor(random()*5)];
    const angle=random()*Math.PI;
    const planes=far?3:8;
    if(far) add('树干',stalk,0,[x,y+.32*h,z],[h*.039,h*.69,h*.039],0x433b32);
    else {
      add('行道树树干',bark,0,[x,y+.32*h,z],[h*.038,h*.68,h*.038],0x493b2e);
      for(let k=0;k<3;k++) {
        const phi=angle+2.1*k;
        add('行道树树干',bark,0,[x+.103*h*Math.cos(phi),y+.403*h,z+.103*h*Math.sin(phi)],
          [.015*h,.32*h,.015*h],0x554030,[0,-phi,-.72]);
      }
      for(let j=0;j<4;j++) {
        const X=x+(random()-.5)*width*.82,Z=z+(random()-.5)*width*.82;
        add('冠层叶簇',leafCloud,5,[X,y+h*.051,Z],[.39*h,.172*h,.18*h],0x7b7431,[-.25,random()*3.14,0]);
      }
    }
    for(let l=0;l<planes;l++) {
      const t=angle+2.39*l;
      const dy=far?.61:.5+l/planes*.33;
      const d=far?0:(.58+random()*.45)*(.86-dy)*width;
      const size=width*(far?1:.48+random()*.32);
      const turn=l===planes-1?-1.33:-.66+random()*.93;
      const center:XYZ=[x+d*Math.cos(t),y+dy*h,z+d*Math.sin(t)];
      if(far) add('树冠与枝叶',branch,5,center,[size,h*.87,1],dye,[turn,t,.5*random()]);
      else add('冠层叶簇',leafCloud,5,center,[size*1.21,h*(.47+random()*.14),size*.96],dye,[turn,t,.53*random()]);
    }
    add('林下阴影',branch,8,[x+h*.28,y+.078,z+h*.11],[width*2,width*1.21,1],0x110f0c,[-1.57,0,-.31]);
    if(!far) {
      for(let k=0;k<3;k++) add('林荫遮挡',crown,0,
        [x+Math.sin(k*2.1)*width*.141,y+h*(.53+.1*k),z+Math.cos(k*2.1)*width*.122],
        [width*.22,h*.27,width*.22],dye);
    }
  }
  const lots=[[-108,-26],[-56,-105],[83,60],[43,-94],[-112,88],[-15,110]];
  const access=lots.map(([x,z])=>{
    const xr=Math.max(-79,Math.min(61,x)),zr=Math.max(-67,Math.min(57,z));
    const length=Math.hypot(x-xr,z-zr),yaw=Math.atan2(x-xr,z-zr);
    add('厂间公路',cube,0,[(x+xr)/2,-1.602,(z+zr)/2],[3.58,.05,length],0x59504b,[0,yaw,0]);
    for(let i=2;i<length-11;i+=2.7) {
      add('厂间公路',cube,0,[xr+(x-xr)*i/length,-1.57,zr+(z-zr)*i/length],[.072,.008,1.32],0xb9ad94,[0,yaw,0]);
    }
    return [xr,zr,(x-xr)/length,(z-zr)/length,length];
  });
  for(let i=0;i<194;i++) {
    const x=random()*405-202,z=random()*401-199;
    const nativeHeight=1.67+random()*2.95;
    for(let j=0;j<17;j++) {
      const u=x+random()*24-12,v=z+random()*16-8;
      const ring=Math.max(Math.abs(u+9)-70,Math.abs(v+5)-62);
      if(ring<3.56 || Math.abs(u-23)<3.2&&v<65) continue;
      if(lots.some(([x,z])=>Math.abs(x-u)<19&&Math.abs(z-v)<16)) continue;
      if(access.some(([x,z,dx,dz,d])=>{
        const t=Math.max(0,Math.min(d,(u-x)*dx+(v-z)*dz));
        return Math.hypot(u-x-t*dx,v-z-t*dz)<2.76;
      })) continue;
      tree(u,v,-1.67,nativeHeight*(.48+random()),true);
    }
  }
  // Storage sheds on the neighbouring lots retain the industrial skyline
  // behind the haze, even if the camera turns toward the back entrance.
  for(const [x,z] of lots) {
    slab([x,-1.62,z],[36,.15,31],0x504a42);
    for(let i=0;i<3;i++) {
      const X=x+(i-1)*10.86,h=3.1+random()*2.3;
      slab([X,h*.5-1.62,z],[9.1,h,23],0x81776e);
      slab([X,h-1.46,z],[9.3,.37,23.18],0x727679);
      for(let k=0;k<5;k++) slab([X,h-1.17,z-9+k*4.25],[6.55,.32,.56],0x5c5855);
    }
  }
  for(let i=1;i<=border.length;i++) {
    const [x,z]=i===border.length?[21.79,47.04]:border[i-1],[u,v]=border[i%border.length];
    const len=Math.hypot(u-x,v-z);
    const endGate=z>44.3&&v>44.3;
    if(!endGate || Math.min(x,u)>25) {
      const turn:XYZ=[0,Math.atan2(u-x,v-z),0],X=(x+u)/2,Z=(z+v)/2;
      add('围墙基脚',cube,0,[X,.123,Z],[.14,.246,len+.08],0x777770,turn);
      add('围栏网片',cube,12,[X,.481,Z],[.028,.526,len+.04],0x677374,turn);
      add('围墙基脚',cube,0,[X,.748,Z],[.056,.054,len+.051],0x656e6d,turn);
    }
    for(let j=0;j<len;j+=1.32+random()*1.44) {
      const X=x+(u-x)*j/len,Z=z+(v-z)*j/len;
      const tx=X*1.064+random()*2-1,tz=Z*1.064+random()*2-1;
      if(Math.abs(Math.max(Math.abs(tx+9)-70,Math.abs(tz+5)-62))>3.1&&(Math.abs(tx-23)>5.8||tz<42))
        tree(tx,tz,-1.67,1.27+random()*(tz>37&&tx>16?1.37:3.4));
    }
  }
  for(const [x,z,w,d] of [[-60.8,-4,1.74,61],[-30,2.48,1.72,16],[-15,26,17,1.03],[18.01,-9,1.18,24],
    [-5.43,-24,14,1.28],[39,7.68,8.53,.92],[1.1,-34.64,21,1.04],[41.78,-21,6.41,1.52]]) {
    slab([x,.102,z],[w+.17,.176,d+.17],0xaba89c);
    slab([x,.186,z],[w,.041,d],0x698949);
    for(let j=1;j<Math.max(w,d);j+=2.71) tree(x+(w>d?j-w/2:0),z+(w>d?0:j-d/2),.22,1.03+random()*.71);
  }
  // Low scrub collects against the fence and breaks the line of planted trees.
  for(let i=0;i<border.length;i++) {
    const [x,z]=border[i],[u,v]=border[(i+1)%border.length];
    const length=Math.hypot(u-x,v-z);
    for(let k=0;k<length;k+=.31+random()*.72) {
      if(random()<.33) continue;
      const X=(x+(u-x)*k/length)*1.051,Z=(z+(v-z)*k/length)*1.051;
      if(Math.abs(X-23)<2.9&&Z>42) continue;
      const h=.42+random()*.64;
      for(let j=0;j<3;j++) {
        add('冠层叶簇',leafCloud,5,[X+random()-.5,-1.61+h*.37,Z+random()-.5],
          [1.23*h,h,.82*h],j===2?0x594e21:0x4e572b,[-.84,j*1.3,0]);
      }
    }
  }
  // A service gate and sloping driveway connect the internal road to the
  // public loop below the retaining wall.
  slab([23.48,.052,45.36],[2.41,.118,3.22],0x56616a);
  const slope=Math.atan(1.64/10.32);
  add('进场坡道',cube,0,[23.48,-.82,51.87],[2.44,.218,10.6],0x5c6469,[slope,0,0]);
  for(const s of [-1,1]) {
    add('进场坡道',cube,0,[23.48+s*1.22,-.67,51.87],[.108,.223,10.62],0xc3c4b7,[slope,0,0]);
    slab([23.48+s*1.14,.56,46.47],[.32,1.13,.31],0xc2c5b6);
    slab([23.48+s*1.14,1.15,46.47],[.38,.125,.39],secondary);
  }
  for(let i=0;i<7;i++) {
    slab([22.67+i*.273,.62,46.54],[.277,.075,.068],i%2?0xba2a24:0xeee8dc);
    slab([22.67+i*.273,.121,44.76],[.168,.016,.54],0xd6d9ce);
  }
  slab([25.54,.62,45.17],[1.23,1.24,1.45],0xe1dfd5);
  slab([25.54,.88,45.17],[1.26,.36,1.48],0x315064);
  slab([25.54,1.35,45.17],[1.41,.24,1.66],primary);
  // Tankers, utility vans and parking bays provide a human scale on the
  // loading apron. Wheels, tank saddles and cylinder ends are separate.
  const panel=new RoundedBoxGeometry(1,1,1,1,.084);
  function truck(x:number,z:number,tanker:boolean,c:number) {
    const slab=(p:XYZ,size:XYZ,key:number)=>{
      if(Math.min(...size)>.09) add('车辆钣金',panel,0,p,size,key);
      else add('基础与路缘',cube,0,p,size,key);
    };
    const len=tanker?3.21:1.82;
    const axle=z>35?.193:.246;
    add('林下阴影',branch,8,[x,axle-.176,z],[1.38,1.39*len,1],0x110f0c,[-Math.PI/2,0,0]);
    const front=z+len*.5;
    slab([x,.366,z],[.69,.24,len],0x36434a);
    slab([x,.662,front-.44],[.747,.69,.92],c);
    slab([x,.826,front-.036],[.647,.316,.137],0x324c5c);
    slab([x,.387,front+.053],[.764,.081,.061],0x334051);
    slab([x,.544,front+.044],[.393,.113,.058],0x20232b);
    slab([x,1.055,front-.451],[.766,.105,.972],c);
    for(const sign of [-1,1]) {
      slab([x+sign*.374,.847,front-.383],[.044,.269,.502],0x2b4252);
      slab([x+sign*.46,.809,front-.214],[.12,.079,.116],0x35414c);
      slab([x+sign*.292,.555,front+.046],[.121,.082,.06],0xf4e4bb);
      slab([x+sign*.371,.512,front-.448],[.034,.236,.665],c);
      slab([x+sign*.395,.648,front-.634],[.04,.036,.146],iron);
      slab([x+sign*.227,.306,front+.087],[.19,.077,.078],0x9e998e);
      slab([x+sign*.25,.386,z-len/2-.009],[.168,.091,.046],0x943216);
      slab([x+sign*.168,.803,front+.049],[.245,.021,.029],gasket);
      const wheels=tanker?[front-.4,front-2.48,front-2.91]:[front-.32,front-1.44];
      for(const Z of wheels) {
        add('车辆轮组',tube,0,[x+sign*.341,axle,Z],[.188,.137,.188],0x20242a,[0,0,Math.PI/2]);
        add('车辆轮毂',tube,1,[x+sign*.417,axle,Z],[.096,.04,.096],0xa8b1b4,[0,0,Math.PI/2]);
        collar([x+sign*.44,axle,Z],.034,.024,iron,axisX);
      }
    }
    slab([x,.354,front+.101],[.248,.087,.03],0xd7c9af);
    slab([x,.678,front+.055],[.044,.337,.03],iron);
    for(let j=0;j<3;j++) slab([x,.481+j*.041,front+.101],[.37,.014,.026],zinc);
    if(tanker) {
      add('槽车罐体',tube,1,[x,.751,z-.521],[.411,2.071,.411],0xdee3df,[Math.PI/2,0,0]);
      for(const s of [-1,1]) {
        add('槽车罐体',tube,1,[x,.751,z-.521+s*.724],[.425,.118,.425],primary,[Math.PI/2,0,0]);
        column([x,1.17,z-.521+s*.46],.116,.095,0x7b8d92);
      }
    } else {
      slab([x,.734,z-.412],[.75,.647,.977],c);
      slab([x,.727,z-.914],[.53,.29,.044],0x394b57);
      slab([x,.679,z-.947],[.018,.563,.022],iron);
      for(const s of [-1,1]){
        slab([x+s*.378,.637,z-.451],[.026,.083,.781],0xe4b969);
        slab([x+s*.378,.725,z-.761],[.031,.031,.093],zinc);
      }
    }
  }
  for(let i=0;i<7;i++) slab([35.21+i*1.37,.086,5.93],[.05,.038,4.21],0xe4e4d7);
  truck(35.91,6.01,true,0xe9e3d5);
  truck(38.63,6.39,false,secondary);
  truck(41.36,6.27,false,0xeeeeda);
  truck(24.997,39.26,false,0x567f95);
  truck(-24.12,-13.4,true,0xdcdfdc);
  // Canopy lights at the loading bays illuminate a narrow, warm patch
  // on the concrete below each door.
  for(const [x,z,h] of [[25.31,15.82,1.06],[25.31,22.65,1.06],[33.82,15.82,1.06],[33.82,22.65,1.06],
    [17.49,40.36,1.37],[19.23,40.36,1.37],[13.81,40.36,1.14],[-39.21,2.04,1.75],
    [17.28,20.76,1.17],[9,20.81,1.48],[-7.58,9.38,1.37]]) {
    fixtures.push(x,h+.11,z+.74);
    add('装卸区灯池',branch,9,[x,.151,z+1.08],[2.85,3.6,1],0xd78232,[-Math.PI/2,0,0]);
  }
  // Raised catwalk along the cooling units, complete with guard rails.
  for(const [x,z,y,length] of [[18.25,33.7,3.22,12.13],[15.58,33.71,6.04,12.17]]) {
    const deck=y+.264;
    slab([x,deck,z],[.38,.052,length],0x5f6467);
    for(const s of [-1,1]) {
      const X=x+s*.187;
      for(let i=0;i<=10;i++) slab([X,deck+.161,z+length*(i/10-.5)],[.026,.339,.023],0x8c724f);
      for(const d of [.14,.32]) slab([X,deck+d,z],[.021,.021,length],0xaa8d4c);
    }
  }
  const hub=new THREE.CylinderGeometry(1,1,1,16),trim=new THREE.TorusGeometry(1,.048,4,14);
  // Rooftop extractors have dark impellers, plinths and maintenance covers.
  for(const [x,z,y,n,dx,dz] of [[19.5,29.1,3.22,5,0,2.22],[14.38,30.13,6.04,3,0,2.87],
    [24.24,14.27,2.36,5,2.43,0],[26.81,21.11,2.36,4,2.73,0],[-42.71,-19.3,7.82,6,0,3.18],
    [39.1,-11.2,3.18,4,1.49,0],[25.41,-6,2.58,3,1.5,0]]) {
    for(let j=0;j<n;j++) {
      const X=x+j*dx,Z=z+j*dz;
      slab([X,y+.24,Z],[1.16,.32,.89],0x434342);
      slab([X,y+.42,Z],[1.09,.24,.81],0x999c99);
      if(Math.abs(x)<34) fan(X-.135,y+.567,Z,.317);
      else {
        column([X-.135,y+.55,Z],.314,.127,0x7d7569);
        column([X-.135,y+.616,Z],.263,.032,0x282925);
      }
      slab([X+.38,y+.55,Z],[.15,.07,.71],0x766852);
    }
  }
  // Bolted cooling skids. Blades sit below the wire guard and casing lip.
  function fan(x:number,y:number,z:number,r:number) {
    add('风机轮毂',hub,1,[x,y,z],[r,.073,r],0x3f4a4e);
    add('风机轮毂',hub,1,[x,y+.04,z],[r*.862,.014,r*.862],0x15191e);
    for(let k=0;k<6;k++) {
      const a=k*Math.PI/3;
      add('叶轮与散热翅片',cube,0,[x+Math.sin(a)*r*.48,y+.059,z+Math.cos(a)*r*.48],
        [r*.297,.021,r*.681],0x819397,[0,a+.26,.12]);
    }
    collar([x,y+.082,z],r*.184,.06,iron);
    for(const k of [.51,.878]) add('风机护网',trim,1,[x,y+.103,z],[r*k,r*k,r*k],0x697473,axisZ);
    for(const side of [-.48,0,.48]) {
      add('叶轮与散热翅片',cube,0,[x+side*r,y+.116,z],[.011,.011,r*1.72],0x7d7d77);
    }
  }
  const fin=(p:XYZ,s:XYZ,c:number)=>add('叶轮与散热翅片',cube,0,p,s,c);
  for(const [x,z,w,d] of [[-17,-11,7,6],[-5,-8,6,4],[5,-5,6,4],[26,27,5,2],
    [-10,21.2,12,3],[-1,23.6,4.7,4.2],[34,-30,4,2],[-23.5,-45,9,2.5]]) {
    const front=z+d*.396;
    for(let i=-2;i<=2;i++){
      const X=x+i*(w-.27)/5,Z=z+i*d*.162;
      slab([X,.605,front+.026],[(w-.51)/5,.61,.03],0x475356);
      slab([X,.611,front+.047],[(w-.71)/5,.562,.025],0x919b9b);
      slab([X+.14,.643,front+.079],[.036,.169,.044],iron);
      for(let k=0;k<4;k++) fin([X,.403+k*.044,front+.07],[(w-.71)*.145,.016,.017],iron);
      if(i===0) labels3D.push([[X-.092,.76,front+.065],.321,.194,0,3]);
      for(const s of [-1,1]) fin([x+s*(w*.5-.12),.63,Z],[.062,.55,d*.125],0x36434a);
    }
    for(const sign of [-1,1]){
      slab([x+w*.454*sign,1.007,z],[.066,.099,d*.81],iron);
      slab([x,1.007,z+sign*d*.396],[w-.209,.099,.06],0x727f84);
    }
    const count=Math.max(2,Math.floor(w/1.68));
    for(let i=0;i<count;i++) {
      const X=x+(i-(count-1)*.5)*(w-.53)/count;
      const r=Math.min(.58,d*.21);
      slab([X,.977,z],[r*2.22,.073,r*2.22],0x727b7b);
      fan(X,1.043,z,r);
    }
    for(let i=0;i<3;i++) {
      const Z=z+(i-1)*.28;
      collar([x+w/2+.021,.68,Z],.093,.38,iron,axisX);
      collar([x+w/2+.197,.444,Z],.083,.521,zinc);
      collar([x+w/2+.197,.704,Z],.093,.055,secondary);
    }
  }
  // Camera heads, service doors and junction boxes share the pole footings.
  for(const [x,z] of [[-33.5,-19.3],[-35.38,-1.22],[-41.6,12.04],[-22.44,1.51],[4.26,1.21],[31.8,-28.41]]) {
    column([x,.157,z],.294,.309,iron);
    column([x,.351,z],.207,.089,zinc);
    slab([x,.826,z+.122],[.278,.413,.227],0x9c9c91);
    slab([x,.826,z+.243],[.233,.359,.024],0x616862);
    labels3D.push([[x,.867,z+.257],.162,.102,0,3]);
    slab([x+.26,2.871,z],[.463,.066,.095],zinc);
    slab([x+.447,2.964,z],[.288,.205,.431],0xc5c3b3);
    slab([x+.447,3.087,z+.042],[.312,.041,.587],0xaeafa8);
    collar([x+.447,2.956,z+.234],.086,.069,gasket,axisZ);
    collar([x+.447,2.956,z+.271],.054,.026,0x364556,axisZ);
    for(let j=0;j<4;j++) stud([x+.175*Math.sin(j*1.57),.4,z+.175*Math.cos(j*1.57)],.029,.053);
  }
  // Boiler-house intake banks and valve handles.
  for(const x of [-11.72,-9.43,-7.31,-5.12]) {
    // Deep slots, tilted blades and a folded lip catch the back light.
    // Keep the fine blades in one instanced draw with the other intakes.
    const slat=(p:XYZ,s:XYZ,c:number,bend=0)=>add('进风百叶',cube,1,p,s,c,[bend,0,0]);
    for(let i=0;i<5;i++) {
      const Z=3.66+i*.54;
      slab([x,5.419,Z],[1.48,.038,.137],iron);
      for(let j=-5;j<=5;j++) fin([x+j*.122,5.45,Z],[.018,.03,.134],zinc);
      if(i===4) continue;
      slab([x,5.316,Z+.27],[1.641,.02,.363],0x11181d);
      for(let j=0;j<5;j++) {
        const z=Z+.133+.068*j;
        slat([x,5.364,z],[1.615,.011,.078],0x7c8b90,.59);
        slat([x,5.381,z-.032],[1.619,.013,.008],0xb2b3aa);
      }
      for(const d of [-1,1]) slat([x+.413*d,5.363,Z+.27],[.014,.093,.354],iron);
    }
    for(const sign of [-1,1]){
      slat([x+.84*sign,5.38,4.72],[.058,.147,2.98],0x62757d);
      for(let i=0;i<6;i++)stud([x+.84*sign,5.458,3.33+i*.55],.017,.018);
    }
    slat([x,5.34,6.14],[1.674,.081,.116],iron);
    slat([x,5.34,3.31],[1.674,.081,.116],iron);
  }
  for(let i=0;i<4;i++) {
    const X=-7.8+i*.44;
    const pipe=-3.74+i*.48;
    // Rubber isolators and clamped joint at the base of each return bend.
    for(const dy of [-.037,.037]) {
      collar([pipe,4.74+dy,7.18],.202,.053,zinc);
      collar([X,5.64,5.33+dy],.189,.051,iron,axisZ);
    }
    collar([pipe,4.74,7.18],.184,.023,gasket);
    collar([X,5.64,5.33],.168,.023,gasket,axisZ);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      stud([pipe+.176*Math.cos(a),4.74,7.18+.176*Math.sin(a)],.016,.182);
      stud([X+.159*Math.cos(a),5.64+.159*Math.sin(a),5.33],.015,.159,axisZ);
    }
    collar([X,5.941,4.63],.172,.052,iron);
    collar([X,5.999,4.63],.159,.035,zinc);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      stud([X+.142*Math.sin(a),6.034,4.63+.142*Math.cos(a)],.023,.05);
    }
    collar([X,6.16,4.63],.067,.147,brass);
    add('阀门手轮',wheel,1,[X,6.234,4.63],[.169,.169,.169],0xb53c21,axisZ);
    slab([X,6.234,4.63],[.317,.025,.024],0x933212);
    stud([X,6.27,4.63],.032,.046);
  }
  // Glazing units have an external drip cap and a projecting metal sill.
  const panes=native.find(item=>item.name==='窗格') as THREE.InstancedMesh;
  for(let i=0;i<panes.count;i++) {
    panes.getMatrixAt(i,mat);scale.setFromMatrixScale(mat);pos.setFromMatrixPosition(mat);
    if(Math.max(Math.abs(pos.x),Math.abs(pos.z))>42) continue;
    const onX=scale.x<scale.z,span=Math.max(scale.x,scale.z),H=scale.y;
    if(H>.79||span>1.75) continue;
    const {x,y,z}=pos;
    fin([x,y-H*.5-.023,z],onX?[.194,.05,span+.095]:[span+.095,.05,.194],0x5d6769);
    fin([x,y+H*.5+.024,z],onX?[.138,.042,span+.086]:[span+.086,.042,.138],0x525d62);
  }
  // Escape ladders and conduits clipped to the service façades.
  for(const [x,z,h,side] of [[21.32,40.513,3.59,0],[37.839,20.1,2.91,1],
    [37.839,13.16,2.91,1],[12.35,20.956,5.12,0],[30.995,-5.14,3.04,1]]) {
    for(const sign of [-1,1]) {
      const X=x+sign*(1-side)*.189,Z=z+sign*side*.189;
      collar([X,h*.53+.07,Z],.024,h+.318,0xb3ada3);
      for(let y=.52;y<h;y+=1.13) {
        fin([X-side*.081,y,Z-(1-side)*.081],side?[.191,.054,.076]:[.076,.054,.191],iron);
      }
    }
    for(let y=.37;y<h;y+=.217) fin([x,y,z],side?[.041,.032,.381]:[.381,.032,.041],0x989c91);
  }
  for(const [x,z,h,n,dx,dz] of [[19.5,29.1,3.22,5,0,2.22],[24.24,14.27,2.36,5,2.43,0],
    [26.81,21.11,2.36,4,2.73,0]]) {
    const X=x;
    for(const s of [-1,1]) {
      const u=dx?X:X+s*.812,v=dz?z:z+s*.748;
      const center:XYZ=[u+dx*(n-1)/2,h+.331,v+dz*(n-1)/2];
      collar(center,.046,(n-1)*(dx+dz)+.367,0x8c8577,dx?axisX:axisZ);
      for(let i=0;i<n;i++) {
        const U=u+i*dx,V=v+i*dz;
        collar([U,h+.338,V],.062,.052,iron,dx?axisX:axisZ);
        fin([U,h+.245,V],[.127,.079,.123],0x5e6466);
        collar([U-(dx?0:s*.158),h+.33,V-(dz?0:s*.178)],.038,.385,iron,dx?axisZ:axisX);
      }
    }
  }
  // Security kiosk, gate drive, safety bollards, tactile stop line and drains.
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    slab([25.54+sx*.605,.676,45.17+sz*.726],[.067,1.329,.067],0x667173);
  }
  for(const z of [44.95,45.45]) slab([26.187,.89,z],[.041,.38,.046],iron);
  for(const x of [25.23,25.77]) slab([x,.89,45.93],[.044,.38,.046],iron);
  slab([25.54,.688,45.924],[1.36,.052,.133],zinc);
  slab([26.184,.71,45.18],[.116,.062,1.59],zinc);
  slab([25.54,.329,45.916],[.577,.328,.047],iron);
  labels3D.push([[25.54,.352,45.944],.521,.267,0,3]);
  slab([25.54,1.49,45.17],[1.21,.056,1.47],0x6b797f);
  slab([25.11,1.642,44.74],[.31,.251,.294],iron);
  collar([25.11,1.929,44.74],.013,.456,gasket);
  slab([25.52,1.176,46.016],[.628,.058,.067],0xffd19b);
  fixtures.push(25.52,1.177,46.067);
  for(const s of [-1,1]) {
    const X=23.48+s*1.14;
    slab([X,.652,46.682],[.217,.409,.119],iron);
    slab([X,.794,46.75],[.128,.121,.069],0xa52614);
    for(let j=0;j<4;j++) slab([X,.127+j*.131,46.64],[.306,.128,.054],j%2?gasket:0xd4a531);
    for(let i=0;i<3;i++) {
      const Z=43.59+i*.908;
      column([X,.308,Z],.067,.394,0xc4903d);
      column([X,.414,Z],.069,.071,gasket);
      column([X,.178,Z],.103,.084,iron);
    }
  }
  for(let j=0;j<6;j++) {
    const x=16.04+j*.979;
    add('路面划线',cube,0,[x,.121,42.42],[.073,.013,1.25],0xb6a16a,[0,.674,0]);
    fin([x,.143,43.321],[.81,.037,.092],j%2===0?gasket:0xe2c174);
  }
  // Five-space service parking lot. The van sits over the wheel stop.
  for(let i=0;i<5;i++) {
    const X=24.39+i*1.21;
    fin([X,.024,39.33],[.044,.026,2.61],0xd9d2b1);
    if(i!==4) fin([X+.61,.056,38.18],[.811,.09,.129],0x747369);
  }
  for(const [x,z] of [[24.15,42.6],[22.097,30.51],[32.42,23.54],[28.73,23.54],
    [35.6,16.79],[3.83,1.14],[8.29,-1.41],[30.03,8.41],[5.1,4.37],[-15.7,3.31]]) {
    const y=x===24.15?.022:z>12?.126:.027;
    slab([x,y-.059,z],[.57,.112,.279],iron);
    slab([x,y,z],[.51,.023,.225],gasket);
    for(let j=-6;j<=6;j++) fin([x+j*.039,y+.018,z],[.022,.018,.214],0x73746f);
  }
  for(const [x,z] of [[2.94,2.97],[6.84,-.481],[25.7,41.91],[39.31,16.26],[32.01,13.18]]) {
    const y=x===25.7?.017:z>12?.125:.02;
    column([x,y,z],.245,.056,iron);
    column([x,y+.026,z],.213,.029,0x424746);
    for(let j=-3;j<=3;j++) fin([x+.047*j,y+.047,z],[.017,.015,.361-.029*Math.abs(j)],0x545856);
  }
  // Tank yard overhead cable on ceramic insulators and two intake banks.
  for(let i=0;i<5;i++){
    const z=4.85-i*1.18;
    for(const s of [-1,1]){
      const x=33.12+s*.393;
      collar([x,1.32,z],.043,.256,brass);
      for(let k=0;k<3;k++) collar([x,1.27+k*.066,z],.074,.033,0x887452);
      if(i!==4) {
        rod([x,1.47,z],[x,1.388,z-.59],.012,gasket);
        rod([x,1.388,z-.59],[x,1.47,z-1.18],.012,gasket);
      }
    }
  }
  for(let j=0;j<6;j++) {
    const Z=1.3+j*.81;
    collar([30.83,.884,Z],.204,.113,0x555f62);
    collar([30.83,.955,Z],.079,.156,brass);
    add('阀门手轮',wheel,1,[30.83,1.042,Z],[.16,.16,.16],0xaf4323,axisZ);
    slab([30.83,1.042,Z],[.335,.028,.023],0xb73421);
  }
  // Fine fasteners and sub-pixel slats use the same instance batches, but
  // are culled beyond their useful resolution in the wide aerial shot.
  const detail=new THREE.Group();
  const closeOnly=new Set(['紧固件','叶轮与散热翅片','风机护网']);
  for(const [name,parts] of hardware) {
    const mesh=new THREE.InstancedMesh(parts.geo,surface(parts.kind),parts.list.length);
    mesh.name=name;
    parts.list.forEach(({matrix,key},i)=>{mesh.setMatrixAt(i,matrix);colorAt(mesh,i,key);});
    (closeOnly.has(name)?detail:scene).add(mesh);
  }
  const lod=new THREE.LOD();
  lod.addLevel(detail,0);
  lod.addLevel(new THREE.Group(),81,.09);
  scene.add(lod);
  const pools=scene.getObjectByName('装卸区灯池') as THREE.InstancedMesh;
  pools.userData.noShadow=true;
  const poolsMat=pools.material as THREE.ShaderMaterial;
  poolsMat.transparent=true;
  poolsMat.blending=THREE.AdditiveBlending;
  poolsMat.depthWrite=false;
  const shade=scene.getObjectByName('林下阴影') as THREE.InstancedMesh;
  shade.userData.noShadow=true;
  const material=shade.material as THREE.ShaderMaterial;
  material.transparent=true;
  material.depthWrite=false;
  scene.getObjectByName('树冠与枝叶')!.userData.noShadow=true;
  scene.getObjectByName('冠层叶簇')!.userData.noShadow=true;
  map.value=sunlightAtlas(scene);
  const shadeOnly=scene.getObjectByName('林荫遮挡') as THREE.InstancedMesh;
  shadeOnly.removeFromParent();
  shadeOnly.geometry.dispose();
  shadeOnly.dispose();
  // Soft sodium lamps and a narrow core use a single additive pass.
  const points=new THREE.BufferGeometry();
  points.setAttribute('position',new THREE.Float32BufferAttribute(fixtures,3));
  const bulbs=new THREE.Points(points,new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      void main() {
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(2580./gl_Position.w,6.,145.);
      }`,
    fragmentShader:`
      void main() {
        float r=length(gl_PointCoord-.5);
        float a=exp(-r*r*640.)+.14*exp(-r*r*24.);
        gl_FragColor=vec4(1.,.44,.073,a);
        #include <colorspace_fragment>
      }`,
  }));
  bulbs.name='钠灯';
  bulbs.renderOrder=3;
  scene.add(bulbs);

  // Rising vapour is broken into turbulent wisps. Each plume has an
  // independent origin, expansion rate and wind drift in world space.
  const exhaust=new THREE.PlaneGeometry();
  const stacks=[[ -30.21,10.53,24.73,4.35 ],[-44.38,16.95,28.79,1.87],
    [-1.72,14.3,36.67,.69],[1.89,16.49,20.05,.58]];
  const steam=new THREE.InstancedMesh(exhaust,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock,gritMap:{value:grit}},
    vertexShader:`
      varying vec2 coord;
      varying float t,seed;
      uniform float clock;
      void main(){
        vec3 source=instanceMatrix[3].xyz;
        float size=instanceMatrix[0].x;
        seed=float(gl_InstanceID);
        t=fract(seed/18.+clock*(.084+size*.011));
        vec3 origin=source+vec3(-20.*t*t+sin(seed*9.)*t, .22*size+11.*t,-4.*t+cos(seed)*1.37*t);
        vec4 v=modelViewMatrix*vec4(origin,1.);
        v.xy+=position.xy*(size+13.*t);
        gl_Position=projectionMatrix*v;
        coord=uv;
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float t,seed;
      uniform sampler2D gritMap;
      float noise(vec2 uv) {return texture2D(gritMap,uv/256.).r;}
      void main() {
        vec2 p=coord*5.+seed*4.741+t;
        float cloud=noise(p)*.54+noise(p*2.3)*.27+noise(p*5.4)*.19;
        float mask=smoothstep(.05,.47,.51-length(coord-.5))*(1.-smoothstep(.1,1.,t));
        float a=mask*smoothstep(.24,.84,cloud)*.43*smoothstep(0.,.064,t);
        vec3 color=mix(vec3(.474,.477,.464),vec3(.98,.83,.677),cloud);
        gl_FragColor=vec4(color,a);
        #include <colorspace_fragment>
      }`,
  }),18*stacks.length);
  stacks.forEach(([x,y,z,r],i)=>{
    for(let j=0;j<18;j++) steam.setMatrixAt(18*i+j,new THREE.Matrix4().makeScale(r,1,1).setPosition(x,y,z));
  });
  steam.name='冷却塔水汽';
  steam.frustumCulled=false;
  steam.renderOrder=4;
  scene.add(steam);
  // Share one atlas among pressure gauges, identification tags, and
  // electrical hazard plates. The dial ticks survive high camera zoom.
  const stickers=document.createElement('canvas');
  stickers.width=256;stickers.height=1536;
  const paint=stickers.getContext('2d')!;
  paint.textAlign='center';paint.textBaseline='middle';
  paint.fillStyle='#e2e2d3';
  paint.beginPath();paint.arc(128,128,125,0,Math.PI*2);paint.fill();
  paint.translate(128,128);
  for(let i=0;i<=40;i++) {
    const a=-2.34+i*.117;
    paint.strokeStyle=i>31?'#a73415':'#242626';
    paint.lineWidth=i%5===0?5:2;
    const inner=i%5===0?81:94;
    paint.beginPath();paint.moveTo(Math.sin(a)*inner,-Math.cos(a)*inner);
    paint.lineTo(Math.sin(a)*109,-Math.cos(a)*109);paint.stroke();
    if(i%5===0) {
      paint.fillStyle='#202526';paint.font='bold 15px sans-serif';
      paint.fillText(String(i/5),64*Math.sin(a),-64*Math.cos(a));
    }
  }
  paint.font='bold 18px sans-serif';paint.fillText('MPa',0,44);
  paint.drawImage(stickers,0,0,256,256,-128,1152,256,256);
  for(const [row,deflection] of [[0,.36],[5,-.51]]) {
    paint.save();
    paint.translate(0,row*256);paint.rotate(deflection);
    paint.fillStyle='#942c14';
    paint.beginPath();paint.moveTo(-6,5);paint.lineTo(0,-93);paint.lineTo(6,5);paint.fill();
    paint.fillStyle='#222325';
    paint.beginPath();paint.arc(0,0,11,0,6.29);paint.fill();
    paint.restore();
  }
  paint.setTransform(1,0,0,1,0,0);
  for (const row of [0,5]){
    // Smoked cover with an internal bezel shadow.
    const y=128+row*256;
    const glass=paint.createRadialGradient(123,y+12,73,128,y,125);
    glass.addColorStop(0,'#65728100');glass.addColorStop(.79,'#31465645');glass.addColorStop(1,'#141e32ba');
    paint.beginPath();paint.arc(128,y,125,0,Math.PI*2);paint.fillStyle=glass;paint.fill();
    paint.fillStyle='#ffffff4f';
    paint.beginPath();paint.arc(128,y,114,3.41,5.39);paint.fill();
  }
  for(let i=1;i<5;i++) {
    const valve=i===1||i===4;
    paint.fillStyle=valve?'#334b51':'#d2ccb4';paint.fillRect(0,i*256,256,256);
    paint.fillStyle=valve?'#f5c76e':'#bd551c';paint.fillRect(0,i*256,256,64);
    paint.fillStyle=valve?'#202f30':'#f0eedd';paint.font='bold 38px sans-serif';
    paint.fillText(['','STEAM','PRESSURE','CAUTION','STEAM'][i],128,i*256+34);
    paint.fillStyle=valve?'#d8ded7':'#212323';paint.font='bold 68px sans-serif';
    paint.fillText(['','V–07','TANK','PANEL','V–08'][i],128,i*256+136);
    paint.font='bold 27px sans-serif';
    paint.fillText(['','PROCESS LINE','STORAGE','HIGH VOLTAGE','PROCESS LINE'][i],128,i*256+215);
  }
  const vertices:number[]=[],coords:number[]=[];
  for(const [[x,y,z],w,h,a,layer] of labels3D) {
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      vertices.push(x+(u-.5)*w*Math.cos(a),y+(v-.5)*h,z-(u-.5)*w*Math.sin(a));
      coords.push(.012+.976*u,1-(layer+.988-.976*v)/6);
    }
  }
  const faces=new THREE.BufferGeometry();
  faces.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  faces.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
  const readouts=new THREE.CanvasTexture(stickers);
  readouts.colorSpace=THREE.SRGBColorSpace;readouts.anisotropy=4;
  const displays=new THREE.Mesh(faces,new THREE.MeshBasicMaterial({
    color:0xb3b1a5,map:readouts,alphaTest:.38,fog:false,
  }));
  displays.name='现场压力表与铭牌';
  scene.add(displays);
  // Identification panels share one locally drawn atlas. Their quads are
  // mounted on cladding, utility boxes and the front row of pressure tanks.
  const labels:[string,XYZ,number,number,number][]=[
    ['B-02',[14.45,4.86,40.56],1.91,.78,0],
    ['H-01',[-43.92,3.58,2.39],3.02,1.21,0],
    ['B-03',[37.79,1.32,14.09],1.51,.52,Math.PI/2],
    ['B-04',[37.79,1.32,20.96],1.51,.52,Math.PI/2],
    ['P-11',[10.88,2.97,21.07],1.76,.58,0],
    ['A-05',[-40.65,5.28,29.17],2.21,.74,Math.PI/2],
    ['A-06',[-24.78,2.83,34.71],2.26,.61,Math.PI/2],
    ['C-21',[26.32,3.97,-6.92],2.2,.64,0],
    ['C-22',[40.92,5.18,-12.59],2.73,.86,0],
    ['F-01',[26.17,1.63,8.19],1.04,.39,.63],
    ['F-02',[29.03,1.63,8.19],1.04,.39,.63],
  ];
  const atlas=document.createElement('canvas');
  atlas.width=384;atlas.height=128*labels.length;
  const ctx=atlas.getContext('2d')!;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 87px sans-serif';
  const xyz:number[]=[],uv:number[]=[];
  labels.forEach(([id,p,w,h,yaw],i)=>{
    ctx.fillStyle='#263d4e';ctx.fillRect(0,i*128,384,128);
    ctx.fillStyle='#f8fbfd';ctx.fillText(id,194,i*128+68);
    ctx.fillStyle='#efad32';ctx.fillRect(0,i*128,18,128);
    for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]) {
      xyz.push(p[0]+(u-.5)*w*Math.cos(yaw),p[1]+(v-.5)*h,p[2]-(u-.5)*w*Math.sin(yaw));
      uv.push(u,1-(i+1-v)/labels.length);
    }
  });
  const panels=new THREE.BufferGeometry();
  panels.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  panels.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const mapLabels=new THREE.CanvasTexture(atlas);
  mapLabels.colorSpace=THREE.SRGBColorSpace;
  const signs=new THREE.Mesh(panels,new THREE.MeshBasicMaterial({map:mapLabels,fog:false}));
  signs.name='设备铭牌';
  scene.add(signs);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(460,24,12),
    surface(7));
  scene.add(sky);
  scene.traverse(node=>{node.userData.runtimeOnly=true;});
  function tint(palette:ScenePalette|null) {
    const main=new THREE.Color(palette?.primaryColor??0x26678d);
    // Painted finishes absorb part of the light even with a neon UI theme.
    if(palette) main.multiplyScalar(.54).lerp(new THREE.Color(0x4d5052),.17);
    const accent=new THREE.Color(palette?.secondaryColor??0xe1a42c);
    for(const {mesh,i,key} of painted) {
      mesh.setColorAt(i,key===primary?main:accent);
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  }
  return {scene,tint,clock};
}
