import type { XYZ, LensPose } from './model';
import { lights } from './geometry';
import * as T from 'three';
import blue from '../../../assets/terrain/blue.jpg';
import night from '../../../assets/terrain/blackMarble.jpg';
import elevation from '../../../assets/terrain/elevation.jpg';
import clouds from '../../../assets/terrain/clouds.jpg';

export const terrainCredit =
  'NASA Earth Observatory · Blue Marble / Black Marble / GEBCO. See src/assets/terrain/CREDITS.md';

// Leave the texture data compressed until physical mode is actually requested.
// Keep uniforms on their owning shader so the viewer releases every GPU texture.
export function terrainMaps(globe: boolean) {
  const texture = () => ({ value: null as T.Texture | null });
  const uniforms = {
    dayMap: texture(),
    nightMap: texture(),
    cloudMap: texture(),
    heightMap: texture(),
    ready: { value: 0 },
  };
  const loader = new T.TextureLoader();
  return {
    uniforms,
    prepare(invalidate?: () => void) {
      if (uniforms.dayMap.value) return;
      let pending = globe ? 3 : 4;
      function load(url: string, colour: boolean) {
        const texture = loader.load(url, () => {
          if (--pending === 0) {
            uniforms.ready.value = 1;
            invalidate?.();
          }
        });
        texture.wrapS = T.RepeatWrapping;
        texture.anisotropy = 4;
        if (colour) texture.colorSpace = T.SRGBColorSpace;
        else texture.format = T.RedFormat;
        return texture;
      }
      uniforms.dayMap.value = load(blue, true);

      uniforms.nightMap.value = load(night, false);
      uniforms.cloudMap.value = load(clouds, false);
      uniforms.cloudMap.value.wrapT = T.MirroredRepeatWrapping;
      if (!globe) uniforms.heightMap.value = load(elevation, false);
    },
  };
}

// Use geographic coordinates for the light clusters, so they remain fixed to
// the terrain. As a footprint shrinks below a pixel, integrate the city glow
// instead of allowing the individual lamps to shimmer.
export const atmosphere = `
  vec2 random2(vec2 k){
    vec3 p=fract(k.xyx*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.xx+p.yz)*p.zy);
  }
  vec3 streets(vec2 geo, float signal){
    vec2 q=geo*vec2(27488.,13744.);
    vec2 k=floor(q);
    vec2 seed=random2(k);
    vec2 dx=fract(q)-.5-(seed-.5)*.68;
    float w=length(fwidth(q));
    float intensity=smoothstep(.004,.995,signal);
    float detail=1.-smoothstep(.51,1.96,w);
    float light=exp(-dot(dx,dx)/(.014+.15*w*w))*(2.2+seed.x*3.)/(1.+3.*w*w);
    float density=smoothstep(.08,.82,seed.y+intensity*.52);
    vec3 warm=mix(vec3(1.,.435,.114),vec3(1.,.87,.62),smoothstep(.27,.98,seed.x));
    return mix(vec3(.94,.628,.297)*.93,warm*(.188+light*density*1.48),detail)
           *pow(intensity,1.24);
  }
  float cirrus(vec2 p) {
    // Mixed frequencies break up the soft edges in the cloud coverage map.
    // The small-scale layers wrap continuously across the dateline.
    float body=texture2D(cloudMap,p).r;
    vec2 t=p*vec2(7.,5.);
    vec2 a=vec2(t.x+.37*t.y,t.y);
    float wisps=texture2D(cloudMap,vec2(a.x,a.y+.317)).r;
    float film=texture2D(cloudMap,vec2(t.x*4.-t.y*.82,t.y*3.+.635)).r;
    return clamp(body*(.84+.5*wisps+.36*film)+.086*wisps,.0,1.);
  }
`;

