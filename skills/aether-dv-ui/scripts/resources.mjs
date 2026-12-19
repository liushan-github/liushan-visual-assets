// The selected IDs are data. Only fixed module and component names from this
// file can enter generated code. Never import a path supplied by a tool user.
import { readFileSync } from 'node:fs';

const titleComponents = { main: 'DvMainTitle', section: 'DvSectionTitle', framed: 'DvFramedTitle' };
const renderModes = ['code'];
const sceneModes = ['physical', 'hologram'];
const validID = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]*$/.test(id);
const validName = (name) => typeof name === 'string' && name.trim();
let selected;

export function resources() {
  if (selected) return selected;
  let file;
  try {
    file = readFileSync(new URL('../references/resources.json', import.meta.url), 'utf8');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return (selected = { schemaVersion: '1.0', titleFormat: null, titles: [], scenes: [] });
  }
  const { schemaVersion, titleFormat, titles, scenes } = JSON.parse(file);
  if (
    schemaVersion !== '1.0' ||
    !Array.isArray(titles) ||
    !Array.isArray(scenes) ||
    (titles.length && !renderModes.includes(titleFormat)) ||
    !titles.every(
      (t) =>
        validID(t.id) &&
        validName(t.name) &&
        Object.hasOwn(titleComponents, t.category) &&
        titleComponents[t.category] === t.component,
    ) ||
    !scenes.every((s) => validID(s.id) && validName(s.name))
  ) {
    throw new Error('references/resources.json 格式有误，请重新导出 Skill 包。');
  }
  return (selected = { schemaVersion, titleFormat: titles.length ? titleFormat : null, titles, scenes });
}

export function listResources() {
  const { titles, scenes } = resources();
  const examples = [];
  if (titles.length) examples.push('node scripts/run.mjs --title ' + titles[0].id + ' --text "运行总览"');
  if (scenes.length) examples.push('node scripts/run.mjs --scene ' + scenes[0].id + ' --mode hologram');
  return {
    ...resources(),
    examples,
    ...(!examples.length && { message: '这是轻量包。请在工作台选择标题或 3D 沙盘后重新导出。' }),
  };
}

export function resourceItems() {
  const { titles, scenes } = resources();
  return [
    ...titles.map(({ id, name, category, component }) => ({
      kind: 'title',
      category,
      id,
      variant: id,
      cnName: name,
      componentName: component,
    })),
    ...scenes.map(({ id, name }) => ({
      kind: 'scene',
      category: 'sandbox',
      id,
      cnName: name,
      componentName: 'DvSandbox',
    })),
  ];
}

export const resourceFields = {
  title: { type: 'string', description: '已打包标题 ID，可在 aether_catalog 用 kind=title 检索。' },
  text: { type: 'string', maxLength: 4000, description: '标题文案' },
  render: { type: 'string', enum: renderModes },
  scene: { type: 'string', description: '已打包 3D 场景 ID，可在 aether_catalog 用 kind=scene 检索。' },
  mode: { type: 'string', enum: sceneModes },
};

function parseCommand(prompt) {
  if (typeof prompt !== 'string') return;
  const match = /^\s*\/dv-(title|scene)(?=\s|$)/i.exec(prompt);
  if (!match) return;
  if (Array.from(prompt).length > 4000) throw new Error('需求不能超过 4000 个字符。');
  const kind = match[1].toLowerCase();
  const body = prompt.slice(match[0].length).trim();
  const id = body.match(/^[\w-]+/)?.[0];
  if (!id) throw new Error('请在 /dv-' + kind + ' 后指定已打包的 ID。');
  const args = { [kind]: id };
  const tail = body.slice(id.length).replace(/^[\s,，]+/, '');
  if (kind === 'scene') {
    const mode = tail
      .replace(/模式[。.]?$/, '')
      .trim()
      .toLowerCase();
    if (mode) args.mode = mode === '全息' ? 'hologram' : mode === '实景' ? 'physical' : mode;
  } else {
    const prefix = /^(code|cutout|矢量|切图)(?:[\s,，]+|$)/i.exec(tail);
    if (prefix) {
      const mode = prefix[1].toLowerCase();
      args.render = mode === '矢量' ? 'code' : mode === '切图' ? 'cutout' : mode;
    }
    const text = tail.slice(prefix?.[0].length ?? 0).trim();
    if (text) args.text = /^(?:标题|文案)?\s*[「“"]([\s\S]*)[」”"]$/.exec(text)?.[1] ?? text;
  }
  return args;
}

