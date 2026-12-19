import { watchTaps } from './inspection';
import { createSurfaces } from './surfacePbr';
import { closeUps, closestRange } from './closeUps';
import { createTelemetry } from './telemetry';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { factories } from './models';
import { lights, signal } from './geometry';
import { createOptics, type SceneStyle, type ScenePalette } from './optics';

function release(scene: T.Scene) {
  const resources = new Set<{ dispose: () => void }>();
  const collect = (value: unknown) => {
    if (value instanceof T.Texture) resources.add(value);
  };
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) resources.add(obj);
    if (
      obj instanceof T.Mesh ||
      obj instanceof T.Line ||
      obj instanceof T.Points ||
      obj instanceof T.Sprite
    ) {
      if (!(obj instanceof T.Sprite)) resources.add(obj.geometry);
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        resources.add(m);
        Object.values(m).forEach(collect);
        if (m instanceof T.ShaderMaterial) Object.values(m.uniforms).forEach((u) => collect(u.value));
      }
    }
  });
  resources.forEach((r) => r.dispose());
}

export function mountModel(
  host: HTMLElement,
  id: string,
  pins: (HTMLButtonElement | null)[],
  onInput: () => void,
  onLoss: () => void,
  accent = '#79dfff',
  onInspect?: (position: [number, number, number]) => void,
) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false });
  const scene = new T.Scene();
  let controls: OrbitControls | undefined;
  let surfaces: ReturnType<typeof createSurfaces> | undefined;
  let effects: ReturnType<typeof createOptics> | undefined;
  let frame = 0,
    ended = false;
  let resize: ResizeObserver | undefined, intersection: IntersectionObserver | undefined;
  let taps: ReturnType<typeof watchTaps> | undefined;
  let responseTimer: number | undefined;
  function dispose() {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    taps?.dispose();
    window.clearTimeout(responseTimer);
    resize?.disconnect();
    intersection?.disconnect();
    canvas.removeEventListener('webglcontextlost', onLoss);
    controls?.dispose();
    effects?.dispose();
    surfaces?.dispose();
    release(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    const model = factories[id]();
    const home = model.camera;
    const space = id === 'aerospace-ops';
    const radius = new T.Vector3(...home.eye).distanceTo(new T.Vector3(...home.target));
    const camera = home.orthographicHeight
      ? new T.OrthographicCamera(-1, 1, 1, -1, 0.1, radius * 4)
      : new T.PerspectiveCamera(
          home.fov,
          home.aspect,
          radius * (id === 'smart-city' ? 0.015 : 0.002),
          radius * 9,
        );
    camera.position.set(...home.eye);
    const optics = createOptics(renderer, radius, new T.Vector3(...home.target), accent, id);
    effects = optics;
    // The campus shaders were designed with display-encoded vertex colours.
    // Convert once before compositing into the linear lighting buffer.
    if (id === 'smart-park')
      model.root.traverse((obj) => {
        if (
          !(obj instanceof T.Mesh || obj instanceof T.Points) ||
          !(obj.material instanceof T.ShaderMaterial)
        )
          return;
        if (obj.material.uniforms.pulse || obj.userData.inspection) return;
        const material = obj.material;
        material.fragmentShader =
          material.fragmentShader.replace(/void\s+main\s*\(/, 'void drawBuilding(') +
          '\nvoid main(){drawBuilding(); gl_FragColor=sRGBTransferEOTF(gl_FragColor);}';
      });
    scene.background = new T.Color(model.background);
    if (model.fog) scene.fog = new T.Fog(model.fog.color, model.fog.near, model.fog.far);
    const sun = new T.DirectionalLight(0xffffff, 2.1);
    sun.position.set(-40, 80, 32);
    scene.add(model.root, sun, new T.HemisphereLight(0xffffff, 0x6484c4, 1.35));

    const paths = new T.Group();
    scene.add(paths);
    const glow = lights(paths);
    const traffic =
      id === 'smart-park'
        ? model.anchors.map((point, i) => {
            const a = new T.Vector3(...point);
            const b = new T.Vector3(...model.anchors[(i + 1) % model.anchors.length]);
            const mid = a.clone().lerp(b, 0.5);
            mid.y += radius * 0.072;
            return signal(
              paths,
              new T.QuadraticBezierCurve3(a, mid, b),
              0x57dfff,
              radius * 0.00044,
              glow,
              0.84,
            );
          })
        : [];

    const telemetry = createTelemetry(paths, model, id, radius, accent);
    let hiddenPins = false;
    let style: SceneStyle = 'hologram';
    const orbit = new OrbitControls(camera, canvas);
    controls = orbit;
    orbit.target.set(...home.target);
    orbit.cursor.copy(orbit.target);
    orbit.minDistance = radius * 0.19;
    orbit.maxDistance = radius * 2;
    orbit.maxTargetRadius = radius * 0.53;
    orbit.minZoom = 0.56;
    orbit.maxZoom = 8;
    orbit.maxPolarAngle = space ? Math.PI : Math.PI * 0.483;
    orbit.screenSpacePanning = !!home.orthographicHeight;
    orbit.autoRotateSpeed = 0.78;
    orbit.rotateSpeed = 0.61;
    orbit.zoomSpeed = 1.12;
    orbit.update();
    orbit.saveState();
    orbit.addEventListener('start', onInput);
    const origin = new T.Vector3(...home.target);
    const azimuth = orbit.getAzimuthalAngle(),
      polar = orbit.getPolarAngle();
    const pan = new T.Vector3();
    let plan = false;
    let shotIndex = 0;
    let inCloseUp = false;
    function shootingCamera() {
      const lens = style === 'physical' && model.physicalView?.lens;
      if (!lens) return camera;
      return lens({
        yaw: orbit.getAzimuthalAngle() - azimuth,
        pitch: polar - orbit.getPolarAngle(),
        pan: pan.copy(orbit.target).sub(origin).toArray(),
        zoom: camera.zoom,
        aspect: width / height,
        plan,
      });
    }
    const projected = new T.Vector3();
    const layouts = pins.map(() => ({ x: 0, y: 0, visible: false, labelX: 0, labelY: 0 }));
    function positionPins(view: T.Camera) {
      const physical = style === 'physical' ? model.physicalView : null;
      const anchors = physical?.anchors ?? model.anchors;
      for (let i = 0; i < anchors.length; i++) {
        const pin = pins[i];
        if (!pin) continue;
        const item = layouts[i];
        projected.set(...anchors[i]).project(view);
        item.x = ((projected.x + 1) * width) / 2;
        item.y = ((1 - projected.y) * height) / 2;
        item.visible =
          projected.z >= -1 &&
          projected.z <= 1 &&
          item.x > 10 &&
          item.x < width - 10 &&
          item.y > 8 &&
          item.y < height - 5;
        if (space) {
          const local = new T.Vector3(...anchors[i]).applyMatrix4(view.matrixWorldInverse);
          const center = new T.Vector3(...(physical?.planet?.center ?? [0, -6, 0])).applyMatrix4(
            view.matrixWorldInverse,
          );
          if (
            local.z < center.z &&
            Math.hypot(local.x - center.x, local.y - center.y) < (physical?.planet?.radius ?? 118)
          )
            item.visible = false;
        }
        pin.style.visibility = item.visible ? '' : 'hidden';
        if (!item.visible) continue;
        pin.style.left = item.x + 'px';
        pin.style.top = item.y + 'px';
        const labelHalf = width < 390 ? 30 : 41;
        const stem = T.MathUtils.clamp(height * 0.08, 16, 33) + 5;
        const toolbarY = width < 390 ? 44 : 53;
        const fits = (y: number, x: number) =>
          y >= 14 &&
          y < height - 16 &&
          !(y < toolbarY && x < 246) &&
          !layouts.some(
            (q, j) =>
              j < i && q.visible && Math.abs(x - q.labelX) < labelHalf * 2 && Math.abs(y - q.labelY) < 29,
          );
        const x = T.MathUtils.clamp(item.x, labelHalf, width - labelHalf);
        const top = item.y - stem,
          bottom = item.y + stem;
        let below = false,
          offset = 0;
        if (!fits(top, x)) {
          if (fits(bottom, x)) below = true;
          else {
            // A horizontal shift can avoid another label while keeping the world pin in place.
            for (const dx of [labelHalf, -labelHalf, 1.6 * labelHalf, -1.6 * labelHalf]) {
              if (x + dx < labelHalf || x + dx > width - labelHalf) continue;
              if (fits(top, x + dx)) {
                offset = dx;
                break;
              }
              if (fits(bottom, x + dx)) {
                offset = dx;
                below = true;
                break;
              }
            }
          }
        }
        item.labelX = x + offset;
        item.labelY = below ? bottom : top;
        pin.classList.toggle('is-below', below);
        pin.style.setProperty('--label-offset', item.labelX - item.x + 'px');
      }
    }

    let width = 0,
      height = 0,
      dirty = true,
      visible = true;
    function resized() {
      width = host.clientWidth;
      height = host.clientHeight;
      if (!width || !height) return;
      const aspect = width / height;
      const limit = Math.sqrt(3200000 / (width * height));
      const scale = Math.min(limit, Math.max(width <= 840 ? 1.8 : 1.2, Math.min(window.devicePixelRatio, 2)));
      renderer.setSize(Math.round(width * scale), Math.round(height * scale), false);
      optics.resize(canvas.width, canvas.height);
      // Keep the vertical framing at the reference aspect, with a tighter crop for dashboard cards.
      const card = !host.closest(':modal.cockpit-model');
      const crop = card ? (id === 'smart-city' ? 0.62 : id === 'smart-park' ? 0.78 : 0.86) : 1;
      // A portrait phone needs a centre crop, especially for the panoramic city.
      const portrait = id === 'smart-city' ? 0.49 : id === 'smart-park' ? 0.54 : 0.75;
      const fit = Math.max(1, (home.aspect * Math.min(crop, aspect < 0.85 ? portrait : 1)) / aspect);
      if (camera instanceof T.OrthographicCamera) {
        const half = home.orthographicHeight! * fit * 0.5;
        camera.top = half;
        camera.bottom = -half;
        camera.right = half * aspect;
        camera.left = -camera.right;
      } else {
        camera.aspect = aspect;
        camera.fov =
          2 * T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(home.fov * 0.5)) * fit));
      }
      camera.updateProjectionMatrix();
      dirty = true;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let previous = 0,
      elapsed = 0;
    function clearInspection(cancelGesture = true) {
      window.clearTimeout(responseTimer);
      if (cancelGesture) taps?.cancel();
      model.inspection?.clear();
      optics.clearTap();
      dirty = true;
    }
    function inspect(point: T.Vector3) {
      if (style !== 'hologram' || !model.inspection) return;
      window.clearTimeout(responseTimer);
      // With motion reduced, show the result as one short, stationary highlight.
      const at = reduce.matches ? elapsed - 0.28 : elapsed;
      optics.tap(point, at);
      model.inspection.tap(point, at);
      dirty = true;
      responseTimer = window.setTimeout(() => clearInspection(false), reduce.matches ? 1050 : 4200);
      onInspect?.([point.x, point.y, point.z]);
    }
    if (model.inspection) {
      taps = watchTaps(canvas, (u, v) => {
        if (style !== 'hologram' || ended) return;
        const hit = optics.pick(u, v);
        if (hit) inspect(hit);
      });
    }
    orbit.addEventListener('change', () => {
      dirty = true;
    });
    function draw(now: number) {
      if (ended) return;
      frame = requestAnimationFrame(draw);
      if (!visible || !width || !height || document.hidden) {
        previous = 0;
        return;
      }
      const animating =
        orbit.autoRotate ||
        (!reduce.matches && (style === 'hologram' || model.update || (traffic.length && paths.visible)));
      if (!dirty && (!animating || now - previous < 30)) return;
      const dt = previous ? Math.min((now - previous) / 1000, 0.09) : 0;
      previous = now;
      if (!reduce.matches) elapsed += dt;
      orbit.update(dt);
      if (model.fog && scene.fog instanceof T.Fog) {
        const extra = Math.max(0, orbit.getDistance() - radius);
        scene.fog.near = model.fog.near + extra;
        scene.fog.far = model.fog.far + extra;
      }
      model.update?.(elapsed, dt);
      if (paths.visible) traffic.forEach((flow, i) => flow(elapsed * 0.26 + i * 0.37));
      telemetry.update(elapsed);
      const shot = shootingCamera();
      if (camera instanceof T.PerspectiveCamera && id.startsWith('smart-')) {
        const initial = radius * (id === 'smart-city' ? 0.015 : 0.002);
        const clip = style === 'physical' ? Math.min(initial, orbit.getDistance() * 0.023) : initial;
        if (camera.near !== clip) {
          camera.near = clip;
          camera.updateProjectionMatrix();
        }
      }
      optics.render(scene, shot, elapsed, orbit.getDistance());
      if (dirty) positionPins(shot);
      dirty = false;
    }

    surfaces = createSurfaces(id, model.root, () => {
      dirty = true;
      canvas.dataset.pbr = 'ready';
    });
    host.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', onLoss);
    resized();
    resize = new ResizeObserver(resized);
    resize.observe(host);
    intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      dirty = true;
    });
    intersection.observe(host);
    // Let the owner apply the active mode before the first paint.
    frame = requestAnimationFrame(draw);

    function rotate(yaw: number, pitch: number) {
      const sphere = new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      sphere.theta += yaw;
      sphere.phi += pitch;
      camera.position.setFromSpherical(sphere).add(orbit.target);
      orbit.update();
    }

    return {
      dispose,
      rotate,
      inspectAnchor(index: number) {
        const position = model.anchors[index];
        if (position) inspect(new T.Vector3(...position));
        else clearInspection();
      },
      closeUp() {
        const list = closeUps[id];
        if (style !== 'physical' || !list?.length) return;
        const shot = list[shotIndex];
        shotIndex = (shotIndex + 1) % list.length;
        inCloseUp = true;
        plan = false;
        orbit.autoRotate = false;
        orbit.reset();
        if ('eye' in shot) {
          orbit.target.set(...shot.target);
          camera.position.set(...shot.eye);
        } else {
          const offset = new T.Vector3(...(shot.pan ?? [0, 0, 0]));
          orbit.target.add(offset);
          camera.position.add(offset);
          rotate(shot.yaw, shot.pitch);
          camera.zoom = shot.zoom;
          camera.updateProjectionMatrix();
        }
        orbit.update();
        dirty = true;
      },
      reset(top = false) {
        clearInspection();
        inCloseUp = false;
        shotIndex = 0;
        plan = top;
        orbit.autoRotate = false;
        orbit.reset();
        if (top) {
          // The energy site is rectangular and sits diagonally in its original camera.
          // Align the site axes with the viewport for a complete plan view.
          rotate(id === 'smart-energy' ? -orbit.getAzimuthalAngle() : 0, -orbit.getPolarAngle() + 0.015);
          // The narrower diagonal of the plan needs extra room from above.
          if (camera instanceof T.OrthographicCamera) {
            camera.zoom = space ? 0.58 : id === 'ai-compute' ? 0.6 : 0.73;
            camera.updateProjectionMatrix();
          } else {
            camera.position
              .sub(orbit.target)
              .multiplyScalar(id === 'smart-park' ? 1.7 : id === 'smart-energy' ? 1.83 : 1.34)
              .add(orbit.target);
            orbit.update();
          }
        }
        dirty = true;
      },
      zoom(factor: number) {
        if (camera instanceof T.OrthographicCamera) {
          camera.zoom = T.MathUtils.clamp(camera.zoom * factor, orbit.minZoom, orbit.maxZoom);
          camera.updateProjectionMatrix();
        } else camera.position.sub(orbit.target).divideScalar(factor).add(orbit.target);
        orbit.update();
        dirty = true;
      },
      setStyle(palette: ScenePalette | null, next: SceneStyle) {
        orbit.minDistance = radius * (next === 'physical' ? closestRange(id) : 0.19);
        if (next !== style && (inCloseUp || orbit.getDistance() < orbit.minDistance)) {
          orbit.reset();
          inCloseUp = false;
          shotIndex = 0;
          plan = false;
        }
        if (style !== next) clearInspection();
        style = next;
        paths.visible = !hiddenPins && style === 'hologram';
        optics.setStyle(palette, style);
        model.setStyle?.(palette, style, () => {
          dirty = true;
        });
        surfaces?.bind(style === 'physical');
        telemetry.setStyle(palette, style);
        dirty = true;
      },
      setMotion(tour: boolean, hidden: boolean) {
        hiddenPins = hidden;
        paths.visible = !hidden && style === 'hologram';
        orbit.autoRotate = tour;
        dirty = true;
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
