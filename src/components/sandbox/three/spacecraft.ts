import * as T from 'three';
import type { XYZ } from './model';

// The two outer vehicles share the same indexed geometry as the foreground
// spacecraft. Finish 1 is MLI, 2 photovoltaic glass, 3 a lens, 4 a status light.
export function spacecraftGeometry() {
  const points: number[] = [],
    normals: number[] = [],
    colours: number[] = [],
    triangles: number[] = [],
    textures: number[] = [];
  const steel = 0xb1b3b3,
    alloy = 0x717a84,
    dark = 0x222631,
    rubber = 0x141720,
    gold = 0xc79548,
    ceramic = 0xe8e4da;
  const boxShape = new T.BoxGeometry(),
    circle = new T.CylinderGeometry(1, 1, 1, 64);
  const hex = new T.CylinderGeometry(1, 1, 1, 6);
  const scratch = new T.Vector3(),
    normal = new T.Matrix3();
  function add(shape: T.BufferGeometry, matrix: T.Matrix4, c: number, tag = 0) {
    const { position, normal: n, uv } = shape.attributes;
    const colour = new T.Color(c);
    const start = points.length / 3;
    normal.getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      scratch.fromBufferAttribute(position, i).applyMatrix4(matrix);
      points.push(scratch.x, scratch.y, scratch.z);
      scratch.fromBufferAttribute(n, i).applyMatrix3(normal).normalize();
      normals.push(scratch.x, scratch.y, scratch.z);
      colours.push(colour.r, colour.g, colour.b);
      textures.push(uv.getX(i), uv.getY(i), tag);
    }
    const idx = shape.index;
    for (let i = 0; i < (idx?.count ?? position.count); i++) triangles.push(start + (idx ? idx.getX(i) : i));
  }
  const identity = new T.Matrix4();
  const cube = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    tag = 0,
    m = identity,
  ) => add(boxShape, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m), c, tag);
  const barrel = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    shape: T.BufferGeometry = circle,
    m = identity,
    tag = 0,
  ) => add(shape, new T.Matrix4().makeScale(r, h, r).setPosition(x, y, z).premultiply(m), c, tag);
  const wire = (list: XYZ[], radius: number, c: number) => {
    const path = new T.CatmullRomCurve3(list.map((p) => new T.Vector3(...p)));
    add(
      new T.TubeGeometry(path, Math.max(1, 15 * (list.length - 2)), radius, radius > 0.075 ? 14 : 8),
      identity,
      c,
    );
  };
  // Bus corners are chamfered. The blankets are tensioned along the rails,
  // with slack between the fixings, over a darker structural shell.
  cube(0, 0, 0, 12.44, 15, 12.44, dark);
  const sheet = new T.PlaneGeometry(5.93, 6.78, 42, 42);
  const cloth = sheet.attributes.position;
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i),
      y = cloth.getY(i);
    const slack = Math.max(0, Math.cos(x * 0.53) * Math.cos(y * 0.46));
    const folds = Math.sin(17 * x + 7 * y + 2 * Math.cos(5 * y)) + Math.sin(16 * y - 5 * x + Math.sin(7 * x));
    cloth.setZ(i, Math.pow(slack, 0.32) * (0.18 + 0.05 * Math.sin(x * y * 1.8) + 0.025 * folds));
  }
  sheet.computeVertexNormals();
  const frontBolt = new T.Matrix4().makeRotationX(Math.PI / 2);
  for (let f = 0; f < 4; f++) {
    const m = new T.Matrix4().makeRotationY((f * Math.PI) / 2);
    const boltMatrix = m.clone().multiply(frontBolt);
    cube(0, 0, 6.32, 12.7, 14.6, 0.29, alloy, 0, m);
    cube(0, 0, 6.58, 0.25, 14.2, 0.24, steel, 0, m);
    cube(0, 0, 6.56, 12.28, 0.24, 0.27, steel, 0, m);
    for (const a of [-1, 1]) {
      cube(a * 6.21, 0, 6.49, 0.4, 14.2, 0.39, ceramic, 0, m);
      cube(a * 6.25, 0, 6.714, 0.16, 14.2, 0.08, alloy, 0, m);
      for (let j = -6; j <= 6; j += 2) barrel(a * 6.22, 6.82, j, 0.12, 0.159, steel, hex, boltMatrix);
      for (const b of [-1, 1]) {
        add(sheet, new T.Matrix4().makeTranslation(3.064 * a, 3.49 * b, 6.55).premultiply(m), 0xe9ab53, 1);
        // Foil perimeter clamps are aligned to the seams, not the fold pattern.
        for (let n = 1; n <= 4; n++) {
          cube(b * n * 1.29, a * 0.24, 6.72, 0.29, 0.29, 0.056, gold, 0, m);
          cube(a * 0.215, b * n * 1.45, 6.75, 0.31, 0.24, 0.061, steel, 0, m);
        }
        cube(0, 7.16 * a, 6.65, 12.88, 0.32, 0.33, alloy, 0, m);
        cube(b * 5.86, 5.65 * a, 6.94, 0.34, 1.59, 0.18, gold, 0, m);
      }
    }
  }
  // Two composite decks with milled edges, service panels, and hex fasteners.
  for (const s of [-1, 1]) {
    for (const [y, h, w, c] of [
      [7.36, 0.21, 13.54, steel],
      [7.71, 0.54, 13.3, dark],
      [8.02, 0.19, 13.68, alloy],
      [8.24, 0.26, 13.56, steel],
    ])
      cube(0, s * y, 0, w, h, w, c);
    for (const q of [-1, 1]) {
      for (let j = -6; j <= 6; j++) {
        cube(6.51 * q, 7.74 * s, j, 0.46, 0.36, 0.24, alloy);
        cube(j, 7.74 * s, 6.55 * q, 0.23, 0.41, 0.49, alloy);
        for (const [x, z] of [
          [6.37 * q, j],
          [j, 6.37 * q],
        ]) {
          barrel(x, 8.4 * s, z, 0.139, 0.095, dark, hex);
          barrel(x, 8.47 * s, z, 0.097, 0.083, steel, hex);
        }
      }
      cube(q * 4.6, 8.43 * s, 0, 2.86, 0.19, 8.61, dark);
      cube(q * 4.6, 8.69 * s, 0, 2.78, 0.34, 8.33, alloy);
      for (let j = -12; j <= 12; j++) {
        cube(q * 4.6, 8.995 * s, j * 0.316, 2.56, 0.47, 0.091, steel);
        if (j % 4 === 0) cube(q * 4.6, 9.24 * s, j * 0.316, 2.58, 0.09, 0.123, ceramic);
      }
      for (let j = -2; j <= 2; j++) {
        cube(j * 2.28, 8.4 * s, 5.14 * q, 2.24, 0.087, 1.95, 0xacaca1);
        cube(j * 2.28, 8.46 * s, 5.14 * q, 2.06, 0.065, 1.79, 0xe7e4dd);
        for (const k of [-1, 1])
          barrel(j * 2.28 + k * 0.9, 8.502 * s, 5.14 * q + 0.68, 0.079, 0.055, dark, hex);
      }
    }
  }
  // Recessed optical head, retaining rings, antireflection glass and shade.
  for (const [y, h, r, c] of [
    [8.55, 0.38, 3.07, alloy],
    [8.79, 0.17, 3.01, steel],
    [9.29, 1, 2.65, dark],
    [9.84, 0.18, 2.78, steel],
    [10.22, 0.7, 2.54, alloy],
    [10.64, 0.18, 2.54, rubber],
    [10.79, 0.16, 2.66, ceramic],
    [10.91, 0.11, 2.53, dark],
    [10.98, 0.08, 2.23, alloy],
    [11.02, 0.07, 2.09, rubber],
  ])
    barrel(0, y, 0, r, h, c);
  for (let j = 0; j < 32; j++) {
    const m = new T.Matrix4().makeRotationY((j * Math.PI) / 16);
    cube(0, 9.35, 2.63, 0.27, 1, 0.22, steel, 0, m);
    barrel(0, 10.91, 2.41, 0.072, 0.08, steel, hex, m);
  }
  barrel(0, 11.071, 0, 1.946, 0.055, 0x071629, circle, identity, 3);
  for (let k = 0; k < 6; k++)
    add(
      new T.TorusGeometry(1.9 + 0.035 * k, 0.051, 8, 80).rotateX(Math.PI / 2),
      new T.Matrix4().makeTranslation(0, 11.16 + 0.118 * k, 0),
      k % 2 === 0 ? dark : alloy,
    );
  for (const s of [-1, 1]) {
    // Star tracker, telemetry whip and thermal sleeves.
    barrel(s * 5.09, 8.82, -5.22, 0.583, 0.77, alloy);
    barrel(s * 5.09, 9.59, -5.22, 0.298, 1.25, steel);
    barrel(s * 5.09, 12.44, -5.22, 0.073, 5.8, dark);
    barrel(s * 5.09, 15.51, -5.22, 0.125, 0.62, ceramic);
    const swivel = new T.Matrix4().makeRotationZ(Math.PI / 2);
    for (const [x, h, r, c] of [
      [7.67, 2.06, 1.74, alloy],
      [7.24, 0.25, 1.94, steel],
      [8.69, 0.45, 1.37, dark],
      [9.27, 0.96, 1.12, gold],
      [9.95, 0.44, 1.35, steel],
      [11.52, 2.9, 0.45, alloy],
    ]) {
      barrel(0, s * x, 0, r, h, c, circle, swivel);
    }
    for (let k = -3; k <= 3; k++) barrel(0, s * (9.28 + k * 0.13), 0, 1.14, 0.03, dark, circle, swivel);
    for (const b of [-1, 1]) {
      wire(
        [
          [s * 10.11, b * 0.62, 0],
          [s * 13.12, b * 5.89, 0],
        ],
        0.128,
        steel,
      );
      wire(
        [
          [s * 10.16, b * 0.71, 0.35],
          [s * 10.91, b * 0.67, 0.78],
          [s * 12.26, b * 3.61, 0.51],
          [s * 12.91, b * 4.4, 0.16],
        ],
        0.073,
        gold,
      );
      cube(s * 23.7, b * 6.12, 0, 21.88, 0.23, 0.7, steel);
      cube(s * 23.7, b * 5.96, 0, 21.61, 0.1, 0.42, dark);
      for (let i = 0; i < 4; i++) {
        const x = s * (12.97 + 7.19 * i);
        cube(x, 0, 0, 0.16, 12.44, 0.56, alloy);
        cube(x, b * 6.14, 0.02, 0.47, 0.56, 0.88, steel);
        cube(x, b * 6.14, 0.03, 0.16, 0.6, 0.95, dark);
      }
    }
    // A dark substrate, a fine silver busbar and separate glass laminates.
    for (let i = 0; i < 3; i++) {
      const x = s * (16.56 + i * 7.19);
      cube(x, 0, 0, 7.09, 11.96, 0.13, 0x121b2a);
      for (let j = -2; j <= 2; j++) cube(x, j * 2.4, 0, 7.1, 0.058, 0.38, 0x8a8987);
      for (let j = 0; j < 6; j++) cube(x, (j - 2.5) * 1.974, 0, 6.98, 1.926, 0.21, 0x10223f, 2);
      wire(
        [
          [x - 3.54, -5.89, -0.25],
          [x + 3.54, 5.89, -0.25],
        ],
        0.047,
        steel,
      );
    }
    // Front and aft service equipment. Turned parts are layered over the foil.
    cube(0, 3.66, s * 7.06, 7.03, 2.69, 0.6, dark);
    cube(0, 3.69, s * 7.48, 6.9, 2.54, 0.41, alloy);
    for (let k = -9; k <= 9; k++) cube(k * 0.34, 3.64, s * 7.84, 0.099, 2.32, 0.54, steel);
    cube(0, 3.68, s * 8.15, 0.41, 1.94, 0.15, dark);
    cube(0, 3.68, s * 8.25, 0.24, 1.54, 0.074, steel, 4);
    cube(0, -4.8, s * 7.02, 8.88, 1.24, 0.73, dark);
    for (let k = -3; k <= 3; k++) {
      const x = k * 1.21;
      barrel(x, s * 7.53, 4.81, 0.45, 0.39, steel, hex, frontBolt);
      barrel(x, s * 7.8, 4.81, 0.314, 0.27, alloy, circle, frontBolt);
      barrel(x, s * 7.995, 4.81, 0.23, 0.21, gold, circle, frontBolt);
      // Strain relief, threaded insert and recessed return through the blanket.
      barrel(x, s * 8.175, 4.81, 0.154, 0.19, rubber, circle, frontBolt);
      for (let j = 0; j < 4; j++)
        barrel(x, s * (8.22 + j * 0.067), 4.81, 0.143 - j * 0.01, 0.039, dark, hex, frontBolt);
      barrel(x - 0.36, s * 6.776, 6.054, 0.207, 0.38, alloy, hex, frontBolt);
      barrel(x - 0.36, s * 7.028, 6.054, 0.129, 0.189, rubber, circle, frontBolt);
      barrel(x - 0.36, s * 7.121, 6.054, 0.147, 0.042, gold, circle, frontBolt);
      wire(
        [
          [x, -4.81, s * 8.08],
          [x, -4.81, s * 8.8],
          [x - 0.27, -5.72, s * 8.83],
          [x - 0.36, -6.01, s * 7.83],
          [x - 0.36, -6.06, s * 6.45],
        ],
        0.088,
        k % 2 === 0 ? rubber : ceramic,
      );
    }
    for (const a of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = a * (4.56 + 0.31 * i);
        wire(
          [
            [x, 8.47, 4.2 * s],
            [x, 8.92, s * 6.75],
            [x, 8.49, s * 7.47],
            [x, 1.54, s * 7.24],
            [x, -1.9, s * 7.4],
            [x, -4.92, s * 7.32],
            [x, -7.5, s * 7.42],
            [x, -8.64, s * 6.9],
            [x, -8.44, s * 4.08],
          ],
          0.109,
          [steel, dark, 0xb38954][i],
        );
      }
      for (let j = -3; j <= 3; j++) cube(a * 4.88, j * 2, s * 7.33, 1.21, 0.206, 0.49, steel);
    }
  }
  // Parabolic antenna, radial ribs, tripod, feed and cabling.
  barrel(0, -9.23, 0, 1.74, 1.73, steel);
  const profile = Array.from({ length: 23 }, (_, i) => new T.Vector2((6.36 * i) / 22, -3.15 * (i / 22) ** 2));
  add(new T.LatheGeometry(profile, 80), new T.Matrix4().makeTranslation(0, -10, 0), 0xd7d5cd);
  add(
    new T.TorusGeometry(6.35, 0.104, 8, 92).rotateX(Math.PI / 2),
    new T.Matrix4().makeTranslation(0, -13.14, 0),
    alloy,
  );
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9;
    const ray = (r: number, y: number): XYZ => [r * Math.cos(a), y, r * Math.sin(a)];
    wire([ray(0.65, -9.946), ray(2.61, -10.46), ray(4.6, -11.58), ray(6.34, -13.09)], 0.069, alloy);
    if (i % 6 === 0) wire([ray(6.34, -13.14), ray(0.36, -17.51)], 0.107, steel);
  }
  barrel(0, -16.84, 0, 0.32, 2.39, dark);
  barrel(0, -15.84, 0, 0.49, 0.39, gold);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('ink', new T.Float32BufferAttribute(colours, 3));
  geo.setAttribute('face', new T.Float32BufferAttribute(textures, 3));
  geo.setIndex(triangles);
  return geo;
}
