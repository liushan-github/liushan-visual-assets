import * as T from 'three';
import type { XYZ } from './model';
import type { ScenePalette, SceneStyle } from './optics';

interface Road {
  points: XYZ[];
  primary: boolean;
}
interface Node {
  x: number;
  z: number;
  road: number;
  links: number[];
  distance: number;
}
const span = 0.55;
const distance = (a: Node, b: Node) => Math.hypot(a.x - b.x, a.z - b.z);

// Share the surveyed centrelines with the roads. Subdivide them once so that
// pulses turn with the lanes and can branch only where two streets meet.
function streetGraph(roads: Road[]) {
  const vertices: number[] = [],
    lanes: number[] = [],
    indices: number[] = [];
  const grid = new Map<string, number[]>(),
    nodes: Node[] = [];
  function vertex(x: number, z: number, road: number) {
    const index = nodes.length;
    const links: number[] = [];
    const n = { x, z, road, links, distance: 1000 };
    nodes.push(n);
    const gx = Math.floor(x / span),
      gz = Math.floor(z / span);
    function link(i: number) {
      links.push(i);
      nodes[i].links.push(index);
    }
    if (index && nodes[index - 1].road === road) link(index - 1);
    for (let i = gx - 1; i <= gx + 1; i++)
      for (let j = gz - 1; j <= gz + 1; j++) {
        for (const other of grid.get(i + ',' + j) ?? []) {
          if (nodes[other].road !== road && distance(n, nodes[other]) < span * 0.83) link(other);
        }
      }
    const key = gx + ',' + gz;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key)!.push(index);
  }
  roads.forEach(({ points, primary }, road) => {
    let along = 0;
    const width = primary ? 0.305 : 0.18;
    for (let i = 1; i < points.length; i++) {
      const [x, , z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][2] - z;
      const length = Math.hypot(dx, dz);
      if (length === 0) continue;
      const steps = Math.ceil(length / span);
      for (let j = 0; j <= steps; j++) {
        const f = j / steps;
        const px = x + dx * f,
          pz = z + dz * f;
        vertex(px, pz, road);
        const k = vertices.length / 3;
        for (const side of [-1, 1]) {
          vertices.push(
            px + (side * width * dz) / length,
            primary ? 0.197 : 0.097,
            pz - (side * width * dx) / length,
          );
          lanes.push(side, along + length * f, road, +primary);
        }
        if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
      along += length;
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('lane', new T.Float32BufferAttribute(lanes, 4));
  const arrival = new T.BufferAttribute(new Float32Array(nodes.length * 2).fill(1000), 1);
  geometry.setAttribute('arrival', arrival);
  function trace(point: T.Vector3) {
    let closest = -1,
      gap = Infinity;
    nodes.forEach((node, i) => {
      node.distance = 1000;
      const d = (node.x - point.x) ** 2 + (node.z - point.z) ** 2;
      if (d < gap) {
        gap = d;
        closest = i;
      }
    });
    arrival.array.fill(1000);
    if (closest >= 0 && gap < 17 * 17) {
      nodes[closest].distance = 0;
      const queue = [closest];
      for (let i = 0; i < queue.length; i++) {
        const index = queue[i],
          node = nodes[index];
        arrival.setX(index * 2, node.distance);
        arrival.setX(index * 2 + 1, node.distance);
        if (node.distance > 38) continue;
        for (const neighbor of node.links) {
          const other = nodes[neighbor];
          const next = node.distance + distance(node, other);
          if (next + 0.0001 < other.distance) {
            other.distance = next;
            queue.push(neighbor);
          }
        }
      }
    }
    arrival.needsUpdate = true;
  }
  return { geometry, trace };
}

export function cityInspection(root: T.Group, roads: Road[], roofs: XYZ[][]) {
  const graph = streetGraph(roads);
  const uniforms = {
    clock: { value: 0 },
    age: { value: -1 },
    primary: { value: new T.Color() },
    secondary: { value: new T.Color() },
  };
  const network = new T.Mesh(
    graph.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 lane;
      attribute float arrival;
      varying vec4 route;
      varying float travel,district;
      void main(){
        route=lane; travel=arrival; district=1.-smoothstep(41.,72.,length(position.xz));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float clock, age;
      uniform vec3 primary,secondary;
      varying vec4 route;
      varying float travel,district;
      void main(){
        float seed=route.z*2.393;
        float speed=8.+2.6*sin(seed);
        float direction=mod(route.z,2.)<.5?1.:-1.;
        float x=mod(clock*speed-route.y*direction+seed*9.4,58.);
        float packets=exp(-x*.38)+.64*exp(-abs(x-3.)*3.)+.28*exp(-abs(x-4.9)*4.);
        float response=0.;
        if(age>=0.&&age<2.5){
          float d=age*19.-travel;
          response=(exp(-abs(d)*1.6)+.67*exp(-abs(d)*.27)*smoothstep(-1.,0.,d)
                     +.48*exp(-abs(d-4.)*1.35))*(1.-smoothstep(1.1,2.25,age));
        }
        float core=1.-smoothstep(.08,.46+min(fwidth(route.x)*.25,.27),abs(route.x));
        float alpha=(.125+packets*1.22)*route.w*district+response*1.3;
        float profile=.54*(1.-route.x*route.x)+core*.75;
        vec3 color=mix(primary,secondary,.38+.33*cos(seed));
        color=mix(color,vec3(1.),min(.85,(response+.56*packets)*core*.62));
        gl_FragColor=vec4(color,min(.96,profile*alpha));
      }`,
    }),
  );
  network.material.forceSinglePass = true;
  network.name = '道路流量与路口分流';
  network.renderOrder = 3;
  network.userData.runtimeOnly = true;

  // The frontmost roof is resolved from depth. Highlight its exact footprint
  // rather than drawing a fixed-size box around a screen coordinate.
  const corners = new T.BufferAttribute(new Float32Array(8 * 2 * 3), 3);
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', corners);
  const outline = new T.LineSegments(
    shape,
    new T.LineBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  outline.frustumCulled = false;
  outline.renderOrder = 5;
  outline.visible = false;
  outline.userData.runtimeOnly = true;
  outline.name = '选中楼宇轮廓';
  root.add(network, outline);
  let started = -Infinity;
  function clear() {
    started = -Infinity;
    uniforms.age.value = -1;
    outline.visible = false;
  }
  return {
    setStyle(palette: ScenePalette | null, mode: SceneStyle) {
      network.visible = mode === 'hologram';
      uniforms.primary.value.set(palette?.primaryColor ?? '#56deff');
      uniforms.secondary.value.set(palette?.secondaryColor ?? '#3388ff');
      outline.material.color.copy(uniforms.primary.value).lerp(new T.Color(0xffffff), 0.63);
      if (!network.visible) clear();
    },
    tap(point: T.Vector3, time: number) {
      started = time;
      graph.trace(point);
      outline.visible = false;
      if (point.y < 0.19) return;
      let best = Infinity,
        picked: XYZ[] | undefined;
      for (const roof of roofs) {
        const a = roof[0],
          b = roof[2],
          x = (a[0] + b[0]) * 0.5,
          z = (a[2] + b[2]) * 0.5;
        const d = (point.x - x) ** 2 + (point.z - z) ** 2;
        const radius2 = (a[0] - x) ** 2 + (a[2] - z) ** 2;
        if (d > radius2 * 1.2 || point.y > a[1] + 0.15 || d >= best) continue;
        best = d;
        picked = roof;
      }
      if (!picked) return;
      const cx = (picked[0][0] + picked[2][0]) * 0.5,
        cz = (picked[0][2] + picked[2][2]) * 0.5;
      for (let i = 0; i < 4; i++) {
        const [x, y, z] = picked[i],
          px = x + (x - cx) * 0.035,
          pz = z + (z - cz) * 0.035;
        corners.setXYZ(i * 4, px, y + 0.025, pz);
        corners.setXYZ(i * 4 + 2, px, y + 0.025, pz);
        corners.setXYZ(i * 4 + 3, px, 0.04, pz);
        corners.setXYZ(((i + 3) % 4) * 4 + 1, px, y + 0.025, pz);
      }
      corners.needsUpdate = true;
      outline.visible = true;
    },
    clear,
    update(time: number) {
      if (!network.visible) return;
      uniforms.clock.value = time;
      const age = time - started;
      uniforms.age.value = age < 2.5 ? age : -1;
      if (outline.visible) {
        outline.material.opacity = 0.97 * (1 - T.MathUtils.smoothstep(age, 0.6, 1.95));
        if (age > 1.95) outline.visible = false;
      }
    },
  };
}
