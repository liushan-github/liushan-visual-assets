import { buildServerHall, serverCamera } from './hall';
import { electronics } from './electronics';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Panels, segments, lights, luminousTrail } from './geometry';
import type { Model, XYZ } from './model';

// Inverse of the reference's 2:1 isometric projection onto the board.
function board(x: number, y: number): XYZ {
  return [(x - 320 + 2 * (y - 160)) / Math.SQRT2, 0, (2 * (y - 160) - x + 320) / Math.SQRT2];
}

function lettering(root: T.Group, center: XYZ, h: number) {
  const outline = new T.Shape();
  outline.moveTo(-21, -22);
  for (const [x, y] of [
    [-10, 22],
    [-5, 22],
    [6, -22],
    [1, -22],
    [-1, -12],
    [-14, -12],
    [-16, -22],
  ])
    outline.lineTo(x, y);
  const hole = new T.Path();
  hole.moveTo(-7.5, 13);
  hole.lineTo(-12.6, -6);
  hole.lineTo(-2.4, -6);
  outline.holes.push(hole);
  const stem = new T.Shape();
  stem.moveTo(12, -22);
  stem.lineTo(12, 22);
  stem.lineTo(16.5, 22);
  stem.lineTo(16.5, -22);
  const glyphs = new T.Mesh(
    new T.ExtrudeGeometry([outline, stem], {
      depth: 2,
      bevelSize: 0.15,
      bevelThickness: 0.4,
      bevelSegments: 1,
    }),
    new T.MeshBasicMaterial({ color: 0xf6faff }),
  );
  glyphs.rotation.set(-Math.PI / 2, Math.PI / 4, 0, 'YXZ');
  glyphs.position.set(center[0], h, center[2]);
  root.add(glyphs);
}

