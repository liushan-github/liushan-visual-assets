import { parkInspection } from './parkScan';
import * as T from 'three';
import { luminousTrail } from './geometry';
import { createGrove } from './parkGrove';
import { ParkWorks } from './parkWorks';
import { ParkPlant } from './parkPlant';
import { pbrCode } from './surfacePbr';
import { parkSedan } from './parkSedan';
import { trafficMap,weatheredSurfaces } from './parkPaving';
import type { Model, XYZ } from './model';
import type { ScenePalette, SceneStyle } from './optics';

type Point = [number, number];
type Band = [row: number, thickness: number, tint?: number];
const focal = 1280;
const horizon = 192;
const slope = (304 - horizon) / focal;
const cosine = 1 / Math.hypot(1, slope);
const altitude = 107;
const eyeZ = 766;

// Camera calibration from the supplied 1080 × 608 view. A plan coordinate
// is the intersection of a sight ray with a horizontal plane in the model.
function plan([u, v]: Point, y = 0): Point {
  const scale = (altitude - y) / (v - horizon);
  return [(u - 540) * scale / cosine, eyeZ - scale * (focal + (304 - v) * slope)];
}
function elevation(z: number, v: number) {
  return altitude - (eyeZ - z) * (v - horizon) / (focal + (304 - v) * slope);
}
function vertex([x, z]: Point, y: number): XYZ {
  return [x, y, z];
}
function translate([x,z]: Point, [dx,dz]: Point, k: number): Point {
  return [x + dx*k, z + dz*k];
}
function vector([x,z]: Point, [x2,z2]: Point): Point {
  const d = Math.hypot(x2-x,z2-z) || 1;
  return [(x2-x)/d, (z2-z)/d];
}
function perpendicular([dx,dz]: Point): Point {
  return [-dz,dx];
}
function centroid(p: Point[]): Point {
  return [p.reduce((s,b) => s+b[0],0)/p.length,p.reduce((s,b) => s+b[1],0)/p.length];
}
function scaled(p: Point[], k: number) {
  const [x,z] = centroid(p);
  return p.map(([a,b]): Point => [x+(a-x)*k,z+(b-z)*k]);
}
function rectangle(center: Point, width: number, depth: number, angle: number): Point[] {
  const u: Point = [Math.cos(angle),Math.sin(angle)];
  const v = perpendicular(u);
  const front = translate(center,v,depth/2);
  const back = translate(center,v,-depth/2);
  return [translate(front,u,-width/2),translate(front,u,width/2),translate(back,u,width/2),translate(back,u,-width/2)];
}


// The material controls belong to this model instance. Both passes retain the
// same geometry and camera. Hologram tints never enter the daylight albedo.
const solar = pbrCode+`
  uniform float dayMode;
  uniform vec3 primaryTint, secondTint;
  uniform sampler2D heights,roadMask,wear,roofMask;
  // Azimuth is shared with the sheared height map below. Heights are in m.
  const vec3 sunDir=vec3(-.2912,.0932,-.9521);
  vec3 srgbPark(vec3 energy) {
    return sRGBTransferOETF(vec4(max(vec3(0.),energy),1.)).rgb;
  }
  vec3 surveyLight(PbrSurface s,vec3 eye,float visibility) {
    vec3 sky=mix(vec3(.088,.113,.155),vec3(.157,.208,.287),s.normal.y*.5+.5);
    vec3 energy=pbrLighting(s,eye,sunDir,visibility*vec3(7.7,3.83,1.45),sky);
    vec3 over=max(energy-.49,vec3(.0));
    return srgbPark(min(energy,vec3(.49))+over/(1.+over*1.94));
  }
  float nearMaterial(vec3 p) {return 1.-smoothstep(139.,420.,length(p-cameraPosition));}
  float insolation(vec3 world){
    vec2 uv=vec2(world.x-.306*world.z,world.z)/1536.+.5;
    float h=texture2D(heights,uv).r*170.;
    return mix(smoothstep(-.1,2.4,world.y-h+2.15),.48,smoothstep(.45,.50,max(abs(uv.x-.5),abs(uv.y-.5))));
  }
  float grainAt(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float field(vec2 p) {
    vec2 i=floor(p), d=fract(p);
    d=d*d*(3.-2.*d);
    return mix(mix(grainAt(i),grainAt(i+vec2(1.,0.)),d.x),
      mix(grainAt(i+vec2(0.,1.)),grainAt(i+1.),d.x),d.y);
  }
  float cloudField(vec2 p) {
    mat2 shift=mat2(1.81,1.17,-1.17,1.81);
    float t=.48*field(p);
    p=shift*p+13.;t+=.27*field(p);
    p=shift*p+7.;t+=.14*field(p);
    p=shift*p+16.;t+=.076*field(p);
    return t+.034*field(shift*p);
  }
  vec3 air(vec3 col,vec3 world) {
    vec3 ray=normalize(world-cameraPosition);
    float d=length(cameraPosition.xz-world.xz)-max(0.,length(cameraPosition.xz)-950.)*.76;
    float h=1.-exp(-pow(max(.0,(d-440.)/1000.),1.74));
    float mu=max(.0,dot(ray,sunDir));
    float bloom=pow(mu,9.)*.45+pow(mu,32.)*.54;
    float layer=smoothstep(0.,104.,world.y);
    vec3 mist=mix(vec3(.447,.541,.632),vec3(1.,.697,.435),bloom);
    mist+=vec3(.128,.081,.053)*pow(mu,77.);
    h=clamp(h*(1.-.16*layer)+.109*bloom*smoothstep(230.,1010.,d),0.,.997);
    return mix(col,mist,h*.958);
  }
  vec3 diffuseAt(vec3 base,vec3 n,float sun) {
    float diffuse=max(0.,dot(sunDir,n));
    float hemi=clamp(n.y*.5+.5,0.,1.);
    vec3 sky=vec3(.178,.228,.303)+hemi*vec3(.248,.271,.293);
    return base*sqrt(sky*sky+vec3(2.61,1.22,.386)*(diffuse*sun));
  }

  vec3 clouds(vec3 d) {
    d=normalize(d);
    float h=max(-.01,d.y);
    float mu=max(0.,dot(d,sunDir));
    float a=length(d-sunDir);
    float edge=exp(-max(.0,h)*12.);
    vec3 zenith=mix(vec3(.242,.399,.548),vec3(.101,.181,.306),smoothstep(.04,.52,h));
    vec3 horizon=mix(vec3(.643,.666,.688),vec3(.986,.660,.419),pow(mu,7.));
    vec3 sky=mix(zenith,horizon,edge);
    vec2 p=d.xz/max(.055,h+.095);
    float cirrus=cloudField(p*vec2(1.06,1.33)+vec2(34.,12.8));
    float strata=cloudField(p*vec2(1.494,5.65)+4.6*cirrus);
    float veil=smoothstep(.34,.76,.41*cirrus+.59*strata)*smoothstep(.0,.060,h);
    vec3 frost=mix(vec3(.55,.596,.651),vec3(.944,.712,.48),pow(mu,9.));
    sky=mix(sky,frost,veil*.75);
    sky+=vec3(.821,.482,.196)*(.234*pow(mu,11.)+.45*exp(-a*9.));
    sky+=vec3(.75,.549,.432)*exp(-a*37.);
    sky+=vec3(1.,.784,.487)*(1.-smoothstep(.004,.0058,a));
    vec2 horizonXZ=d.xz;
    float ridge=field(horizonXZ*16.)*.015+field(horizonXZ*63.)*.003+field(horizonXZ*197.)*.0018;
    vec3 haze=mix(vec3(.48,.567,.654),vec3(.987,.69,.44),.47*pow(mu,9.)+.53*pow(mu,32.));
    sky=mix(sky,haze,1.-smoothstep(ridge-.021,ridge+.019,d.y));
    return sky;
  }
`;
// Assign an albedo and a finish family to the existing mesh once, rather
// than interpreting blue luminance as a physical surface in the shader.
function daylightSurfaces(data:number[],site:boolean) {
  const count=data.length/3;
  const out=new Float32Array(count*4);
  const slots=new Map<number,[number,number]>();
  const assign=(ink:number[],albedo:number,finish=4)=>{
    ink.forEach(key=>slots.set(key,[albedo,finish]));
  };
  if(site) {
    assign([0x1f314d,0x173744,0x113a45],0x679244,1);
    assign([0x192840,0x111d2d,0x101e31,0x121f34,0x152a41,0x1b304a],0x515660,2);
    assign([0x0e1b2a,0x0b1527],0x383c43,2);
    assign([0x6690a8,0x7396ad,0x35516a,0x5e8aa3,0x3b7088,0x354765,0x296090,0x215380],0xe6e3d7,3);
    assign([0x284564,0x146dbd],0xd9b36a,3);
    assign([0x101d2c,0x25465b,0x0b1628,0x0c1b30,0x102134],0xa4a4a0);
    assign([0x2b425e,0x253b54,0x263f56,0x2c4a5c],0xb8b5aa);
    assign([0x1d93ad,0x245b75,0x143e57,0x286381,0x31778b],0x4197aa);
  } else {
    assign([0x334446],0x66777e,9);
    assign([0x1c4260,0x28405e,0x335775],0xa2a9ad,5);
    assign([0x355779],0xb6b6b2,5);
    assign([0x304c6b],0xbeb7aa,5);
    assign([0x2e4e70],0x929899,5);
    assign([0x18344b,0x071526,0x112038],0x494c4e);
    assign([0x4b6984,0x507c96,0x426283,0x27486a,0x264763,0x173750,0x273f58],0xc9c8c2);
    assign([0x40607a,0x0d2c46,0x081d32,0x1b415a,0x274d68,0x081d33],0xaeb7bd);
    assign([0x102c44,0x092d51,0x07192c],0x283e4b);
    assign([0x0c263c,0x153449,0x163742,0x172c35],0x655445);
    assign([0x3b5c76,0x344f6a,0x426888,0x2c475d],0x777b7f);
    assign([0x76d6ee,0x5bb2d4,0x38c2ed],0x92a7ac,6);
  }
  for(let i=0;i<count;i++) {
    const r=Math.round(data[3*i]*255),g=Math.round(data[3*i+1]*255),b=Math.round(data[3*i+2]*255);
    const key=(r<<16)|(g<<8)|b;
    const slot=slots.get(key);
    const value=slot?.[0]??(site?0x9b9e9a:0x697681);
    out[i*4]=(value>>16)/255;
    out[i*4+1]=((value>>8)&255)/255;
    out[i*4+2]=(value&255)/255;
    out[i*4+3]=slot?.[1]??(!site && b>165 && r<38 ? 7 : 4);
  }
  return new T.BufferAttribute(out,4);
}

