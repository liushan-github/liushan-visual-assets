import { pbrCode } from './surfacePbr';
import { rackFinish, rackLabels, rackVertex } from './rackTrim';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LensPose, XYZ } from './model';
import type { ScenePalette } from './optics';

// The walk-through and the schematic use the same three monitoring points.
// In the aisle the view rotates at eye level, without entering the cabinets.
export function serverCamera() {
  const camera = new T.PerspectiveCamera(56, 2, 0.028, 82);
  const anchors: XYZ[] = [
    [-1.05, 1.4, 2.9],
    [1.041, 1.779, 0.59], // Switch ports, rack 1, shelf 12
    [1.05, 1.14, 2.45],
  ];
  return {
    anchors,
    lens({ aspect, zoom, yaw, pitch, pan, plan }: LensPose) {
      const top = plan && pitch > 0.88;
      const x = T.MathUtils.clamp((pan[0] - pan[2]) * 0.004, -0.77, 0.77);
      const z = T.MathUtils.clamp((pan[0] + pan[2]) * 0.013, -4, 4);
      if (top) {
        camera.position.set(x, Math.max(3.5, 10 / zoom), 2 + z);
        camera.up.set(Math.sin(yaw), 0, -Math.cos(yaw));
        camera.lookAt(x, 0, 1.99 + z);
      } else {
        camera.position.set(x + 0.074, T.MathUtils.clamp(1.31 + pan[1] * 0.004, 0.35, 2.38), 5 + z);
        camera.up.set(0, 1, 0);
        camera.rotation.set(-T.MathUtils.clamp(pitch + 0.048, -1.23, 1.42), yaw + 0.028, 0, 'YXZ');
      }
      camera.aspect = aspect;
      camera.fov =
        2 * T.MathUtils.radToDeg(Math.atan((0.54 * Math.max(1, 1.18 / aspect)) / (top ? 1 : zoom)));
      camera.updateProjectionMatrix();
      return camera;
    },
  };
}

