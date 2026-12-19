import * as T from 'three';
import type { ScenePalette } from './optics';

type Plot = { outline: [number, number][]; height: number };
// Each wall follows a real edge of the surveyed plot (including concave
// buildings). No projection through the skyline or across neighbouring parcels.
export function parkInspection(root: T.Group, plots: Plot[]) {
  const positions: number[] = [],
    corners: number[] = [],
    data: number[] = [],
    indices: number[] = [];
  const sites = plots.flatMap(({ outline, height }) => {
    const x = outline.reduce((v, p) => v + p[0], 0) / outline.length;
    const z = outline.reduce((v, p) => v + p[1], 0) / outline.length;
    if (Math.abs(x) > 700 || z < -660 || z > 750 || height < 2) return [];
    const start = positions.length / 3;
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const index = positions.length / 3;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const p = u ? b : a;
        const scale = 1 + 0.24 / Math.max(1, Math.hypot(p[0] - x, p[1] - z));
        positions.push(x + (p[0] - x) * scale, v * (height + 0.26), z + (p[1] - z) * scale);
        corners.push(u, v, width, height);
        data.push(Math.sin(x * 0.634 + z * 0.135) * 4.2, +(height >= 42 && z > -250 && Math.abs(x) < 370));
      }
      indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
    }
    return [{ x, z, outline, height, start, end: positions.length / 3 }];
  });
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('wall', new T.Float32BufferAttribute(corners, 4));
  geometry.setAttribute('timing', new T.Float32BufferAttribute(data, 2));
  const selected = new T.BufferAttribute(new Float32Array(positions.length / 3), 1);
  geometry.setAttribute('chosen', selected);
  const clock = { value: 0 },
    age = { value: -1 };
  const primary = { value: new T.Color() },
    secondary = { value: new T.Color() };
  const scan = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { clock, age, primary, secondary },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `
      attribute vec4 wall;
      attribute vec2 timing;
      attribute float chosen;
      varying vec4 face;
      varying vec3 state;
      void main(){
        face=wall;
        state=vec3(timing,chosen);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec4 face;
      varying vec3 state;
      uniform float clock,age;
      uniform vec3 primary,secondary;
      void main(){
        vec2 m=face.xy*face.zw;
        vec2 fw=max(vec2(.01),fwidth(m));
        float edge=1.-smoothstep(.08,.21+.72*fw.x,min(m.x,face.z-m.x));
        float roof=1.-smoothstep(.08,.24+.88*fw.y,face.w-m.y);
        float activeLevel=age>=0.?state.z:0.;
        float t=age-(1.-activeLevel)*.94;
        float activation=activeLevel*smoothstep(-.07,.09,t)*(1.-smoothstep(1.43,2.22,t));
        float scanTime=mod(clock+state.x,7.1)*.48-.13;
        float head=mix(scanTime,t*.95,min(1.,activation*4.));
        float d=face.w*(head-face.y);
        float lead=1.-smoothstep(.28,.69+fw.y,abs(d));
        float trail=exp(-max(0.,d)*.092)*smoothstep(-.34,.25,d);
        float storeys=abs(fract(m.y/3.7+.5)-.5)*3.7;
        float sill=1.-smoothstep(.11,.21+min(.77,fw.y),storeys);
        float glow=(lead*.64+trail*(.14+.32*sill+.33*edge))*(state.y*.55+activation);
        float lock=activation*(.068+.62*edge+.88*roof+.11*sill);
        vec3 tint=mix(primary,secondary,.21+.48*face.y);
        gl_FragColor=vec4(mix(tint,vec3(1.),.37*lead+.14*roof),min(.96,glow+lock));
      }`,
    }),
  );
  scan.material.forceSinglePass = true;
  scan.userData.inspection = true;
  scan.userData.runtimeOnly = true;
  scan.name = '楼宇巡检 · 分层采样';
  scan.renderOrder = 4;
  root.add(scan);
  const streets: { samples: T.Vector3[]; length: number; emit: (position: number) => void }[] = [];
  let chosenRoad: (typeof streets)[number] | undefined;
  let progress = 0;
  let started = -Infinity;
  function tap(point: T.Vector3, time: number) {
    started = time;
    selected.array.fill(0);
    chosenRoad = undefined;
    if (point.y < 6) {
      let closest = 14 * 14;
      for (const road of streets) {
        road.samples.forEach((sample, i) => {
          const d = sample.distanceToSquared(point);
          if (d < closest) {
            closest = d;
            chosenRoad = road;
            progress = i / (road.samples.length - 1);
          }
        });
      }
      if (chosenRoad) {
        selected.needsUpdate = true;
        return;
      }
    }
    // Resolve a wall edge or a roof hit against the parcel, not the nearest
    // centre: a wide podium can sit directly in front of a narrow tower.
    let nearest: (typeof sites)[number] | undefined;
    let best = 24 ** 2;
    for (const site of sites) {
      if (point.y > site.height + 5) continue;
      let inside = false,
        distance = Infinity;
      for (let i = 0; i < site.outline.length; i++) {
        const a = site.outline[i],
          b = site.outline[(i + 1) % site.outline.length];
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          x = point.x - a[0],
          z = point.z - a[1];
        const u = T.MathUtils.clamp((x * dx + z * dz) / Math.max(0.0001, dx * dx + dz * dz), 0, 1);
        distance = Math.min(distance, (x - u * dx) ** 2 + (z - u * dz) ** 2);
        if (a[1] > point.z !== b[1] > point.z && x < (dx * z) / dz) inside = !inside;
      }
      if (inside) distance = Math.min(distance, (point.y - site.height) ** 2);
      if (distance < best) {
        nearest = site;
        best = distance;
      }
    }
    if (nearest) {
      selected.array.fill(1, nearest.start, nearest.end);
      for (const s of sites) {
        if (s === nearest) continue;
        const dist = Math.hypot(s.x - nearest.x, s.z - nearest.z);
        if (dist < 72) selected.array.fill(0.52 - 0.003 * dist, s.start, s.end);
      }
    }
    selected.needsUpdate = true;
  }
  return {
    tap,
    registerRoad(path: T.CatmullRomCurve3, emit: (position: number) => void) {
      streets.push({ samples: path.getSpacedPoints(190), length: path.getLength(), emit });
    },
    setStyle(palette: ScenePalette | null) {
      primary.value.set(palette?.primaryColor ?? '#58ccff');
      secondary.value.set(palette?.secondaryColor ?? '#66ecff');
    },
    update(time: number) {
      if (chosenRoad && time - started < 1.65) {
        const head = progress + ((time - started) * 112) / chosenRoad.length;
        if (head < 1) chosenRoad.emit(head);
      }
      clock.value = time;
      age.value = time - started < 3.2 ? time - started : -1;
    },
    clear() {
      chosenRoad = undefined;
      started = -Infinity;
      age.value = -1;
    },
  };
}
