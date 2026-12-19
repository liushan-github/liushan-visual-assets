import { pbrCode } from './surfacePbr';
import * as T from 'three';
import type { XYZ } from './model';

// An orbital camera sees the lit limb of Earth below the spacecraft. The
// smaller satellites are kept in the same 3D frame, at different altitudes.
export const positions: XYZ[] = [
  [-166, -40, 110],
  [49, -10, 264],
  [192, 47, 57],
];
export const planet: { center: XYZ; radius: number } = { center: [70, -333, -210], radius: 400 };

export function orbitalLight() {
  const root = new T.Group();
  root.userData.runtimeOnly = true;
  root.visible = false;
  const hue = { value: new T.Color() };
  const rim = new T.Mesh(
    new T.SphereGeometry(445, 192, 96),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { hue },
      vertexShader: `
      varying vec3 n;
      void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 n;
      uniform vec3 hue;
      void main(){
        vec3 sun=normalize(mat3(viewMatrix)*vec3(-.51,.86,-.23));
        vec3 viewN=normalize(n);
        float h=max(0.,length(viewN.xy)*445.-400.);
        float day=clamp(dot(viewN,sun),.0,1.);
        float edge=pow(max(0.,dot(normalize(viewN.xy),normalize(sun.xy))),22.);
        vec3 scattering=mix(vec3(.045,.27,.7),vec3(.19,.54,1.),day)+.023*hue;
        scattering=mix(scattering,vec3(1.,.68,.37),edge*.77);
        float spread=.88*exp(-h*.45)+.22*exp(-h*.115);
        gl_FragColor=vec4(scattering,spread*(.28+.71*day)*(1.-smoothstep(25.,43.,h)));
      }`,
    }),
  );
  rim.position.set(...planet.center);
  root.add(rim);
  const sunlight = new T.SpriteMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const tile = document.createElement('canvas');
  tile.width = tile.height = 384;
  const ctx = tile.getContext('2d')!;
  const gradient = ctx.createRadialGradient(192, 192, 0, 192, 192, 192);
  [
    [0, 1],
    [0.034, 1],
    [0.047, 0.91],
    [0.062, 0.43],
    [0.135, 0.15],
    [0.28, 0.057],
    [0.5, 0.017],
    [0.8, 0.003],
    [1, 0],
  ].forEach(([t, a]) => gradient.addColorStop(t, 'rgba(255,239,208,' + a + ')'));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 384, 384);
  sunlight.map = new T.CanvasTexture(tile);
  const sun = new T.Sprite(sunlight);
  sun.userData.sunlight = true;
  sun.scale.set(235, 235, 1);
  sun.position.set(-135, 13, -267);
  root.add(sun);
  const flare = sun.clone();
  flare.material = sunlight.clone();
  flare.material.opacity = 0.23;
  flare.scale.set(340, 5.5, 1);
  root.add(flare);
  return { root, hue };
}

