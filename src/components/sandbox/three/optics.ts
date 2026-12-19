import * as T from 'three';
import type { ThemePreset } from '../../../lib/types';

export type SceneStyle = 'physical' | 'hologram';
export type ScenePalette = Pick<ThemePreset, 'primaryColor' | 'secondaryColor' | 'backgroundColor'>;

const screenVertex = `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// Downsample only the energy above the emissive threshold. The final pass always
// uses the original, multisampled image for the sharp layer.
const highlights = `
  varying vec2 coord;
  uniform sampler2D source;
  uniform vec2 texel;
  vec3 bright(vec2 offset) {
    vec3 c = texture2D(source, coord + offset * texel).rgb;
    return clamp(c,0.,2.4) * smoothstep(.12,.63,max(c.r,max(c.g,c.b)));
  }
  void main() {
    vec3 light = bright(vec2(-.8,-.8)) + bright(vec2(.8,-.8)) +
                 bright(vec2(-.8,.8)) + bright(vec2(.8,.8));
    gl_FragColor = vec4(light*.25, 1.);
  }
`;

const composite = `
  varying vec2 coord;
  uniform sampler2D source, depthField, lights;
  uniform vec2 texel;
  uniform vec3 primary, secondary, base, focus;
  uniform float aperture, focusDistance, dispersion;
  #ifdef LOCAL_INSPECTION
    uniform vec3 hit;
    uniform vec2 hitUV;
    uniform float hitAge, hitScale;
    // Evaluate the response on the actual visible surfaces, including walls and
    // rooftops. Its metric is fixed at the click, so the light survives an orbit.
    float response(vec3 offset, float footprint) {
      float t=hitAge;
      float r=length(offset);
      float rise=1.-exp(-3.3*t);
      float centre=exp(-r*r*53.)*(.17+.46*exp(-t*5.));
      #ifdef RACK_SCAN
        // A board has orthogonal traces and a stack of square compute dies.
        vec3 box=abs(offset);
        r=mix(r,max(max(box.x,box.z),box.y),.87);
        float front=.56*rise;
      #elif defined(PIPE_SCAN)
        float front=.63*rise;
      #elif defined(CAMPUS_SCAN)
        float front=.48*rise;
      #else
        float front=rise;
      #endif
      float w=clamp(footprint,.004,.038);
      float band=1.-smoothstep(.004,.014+w,abs(r-front));
      float tail=exp(-abs(r-front)*20.);
      #ifdef PIPE_SCAN
        band+=.42*(1.-smoothstep(.002,.011+w,abs(r-front*.74)));
      #endif
      // A short, projected confirmation mark stays legible on thin pipes and
      // on a tower silhouette. Suppress it if the contact moves behind a wall.
      vec2 px=(coord-hitUV)/texel/max(1.,dispersion*.31);
      float range=length(px);
      float spark=exp(-range*range*.19)+.42*exp(-range*.24);
      float size=8.+7.*exp(-t*12.);
      #ifdef PIPE_SCAN
        float arc=1.-smoothstep(.38,1.48,abs(range-size));
        float mark=arc*smoothstep(-.48,.18,cos(atan(px.y,px.x+.00001)*6.+t*4.));
      #else
        float side=max(abs(px.x),abs(px.y));
        float corner=min(abs(px.x),abs(px.y));
        float mark=(1.-smoothstep(.27,1.24,abs(side-size)))*smoothstep(size*.29,size*.37,corner);
      #endif
      #ifdef CAMPUS_SCAN
        band*=.12;
      #endif
      float flash=(spark+.84*mark)*(1.-smoothstep(.18,.87,t))*(1.-smoothstep(.7,1.7,r));
      return min(1.,flash+(centre+(.66*band+.19*tail)*exp(-1.34*t))*(1.-smoothstep(.54,1.3,t)));
    }
  #endif
  uniform mat4 unproject, eyeToWorld;
  uniform float useTheme, hologram, phase, extent, outdoor, campus, exposure;
  float peak(vec3 c) { return max(c.r,max(c.g,c.b)); }

  // The same pair of dyes is used for metal, glass and terrain. Keep white
  // specular highlights and preserve the local contrast of the original materials.
  vec3 palette(vec3 c) {
    float value = peak(c);
    float low = min(c.r,min(c.g,c.b));
    float chroma = (value-low) / max(value,.001);
    float light = dot(c,vec3(.24,.59,.17));
    float tone = mix(value*.49+light*.51,value*.79+light*.21,smoothstep(.32,.94,value));
    float ice = c.g - .7*c.b;
    float fixture = smoothstep(.26,.83,value + .24*ice + .19*(c.r-c.b));
    vec3 shade = mix(secondary,primary,.04 + .96*fixture);
    shade /= max(.14,peak(shade));
    vec3 metal = mix(vec3(.93),shade,clamp(.41+.59*chroma,.0,1.));
    vec3 mapped = metal * tone * (1.04 + .14*chroma);
    mapped += max(0.,low-.51)*.46*(1.-metal);
    mapped = mix(base*.59 + mapped*.39,mapped,smoothstep(.025,.23,value));
    mapped = mix(mapped,vec3(1.),smoothstep(.68,1.,low)*.93);
    return mix(c,mapped,useTheme*mix(.64,.91,hologram)*(.7+.3*smoothstep(.10,.57,value)));
  }

  // Occlusion is measured in camera space. Reject the slope of the surface
  // itself and distant objects passing in front of the sample.
  float blocker(vec2 uv,vec3 p,vec3 n,float span) {
    float z=texture2D(depthField,uv).r;
    vec4 b=unproject*vec4(uv*2.-1.,z*2.-1.,1.);
    vec3 d=b.xyz/b.w-p;
    float len=max(.00001,length(d));
    return max(0.,dot(n,d)/len-.092)*(1.-smoothstep(span*.15,span,len));
  }

  float shadow(vec3 p,vec3 n,float span) {
    vec2 w=texel*clamp(dispersion,.9,5.);
    float occlusion=0.;
    for(int i=0;i<4;i++){
      occlusion+=blocker(coord+w,p,n,span);
      occlusion+=blocker(coord+vec2(w.x-w.y*texel.x/texel.y,w.y+w.x*texel.y/texel.x)*1.64,p,n,span*1.6)*.66;
      w=vec2(-w.y*texel.x/texel.y,w.x*texel.y/texel.x);
    }
    return clamp(occlusion*.19,0.,.52);
  }

  // Composite scatter in linear light. The film shoulder rolls specular
  // reflections back into gamut without clipping them in the lighting pass.
  vec3 develop(vec3 encoded,vec3 scatter,vec2 uv) {
    vec3 light=sRGBTransferEOTF(vec4(max(encoded,vec3(0.)),1.)).rgb;
    vec2 lens=(uv-.5)*vec2(1.22,1.);
    float radius2=dot(lens,lens);
    vec3 halation=mix(scatter,scatter*vec3(1.15,.90,.84),outdoor*.65);
    light+=halation*(.105+.034*(1.-outdoor));
    // Recover shaded street detail without boosting sun glints on the glass.
    light*=mix(exposure,1.,smoothstep(.21,.84,dot(light,vec3(.213,.715,.072))));
    light*=1.085-.48*radius2;
    vec3 lifted=sRGBTransferOETF(vec4(light,1.)).rgb;
    float y=dot(lifted,vec3(.242,.671,.087));
    // Mild toe and shoulder for a print-like S-curve. Chromatic ratios stay
    // stable on concrete, plant cover, telemetry lamps and the sky.
    float toe=smoothstep(.025,.44,y);
    lifted*=mix(.77,1.045,toe);
    lifted+=vec3(.009,.013,.019)*(1.-toe);
    vec3 high=max(lifted-.695,vec3(0.));
    lifted=min(lifted,vec3(.695))+.322*(1.-exp(-high*3.31));
    lifted=mix(lifted,vec3(dot(lifted,vec3(.26,.65,.09))),.21*smoothstep(1.07,2.,y));
    float gray=dot(lifted,vec3(.2126,.7152,.0722));
    lifted=mix(vec3(gray),lifted,.98-.064*outdoor);
    lifted+=vec3(-.008,.001,.009)*outdoor*(1.-smoothstep(.14,.55,gray))*smoothstep(.024,.13,gray);
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    return lifted+(dither-.5)*(.003+.008*smoothstep(.04,.27,y));
  }

  // Only defocus background samples. A narrower iris keeps most of the
  // near-field equipment in focus and prevents a tilt-shift look in the city.
  vec3 lensSample(vec3 c,float z) {
    if (aperture<=0.)return c;
    vec4 p=unproject*vec4(0.,0.,2.*z-1.,1.);
    float falloff=clamp(1.-focusDistance*p.w/max(.00001,-p.z),0.,1.);
    float radius=smoothstep(.17,.93,falloff)*aperture;
    if (radius<.25)return c;
    vec3 value=c;
    float weights=1.;
    vec2 axis=vec2(1.,0.);
    for(int j=0;j<12;j++){
      vec2 uv=coord+texel*axis*radius*sqrt((float(j)+.5)/12.);
      float depth=texture2D(depthField,uv).r;
      vec4 s=unproject*vec4(0.,0.,2.*depth-1.,1.);
      float coverage=smoothstep(.09,.25,1.-focusDistance*s.w/max(.00001,-s.z));
      value+=texture2D(source,uv).rgb*coverage;
      weights+=coverage;
      axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
    }
    return value/weights;
  }
  void main() {
    float z = texture2D(depthField,coord).r;
    vec3 src = lensSample(texture2D(source,coord).rgb,z);
    vec3 original = sRGBTransferOETF(vec4(clamp(src,0.,24.),1.)).rgb;
    vec3 c = hologram>.5 ? palette(original) : original;
    vec3 tint = primary / max(.24,peak(primary));
    vec3 accent=mix(tint,secondary/max(.25,peak(secondary)),.84);
    float edge = 0.;
    float shade = 0.;
    float wave = 0.;
    vec4 p = unproject * vec4(coord*2.-1., z*2.-1.,1.);
    vec3 pos = p.xyz / p.w;
    vec3 world = ((eyeToWorld*vec4(pos,1.)).xyz-focus)/extent;
    vec3 dx=dFdx(world), dy=dFdy(world);
    vec3 surface=cross(dx,dy);
    surface/=max(1.e-12,length(surface));
    if (z<.999999) {
      // Convert the local depth gradient to pixel units. The paired samples
      // cancel gradual changes across sloped roofs and inclined roads.
      float gradient = abs(unproject[2].z-pos.z*unproject[2].w);
      float factor = gradient / max(.00001,abs(unproject[1].y)*texel.y);
      vec4 d = vec4(texture2D(depthField,coord+vec2(texel.x,0.)).r,
                    texture2D(depthField,coord-vec2(texel.x,0.)).r,
                    texture2D(depthField,coord+vec2(0.,texel.y)).r,
                    texture2D(depthField,coord-vec2(0.,texel.y)).r);
      vec2 ridge = ((d.xz - z) + (d.yw - z))*factor;
      shade = smoothstep(2.,36.,-min(ridge.x,ridge.y));
      if(hologram < .5) {
        vec3 viewNormal=transpose(mat3(eyeToWorld))*surface;
        float span=abs(unproject[1].y*texel.y/p.w)*max(38.,dispersion*14.);
        float contact=shadow(pos,viewNormal,span);
        float smoothPart=1.-smoothstep(.51,.97,peak(c));
        c*=1.-(.51*contact+.036*shade)*smoothPart*(1.-smoothstep(1.21,2.1,-pos.z/extent));
        // Keep the daylight white point. Only sky bounce and grazing highlights
        // pick up themed light, the model's labelled parts use their own dyes.
        float glancing=pow(1.-clamp(viewNormal.z,0.,1.),3.);
        c+=useTheme*(1.-c)*(.014*accent+.045*glancing*tint)*smoothstep(.06,.35,peak(original));
      } else {
        float distanceFromCenter=length(world);
        float amplitude=1.-smoothstep(.52,1.06,distanceFromCenter);
        vec2 q=world.xz*32.;
        vec2 fw=max((abs(dx.xz)+abs(dy.xz))*32.,vec2(.0001));
        vec2 f=abs(fract(q+.5)-.5)/fw;
        float grid=1.-smoothstep(.05,.86,min(f.x,f.y));
        float ground=1.-smoothstep(.003,.018,abs(world.y+focus.y/extent));
        float floorMask=ground*amplitude*abs(surface.y)*outdoor;
        vec2 mark=abs(fract(q*.25+.5)-.5)*4.;
        float tick=1.-smoothstep(.013,.075,max(mark.x,mark.y));
        float layer=world.y*208.;
        float resolution=(abs(dx.y)+abs(dy.y))*208.;
        float stripe=cos(6.28318*layer)*(1.-smoothstep(.05,.44,resolution));
        float grazing=pow(1.-abs(dot(surface,eyeToWorld[2].xyz)),3.);
        float lum=smoothstep(.065,.64,peak(c));
        #ifdef LOCAL_INSPECTION
          // Buildings, streets, pipes and racks supply their own animated data.
          // Keep the compositing pass stationary except at the selected surface.
          vec3 hue=mix(accent,tint,.54+.28*lum);
          vec3 rim=mix(hue,vec3(1.),.12);
          float wake=0.;
          float ring=0.;
          if(hitAge>=0. && hitAge<1.3) {
            vec3 offset=(world-hit)/hitScale;
            float footprint=min(length(dx)+length(dy),.06*hitScale)/hitScale;
            wave=response(offset,footprint);
            rim=mix(rim,vec3(1.),min(.46,wave*.8));
          }
        #else
          // Retain the original tracking sweep for the orbital and network maps.
          vec3 axis=vec3(.81,.47,.32);
          float travel=dot(world,axis)*1.48;
          float feather=clamp((abs(dot(dx,axis))+abs(dot(dy,axis)))*1.35,.00036,.004);
          float u=fract(phase-travel+.5)-.5;
          float beam=1.-smoothstep(.00045,.0015+feather,abs(u));
          float echo=1.-smoothstep(0.,.00095+feather,abs(u-.011));
          float wake=exp(-abs(u)*(u>0.?29.:123.));
          float front=amplitude*smoothstep(.032,.39,peak(c)+floorMask*.24);
          wave=(beam*.53+echo*.19+wake*.29)*front;
          float pulse=fract(phase*.78-length(world.xz)*2.35);
          float ring=exp(-pulse*24.)*(.09+.29*exp(-pulse*174.));
          vec3 hue=mix(accent,tint,.54+.44*sin(1.57+travel*9.-phase*6.28));
          vec3 rim=mix(hue,vec3(1.),.12+.32*beam);
        #endif
        float ridgeStrength=max(ridge.x,ridge.y);
        edge=mix(smoothstep(.36,4.8,ridgeStrength),smoothstep(2.,24.,ridgeStrength),.52);
        c*=.74+.19*lum+stripe*(1.-abs(surface.y))*amplitude*.092;
        c*=1.-shade*.21;
        c+=hue*(.032+.089*grazing)*lum*amplitude;
        c+=(1.-c)*(rim*(edge*(.045+.39*lum+.12*wake)+wave)
             +floorMask*(hue*(grid*.103+tick*.34)+tint*ring));
      }
    } else if(campus>.5 && hologram>.5) {
      c=mix(original,c,.59)*vec3(.45,.56,.69);
    } else if (hologram<.5 && campus<.5) {
      c=mix(original,base,.105*useTheme);
    }
    vec2 delta = texel*dispersion;
    vec3 halo = texture2D(lights,coord).rgb*.2;
    halo += (texture2D(lights,coord+delta*vec2(1,0)).rgb +
             texture2D(lights,coord+delta*vec2(-1,0)).rgb +
             texture2D(lights,coord+delta*vec2(0,1)).rgb +
             texture2D(lights,coord+delta*vec2(0,-1)).rgb)*.13;
    halo += (texture2D(lights,coord+delta*1.6).rgb + texture2D(lights,coord-delta*1.6).rgb +
             texture2D(lights,coord+delta*vec2(1.6,-1.6)).rgb +
             texture2D(lights,coord+delta*vec2(-1.6,1.6)).rgb)*.07;
    if(hologram>.5) {
      halo=mix(halo,peak(halo)*tint,useTheme*.83);
      c+=(1.-c)*sqrt(halo)*.28;
    } else {
      c=develop(c,halo,coord);
    }
    gl_FragColor = vec4(c,1.);
  }