class Surfaces {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  vertex(p: XYZ, tint: number) {
    this.positions.push(...p);
    this.colors.push((tint >> 16)/255, ((tint >> 8)&255)/255, (tint&255)/255);
  }
  quad(a: XYZ,b: XYZ,c: XYZ,d: XYZ,tint: number, endTint = tint) {
    const i = this.positions.length/3;
    this.vertex(a,tint);
    this.vertex(b,tint);
    this.vertex(c,endTint);
    this.vertex(d,endTint);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  wall(a: Point, b: Point, bottom: number, top: number, tint: number, endTint = tint) {
    this.quad(vertex(a,bottom),vertex(b,bottom),vertex(b,top),vertex(a,top),tint,endTint);
  }
  cap(p: Point[], y: number, tint: number) {
    if (p.length === 4) {
      this.quad(vertex(p[0],y),vertex(p[1],y),vertex(p[2],y),vertex(p[3],y),tint);
      return;
    }
    const n = this.positions.length/3;
    for (const pt of p) this.vertex(vertex(pt,y),tint);
    for (const [i,j,k] of T.ShapeUtils.triangulateShape(p.map(pt=>new T.Vector2(...pt)),[])) {
      this.indices.push(n+i,n+j,n+k);
    }
  }
  solid(p: Point[], lo: number, hi: number, tint: number, roof: number) {
    p.forEach((a,i) => this.wall(a,p[(i+1)%p.length],lo,hi,tint));
    this.cap(p,hi,roof);
  }
  geometry() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    geometry.setIndex(this.indices);
    return geometry;
  }
  addTo(root: T.Group, name: string, shadow?: T.Texture) {
    const geometry=this.geometry();
    geometry.setAttribute('solarData',daylightSurfaces(this.colors,!!shadow));
    const mesh = new T.Mesh(geometry,new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      uniforms:shadow ? { siteShadows:{value:shadow} } : {},
      defines:shadow ? { SITE:1 } : {},
      vertexShader: `
        varying vec3 shade;
        varying vec3 world;
        varying vec4 albedo;
        attribute vec4 solarData;
        void main(){
          albedo=solarData;
          shade=color;
          world=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec3 shade;
        varying vec3 world;
        varying vec4 albedo;
        #ifdef SITE
          uniform sampler2D siteShadows, solarMap;
        #endif
        // Derivative-aware mortar joints, louvers and mullions stay smooth
        // through an oblique view or a close-up of the roof.
        float joint(float p, float thickness){
          float dp=max(.001,fwidth(p));
          float d=abs(fract(p+.5)-.5);
          return (1.-smoothstep(thickness-dp*.5,thickness+dp*.5,d))*(1.-smoothstep(.22,.72,dp));
        }
        vec2 joints(vec2 uv,float t){
          return vec2(joint(uv.x,t),joint(uv.y,t));
        }
        void main(){
          vec3 col=shade;
          vec2 p=world.xz;
          vec3 direction=normalize(cameraPosition-world);
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          #ifdef SITE
            vec2 uv=.5+p/1400.;
            float shadeMask=texture2D(siteShadows,uv).r;
            float fade=1.-smoothstep(.44,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
            col*=mix(1.,shadeMask,fade);
            vec2 paving=joints(p*vec2(.46,.86),.012);
            float tile=max(paving.x,paving.y);
            float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            col+=(grain-.5)*.006;
            if(world.y<.14 && world.y>-.018 || world.y<-.145 && max(abs(p.x),abs(p.y))<650.){
              col*=1.-.14*tile;
              vec2 major=joints(p/15.,.006);
              col*=1.-.087*max(major.x,major.y);
            }
            if(dayMode>.5) {
              vec3 solarBase=albedo.rgb;
              float finish=albedo.a;
              vec3 tracks=texture2D(roadMask,.5+p/1024.).rgb;
              vec3 grit=texture2D(wear,p/4.52).rgb;
              if(finish>1.5 && finish<3.5 && world.y<.93) {
                if(tracks.b>.398) discard;
                if(finish>2.5&&tracks.g>.503&&world.y<.29&&shade.r<.49) discard;
              }
              float relief=field(p*.26)*.08+field(p*1.41)*.033;
              vec3 shadowMap=texture2D(solarMap,.5+p/1024.).rgb*(1.-smoothstep(483.,510.,max(abs(p.x),abs(p.y))));
              vec2 macro=joints(p/3.6,.006);
              if(finish<1.5) {
                float variation=.48*field(p*.068)+.23*field(p*.4)+.29*field(p*.022);
                float band=sin((p.x*.84+p.y*.62)*.49)*.012;
                solarBase=mix(vec3(.235,.355,.15),vec3(.559,.651,.348),variation+band);
                float cut=.64*grit.g+.36*texture2D(wear,p/11.87).g-.527;
                vec2 seams=joints(p*vec2(1.67,2.86),.018);
                solarBase+=cut*.426+relief-.059;
                float path=smoothstep(.272,.676,shadowMap.g+.053*cut);
                vec3 walk=mix(vec3(.487,.472,.442),vec3(.748,.724,.678),grit.b);
                walk*=1.-.19*max(seams.x,seams.y)-.094*max(macro.x,macro.y);
                solarBase=mix(solarBase,walk,path);
              } else if(finish<2.5) {
                float binder=texture2D(wear,p/8.71).r;
                float repair=smoothstep(.695,.814,field(p*.068)+.153*field(p*.315));
                solarBase+=vec3((grit.r-.494)*.261+(binder-.49)*.112+relief-.056);
                solarBase*=1.-.32*tracks.r-.156*repair;
                float flint=field(p*3.12)+.38*field(p*1.71);
                solarBase+=.098*(flint-.697);
              } else if(finish<3.5) {
                solarBase*=.861+.219*grit.r-.198*tracks.r-.057*grit.b;
              } else {
                solarBase+=vec3(relief-.051+.023*(grain-.5));
                solarBase*=1.-.13*tile-.08*max(macro.x,macro.y);
              }
              float glow=texture2D(heights,.5+p/1536.).g;
              float exposure=insolation(world);
              float occlusion=1.-mix(1.,shadeMask,fade);
              float shadeFactor=max(shadowMap.r,world.y>.37?0.:shadowMap.b);
              float light=exposure*(1.-.976*shadeFactor);
              vec3 daylight=diffuseAt(solarBase,n,light);
              float detail=nearMaterial(world);
              float film=0.;
              if(pbrReady>.5&&detail>.0){
                float layer=finish<1.5?(shadowMap.g>.41?5.:3.):finish<3.5?0.:1.;
                vec2 mapPoint=abs(n.y)>.72?p:vec2(dot(p,vec2(n.z,-n.x)),world.y);
                PbrSurface s=samplePbr(layer,mapPoint/(layer==0.?3.26:layer==3.?2.49:2.7),world,n);
                if(layer==0.) {
                  float weather=smoothstep(.26,.65,.69*field(p*.17)+.31*field(p*.68));
                  film=.51*tracks.r+.47*weather;
                  s.roughness=mix(s.roughness,.241,.91*film);
                  s.albedo*=.996-.44*film;
                  if(finish>2.5){
                    s.albedo=mix(s.albedo,solarBase*solarBase,clamp(.85-.28*tracks.r,0.,1.));
                    s.roughness=.648;
                  }
                } else if(layer==3.) {
                  float patchiness=.764+.39*field(p*.18)+.134*field(p*.784);
                  s.albedo*=mix(vec3(.254,.543,.256),vec3(.497,.638,.316),field(p*.061))*patchiness;
                  s.roughness=max(.692,s.roughness);
                } else if(layer==5.)s.albedo*=vec3(1.44,1.524,1.71);
                vec3 physical=surveyLight(s,direction,light);
                daylight=mix(daylight,physical,detail*.835);
              }
              daylight*=1.-.416*occlusion-.23*shadeFactor;
              if(finish<1.5&&shadowMap.g<.36)daylight*=vec3(.913,.964,.847);
              daylight+=glow*vec3(.195,.109,.051)*(.84+relief);
              if(finish>1.5 && finish<3.5 && n.y>.5) {
                // An uneven film of moisture on aggregate asphalt catches low
                // grazing glints. Markings have a rougher micro-surface.
                float wetness=smoothstep(.17,.731,field(p*.77)*.33+.67*field(p*.117));
                wetness=mix(wetness,1.,.49*tracks.r);
                float rough=.44*field(p*2.7)+.56*grit.r;
                vec3 ripple=normalize(n+vec3(rough-.5,0.,field(p*1.543)-.5)*.127);
                vec3 reflected=reflect(-direction,ripple);
                float glint=pow(max(.0,dot(reflected,sunDir)),91.+67.*wetness);
                vec3 ambient=mix(vec3(.24,.326,.399),vec3(.937,.621,.359),pow(max(0.,dot(reflected,sunDir)),7.));
                float coat=.095+.53*pow(1.-abs(dot(direction,ripple)),2.);
                daylight=mix(daylight,ambient,coat*(.27+.73*wetness)*(.22+.69*light)*(1.-.78*pbrReady*detail));
                daylight+=vec3(.96,.63,.34)*glint*light*(.19+wetness*.91)*(1.-.626*pbrReady*detail);
                daylight+=vec3(.236,.144,.055)*glow*(.25+wetness*.85+.18*film)*rough;
              }
              if(world.y<.06 && finish<1.5) {
                daylight=mix(daylight,vec3(.40,.507,.52),smoothstep(440.,920.,length(world.xz))*.94);
              }
              col=air(daylight,world);
            }
          #else
            float surface=abs(n.y);
            vec2 roofSeams=joints(p/2.4,.009);
            vec2 fine=joints(p/1.2,.017);
            float floorPlate=joint(world.y/3.,.035);
            if(shade.b>.53 && shade.g>.25){
              // Reflected strips of polished metal between luminous glass fins.
              float plane=max(fine.x*abs(n.z),fine.y*abs(n.x));
              col*=1.-.24*plane-.07*floorPlate;
              col+=vec3(.04,.085,.09)*pow(max(0.,1.-abs(dot(direction,n))),2.);
            } else if(surface>.7) {
              float skylight=.95+.08*direction.y;
              col*=skylight*(1.-.23*max(roofSeams.x,roofSeams.y));
              col+=vec3(.008,.018,.03)*max(fine.x,fine.y);
            } else {
              col*=.86+.18*max(0.,dot(n,normalize(vec3(-.4,.6,.8))));
            }
            if(dayMode>.5){
              vec3 pigment=albedo.rgb;
              float finish=albedo.a;
              float exposure=insolation(world);
              float weathering=field(p*.66)*.067+field(p*.086)*.093-.08;
              if(finish>8.5) {
                float floorLedge=joint(world.y/3.6,.136);
                float frame=joint(dot(p,vec2(n.z,-n.x))/3.15,.062);
                vec3 backdrop=mix(vec3(.286,.387,.452),vec3(.58,.612,.619),max(floorLedge,frame));
                col=diffuseAt(backdrop,n,exposure);
              } else if(finish>6.5) {
                // During the day the illuminated storeys are reflective glass
                // bands. Corporate trim occupies the metal rail only.
                float m=max(fine.x*abs(n.z),fine.y*abs(n.x));
                float level=smoothstep(2.,112.,world.y);
                vec3 glass=mix(vec3(.137,.24,.30),vec3(.34,.52,.62),level);
                vec3 brand=mix(secondTint,primaryTint,smoothstep(.41,.88,shade.g));
                pigment=mix(glass,brand,.14+.17*shade.g);
                pigment=mix(pigment,vec3(.82,.82,.77),m*.68);
                if(surface>.65) pigment=mix(vec3(.84,.86,.85),brand,.21);
                vec2 panel=vec2(dot(p,vec2(n.z,-n.x))*.427,world.y*.352);
                float reveal=joint(panel.x,.028);
                float louvre=joint(panel.y*11.7,.095);
                float row=grainAt(vec2(floor(panel.x),floor(panel.y*.2)));
                float metallic=.087*pow(max(0.,dot(reflect(-direction,n),sunDir)),8.);
                col=diffuseAt(pigment,n,exposure)+.041*shade.g;
                col+=vec3(.039,.062,.076)*row;
                col+=vec3(.072,.081,.102)*(reveal-.94*louvre);
                col+=vec3(.63,.418,.241)*metallic*exposure;
              } else {
                pigment+=weathering*mix(.27,.86,surface);
                float grit=.495*field(world.xz*2.91)+.505*texture2D(wear,world.xz/9.43).b;
                float roughness=.46+.41*grit+.13*field(world.xz*.135);
                float sheen=pow(max(0.,dot(reflect(-direction,n),sunDir)),24.+56.*roughness);
                col=diffuseAt(pigment,n,exposure)+vec3(.415,.245,.126)*sheen*exposure*(1.-.79*roughness);
                if(pbrReady>.5&&nearMaterial(world)>.0&&finish<5.5){
                  vec2 uv=surface>.69?p:vec2(dot(p,vec2(n.z,-n.x)),world.y);
                  PbrSurface s=samplePbr(1.,uv/3.83,world,n);
                  s.albedo*=mix(vec3(.974,1.,1.139),pigment*pigment*2.22,surface>.694?.19:.883);
                  col=mix(col,surveyLight(s,direction,exposure),nearMaterial(world)*.828);
                }
                if(surface>.7) {
                  vec2 tile=floor(p/2.4);
                  float damp=field(p*.057)*.75+grit*.25;
                  float rim=joint(p.x/4.8+.012,.005)+joint(p.y/4.8+.012,.005);
                  col*=(.853+.115*grit+.097*grainAt(tile))*(1.-.206*max(roofSeams.x,roofSeams.y));
                  col+=vec3(.048,.042,.038)*rim;
                  vec3 roofRay=reflect(-direction,n);
                  float shadow=1.-exposure;
                  float reflection=pow(max(.0,dot(roofRay,sunDir)),12.)*.247;
                  col+=vec3(.67,.424,.208)*reflection*exposure*smoothstep(.32,.79,damp);
                  col+=vec3(.039,.059,.077)*shadow*damp;
                  if(finish>4.5&&finish<5.5)col*=1.-.572*texture2D(roofMask,world.xz/640.+vec2(.5,1./3.)).r;
                }
                if(finish>5.5 && finish<6.5) col=mix(vec3(1.,.767,.522),primaryTint,.17);
              }
              col=air(col,world);
            }
          #endif
          gl_FragColor=vec4(col,1.);
        }
      `,
    }));
    mesh.name = name;
    root.add(mesh);
  }
}