function select(kind, id) {
  const isTitle = kind === 'title';
  const label = isTitle ? '标题' : '场景';
  if (!validID(id)) throw new Error('请指定有效的' + label + ' ID。');
  const item = (isTitle ? resources().titles : resources().scenes).find((row) => row.id === id);
  if (!item)
    throw new Error(
      '当前包未包含' + label + ' ' + id + '。请用 --resources 查看清单，或在工作台选中后重新导出。',
    );
  return item;
}

function resolveView(args) {
  const { title, scene, text, render, mode } = args;
  if (title !== undefined) {
    if (scene !== undefined || mode !== undefined) throw new Error('标题和场景不能同时指定。');
    const item = select('title', title);
    const renderMode = render === undefined ? 'code' : render;
    if (!renderModes.includes(renderMode)) throw new Error('标题仅支持 SVG 代码版，render 请使用 code。');
    if (text !== undefined && (typeof text !== 'string' || Array.from(text).length > 4000))
      throw new Error('文案应为不超过 4000 字符的文本。');
    return {
      kind: 'title',
      id: title,
      name: item.name,
      component: titleComponents[item.category],
      importPath: '@aether-dv/ui/titles',
      exportName: 'AetherTitle',
      props: { variant: title, renderMode, ...(text !== undefined && { title: text }) },
    };
  }
  if (scene === undefined || text !== undefined || render !== undefined)
    throw new Error('text 与 render 只能用于标题，mode 只能用于场景。');
  const item = select('scene', scene);
  if (mode !== undefined && !sceneModes.includes(mode)) throw new Error('mode 必须是 physical 或 hologram。');
  return {
    kind: 'scene',
    id: scene,
    name: item.name,
    component: 'DvSandbox',
    importPath: '@aether-dv/ui/sandbox',
    exportName: 'AetherScene',
    props: { scene, mode: mode ?? 'physical', style: { height: 500 } },
  };
}

function tsx({ kind, exportName, component, importPath, props }) {
  // Escaped JS literals in expression containers preserve text containing
  // quotes, angle brackets, braces or line breaks without creating markup.
  const attr = Object.entries(props)
    .map(([key, value]) => key + '={' + JSON.stringify(value).replace(/</g, '\\u003c') + '}')
    .join(' ');
  return `import type { ComponentProps } from 'react';
import { ${component} } from '${importPath}';

type Props = Omit<ComponentProps<typeof ${component}>, '${kind === 'title' ? 'variant' : 'scene'}'>;

export function ${exportName}(props: Props = {}) {
  return <${component} ${attr} {...props} />;
}`;
}

// Return undefined for the normal prompt and recipe paths.
export function generateResource(args) {
  const command = parseCommand(args.prompt);
  const options = Object.keys(resourceFields).filter((key) => args[key] !== undefined);
  if (!command && !options.length) return;
  if (
    args.recipe !== undefined ||
    args.skillId !== undefined ||
    args.skill !== undefined ||
    args.input !== undefined ||
    (!command && args.prompt !== undefined)
  ) {
    throw new Error('请单独指定标题或场景，不要与技能、配方或普通需求组合。');
  }
  if (command && options.some((key) => key === 'title' || key === 'scene' || key in command))
    throw new Error('资源参数重复或相互冲突。');
  if (args.format !== undefined && args.format !== 'tsx' && args.format !== 'json')
    throw new Error('资源仅支持 tsx 或 json。');
  const view = resolveView({ ...args, ...command });
  return args.format === 'json' ? JSON.stringify(view, null, 2) : tsx(view);
}
