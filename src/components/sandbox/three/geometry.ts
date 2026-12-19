import * as T from 'three';
import type { XYZ } from './model';

// Accumulate panels and light strips before uploading. One draw for each material.
export class Panels {
  private items: { transform: T.Matrix4; color: T.Color }[] = [];
  box(center: XYZ, size: XYZ, color: number, rotationY = 0, parent?: T.Matrix4) {
    const transform = new T.Matrix4().makeRotationY(rotationY);
    transform.scale(new T.Vector3(...size)).setPosition(...center);
    if (parent) transform.premultiply(parent);
    this.items.push({ transform, color: new T.Color(color) });
  }
  addTo(root: T.Group, lit = true) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      lit ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial(),
      this.items.length,
    );
    this.items.forEach(({ transform, color }, i) => {
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, color);
    });
    root.add(mesh);
    return mesh;
  }
}

export function segments(root: T.Group, coordinates: number[], color: number, opacity: number) {
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(coordinates, 3));
  root.add(
    new T.LineSegments(shape, new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })),
  );
}

// A small additive light attached to a world position, depth-tested against the model.
export function lights(root: T.Group) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [i, a] of [
    [0, 1],
    [0.09, 0.72],
    [0.22, 0.36],
    [0.47, 0.11],
    [1, 0],
  ])
    gradient.addColorStop(i, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(canvas);
  return (color: number, size: number, opacity = 1) => {
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(size, size, 1);
    root.add(halo);
    return halo;
  };
}

export function signal(
  root: T.Group,
  path: T.Curve<T.Vector3>,
  color: number,
  width: number,
  glow: ReturnType<typeof lights>,
  opacity = 0.78,
) {
  const wire = new T.Mesh(
    new T.TubeGeometry(path, 72, width, 6, false),
    new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  const head = new T.Mesh(new T.SphereGeometry(width * 2.8, 10, 8), new T.MeshBasicMaterial({ color: 0xfff7ec }));
  const halo = glow(color, width * 34);
  wire.userData.signal = true;
  const wake = luminousTrail(root, path, width * 1.35, color);
  root.add(wire, head);
  return (t: number) => {
    path.getPointAt(t % 1, head.position);
    halo.position.copy(head.position);
    wake(t);
  };
}

// The core and the transparent wake have independent thicknesses. Parameterise
// along the curve so rotation and zoom do not change the packet's velocity.
export function luminousTrail(root: T.Group, curve: T.Curve<T.Vector3>, width: number, color: number) {
  const orbit = curve instanceof T.CatmullRomCurve3 && curve.points.length > 200;
  const tube = new T.TubeGeometry(curve, orbit ? 256 : 90, width * 2.1, 8);
  const uniforms = { pulse: { value: 0 }, dye: { value: new T.Color(color) } };
  const ribbon = new T.Mesh(
    tube,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    varying float t;
    varying vec3 n;
    void main(){
      t=uv.x;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    uniform float pulse;
    uniform vec3 dye;
    varying float t;
    varying vec3 n;
    void main(){
      float distanceToHead=fract(pulse-t);
      float lead=exp(-distanceToHead*24.);
      float trail=exp(-distanceToHead*10.);
      float packet=exp(-fract(pulse-t+.395)*62.);
      float core=pow(abs(normalize(n).z),6.);
      float specular=lead*core;
      vec3 hue=mix(dye,vec3(1.),min(1.,specular*1.2+packet*.36));
      gl_FragColor=vec4(hue,min(1.,(lead+.34*trail+packet*.42)*(.32+core*1.9)));
    }`,
    }),
  );
  ribbon.name = '光流 · 拖尾';
  ribbon.userData.runtimeOnly = true;
  ribbon.renderOrder = 4;
  root.add(ribbon);
  return (t: number) => {
    uniforms.pulse.value = t % 1;
  };
}
