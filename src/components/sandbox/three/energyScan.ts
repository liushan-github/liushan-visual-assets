import * as T from 'three';
import type { ScenePalette } from './optics';

// Sample the actual elbow fillets, not chords through the walls. 's' is measured
// along each pipe, so two parallel return / supply flows keep constant velocity.
export function pipeInspection() {
  const profile: number[] = [],
    offset: number[] = [];
  const paths: { points: T.Vector3[]; start: number; end: number; length: number }[] = [];
  function add(points: T.Vector3[], radius: number, segments: number) {
    const start = profile.length / 4;
    let length = 0;
    const seed = paths.length;
    points.forEach((p, i) => {
      if (i) length += p.distanceTo(points[i - 1]);
      for (let j = 0; j < segments; j++) {
        profile.push(length, radius, seed % 2 ? 1 : -1, seed);
        offset.push(p.x, p.y, p.z);
      }
    });
    const end = profile.length / 4;
    // Reserve short fittings for a targeted inspection, not background motion.
    if (length < 6 || radius < 0.1) for (let j = start; j < end; j++) profile[j * 4 + 2] = 0;
    paths.push({ points, start, end, length });
  }
  const clock = { value: 0 },
    age = { value: -1 };
  const primary = { value: new T.Color() },
    secondary = { value: new T.Color() };
  let origin: number = -Infinity;
  let selection: T.BufferAttribute;
  function attach(root: T.Group, runs: T.BufferGeometry) {
    selection = new T.BufferAttribute(new Float32Array(profile.length / 2), 2);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', runs.getAttribute('position'));
    geo.setIndex(runs.index);
    geo.setAttribute('pipe', new T.Float32BufferAttribute(profile, 4));
    geo.setAttribute('axis', new T.Float32BufferAttribute(offset, 3));
    geo.setAttribute('selected', selection);
    const jacket = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { clock, age, primary, secondary },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        attribute vec3 axis;
        uniform float age;
        attribute vec4 pipe;
        attribute vec2 selected;
        varying vec4 route;
        varying vec2 response;
        varying vec3 normalEye;
        void main(){
          route=pipe;
          response=selected;
          vec3 dir=normalize(position-axis);
          normalEye=normalMatrix*dir;
          vec3 p=position+dir*(.054+.097*selected.y*(age>=0.?1.-smoothstep(1.25,2.75,age):0.));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
        fragmentShader: `
        varying vec4 route;
        varying vec2 response;
        varying vec3 normalEye;
        uniform vec3 primary,secondary;
        uniform float clock,age;
        void main(){
          float lane=route.z, s=route.x;
          float d=mod(clock*6.8-s*lane+floor(route.w/3.)*14.7,31.);
          float head=exp(-d*.92)+.48*exp(-abs(d-2.4)*4.);
          float light=abs(lane)*(.046+1.21*head+.24*exp(-d*.26));
          float burst=0.;
          if(age>=0. && response.y>0.){
            float travel=abs(s-response.x);
            float front=age*16.-travel;
            float plume=smoothstep(-1.,0.,front)*exp(-max(0.,front)*.28);
            float latch=smoothstep(-.7,.2,front);
            burst=(.92*latch+.69*plume+exp(-abs(front)*2.)+.6*exp(-abs(front-3.)*2.))
               *response.y*(1.-smoothstep(1.25,2.75,age));
          }
          float core=pow(abs(normalize(normalEye).z),3.);
          vec3 hue=mix(primary,secondary,lane>.5?.7:.18);
          vec3 color=mix(hue,vec3(1.),min(.84,core*(head+burst)*.7));
          gl_FragColor=vec4(color,min(1.,(light+burst)*(.46+.96*core)));
        }`,
      }),
    );
    jacket.name = '管网巡检 · 供回路';
    jacket.userData.runtimeOnly = true;
    jacket.renderOrder = 4;
    root.add(jacket);
  }

  const ab = new T.Vector3(),
    ap = new T.Vector3();
  function tap(point: T.Vector3, time: number) {
    origin = time;
    selection.array.fill(0);
    const nearest = paths
      .map((path) => {
        let distance = Infinity,
          s = 0,
          along = 0;
        for (let i = 1; i < path.points.length; i++) {
          const a = path.points[i - 1];
          ab.subVectors(path.points[i], a);
          const length = ab.length();
          if (!length) continue;
          ab.divideScalar(length);
          ap.subVectors(point, a);
          const x = T.MathUtils.clamp(ap.dot(ab), 0, length);
          const gap = ap.addScaledVector(ab, -x).length();
          if (gap < distance) {
            distance = gap;
            s = along + x;
          }
          along += length;
        }
        return { path, distance, s };
      })
      .sort((a, b) => a.distance - b.distance);
    // Light a single pipe and nearby branches, including the closest main
    // when the contact is on a valve, tank or building above the inlet.
    const branch = nearest.find(({ path, distance }) => path.length > 13 && distance < 10);
    const group = nearest
      .slice(0, 4)
      .filter(({ distance }) => distance <= Math.min(13, nearest[0].distance + 2.5));
    if (branch && !group.includes(branch)) group.push(branch);
    group.forEach(({ path, s }, i) => {
      for (let j = path.start; j < path.end; j++) selection.setXY(j, s, i === 0 ? 1 : 0.68);
    });
    selection.needsUpdate = true;
  }
  return {
    add,
    attach,
    tap,
    clear() {
      origin = -Infinity;
      age.value = -1;
    },
    setStyle(palette: ScenePalette | null) {
      primary.value.set(palette?.primaryColor ?? '#48f5ef');
      secondary.value.set(palette?.secondaryColor ?? '#49baff');
    },
    update(t: number) {
      clock.value = t;
      age.value = t - origin < 2.75 ? t - origin : -1;
    },
  };
}
