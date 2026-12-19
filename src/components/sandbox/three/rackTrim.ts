import { pbrCode } from './surfacePbr';
import * as T from 'three';

// One mipmapped sheet per hall. Each strip is printed at a much higher
// resolution than the cabinet face needs at the closest supported zoom.
export function rackLabels() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(0, 256 * i);
    ctx.fillStyle = '#20262a';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = i % 3 === 0 ? '#e0d8bf' : '#c5cacc';
    ctx.fillRect(19, 17, 986, 222);
    ctx.fillStyle = '#131a22';
    ctx.fillRect(45, 36, 161, 182);
    ctx.fillStyle = '#f9f6ed';
    ctx.font = 'bold 75px monospace';
    ctx.fillText('0' + (i + 1), 76, 122);
    ctx.font = 'bold 36px monospace';
    ctx.fillText('NODE', 81, 180);
    ctx.fillStyle = '#222930';
    ctx.font = 'bold 36px monospace';
    ctx.fillText('SN  C' + (41 + 13 * i) + '-48' + (1437 + 1248 * i), 233, 70);
    ctx.fillText('REV  ' + (4 + (i % 3)) + '.2', 758, 70);
    // A synthetic asset tag, with no real-world serial numbers.
    for (let x = 235, j = 0; x < 970; j++) {
      const w = 3 + 3 * ((j * 53 + Math.floor(j / 3) + i) % 4);
      ctx.fillRect(x, 88, w, 82);
      x += w + 4 + ((i + j * 3) % 5);
    }
    ctx.font = 'bold 23px monospace';
    ctx.fillText('DC 48V   /   SERVICE   •   DISCONNECT BEFORE REMOVAL', 236, 209);
    ctx.restore();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Box face dimensions in metres. Keep the roll-off the same physical size on a
// cabinet stile, an RJ45 shield and a 1U latch, including their reflected image.
export const rackVertex = `
  varying vec3 site,n,colour,sideU;
  varying vec2 tile,metres;
  varying float tag,mirror,unitId;
  attribute float finish;
  void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    site=p.xyz;
    n=normal;
    colour=instanceColor;
    tag=finish;mirror=modelMatrix[1][1];unitId=float(gl_InstanceID);
    tile=uv;
    vec3 dim=vec3(instanceMatrix[0][0],instanceMatrix[1][1],instanceMatrix[2][2]);
    sideU=abs(n.x)>.5?vec3(0.,0.,-n.x):vec3(abs(n.y)>.5?1.:n.z,0.,0.);
    metres=vec2(dot(abs(sideU),dim),dot(abs(cross(n,sideU)),dim));
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }
`;