// A glazed curtain wall remains resolved at close range. Derivative filtering
// fades mullions below one pixel without changing the physical window pitch.
class Glass extends Surfaces {
  cells: number[] = [];
  blocks: number[] = [];
  panel(a: Point,b: Point,h: number,tint: number,seed: number,style: number,tone:number) {
    this.blocks.push(tone,h,tone,h,tone,h,tone,h);
    const nx = Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1]) / (style===1 ? 2.05 : 1.65)));
    const ny = Math.max(2,Math.round(h/3.0));
    this.wall(a,b,0,h,tint);
    this.cells.push(0,0,seed,style,nx,0,seed,style,nx,ny,seed,style,0,ny,seed,style);
  }
  override addTo(root: T.Group,name: string) {
    const geometry = this.geometry();
    geometry.setAttribute('cells',new T.Float32BufferAttribute(this.cells,4));
    geometry.setAttribute('plot',new T.Float32BufferAttribute(this.blocks,2));
    const mesh = new T.Mesh(geometry,new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      vertexShader: `
        attribute vec4 cells;
        attribute vec2 plot;
        varying vec4 grid;
        varying vec2 block;
        varying vec3 shade;
        varying vec3 world;
        void main(){
          grid=cells;
          block=plot;
          shade=color;
          world=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec4 grid;
        varying vec2 block;
        varying vec3 shade;
        varying vec3 world;
        float hash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float slit(float d,float width,float aa){
          return 1.-smoothstep(width-aa*.5,width+aa*.5,abs(d));
        }
        void main(){
          vec2 id=floor(grid.xy)+grid.z;
          vec2 pos=fract(grid.xy);
          vec2 fw=max(fwidth(grid.xy),vec2(.001));
          vec2 edge=.5-abs(pos-.5);
          vec3 view=normalize(cameraPosition-world);
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          vec3 right=vec3(n.z,0.,-n.x);
          float nv=abs(dot(view,n));
          float fresnel=.04+.96*pow(1.-nv,3.);
          float r=hash(id),row=hash(vec2(id.y,grid.z));
          float detail=1.-smoothstep(.19,.81,max(fw.x,fw.y));
          float high=1.-smoothstep(.062,.25,max(fw.x,fw.y));
          float beam=step(.857,r)*(.34+.66*row)+step(.83,row)*(.46+.54*r);
          float tower=step(.5,grid.w)*(1.-step(1.5,grid.w));
          // Interior lights and shades sit behind the pane and shift in
          // parallax when viewed down a street.
          vec2 inner=pos-.12*vec2(dot(view,right),view.y)/max(.4,nv);
          float interior=smoothstep(-.03,.055,inner.x)*(1.-smoothstep(.94,1.03,inner.x));
          float strip=slit(inner.y-.76,.032,fw.y);
          float slats=.5+.5*cos(82.*inner.y);
          float blind=mix(1.,.62+.38*slats,high*step(r,.21)*step(.4,inner.y));
          vec3 cyan=vec3(.025,.32,.45);
          vec3 glass=shade*(.86+.15*row+.13*r);
          float lamps=mix(.068,.61,1.-tower)*beam;
          glass+=cyan*lamps*(.22+.73*smoothstep(.10,.81,pos.y)+.84*strip*detail)*blind*(.37+.63*interior);
          glass+=cyan*.045*r;
          // Gradient of the sky and dark neighboring rooflines on the glazing.
          vec3 ray=reflect(-view,n);
          float azimuth=dot(ray,right)*31.+grid.z;
          float skyline=.055+.22*hash(vec2(floor(azimuth),grid.z));
          float sky=smoothstep(skyline-.075,skyline+.1,ray.y+world.y*.002);
          glass+=mix(vec3(.002,.010,.017),vec3(.021,.070,.102),sky)*(.5+fresnel);
          glass+=vec3(.025,.077,.116)*fresnel;
          float sill=mix(.15,.082,tower);
          vec2 pane=smoothstep(vec2(.026,sill)-fw*.5,vec2(.026,sill)+fw*.5,edge);
          float frame=mix(.67,pane.x*pane.y,detail);
          vec3 spandrel=shade*(.59+.15*tower);
          vec3 col=mix(spandrel,glass,frame);
          float rim=slit(pos.y-sill,.012,fw.y)*detail;
          float post=slit(pos.x-.031,.008,fw.x)*high;
          col+=vec3(.024,.088,.126)*(rim+post*.54);
          col*=.61+.39*smoothstep(0.,4.4,world.y);
          if(dayMode>.5) {
            // The reflected skyline changes with camera azimuth. Pane-to-pane
            // misalignment, venetian blinds and jambs are local to the facade.
            float level=clamp(world.y/block.y,0.,1.);
            float facade=block.x;
            // Reflected rooflines and venetian blinds are sampled separately.
            // Office lighting sits behind the glass at a second parallax depth.
            vec3 reflected=ray;
            reflected.xz+=right.xz*((r-.5)*.023+(pos.x-.5)*.007);
            reflected.y+=.031+(row-.5)*.012+(pos.y-.5)*.008;
            // Project adjacent glazed elevations onto the reflected ray.
            // Baked panel pitch and the ray origin keep their verticals and
            // parallax continuous across a whole side, rather than a pane.
            float reach=68./max(.35,dot(n,reflected));
            // Sample the real extruded neighbours along the reflection.
            // Restrict the additional lookups to resolvable window bays.
            float roof=-1.;
            if(detail>.26) {
              for(int k=1;k<=9;k++) {
                float t=float(k)*(8.+float(k)*.666);
                vec3 sampleAt=world+reflected*t;
                if(sampleAt.y<.32) break;
                vec3 survey=texture2D(roadMask,.5+sampleAt.xz/1024.,-1.).rgb;
                if(survey.b>.966&&survey.r*170.>sampleAt.y-.95){
                  roof=survey.r*170.;reach=t;
                  break;
                }
              }
            }
            vec2 mirror=vec2(dot(world+reflected*reach,right),world.y+reach*reflected.y);
            float vertical=reflected.y+world.y*.00223;
            float district=floor((mirror.x+grid.z*13.)/29.);
            float summit=roof>.0?roof:6.+hash(vec2(district,2.))*35.;
            vec3 skyLight=clouds(vec3(reflected.x,vertical,reflected.z));
            if(pbrReady>.5&&nearMaterial(world)>.0) {
              vec3 probe=srgbPark(pbrReflection(normalize(reflected),.053+.038*row));
              skyLight=mix(skyLight,probe,.748*nearMaterial(world));
            }
            vec2 reflectedGrid=mirror/vec2(1.79,3.05);
            vec2 sillEdge=abs(fract(reflectedGrid)-.5);
            float ledges=smoothstep(.28,.386,sillEdge.y);
            float piers=smoothstep(.41,.49,sillEdge.x);
            vec3 city=mix(vec3(.067,.116,.152),vec3(.288,.37,.446),hash(vec2(district,4.)));
            float tint=hash(floor(reflectedGrid));
            float lightBand=step(.893,hash(floor(reflectedGrid*vec2(.32,1.))));
            city+=detail*(.153*ledges+.085*piers+.083*tint-.114);
            city+=vec3(.395,.248,.116)*lightBand*detail*(1.-ledges);
            float leaves=field(mirror*.233);
            vec3 foreground=mix(vec3(.098,.142,.121),vec3(.214,.286,.336),smoothstep(-.56,.0,reflected.y));
            city=mix(city,foreground*(.49+leaves),1.-smoothstep(2.,6.+leaves*2.45,mirror.y));
            float nearRoof=smoothstep(summit-1.,summit+1.,mirror.y);
            if(roof>.0) {
              city*=.84+.29*smoothstep(.0,roof,mirror.y);
              city+=vec3(.128,.124,.117)*slit(mirror.y-roof+.69,.283,fw.y);
            }
            float distantSky=smoothstep(-.049,.115,vertical);
            vec3 environment=mix(city,skyLight,.79*nearRoof+.21*distantSky);
            vec3 glazing=mix(vec3(.112,.17,.196),vec3(.068,.126,.178),step(.26,facade));
            float exposure=insolation(world+n*1.1);
            float direct=max(0.,dot(n,sunDir))*exposure;
            float faceAdjust=hash(vec2(grid.z,5.));
            vec3 reflection=environment*mix(vec3(.68,.805,.894),vec3(.551,.761,.902),tower);
            if(pbrReady>.5&&nearMaterial(world)>.0){
              vec3 trace=srgbPark(pbrReflection(normalize(reflected),.061+.031*r));
              float blend=.255+.312*nearRoof;
              reflection=mix(reflection,trace*vec3(.472,.617,.697),blend*nearMaterial(world));
            }
            vec3 reflectance=mix(glazing,reflection,.45+.28*fresnel+.206*tower);
            reflectance*=.67+.453*sqrt(level)+.137*faceAdjust;
            reflectance*=.86+.187*exposure+.123*direct;
            reflectance+=vec3(.031,.038,.041)*(r+row-.86);
            // Multiple panes share an office bay. Their diffusers, deep
            // reveals and irregular blinds remain coherent when zooming in.
            float suite=hash(vec2(floor(id.x*.28),id.y));
            float office=step(.773,suite*.74+row*.26)+.71*step(.938,row)*step(.42,r);
            float hot=clamp(office*.84+step(.955,r)*.681,0.,1.);
            float shadeY=.52+.43*suite;
            float shades=step(.78,r)*step(inner.y,shadeY);
            vec3 curtain=mix(vec3(.401,.391,.36),vec3(.502,.521,.521),row);
            reflectance=mix(reflectance,curtain,shades*interior*detail*.161);
            float flare=pow(max(dot(normalize(reflected),sunDir),0.),121.);
            reflectance+=vec3(1.,.70,.316)*flare*exposure;
            vec3 tungsten=mix(vec3(1.,.601,.271),vec3(.958,.811,.593),step(.81,row));
            // The view ray meets a rear wall, a fixture on the suspended
            // ceiling, and an intermediate layer of desks and partitions.
            vec2 slope=vec2(dot(view,right)*1.05,view.y*.65)/max(.22,nv);
            vec2 rear=grid.xy-slope*1.75;
            vec2 desk=grid.xy-slope*.52;
            float jamb=slit(fract(rear.x*.357)-.5,.023,fw.x*.45);
            float coffer=slit(fract(rear.x*.72+.2)-.5,.034,fw.x);
            float drywall=step(.66,hash(vec2(floor(rear.x*.61),id.y)))*step(.43,fract(rear.x*.61));
            float shelf=slit(fract(desk.x*.73)-.47,.29,fw.x);
            float monitor=shelf*slit(fract(desk.y)-.396,.091,fw.y);
            float sillDark=1.-smoothstep(.19,.34,fract(desk.y));
            float blindrail=.51+.46*cos(81.*pos.y);
            float recessLight=(.58+.42*interior)*(.84+.16*blind);
            float fixture=strip*(1.-.59*coffer);
            float backWall=.32+.331*smoothstep(.12,.89,inner.y)+.816*fixture;
            float interiorMask=clamp(.41*jamb+.246*drywall+.426*monitor+.358*sillDark,0.,.83);
            backWall*=1.-interiorMask*mix(.32,1.,high);
            backWall*=1.-shades*(.29+.36*blindrail*high);
            reflectance*=1.-high*(.141*interiorMask+.102*shades*blindrail);
            reflectance+=vec3(.069,.067,.063)*high*fixture*step(.324,r);
            vec3 lampsDay=tungsten*mix(.491,backWall*recessLight,detail)*hot;
            reflectance+=lampsDay*(1.-fresnel*.58)*(.87+.48*r);
            vec3 limestone=mix(vec3(.57,.576,.548),vec3(.764,.707,.633),step(.48,facade));
            if(facade<.23) limestone=vec3(.541,.351,.245);
            if(facade>.82) limestone=vec3(.33,.361,.402);
            limestone=mix(limestone,vec3(.374,.437,.491),tower*.86);
            limestone*=.86+.11*row+.08*r;
            reflectance+=vec3(.073,.087,.08)*tower*step(.91,hash(vec2(id.x,grid.z)));
            reflectance*=1.-.13*tower*step(.77,hash(vec2(id.x,grid.z+1.)));
            float postWidth=mix(.055,.021,tower),beamWidth=mix(.132,.063,tower);
            vec2 opening=smoothstep(vec2(postWidth,beamWidth)-fw*.5,vec2(postWidth,beamWidth)+fw*.5,edge);
            float window=mix(mix(.66,.86,tower),opening.x*opening.y,detail);
            vec3 shell=diffuseAt(limestone,n,exposure);
            if(pbrReady>.5&&nearMaterial(world)>.0) {
              PbrSurface s=samplePbr(1.,vec2(dot(world,right),world.y)/2.79,world,n);
              s.albedo*=limestone*limestone*2.09;
              shell=mix(shell,surveyLight(s,view,exposure),.79*nearMaterial(world));
            }
            float recess=.13*slit(pos.x-postWidth,.032,fw.x)+.22*slit(pos.y-(1.-beamWidth),.054,fw.y);
            reflectance*=1.-detail*recess;
            // A recessed transom casts a very narrow return shadow.
            float lip=slit(pos.y-.812,.017,fw.y)*step(.54,faceAdjust);
            float brushed=slit(pos.x-.97,.007,fw.x);
            reflectance+=high*(brushed*.047-.103*lip);
            shell*=.84+.14*field(world.xz*.34)+.08*hash(id);
            vec3 day=mix(shell,reflectance,window);
            day+=mix(vec3(.029,.039,.049),vec3(.397,.229,.101),direct)*(slit(pos.x-.014,.01,fw.x)+.84*slit(pos.y-beamWidth,.014,fw.y))*detail;
            day*=.64+.36*smoothstep(0.,6.3,world.y);
            day=mix(day,vec3(.093,.147,.159),.07*(1.-level));
            col=air(day,world);
          }
          gl_FragColor=vec4(col,1.);
        }
      `,
    }));
    mesh.name = name;
    root.add(mesh);
  }
}

function horizonDome(root: T.Group) {
  const mesh = new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader: [
      'varying vec3 ray;',
      'void main(){ray=position;',
      'gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}',
    ].join('\n'),
    fragmentShader: [
      'varying vec3 ray;',
      'void main(){float h=normalize(ray).y;',
      'if(dayMode>.5){gl_FragColor=vec4(clouds(normalize(ray)),1.); return;}',
      'vec3 dusk=mix(vec3(31.,49.,77.),vec3(80.,110.,150.),smoothstep(-.02,.172,h));',
      'dusk=mix(dusk,vec3(9.,20.,48.),smoothstep(.16,.66,h));',
      'gl_FragColor=vec4((h<0.?vec3(31.,49.,77.):dusk)/255.,1.);}',
    ].join('\n'),
  }));
  mesh.name = '蓝调天幕';
  mesh.frustumCulled=false;
  mesh.renderOrder=-100;
  root.add(mesh);
}

function addGlow(root: T.Group, points: number[], optics: number[]) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('optics',new T.Float32BufferAttribute(optics,2));
  const spots = new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{screenHeight:{value:608}},
    vertexShader: [
      'attribute vec2 optics; uniform float screenHeight,dayMode; varying float power;',
      'void main(){vec4 p=modelViewMatrix*vec4(position,1.); power=optics.y;',
      'gl_Position=projectionMatrix*p;',
      'if(dayMode>.5){power=optics.x==11.?.84:optics.x==9.?.29:0.;if(power==0.) gl_Position=vec4(3.,3.,3.,1.);}',
      'gl_PointSize=clamp(screenHeight*.5*projectionMatrix[1][1]*optics.x/(-p.z),1.,180.);}',
    ].join('\n'),
    fragmentShader: [
      'varying float power;',
      'void main(){float d=length(gl_PointCoord-.5)*2.;',
      'if(dayMode>.5){float core=exp(-d*d*172.)+.39*exp(-d*7.);',
      'gl_FragColor=vec4(1.,.768,.477,power*core);return;}',
      'gl_FragColor=vec4(.022,.65,1.,power*exp(-d*d*3.65)*max(0.,1.-d));}',
    ].join('\n'),
  }));
  const size = new T.Vector2();
  spots.name='玻璃幕墙泛光';
  spots.onBeforeRender=renderer=>{spots.material.uniforms.screenHeight.value=renderer.getDrawingBufferSize(size).y;};
  root.add(spots);
}


// World-space contact and cast shadows, painted once from the footprint of
// each extruded building. This avoids a full shadow-map pass during orbit.
function createSiteShadows() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1536;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='white';
  ctx.fillRect(0,0,1536,1536);
  ctx.translate(768,768);
  ctx.scale(1536/1400,1536/1400);
  ctx.lineJoin='round';
  ctx.fillStyle=ctx.strokeStyle='#050505';
  function building(footprint: Point[],height:number) {
    const [x,z]=footprint[0];
    if(Math.abs(x)>690||Math.abs(z)>690) return;
    ctx.beginPath();
    ctx.moveTo(x,z);
    for(const pt of footprint.slice(1)) ctx.lineTo(...pt);
    ctx.closePath();
    ctx.globalAlpha=.21;
    ctx.fill();
    for(const [w,a] of [[12,.065],[6,.13],[2.3,.23]]) {
      ctx.lineWidth=w;
      ctx.globalAlpha=a;
      ctx.stroke();
    }
    const k=Math.min(height,85);
    ctx.beginPath();
    for(const [a,b] of footprint) ctx.lineTo(a+.32*k,b-.18*k);
    ctx.closePath();
    ctx.globalAlpha=.18;
    ctx.fill();
    ctx.globalAlpha=.04;
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.beginPath();
    footprint.forEach(([x,z],i)=>{
      const [u,v]=footprint[(i+1)%footprint.length];
      if((v-z)*.32+(u-x)*.18>0) return;
      ctx.moveTo(x,z);
      ctx.lineTo(u,v);
      ctx.lineTo(u+.32*k,v-.18*k);
      ctx.lineTo(x+.32*k,z-.18*k);
      ctx.closePath();
    });
    ctx.globalAlpha=.19;
    ctx.fill();
  }
  function tree(x:number,z:number,h:number) {
    ctx.globalAlpha=.25;
    ctx.beginPath();
    ctx.ellipse(x+h*.35,z-h*.24,h*.94,h*.72,-.39,0,2*Math.PI);
    ctx.fill();
  }
  function texture() {
    const map=new T.CanvasTexture(canvas);
    map.flipY=false;
    return map;
  }
  return {building,tree,texture};
}

// A narrow reflective canal. Intersect the view ray reflected off the
// moving surface with the measured direction, height and lit floors of
// neighboring towers. All coordinates remain in world space during orbit.
function addWater(root:T.Group,surface:Surfaces,mirrors:T.Vector4[],litFloors:T.Vector4[]) {
  const clock={value:0};
  const water=new T.Mesh(surface.geometry(),new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{
      time:clock,buildings:{value:mirrors},lamps:{value:litFloors},
    },
    defines:{ TOWER_COUNT:mirrors.length },
    vertexShader: `
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 world;
      uniform float time;
      uniform sampler2D solarMap;
      uniform vec4 buildings[TOWER_COUNT];
      uniform vec4 lamps[TOWER_COUNT];
      float wave(vec2 p,float t){
        return .46*sin(dot(p,vec2(.28,3.7))+t)+.35*sin(dot(p,vec2(-.8,7.8))-t*1.13)
             +.16*sin(dot(p,vec2(-1.8,13.8))+.52*t)+.11*sin(dot(p,vec2(.12,22.4))-t*.77);
      }
      void main(){
        vec2 p=world.xz;
        vec3 eye=normalize(cameraPosition-world);
        float fade=1.-smoothstep(.56,3.6,length(fwidth(p)));
        float w=wave(p+sin(p.yx*.72)*.38,time*1.4)*(.31+.69*fade);
        float v=wave(p.yx+sin(p.xy*.47),time)*(.31+.69*fade);
        vec3 n=normalize(vec3(v*.017,1.,w*.025));
        vec3 reflected=reflect(-eye,n);
        vec2 d=normalize(reflected.xz+vec2(.0001));
        float slope=reflected.y/max(.045,length(reflected.xz));
        vec2 perp=vec2(d.y,-d.x);
        vec3 col=mix(vec3(.124,.284,.37),vec3(.266,.449,.512),1.-abs(dot(eye,n)));
        vec3 reflectedLight=vec3(0.);
        float closest=1000., cover=0.;
        for(int i=0;i<TOWER_COUNT;i++) {
          vec4 shape=buildings[i];
          vec2 delta=shape.xy-p;
          float dist=dot(delta,d);
          if(dist<.5 || dist>closest) continue;
          float h=slope*dist;
          float edge=abs(dot(delta,perp));
          if(edge>shape.w+4. || h>shape.z+5.) continue;
          float cutoff=1.-smoothstep(shape.w-2.,shape.w+3.,edge);
          cutoff*=1.-smoothstep(shape.z-2.,shape.z+5.,h);
          vec4 e=abs(lamps[i]-h);
          float nearest=min(min(e.x,e.y),min(e.z,e.w));
          float band=1.-smoothstep(.25,4.6+dist*.006,nearest);
          reflectedLight=vec3(.004,.105,.168)+vec3(.02,.38,.55)*band;
          cover=cutoff;
          closest=dist;
        }
        col=mix(col,reflectedLight,.45*cover);
        col+=(.019*w+.008*v)*vec3(.69,1.1,1.4);
        if(dayMode>.5) {
          float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),3.);
          vec3 river=mix(vec3(.053,.108,.127),vec3(.073,.204,.218),field(p*.056));
          vec3 skyWater=clouds(reflected)*vec3(.849,.873,.893);
          if(pbrReady>.5)skyWater=mix(skyWater,srgbPark(pbrReflection(reflected,.098)),nearMaterial(world)*.618);
          vec3 urban=mix(vec3(.082,.106,.117),vec3(.317,.407,.412),reflectedLight.g);
          float sun=insolation(world);
          col=mix(river,skyWater,.241+.746*fresnel);
          col=mix(col,urban,cover*.86);
          float sparkle=pow(max(.0,dot(reflected,sunDir)),196.);
          col+=vec3(1.,.694,.387)*sparkle*(.21+sun*.98);
          col+=(.046*w+.024*v)*vec3(.89,1.,1.09);
          vec3 shadeMask=texture2D(solarMap,.5+p/1024.).rgb;
          col*=(1.-max(shadeMask.r,shadeMask.b)*.41)*(.773+sun*.227);
          col=air(col,world);
        }
        gl_FragColor=vec4(col,1.);
      }
    `,
  }));
  water.name='水面波纹与办公楼倒影';
  root.add(water);
  return (t:number)=>{clock.value=t;};
}