// The sun and spacecraft are fixed relative to one another. Rasterise one
// depth field per orientation in object space. The moving camera can then
// resolve shadows under subassemblies without a shadow pass on every frame.
function sunDepth(geometry: T.BufferGeometry, rotation: T.Euler, size: number, bus = false) {
  const z = new T.Vector3(-0.51, 0.86, -0.23)
    .normalize()
    .applyQuaternion(new T.Quaternion().setFromEuler(rotation).invert());
  const y = new T.Vector3(1, 0, 0).cross(z).normalize();
  const x = z.clone().cross(y).normalize();
  const basis = new T.Matrix3().set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z);
  const H = bus ? size : size / 2;
  const span = bus ? 26 : 76;
  const field = new Float32Array(size * H).fill(-72);
  const pos = geometry.getAttribute('position');
  const idx = geometry.index!;
  const p = new T.Vector3(),
    screen = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix3(basis);
    screen[i * 3] = size * (p.x / span + 0.5) - 0.5;
    screen[i * 3 + 1] = size * (p.y / span) + H * 0.5 - 0.5;
    screen[i * 3 + 2] = p.z;
  }
  for (let i = 0; i < idx.count; i += 3) {
    const a = 3 * idx.getX(i),
      b = 3 * idx.getX(i + 1),
      c = 3 * idx.getX(i + 2);
    const x0 = screen[a],
      y0 = screen[a + 1],
      z0 = screen[a + 2];
    const dx = screen[b] - x0,
      dy = screen[b + 1] - y0,
      dz = screen[b + 2] - z0;
    const ex = screen[c] - x0,
      ey = screen[c + 1] - y0,
      ez = screen[c + 2] - z0;
    const det = dx * ey - ex * dy;
    if (Math.abs(det) < 1e-6) continue;
    const x1 = Math.max(0, Math.ceil(x0 + Math.min(0, dx, ex))),
      x2 = Math.min(size - 1, Math.floor(x0 + Math.max(0, dx, ex)));
    const y1 = Math.max(0, Math.ceil(y0 + Math.min(0, dy, ey))),
      y2 = Math.min(H - 1, Math.floor(y0 + Math.max(0, dy, ey)));
    for (let j = y1; j <= y2; j++)
      for (let k = x1; k <= x2; k++) {
        const u = ((k - x0) * ey - (j - y0) * ex) / det;
        const v = ((j - y0) * dx - (k - x0) * dy) / det;
        if (u >= 0 && v >= 0 && u + v <= 1)
          field[j * size + k] = Math.max(field[j * size + k], z0 + u * dz + v * ez);
      }
  }
  const texture = new T.DataTexture(field, size, H, T.RedFormat, T.FloatType);
  texture.needsUpdate = true;
  return { depth: { value: texture }, basis: { value: basis } };
}

