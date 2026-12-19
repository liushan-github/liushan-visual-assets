import * as T from 'three';
import type { Model } from './model';
import type { ScenePalette, SceneStyle } from './optics';

// Physical beacons sit on the antenna or building, not on the HUD. A rotating
// pair of arcs and a tapered cylindrical return are depth-tested with the scene.
export function createTelemetry(root: T.Group, model: Model, id: string, extent: number, accent: string) {
  const uniforms = {
    clock: { value: 0 },
    primary: { value: new T.Color(accent) },
    secondary: { value: new T.Color(accent) },
  };
  const group = new T.Group();
  const globe = id === 'aerospace-ops';
  const satellite = id === 'cyber-sec' || globe;
  const radius = extent * (globe ? 0.022 : satellite ? 0.025 : id === 'smart-city' ? 0.015 : 0.019);
  const plane = new T.PlaneGeometry(radius * 2.6, radius * 2.6);
  const beam = new T.CylinderGeometry(radius * 0.73, radius * 0.42, radius * 2.6, 32, 1, true);
  const common = {
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  };
  const ring = new T.ShaderMaterial({
    ...common,
    side: T.DoubleSide,
    fragmentShader: `
      varying vec2 v;
      uniform vec3 primary,secondary;
      uniform float clock;
      float line(float x,float width){return 1.-smoothstep(width,width+max(fwidth(x),.002),abs(x));}
      void main(){
        vec2 p=(v-.5)*2.;
        float r=length(p);
        float a=atan(p.y,p.x)/6.283185+.5;
        float t=fract(clock*.44);
        float arcs=step(.19,fract(3.*a+clock*.63));
        float dash=smoothstep(.76,.94,cos(6.283185*(24.*a-clock*.5)));
        float center=line(r-.467,.014)*arcs+.46*line(r-.405,.002);
        float inner=line(r-.56,.036)*dash;
        float ripple=line(r-.20-.71*t,.007)*(1.-t);
        float fan=pow(fract(a-clock*.42),9.)*(1.-smoothstep(.39,.44,r));
        float alpha=.91*center+.65*inner+.83*ripple+.42*fan+.36*exp(-r*r*13.);
        gl_FragColor=vec4(mix(primary,secondary,min(r,.86)),alpha);
      }`,
  });
  const flare = new T.ShaderMaterial({
    ...common,
    fragmentShader: `
      varying vec2 v;
      uniform vec3 primary,secondary;
      uniform float clock;
      void main(){
        float bars=pow(max(0.,cos(6.283185*(v.x*7.+clock*.18))),12.);
        float edge=exp(-fract(clock*.82-v.y)*36.);
        float rise=pow(1.-v.y,2.);
        gl_FragColor=vec4(mix(primary,secondary,v.y),rise*(.17+.44*bars+.39*edge));
      }`,
  });
  for (const p of model.anchors) {
    const pivot = new T.Group();
    pivot.position.set(...p);
    if (globe) pivot.rotation.x = Math.PI / 2;
    const disk = new T.Mesh(plane, ring);
    disk.rotation.x = -Math.PI / 2;
    disk.renderOrder = 4;
    const plume = new T.Mesh(beam, flare);
    plume.position.y = radius * 1.3;
    pivot.add(disk, plume);
    group.add(pivot);
  }
  root.add(group);
  // All flows use the same palette, including the satellites and network arcs
  // inside the models. Keep their original independent colours for reset.
  const channels: { ink: T.Color; original: T.Color; opacity: number; material: T.Material }[] = [];
  const wakes: T.Mesh[] = [];
  function collect(node: T.Object3D) {
    if (node instanceof T.Mesh && node.material instanceof T.ShaderMaterial && node.material.uniforms.pulse) {
      const ink = node.material.uniforms.dye.value;
      channels.push({ ink, original: ink.clone(), opacity: 1, material: node.material });
      wakes.push(node);
    } else if (
      (node instanceof T.Sprite && !node.userData.sunlight) ||
      (node instanceof T.Mesh && node.userData.signal)
    ) {
      const mat = node.material;
      channels.push({ ink: mat.color, original: mat.color.clone(), opacity: mat.opacity, material: mat });
    }
  }
  root.traverse(collect);
  model.root.traverse(collect);
  return {
    update(t: number) {
      uniforms.clock.value = t;
    },
    setStyle(palette: ScenePalette | null, style: SceneStyle) {
      const holo = style === 'hologram';
      uniforms.primary.value.set(palette?.primaryColor ?? accent);
      uniforms.secondary.value.set(palette?.secondaryColor ?? accent).lerp(new T.Color(0xffffff), 0.24);
      group.visible = holo;
      for (const wake of wakes) wake.visible = holo;
      channels.forEach(({ ink, original, material, opacity }, i) => {
        if (palette) ink.set(i % 3 === 1 ? palette.secondaryColor : palette.primaryColor);
        else ink.copy(original);
        material.opacity = opacity * (holo ? 1 : 0.77);
      });
    },
  };
}
