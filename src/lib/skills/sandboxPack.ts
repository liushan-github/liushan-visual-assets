import { strFromU8, strToU8, unzipSync } from 'fflate';
import templates from '../../../scripts/skills/sandbox/templates.json';
import { scenes } from '../../components/sandbox/scenes';
import { closeUps, closestRange } from '../../components/sandbox/three/closeUps';
import { maps } from '../../assets/pbr/maps';
import sunset from '../../assets/pbr/sunset-ggx.jpg';
import studio from '../../assets/pbr/studio-ggx.jpg';
import leafColor from '../../assets/pbr/park-leaf-diff.jpg';
import leafNormal from '../../assets/pbr/park-leaf-nor.jpg';
import leafAlpha from '../../assets/pbr/park-leaf-alpha.jpg';
import blue from '../../assets/terrain/blue.jpg';
import clouds from '../../assets/terrain/clouds.jpg';
import night from '../../assets/terrain/blackMarble.jpg';
import elevation from '../../assets/terrain/elevation.jpg';

type SceneId = keyof typeof templates.scenes;
const groups = ['road', 'concrete', 'steel', 'grass', 'bark', 'pavers', 'foil', 'powder', 'brushed'];
const channels = ['color', 'normal', 'arm'];
const layerNames = maps.map((layer, i) => layer.map((_, j) => groups[i] + '-' + channels[j] + '.jpg'));

function decode(base64: string) {
  const raw = atob(base64);
  const data = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
  return data;
}

// These imports are shared with the actual scene viewer. When exporting from
// dist/index.html we read its embedded bytes directly, even with no server.
async function readImage(src: string, name: string) {
  if (src.startsWith('data:')) return decode(src.slice(src.indexOf(',') + 1));
  const response = await fetch(src);
  if (!response.ok) throw new Error('无法读取沙盘贴图 ' + name);
  return new Uint8Array(await response.arrayBuffer());
}

function selectTextures(ids: SceneId[]) {
  const images = new Map<string, string>();
  for (const id of ids) {
    const config = templates.scenes[id];
    for (const layer of config.layers) {
      layerNames[layer].forEach((name, channel) => images.set(name, maps[layer][channel]));
    }
    if (id === 'ai-compute') images.set('studio-ggx.jpg', studio);
    else if (config.layers.length) images.set('sunset-ggx.jpg', sunset);
    if ('leaves' in config) {
      images.set('park-leaf-diff.jpg', leafColor);
      images.set('park-leaf-nor.jpg', leafNormal);
      images.set('park-leaf-alpha.jpg', leafAlpha);
    }
    if ('terrain' in config) {
      images.set('blue.jpg', blue);
      images.set('clouds.jpg', clouds);
      images.set('blackMarble.jpg', night);
      if (id === 'cyber-sec') images.set('elevation.jpg', elevation);
    }
  }
  return images;
}

// Static ESM imports let the consumer's bundler rewrite each path for its own
// base URL. The renderer decodes only its active layers, indexed by shader ID.
function texturesModule(names: string[]) {
  const imports = names.map((name, i) => 'import pic' + i + ' from "./textures/' + name + '";');
  const entries = names.map((name, i) => '  "' + name + '": url(pic' + i + ')');
  const layers = layerNames.map((row) =>
    row.filter((name) => names.includes(name)).map((name) => 'assets["' + name + '"]'),
  );
  return (
    imports.join('\n') +
    '\nconst url = image => typeof image === "string" ? image : image.src;\n' +
    'export const assets = {\n' +
    entries.join(',\n') +
    '\n};\n' +
    'export const maps = [\n' +
    layers.map((row) => '  [' + row.join(', ') + ']').join(',\n') +
    '\n];\n'
  );
}

function selectionModule(ids: SceneId[]) {
  const list = ids.map((id) => ({ id, name: scenes[id].name, accent: scenes[id].accent }));
  const cameras = Object.fromEntries(ids.map((id) => [id, closeUps[id]]));
  const ranges = Object.fromEntries(ids.map((id) => [id, closestRange(id)]));
  const loaders = ids.map(
    (id) =>
      '  "' + id + '": () => import("./' + id + '.js").then(m => m.' + templates.scenes[id].factory + ')',
  );
  return (
    'export const SANDBOX_SCENES = ' +
    JSON.stringify(list) +
    ';\n' +
    'export const closeUps = ' +
    JSON.stringify(cameras) +
    ';\n' +
    'const ranges = ' +
    JSON.stringify(ranges) +
    ';\n' +
    'export const closestRange = id => ranges[id];\n' +
    'export const loaders = {\n' +
    loaders.join(',\n') +
    '\n};\n'
  );
}

export async function addSandboxes(
  files: Record<string, Uint8Array>,
  sceneIds: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  if (!sceneIds.length) return;
  for (const id of sceneIds) {
    if (!Object.prototype.hasOwnProperty.call(templates.scenes, id)) throw new Error('未知沙盘场景 ' + id);
  }
  const ids = [...new Set(sceneIds)] as SceneId[];
  const images = selectTextures(ids);
  const include = new Set(['index.d.ts', 'THREE-LICENSE.txt']);
  if (images.has('blue.jpg')) include.add('terrain-credits.md');
  if (images.has('brushed-color.jpg')) include.add('pbr-credits.md');
  const deps: Record<string, string[]> = templates.dependencies;
  function collect(file: string) {
    if (include.has(file)) return;
    include.add(file);
    deps[file].forEach(collect);
  }
  collect('index.js');
  for (const id of ids) collect(id + '.js');
  const code = unzipSync(decode(templates.archive), { filter: (entry) => include.has(entry.name) });
  const variant = ids.map((id) => JSON.stringify(id)).join(' | ');
  code['index.d.ts'] = strToU8(strFromU8(code['index.d.ts']).replace('__SCENE_IDS__', variant));
  code['selection.js'] = strToU8(selectionModule(ids));
  code['textures.js'] = strToU8(texturesModule([...images.keys()]));
  for (const [name, data] of Object.entries(code)) files['sandbox/' + name] = data;

  let done = 0;
  for (const [name, src] of images) {
    const bytes = await readImage(src, name);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('沙盘贴图无效 ' + name);
    files['sandbox/textures/' + name] = bytes;
    onProgress?.(++done, images.size);
    if (done % 4 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
