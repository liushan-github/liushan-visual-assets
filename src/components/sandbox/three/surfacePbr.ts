import * as T from 'three';
import { maps } from '../../../assets/pbr/maps';
import sunset from '../../../assets/pbr/sunset-ggx.jpg';
import studio from '../../../assets/pbr/studio-ggx.jpg';

// Outdoor layers 0–5 are asphalt, concrete, weathered steel, grass, bark
// and pavers. 6–8 provide foil, powder coating and brushed metal.
// Arrays keep wrap, trilinear filtering and anisotropy independent per layer.
export const pbrCode = `
  uniform float pbrReady;
  uniform float pbrSlices[9];
  uniform sampler2DArray pbrColors,pbrVectors;
  uniform sampler2D pbrRadiance;
  struct PbrSurface {
    vec3 albedo;
    vec3 normal;
    float roughness;
    float ao;
    float metalness;
  };
  PbrSurface samplePbr(float layer,vec2 uv,vec3 world,vec3 N){
    vec3 q=vec3(uv,pbrSlices[int(layer+.5)]);
    vec4 rgb=texture(pbrColors,q);
    vec4 data=texture(pbrVectors,q);
    // Construct a cotangent frame from the actual mapping, including
    // mirrored geometry and nonuniform instance transforms.
    vec2 du=dFdx(uv),dv=dFdy(uv);
    vec3 a=cross(dFdy(world),N), b=cross(N,dFdx(world));
    vec3 T=a*du.x+b*dv.x, B=a*du.y+b*dv.y;
    float inv=inversesqrt(max(1.e-20,max(dot(T,T),dot(B,B))));
    vec2 xy=(data.xy*255.-128.)/127.;
    vec3 normal=normalize(N*sqrt(max(.012,1.-dot(xy,xy)))+inv*(T*xy.x+B*xy.y));
    return PbrSurface(rgb.rgb,normal,clamp(data.z,.055,1.),rgb.a,data.a);
  }

  // Each row holds a GGX-prefiltered equirectangular probe at half the
  // preceding width. Log coding keeps the brightest texels above white.
  vec3 pbrLevel(vec2 uv,float level){
    float w=exp2(-level);
    vec2 size=vec2(w,w*.5);
    vec2 at=vec2(0.,1.-w)+mix(vec2(.00049),size-.00049,uv);
    vec3 v=textureLod(pbrRadiance,at,0.).rgb;
    return max(vec3(0.),exp2(v*17.-11.)-.00048828);
  }
  vec3 pbrReflection(vec3 R,float roughness){
    vec2 uv=vec2(fract(.5+atan(R.z,R.x+1.e-9)*.15915494),.5-asin(clamp(R.y,-1.,1.))*.31830989);
    float level=clamp(roughness*5.,.0,4.999);
    float k=floor(level);
    return mix(pbrLevel(uv,k),pbrLevel(uv,k+1.),fract(level));
  }
  vec3 pbrFresnel(vec3 base,float cosine){
    return base+(1.-base)*pow(1.-clamp(cosine,0.,1.),5.);
  }
  vec3 pbrLighting(PbrSurface s,vec3 V,vec3 L,vec3 sun,vec3 ambient){
    vec3 H=normalize(L+V),N=s.normal;
    float nl=max(0.,dot(N,L)), nv=max(.001,dot(N,V)), nh=max(0.,dot(N,H));
    float a=max(.003,s.roughness*s.roughness),a2=a*a;
    float d=nh*nh*(a2-1.)+1.;
    float D=a2/(3.14159265*d*d);
    float visibility=.5/max(1.e-5,nv*sqrt(a2+(1.-a2)*nl*nl)+nl*sqrt(a2+(1.-a2)*nv*nv));
    vec3 base=mix(vec3(.04),s.albedo,s.metalness);
    vec3 F=pbrFresnel(base,dot(V,H));
    vec3 diffuse=s.albedo*(1.-s.metalness);
    vec3 direct=(diffuse*(1.-F)*.31830989+F*D*visibility)*nl*sun;
    vec3 specular=base+(max(vec3(1.-s.roughness),base)-base)*pow(1.-min(nv,1.),5.);
    vec3 env=pbrReflection(reflect(-V,N),s.roughness);
    return direct+(diffuse*ambient*(1.-specular)+env*specular*(1.-.46*a))*s.ao;
  }
`;

