// Browser-side build helper. Bakes instance transforms so DCC editors do not need
// EXT_mesh_gpu_instancing or the custom per-instance color attribute.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { factories } from '../../src/components/sandbox/three/models';

function expand(mesh) {
  const source = mesh.geometry;
  const attrs = source.attributes;
  const count = attrs.position.count;
  const per = source.index?.count ?? count;
  const size = count * mesh.count;
  const xyz = new Float32Array(3 * size),
    colors = new Float32Array(3 * size);
  const indices = new Uint32Array(per * mesh.count);
  const uv = mesh.material.map && attrs.uv ? new Float32Array(size * 2) : null;
  const matrix = new T.Matrix4(),
    tint = new T.Color(),
    color = new T.Color(),
    shade = new T.Color();
  const position = new T.Vector3(),
    normal = new T.Vector3(),
    normalMatrix = new T.Matrix3();
  const sun = new T.Vector3(-40, 80, 32).normalize();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    normalMatrix.getNormalMatrix(matrix);
    if (mesh.instanceColor) mesh.getColorAt(i, tint);
    for (let j = 0; j < count; j++) {
      const offset = i * count + j;
      position
        .fromBufferAttribute(attrs.position, j)
        .applyMatrix4(matrix)
        .toArray(xyz, offset * 3);
      color.copy(tint);
      if (attrs.color && mesh.material.vertexColors) {
        shade.fromBufferAttribute(attrs.color, j);
        if (mesh.material.isShaderMaterial) shade.convertSRGBToLinear();
        color.multiply(shade);
      }
      if (mesh.material.isMeshLambertMaterial) {
        normal.fromBufferAttribute(attrs.normal, j).applyNormalMatrix(normalMatrix);
        color.multiplyScalar(0.37 + 0.67 * Math.max(0, normal.dot(sun)));
      }
      color.toArray(colors, offset * 3);
      if (uv) {
        uv[offset * 2] = attrs.uv.getX(j);
        uv[offset * 2 + 1] = attrs.uv.getY(j);
      }
    }
    for (let j = 0; j < per; j++) indices[i * per + j] = i * count + (source.index?.getX(j) ?? j);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  if (uv) geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  const copy = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      map: mesh.material.map,
      side: mesh.material.side,
      transparent: mesh.material.transparent,
      opacity: mesh.material.opacity,
      depthWrite: mesh.material.depthWrite,
    }),
  );
  copy.name = mesh.name;
  copy.applyMatrix4(mesh.matrix);
  return copy;
}

function facade(geometry) {
  const cells = geometry.getAttribute('cells');
  if (!cells) return null;
  const uv = new Float32Array(cells.count * 2);
  for (let i = 0; i < cells.count; i++) {
    uv[i * 2] = cells.getX(i) / 16;
    uv[i * 2 + 1] = cells.getY(i) / 16;
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.deleteAttribute('cells');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7593ac';
  ctx.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 256; j++) {
    ctx.fillStyle = (j * 73) % 113 < 18 ? '#a1faff' : '#fafbff';
    ctx.fillRect((j % 16) * 32 + 2, Math.floor(j / 16) * 32 + 4, 28, 24);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function prepare(model) {
  const runtimeOnly = [];
  model.root.traverse((node) => {
    if (node.userData.runtimeOnly) runtimeOnly.push(node);
  });
  runtimeOnly.forEach((node) => node.removeFromParent());
  const objects = [];
  model.root.updateMatrixWorld(true);
  model.root.traverse((node) => objects.push(node));
  for (let mesh of objects) {
    if (!mesh.geometry) continue;
    if (
      mesh.isPoints ||
      mesh.isSprite ||
      mesh.material.blending === T.AdditiveBlending ||
      (mesh.material.isShaderMaterial && mesh.material.side === T.BackSide)
    ) {
      mesh.removeFromParent();
      continue;
    }
    if (mesh.isInstancedMesh) {
      const replacement = expand(mesh);
      mesh.parent.add(replacement);
      mesh.removeFromParent();
      mesh = replacement;
    }
    const { geometry, material } = mesh;
    if (material.isShaderMaterial) {
      const surface = material.uniforms.surface?.value;
      mesh.material = new T.MeshBasicMaterial({
        vertexColors: !!geometry.attributes.color,
        side: material.side,
        map: surface ?? facade(geometry),
      });
    } else if (!Array.isArray(material) && !material.isMeshBasicMaterial) {
      mesh.material = new T.MeshBasicMaterial({
        vertexColors: material.vertexColors,
        color: material.color,
        transparent: material.transparent,
        opacity: material.opacity,
        side: material.side,
      });
    }
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (!materials.some((m) => m.map)) geometry.deleteAttribute('uv');
    const color = geometry.attributes.color;
    if (color) {
      const sample = new T.Color();
      // Preserve precision for dark blue shades.
      const linear = new Float32Array(color.count * 3);
      for (let i = 0; i < linear.length; i++) {
        const v = color.array[i];
        linear[i] = T.MathUtils.clamp(
          material.isShaderMaterial ? sample.setRGB(v, v, v).convertSRGBToLinear().r : v,
          0,
          1,
        );
      }
      geometry.setAttribute('color', new T.BufferAttribute(linear, 3));
    }
    geometry.deleteAttribute('lineDistance');
  }
  const { eye, target, orthographicHeight: h, fov, aspect } = model.camera;
  // The current exporter doubles right and top for xmag and ymag.
  const camera = h
    ? new T.OrthographicCamera((-h * aspect) / 4, (h * aspect) / 4, h / 4, -h / 4, 0.1, 8000)
    : new T.PerspectiveCamera(fov, aspect, 1, 8000);
  camera.position.set(...eye);
  camera.lookAt(...target);
  camera.name = 'Default';
  model.root.add(camera);
  model.root.userData = { ...model.root.userData, anchors: model.anchors, background: model.background };
}

window.modelIds = Object.keys(factories);
window.bake = async (id) => {
  const model = factories[id]();
  model.update?.(0, 0);
  prepare(model);
  const data = await new GLTFExporter().parseAsync(model.root, { binary: true });
  const loaded = await new GLTFLoader().parseAsync(data, '');
  let triangles = 0;
  loaded.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.isInstancedMesh) throw Error('Unexpected instance');
    triangles += (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3;
    const { min, max } = new T.Box3().setFromObject(obj);
    for (const v of [...min, ...max]) if (!Number.isFinite(v)) throw Error('Invalid geometry');
  });
  if (triangles < 1000 || loaded.cameras.length !== 1) throw Error('Incomplete model ' + id);
  const a = document.createElement('a');
  a.download = id + '.glb';
  a.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
  a.click();
  return { id, triangles, bytes: data.byteLength };
};