export function buildCompute(): Model {
  const root = new T.Group();
  root.name = 'Compute · interposer and eight racks';
  const hardware = new Panels();
  const led = new Panels();
  const glow = lights(root);
  // Fasteners, socket LEDs and round service fittings share two batches.
  const bosses: { transform: T.Matrix4; color: number }[] = [];
  const sockets: { transform: T.Matrix4; color: number }[] = [];
  const wires: T.BufferGeometry[] = [];
  function boss(frame: T.Matrix4, p: XYZ, radius: number, length: number, color: number, light = false) {
    const matrix = new T.Matrix4()
      .makeRotationX(Math.PI / 2)
      .scale(new T.Vector3(radius, length, radius))
      .setPosition(...p)
      .premultiply(frame);
    (light ? sockets : bosses).push({ transform: matrix, color });
  }
  function patch(frame: T.Matrix4, points: XYZ[], radius: number, tint: number) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p).applyMatrix4(frame)));
    const tube = new T.TubeGeometry(path, points.length * 3, radius, 8, false);
    const color = new T.Color(tint);
    const rgb = new Float32Array(tube.attributes.position.count * 3);
    const normal = new T.Vector3();
    for (let i = 0; i < tube.attributes.position.count; i++) {
      normal.fromBufferAttribute(tube.attributes.normal, i);
      const gleam =
        0.38 + 0.57 * Math.max(0, normal.y) + 0.32 * Math.pow(Math.abs(normal.x * 0.54 + normal.z * 0.84), 8);
      rgb.set([color.r * gleam, color.g * gleam, color.b * gleam], i * 3);
    }
    tube.setAttribute('color', new T.BufferAttribute(rgb, 3));
    wires.push(tube);
  }
  function fittings() {
    for (const group of [bosses, sockets]) {
      const lit = group === sockets;
      const mesh = new T.InstancedMesh(
        new T.CylinderGeometry(1, 1, 1, lit ? 14 : 8),
        lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
        group.length,
      );
      mesh.name = lit ? 'Cabinet status lights' : 'Retaining screws and ferrules';
      group.forEach(({ transform, color }, i) => {
        mesh.setMatrixAt(i, transform);
        mesh.setColorAt(i, new T.Color(color));
      });
      root.add(mesh);
    }
    const harness = new T.Mesh(mergeGeometries(wires), new T.MeshBasicMaterial({ vertexColors: true }));
    harness.name = 'Fibre and power harnesses';
    root.add(harness);
    wires.forEach((g) => g.dispose());
  }
  const grid: number[] = [];
  const pitch = 32 * Math.SQRT2;
  for (let i = -20; i <= 20; i++) {
    grid.push(i * pitch, -5, -800, i * pitch, -5, 800, -800, -5, i * pitch, 800, -5, i * pitch);
  }
  segments(root, grid, 0x8bbfff, 0.34);
  // Bake the diffuse sheen into the lids. A billboard through the centre
  // would clip against the surface and leave a hard seam at low angles.
  function finish(corners: number[], highlight: number, amount: number) {
    const lid = new T.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2);
    const tint = corners.map((c) => new T.Color(c));
    const light = new T.Color(highlight);
    const color: number[] = [];
    const { position } = lid.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) + 0.5,
        z = position.getZ(i) + 0.5;
      const a = tint[0].clone().lerp(tint[1], x);
      const b = tint[2].clone().lerp(tint[3], x);
      const f = amount * Math.exp(-13 * ((x - 0.5) ** 2 + (z - 0.5) ** 2));
      color.push(...a.lerp(b, z).lerp(light, f).toArray());
    }
    lid.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    return lid;
  }
  const lid = finish([0x38bdf8, 0x3985ca, 0x3985ca, 0x333180], 0x5ebbef, 0.34);
  const coating = new T.MeshBasicMaterial({ vertexColors: true });
  const covers = new T.InstancedMesh(lid, coating, 13);
  covers.name = 'Rack and processor lids';
  root.add(covers);
  let coverIndex = 0;
  function cover(x: number, y: number, z: number, size: number) {
    covers.setMatrixAt(coverIndex++, new T.Matrix4().makeScale(size, 1, size).setPosition(x, y, z));
  }
  const [bx, , bz] = board(320, 178);
  const edge = 276 / Math.SQRT2;
  hardware.box([bx, -3, bz], [edge * 2, 4, edge * 2], 0x121638);
  const perimeter = new T.LineLoop(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(bx - edge, -0.75, bz - edge),
      new T.Vector3(bx + edge, -0.75, bz - edge),
      new T.Vector3(bx + edge, -0.75, bz + edge),
      new T.Vector3(bx - edge, -0.75, bz + edge),
      new T.Vector3(bx - edge, -0.75, bz - edge),
    ]),
    new T.LineDashedMaterial({ color: 0xc09bff, dashSize: 7, gapSize: 5 }),
  ).computeLineDistances();
  root.add(perimeter);
  const chip = board(320, 200);
  const [cx, , cz] = chip;
  const anchors: XYZ[] = [];
  const addresses: T.Vector3[] = [];
  const runners: ((t: number) => void)[] = [];
  const racks = [
    [229, 67],
    [151, 104],
    [187, 168],
    [256, 211],
  ];
  const boardTint = 0x121638;
  // Soft occlusion falls away from each equipment foot. Use coloured faces
  // instead of transparent decals so the shading survives a GLB round-trip.
  const shadePos: number[] = [],
    shadeRGB: number[] = [];
  function contact(x: number, z: number, radius: number, spread: number) {
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ];
    const rings = [radius - 3, radius + 1, radius + spread];
    const colors = [0x020315, 0x070925, boardTint].map((c) => new T.Color(c));
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        for (const [index, ring] of [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i, j],
          [i + 1, j + 1],
          [i + 1, j],
        ]) {
          const [dx, dz] = corners[index % 4];
          shadePos.push(
            T.MathUtils.clamp(x + dx * rings[ring], bx - edge + 1, bx + edge - 1),
            -0.9,
            T.MathUtils.clamp(z + dz * rings[ring], bz - edge + 1, bz + edge - 1),
          );
          shadeRGB.push(...colors[ring].toArray());
        }
      }
    }
  }
  // Controlled diagonal bends preserve trace spacing at the board connectors.
  function traces(path: T.Vector3[]) {
    const offsets = path.map((p, i) => {
      const normal = (a: T.Vector3, b: T.Vector3) => new T.Vector3(a.z - b.z, 0, b.x - a.x).normalize();
      const input = normal(path[i - 1] || p, p);
      const output = normal(p, path[i + 1] || p);
      return input
        .clone()
        .add(output)
        .multiplyScalar(1 / (1 + input.dot(output)));
    });
    for (const [lane, width, tint] of [
      [-7.35, 0.42, 0x363876],
      [-5.45, 0.74, 0x7466bd],
      [-3.56, 0.34, 0x2c76a1],
      [0, 1.16, 0x58dfff],
      [3.56, 0.34, 0x2c76a1],
      [5.45, 0.74, 0x7466bd],
      [7.35, 0.42, 0x363876],
    ]) {
      const shifted = path.map((p, i) => p.clone().addScaledVector(offsets[i], lane));
      for (let j = 1; j < shifted.length; j++) {
        const a = shifted[j - 1],
          b = shifted[j],
          mid = a.clone().lerp(b, 0.5);
        const heading = Math.atan2(b.x - a.x, b.z - a.z);
        led.box([mid.x, -0.72, mid.z], [width, 0.56, a.distanceTo(b) + 0.12], tint, heading);
      }
    }
  }
  // Each pair of racks terminates on one face of the processor. The two
  // banks mirror across X=Z, including their plug orientation and pin order.
  function route(x: number, z: number, side: number, index: number) {
    const [u, v] = side < 0 ? [x, z] : [z, x];
    const layout = [
      [
        [u, v],
        [cx - 59, v],
      ],
      [
        [u, v],
        [-78, v],
        [-54, v - 24],
        [cx - 59, v - 24],
      ],
      [
        [u, v],
        [u, 156],
        [u + 19, 137],
        [u + 19, cz + 59],
      ],
      [
        [u, v],
        [u, 172],
        [u - 13, 159],
        [u - 13, cz + 59],
      ],
    ][index];
    const path = layout.map(([a, b]) => (side < 0 ? new T.Vector3(a, 0.18, b) : new T.Vector3(b, 0.18, a)));
    traces(path);
    const approach = path[path.length - 2]
      .clone()
      .sub(path[path.length - 1])
      .normalize();
    const port = path[path.length - 1].clone().addScaledVector(approach, 12);
    const face = new T.Matrix4()
      .makeRotationY(Math.atan2(approach.x, approach.z))
      .setPosition(port.x, 0, port.z);
    hardware.box([0, 0.89, 0], [20, 3.6, 7.7], 0x211b59, 0, face);
    hardware.box([0, 2.86, -0.94], [18.6, 0.43, 3.9], 0x535191, 0, face);
    for (let k = -4; k <= 4; k++) {
      hardware.box([k * 1.96, 1.22, 3.94], [1.03, 1.51, 0.42], 0x958bd3, 0, face);
      led.box([k * 1.96, 2.81, 2.55], [0.96, 0.37, 2.3], k === 0 ? 0x9ce9ff : 0x6d78bc, 0, face);
    }
    for (const sign of [-1, 1]) {
      const end = path.length > 2 ? path[path.length - 2] : path[0].clone().lerp(path[1], 0.53);
      const via = new T.Matrix4()
        .makeTranslation(end.x + approach.z * sign * 9.4, -0.53, end.z + approach.x * sign * 9.4)
        .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2));
      boss(via, [0, 0, 0], 1.18, 0.93, 0x6570b1);
      boss(via, [0, 0, 0.51], 0.63, 0.16, 0x0b1848);
    }
    const signal = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < path.length; i++) signal.add(new T.LineCurve3(path[i - 1], path[i]));
    const run = glow(0x5dfaff, 23);
    const trail = luminousTrail(root, signal, 0.96, 0x67faff);
    const address = addresses.push(path[0]) - 1;
    runners.push((t) => {
      const request = surface.packet(address);
      const progress = request ?? (t * 0.28 + index * 0.31) % 1;
      run.scale.setScalar(request === undefined ? 23 : 36);
      run.position.copy(signal.getPoint(progress));
      trail(progress);
    });
  }
  // The DC bus follows the outer apron. Keep the footprint clear around
  // the front two cabinets, which sit directly over the board rim.
  function bus(points: [number, number][]) {
    for (let i = 1; i < points.length; i++) {
      const [x0, z0] = points[i - 1],
        [x1, z1] = points[i];
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      const heading = Math.atan2(x1 - x0, z1 - z0);
      const length = Math.hypot(x1 - x0, z1 - z0);
      led.box([x, -0.72, z], [1.03, 0.56, length + 0.37], 0x383878, heading);
      led.box([x, -0.4, z], [0.32, 0.14, length + 0.12], 0x6663b4, heading);
    }
  }
  function viaPad(x: number, z: number) {
    const pad = new T.Matrix4()
      .makeTranslation(x, -0.38, z)
      .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2));
    boss(pad, [0, 0, 0], 2.87, 1.14, 0x6563af);
    boss(pad, [0, 0, 0.61], 1.62, 0.22, 0x24244d);
    boss(pad, [0, 0, 0.81], 0.66, 0.22, 0x92a4dd);
  }
  for (const mirror of [false, true]) {
    for (const lane of [0, 3.4]) {
      const track: [number, number][] = [
        [-150 + lane, -126],
        [-150 + lane, 125],
        [-132 + lane, 143],
        [-87, 143],
        [-51, 179],
        [-27, 179],
      ];
      const tail: [number, number][] = [
        [22, 185 - lane],
        [59, 185 - lane],
        [69 + lane, 195],
        [90, 195],
      ];
      bus(mirror ? track.map(([x, z]) => [z, x]) : track);
      bus(mirror ? tail.map(([x, z]) => [z, x]) : tail);
    }
    for (const p of [
      [-148, 124],
      [-106, 143],
      [-51, 179],
      [59, 184],
    ]) {
      const [u, v] = p;
      viaPad(mirror ? v : u, mirror ? u : v);
    }
  }
  // Board registration holes and corner mounting plates.
  const flat = new T.Matrix4().makeRotationX(-Math.PI / 2);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = bx + i * (edge - 14.5),
        z = bz + j * (edge - 14.5);
      const plate = flat.clone().setPosition(x, -0.49, z);
      boss(plate, [0, 0, 0], 6.1, 0.94, 0x292958);
      boss(plate, [0, 0, 0.58], 4.21, 0.52, 0x6868af);
      boss(plate, [0, 0, 0.88], 2.42, 0.21, 0x0b1237);
      for (const delta of [0, 3.2]) {
        const u = x + i * (7.8 - delta),
          v = z + j * (7.8 - delta);
        bus([
          [u, z - j * 21],
          [u, z - j * 2.25],
          [x - i * 2.25, v],
          [x - i * 21, v],
        ]);
      }
    }
  function serviceFace(frame: T.Matrix4) {
    hardware.box([0, top / 2, 26.12], [44, top - 7, 0.63], 0x0b1033, 0, frame);
    for (const sign of [-1, 1]) {
      hardware.box([sign * 19, top / 2, 26.92], [3.4, top - 9, 1.02], 0x35336e, 0, frame);
      for (let j = 0; j < 6; j++) {
        const y = top - 8 - j * 9.25;
        hardware.box([sign * 18.95, y, 27.54], [2.2, 3.46, 0.5], 0x080d23, 0, frame);
        hardware.box([sign * 18.95, y, 28.01], [1.6, 2.38, 0.52], 0x544997, 0, frame);
        hardware.box([sign * 13.83, y, 26.96], [4.52, 3.51, 0.87], 0x474982, 0, frame);
        led.box([sign * 13.83, y + 0.76, 27.52], [3.4, 0.47, 0.37], j % 3 ? 0x57ceee : 0x5485c2, 0, frame);
        if (j % 2 === 0) {
          patch(
            frame,
            [
              [sign * 19, y, 27.93],
              [sign * 19, y, 30.81],
              [sign * 15.5, y - 2, 31.15],
              [sign * 13.83, y - 1, 29.4],
              [sign * 13.83, y - 1, 27.39],
            ],
            0.48,
            sign > 0 ? 0x7566d8 : 0x3cbde6,
          );
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const y = top - 12.2 - i * 18.5;
      hardware.box([0, y, 26.68], [21, 15.73, 0.56], 0x1c2355, 0, frame);
      for (let row = -4; row <= 4; row++)
        hardware.box([0, y + row * 1.54, 27.17], [19.4, 0.68, 0.55], 0x414883, 0, frame);
      for (const sign of [-1, 1])
        hardware.box([sign * 6.45, y, 27.5], [0.65, 14.1, 0.36], 0x22255a, 0, frame);
    }
  }
  function connectorFace(frame: T.Matrix4, side: number, drive: boolean) {
    for (let i = 0; i < 6; i++) {
      const y = top - 8 - i * 9.25;
      hardware.box([0, y, 26.29], [44, 7.24, 1.27], 0x0d0f34, 0, frame);
      hardware.box([0, y + 3.42, 26.99], [43.3, 0.27, 0.31], 0x474477, 0, frame);
      for (const s of [-1, 1]) {
        hardware.box([s * 20.44, y, 27.02], [1.84, 5.79, 0.58], 0x303363, 0, frame);
        boss(frame, [s * 20.44, y + 0.9, 27.34], 0.56, 0.25, 0xa0a9e2);
        hardware.box([s * 20.44, y + 0.9, 27.49], [0.68, 0.16, 0.08], 0x11163e, 0, frame);
      }
      if (drive) {
        // Luminous insert above the recessed latch and perforated intake.
        hardware.box([6 * side, y + 0.52, 27.12], [24.34, 3.52, 0.63], 0x2e2d65, 0, frame);
        led.box([6 * side, y + 0.56, 27.47], [22.83, 1.91, 0.28], i % 2 ? 0xba97ff : 0xe3abff, 0, frame);
        for (let k = 0; k < 2; k++) {
          hardware.box([6 * side, y - 1.51 - k * 0.8, 27.13], [23.65, 0.26, 0.21], 0x424173, 0, frame);
        }
        hardware.box([-9.5 * side, y, 27.34], [1.35, 4.51, 0.65], 0x555188, 0, frame);
        boss(frame, [-15 * side, y, 27.05], 2.14, 0.51, 0x52527d);
        boss(frame, [-15 * side, y, 27.4], 1.43, 0.4, 0xe5f6ff, true);
      } else {
        for (let k = 0; k < 3; k++) {
          const X = side * (15 - 9.32 * k);
          hardware.box([X, y, 27.02], [7.79, 4.1, 0.62], 0x282950, 0, frame);
          hardware.box([X, y + 0.44, 27.4], [6.71, 2.41, 0.17], 0x060c26, 0, frame);
          led.box([X, y + 0.45, 27.53], [5.63, 1.77, 0.25], (i + k) % 3 ? 0x4fdcff : 0x2869a7, 0, frame);
          hardware.box([X, y - 1.36, 27.39], [3.95, 0.74, 0.26], 0x534e87, 0, frame);
        }
        for (let k = 0; k < 5; k++)
          hardware.box([-side * (9.86 + k * 2), y, 27.06], [0.8, 4.26, 0.42], 0x6659a6, 0, frame);
      }
    }
  }
  function cableEntry(frame: T.Matrix4) {
    hardware.box([0, 3.41, 26.71], [24, 5.1, 1.42], 0x15143c, 0, frame);
    hardware.box([0, -0.04, 34], [23, 1.55, 6.38], 0x292a63, 0, frame);
    for (const k of [-2, -1, 0, 1, 2]) {
      const X = k * 4.16;
      hardware.box([X, 3.64, 27.81], [3.51, 3.38, 1.32], 0x454580, 0, frame);
      hardware.box([X, 1.04, 34.2], [3.61, 1.24, 3.22], 0x414488, 0, frame);
      boss(frame, [X, 3.61, 28.62], 1, 0.69, 0x978cd7);
      patch(
        frame,
        [
          [X, 3.61, 28.51],
          [X, 3.61, 30.72],
          [X * 0.98, 3.19, 33.17],
          [X, 2.58, 34.05],
          [X, 1.34, 34.16],
        ],
        k === 0 ? 0.72 : 0.41,
        k === 0 ? 0x78efff : Math.abs(k) === 1 ? 0x7467c8 : 0x3e8ee7,
      );
    }
  }

  const top = (57 * 2) / Math.sqrt(3);
  for (const side of [-1, 1])
    for (const [index, [x0, y0]] of racks.entries()) {
      const [x, , z] = board(320 + side * (320 - x0), y0 + 57);
      const rack = new T.Matrix4().makeTranslation(x, 0, z);
      contact(x, z, 26, 11);
      hardware.box([x, -0.41, z], [44, 1.34, 44], 0x151433);
      hardware.box([x, top / 2, z], [52, top, 52], 0x282463);
      if (index === 1 && side < 0) anchors[0] = [x + 26, 16, z + 2.4];
      if (index === 1 && side > 0) anchors[2] = [x + 2.4, 4, z + 26];
      for (let f = 0; f < 4; f++) {
        const face = rack.clone().multiply(new T.Matrix4().makeRotationY((f * Math.PI) / 2));
        led.box([26, 0.5 * top, 26], [1.1, top, 1.1], 0x8e82db, 0, face);
        for (const sign of [-1, 1]) {
          hardware.box([sign * 23.63, top / 2, 26.36], [1.89, top - 2.34, 0.93], 0x534b8c, 0, face);
          led.box([sign * 23.44, top / 2, 26.87], [0.32, top - 3, 0.16], 0x6257a9, 0, face);
          for (const y of [3.5, top - 3.5]) boss(face, [sign * 23.69, y, 26.91], 0.51, 0.3, 0x8584c2);
        }
        const drive = (f % 2 === 1) === side < 0;
        if (f >= 2 && drive) serviceFace(face);
        else connectorFace(face, side, drive);
        const input = index < 2 ? (side < 0 ? 1 : 0) : side < 0 ? 2 : 3;
        if (f === input) cableEntry(face);
        led.box([0, top, 26], [53, 0.95, 1], 0xbfe4ff, 0, face);
        led.box([0, top + 0.12, 19.25], [39, 0.65, 0.76], 0x91ceed, 0, face);
        led.box([0, 1, 26], [51, 0.95, 1], 0x5149a6, 0, face);
      }
      cover(x, top + 0.1, z, 52);
      for (let j = -5; j < 6; j++) {
        led.box([x + j * 2.9, top + 0.153, z], [0.81, 0.128, 28], 0x325e9c);
        hardware.box([x + j * 2.9 + 0.35, top + 0.276, z], [0.236, 0.32, 28], 0x6ba3cc);
      }
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const bossFrame = flat.clone().setPosition(x + 22.38 * i, top + 0.22, z + 22.38 * j);
          boss(bossFrame, [0, 0, 0], 0.97, 0.41, 0x6178b0);
          led.box([x + 22.38 * i, top + 0.46, z + 22.38 * j], [1, 0.094, 0.215], 0x264583);
        }
      route(x, z, side, index);
    }

  const layer = (15 * 2) / Math.sqrt(3);
  const h = (72 * 2) / Math.sqrt(3);
  for (let i = 0; i < 5; i++) {
    const y = h - i * layer;
    const tint = i % 2 ? 0x69faff : 0xdbadff;
    hardware.box([cx, y - 7, cz], [135.7, 13.8, 135.7], 0x47418e);
    hardware.box([cx, y - 15.5, cz], [122, 3, 122], 0x0d104e);
    cover(cx, y, cz, 135.5);
    led.box([cx, y - 8.5, cz], [136, 3.45, 136], tint);
    for (let f = 0; f < 4; f++) {
      const face = new T.Matrix4().makeRotationY((f * Math.PI) / 2).setPosition(cx, y, cz);
      led.box([0, 0, 67.8], [136, 1.3, 1.3], 0xb4f3ff, 0, face);
      hardware.box([0, -4, 67.96], [130.1, 3.99, 0.34], 0x2e2e69, 0, face);
      hardware.box([0, -11.94, 67.95], [134, 0.46, 0.28], 0x7660af, 0, face);
      for (let k = -11; k <= 11; k++)
        led.box([k * 5.55, -4.1, 67.98], [1.09, 1.86, 0.62], i % 2 ? 0x80c2ff : 0x9385ef, 0, face);
    }
  }
  for (const [n, color] of [0x50d6ff, 0x191346, 0xf4f4ff, 0x462c70].entries()) {
    const width = [98, 93, 77, 74][n];
    led.box([cx, h + 0.19 + n * 0.62, cz], [width, 0.67, width], color);
  }
  // Recessed edge contacts and short etched fan-out traces flank the die.
  // Leave the inner package flat so its lettering reads at thumbnail size.
  for (let f = 0; f < 4; f++) {
    const face = new T.Matrix4().makeRotationY((f * Math.PI) / 2).setPosition(cx, h, cz);
    for (const side of [-1, 1]) {
      const hold = face.clone().multiply(new T.Matrix4().makeRotationX(-Math.PI / 2));
      boss(hold, [side * 56, -56, 0.31], 1.95, 0.49, 0x597aae);
      boss(hold, [side * 56, -56, 0.65], 0.99, 0.24, 0x95bced);
      led.box([side * 56, 0.81, 56], [1.21, 0.028, 0.21], 0x416997, 0, face);
      for (let i = 0; i < 4; i++) {
        const x = side * (24 + i * 4.33);
        const end = 59 - i * 0.89;
        led.box([x, 0.17, (end + 49) / 2], [0.39, 0.155, end - 49], 0x598bd0, 0, face);
        led.box([x, 0.18, end], [1.23, 0.162, 1.7], 0x74b2da, 0, face);
      }
    }
    hardware.box([0, 0.24, 58.26], [32, 0.48, 4.11], 0x345592, 0, face);
    for (let i = -5; i <= 5; i++) {
      led.box([i * 2.6, 0.56, 58.26], [1.01, 0.24, 2.17], 0x638fce, 0, face);
      led.box([i * 2.6, 0.18, 52.65], [0.32, 0.14, 7.55], 0x3980b8, 0, face);
    }
    for (const s of [-1, 1]) led.box([s * 40, 0.2, 62.7], [41, 0.13, 0.27], 0x88bce4, 0, face);
  }
  lettering(root, chip, h + 2.55);
  const die = new T.Mesh(finish([0x492f79, 0x442f70, 0x442f70, 0x402965], 0x7465ae, 0.21), coating);
  die.name = 'Processor silk-screen';
  die.scale.set(74, 1, 74);
  die.position.set(cx, h + 2.406, cz);
  root.add(die);
  anchors[1] = [cx - 50, h, cz - 50];
  contact(cx, cz, 68, 12);
  const occlusion = new T.BufferGeometry();
  occlusion.setAttribute('position', new T.Float32BufferAttribute(shadePos, 3));
  occlusion.setAttribute('color', new T.Float32BufferAttribute(shadeRGB, 3));
  const shadows = new T.Mesh(occlusion, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  shadows.name = 'Ground contact';
  root.add(shadows);
  fittings();
  hardware.addTo(root);
  const surface = electronics(led.addTo(root, false), addresses, chip);
  const camera = serverCamera();
  const diagram = root.children.slice();
  let hall: ReturnType<typeof buildServerHall> | undefined;
  return {
    root,
    anchors,
    inspection: surface,
    physicalView: {
      anchors: camera.anchors,
      lens(pose) {
        hall?.ceiling(pose.plan && pose.pitch > 0.88);
        return camera.lens(pose);
      },
    },
    setStyle(palette, style) {
      const live = style === 'physical';
      if (live && !hall) {
        hall = buildServerHall();
        root.add(hall.room);
      }
      if (hall) {
        hall.room.visible = live;
        hall.tint(palette);
      }
      for (const node of diagram) node.visible = !live;
      surface.setStyle(palette);
    },
    background: '#030c1d',
    fog: { color: '#030c1d', near: 1090, far: 1350 },
    camera: {
      eye: [600, Math.sqrt(240000), 600],
      target: [0, 0, 0],
      fov: 35,
      aspect: 2,
      orthographicHeight: 320,
    },
    update(t) {
      if (hall?.room.visible) {
        hall.update(t);
        return;
      }
      surface.update(t);
      runners.forEach((move) => move(t));
    },
  };
}