type SurveyPlot={outline:Point[];height:number};
type SurveyRoad={axis:Point[];width:number;deck:number};

// Rasterise the surveyed roof heights in a basis aligned to the sun. A
// front-to-back maximum with a 0.098 slope stores the height of the shadow
// boundary at each point, so a facade or crown can emerge into direct light.
function sunshine(plots:SurveyPlot[],lights:number[],optics:number[]) {
  const size=2048,step=1536/size;
  const raster=document.createElement('canvas');
  raster.width=raster.height=size;
  const g=raster.getContext('2d')!;
  g.translate(size/2,size/2);
  g.scale(1/step,1/step);
  for(const {outline,height} of plots.slice().sort((a,b)=>a.height-b.height)) {
    g.beginPath();
    for(const [x,z] of outline) g.lineTo(x-.306*z,z);
    g.closePath();
    g.fillStyle='rgb('+Math.round(height*1.5)+',0,0)';
    g.fill();
  }
  const src=g.getImageData(0,0,size,size).data;
  const sweep=new Float32Array(size);
  const height=new Uint8Array(size*size*2);
  for(let i=0;i<size*size;i++) {
    const u=i%size;
    sweep[u]=Math.max(src[i*4],sweep[u]-.098*step*1.5);
    height[i*2]=Math.round(sweep[u]);
  }
  // The second channel stores the pools under the same surveyed street
  // and entrance luminaires used by the geometry. It has an unsheared UV.
  for(let i=0;i<lights.length;i+=3) {
    const fixture=optics[i/3*2];
    if(fixture!==9 && fixture!==11) continue;
    const radius=fixture===11?12:7;
    const u=Math.round(lights[i]/step+size*.5);
    const v=Math.round(lights[i+2]/step+size*.5);
    for(let y=v-radius;y<=v+radius;y++) for(let x=u-radius;x<=u+radius;x++) {
      if(x<0||y<0||x>=size||y>=size) continue;
      const fall=((y-v)**2+(x-u)**2)/(radius*radius);
      const index=(y*size+x)*2+1;
      height[index]=Math.max(height[index],Math.round(254*Math.exp(-fall*4.8)));
    }
  }
  const texture=new T.DataTexture(height,size,size,T.RGFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// The secondary map contains local occlusion, paving, and bridge overhangs.
function createDayMap(plots:SurveyPlot[],roads:SurveyRoad[],trees:XYZ[]) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const g=canvas.getContext('2d')!;
  g.fillStyle='black';
  g.fillRect(0,0,canvas.width,canvas.height);
  g.translate(1024,1024);
  g.scale(2,2);
  g.lineJoin='round';
  g.lineCap='round';
  g.globalCompositeOperation='lighter';
  function stroke(points:Point[],width:number,ink:string,loop=false) {
    g.beginPath();
    points.forEach(p=>g.lineTo(...p));
    if(loop) g.closePath();
    g.lineWidth=width;
    g.strokeStyle=ink;
    g.stroke();
  }
  for(const {outline:p,height} of plots) {
    const [x,z]=centroid(p);
    if(Math.abs(x)>620 || Math.abs(z)>620) continue;
    stroke(p,height>45?13:7.4,'#00ed00',true);
    stroke(p,2.2,'#870000',true);
    // Entrance paving and an apron across the setback.
    const centre=centroid([p[0],p[1]]);
    const normal=perpendicular(vector(p[0],p[1]));
    const landing=translate(centre,normal,5);
    let reach=66,endpoint:Point|undefined;
    for(const {axis,deck} of roads) {
      if(deck>1) continue;
      for(let i=1;i<axis.length;i++) {
        const a=axis[i-1],b=axis[i];
        const dx=b[0]-a[0],dz=b[1]-a[1];
        const t=T.MathUtils.clamp(((landing[0]-a[0])*dx+(landing[1]-a[1])*dz)/Math.max(.01,dx*dx+dz*dz),0,1);
        const x=a[0]+dx*t,z=a[1]+dz*t;
        const forward=(x-landing[0])*normal[0]+(z-landing[1])*normal[1];
        if(forward<-1.5) continue;
        const dist=Math.hypot(x-landing[0],z-landing[1]);
        const cost=dist-.19*forward;
        if(cost<reach) {reach=cost;endpoint=[x,z];}
      }
    }
    if(endpoint) stroke([centre,landing,endpoint],height>35?4.1:2.9,'#00d500');
  }
  for(const {axis,width,deck} of roads) {
    stroke(axis,width+3.7,'#00e500');
    if(deck<=0) continue;
    const offset=axis.map(([x,z]):Point=>[x+deck*.82,z+deck*2.62]);
    stroke(offset,width+.7,'#0000cd');
  }
  for(const [x,h,z] of trees){
    if(Math.abs(x)>520 || Math.abs(z)>520) continue;
    g.fillStyle='#b30000';
    g.beginPath();
    g.ellipse(x+h*1.01,z+h*3.2,h*3.24,h*.82,1.274,0,Math.PI*2);
    g.fill();
    g.fillStyle='#850000';
    g.beginPath();
    g.arc(x,z,h*.7,0,Math.PI*2);
    g.fill();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.flipY=false;
  return tex;
}

// Independent planting sequence. Daylight gets full avenues, staggered
// riverbank groves and lawns; the original night survey remains untouched.
function daytimeTrees(root:T.Group,source:XYZ[],plots:SurveyPlot[],roads:SurveyRoad[],bank:Point[]) {
  const rows=source.slice();
  let seed=308;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mask=new Uint8Array(1024*1024);
  function protect(x:number,z:number,w:number,d:number) {
    const x1=Math.max(0,Math.floor(x-w+512)),x2=Math.min(1024,Math.ceil(x+w+512));
    const z1=Math.max(0,Math.floor(z-d+512)),z2=Math.min(1024,Math.ceil(z+d+512));
    if(x1>=x2||z1>=z2) return;
    for(let j=z1;j<z2;j++) mask.fill(1,j*1024+x1,j*1024+x2);
  }
  plots.forEach(({outline})=>{
    const x=outline.map(q=>q[0]),z=outline.map(q=>q[1]);
    const x1=Math.min(...x),x2=Math.max(...x),z1=Math.min(...z),z2=Math.max(...z);
    protect((x1+x2)*.5,(z1+z2)*.5,(x2-x1)*.5+2,(z2-z1)*.5+2);
  });
  function eachStep(axis:Point[],step:number,place:(p:Point,n:Point)=>void) {
    let k=step*.52;
    for(let i=1;i<axis.length;i++) {
      const a=axis[i-1],b=axis[i];
      const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const u=vector(a,b),n=perpendicular(u);
      while(k<d) {
        place(translate(a,u,k),n);
        k+=step;
      }
      k-=d;
    }
  }
  roads.forEach(({axis,width})=>{
    const r=width*.5+2.6;
    eachStep(axis,1.5,([x,z])=>protect(x,z,r,r));
  });
  const reserveShore=mask.slice();
  eachStep(bank,1.2,([x,z])=>protect(x,z,13.5,13.5));
  function add([x,z]:Point,h:number) {
    if(Math.abs(x)>462||Math.abs(z)>502||mask[Math.floor(x+512)+Math.floor(z+512)*1024])return;
    rows.push([x,h,z]);
    protect(x,z,h*.72,h*.72);
  }
  for (const sign of [-1,1]) {
    eachStep(bank,3.5,(p,n)=>{
      const pt=translate(p,n,sign*(18.7+rnd()*5.8));
      add(pt,1.9+1.96*rnd());
    });
    roads.forEach(({axis,width})=>{
      eachStep(axis,7.6,(p,n)=>{
        if(rnd()<.22) return;
        const pt=translate(p,n,sign*(width*.5+4.5+rnd()*1.6));
        add(pt,2.34+1.89*rnd());
      });
    });
  }
  for(let i=0;i<260;i++) {
    const x=rnd()*810-405,z=rnd()*720-280;
    for(let j=0;j<11;j++) add([x+17*(rnd()-.5),z+12*(rnd()-.5)],1.7+2.62*rnd());
  }
  // Staggered low thickets and reed beds below the promenade.
  for(const sign of [-1,1]) {
    eachStep(bank,.73,(p,n)=>{
      if(Math.abs(p[0])>278 || rnd()<.27) return;
      const [x,z]=translate(p,n,sign*(15.47+rnd()*2.63));
      if(Math.abs(z)>493||reserveShore[Math.floor(x+512)+Math.floor(z+512)*1024])return;
      rows.push([x,.31+1.14*rnd(),z]);
    });
  }
  // Plant low, irregular beds in the wider grass verges. Reuse the building
  // footprint / curb mask and keep the survey seed independent of these beds.
  const beds=[[-62,32],[-69,48],[-80,26],[-24,44],[-58,66],[-32,61],[-92,34],
    [-62,14],[-72,25],[-57,26],[-76,19],[-30,77],[-31,86],[-54,79],[-57,81]];
  for(const [cx,cz] of beds)for(let i=0;i<29;i++){
    const a=i*2.39996+cz,r=.2+Math.sqrt(i)*1.173;
    add([cx+Math.sin(a)*r,cz+Math.cos(a)*r*.382],.817+.226*Math.cos(a*1.42));
  }
  return createGrove(root,rows,rnd);
}

export function buildPark(): Model {
  const root = new T.Group();
  const plots:SurveyPlot[]=[],streets:SurveyRoad[]=[];
  root.name = '智慧园区';
  const blue=0x0769ef,azure=0x00a6ec,ice=0x01e8ff;
  const works=new ParkWorks();
  const plant=new ParkPlant();
  const fanAssembly=plant.lab();
  const fabric = new Surfaces();
  const mirrors:T.Vector4[]=[], litFloors:T.Vector4[]=[];
  const water=new Surfaces();
  const shadows=createSiteShadows();
  const glass = new Glass();
  const ground = new Surfaces();
  const glows: number[] = [], optics: number[] = [];
  let seed=1511;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
  horizonDome(root);
  ground.cap(rectangle([0,0],6000,6000,0),-.16,0x1f314d);

  // Soft distant silhouettes give the skyline parallax at shallow camera angles.
  // Use a separate sequence so the existing footprint survey stays unchanged.
  let horizonSeed=749;
  const jitter=()=>((horizonSeed=Math.imul(horizonSeed,1664525)+1013904223>>>0)/4294967296);
  for(let row=0;row<2;row++) {
    const count=row?166:137;
    for(let i=0;i<count;i++){
      const a=(i+jitter()*.24)*2*Math.PI/count;
      const r=1610+row*680+jitter()*155;
      const w=30+jitter()*34, d=32+jitter()*25;
      const h=16+Math.pow(jitter(),1.75)*(row?68:44);
      const footprint=rectangle([r*Math.sin(a),r*Math.cos(a)],w,d,-a);
      const side=row?0x223651:0x1b3048;
      fabric.solid(footprint,-.24,h,side,row?0x273f5d:0x274867);
      if(h>41){
        fabric.solid(scaled(footprint,.64),h,h+4.2,side,0x2a4560);
        for(let j=1;j<4;j++) {
          const low=h-j*4.6;
          fabric.wall(footprint[0],footprint[1],low,low+.67,0x386586);
        }
      }
    }
  }

  // Windows, parapets, recessed roofs and service equipment are attached to
  // their own building volume. No camera-facing façades or source bitmaps.
  // A 4 m occupancy grid reserves a margin at every street, canal and building
  // before placing additional outbuildings, car parks and planted courtyards.
  const taken=new Uint8Array(768*768);
  function reserve([x,z]: Point,w:number,d:number,mark=true) {
    const xmin=Math.max(0,384+Math.floor((x-w*.5)/4));
    const xmax=Math.min(767,384+Math.ceil((x+w*.5)/4));
    const zmin=Math.max(0,384+Math.floor((z-d*.5)/4));
    const zmax=Math.min(767,384+Math.ceil((z+d*.5)/4));
    for(let j=zmin;j<=zmax;j++) {
      for(let i=xmin;i<=xmax;i++) {
        const n=i+j*768;
        if (mark) taken[n]=1;
        else if (taken[n]) return false;
      }
    }
    return true;
  }

  // Give raised parapets, hatches, air handlers and their grilles a proper
  // profile. Place each group only where it fits on the actual roof polygon.
  function serviceRoof(p:Point[],h:number,angle:number,tone:number,style:number) {
    const [x,z]=centroid(p);
    if (Math.abs(x)>372 || z< -132 || z>460) return;
    const u:Point=[Math.cos(angle),Math.sin(angle)], v=perpendicular(u);
    const dx=p.map(([a,b])=>u[0]*(a-x)+u[1]*(b-z));
    const dz=p.map(([a,b])=>v[0]*(a-x)+v[1]*(b-z));
    const width=Math.max(...dx)-Math.min(...dx), depth=Math.max(...dz)-Math.min(...dz);
    function inside([a,b]: Point) {
      let contained=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++) {
        const [x0,z0]=p[j], [x1,z1]=p[i];
        if ((z0>b)!==(z1>b) && a<(x1-x0)*(b-z0)/(z1-z0)+x0) contained=!contained;
      }
      return contained;
    }
    function locate(a:number,b:number) {
      return translate(translate([x,z],u,a),v,b);
    }
    p.forEach((a,i)=>{
      const b=p[(i+1)%p.length], ab=vector(a,b), n=perpendicular(ab);
      const o=translate(a,n,-.3),q=translate(b,n,-.3);
      const y=h+(style===1 ? .24 : .36);
      fabric.wall(a,b,h-.05,y,0x173750,0x27486a);
      fabric.wall(o,q,h+.09,y,0x132e47);
      fabric.quad(vertex(a,y),vertex(b,y),vertex(q,y),vertex(o,y),style===1?0x507c96:0x4b6984);
    });
    if(width<7 || depth<6) return;
    const y=h+.11;
    if(width>12 && depth>9 && rectangle([x,z],width*.739,depth*.764,angle).every(inside))
      works.roof([x,z],u,y,width,depth,tone);
    for (const side of [-1,1]) {
      const c=locate(side*width*.196,-depth*(tone*.19+.07));
      const halfWidth=Math.min(width*.22,5), d=Math.min(depth*.22,3.3);
      if(!rectangle(c,halfWidth+2,d+2,angle).every(inside)) continue;
      if(side<0 && tone<.46) {
        const z1=y+.39;
        works.machine(c,u,y,halfWidth,d,.39,false);
        fabric.solid(rectangle(c,halfWidth,d,angle),y,z1,0x112b41,0x376281);
        fabric.cap(rectangle(c,halfWidth-.28,d-.28,angle),z1+.035,0x092d51);
        for(let j=-1;j<=1;j++) {
          const axis=translate(c,u,halfWidth*.243*j);
          fabric.cap(rectangle(axis,.078,d,angle),z1+.078,0x4684a3);
        }
        continue;
      }
      const height=side===1 ? .93 : .61;
      works.machine(c,u,y,halfWidth,d,height,true);
      if(c[0]>-151&&c[0]<-112&&c[1]>239&&c[1]<296)fanAssembly(c[0],c[1],y+height+.169,halfWidth,Math.min(halfWidth*.18,d*.37));
      fabric.cap(rectangle(translate(c,u,.42),halfWidth+.58,d+.49,angle),y,0x18344b);
      fabric.solid(rectangle(c,halfWidth,d,angle),y+.02,y+height,0x0c263c,0x426283);
      const shroud=translate(c,v,d*.5+.021);
      for(let k=0;k<3;k++) {
        const lo=y+height*(.17+.21*k);
        fabric.wall(translate(shroud,u,-halfWidth*.42),translate(shroud,u,halfWidth*.42),lo,lo+.057,0x32617f);
      }
      for (const k of [-1,1]) {
        const fan=translate(c,u,k*halfWidth*.225);
        const r=Math.min(halfWidth*.183,d*.37);
        const ring=Array.from({length:10},(_,j):Point=>[fan[0]+r*Math.cos(j*Math.PI/5),fan[1]+r*Math.sin(j*Math.PI/5)]);
        fabric.cap(ring,y+height+.052,0x102c44);
        fabric.cap(scaled(ring,.47),y+height+.103,0x224960);
      }
    }
  }

  function block(p: Point[], h: number, style = 0, lights: Band[] = [], detail = 1) {
    const xx=p.map(p=>p[0]), zz=p.map(p=>p[1]);
    const x0=Math.min(...xx),x1=Math.max(...xx),z0=Math.min(...zz),z1=Math.max(...zz);
    const midpoint:Point=[(x0+x1)/2,(z0+z1)/2];
    if(!detail && z1>-270 && !reserve(midpoint,x1-x0,z1-z0,false)) return;
    reserve(midpoint,x1-x0,z1-z0);
    const tone = random();
    if(z1<-296 && h<35) h=5.6+(h-5.6)*.54+tone*1.1;
    const top = style===1 ? 0x1c4260 : tone>.7 ? 0x355779 : tone>.3 ? 0x2e4e70 : 0x304c6b;
    const center = centroid(p);
    const width = Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);
    const depth = Math.hypot(p[1][0]-p[2][0],p[1][1]-p[2][1]);
    const angle = Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]);
    const lower = scaled(p,1.04);
    shadows.building(p,h);
    plots.push({outline:p,height:h});
    if (style===1 && lights.length>=2 && center[1]>-170 && center[1]<393 && Math.abs(center[0])<320) {
      mirrors.push(new T.Vector4(center[0],center[1],h,width*.5));
      const rows=lights.slice().sort((a,b)=>b[1]-a[1]).map(s=>s[0]);
      litFloors.push(new T.Vector4(rows[0],rows[1],rows[2]??-12,rows[3]??-20));
    }
    if (detail) {
      fabric.cap(lower,.05+tone*.025,0x112038);
      fabric.solid(scaled(p,1.018),.08,.45,0x071526,0x273f58);
    }
    p.forEach((a,i) => {
      const b=p[(i+1)%p.length], u=vector(a,b), n=perpendicular(u);
      const front=Math.abs(u[0])>.76;
      const tint = style===1 ? (front?0x00344e:0x002b43) : style===2 ? (front?0x082949:0x03203b) : (front?0x051627:0x031221);
      glass.panel(a,b,h,tint,random()*500,style,tone);
      if (detail) {
        const c=translate(a,n,.055), d=translate(b,n,.055);
        fabric.wall(c,d,h-.4,h,0x081d32);
        fabric.wall(c,translate(c,u,.25),.47,h,0x0d2c46);
        if (Math.abs(center[0])<315 && center[1]>-127 && center[1]<450) {
          const len=Math.hypot(d[0]-c[0],d[1]-c[1]);
          works.facade(a,b,h,tone,style,i===0);
          const pitch=h/Math.max(2,Math.round(h/3.0));
          if (len>4) {
            // Deep shadow joints and the narrow highlight of a metal cap.
            for(let row=1;row*pitch<h-.36;row+=style===1?2:1) {
              const y=row*pitch;
              if(lights.some(([center,band])=>Math.abs(y-center)<band*.5+.33)) continue;
              const e=translate(c,n,.029),f=translate(d,n,.029);
              fabric.wall(e,f,y-.12,y+.04,0x081d33,0x1b415a);
              fabric.quad(vertex(e,y+.04),vertex(f,y+.04),vertex(d,y+.04),vertex(c,y+.04),0x274d68);
            }
          }
          if(i===0 && len>10) {
            const mid=centroid([a,b]),w=Math.min(len*.42,7.1);
            const canopy=translate(mid,n,1.12);
            fabric.solid(rectangle(canopy,w,2.28,angle),2.88,3.11,0x0b1e38,0x315570);
            const lip=translate(mid,n,2.29);
            fabric.wall(translate(lip,u,-w*.5),translate(lip,u,w*.5),2.91,3.,0x38c2ed);
            for(let j=-2;j<=2;j++) {
              const post=translate(translate(mid,n,1.85),u,w*.23*j);
              if(Math.abs(j)===2) fabric.solid(rectangle(post,.19,.19,angle),.15,2.88,0x234963,0x3c607b);
              const jamb=translate(translate(mid,n,.12),u,w*.175*j);
              fabric.wall(jamb,translate(jamb,u,.087),.43,2.88,0x40607a);
            }
            for(let j=0;j<3;j++) {
              const t=translate(mid,n,1.7+j*.47);
              fabric.solid(rectangle(t,w+.27*j,.51,angle),.02,.36-j*.103,0x152b43,0x314b65);
            }
            glows.push(...vertex(lip,2.83));
            optics.push(9,.19);
          }
        }
      }
      for (const [y,thickness,tint=0x04f5ff] of lights) {
        if(y<=.15 || y>=h) continue;
        const strong = thickness>1.55;
        const turquoise = strong && tint!==blue && tint!==azure && thickness<3.58;
        const c=translate(translate(a,n,.165),u,-.165), d=translate(translate(b,n,.165),u,.165);
        const base=tint===blue?0x0036b3:turquoise?0x00d9ed:0x0299d3;
        if(!strong) fabric.wall(c,d,y-thickness*.50,y+thickness*.5,tint,tint);
        if (strong) {
          const count = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.1);
          for (let j=0;j<count;j++) {
            const t=j/count;
            const start:Point=[c[0]+(d[0]-c[0])*t,c[1]+(d[1]-c[1])*t];
            const end=translate(start,u,Math.hypot(d[0]-c[0],d[1]-c[1])/count);
            const variation = random();
            const glassTone=tint===blue ? 0x0047c6 : variation<.20 ? 0x0052c4 : turquoise ? 0x00ddec : 0x009ce3;
            const topTone=variation<.06 && tint!==blue ? 0x06b0d8 : tint;
            // Adjacent panes share a boundary instead of coplanar glazing
            // over a backing quad, so the side faces remain stable at 8×.
            const seam=y-thickness*(.24+.17*random());
            fabric.wall(start,end,y-thickness*.5,seam,base,glassTone);
            fabric.wall(start,end,seam,y+thickness*.5,glassTone,topTone);
          }
        }
        if (detail) {
          fabric.wall(c,d,y-thickness*.5-.26,y-thickness*.5,0x00446c);
          fabric.quad(vertex(c,y+thickness*.5),vertex(d,y+thickness*.5),vertex(b,y+thickness*.5),vertex(a,y+thickness*.5),tint);
          if (style===1 || thickness>.65) {
            const length = Math.hypot(d[0]-c[0],d[1]-c[1]);
            const count = Math.ceil(length/4);
            for(let j=0;j<count;j++) {
              glows.push(...vertex(translate(translate(c,n,.35),u,(j+.5)*length/count),y));
              optics.push(strong ? 32 : 16, strong ? (tint===blue ? .025 : .054) : .038);
            }
          }
        }
      }
    });
    fabric.cap(p,h,0x0b2037);
    fabric.cap(scaled(p,.965),h+.07,top);

    // Vary the roofline behind the office towers. Mechanical floors,
    // recessed ledges and glass fins occupy the real roof and its perimeter.
    if (center[1]<-112 && Math.abs(center[0])<670 && p.length===4 && h<32) {
      const u:Point=[Math.cos(angle),Math.sin(angle)],v=perpendicular(u);
      const capCenter=translate(translate(center,u,width*(tone-.5)*.26),v,-depth*.07);
      const w=width*(.34+.4*tone), d=depth*(.32+.28*tone);
      const capTop=h+1.26+tone*2.9;
      fabric.solid(rectangle(capCenter,w,d,angle),h+.07,capTop,0x102c44,0x335775);
      if(tone>.69) {
        const vent=translate(capCenter,u,-.19*w);
        fabric.solid(rectangle(vent,w*.31,d*.47,angle),capTop,capTop+1.7,0x153449,0x426d8b);
      }
      p.forEach((a,i)=>{
        const b=p[(i+1)%p.length], n=perpendicular(vector(a,b));
        const left=translate(a,n,.16), right=translate(b,n,.16);
        const rim=tone>.78 ? 0x38d3f4 : tone>.48 ? 0x1c9fcb : 0x205372;
        fabric.wall(left,right,h-.92,h-.06,0x105172,rim);
        if(tone>.38) fabric.wall(left,right,h*.54-.52,h*.54+.52,0x124f89,rim);
        if(i===0 && tone>.46) {
          const mid=centroid([left,right]);
          glows.push(...vertex(mid,h-.24));
          optics.push(31,.145);
        }
      });
    }
    if(detail) serviceRoof(p,h,angle,tone,style);
  }

  // Specify front midpoint, apparent width, roofline, plan aspect and heading.
  // The other three faces are projected with real perspective from the footprint.
  function building(u:number,v:number,w:number,top:number,ratio=.65,heading=0,style=0,bands:Band[]=[],detail=2) {
    const front = plan([u,v]);
    const angle = heading*Math.PI/180;
    const magnitude = Math.cos(angle)+(u-540)*Math.sin(angle)/focal;
    const width=w*altitude/((v-horizon)*cosine*magnitude);
    const center=translate(front,[Math.sin(angle),-Math.cos(angle)],width*ratio*.5);
    const h=elevation(front[1],top);
    const lights:Band[]=bands.map(([row,t,tint])=>[elevation(front[1],row),elevation(front[1],row-t)-elevation(front[1],row),tint]);
    block(rectangle(center,width,width*ratio,angle),h,style,lights,detail);
  }

  // For the L-shaped laboratories and atria the roof outline is a more
  // reliable dimension than a bounding rectangle. Back-project the eaves to
  // their inferred elevation, then extrude down to the common site datum.
  function outline(roof:Point[],base:number,style=0,bands:Band[]=[],wells:Point[][]=[]) {
    const front=plan([roof[0][0],base]);
    const y=elevation(front[1],roof[0][1]);
    const shape=roof.map(p=>plan(p,y));
    const lights:Band[]=bands.map(([row,t,tint])=>[elevation(front[1],row),elevation(front[1],row-t)-elevation(front[1],row),tint]);
    block(shape,y,style,lights,1);
    wells.forEach(well=>{
      const p=well.map(s=>plan(s,y));
      fabric.solid(p,y+.09,y+.33,0x1a324b,0x183450);
      fabric.cap(scaled(p,.93),y+.37,0x07192c);
    });
  }

  // Arterial roads and embankments are continuous ribbons in the ground plane.
  // Raised bridges run clear of the blue water surface and lower access lanes.
  type Route = { axis: Point[]; normals: Point[] };
  const routes: Route[]=[];
  function route(nodes: Point[], steps=64): Route {
    const spline = new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...vertex(p,0))));
    const axis:Point[]=spline.getPoints(steps).map(p=>[p.x,p.z]);
    const normals=axis.map((_,i)=>perpendicular(vector(axis[Math.max(0,i-1)],axis[Math.min(i+1,steps)])));
    return {axis,normals};
  }
  function strip(r: Route, offset: number, width: number, y: number, tint: number, edge = 0,batch=ground) {
    const {axis,normals}=r;
    const a=axis.map((p,i)=>translate(p,normals[i],offset-width*.5));
    const b=axis.map((p,i)=>translate(p,normals[i],offset+width*.5));
    for (let i=1;i<axis.length;i++) {
      batch.quad(vertex(a[i-1],y),vertex(a[i],y),vertex(b[i],y),vertex(b[i-1],y),tint);
      if(edge) {
        ground.wall(a[i-1],a[i],y-.46,y,edge);
        ground.wall(b[i-1],b[i],y-.46,y,edge);
      }
    }
  }
  function road(nodes: Point[],width=6,level=0,main=false,steps=42) {
    return lane(nodes.map(p=>plan(p)),width,level,main,steps);
  }
  function lane(nodes:Point[],width=6,level=0,main=false,steps=42) {
    const r=route(nodes,steps);
    for(let i=1;i<r.axis.length;i++) {
      const [x,z]=r.axis[i], [a,b]=r.axis[i-1];
      reserve([(x+a)/2,(z+b)/2],Math.abs(x-a)+width+2,Math.abs(z-b)+width+2);
    }
    const y=.16+level*.46;
    streets.push({axis:r.axis,width,deck:level===2?2.6:level*.65});
    if(level===0)works.roadside(r.axis,width,y);
    if(level===1&&!main)works.roadside(r.axis,width,.713,true);
    strip(r,0,width+1.2,y-.048,0x101d2c,0x0b1628);
    strip(r,0,width,y,0x192840);
    strip(r,0,.14,y+.032,0x354765);
    if(main) {
      for (const side of [-1,1]) {
        strip(r,side*width*.43,.27,y+.033,0x0b1527);
        strip(r,side*width*.34,.075,y+.038,0x296090);
      }
      routes.push(r);
    }
    return r;
  }
  const canal=route([[-1330,184],[-579,258],...([[-480,488],[-180,510],[26,518],[222,523],[344,544],[664,610],[1210,761],[1480,821]] as Point[]).map(p=>plan(p)),[761,678],[1340,782]],139);
  canal.axis.forEach(p=>reserve(p,40,40));
  strip(canal,0,33.3,-.08,0x0f2032);
  strip(canal,0,30.7,-.01,0x386378,0,water);
  strip(canal,14.9,.24,.026,0x29667b);
  // Keep the measured bridge junction but route the service roads around the
  // actual building footprints. All coordinates below are ground-plan metres.
  lane([[-1240,-369],[-412,-363],[-140,-348],[50,-351],[320,-367],[1240,-369]],8);
  lane([[-1240,-257],[-412,-248],[-148,-235],[85,-234],[287,-232],[1240,-255]],6);
  lane([[-1240,-132],[-405,-130],[-297,-129],[-238,-137],[-148,-150],[-41,-149],[109,-152],[310,-130],[1240,-135]],5);
  lane([[-1240,88],[-396,86],[-205,101],[-119,115],[-52,129],[27,133],[94,129]],6);
  lane([[-1240,196],[-380,200],[-257,209],[-203,224],[-187,223]],5);
  lane([[-1240,2],[-405,39],[-286,37],[-206,20],[-135,15],[-47,8],[13,1],[101,-7]],5);
  lane([[-415,-135],[-370,-86],[-311,-42],[-267,-32],[-236,-26],[-160,-44],[-122,-54],[-53,-67],[119,-63],[246,-70],[409,-97]],5);
  lane([[-387,271],[-243,298],[-188,305],[-96,308],[-70,314],[-50,329],[-28,374],[23,397],[101,447],[200,498],[375,545]],5);
  lane([[-248,-236],[-232,-152],[-230,-49],[-222,23],[-199,83],[-191,165],[-187,220],[-186,308]],5);
  lane([[-144,-344],[-137,-236],[-136,-116],[-141,-29],[-159,34],[-167,99],[-168,138]],4);
  lane([[-413,142],[-261,147],[-176,139],[-119,144],[-109,173],[-109,308]],4.6);
  lane([[-423,-524],[-390,-241],[-412,35],[-404,270],[-437,435],[-412,817],[-421,1210]],9);
  road([[-55,631],[4,601],[27,586],[37,568],[58,555]],1.75,0);
  // The wetland loop, its north slip lane and the two spans across the
  // water have their own elevations, joining the avenue on either bank.
  const slip=road([[-40,847],[167,656],[259,582],[305,546],[321,526],[307,517],[248,510],
    [171,506],[145,508],[120,522],[129,529],[173,531],[238,529],[261,527],
    [305,517]],1.65,1,false,110);
  strip(slip,0,1.67,.71,0x111d2d,0x091325);
  const south=road([[69,536],[152,536],[244,540],[282,546],[355,562],[541,607],[791,654]],2.1,1,false,58);
  strip(south,0,1.74,.71,0x101e31);
  const access=road([[130,808],[228,671],[304,590],[348,549],[379,520],[394,501],[407,482]],1.48,1,false,64);
  strip(access,0,1.58,.712,0x121f34);
  road([[45,790],[233,638],[323,578],[358,549],[382,541],[410,538],[442,538],[545,550]],1.6,1);
  road([[303,518],[375,519],[466,534],[587,557]],1.6,1);
  for (const path of [slip,south,access]) {
    path.axis.forEach((p,i)=>{
      if(i%7===0) ground.solid(rectangle(p,1.1,1.1,0),-.12,.54,0x0c1b30,0x13273a);
    });
  }
  const avenue=lane([[-115,1200],[-96,644],[-83,477],[-67,399],[-63,365],[-59,286],[-53,130],[-41,-18],[-40,-145],[-53,-252],[-89,-375],[-148,-634]],2.8,1,true,120);
  // The two narrow spans open into the central boulevard past the water.
  const junction=avenue.axis.findIndex(p=>p[1]<349);
  const boulevard={axis:avenue.axis.slice(junction),normals:avenue.normals.slice(junction)};
  works.roadside(boulevard.axis,8.4,.658);
  strip(boulevard,0,9.7,.604,0x101d2c,0x0b1628);
  strip(boulevard,0,8.4,.658,0x192840);
  strip(avenue,0,.89,.701,0x0e1b2a);
  strip(boulevard,3.65,.17,.712,0x215380);
  strip(boulevard,-3.65,.17,.712,0x215380);
  strip({axis:avenue.axis.slice(83,99),normals:avenue.normals.slice(83,99)},1.3,1.95,.736,0x146dbd);
  lane([[-54,342],[-50,310],[-46,147],[-32,-58],[-37,-207],[-65,-350]],2.5);
  lane([[-44,368],[-43,279],[-43,248],[-15,227],[-11,117],[3,10],[-9,-43],[-11,-109],[-9,-154],[8,-223],[17,-350]],4.3);
  lane([[-42,280],[5,278],[57,266],[96,263]],3.8);
  lane([[-45,193],[5,192],[46,192],[96,192]],4);
  lane([[57,266],[58,138],[52,47],[34,-31],[29,-135],[19,-167],[21,-236]],4);
  lane([[24,409],[71,317],[94,275],[98,130],[102,-29],[114,-121],[105,-245],[104,-354]],8,0,true);
  lane([[18,407],[43,355],[74,311],[88,266],[93,130],[95,24],[102,-135],[97,-235]],3.7);
  lane([[191,-367],[189,-250],[188,-98],[176,-53],[181,-4],[184,73],[184,161],[191,188],[187,226],[182,294],[200,398],[230,514],[209,1210]],6,0,true);
  lane([[271,-369],[266,-243],[258,-85],[265,38],[260,142],[242,221],[241,405],[264,674],[262,1220]],5);
  lane([[415,-598],[401,-231],[405,-82],[386,165],[361,392],[380,650],[413,1210]],9);
  lane([[185,70],[274,83],[386,80],[1280,80]],5.5);
  lane([[179,154],[269,171],[401,200],[1280,198]],5);
  lane([[184,297],[278,322],[391,341],[1280,343]],5);
  lane([[188,386],[311,425],[524,465],[1280,480]],5);
  const deckStart=ground.positions.length;
  const riverside=lane([[-1220,156],[-631,225],[-446,264],[-262,304],[-192,315],[-141,320],[-90,326],[-62,349],[7,398],[45,421],[109,465],[206,526],[371,571],[688,613],[1270,640]],8.7,2,true,120);
  strip(riverside,0,.29,1.118,0x284564);
  const deckEnd=ground.positions.length;
  // Sample by travelled distance, not spline index, so painted dashes,
  // bridge posts and street lights retain the same physical spacing.
  function along(path:Route,step:number,draw:(p:Point,u:Point,n:Point,i:number)=>void) {
    let offset=step*.5,k=0;
    for(let i=1;i<path.axis.length;i++) {
      const a=path.axis[i-1],b=path.axis[i];
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]), u=vector(a,b), n=perpendicular(u);
      while(offset<length) {
        const p=translate(a,u,offset);
        if(Math.abs(p[0])<425 && p[1]>-360 && p[1]<536) draw(p,u,n,k);
        k++;
        offset+=step;
      }
      offset-=length;
    }
  }
  function highway(r:Route,width:number,y:number,viaduct=false) {
    const roadY=y+.081;
    const signed=[-1,1];
    along(r,7.2,(p,u,n)=>{
      const angle=Math.atan2(u[1],u[0]);
      ground.cap(rectangle(p,3.1,.165,angle),roadY,0x6690a8);
      for(const side of signed) {
        const line=translate(p,n,side*(width*.5-.4));
        ground.cap(rectangle(line,7.15,.098,angle),roadY,0x3b7088);
      }
    });
    if(!viaduct)along(r,78,(p,u,n)=>{
      if(p[1]>341 || p[1]<-130) return;
      for(const sign of signed) {
        const approach=translate(p,n,sign*width*.228);
        works.arrow(approach,[u[0]*sign,u[1]*sign],y+.019);
      }
    });
    along(r,37,(p,u,n,k)=>{
      const sign=k%2===0?1:-1;
      const pole=translate(p,n,(width*.5+.44)*sign);
      const cap=translate(pole,n,-sign*1.25);
      const a=Math.atan2(u[1],u[0]);
      const h=y+5.45;
      const base=y+(viaduct?bridgeLift(pole[0]):0);
      if(!viaduct&&pole[0]>-76&&pole[0]<0&&pole[1]>-85&&pole[1]<159)plant.light(pole[0],base,pole[1],-n[0]*sign,-n[1]*sign);
      works.box(pole,base-.093,.394,.416,.375,a,0x404e5a);
      works.box(pole,base+.831,.223,.292,.226,a,0xafb3af);
      if(k%3===0 && !viaduct) {
        const seat=translate(translate(pole,u,-2.27),n,sign*.94);
        if(seat[1]>-123&&seat[1]<340)
          works.streetSeat(seat,u,sign,-.112);
      }
      fabric.solid(rectangle(pole,.17,.17,a),y-.2,h,0x344f6a,0x2e4b64);
      fabric.solid(rectangle(centroid([pole,cap]),.16,1.41,a),h-.12,h,0x3b5c76,0x426888);
      fabric.solid(rectangle(cap,.39,.66,a),h-.23,h+.025,0x76d6ee,0x5bb2d4);
      glows.push(...vertex(cap,h-.13));
      optics.push(11,.23);
      const light=translate(cap,n,-sign*.37);
      ground.cap(rectangle(light,3.2,1.52,a),y+.074,0x1b304a);
    });
    if(viaduct) {
      for(const side of signed) {
        const x=side*(width*.5+.06);
        strip(r,x,.23,y+.27,0x25465b,0x0f2135);
        strip(r,x,.083,y+.79,0x477e99);
      }
      along(r,4.2,(p,u,n,k)=>{
        const a=Math.atan2(u[1],u[0]);
        for (const side of signed) {
          const post=translate(p,n,side*(width*.5+.06));
          ground.solid(rectangle(post,.133,.13,a),y+.24,y+.8,0x2c475d,0x4ca7c6);
        }
        if(k%7===0) {
          ground.solid(rectangle(p,.81,width-.8,a),-.04,y-.12,0x102134,0x0a192a);
        }
      });
    }
  }
  function crossing(r:Route,at:number,width:number,y:number) {
    const p=r.axis[at], n=r.normals[at], angle=Math.atan2(n[1],n[0]);
    for(let k=-4;k<=4;k++) {
      const q=translate(p,n,width*k*.092);
      ground.cap(rectangle(q,width*.045,2.68,angle),y+.117,0x7396ad);
    }
  }
  highway(boulevard,8.4,.658);
  // Lift the east–west deck above traffic on the crossing avenue, and
  // carry the grade through every lane marking, barrier, lamp and car.
  function bridgeLift(x:number) {
    return 2.93*(1-T.MathUtils.smoothstep(Math.abs(x+62),12,68));
  }
  function lift(data:number[],from:number,to=data.length) {
    for (let i=from;i<to;i+=3) {
      if (data[i+1]>.02) data[i+1]+=bridgeLift(data[i]);
    }
  }
  lift(ground.positions,deckStart,deckEnd);
  const marks=ground.positions.length,lamps=fabric.positions.length,flares=glows.length;
  highway(riverside,8.7,1.08,true);
  lift(ground.positions,marks);
  lift(fabric.positions,lamps);
  lift(glows,flares);
  highway(routes[1],8,.16);
  highway(routes[2],6,.16);
  for(const index of [8,15,26,34,44]) crossing(boulevard,index,8,.658);
  for(const index of [9,16,22,31]) crossing(routes[1],index,8,.16);
  for (const route of [slip,access]) {
    along(route,8,(p,u,n)=>{
      const a=Math.atan2(u[1],u[0]);
      ground.cap(rectangle(p,2.7,.12,a),.77,0x5e8aa3);
      const beacon=translate(p,n,1.12);
      ground.solid(rectangle(beacon,.15,.16,a),.67,1.32,0x223c54,0x57c8ed);
    });
  }

  // Edge districts keep the park connected when viewed from the rear.
  for (let side=-1;side<=1;side+=2) {
    for(let x=529;x<1250;x+=190) {
      lane([[side*x,-605],[side*x,-560],[side*x,-70],[side*x,440],[side*x,1220]],7,0,false,16);
    }
  }
  for(let z=668;z<=1210;z+=190) {
    lane([[-1250,z],[-300,z],[-40,z],[358,z],[1240,z]],9,0,false,16);
  }

  const poolCenter = plan([671,296],6);
  function oval(rx:number, rz:number) {
    return Array.from({length:64},(_,i):Point=>[poolCenter[0]+rx*Math.cos(i*Math.PI/32),poolCenter[1]+rz*Math.sin(i*Math.PI/32)]);
  }
  reserve(poolCenter,107,97);
  ground.solid(oval(52,46),.01,5.6,0x14386a,0x1685b3);
  ground.solid(oval(51,45),5.6,7.1,0x35dcf2,0x2c9acf);
  ground.solid(oval(49,43),7.1,7.2,0x0a3874,0x193354);
  ground.cap(oval(41,35),7.33,0x286381);
  for(const p of oval(51,45)) {
    glows.push(...vertex(p,7.6));
    optics.push(22,.067);
  }

  // Distant neighborhoods below the horizon line, then a second belt
  // extending behind the camera for reverse angles.
  for (let row=0;row<4;row++) {
    const v=294+row*9;
    for(let x=-140;x<1250;) {
      const span=13+random()*31;
      const cx=x+span*.5;
      if (!(row<3 && cx>608 && cx<723) && !(cx>438 && cx<501 && row>1)) {
        const hi=7+random()*(row===0 ? 13 : 18);
        const top=v-hi;
        const bands:Band[]=random()<.44 ? [[top+hi*.58,1.4,random()<.3?ice:azure]]:[];
        building(cx,v,span,top,.5+random()*.3,random()*16-8,0,bands,0);
      }
      x+=span+3+random()*6;
    }
  }
  for (let row=-6;row<=13;row++) {
    for (let col=-13;col<=13;col++) {
      const x=col*95+random()*29,z=row*95+random()*32;
      if (Math.abs(x)<Math.max(310,(eyeZ-z)*.54) && z<660) continue;
      if (Math.abs(x)>1270 || random()<.22) continue;
      const h=(random()**2)*33+8;
      const bands:Band[]=random()<.3 ? [[h*.8,1,0x0abbe2],[h*.4,.6,0x0272d5]]:[];
      block(rectangle([x,z],31+random()*43,22+random()*40,random()*.44-.22),h,0,bands,0);
    }
  }

  // Northern office blocks and connecting podiums.
  const offices = [
    [-18,370,65,302],[73,358,39,295],[104,339,39,293],[184,334,45,301],[260,341,57,314],
    [282,313,32,281],[305,345,31,311],[418,338,30,304],[445,337,26,312],
    [486,315,24,286],[518,345,35,311],[560,355,38,324],[596,339,31,301],
    [643,335,32,310],[702,326,32,305],[740,345,32,311],[766,364,53,325],
    [826,326,32,296],[895,319,22,261],[912,324,30,298],[963,319,55,295],
    [1026,321,43,294],[1055,378,70,353],[1012,359,52,334],
  ];
  offices.forEach(([u,v,w,t],i) => building(u,v,w,t,.63,0,i%4===0?2:0,i%3===2?[[t+7,1.6,azure],[v-3,1,ice]]:[],1));
  building(49,372,59,288,.68,-10,1,[[319,5],[335,7],[345,2,blue],[363,2]]);
  building(127,352,26,288,.85,-9,1,[[297,4,azure],[306,6,blue],[326,2],[340,3]]);
  building(157,352,25,271,.77,-4,1,[[286,5],[295,4,blue],[305,3,azure],[320,2],[340,3]]);
  building(185,347,15,235,.90,-8,0);
  building(407,394,28,320,.77,0,2,[[330,3,azure],[349,2],[368,3,blue],[383,2]]);
  building(447,362,30,321,.74,0,2,[[327,2],[345,3,blue],[353,2]]);
  building(620,365,22,309,.86,0,2,[[317,5,blue],[334,1,azure],[355,3]]);
  building(661,376,39,332,.88,0,2,[[344,4,blue],[354,2,ice],[367,2,azure]]);
  building(689,389,26,355,.83,-38,1,[[363,1],[377,2,blue],[386,1]]);
  outline([[902,355],[931,355],[890,338],[875,339]],379,1,[[356,2],[366,1,blue],[375,2]]);
  building(1072,337,45,237,.55,9,1,[[250,2,azure],[281,4],[293,6,azure],[302,2,blue],[332,3]]);
  // Twin west landmarks. Cool stepped floors alternate with fine cornices.
  building(213,361,37,167,.65,-11,1,[[179,5],[191,5],[198,4,blue],[213,2,azure],[224,2],[247,3],[266,4,blue],[285,3],[305,4],[330,5],[348,2]]);
  building(218,384,43,212,.49,8,1,[[214,1,azure],[234,7],[246,3,blue],[253,3],[262,2,azure],[273,3],[314,6],[327,7],[336,6,blue],[355,1,azure],[378,3]]);
  building(354,368,39,197,.78,-3,1,[[203,4,blue],[222,1,azure],[250,8],[263,4,blue],[274,2],[287,1,azure],[313,5],[334,4],[354,2,blue]]);
  building(373,416,39,225,.80,7,1,[[227,2,azure],[256,9],[270,3,blue],[282,3,azure],[327,6],[342,7],[351,5,blue],[372,1,azure],[397,5],[415,2]]);
  building(355,427,80,393,.88,0,1,[[398,4],[414,2,azure],[424,2]]);
  building(285,391,51,355,.71,5,1,[[365,1,azure],[380,4]]);
  // East skyline, with a stepped annex to the left.
  building(777,350,29,184,.68,6,1,[[190,6],[197,3,blue],[210,1,azure],[229,6],[244,2,blue],[255,2],[268,4],[278,3,azure],[293,2],[316,4],[338,3]]);
  building(796,374,37,235,.72,6,1,[[250,9],[263,2,blue],[274,3,azure],[314,6],[328,7],[337,5,blue],[350,2],[367,2]]);
  building(848,367,45,207,.76,0,1,[[209,1,azure],[229,7],[238,2,blue],[246,3,azure],[276,5],[286,4],[294,5,blue],[305,1,azure],[323,3],[340,2],[356,3]]);

  // Low-rise laboratory courtyards west of the boulevard.
  building(13,475,64,438,.76,-8,1,[[453,2],[467,2,azure]]);
  building(26,436,43,346,.76,0,0,[[416,2,azure],[434,3,ice]]);
  building(83,427,32,346,.73,0,0,[[410,2]]);
  outline([[68,445],[96,446],[96,449],[137,449],[139,445],[151,445],[174,426],[101,425]],475,0,[[474,1.2,0x037bab]]);
  outline([[145,449],[231,449],[260,425],[179,425]],481);

  outline([[111,422],[270,422],[289,405],[154,406],[154,408],[131,408]],451,0,[],[[[207,416],[230,416],[238,412],[215,412]]]);
  outline([[160,403],[204,403],[214,396],[231,396],[220,402],[285,402],[297,392],[248,389],[187,390]],430);
  const rotunda=plan([229,412],12.9);
  works.laboratory(rotunda);
  const ringRoof=Array.from({length:24},(_,i): Point=>[rotunda[0]+10*Math.cos(-i*Math.PI/12),rotunda[1]+9*Math.sin(-i*Math.PI/12)]);
  fabric.solid(ringRoof,11.3,13.1,0x061c30,0x2a4b6d);
  fabric.cap(scaled(ringRoof,.36),13.2,0x071a2e);

  outline([[255,455],[322,459],[343,451],[383,408],[349,408],[342,416],[329,416],[337,406],[311,406]],484,0,[[480,.84,0x0b6084]],
    [[[291,449],[314,450],[327,436],[305,436]],[[310,429],[335,429],[341,424],[317,424]]]);


  // Central research plaza.
  building(480,423,40,361,.73,0,0);
  building(467,465,45,382,1.12,0,1,[[386,7,blue],[408,1,azure],[421,1,azure],[440,5],[459,1,azure]]);
  building(519,380,26,342,.8,0,0);
  building(569,388,33,355,.65,0,0);
  building(603,388,33,366,.72,0,0);
  building(560,441,29,415,1.45,0,0);
  building(600,441,28,415,1.45,0,0);
  building(646,437,23,354,.75,0,0);
  building(718,426,28,350,1.23,0,1,[[354,7],[364,8,blue],[385,1,azure],[397,1,azure],[413,4]]);
  building(721,443,50,430,.65,0,0);
  building(714,482,39,454,.8,24,0);
  building(689,491,48,459,.94,21,0);
  outline([[630,466],[688,477],[714,460],[659,452]],498,0,[],[[[654,465],[677,469],[690,461],[668,458]]]);
  outline([[469,451],[546,477],[585,483],[599,476],[557,469],[493,449]],482,2,[[468,1.7,0x0573cd],[477,3,ice]]);
  outline([[435,472],[562,493],[576,486],[451,466]],507,1,[[489,2,blue],[503,3]]);
  outline([[594,499],[613,502],[643,486],[622,483]],535,1,[[500,1,azure],[519,2,blue],[533,2]]);
  // Eastern commercial court and the near riverbank.
  outline([[746,353],[774,358],[798,365],[805,356],[780,353],[772,347],[778,343],[799,345],[799,340],[738,337],[731,342]],390,2,[[355,1.5,azure],[368,2],[376,1.5]]);
  outline([[758,376],[780,381],[799,384],[800,376],[763,367]],412,1,[[378,2,azure],[393,4],[405,1,azure]]);
  outline([[794,352],[853,351],[844,347],[813,347],[804,343],[787,345]],421);
  outline([[859,373],[885,373],[871,362],[844,362]],445);
  outline([[800,431],[832,436],[845,432],[839,418],[815,416],[819,424]],458,1,[[437,2,blue],[449,2]]);
  outline([[895,400],[940,400],[923,387],[880,388]],439);
  outline([[918,432],[971,433],[961,428],[932,428],[905,405],[884,406]],466);
  building(982,461,56,431,.69,0);
  outline([[1037,434],[1114,434],[1043,405],[1015,406],[986,396],[966,396]],475,2,[[446,2,blue],[458,2]]);
  outline([[856,450],[888,454],[906,451],[897,445],[871,443],[856,445]],478,2,[[467,2,azure]]);
  outline([[891,459],[920,459],[916,454],[925,454],[930,458],[962,458],[956,454],[963,454],[971,458],[996,458],[978,441],[893,442],[905,451],[917,451],[921,454],[889,454]],493);
  outline([[992,479],[1062,479],[1045,468],[1005,468],[976,459],[964,459]],511);
  outline([[820,494],[841,497],[874,472],[852,468],[840,478],[807,476],[802,484],[823,489]],530);
  outline([[767,481],[776,486],[797,488],[810,485],[816,478],[810,474],[800,470],[785,470],[774,473]],514);
  outline([[725,518],[803,530],[824,512],[749,500]],555);
  outline([[846,540],[880,545],[902,521],[868,517]],582);
  outline([[885,503],[934,510],[942,503],[911,498],[917,493],[899,490]],543);
  outline([[944,512],[968,516],[988,496],[981,490],[909,483],[903,486],[911,490],[956,495]],552);
  outline([[913,540],[959,548],[955,557],[998,564],[1010,540],[925,528]],582);

  outline([[998,523],[1027,525],[1038,508],[1012,507]],567);
  outline([[1029,494],[1130,505],[1142,491],[1038,485]],658,1,[[512,2,azure],[530,1,azure],[558,8],[584,2,blue],[602,3]]);

  // West entrance pavilion, two connectors and a stepped lobby.
  building(136,375,47,352,.65,0,0,[[362,1.2,0x107296]]);
  building(249,388,27,363,.38,0,2,[[380,2.7]]);
  building(756,328,13,266,1,3,1,[[270,3],[279,3],[288,4,blue],[304,1.9],[315,2.1]]);
  building(964,321,52,302,.56,0,2,[[304,2,azure],[312,2,blue],[318,1.6]]);

  // Service halls and landscaped squares. Only low rooflines are admitted
  // inside the main view corridor so that the seven landmarks stay legible.
  const trees:XYZ[]=[];
  function planted(x:number,z:number,w:number,d:number) {
    const pt:Point=[x,z];
    ground.cap(rectangle(pt,w,d,0),.016,0x263f56);
    ground.cap(rectangle(pt,w-1.6,d-1.6,0),.044,0x173744);
    const count=Math.floor(w/6);
    for(let i=0;i<count;i++) {
      const u=x-w*.5+3+i*6;
      for(const side of [-1,1]) {
        const v=z+side*(d*.5-2.4);
        trees.push([u,1.6+random()*1.25,v]);
      }
    }
    ground.cap(rectangle(pt,w-2,1.15,0),.069,0x2c4a5c);
  }
  function parking(x:number,z:number,n:number) {
    const w=n*2.8+2;
    ground.cap(rectangle([x,z],w,16,0),.015,0x152a41);
    for(const side of [-1,1]) {
      const v=z+side*5;
      for(let i=0;i<n;i++) {
        const u=x-w*.5+1+i*2.8;
        ground.cap(rectangle([u,v],.12,4.3,0),.049,0x35516a);
        if(random()<.62) {
          const vehicle:Point=[u+1.38,v];
          fabric.solid(rectangle(vehicle,1.68,3.89,0),.1,.91,0x0d233c,random()<.48?0x3c5a75:0x193953);
          fabric.solid(rectangle(vehicle,1.5,2.09,0),.91,1.26,0x0b263e,0x2b485f);
        }
      }
    }
  }
  for(let z=-576;z<1070;z+=38) {
    for(let x=-1010;x<1010;x+=43) {
      if(z>295 && z<636 && Math.abs(x)<280) continue;
      const local=Math.abs(x)<425 && z>-257 && z<386;
      if(random() < (local ? .28 : .48)) continue;
      const w=18+random()*16,d=13+random()*14;
      const center:Point=[x+random()*12,z+random()*11];
      if(!reserve(center,w+5,d+5,false)) continue;
      const h=local?4.5+random()*7.2:8+random()*15;
      const bands:Band[]=random()<.25?[[h-.94,.6,0x1275ac]]:[];
      block(rectangle(center,w,d,0),h,0,bands,local?1:0);
      ground.cap(rectangle(center,w+4,d+4,0),.026,0x253b54);
    }
  }
  for (let z=-241;z<250;z+=25) {
    for (let x=-397;x<394;x+=31) {
      if (x>-40 && x<80 && z>80) continue;
      const p:Point=[x+random()*6,z+random()*8];
      if(!reserve(p,18,12,false)) continue;
      const h=5+random()*10;
      const lamps:Band[]=random()<.23?[[h-.9,.55,0x026792]]:[];
      block(rectangle(p,16,11,0),h,0,lamps,1);
      ground.cap(rectangle(p,19,14,0),.022,0x2b425e);
    }
  }
  // New plantings follow the actual road shoulders rather than a screen grid.
  routes.slice(0,3).forEach((path,index)=>{
    const line=path.axis;
    for (const sign of [-1,1]) {
      for(let i=1;i<line.length;i++) {
        const a=line[i-1],b=line[i];
        const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
        const along=vector(a,b),normal=perpendicular(along);
        if(a[1]<-290||a[1]>267) continue;
        const lateral=sign*(index===0?8.7:index===1?7.5:6.3);
        for(let j=0;j<length;j+=9) {
          const p=translate(translate(a,along,j),normal,lateral);
          const [x,z]=p;
          if(!reserve(translate(p,normal,6*sign),2.1,2.1,false)) continue;
          trees.push([x,1.5+random(),z]);
        }
      }
    }
  });
  for(let i=0;i<2300;i++) {
    const x=random()*1180-590,z=random()*890-575;
    const pt:Point=[x,z];
    const big=Math.abs(x)<420 && Math.abs(z)<330;
    if(z>274 && Math.abs(x)<288) continue;
    if(i<220 && big && reserve(pt,25,17,false)) {
      parking(x,z,8);
      reserve(pt,25,17);
    } else if(i<720 && reserve(pt,20,13,false)) {
      planted(x,z,20,13);
      reserve(pt,20,13);
    } else if(reserve(pt,4,4,false)) {
      trees.push([x,1.9+random()*2.2,z]);
      reserve(pt,4,4);
    }
  }
  // Planting beds flank the pedestrian square. A cast shadow, trunk and
  // irregular canopy keep every tree rooted when viewed from street level.
  const plaza:[Point,number,number][]=[
    [[19,155],40,6],[[22,179],39,5],[[1,168],5,15],[[41,167],5,14],
    [[24,240],48,5],[[32,262],32,5],
    [[-148,99],25,4],[[75,104],4,26],
  ];
  for(const [[x,z],w,d] of plaza) {
    ground.solid(rectangle([x,z],w,d,0),-.08,.24,0x172a3c,0x3e5669);
    ground.cap(rectangle([x,z],w-.7,d-.7,0),.28,0x113a45);
    for(let i=3;i<Math.max(w,d);i+=5.2) {
      const u=w>d ? x-w*.5+i : x, v=w>d ? z : z-d*.5+i;
      trees.push([u,2.04+.46*Math.sin(i),v]);
    }
  }
  for (const [x,z] of [[19,166],[27,252]]) {
    const disk=(r:number)=>Array.from({length:28},(_,i):Point=>[x+r*Math.cos(i*Math.PI/14),z+r*Math.sin(i*Math.PI/14)]);
    ground.solid(disk(6.4),-.04,.24,0x142739,0x304c66);
    ground.solid(disk(5.7),.24,.47,0x0a3145,0x31778b);
    ground.cap(disk(5.52),.51,0x143e57);
    ground.cap(disk(2.89),.56,0x1d93ad);
    ground.cap(disk(2.77),.6,0x245b75);
    glows.push(x,.77,z);
    optics.push(15,.12);
  }
  // Inset panels and a low glazed clerestory on the oval auditorium.
  for(let i=0;i<64;i++) {
    const a=Math.PI*i/32,b=Math.PI*(i+1)/32;
    const pt=(r:number,t:number):Point=>[poolCenter[0]+r*Math.cos(t),poolCenter[1]+(r-6)*Math.sin(t)];
    fabric.wall(pt(52.1,a+.009),pt(52.1,b-.009),1.6,4.88,0x091f39,0x23799b);
    fabric.quad(vertex(pt(40.5,a),7.4),vertex(pt(40.5,b),7.4),vertex(pt(30,b),8.5),vertex(pt(30,a),8.5),i%3?0x296079:0x296f89,0x154365);
    if(i%3===0) fabric.wall(pt(52.36,a),pt(52.36,a+.016),.39,5.49,0x2e5070);
  }
  const canopy=new T.DodecahedronGeometry(1);
  const local=canopy.getAttribute('position');
  const color:number[]=[];
  for(let i=0;i<local.count;i++) {
    const x=local.getX(i),y=local.getY(i),z=local.getZ(i);
    const noise=.93+.12*Math.sin(14*x+41*y+13*z);
    local.setXYZ(i,x*noise,y*noise,z*noise);
    const light=.72+.36*y;
    color.push(light*.85,light,light*.96);
  }
  canopy.setAttribute('color',new T.Float32BufferAttribute(color,3));
  canopy.computeVertexNormals();
  const crowns=new T.InstancedMesh(canopy,new T.MeshLambertMaterial({flatShading:true,vertexColors:true}),trees.length);
  crowns.name='街区绿植';
  const treeTransform=new T.Matrix4(),treeScale=new T.Vector3();
  trees.forEach(([x,h,z],i)=>{
    shadows.tree(x,z,h);
    const breadth=.54+.17*random();
    treeTransform.makeRotationY(x+z).scale(treeScale.set(h*breadth,h*.92,h*.61)).setPosition(x,h*1.18,z);
    crowns.setMatrixAt(i,treeTransform);
    crowns.setColorAt(i,new T.Color(random()<.36?0x2d756d:0x184953));
    fabric.solid(rectangle([x,z],.17,.17,0),0,h,0x172c35,0x163742);
  });
  root.add(crowns);
  // Add a staggered belt of smaller blocks behind the campus, where the
  // shallow-angle view used to show a gap between the skyline and the site.
  const skyline=new Surfaces();
  for(let row=0;row<5;row++) {
    const count=125+row*18;
    for(let i=0;i<count;i++){
      const a=(i+jitter()*.46)*Math.PI*2/count;
      const r=740+row*155+jitter()*135;
      const x=r*Math.sin(a), z=r*Math.cos(a);
      if(z>-620 && r<1170) continue;
      const shape=rectangle([x,z],25+jitter()*41,24+jitter()*37,-a);
      const h=(12+Math.pow(jitter(),1.4)*(25+row*4));
      skyline.solid(shape,-.3,h,0x334446,0x2e4e70);
      if(h>29) skyline.solid(scaled(shape,.68),h,h+3.,0x334446,0x335775);
    }
  }
  skyline.addTo(root,'实景远郊建筑群');
  const distant=root.children[root.children.length-1];
  distant.userData.runtimeOnly=true;
  distant.visible=false;
  const daylightTrees=daytimeTrees(root,trees,plots,streets,canal.axis);
  plant.verge(daylightTrees.rows);
  plant.install(works.root);
  works.mount(root);

  glass.addTo(root,'办公楼幕墙');
  fabric.addTo(root,'屋面机组、檐口与灯带');
  addGlow(root,glows,optics);

  const waves=addWater(root,water,mirrors,litFloors);
  ground.addTo(root,'河道、路网与广场',shadows.texture());

  // One instanced draw for the moving fleet. Each body is lofted through
  // wheelbase, windscreen and roof cross-sections. Local forward is +Z.
  const vehicle=new Surfaces();
  const wheelbase=rectangle([0,0],1.72,4.22,0);
  vehicle.cap(rectangle([.07,-.04],1.94,4.36,0),.055,0x0a1728);
  vehicle.solid(wheelbase,.26,.86,0x396182,0x557e9a);
  const belt=rectangle([0,-.14],1.65,2.97,0);
  const roof=rectangle([0,-.24],1.4,1.85,0);
  belt.forEach((a,i)=>{
    const j=(i+1)%4;
    vehicle.quad(vertex(a,.87),vertex(belt[j],.87),vertex(roof[j],1.43),vertex(roof[i],1.43),0x082035,0x143e60);
  });
  vehicle.cap(roof,1.43,0x78a0b7);
  vehicle.cap(rectangle([0,-.24],1.14,1.16,0),1.46,0x203f55);
  for (const sign of [-1,1]) {
    const x=.85*sign;
    for (const axle of [-1.37,1.32]) {
      const side=Array.from({length:8},(_,i):XYZ=>[x*1.074,.34+.34*Math.sin(i*Math.PI/4),axle+.34*Math.cos(i*Math.PI/4)]);
      for(let i=0;i<4;i++) vehicle.quad(side[2*i],side[2*i+1],side[(2*i+2)%8],[x*1.074,.34,axle],0x071420);
      vehicle.solid(rectangle([x,axle],.22,.56,0),.043,.58,0x081525,0x102538);
    }
    vehicle.wall([x*.47,2.124],[x*.93,2.124],.54,.76,0xa6edff,0xe9ffff);
    vehicle.wall([x*.48,-2.127],[x*.94,-2.127],.55,.74,0xa6383b,0xff705b);
    vehicle.quad([x*.32,.072,2.17],[x*.89,.072,2.17],[x*1.1,.072,4.85],[x*.26,.072,4.85],0x3a8dad,0x1b344c);
  }

  const lanes=routes.flatMap(({axis,normals},routeIndex)=>[-1,1].map(side=>{
    const y=routeIndex===0 ? .74 : routeIndex===3 ? 1.18 : .24;
    const points=axis.map((p,k)=>{
      const lateral=routeIndex===0 ? (p[1]>347 ? .91:1.99) : routeIndex===2 ? 1.37 : 1.93;
      const xy=translate(p,normals[k],side*lateral);
      return new T.Vector3(...vertex(xy,y+(routeIndex===3?bridgeLift(xy[0]):0)));
    });
    const curve=new T.CatmullRomCurve3(side===1 ? points : points.reverse());
    const length=curve.getLength();
    return {curve,length,routeIndex};
  }));
  const fleet=lanes.flatMap(({curve,length,routeIndex})=>{
    const size=Math.ceil(length/92);
    const phase=random();
    return Array.from({length:size},(_,i)=>({
      curve,offset:(i+random()*.45)/size+phase,speed:(routeIndex===3?13:9.7)/length,
    }));
  });
  const traffic=new T.InstancedMesh(vehicle.geometry(),new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    vertexShader: `
      varying vec3 shade;
      varying vec3 dayPaint;
      varying vec3 world;
      void main(){
        shade=color;
        if(color.b<.8 && color.r<.65) shade*=instanceColor;
        dayPaint=vec3(.1,.12,.14);
        if(color.b>.39 && color.r<.56) {
          float v=instanceColor.g;
          dayPaint=v<.59?vec3(.17,.28,.42):v<.71?vec3(.67,.17,.11):
            v<.84?vec3(.27,.29,.30):v<1.?vec3(.63,.67,.7):vec3(.93,.93,.9);
        } else if(color.b>.24) dayPaint=vec3(.13,.19,.22);
        if(color.r>.58 && color.g<.38) dayPaint=vec3(.8,.15,.13);
        if(color.r>.55 && color.b>.8) dayPaint=vec3(.95,.93,.82);
        if(color.b>.53 && color.r<.35) dayPaint=vec3(.36,.37,.38);
        world=(instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:`
      varying vec3 shade;
      varying vec3 dayPaint;
      varying vec3 world;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        if(dayMode>.5) {
          vec3 eye=normalize(cameraPosition-world);
          float sun=insolation(world);
          vec3 body=diffuseAt(dayPaint,n,sun);
          float gloss=pow(max(dot(reflect(-eye,n),sunDir),0.),51.);
          body+=sun*vec3(.918,.641,.356)*gloss+.065*pow(1.-abs(dot(eye,n)),3.);
          if(shade.b>.38 && shade.r>.48) body+=vec3(.92,.79,.563);
          if(shade.r>shade.g*1.71) body+=vec3(.806,.114,.047);
          gl_FragColor=vec4(air(body,world),1.);
        } else gl_FragColor=vec4(shade,1.);
      }
    `,
  }),fleet.length);
  fleet.forEach((_,i)=>{
    const tone=.47+.69*random();
    traffic.setColorAt(i,new T.Color(tone,tone*.98,.28+tone*.74));
  });
  traffic.name='双向通勤车流';
  traffic.frustumCulled=false;
  const bodies=parkSedan(traffic);
  root.add(traffic,bodies);

  // Each beam, contact reflection and tail light follows exactly the same
  // moving matrix as its car. No screen-space attachment or second simulation.
  const lampsGeo=new T.BufferGeometry();
  const corners:number[]=[],quads:number[]=[];
  for(const type of [0,1,2,3]) for(const side of [-1,1]) {
    const k=corners.length/3;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) corners.push(x,y,side*(type+1));
    quads.push(k,k+1,k+2,k,k+2,k+3);
  }
  lampsGeo.setAttribute('position',new T.Float32BufferAttribute(corners,3));
  lampsGeo.setIndex(quads);
  const carLights=new T.InstancedMesh(lampsGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 uvL;
      varying float idL,fall;
      void main() {
        idL=abs(position.z)-1.;
        float side=sign(position.z);
        float front=idL<.5||abs(idL-2.)<.5?1.:-1.;
        vec3 pt=vec3(.588*side,.655,front*2.16);
        uvL=position.xy;
        if(idL>1.5) {
          float depth=uvL.y*.5+.5;
          pt.z+=front*(front>0.?7.65:2.82)*depth;
          pt.x+=uvL.x*(.215+depth*1.33);
          pt.y=.101;
        }
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(pt,1.);
        vec3 forward=normalize((modelViewMatrix*instanceMatrix*vec4(0.,0.,front,0.)).xyz);
        fall=clamp(.22+dot(forward,-normalize(mv.xyz)),.0,1.);
        if(idL<1.5) mv.xy+=uvL*min(1.29,.351+.00234*abs(mv.z));
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying vec2 uvL;
      varying float idL,fall;
      void main() {
        bool head=idL<.5||abs(idL-2.)<.5;
        vec3 tint=head?vec3(1.,.906,.762):vec3(1.,.223,.053);
        float r=length(uvL);
        float power=fall*(exp(-r*r*19.)+.213*exp(-r*4.27));
        if(idL>1.5)power=.449*exp(-uvL.x*uvL.x*(6.01-uvL.y*3.21))*
            (1.-smoothstep(-1.,1.,uvL.y))*smoothstep(-1.,-.872,uvL.y);
        gl_FragColor=vec4(tint,power);
      }
    `,
  }),fleet.length);
  carLights.instanceMatrix=traffic.instanceMatrix;
  carLights.frustumCulled=false;
  carLights.material.forceSinglePass=true;
  carLights.name='实景车灯与湿路反射';
  carLights.userData.runtimeOnly=true;
  carLights.visible=false;
  root.add(carLights);
  const marker=new T.Vector3(),ahead=new T.Vector3(),matrix=new T.Matrix4();
  const pitch=new T.Matrix4();
  // Share traffic geometry, including the change of grade on both bridge
  // lanes. Limit the pulses to the district instead of the distant approaches.
  const ribbons = new T.Group();
  ribbons.name='园区路桥光流';
  ribbons.userData.runtimeOnly=true;
  const inspection=parkInspection(ribbons,plots);
  const pulses=[0,3,6,7].map((index,i)=>{
    const path=lanes[index].curve.points.filter(p=>Math.abs(p.x)<350 && p.z<525 && p.z>-240);
    const arc=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(p.x,p.y+.36,p.z)));
    const draw=luminousTrail(ribbons,arc,index===0?.31:.43,[0x57f5ff,0x2ad7ff,0x288dff,0x65f9ff][i]);
    inspection.registerRoad(arc,draw);
    const period=arc.getLength()/(74+6*i);
    return (t:number)=>draw(t/period+[.8,.17,.52,.36][i]);
  });
  function update(elapsed:number) {
    waves(elapsed);
    if(ribbons.visible) {
      pulses.forEach(animate=>animate(elapsed));
      inspection.update(elapsed);
    }
    fleet.forEach(({curve,offset,speed},i)=>{
      const t=(elapsed*speed+offset)%1;
      curve.getPointAt(t,marker);
      curve.getPointAt(Math.min(.99999999,t+.0005),ahead);
      const rad=Math.atan2(ahead.x-marker.x,ahead.z-marker.z);
      const grade=Math.atan2(ahead.y-marker.y,Math.hypot(ahead.x-marker.x,ahead.z-marker.z));
      traffic.setMatrixAt(i,matrix.makeRotationY(rad).multiply(pitch.makeRotationX(-grade)).setPosition(marker));
    });
    traffic.instanceMatrix.needsUpdate=true;
  }
  update(0);

  // A single in-place switch changes only surface response. The original
  // display-encoded pass, camera controls, geometry and animation are reused.
  const dayMode={value:0};
  const roofMask:{value:T.CanvasTexture|null}={value:null};
  const roadMask:{value:T.CanvasTexture|null}={value:null};
  const wear:{value:T.DataTexture|null}={value:null};
  const heights:{value:T.DataTexture|null}={value:null};
  const solarMap:{value:T.CanvasTexture|null}={value:null};
  const primaryTint={value:new T.Color(.29,.482,.563)};
  const secondTint={value:new T.Color(.47,.535,.58)};
  root.traverse(object=>{
    if (!((object instanceof T.Mesh || object instanceof T.Points) && object.material instanceof T.ShaderMaterial)) return;
    const material=object.material;
    material.fragmentShader=solar+material.fragmentShader;
    Object.assign(material.uniforms,{dayMode,primaryTint,secondTint,solarMap,heights,roadMask,wear,roofMask});
  });
  root.add(ribbons);
  function daytimeVisible(lit:boolean,invalidate?:()=>void) {
    ribbons.visible=!lit;
    distant.visible=lit;
    carLights.visible=lit;
    bodies.visible=lit;
    traffic.visible=!lit;
    daylightTrees.show(lit,invalidate);
    works.root.visible=lit;
  }
  function setStyle(palette:ScenePalette|null,style:SceneStyle,invalidate?:()=>void) {
    const lit=style==='physical';
    dayMode.value=lit ? 1 : 0;
    inspection.setStyle(palette);
    primaryTint.value.set(palette?.primaryColor??'#497c90').convertLinearToSRGB();
    secondTint.value.set(palette?.secondaryColor??'#71828a').convertLinearToSRGB();
    if(lit && !wear.value) wear.value=weatheredSurfaces();
    if(lit && !roofMask.value) roofMask.value=works.roofShadow();
    if(lit && !roadMask.value) roadMask.value=trafficMap(plots,streets);
    if(lit && !heights.value) heights.value=sunshine(plots,glows,optics);
    if(lit && !solarMap.value) solarMap.value=createDayMap(plots,streets,daylightTrees.rows);
    crowns.visible=!lit;
    daytimeVisible(lit,invalidate);
  }

  function pin(u:number,v:number,base:number) {
    const front=plan([u,base]);
    const y=elevation(front[1],v);
    return vertex(plan([u,v],y),y);
  }
  return {
    root, background:'#1f314d',
    camera:{
      eye:[0,altitude,eyeZ],target:[0,altitude-eyeZ*slope,0],
      fov:2*Math.atan(304/focal)*180/Math.PI,aspect:1080/608,
    },
    anchors:[
      pin(346,237,368),
      vertex(plan([529,413],2),2),
      pin(781,261,374),
    ],
    inspection,setStyle,update,
  };
}