`;

export function createOptics(
  renderer: T.WebGLRenderer,
  radius: number,
  target: T.Vector3,
  accent: string,
  id: string,
) {
  // Check the actual MSAA sample counts. Some mobile implementations
  // expose float targets but cannot multisample RGBA16F.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const samples = Math.min(4, renderer.capabilities.maxSamples);
  const supportsHDR =
    !!gl.getExtension('EXT_color_buffer_float') &&
    !!gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.includes(samples);
  function buffer(w: number, h: number, hdr: boolean) {
    return new T.WebGLRenderTarget(w, h, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      colorSpace: hdr ? T.LinearSRGBColorSpace : T.SRGBColorSpace,
      samples,
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    });
  }
  let image = buffer(1, 1, false);
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const texel = { value: new T.Vector2(1, 1) };
  const source = { value: image.texture };
  const local = id === 'smart-city' || id === 'smart-park' || id === 'smart-energy' || id === 'ai-compute';
  let lastTap = -Infinity;
  const uniforms = {
    hit: { value: new T.Vector3() },
    hitUV: { value: new T.Vector2() },
    hitAge: { value: -1 },
    hitScale: { value: 0.03 },
    exposure: { value: id === 'smart-city' ? 1.74 : id === 'smart-park' ? 1.19 : 1 },
    outdoor: { value: id.startsWith('smart-') ? 1 : 0 },
    campus: { value: id === 'smart-park' ? 1 : 0 },
    source,
    texel,
    lights: { value: light.texture },
    depthField: { value: image.depthTexture },
    unproject: { value: new T.Matrix4() },
    eyeToWorld: { value: new T.Matrix4() },
    phase: { value: 0.48 },
    extent: { value: radius },
    focus: { value: target },
    primary: { value: new T.Color(accent).convertLinearToSRGB() },
    secondary: { value: new T.Color(accent).convertLinearToSRGB() },
    base: { value: new T.Color() },
    useTheme: { value: 0 },
    hologram: { value: 1 },
    dispersion: { value: 3 },
    aperture: { value: 0 },
    focusDistance: { value: 1 },
  };
  const isolate = new T.ShaderMaterial({
    uniforms: { source, texel },
    vertexShader: screenVertex,
    fragmentShader: highlights,
    depthTest: false,
    depthWrite: false,
  });
  const resolve = new T.ShaderMaterial({
    uniforms,
    vertexShader: screenVertex,
    fragmentShader: composite,
    defines: local
      ? {
          LOCAL_INSPECTION: 1,
          [id === 'ai-compute'
            ? 'RACK_SCAN'
            : id === 'smart-energy'
              ? 'PIPE_SCAN'
              : id === 'smart-park'
                ? 'CAMPUS_SCAN'
                : 'CITY_SCAN']: 1,
        }
      : {},
    depthTest: false,
    depthWrite: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), isolate);
  quad.frustumCulled = false;
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Resolve one texel from the last visible depth buffer only on a tap. That
  // also works with instancing, shader-displaced meshes and orthographic views.
  // Reading the entire city geometry with a CPU raycast would stall the UI.
  const sample = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uv = { value: new T.Vector2() };
  const depthPixel = new T.ShaderMaterial({
    uniforms: { depthField: uniforms.depthField, sampleUV: uv },
    depthTest: false,
    depthWrite: false,
    vertexShader: screenVertex,
    fragmentShader: `
      uniform highp sampler2D depthField;
      uniform vec2 sampleUV;
      void main(){
        float depth=texture2D(depthField,sampleUV).r;
        if(depth>=.999999){gl_FragColor=vec4(0.);return;}
        float n=floor(depth*16777215.);
        gl_FragColor=vec4(floor(n/65536.),mod(floor(n/256.),256.),mod(n,256.),255.)/255.;
      }`,
  });
  const pixel = new Uint8Array(4);
  let hasFrame = false,
    orthographic = false;
  const selectedPoint = new T.Vector3(),
    projected = new T.Vector3();
  function atDepth(u: number, v: number, z: number) {
    return new T.Vector3(2 * u - 1, 2 * v - 1, 2 * z - 1)
      .applyMatrix4(uniforms.unproject.value)
      .applyMatrix4(uniforms.eyeToWorld.value);
  }
  return {
    pick(u: number, v: number) {
      if (!local || !hasFrame || !uniforms.hologram.value || u < 0 || v < 0 || u >= 1 || v >= 1) return;
      u = (Math.floor(u * image.width) + 0.5) / image.width;
      v = (Math.floor(v * image.height) + 0.5) / image.height;
      uv.value.set(u, v);
      quad.material = depthPixel;
      try {
        renderer.setRenderTarget(sample);
        renderer.render(quad, screen);
        renderer.readRenderTargetPixels(sample, 0, 0, 1, 1, pixel);
      } finally {
        renderer.setRenderTarget(null);
        quad.material = resolve;
      }
      if (!pixel[3]) return;
      const depth = (pixel[0] * 65536 + pixel[1] * 256 + pixel[2]) / 16777215;
      const point = atDepth(u, v, depth);
      // Reject the distant environment but keep the visible model below it.
      if (point.distanceTo(target) > radius * 1.45) return;
      return point;
    },
    tap(point: T.Vector3, time: number) {
      selectedPoint.copy(point);
      lastTap = time;
      uniforms.hit.value.copy(point).sub(target).divideScalar(radius);
      const pos = point.clone().applyMatrix4(uniforms.eyeToWorld.value.clone().invert());
      const scale = uniforms.unproject.value.elements[5] * (orthographic ? 1 : -pos.z);
      uniforms.hitScale.value = T.MathUtils.clamp((0.23 * scale) / radius, 0.003, 0.095);
    },
    clearTap() {
      lastTap = -Infinity;
    },
    setStyle(palette: ScenePalette | null, style: SceneStyle) {
      const hdr = supportsHDR && style === 'physical';
      if ((image.texture.type === T.HalfFloatType) !== hdr) {
        const previous = image;
        image = buffer(previous.width, previous.height, hdr);
        source.value = image.texture;
        uniforms.depthField.value = image.depthTexture;
        previous.dispose();
      }
      uniforms.useTheme.value = palette ? 1 : 0;
      uniforms.hologram.value = style === 'hologram' ? 1 : 0;
      uniforms.primary.value.set(palette?.primaryColor ?? accent).convertLinearToSRGB();
      uniforms.secondary.value.set(palette?.secondaryColor ?? accent).convertLinearToSRGB();
      uniforms.base.value.set(palette?.backgroundColor ?? '#041020').convertLinearToSRGB();
    },
    resize(w: number, h: number) {
      hasFrame = false;
      image.setSize(w, h);
      light.setSize(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3)));
      texel.value.set(1 / w, 1 / h);
      uniforms.dispersion.value = T.MathUtils.clamp(h * 0.0055, 2.8, 7.2);
    },
    render(scene: T.Scene, camera: T.Camera, time: number, distance = radius) {
      renderer.setRenderTarget(image);
      renderer.render(scene, camera);
      // In the hall the focus plane follows the visible rack, in world metres.
      // In the yard the pivot is the point selected by the orbit controller.
      const hall = id === 'ai-compute' && camera instanceof T.PerspectiveCamera;
      const iris = hall
        ? T.MathUtils.smoothstep(camera.projectionMatrix.elements[5], 2.6, 6.1)
        : id === 'smart-energy'
          ? 1 - T.MathUtils.smoothstep(distance, 5, 14)
          : 0;
      uniforms.aperture.value = uniforms.hologram.value ? 0 : (iris * 3.15) / (1080 * texel.value.y);
      if (hall) {
        const side = -camera.matrixWorld.elements[8];
        const rack = (Math.sign(side) * 1.05 - camera.position.x) / (side || 0.00001);
        uniforms.focusDistance.value = Math.abs(side) < 0.074 ? 12 : Math.max(0.22, rack);
      } else uniforms.focusDistance.value = distance;
      uniforms.unproject.value.copy(camera.projectionMatrixInverse);
      uniforms.eyeToWorld.value.copy(camera.matrixWorld);
      hasFrame = !!uniforms.hologram.value;
      orthographic = camera instanceof T.OrthographicCamera;
      if (time - lastTap < 1.3) {
        projected.copy(selectedPoint).project(camera);
        uniforms.hitUV.value.set(0.5 + 0.5 * projected.x, 0.5 + 0.5 * projected.y);
      }
      uniforms.hitAge.value = time - lastTap < 1.3 ? time - lastTap : -1;
      uniforms.phase.value = 0.083 + time * 0.179;
      renderer.setRenderTarget(light);
      quad.material = isolate;
      renderer.render(quad, screen);
      renderer.setRenderTarget(null);
      quad.material = resolve;
      renderer.render(quad, screen);
    },
    dispose() {
      image.dispose();
      light.dispose();
      sample.dispose();
      depthPixel.dispose();
      isolate.dispose();
      resolve.dispose();
      quad.geometry.dispose();
    },
  };
}
