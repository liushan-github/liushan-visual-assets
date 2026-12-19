import * as T from 'three';
import type { ScenePalette } from './optics';
import type { XYZ } from './model';

// The rack address is tied to the actual PCB wiring order. The ninth device
// is the processor, which can broadcast a request to every bank.
export function electronics(inlays: T.InstancedMesh, racks: T.Vector3[], chip: XYZ) {
  const units = [...racks, new T.Vector3(...chip)];
  function address(x: number, z: number, margin: number) {
    let match = -1,
      gap = Infinity;
    units.forEach((unit, i) => {
      const d = Math.max(Math.abs(x - unit.x), Math.abs(z - unit.z));
      const half = i === racks.length ? 68 : 27;
      if (d <= half + margin && d / half < gap) {
        match = i;
        gap = d / half;
      }
    });
    return match;
  }
  const slot = new T.InstancedBufferAttribute(new Float32Array(inlays.count * 2), 2);
  const matrix = new T.Matrix4();
  for (let i = 0; i < inlays.count; i++) {
    inlays.getMatrixAt(i, matrix);
    const m = matrix.elements;
    slot.setXY(i, address(m[12], m[14], 1.2), m[13]);
  }
  inlays.geometry.setAttribute('slot', slot);
  const clock = { value: 0 },
    age = { value: -1 },
    selected = { value: -1 };
  const primary = { value: new T.Color() },
    secondary = { value: new T.Color() };
  let started = -Infinity;
  const mat = inlays.material as T.MeshBasicMaterial;
  mat.customProgramCacheKey = () => 'electronics-bank';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, age, selected, primary, secondary });
    shader.vertexShader =
      'attribute vec2 slot; varying vec3 unitInfo;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        'unitInfo=vec3(slot,(instanceMatrix*vec4(position,1.)).y);\n#include <project_vertex>',
      );
    shader.fragmentShader =
      'varying vec3 unitInfo; uniform float clock, age, selected; uniform vec3 primary,secondary;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float bank=unitInfo.x;
        float y=unitInfo.y;
        bool cpu=bank>7.5;
        // Drive the six rows as discrete groups rather than sweeping the board.
        float slotIndex=cpu?floor((y+3.)/17.32):clamp(floor((y-6.)/9.25),0.,5.);
        float tick=mod(clock*5.4+bank*5.71,17.);
        float readout=exp(-abs(tick-slotIndex-1.)*2.1);
        float lit=0.;
        if(age>=0. && bank>=0.){
          float start=selected>7.5 ? (cpu?0.:.66+.08*mod(bank,4.)) : (cpu?.98:0.);
          float t=age-start;
          if(t>=0. && (cpu||abs(bank-selected)<.1||selected>7.5)){
            float line=cpu?slotIndex:5.-slotIndex;
            float packet=exp(-abs(line-t*8.)*1.35);
            float echo=exp(-abs(line-(t-.53)*8.)*2.);
            lit=(.54+packet*1.34+.72*echo)*(1.-smoothstep(.77,1.56,t));
          }
        }
        vec3 ink=mix(primary,secondary,clamp(unitInfo.z/95.,0.,1.));
        outgoingLight*=.61+.53*readout+.52*lit;
        outgoingLight+=ink*(.68*readout+.82*lit)+vec3(.22*lit);
        #include <opaque_fragment>
      `,
      );
  };
  return {
    tap(point: T.Vector3, time: number) {
      selected.value = address(point.x, point.z, 6);
      started = selected.value >= 0 ? time : -Infinity;
    },
    clear() {
      started = -Infinity;
      selected.value = -1;
      age.value = -1;
    },
    packet(i: number) {
      const t = age.value;
      if (t < 0) return;
      if (selected.value === racks.length) {
        const u = (t - 0.15 - (i % 4) * 0.08) / 0.6;
        if (u >= 0 && u < 1) return 1 - u;
      } else if (i === selected.value) {
        if (t >= 0.28 && t < 1.03) return (t - 0.28) / 0.75;
        if (t >= 1.21 && t < 1.96) return 1 - (t - 1.21) / 0.75;
      }
    },
    update(t: number) {
      clock.value = t;
      age.value = t - started < 2.6 ? t - started : -1;
    },
    setStyle(palette: ScenePalette | null) {
      primary.value.set(palette?.primaryColor ?? '#59edff');
      secondary.value.set(palette?.secondaryColor ?? '#b395ff');
    },
  };
}