// Compress the longitudes of the three service regions into one oblique
// view. Close the far side and both polar caps for orbit and portrait views.
export function reliefMap() {
  const { uniforms, prepare } = terrainMaps(false);
  const root = new T.Group();
  root.name = '夜间地表与国际干线';
  root.userData.runtimeOnly = true;
  root.visible = false;
  const radius = 510;
  const point = (lon: number, lat: number, offset = 0): XYZ => {
    const seam = T.MathUtils.smoothstep(Math.abs(lon), 130, 180);
    const polar = T.MathUtils.smoothstep(Math.abs(lat), 61, 90);
    const a = T.MathUtils.lerp((lon - 12) * 0.00458, Math.sign(lon) * Math.PI, seam);
    const latitude = (lat - 20) * 0.00656 + 0.00000047 * (lat - 20) ** 3;
    const b = T.MathUtils.lerp(latitude, (Math.sign(lat) * Math.PI) / 2, polar);
    const y = Math.cos(b) * (radius + offset);
    return [y * Math.sin(a), y * Math.cos(a) - radius, -Math.sin(b) * (radius + offset)];
  };
  const geometry = new T.PlaneGeometry(1, 1, 560, 304);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const lon = uv.getX(i) * 360 - 180,
      lat = uv.getY(i) * 180 - 90;
    position.setXYZ(i, ...point(lon, lat));
  }
  const tint = { value: new T.Color() };
  const surface = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, tint, time: { value: 0 } },
      side: T.FrontSide,
      vertexShader: `
      varying vec2 geo;
      varying vec3 site;
      uniform sampler2D heightMap;
      void main(){
        geo=uv;
        vec3 up=normalize(position+vec3(0.,510.,0.));
        float high=textureLod(heightMap,uv,2.).r;
        site=position+max(0.,high-.5)*3.1*up;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
      }`,
      fragmentShader: `
      varying vec2 geo;
      varying vec3 site;
      uniform sampler2D dayMap,heightMap,nightMap,cloudMap;
      uniform vec3 tint;
      uniform float time;
      ${atmosphere}
      void main(){
        vec3 normal=normalize(cross(dFdx(site),dFdy(site)));
        vec3 up=normalize(site+vec3(0.,510.,0.));
        vec3 view=normalize(cameraPosition-site);
        float grazing=clamp(1.-dot(view,up),0.,1.);
        vec3 base=texture2D(dayMap,geo).rgb;
        float lights=texture2D(nightMap,geo).r;
        // Project the optical ray onto an elevated cloud deck. Oblique shots
        // reveal the layers shifting independently over the night lights.
        vec2 flow=vec2(.000088*time,0.)+.0012*vec2(view.x,-view.z)*grazing;
        float cloud=cirrus(geo+flow);
        vec2 texel=1./vec2(textureSize(heightMap,0));
        float east=texture2D(heightMap,geo+vec2(texel.x,0.)).r-texture2D(heightMap,geo-vec2(texel.x,0.)).r;
        float north=texture2D(heightMap,geo+vec2(0.,texel.y)).r-texture2D(heightMap,geo-vec2(0.,texel.y)).r;
        float slope=clamp((north*1.2-east)*4.,-.68,.84);
        float sea=smoothstep(.0009,.016,base.b-base.g);
        vec3 lightDir=normalize(vec3(.56,.088,-.85));
        float sun=dot(lightDir,normalize(mix(up,normal,.43)));
        float dusk=smoothstep(-.3,.44,dot(up,lightDir));
        float city=max(0.,lights-.007);
        vec3 sparkle=streets(geo,city)*1.8;
        // Resolve the microfacet distribution of the ocean independently
        // from the rough, raised land. GEBCO supplies the terrain slopes.
        vec3 eastAxis=normalize(cross(vec3(.0,.0,-1.),up));
        vec3 northAxis=cross(up,eastAxis);
        vec3 cliff=normalize(up-2.86*(east*eastAxis+north*northAxis));
        float wave=texture2D(cloudMap,geo*vec2(11.,9.)).r;
        vec3 waterN=normalize(up+.016*(wave-.38)*eastAxis);
        vec3 halfLight=normalize(view+lightDir);
        float nl=max(.002,dot(waterN,lightDir));
        float nv=max(.002,dot(waterN,view));
        float nh=max(0.,dot(waterN,halfLight));
        float a=.115+.12*wave;
        float d1=1.+(a*a-1.)*nh*nh;
        float smith=.5/(nl*sqrt(nv*nv*(1.-a*a)+a*a)+nv*sqrt(nl*nl*(1.-a*a)+a*a));
        float fres=.021+.979*pow(1.-clamp(dot(view,halfLight),0.,1.),5.);
        float glint=nl*smith*fres*a*a/(3.14159*d1*d1);
        vec3 ocean=vec3(.001,.004,.009)+vec3(.004,.021,.038)*base.b;
        vec3 rock=vec3(.003,.009,.018)+pow(base,vec3(.64))*vec3(.039,.064,.081);
        rock*=(.78+.74*max(0.,dot(cliff,lightDir)))*(1.+.86*slope);
        vec3 horizon=mix(vec3(.079,.27,.53),vec3(1.,.48,.154),smoothstep(.68,.97,geo.x));
        vec3 land=mix(rock,ocean,sea)*(.52+.86*dusk+max(0.,sun)*.65);
        land+=sea*glint*vec3(.37,.54,.73);
        land+=sea*vec3(.006,.015,.034)*(.33+grazing);
        float d=cirrus(geo+flow+vec2(.00051,-.00069))-cloud;
        land*=1.-.42*cloud;
        land+=pow(cloud,1.31)*vec3(.047,.081,.124)*(.29+.97*dusk)*(1.-d*.8);
        // A broad halo comes from adjacent light sources scattered in
        // moisture. Keep the brighter street clusters in the sharp layer.
        float distant=textureLod(nightMap,geo,2.2).r;
        vec3 diffusion=pow(distant,1.85)*vec3(.34,.159,.045);
        land+=sparkle*(.79-.56*cloud)+diffusion*(.38+cloud);
        land+=vec3(.042,.058,.092)*max(0.,-d);
        land+=vec3(.062,.029,.007)*pow(max(0.,dot(view,-lightDir)),6.)*dusk;
        land+=tint*.012*city*city;
        land=mix(land,horizon,pow(grazing,4.)*.47);
        land+=horizon*pow(grazing,13.)*.77;
        gl_FragColor=vec4(land,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  root.add(surface);
  const haze = new T.Mesh(
    new T.SphereGeometry(552, 160, 112),
    new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { tint },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position+vec3(0.,-510.,0.)-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 ray;
      uniform vec3 tint;
      void main(){
        vec3 d=normalize(ray);
        vec3 eye=cameraPosition+vec3(0.,510.,0.);
        float h=length(cross(d,eye))-510.;
        if(h<-.75)discard;
        float dusk=smoothstep(.06,.46,d.x);
        vec3 spectrum=mix(vec3(.052,.23,.56),vec3(.86,.32,.072),dusk);
        float alpha=(.53*exp(-max(0.,h)*.46)+.21*exp(-abs(h)*.09))*(1.-smoothstep(17.,41.,h));
        gl_FragColor=vec4(spectrum+.042*tint,alpha);
      }`,
    }),
  );
  haze.position.y = -510;
  root.add(haze);
  const stations = [
    [-74, 40.72],
    [2.35, 48.86],
    [104, 1.35],
    [121, 31],
    [-118, 34],
    [55.28, 25.2],
    [139.8, 35.65],
    [-46.6, -23.5],
    [77, 28.6],
    [151, -33.8],
    [31, 30],
    [3, 6],
  ];
  const coordinates = stations.map(([lng, lat]) => point(lng, lat, 2));
  const glow = lights(root);
  const emitters = coordinates.map((p, i) => {
    const node = glow(0xffd594, i < 3 ? 16 : 6);
    node.position.set(...p);
    return node;
  });
  const cable = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.71,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  cable.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 centre;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed = mix(centre,position,clamp(pow(3.5/projectionMatrix[1][1],.75),.18,1.));',
      );
  };
  const routes = [
    [0, 1, 43],
    [1, 5, 32],
    [2, 5, 26],
    [0, 7, 34],
    [1, 10, 17],
    [2, 3, 16],
    [5, 8, 17],
    [2, 9, 31],
    [0, 4, 26],
    [1, 11, 31],
    [6, 3, 18],
  ];
  const pulses: T.Sprite[] = [];
  const runners = routes.map(([a, b, h], i) => {
    const A = new T.Vector3(...coordinates[a]),
      B = new T.Vector3(...coordinates[b]);
    const origin = new T.Vector3(0, -510, 0);
    const middle = A.clone()
      .lerp(B, 0.5)
      .sub(origin)
      .setLength(radius + h)
      .add(origin);
    const curve = new T.QuadraticBezierCurve3(A, middle, B);
    const tube = new T.Mesh(new T.TubeGeometry(curve, 60, i < 3 ? 0.54 : 0.29, 5), cable);
    // Preserve a slim optical trace at telephoto focal lengths.
    const centreline = new Float32Array(tube.geometry.attributes.position.count * 3);
    for (let N = 0; N <= 60; N++) {
      const point = curve.getPointAt(N / 60);
      for (let k = 0; k < 6; k++) point.toArray(centreline, (N * 6 + k) * 3);
    }
    tube.geometry.setAttribute('centre', new T.BufferAttribute(centreline, 3));
    root.add(tube);
    const dot = glow(0xffecd3, i < 3 ? 6 : 4);
    pulses.push(dot);
    return (t: number) => dot.position.copy(curve.getPointAt((i * 0.31 + t * (0.092 + i * 0.006)) % 1));
  });
  const camera = new T.PerspectiveCamera(31, 2, 1, 2300);
  const view = {
    anchors: coordinates.slice(0, 3),
    lens({ aspect, yaw, pitch, zoom, pan, plan }: LensPose) {
      // Pull back instead of stretching the lens to fit the chart on a phone.
      const portrait = 1 - T.MathUtils.smoothstep(aspect, 0.39, 1.08);
      const range = 546 + 370 * portrait;
      const elevation =
        plan && pitch > 0.85 ? 1.548 : T.MathUtils.clamp(0.675 + pitch + 0.292 * portrait, 0.33, 1.54);
      const target = new T.Vector3(pan[0] * 0.85, 0, pan[2] * 0.85 + (plan && pitch > 0.85 ? 0 : 22));
      camera.position.setFromSphericalCoords(range, Math.PI / 2 - elevation, yaw).add(target);
      camera.aspect = aspect;
      camera.fov = T.MathUtils.radToDeg(
        2 * Math.atan((0.293 * Math.max(1, 1.66 / aspect) * 546) / (zoom * range)),
      );
      const size = 1 / Math.max(1, zoom * 0.54);
      emitters.forEach((m, i) => m.scale.setScalar((i < 3 ? 16 : 6) * size));
      pulses.forEach((m, i) => m.scale.setScalar((i < 3 ? 6 : 4) * size));
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      return camera;
    },
  };
  return {
    root,
    view,
    update(t: number) {
      surface.material.uniforms.time.value = t;
      runners.forEach((move) => move(t));
    },
    set(physical: boolean, primary: string, invalidate?: () => void) {
      tint.value.set(primary);
      cable.color.copy(tint.value).lerp(new T.Color(0xffe4a8), 0.31);
      emitters.forEach((marker) => marker.material.color.copy(tint.value).lerp(new T.Color(0xffeac5), 0.41));
      root.visible = physical;
      if (physical) prepare(invalidate);
    },
  };
}