export const rackFinish =
  pbrCode +
  `
  uniform vec3 dye,fill;
  uniform sampler2D plates;
  uniform float now;
  varying vec3 site,n,colour,sideU;
  varying vec2 tile,metres;
  varying float tag,mirror,unitId;

  float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float cut(float d,float radius,float aa){
    return 1.-smoothstep(radius-aa,radius+aa,d);
  }
  float rect(vec2 p,vec2 h,float aa){
    vec2 d=abs(p)-h;
    return cut(max(d.x,d.y),0.,aa);
  }
  float brush(vec2 p) {
    vec2 a=floor(p),f=fract(p);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
  }
  vec3 screw(vec2 pos,vec3 c,float aa) {
    float rad=length(pos);
    float bevel=clamp(1.-rad*rad,.0,1.);
    float light=clamp(pos.y+.4*pos.x,-1.,1.);
    vec3 cap=vec3(.35,.46,.55)*(.13+.55*bevel+.35*light+.55*exp(-abs(rad-.87)*13.));
    if(rad<.96)cap*=1.-.98*rect(vec2(max(abs(pos.x),abs(pos.y)),min(abs(pos.x),abs(pos.y))),vec2(.55,.142),aa);
    return mix(mix(c,c*.16,cut(rad,1.23,aa)),cap,cut(rad,.99,aa));
  }
  void main(){
    vec3 eye=cameraPosition;
    if(mirror<0.)eye.y*=-1.;
    vec3 view=normalize(eye-site);
    vec2 q=tile-.5;
    vec2 uv=q*metres;
    vec2 sides=(.5-abs(q))*metres;
    vec2 fw=fwidth(uv);
    float aa=max(.00001,max(fw.x,fw.y)*.62);
    float close=1.-smoothstep(.0012,.0046,aa);
    float width=min(min(metres.x,metres.y)*.14,.00115);
    vec2 bend=(1.-smoothstep(vec2(0.),vec2(width+aa),sides))*sign(q)*width/(width+aa);
    vec3 sideV=cross(n,sideU);
    vec3 normal=normalize(n+(sideU*bend.x+sideV*bend.y)*1.05);
    vec3 r=reflect(-view,normal);
    float f=1.-clamp(dot(normal,view),0.,1.);
    float h=site.y;
    float pitch=abs(fract(site.z/2.4+.5)-.5)*2.;
    float diffuse=.17+.52*smoothstep(.2,2.3,h)+.27*max(normal.y,0.);
    float shadow=(.54+.46*smoothstep(.04,.38,h))*(1.-.34*smoothstep(2.,2.35,h));
    float light=max(dot(normalize(vec3(-site.x,2.65-h,1.2*pitch)),normal),0.);
    vec3 ceiling=vec3(.61,.80,1.)+.25*fill;
    vec3 c=colour*(diffuse*.61+light*.65)*ceiling*(.49+.53*exp(-2.1*pitch*pitch))*shadow;
    float angle=abs(site.x+r.x*max(0.,(2.62-h)/max(.01,r.y)));
    float strip=exp(-pow(abs(angle-.41)*4.,2.))*smoothstep(0.,.28,r.y);
    float glint=exp(-abs(r.x)*5.6)*(.12+.88*pow(f,3.));
    float polish=(tag<.5||abs(tag-9.)<.5)?.165:1.;
    c+=(ceiling*(.014*glint+.39*strip)+.008*dye)*polish;
    c+=vec3(.013,.026,.047)*pow(f,4.)*polish;
    float wash=sin(site.z*1.32+.45*site.x);
    c*=.69+.54*(.5+.5*wash);
    c+=vec3(.095,.156,.23)*pow(f,3.)*max(.0,wash)*polish;
    float brushed=brush(vec2(uv.x*87.,uv.y*1887.));
    float stipple=brush(uv*2560.);
    c*=1.+close*(.09*(brushed-.5)+.28*(stipple-.5));
    c+=ceiling*(.113+.15*normal.y)*length(bend)*polish;
    // Sample by physical dimensions, independent of the number of rack units.
    if(pbrReady>.5 && (tag<2.5 || (tag>6.5&&tag<10.5))){
      bool bright=abs(tag-7.)<.5||abs(tag-8.)<.5||(abs(tag-1.)<.5&&colour.r>.16);
      vec2 grainUV=(uv+vec2(unitId*.078,unitId*.031))*(bright?vec2(4.,6.):vec2(2.6,2.6));
      PbrSurface metal=samplePbr(bright?8.:7.,grainUV,site,n);
      metal.normal=normalize(normal+1.34*(metal.normal-n));
      metal.roughness=clamp(.085+metal.roughness*.73+.16*(1.-polish),.154,.63);
      metal.metalness=bright?.86:.23*polish;
      vec3 tint=metal.albedo*(bright?3.08:68.);
      metal.albedo=colour*clamp(tint,vec3(.41),vec3(1.87));
      vec3 key=normalize(vec3(-site.x,2.68-h,2.4*floor(site.z/2.4+.5)-site.z));
      vec3 material=pbrLighting(metal,view,key,ceiling*vec3(1.24,1.35,1.51),ceiling*.27);
      float v=dot(n,view);
      // Mask reflected fixtures under the return fold of the steel case.
      vec3 ambient=material*shadow*(.4+.64*exp(-pitch*pitch*1.8))*(.31+.66*polish);
      ambient*=.52+.23*max(v,0.);
      // A fluorescent strip casts a narrow highlight along vertical rebates.
      float softbox=exp(-pow((abs(r.z)-.63)*7.,2.))*smoothstep(.16,.71,r.y);
      ambient+=.14*ceiling*softbox*polish*metal.metalness;
      ambient*=mix(vec3(.67,.82,1.),vec3(1.09,.98,.87),.26+.24*wash);
      c=mix(c,ambient+.07*ceiling*length(bend)*polish+.18*ceiling*strip*polish,bright?.6:.51);
      c*=.79+.21*smoothstep(0.,.005,min(sides.x,sides.y));
    }
    bool front=abs(n.x)>.99;
    
    if(tag>1.5 && tag<2.5 && front){
      // Staggered hexagonal ventilation with a rolled lip and a second,
      // darker screen recessed behind the perforated sheet.
      vec2 grid=uv*vec2(162.,185.);
      float a=clamp(aa*184.,.009,.62);
      grid.x+=.5*mod(floor(grid.y),2.);
      vec2 hole=fract(grid)-.5;
      float d=max(abs(hole.y),dot(abs(hole),vec2(.866,.5)));
      float mask=smoothstep(.0018,.005, min(sides.x,sides.y));
      vec2 recess=hole-.28*vec2(dot(view,sideU),view.y);
      vec3 inner=c*.055+vec3(.004,.006,.009)*smoothstep(.33,.46,length(recess));
      vec3 mesh=mix(c,inner,cut(d,.366,a));
      mesh+=ceiling*.044*hole.y*cut(abs(d-.387),.038,a);
      c=mix(c,mix(mesh,c*.415,smoothstep(.18,.50,a)),mask);
      float seal=smoothstep(0.,.02,sides.y);
      c*=.43+.57*seal;
      if(abs(q.x)>.4)c*=.55+.45*smoothstep(.012,.032,abs(abs(uv.x)-.212));
    }else if(tag>2.5 && tag<3.5){
      float seed=hash(vec2(unitId,91.));
      float blink=step(.085,fract(now*(.48+.5*seed)+seed*97.));
      float lens=rect(q,vec2(.4,.28),.101);
      c=mix(colour,dye,.19)*(.007+blink*(.049+1.74*lens));
      c+=blink*vec3(.19,.22,.25)*lens*exp(-28.*dot(q,q));
    }else if(tag>3.5 && tag<4.5){
      c=colour*1.14+dye*.105;
    }else if(tag>4.5 && tag<5.5){
      c=dye*(.125+.21*light)+.026*ceiling;
    }else if(tag>5.5 && tag<6.5 && front){
      float row=mod(unitId,8.);
      c=texture2D(plates,vec2(tile.x,(mix(.012,.988,tile.y)+row)/8.)).rgb*(diffuse*.51+light*.39)*ceiling;
    }else if(tag>6.5 && tag<7.5 && front){
      // The recessed socket, latch and gold contacts have different depths.
      float a=max(aa/.02,.006);
      vec2 shift=vec2(dot(view,sideU),view.y)/max(.23,abs(view.x));
      vec2 p=q-.082*shift;
      float mouth=max(rect(q-vec2(0.,.048),vec2(.404,.276),a),rect(q+vec2(0.,.215),vec2(.178,.158),a));
      float pin=cut(abs(fract(p.x*11.+.5)-.5),.22,a*6.)*rect(p-vec2(0.,.102),vec2(.361,.103),a);
      vec3 back=mix(vec3(.0018,.0027,.004),vec3(.6,.345,.086),pin*.7);
      vec3 cavity=mix(.26*c,back,rect(p-vec2(0.,.045),vec2(.377,.254),a));
      c=mix(c*1.29,cavity,mouth);
      c+=ceiling*.11*rect(q+vec2(0.,.438),vec2(.41,.023),a);
    }else if(tag>7.5 && tag<8.5 && front){
      vec2 d=vec2(uv.x,abs(uv.y)-.039);
      c=screw(d/.005,c,aa/.005);
      c*=.46+.54*smoothstep(.009,.014,abs(uv.x));
    }else if(tag>8.5 && tag<9.5){
      float ridge=abs(fract((site.x+.0001)/.004)-.5);
      c*=1.-.64*cut(ridge,.174,max(.04,aa/.004));
    }else if(tag>9.5 && tag<10.5 && front){
      c*=.2+.8*smoothstep(.0008,.003,min(sides.x,sides.y));
      float slot=cut(abs(fract(uv.x/.005)-.5),.24,max(.04,aa/.005));
      c*=1.-.84*slot*rect(uv+vec2(.01,0.),vec2(.042,.032),aa);
      c+=dye*.10*rect(uv-vec2(.05,.0),vec2(.002,.015),aa);
    }else if(tag>10.5){
      // The laminated vision panels look onto a lit service corridor. Light is
      // diffused more strongly below the clear stripe at eye level.
      vec2 p=tile-vec2(view.x/max(.25,abs(view.z)),view.y)*.24;
      float source=exp(-pow(abs(p.y-.79)*5.,2.));
      float rib=smoothstep(.34,.48,abs(fract(p.x*.94)-.5));
      float stripe=smoothstep(.004,.007,abs(fract(site.y*5.)-.5)*.02);
      float glass=smoothstep(.0,.042,min(sides.x,sides.y));
      c=vec3(.31,.55,.68)*max(.08,.17+.47*p.y+.82*source)*(.65+.35*glass)*(.78+.22*rib);
      if(abs(h-1.27)<.095)c*=.53+.27*stripe;
      c+=vec3(.12,.21,.28)*pow(f,2.);
    }else if(tag>.5&&tag<1.5&&front&&metres.y>.14&&metres.x>.014){
      c=screw(vec2(uv.x,sides.y-.011)/.0045,c,aa/.0045);
    }
    float d=length(eye-site);
    vec3 haze=vec3(.038,.063,.109)+.031*fill;
    c=mix(c,haze,1.-exp(-.0015*d*d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`;
