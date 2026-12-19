import { spacecraftGeometry } from './spacecraft';
import { finishSatellite, orbitalLight, positions, planet } from './orbital';
import * as T from 'three';
import { coastlines, coastSource } from './coast';
import { atmosphere, terrainCredit, terrainMaps } from './terrain';
import { Panels, lights, segments, luminousTrail } from './geometry';
import type { Model, XYZ } from './model';

function earth() {
  // Equirectangular land data, shallow water and instrument grid share one UV chart.
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / 640, canvas.height / 320);
  const water = ctx.createLinearGradient(0, 0, 0, 320);
  water.addColorStop(0, '#90b5cb');
  water.addColorStop(0.24, '#294e77');
  water.addColorStop(0.52, '#143258');
  water.addColorStop(0.82, '#214469');
  water.addColorStop(1, '#6c97ad');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, 640, 320);
  const { outline } = coastlines(true);
  ctx.lineJoin = 'round';
  for (const w of [7, 3.5, 1.6]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = 'rgba(76,160,189,.2)';
    ctx.stroke(outline);
  }
  ctx.fillStyle = '#3a728e';
  ctx.fill(outline, 'evenodd');
  ctx.save();
  ctx.clip(outline, 'evenodd');
  // Deterministic light clusters and a regular telemetry lattice fade towards the poles.
  let seed = 9213;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let x = 2.5; x < 640; x += 5)
    for (let y = 2.5; y < 320; y += 5) {
      const r = 1.35 * Math.max(0.2, Math.sin((Math.PI * y) / 320) ** 0.6);
      ctx.fillStyle = 'rgba(255,204,112,' + (0.53 + 0.46 * random()) + ')';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  const cities = [
    [2, 49],
    [12, 42],
    [31, 30],
    [55, 25],
    [77, 28],
    [121, 31],
    [103, 1],
    [-74, 41],
    [-118, 34],
    [-45, -23],
    [139, 36],
    [151, -34],
    [114, 23],
    [37, 56],
    [72, 19],
    [101, 14],
    [3, 6],
  ];
  for (const [lon, lat] of cities) {
    const x = 320 + (lon * 640) / 360,
      y = 160 - (lat * 320) / 180;
    const wash = ctx.createRadialGradient(x, y, 0, x, y, 8);
    wash.addColorStop(0, 'rgba(255,201,90,.53)');
    wash.addColorStop(1, 'rgba(255,162,59,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(x - 8, y - 8, 16, 16);
    ctx.fillStyle = '#fff0bd';
    for (let i = 0; i < 53; i++) {
      const d = random() ** 1.8 * 7.2,
        angle = random() * Math.PI * 2;
      ctx.fillRect(x + d * Math.cos(angle), y + d * Math.sin(angle), 0.36, 0.36);
    }
  }
  ctx.restore();
  ctx.lineWidth = 0.53;
  ctx.strokeStyle = '#91d3f8';
  ctx.stroke(outline);
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    ctx.moveTo((i * 640) / 24, 0);
    ctx.lineTo((i * 640) / 24, 320);
    if (i <= 12) {
      ctx.moveTo(0, (i * 320) / 12);
      ctx.lineTo(640, (i * 320) / 12);
    }
  }
  ctx.lineWidth = 0.43;
  ctx.strokeStyle = 'rgba(190,232,255,.58)';
  ctx.stroke();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sphere = new T.SphereGeometry(118, 192, 128);
  const terrain = terrainMaps(true);
  const globe = new T.Mesh(
    sphere,
    new T.ShaderMaterial({
      uniforms: {
        ...terrain.uniforms,
        surface: { value: map },
        photo: { value: 0 },
        time: { value: 0 },
        hue: { value: new T.Color() },
      },
      vertexShader: `
      varying vec3 n;
      varying vec2 coord;
      void main(){
        n = normalMatrix * normal;
        coord = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 n;
      varying vec2 coord;
      uniform sampler2D surface,dayMap,cloudMap,nightMap;
      uniform float time,photo,ready;
      ${atmosphere}
      uniform vec3 hue;
      void main(){
        vec3 dir=normalize(n);
        float light = dot(dir,normalize(vec3(-.58,.68,.43)));
        vec3 terrain=texture2D(surface,coord).rgb;
        vec3 color=mix(vec3(.001,.003,.013),terrain * .86,smoothstep(-.25,.84,light));
        color+=vec3(.12,.18,.23)*pow(max(0.,light),8.);
        float fresnel=1.-clamp(dir.z,0.,1.);
        color+=vec3(.096,.24,.43) * pow(fresnel,3.1);
        color+=vec3(.40,.70,.86) * smoothstep(.835,.98,fresnel);
        if(photo>.5 && ready>.5){
          vec3 sun=normalize(mat3(viewMatrix)*vec3(-.51,.86,-.23));
          float diffuse=dot(dir,sun);
          float noon=smoothstep(-.125,.14,diffuse);
          vec2 at=coord+vec2(.00048*time,0.);
          float cloud=cirrus(at);
          float shade=cirrus(at+vec2(-.0016,.0021));
          float relief=cloud-cirrus(at+vec2(-.00046,.00067));
          vec3 soil=texture2D(dayMap,coord).rgb;
          vec3 lamps=streets(coord,texture2D(nightMap,coord).r);
          float ocean=smoothstep(.001,.023,soil.b-soil.g);
          vec3 terrainDay=soil*vec3(.78,.95,1.05)+ocean*vec3(.003,.046,.107);
          terrainDay+=vec3(.003,.034,.102)*(.14+fresnel);
          vec3 glint=pow(max(dot(normalize(sun+vec3(0.,0.,1.)),dir),0.),92.)*vec3(.84,.64,.43);
          vec3 sunlit=terrainDay*(1.-.38*shade)+glint*ocean*(1.-cloud);
          sunlit=mix(sunlit,vec3(1.,.989,.94)*(.947+.58*relief),min(.95,pow(cloud,1.39)*.95));
          vec3 litNight=vec3(.001,.004,.012)+terrainDay*.026+
            lamps*vec3(1.64,1.51,1.41)*(1.-cloud*.66);
          color=mix(litNight,sunlit*(.16+max(diffuse,0.)*1.18),noon);
          float dawn=exp(-abs(diffuse)*17.);
          color+=dawn*vec3(.041,.017,.009);
          float sunward=pow(max(0.,dot(dir,sun)),9.);
          color+=sunward*vec3(.23,.157,.06);
          color+=pow(fresnel,1.5)*vec3(.06,.12,.19)*noon;
          color+=pow(fresnel,2.8)*vec3(.044,.24,.54)*(.12+.88*noon);
          color+=pow(fresnel,6.)*(vec3(.18,.48,.81)+.092*hue)*(.17+.83*noon);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  globe.rotation.order = 'ZXY';
  // Rotate the Greenwich meridian into the original Africa / Eurasia view.
  globe.rotation.set(0.21, -Math.PI / 2 - (32 * Math.PI) / 180, (16 * Math.PI) / 180);
  return { globe, prepare: terrain.prepare };
}

function satellite(index: number) {
  const frame = new T.Group();
  const hardware = new Panels();
  const bright = new Panels();
  hardware.box([0, 0, 0], [13.6, 15.6, 13.6], 0xfbac37);
  for (let f = 0; f < 4; f++) {
    const side = new T.Matrix4().makeRotationY((f * Math.PI) / 2);
    bright.box([0, 0, 6.9], [11.7, 13.6, 0.55], 0xffd36b, 0, side);
    for (let j = -4; j <= 4; j += 2) bright.box([j, 0, 7.22], [0.5, 13, 0.24], 0xde9742, 0, side);
    for (const k of [-1, 1]) bright.box([k * 6.7, 0, 6.85], [0.85, 15, 0.82], 0xffedbe, 0, side);
  }
  for (const k of [-1, 1]) {
    hardware.box([0, 8 * k, 0], [14.2, 1.6, 14.2], 0xe4f0ff);
    hardware.box([k * 10, 0, 0], [7, 2.2, 2.2], 0xe4f0ff);
    hardware.box([k * 23.5, 0, 0], [21.6, 12.4, 1.15], 0xa6cee7);
    for (const face of [-1, 1])
      for (let i = 0; i < 3; i++)
        for (const row of [-1, 1]) {
          bright.box(
            [k * (16.55 + i * 6.95), row * 3, face * 0.64],
            [6.4, 5.45, 0.4],
            (i + row + index) % 2 ? 0x265794 : 0x164482,
          );
          for (let c = -2; c <= 2; c += 2)
            bright.box([k * (16.55 + i * 6.95) + c, row * 3, face * 0.88], [0.24, 5.35, 0.1], 0x528acc);
        }
  }
  hardware.box([0, -13, 0], [1.2, 10, 1.2], 0xffedbd);
  hardware.box([-4, 11, -3], [0.6, 8, 0.6], 0xffedbd);
  bright.box([-4, 15, -3], [1, 1, 1], 0xffffff);
  // Satellite bus service panels, rails, latches, fold joints and cell busbars.
  const ribs: number[] = [];
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      bright.box([k * 6.58, 0, j * 7.42], [0.7, 15, 0.55], 0xf8efd4);
      bright.box([0, j * 7.3, k * 7.19], [12.8, 0.68, 0.5], 0xffe1aa);
      hardware.box([k * 10.6, 0, j * 1.35], [4.8, 0.64, 0.64], 0x718aa3);
      hardware.box([k * 23.45, 6.16 * j, 0], [21.9, 0.47, 1.76], 0xc0d9ef);
      for (let i = 0; i < 4; i++) {
        hardware.box([k * (13 + i * 6.95), 0, j * 0.77], [0.32, 12.3, 0.23], 0xd9f4ff);
        for (let n = 1; n < 5; n++) {
          const y = j * (n * 1.2);
          ribs.push(k * 13.25, y, 1, k * 34, y, 1, k * 13.25, y, -1, k * 34, y, -1);
        }
      }
      for (let n = 0; n < 5; n++) bright.box([k * 6.65, -6 + 3 * n, j * 7.78], [0.32, 0.52, 0.26], 0x807250);
    }
    hardware.box([k * 9.5, 0, 0], [1.3, 4.5, 3.8], 0x7b98bd);
    hardware.box([k * 11, 0, 0], [1.4, 3.25, 3.5], 0x475570);
    hardware.box([k * 4, 8.9, 0], [2.85, 1.45, 6.3], 0x586786);
    for (let n = 0; n < 5; n++) bright.box([k * 4, 9.66, 2.5 - 1.25 * n], [2.8, 0.18, 0.35], 0x99b3d5);
    hardware.box([k * 3, -9.1, 0], [1.55, 2.6, 2.6], 0x677d9c);
  }
  const optics = new T.Mesh(
    new T.CylinderGeometry(2.6, 2.6, 2.3, 16),
    new T.MeshPhongMaterial({ color: 0x779abe, specular: 0xd4ebff }),
  );
  optics.position.set(0, 9.3, 0);
  const lens = new T.Mesh(
    new T.CylinderGeometry(2, 2, 0.46, 16),
    new T.MeshBasicMaterial({ color: 0x26415d }),
  );
  lens.position.y = 10.57;
  const rim = new T.Mesh(new T.TorusGeometry(6.6, 0.19, 5, 48), new T.MeshBasicMaterial({ color: 0xdbefff }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -13.6;
  frame.add(optics, lens, rim);
  for (let j = 0; j < 3; j++) {
    const a = (j * Math.PI * 2) / 3;
    ribs.push(Math.cos(a) * 6.6, -13.6, Math.sin(a) * 6.6, 0, -17.5, 0);
  }
  segments(frame, ribs, 0xa8cbf1, 0.62);
  hardware.addTo(frame);
  bright.addTo(frame, false);
  const dish = new T.Mesh(
    new T.LatheGeometry(
      [...Array.from({ length: 13 }, (_, i) => new T.Vector2((6.6 * i) / 12, -3.6 * (i / 12) ** 2))],
      32,
    ),
    new T.MeshPhongMaterial({ color: 0xf0f6ff, emissive: 0x535f73, side: T.DoubleSide }),
  );
  dish.position.y = -10;
  frame.add(dish);
  return frame;
}

export function buildSpace(): Model {
  const root = new T.Group();
  root.userData.coastline = coastSource;
  root.name = 'LEO · orbital constellation';
  const glow = lights(root);
  root.userData.terrain = terrainCredit;
  const { globe, prepare } = earth();
  globe.position.y = -6;
  root.add(globe);
  // Fresnel halo drawn on the back of a larger sphere, so the earth occludes its centre.
  const air = new T.Mesh(
    new T.SphereGeometry(144, 128, 72),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec3 n;
      void main(){
        n=normalMatrix * normal;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 n;
      void main(){
        float r=length(normalize(n).xy)*144.;
        gl_FragColor=vec4(.22,.52,1.,.39*exp(-max(0.,r-118.)*.238));
      }`,
    }),
  );
  air.position.copy(globe.position);
  root.add(air);
  const stars = new Float32Array(9000);
  const starlight = new Float32Array(stars.length);
  for (let i = 0; i < stars.length; i += 3) {
    const y = (2 * i) / stars.length - 1,
      r = Math.sqrt(1 - y * y);
    new T.Color(i % 2 ? 0xfabb5e : 0xd9e8ff).multiplyScalar(0.48).toArray(starlight, i);
    stars[i] = r * Math.cos(i * 2.4) * 570;
    stars[i + 1] = 570 * y;
    stars[i + 2] = r * Math.sin(i * 2.4) * 570;
  }
  const starfield = new T.BufferGeometry();
  starfield.setAttribute('position', new T.BufferAttribute(stars, 3));
  starfield.setAttribute('color', new T.BufferAttribute(starlight, 3));
  const starMaterial = new T.PointsMaterial({
    size: 2,
    vertexColors: true,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const sky = new T.Points(starfield, starMaterial);
  // Draw both hemispheres behind the planet, even when the camera moves through the stars.
  sky.renderOrder = -1;
  sky.onBeforeRender = (renderer, _scene, camera) => {
    starMaterial.size = Math.max(
      1,
      renderer.domElement.height *
        camera.projectionMatrix.elements[5] *
        (starMaterial.transparent ? 0.24 : 0.6),
    );
  };
  root.add(sky);
  // Circular orbits tilted out of the screen by acos(projected minor / major radius).
  const orbitLines: (T.MeshBasicMaterial | T.LineDashedMaterial)[] = [];
  const pulses = [
    [242, 72, 19],
    [212, 58, -22],
    [233, 83, -22],
    [238, 78, 19],
  ].map(([r, b, angle], i) => {
    const a = T.MathUtils.degToRad(angle);
    function path(t: number) {
      const x = r * Math.cos(t),
        y = b * Math.sin(t);
      return new T.Vector3(
        x * Math.cos(a) - y * Math.sin(a),
        y * Math.cos(a) + x * Math.sin(a) - 6,
        -Math.sqrt(r * r - b * b) * Math.sin(t),
      );
    }
    const pts = Array.from({ length: 257 }, (_, j) => path((j * Math.PI) / 128));
    const orbit =
      i < 2
        ? new T.Mesh(
            new T.TubeGeometry(new T.CatmullRomCurve3(pts), 256, 0.64, 6),
            new T.MeshBasicMaterial({ color: 0xffc76a, transparent: true, opacity: 0.84 }),
          )
        : new T.Line(
            new T.BufferGeometry().setFromPoints(pts),
            new T.LineDashedMaterial({
              color: 0xffc76a,
              dashSize: 4,
              gapSize: 5,
              transparent: true,
              opacity: 0.74,
            }),
          ).computeLineDistances();
    root.add(orbit);
    orbitLines.push(orbit.material);
    const trace = luminousTrail(root, new T.CatmullRomCurve3(pts), 1.58, 0xffc878);
    const dot = glow(0xffc878, 17);
    return (t: number) => {
      const angle = i * 2.44 + t * (0.21 + i * 0.03);
      dot.position.copy(path(angle));
      trace(angle / (Math.PI * 2));
    };
  });
  const pins = [
    [160, 156.8],
    [371.2, 102.4],
    [460.8, 220.8],
  ];
  const anchors: XYZ[] = [];
  [
    [146, 159, 24, 0.86, 242],
    [388, 100, -12, 0.78, 212],
    [477, 231, 30, 1, 233],
  ].forEach(([x, y, angle, size, r], i) => {
    const sat = satellite(i);
    const z = Math.sqrt(r * r - (x - 320) ** 2 - (y - 166) ** 2);
    sat.position.set(x - 320, 160 - y, z);
    sat.rotation.set(0.24, -0.12, -T.MathUtils.degToRad(angle), 'ZXY');
    sat.scale.setScalar(size);
    // Place the telemetry pins just inside the corresponding solar panels.
    anchors.push([pins[i][0] - 320, 160 - pins[i][1], z + 2]);
    root.add(sat);
  });
  const schematic = root.children.filter((o) => o !== globe && o !== sky);
  const initial = globe.rotation.clone();
  const light = orbitalLight();
  root.add(light.root);
  function addFlightHardware() {
    const geo = spacecraftGeometry();
    const angles: XYZ[] = [
      [-0.26, 0.46, -0.37],
      [0.49, -0.445, 0.28],
      [0.18, 0.46, -0.14],
    ];
    positions.forEach((pos, i) => {
      const rotation = new T.Euler(...angles[i], 'ZXY');
      const vessel = finishSatellite(geo, rotation, light.hue, i === 1);
      vessel.position.set(...pos);
      vessel.scale.setScalar([0.8, 3.27, 0.42][i]);
      light.root.add(vessel);
    });
  }
  let assembled = false;
  return {
    root,
    anchors,
    physicalView: { anchors: positions, planet },
    background: '#040c1c',
    camera: { eye: [0, 0, 840], target: [0, 0, 0], fov: 35, aspect: 2, orthographicHeight: 320 },
    setStyle(palette, style, invalidate) {
      const physical = style === 'physical';
      const u = globe.material.uniforms;
      u.photo.value = physical ? 1 : 0;
      for (const obj of schematic) obj.visible = !physical;
      light.root.visible = physical;
      light.hue.value.set(palette?.primaryColor ?? '#5893db');
      if (physical) {
        if (!assembled) {
          addFlightHardware();
          assembled = true;
        }
        prepare(invalidate);
        globe.scale.setScalar(planet.radius / 118);
        globe.position.set(...planet.center);
        globe.rotation.set(-0.78, -1.22, -0.27, 'ZXY');
      } else {
        globe.scale.setScalar(1);
        globe.position.set(0, -6, 0);
        globe.rotation.copy(initial);
      }
      starMaterial.opacity = physical ? 0.24 : 1;
      starMaterial.transparent = physical;
      starMaterial.needsUpdate = true;
      u.hue.value.set(palette?.primaryColor ?? '#4dbfff');
      orbitLines.forEach((mat, i) => {
        mat.color.set((i % 2 ? palette?.secondaryColor : palette?.primaryColor) ?? '#ffc76a');
        mat.opacity = physical ? (i < 2 ? 0.56 : 0.27) : i < 2 ? 0.84 : 0.74;
      });
    },
    update(t) {
      globe.material.uniforms.time.value = t;
      if (light.root.visible) globe.rotation.y = -1.22 + t * 0.0021;
      else pulses.forEach((move) => move(t));
    },
  };
}
