import * as T from 'three';
import { coastlines, coastSource } from './coast';
import { reliefMap, terrainCredit } from './terrain';
import { lights, segments, signal, Panels } from './geometry';
import type { Model, XYZ } from './model';

// Solve the camera projection backwards. Heights are independent of the XY artwork.
const tilt = Math.PI * 0.295;
const sin = Math.sin(tilt),
  cos = Math.cos(tilt);
const at = (x: number, y: number, h = 0): XYZ => [x - 320, h, (y - 160 + h * cos) / sin];

export function buildNetwork(): Model {
  const root = new T.Group();
  root.userData.coastline = coastSource;
  root.name = 'Network · continental relief';
  const glow = lights(root);
  root.userData.terrain = terrainCredit;
  const relief = reliefMap();
  root.add(relief.root);
  const digital = new T.Group();
  root.add(digital);
  const grid: number[] = [];
  for (let i = -22; i <= 22; i++) {
    const x = i * 40;
    grid.push(...at(-520, 36 * i, -13), ...at(1160, 36 * i, -13));
    const meridian = (t: number) => at(320 + x * (1 - 0.35 * t * (1 - t)), 320 * t, -13);
    for (let j = 0; j < 40; j++) grid.push(...meridian(j / 40), ...meridian((j + 1) / 40));
    grid.push(...at(320 + x, -520, -13), ...meridian(0), ...meridian(1), ...at(320 + x, 840, -13));
  }
  segments(digital, grid, 0xed738f, 0.08);
  const guides: number[] = [];
  for (let x = -12; x <= 12; x++)
    for (let y = -6; y <= 6; y++) {
      const u = 320 + x * 40,
        v = 144 + y * 36;
      guides.push(...at(u - 1.4, v, -12), ...at(u + 1.4, v, -12), ...at(u, v - 1.4, -12), ...at(u, v + 1.4, -12));
    }
  segments(digital, guides, 0xffc4cc, 0.23);
  const { outline, rings } = coastlines(false);
  const continents = rings.map(
    (ring) => new T.Shape(ring.map(([x, y]) => new T.Vector2(x - 320, (160 - y) / sin))),
  );
  const sides = new T.MeshLambertMaterial({ color: 0x642345, emissive: 0x1f0816 });
  const top = new T.MeshBasicMaterial({ color: 0x351626 });
  const plate = new T.Mesh(
    new T.ExtrudeGeometry(continents, {
      depth: 6,
      bevelEnabled: false,
    }),
    [top, sides],
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = -6;
  digital.add(plate);
  const edges: number[] = [];
  for (const path of continents) {
    const contour = path.getPoints();
    contour.forEach((p, i) => {
      const q = contour[(i + 1) % contour.length];
      for (const h of [0.21, -5.95]) edges.push(p.x, h, -p.y, q.x, h, -q.y);
    });
  }
  segments(digital, edges, 0xff849e, 0.61);
  const mask = document.createElement('canvas').getContext('2d')!;
  const dots: XYZ[] = [];
  // Intersect one dot matrix with the coast mask. This also preserves islands
  // and narrow inlets when the map is magnified.
  mask.canvas.width = 1280;
  mask.canvas.height = 640;
  mask.scale(2, 2);
  mask.fill(outline, 'evenodd');
  const alpha = mask.getImageData(0, 0, 1280, 640).data;
  for (let x = 2.5; x < 640; x += 5)
    for (let y = 2.5; y < 320; y += 5) {
      if (alpha[4 * (y * 2 * 1280 + x * 2) + 3] > 160) dots.push([x - 320, 0.25, (y - 160) / sin]);
    }
  const pixels = new T.InstancedMesh(
    new T.CylinderGeometry(1.3, 1.44, 0.55, 12),
    new T.MeshBasicMaterial(),
    dots.length,
  );
  dots.forEach(([x, y, z], i) => {
    pixels.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z));
    pixels.setColorAt(
      i,
      new T.Color(0x9e435a).lerp(
        new T.Color(0xf4828f),
        0.38 + 0.28 * Math.cos(x * 0.035 + z * 0.02) + 0.18 * Math.cos(z * 0.043),
      ),
    );
  });
  digital.add(pixels);

  const nodes = [
    [147, 134],
    [314, 112],
    [461, 170],
    [540, 217],
    [337, 206],
    [205, 207],
    [503, 112],
    [109, 91],
    [398, 92],
    [352, 149],
    [195, 92],
  ];
  const positions = nodes.map(([x, y], i) => at(x, y, i < 3 ? 8 : 4));
  const beacons: T.Mesh[] = [];
  const details = new Panels();
  const pads = new T.MeshPhongMaterial({ color: 0x5f1d3d, emissive: 0x35101f, specular: 0xff7792, shininess: 34 });
  const struts: number[] = [];
  const base = new T.MeshBasicMaterial({ color: 0xff708d });
  const point = new T.MeshBasicMaterial({ color: 0xfff2d6 });
  const core = new T.SphereGeometry(3.6, 16, 12);
  const ring = new T.TorusGeometry(8.5, 0.49, 8, 56);
  positions.forEach((p, i) => {
    const pivot = new T.Group();
    pivot.position.set(...p);
    const marker = new T.Mesh(core, point);
    const orbit = new T.Mesh(ring, base);
    orbit.rotation.x = Math.PI / 2;
    pivot.add(marker, orbit);
    beacons.push(orbit);
    if (i < 3) {
      const pad = new T.Mesh(new T.CylinderGeometry(6, 10, 8, 40), pads);
      const bezel = new T.Mesh(new T.CylinderGeometry(6.3, 6.5, 0.75, 40), base);
      const collar = new T.Mesh(new T.TorusGeometry(4.75, 0.32, 8, 48), base);
      collar.rotation.x = Math.PI / 2;
      bezel.position.y = -1.8;
      pivot.add(collar, bezel);
      const [x, y, z] = p;
      for (let j = 0; j < 36; j++) {
        const a = (j * Math.PI) / 18;
        const dx = Math.sin(a),
          dz = Math.cos(a);
        details.box(
          [x + dx * 12, y - 6, z + dz * 12],
          [0.5, 0.52, j % 3 === 0 ? 2.6 : 1.2],
          j % 3 ? 0xc75d75 : 0xffd8a8,
          a,
        );
        if (j % 3 === 0) struts.push(x + dx * 6, y, z + dz * 6, x + dx * 10, y - 8, z + dz * 10);
      }
      pad.position.y = -4;
      const band = orbit.clone();
      band.position.y = -6;
      band.scale.setScalar(1.6);
      pivot.add(pad, band);
    }
    glow(i < 3 ? 0xff4069 : 0xff955d, i < 3 ? 43 : 28).position.copy(pivot.position);
    root.add(pivot);
  });
  segments(root, struts, 0xff94a5, 0.52);
  details.addTo(root, false);
  const links = [
    [0, 1, 210, 33],
    [1, 2, 407, 36],
    [2, 0, 290, -22],
    [2, 3, 532, 133],
    [1, 4, 361, 141],
    [0, 5, 221, 120],
  ];
  const streams = links.map(([a, b, x, y], i) => {
    const height = ((nodes[a][1] + nodes[b][1]) / 2 - y) / cos + 6;
    const arc = new T.QuadraticBezierCurve3(
      new T.Vector3(...positions[a]),
      new T.Vector3(...at(x, y, height)),
      new T.Vector3(...positions[b]),
    );
    return signal(root, arc, i % 2 ? 0xffb66e : 0xff7799, 0.58, glow, 0.59);
  });
  const schematic = root.children.filter((o) => o !== relief.root);
  return {
    physicalView: relief.view,
    root,
    anchors: positions.slice(0, 3),
    background: '#090b1c',
    fog: { color: '#0e091a', near: 936, far: 1330 },
    camera: { eye: [0, 840 * sin, 840 * cos], target: [0, 0, 0], fov: 35, aspect: 2, orthographicHeight: 320 },
    setStyle(palette, style, invalidate) {
      const physical = style === 'physical';
      const dye = palette?.primaryColor ?? '#ff708d';
      for (const child of schematic) child.visible = !physical;
      relief.set(physical, dye, invalidate);
      pads.color.set(physical ? 0x2a3447 : 0x5f1d3d);
      pads.emissive.set(physical ? 0x05090c : 0x35101f);
      base.color.set(dye);
      point.color.set(0xfff2d6).lerp(base.color, 0.22);
    },
    update(t) {
      if (relief.root.visible) {
        relief.update(t);
        return;
      }
      streams.forEach((move, i) => move(t * (0.18 + i * 0.012) + i * 0.43));
      beacons.forEach((band, i) => band.scale.setScalar(1.12 + 0.14 * Math.sin(t * 2.6 + i)));
    },
  };
}