export function finishSatellite(
  geo: T.BufferGeometry,
  rotation: T.Euler,
  hue: { value: T.Color },
  near: boolean,
) {
  // Keep wide coverage for the arrays, and a second fine shadow map for
  // the instrument bus. Distant satellites reuse their wide texture.
  const wide = sunDepth(geo, rotation, near ? 1024 : 384);
  const fine = near ? sunDepth(geo, rotation, 2048, true).depth : wide.depth;
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { hue, ...wide, busDepth: fine, detailed: { value: near } },
    vertexShader: `
      attribute vec3 ink,face;
      varying vec3 pt,n,pigment,region;
      void main(){
        pt=position; n=normal; pigment=ink; region=face;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      pbrCode +
      `
      varying vec3 pt,n,pigment,region;
      uniform vec3 hue;
      uniform sampler2D depth, busDepth;
      uniform bool detailed;
      uniform mat3 basis;
      uniform mat4 modelMatrix;
      float noise(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float grain(vec2 p){
        vec2 k=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(noise(k),noise(k+vec2(1.,0.)),u.x),mix(noise(k+vec2(0.,1.)),noise(k+1.),u.x),u.y);
      }
      float visible(vec3 N){
        vec3 lightPoint=basis*pt;
        if(detailed && max(abs(lightPoint.x),abs(lightPoint.y))<12.9) {
          // Interpolated tent PCF keeps thin wires from casting staircase shadows.
          float texel=26./float(textureSize(busDepth,0).x);
          vec3 test=lightPoint+basis*N*texel*1.49;
          vec2 pixel=test.xy/texel+float(textureSize(busDepth,0).x)*.5;
          ivec2 anchor=ivec2(floor(pixel));
          vec2 fraction=fract(pixel)-.5;
          float sum=0.,weight=0.;
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
            ivec2 offset=ivec2(i,j);
            vec2 tent=1.5-abs(vec2(offset)-fraction);
            float w=tent.x*tent.y;
            float height=texelFetch(busDepth,anchor+offset,0).r;
            sum+=w*step(height,test.z+texel*1.12);
            weight+=w;
          }
          return sum/weight;
        }
        vec2 dim=vec2(textureSize(depth,0));
        vec3 samplePt=basis*(pt+N*(92./dim.x));
        vec2 q=(samplePt.xy/vec2(76.,38.)+.5)*dim-.5;
        vec2 ij=floor(q),ab=fract(q);
        float bias=samplePt.z+57./dim.x;
        vec4 h=vec4(texture2D(depth,(ij+.5)/dim).r,texture2D(depth,(ij+vec2(1.5,.5))/dim).r,
          texture2D(depth,(ij+vec2(.5,1.5))/dim).r,texture2D(depth,(ij+1.5)/dim).r);
        vec4 pass=step(h,vec4(bias));
        return mix(mix(pass.x,pass.y,ab.x),mix(pass.z,pass.w,ab.x),ab.y);
      }
      void main(){
        vec3 local=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 N=normalize(mat3(modelMatrix)*local);
        vec3 sun=normalize(vec3(-.51,.86,-.23));
        vec3 V=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
        float key=visible(local);
        vec3 base=pigment;
        vec2 uv=region.xy;
        float kind=region.z;
        vec2 d=abs(uv-.5);
        float rough=.45;
        float pix=length(fwidth(pt));
        float detail=1.-smoothstep(.025,.18,pix);
        float gleam=0.;
        if(kind>.5&&kind<1.5){
          // The foil is stretched over a displaced blanket. Finer creases vary
          // the normals and blur into a rougher reflector in the distance.
          vec2 a=uv*vec2(14.,19.)+floor(pt.xz*.12)*.07;
          a+=vec2(grain(a*.73),grain(a.yx*.54+1.2))*.65;
          vec2 r=vec2(a.x*.51+a.y*.92,a.y*.36-a.x*.39);
          float m=grain(r*vec2(3.56,1.36));
          float seam=abs(.5-fract(a.y*.41-.08*m));
          float crease=exp(-29.*seam);
          float tension=sin(16.*a.x+5.*sin(a.y*1.71))*smoothstep(.22,.48,d.y);
          vec2 slope=vec2(grain(a*.94),grain(a.yx*1.27+7.))-.5;
          slope+=vec2(m-.51+crease*.28,.29*tension-.34*crease);
          slope+=detail*.48*(vec2(grain(a*3.18),grain(a.yx*2.93))-.5);
          float tape=smoothstep(.477,.484,max(d.x,d.y));
          vec3 u=normalize(mat3(modelMatrix)*vec3(local.z,0.,-local.x));
          vec3 v=normalize(cross(N,u));
          N=normalize(N+(u*slope.x+v*slope.y)*(.86-.57*tape));
          base=vec3(.986,.49,.13)*(.59+.51*m+.22*tape-.29*crease);
          rough=mix(.34,.17,detail);
          float fold=abs(dot(N,V));
          gleam=pow(1.-fold,3.);
        }else if(kind>1.5&&kind<2.5){
          vec2 cell=uv*vec2(12.,4.);
          vec2 p=abs(fract(cell)-.5);
          vec2 width=max(fwidth(cell),vec2(.0001));
          float grid=min((.5-p.x)/width.x,(.5-p.y)/width.y);
          float gap=1.-smoothstep(.02,.76,grid);
          float bar=1.-smoothstep(.015,.056+width.x*.57,abs(p.x-.23));
          float bus=1.-smoothstep(.32,.72,dot(p,vec2(.63,.51)));
          float tint=noise(floor(cell));
          base=vec3(.004,.012,.045)*(.67+.62*tint)+.007*hue;
          base+=vec3(.155,.193,.27)*max(gap,.34*bar)*(.57+.43*bus);
          base+=.004*vec3(.23,.46,.73)*cos(cell.y*137.)*(1.-smoothstep(.019,.08,width.y));
          rough=.24;
        }else if(kind>2.5&&kind<3.5){
          float radial=length(pt.xz);
          base=mix(vec3(.003,.005,.013),vec3(.018,.202,.317),pow(radial*.5,4.));
          base+=vec3(.18,.23,.34)*exp(-abs(radial-1.68)*62.);
          base+=vec3(.43,.316,.19)*exp(-13.*length(pt.xz-vec2(.72,1.)));
          rough=.096;
        }else {
          vec2 sheet=vec2(pt.x+pt.z,pt.y+pt.z);
          base*=1.+detail*(.22*(grain(sheet*vec2(4.,64.))-.5)+.18*(grain(sheet*31.)-.5));
        }
        // Keep the actual Earth as the only environmental reflector.
        // The perturbed normals are evaluated in the satellite's world frame.
        float metal=0.;
        if(pbrReady>.5){
          vec3 positionW=mat3(modelMatrix)*pt;
          if(kind>.5&&kind<1.5){
            vec2 blanketUv=uv*vec2(.82,.92)+floor(pt.xz*.07)*.12;
            PbrSurface foil=samplePbr(6.,blanketUv,positionW,normalize(mat3(modelMatrix)*local));
            N=normalize(mix(N,foil.normal,.78));
            base=foil.albedo*vec3(1.,.75,.46)*(.54+.42*foil.ao);
            rough=clamp(.068+.9*foil.roughness+.22*(1.-detail),.105,.4);
            metal=foil.metalness;
          }else if(kind<.5){
            PbrSurface aluminium=samplePbr(8.,pt.xy*.36+pt.z*vec2(.27,.134),positionW,N);
            N=normalize(mix(N,aluminium.normal,.83));
            base*=clamp(.44+aluminium.albedo*1.61,.49,1.48);
            rough=clamp(.16+.6*aluminium.roughness,.17,.49);
            metal=aluminium.metalness*.62;
          }
        }
        vec3 R=reflect(-V,N);
        float sunLit=max(0.,dot(sun,N))*key;
        float earth=max(0.,dot(N,normalize(vec3(.03,-.63,-.79))));
        float gloss=pow(max(0.,dot(N,normalize(sun+V))),2./(rough*rough))*key;
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec3 bounce=vec3(.41,.64,1.)*(.145+.27*earth+.082*max(0.,N.z));
        vec3 lamp=vec3(1.,.864,.704);
        vec3 col=base*(bounce+lamp*sunLit*1.11);
        float reflectEarth=smoothstep(.34,.69,dot(R,normalize(vec3(.03,-.63,-.79))));
        col+=vec3(.23,.53,.98)*reflectEarth*(.031+.116*fresnel);
        col+=lamp*gloss*mix(.21,1.2,1.-rough);
        col+=.036*fresnel*vec3(.47,.68,1.);
        if(kind>.5&&kind<1.5){
          col+=base*(.021+gleam*.38+.245*reflectEarth+.31*sunLit);
          col+=vec3(1.,.775,.352)*pow(clamp(dot(R,normalize(vec3(.24,.49,.68))),0.,1.),18.)*.61;
          col+=base*pow(max(0.,dot(R,normalize(vec3(-.67,.33,.42)))),7.)*.75;
        }else if(kind>2.5&&kind<3.5){
          col+=vec3(.017,.072,.112)*pow(.5+.5*R.y,3.);
        }else if(kind>3.5) col=.025+.7*hue;
        if(metal>.05){
          float planet=dot(R,normalize(vec3(.03,-.63,-.79)));
          vec3 env=vec3(.003,.009,.022);
          env+=vec3(.18,.39,.87)*smoothstep(.68-rough*.69,.71+rough*.61,planet);
          env+=vec3(.68,.8,1.)*exp(-abs(planet-.69)*14.)*.42;
          float ndv=max(0.,dot(N,V));
          vec3 fres=pbrFresnel(mix(vec3(.04),base,metal),ndv);
          vec3 reflection=(base*bounce*.43+env*fres+lamp*base*sunLit*.98);
          reflection+=fres*lamp*gloss*2.;
          col=mix(col,reflection,metal*.62);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const vessel = new T.Mesh(geo, material);
  vessel.rotation.copy(rotation);
  return vessel;
}