const size = 1024;
const plane = size * size * 4;
function arrayMap(data: Uint8Array<ArrayBuffer>, depth: number, color = false) {
  const texture = new T.DataArrayTexture(data, size, size, depth);
  texture.generateMipmaps = true;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  if (color) texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

async function unpack(layers: number[], irradiance: string, alive: () => boolean) {
  // The data URLs and decoded images are private to the offline build. Canvas
  // is used only to unpack JPEG channels for upload, never to draw the scene.
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  const ctx = sheet.getContext('2d', { willReadFrequently: true })!;
  ctx.setTransform(1, 0, 0, -1, 0, size);
  const rgb = new Uint8Array(layers.length * plane);
  const nr = new Uint8Array(rgb.length);
  async function decode(url: string) {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }
  const probe = await decode(irradiance);
  const read = (image: HTMLImageElement) => {
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, size, size).data;
  };
  // Decode incrementally so switching screens can abandon an in-flight load.
  for (const [i, layer] of layers.entries()) {
    if (!alive()) return;
    const images = await Promise.all(maps[layer].map(decode));
    if (!alive()) return;
    const offset = i * plane;
    rgb.set(read(images[0]), offset);
    nr.set(read(images[1]), offset);
    const arm = read(images[2]);
    for (let j = 0; j < plane; j += 4) {
      rgb[offset + j + 3] = arm[j];
      nr[offset + j + 2] = arm[j + 1];
      nr[offset + j + 3] = arm[j + 2];
    }
  }
  sheet.width = sheet.height = 1;
  const env = new T.Texture(probe);
  env.minFilter = T.LinearFilter;
  env.generateMipmaps = false;
  env.flipY = false;
  env.needsUpdate = true;
  return { rgb: arrayMap(rgb, layers.length, true), nr: arrayMap(nr, layers.length), env };
}

export function createSurfaces(id: string, root: T.Group, refresh: () => void) {
  const indoor = id === 'ai-compute';
  const layers = indoor
    ? [7, 8, 5]
    : id === 'aerospace-ops'
      ? [6, 8]
      : id === 'smart-energy'
        ? [0, 1, 2, 3, 5, 8]
        : [0, 1, 2, 3, 4, 5, 8];
  const u = {
    pbrColors: { value: null as T.DataArrayTexture | null },
    pbrVectors: { value: null as T.DataArrayTexture | null },
    pbrRadiance: { value: null as T.Texture | null },
    pbrSlices: { value: new Float32Array(maps.map((_, k) => Math.max(0, layers.indexOf(k)))) },
    pbrReady: { value: 0 },
  };
  let loading = false,
    disposed = false,
    physical = false;
  return {
    bind(active: boolean) {
      physical = active;
      u.pbrReady.value = active && u.pbrColors.value ? 1 : 0;
      let used = false;
      root.traverse((obj) => {
        if (!(obj instanceof T.Mesh || obj instanceof T.Points)) return;
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of materials)
          if (m instanceof T.ShaderMaterial && m.fragmentShader.includes('uniform float pbrReady;')) {
            Object.assign(m.uniforms, u);
            used = true;
          }
      });
      if (!active || !used || loading || u.pbrColors.value) return;
      loading = true;
      unpack(layers, indoor ? studio : sunset, () => !disposed)
        .then((data) => {
          if (!data) return;
          if (disposed) {
            data.env.dispose();
            data.nr.dispose();
            data.rgb.dispose();
            return;
          }
          u.pbrColors.value = data.rgb;
          u.pbrVectors.value = data.nr;
          u.pbrRadiance.value = data.env;
          u.pbrReady.value = physical ? 1 : 0;
          refresh();
        })
        .catch((error) => console.warn('材质加载失败，保留基础着色', error))
        .finally(() => {
          loading = false;
        });
    },
    dispose() {
      disposed = true;
    },
  };
}