export function buildServerHall() {
  const room = new T.Group();
  room.name = '数据中心 · 冷通道';
  room.userData.runtimeOnly = true;
  const uniforms = {
    plates: { value: rackLabels() },
    dye: { value: new T.Color() },
    fill: { value: new T.Color() },
    now: { value: 0 },
  };
  // Rack widths, rail pitch, service clearances and floor tiles are in metres.
  let seed = 9819;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function batch(name: string) {
    const transforms: T.Matrix4[] = [],
      colours: number[] = [],
      tags: number[] = [];
    function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, tag = 0) {
      transforms.push(new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
      colours.push(c);
      tags.push(tag);
    }
    function draw() {
      const geometry = new T.BoxGeometry();
      geometry.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(tags), 1));
      const mat = new T.ShaderMaterial({ uniforms, vertexShader: rackVertex, fragmentShader: rackFinish });
      const mesh = new T.InstancedMesh(geometry, mat, transforms.length);
      mesh.name = name;
      transforms.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new T.Color(colours[i]));
      });
      room.add(mesh);
      const reflection = mesh.clone();
      reflection.name = name + ' · 地面反射';
      reflection.scale.y = -1;
      room.add(reflection);
      return mesh;
    }
    return { box, draw };
  }
  const racks = batch('机柜、配电和交换设备'),
    roof = batch('顶棚和桥架');
  const { box } = racks;
  for (const side of [-1, 1]) {
    const place = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, tag = 0) =>
      box(side * x, y, z, w, h, d, c, tag);
    for (let i = -16; i < 17; i++) {
      const z = i * 0.6;
      const color = random() > 0.38 ? 0x333a43 : 0x484d53;
      place(1.67, 1.17, z, 1.08, 2.18, 0.59, 0x141a1f);
      place(1.25, 0.05, z, 0.27, 0.1, 0.595, 0x171b22);
      place(1.095, 2.19, z, 0.095, 0.16, 0.598, color, 1);
      place(1.046, 2.15, z, 0.004, 0.009, 0.51, 0x87b5c7, 5);
      place(1.044, 2.22, z - 0.179, 0.006, 0.039, 0.108, 0xaaafb3, 6);
      for (const sign of [-1, 1]) {
        place(1.09, 1.09, z + sign * 0.274, 0.072, 2.1, 0.031, color, 1);
        place(1.066, 1.09, z + sign * 0.25, 0.023, 2, 0.013, 0x8c96a0, 1);
      }
      const switches = (i + 14) % 5 === 0;
      for (let j = 0; j < 15; j++) {
        const y = 0.175 + 0.132 * j;
        const empty = random() < 0.17 && !switches;
        place(1.107, y, z, 0.068, 0.125, 0.482, empty ? 0x1d2125 : 0x404850, empty ? 0 : 2);
        if (empty) {
          place(1.068, y, z, 0.011, 0.114, 0.467, 0x282f34, 1);
          for (const k of [-1, 1]) place(1.059, y, z + 0.212 * k, 0.011, 0.101, 0.025, 0x636771, 8);
          continue;
        }
        for (const sign of [-1, 1]) {
          place(1.056, y, z + 0.212 * sign, 0.041, 0.101, 0.028, 0x69757e, 8);
          place(1.033, y, z + 0.212 * sign, 0.009, 0.051, 0.021, 0x23232a);
        }
        if (switches || j % 4 === 0) {
          place(1.068, y + 0.016, z - 0.021, 0.016, 0.058, 0.32, 0x24282b);
          for (let k = 0; k < 10; k++) {
            place(1.055, y + 0.022, z - 0.163 + k * 0.03, 0.018, 0.019, 0.021, 0x9b9da0, 7);
            if (random() > 0.35)
              place(
                1.044,
                y + 0.009,
                z - 0.163 + k * 0.03,
                0.003,
                0.006,
                0.01,
                random() < 0.86 ? 0x7cecbe : 0xff8735,
                3,
              );
          }
        } else if ((j + i * 2) % 3 === 0) {
          for (let n = 0; n < 3; n++) {
            const c = z - 0.135 + 0.133 * n;
            place(1.06, y, c, 0.031, 0.089, 0.128, 0x545e68, 10);
            place(1.038, y, c + 0.041, 0.015, 0.076, 0.012, 0x929b9d, 1);
            place(1.042, y + 0.027, c - 0.053, 0.009, 0.004, 0.009, 0x65e296, 3);
          }
        } else {
          place(1.069, y, z - 0.085, 0.017, 0.058, 0.19, 0x1a222a);
          place(1.058, y, z - 0.09, 0.004, 0.034, 0.151, 0xb2bbbe, 6);
        }
        for (let k = 0; k < 3; k++) {
          const col = random() < 0.51 ? 0x33dfff : random() < 0.5 ? 0xff8e34 : 0x6bf096;
          place(1.052, y + 0.027 - 0.02 * k, z + 0.168, 0.012, 0.009, 0.018, col, 3);
        }
      }
      place(1.029, 1.14, z + 0.274, 0.059, 0.225, 0.03, 0x232830, 1);
      place(1.003, 1.162, z + 0.274, 0.016, 0.137, 0.013, 0x828181, 1);
      place(1.117, 2.415, z, 0.16, 0.278, 0.59, 0x82909b, 1);
      place(1.03, 2.455, z, 0.018, 0.108, 0.535, 0x303841, 2);
      for (let j = 0; j < 4; j++)
        roof.box(
          side * (0.66 + 0.087 * j),
          2.74,
          z,
          0.05,
          0.052,
          0.602,
          j % 3 === 1 ? 0xa65123 : 0x2b3948,
          1,
        );
      roof.box(side * 0.797, 2.707, z, 0.415, 0.028, 0.034, 0x899095, 1);
      if (i % 4 === 0) {
        roof.box(side * 0.39, 2.64, z, 0.156, 0.084, 1.94, 0x565f62, 1);
        roof.box(side * 0.39, 2.595, z, 0.094, 0.021, 1.86, 0xe9f6ff, 4);
        roof.box(0, 2.69, z, 2.17, 0.075, 0.098, 0x6e7f88, 1);
        roof.box(0, 2.565, z + 1.17, 2.18, 0.036, 0.033, 0x586575, 1);
      }
    }
    box(0, 1.62, side * 10.04, 6, 3.5, 0.16, 0x58646e);
    box(0, 1.12, side * 9.92, 1.49, 2.24, 0.08, 0x253443, 1);
    for (const k of [-1, 1]) {
      box(k * 0.34, 1.26, side * 9.872, 0.445, 1.42, 0.018, 0x97c7cd, 11);
      box(k * 0.753, 1.14, side * 9.896, 0.067, 2.29, 0.148, 0x87929a, 1);
      box(k * 0.354, 0.18, side * 9.873, 0.677, 0.29, 0.024, 0x768490, 1);
      box(k * 0.012, 1.13, side * 9.862, 0.018, 2.22, 0.02, 0x868e91, 1);
      box(k * 0.064, 1.07, side * 9.848, 0.058, 0.46, 0.04, 0x162431);
      box(k * 0.064, 1.07, side * 9.781, 0.024, 0.38, 0.031, 0xabb5b7, 1);
      for (const b of [-1, 1]) {
        box(k * 0.34 + b * 0.232, 1.26, side * 9.86, 0.022, 1.455, 0.036, 0x778086, 1);
        box(k * 0.34, 1.26 + b * 0.72, side * 9.86, 0.468, 0.026, 0.036, 0x919ba0, 1);
        box(k * 0.064, 1.07 + b * 0.175, side * 9.81, 0.027, 0.024, 0.084, 0x899494, 1);
      }
      for (let y = 0; y < 3; y++)
        box(k * 0.71, 0.19 + 0.92 * y, side * 9.83, 0.027, 0.125, 0.04, 0xb7bfc0, 1);
    }
    box(0, 0.012, side * 9.79, 1.59, 0.024, 0.24, 0x68757e, 1);
    box(0, 2.26, side * 9.864, 1.59, 0.051, 0.091, 0x8d969b, 1);
    box(0.874, 1.21, side * 9.876, 0.108, 0.181, 0.084, 0x22282b, 1);
    box(0.874, 1.26, side * 9.829, 0.081, 0.031, 0.011, 0x379cc2, 5);
    box(0.874, 1.176, side * 9.832, 0.036, 0.041, 0.01, 0x82898c);
    box(0, 2.42, side * 9.79, 0.274, 0.094, 0.041, 0x3dffad, 3);
  }
  roof.box(0, 3, 0, 6, 0.1, 21, 0x343c48, 1);
  for (let i = -16; i < 17; i++) roof.box(0, 2.944, i * 0.6, 0.44, 0.04, 0.52, 0x696f76, 2);
  // Jumper cords project beyond the patch panels. Loop them back into
  // individual inlet ports, with short moulded strain reliefs at both ends.
  const cables: T.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (const i of [-14, -9, -4, 1, 6, 11, 16]) {
      for (let j = 0; j < 9; j++) {
        const y = 0.175 + 0.132 * (6 + (j % 3) * 2),
          z = 0.6 * i;
        const a = z - 0.163 + j * 0.03;
        const b = z - 0.163 + (9 - j) * 0.03;
        const slack = 0.148 + 0.18 * random();
        const path = new T.CatmullRomCurve3([
          new T.Vector3(side * 1.055, y + 0.02, a),
          new T.Vector3(side * 1.003, y + 0.021, a),
          new T.Vector3(side * 0.979, y + 0.021, a),
          new T.Vector3(side * (0.916 - j * 0.005), y - slack, a + 0.16 * (b - a)),
          new T.Vector3(side * 0.934, y - slack * 0.91, b - 0.21 * (b - a)),
          new T.Vector3(side * 0.978, y - 0.11, b),
          new T.Vector3(side * 1.01, y - 0.11, b),
          new T.Vector3(side * 1.055, y - 0.108, b),
        ]);
        const wire = new T.TubeGeometry(path, 48, 0.0034, 8);
        const vertices = wire.getAttribute('position');
        const hue = new T.Color([0x246a92, 0xaf7027, 0x447489, 0x294668, 0x555f6b][j % 5]);
        const rgb = new Float32Array(vertices.count * 3);
        const normal = wire.getAttribute('normal');
        for (let k = 0; k < vertices.count; k++) {
          const shine = 0.2 + 0.63 * Math.max(0, normal.getY(k)) + 0.27 * Math.max(0, normal.getX(k) * -side);
          rgb.set([hue.r * shine, hue.g * shine, hue.b * shine], k * 3);
        }
        wire.setAttribute('color', new T.BufferAttribute(rgb, 3));
        cables.push(wire);
        for (const [endY, endZ] of [
          [y + 0.021, a],
          [y - 0.11, b],
        ]) {
          box(side * 1.035, endY, endZ, 0.026, 0.013, 0.015, 0xa4a8a1, 1);
          box(side * 1.018, endY, endZ, 0.018, 0.015, 0.016, hue.getHex(), 0);
          box(side * 1.016, endY - 0.008, endZ, 0.024, 0.004, 0.006, 0x9ba7ac, 1);
          box(side * 0.998, endY, endZ, 0.023, 0.011, 0.011, hue.getHex(), 9);
          box(side * 0.98, endY, endZ, 0.008, 0.009, 0.009, 0xcacfcb);
        }
      }
    }
  }
  const leads = new T.Mesh(
    mergeGeometries(cables),
    new T.MeshPhongMaterial({ vertexColors: true, specular: 0x595c61, shininess: 36 }),
  );
  leads.name = '机柜跳线';
  const leadImage = leads.clone();
  leadImage.scale.y = -1;
  room.add(leads, leadImage);
  cables.forEach((w) => w.dispose());
  racks.draw();
  const lid = roof.draw();
  const floor = new T.Mesh(
    new T.PlaneGeometry(8, 22).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: true,
      vertexShader: `
      varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader:
        pbrCode +
        `
      varying vec3 world;
      uniform vec3 dye,fill;
      void main(){
        vec2 q=world.xz/.6;
        vec2 edge=abs(fract(q+.5)-.5)/max(vec2(.001),fwidth(q));
        float seam=smoothstep(.05,1.1,min(edge.x,edge.y));
        float shoulder=1.-smoothstep(.66,1.11,abs(world.x));

        float noise=fract(42.897*fract(dot(floor(world.xz*819.),vec2(.016358,.1357))));
        noise=mix(noise,.5,smoothstep(.0007,.003,fwidth(world.z)));
        float lamps=.32+.68*pow(.5+.5*cos(world.z*2.618),.65);
        vec3 col=(vec3(.071,.105,.132)+.041*fill)*(.6+.4*lamps)*(.68+.32*noise);
        col*=mix(.41,1.,seam)*(.093+.91*shoulder);
        col*=.87+.15*fract(88.213*fract(dot(floor(q),vec2(.296,.4987))));
        vec2 bevel=abs(fract(q+.5)-.5);
        float bolt=length(bevel-.036);
        col*=.99-.6*(1.-smoothstep(.008,.012,bolt));
        col+=vec3(.076)*(1.-smoothstep(.003,.007,bolt));
        vec2 dots=fract(q*29.)-.5;
        if(abs(world.x)<.27 && abs(fract(q.y+.5)-.5)<.45){
          float hole=1.-smoothstep(.146,.21,length(dots));
          col*=1.-.62*mix(hole,.19,smoothstep(.1,.66,fwidth(q.y)*29.));
        }
        col+=dye*.023*(1.-smoothstep(.002,.009,abs(abs(world.x)-.917)));
        vec3 eye=normalize(cameraPosition-world);
        float polish=.9;
        if(pbrReady>.5){
          PbrSurface floorCoat=samplePbr(7.,world.xz*.76,world,vec3(0.,1.,0.));
          float scuff=clamp(dot(floorCoat.albedo,vec3(21.,34.,13.)),.45,1.45);
          col*=mix(1.,scuff,.31);
          polish-=.09*(.49-floorCoat.roughness)+.014*(1.-scuff);
          col+=.014*pow(max(dot(eye,floorCoat.normal),0.),8.)*fill;
        }
        gl_FragColor=vec4(col,polish-.28*pow(1.-eye.y,2.));
      }`,
    }),
  );
  floor.renderOrder = 6;
  room.add(floor);
  return {
    room,
    update(time: number) {
      uniforms.now.value = time;
    },
    tint(palette: ScenePalette | null) {
      uniforms.dye.value.set(palette?.primaryColor ?? '#12aac7');
      uniforms.fill.value.set(palette?.secondaryColor ?? '#5795c8');
    },
    ceiling(top: boolean) {
      lid.visible = !top;
    },
  };
}
