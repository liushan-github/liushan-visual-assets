// Local stdio only. Tool arguments never become shell commands or file paths.
import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';
import { resources, resourceFields, resourceItems, generateResource } from './resources.mjs';
import {
  AGENT_SKILLS,
  THEME_PRESETS,
  createRecipe,
  executeAgentSkill,
  executeRecipe,
  recipeSchema,
  validatePrompt,
} from './engine.mjs';

const { components, scenarios } = JSON.parse(
  readFileSync(new URL('../references/manifest.json', import.meta.url), 'utf8'),
);
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const kinds = ['title', 'scene', 'component'];
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const tools = [
  {
    name: 'aether_catalog',
    description:
      '列出大屏技能、主题、行业及资源数量。传 kind 或 query 搜索本包的标题、3D 场景和组件，支持 ID、变体或中文名称，每页最多 20 项。',
    annotations,
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', maxLength: 100 },
        kind: { type: 'string', enum: kinds },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'aether_generate',
    description:
      '用 prompt 或 recipe 生成大屏 TSX、JSON 或配方。也可单独传 title（可带 text、render）或 scene（可带 mode）生成 TSX 或 JSON。ID 见 aether_catalog。',
    annotations,
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        prompt: recipeSchema.properties.prompt,
        ...resourceFields,
        skillId: recipeSchema.properties.skillId,
        recipe: {
          type: 'object',
          properties: recipeSchema.properties,
          additionalProperties: false,
          required: recipeSchema.required,
        },
        format: { type: 'string', enum: ['tsx', 'json', 'recipe'], default: 'tsx' },
      },
    },
  },
];
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
function run(name, args) {
  const fields = tools.find((t) => t.name === name).inputSchema.properties;
  if (!object(args) || Object.keys(args).some((k) => !Object.hasOwn(fields, k)))
    throw new Error('参数名称无效。');
  if (name === 'aether_catalog') {
    const { query, kind, offset = 0 } = args;
    if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('offset 应为非负整数。');
    if (kind !== undefined && !kinds.includes(kind)) throw new Error('kind 应为 title、scene 或 component。');
    if (query === undefined && kind === undefined)
      return {
        skills: AGENT_SKILLS.map(({ id, cnName, triggers }) => ({ id, cnName, command: triggers[0] })),
        themes: THEME_PRESETS.map(({ id, cnName }) => ({ id, cnName })),
        scenarios,
        componentCount: components.length,
        titleCount: resources().titles.length,
        sceneCount: resources().scenes.length,
        titleFormat: resources().titleFormat,
      };
    if (query !== undefined && (typeof query !== 'string' || query.length > 100))
      throw new Error('query 应为不超过 100 个字符的文本。');
    const keyword = query?.trim().toLowerCase() ?? '';
    const matches = [
      ...resourceItems(),
      ...components.map(({ id, cnName, variant, category, componentName }) => ({
        kind: 'component',
        id,
        cnName,
        variant,
        category,
        componentName,
      })),
    ].filter(
      (c) =>
        (!kind || c.kind === kind) &&
        [c.id, c.category, c.cnName, c.variant, c.componentName].join(' ').toLowerCase().includes(keyword),
    );
    return { total: matches.length, offset, items: matches.slice(offset, offset + 20) };
  }
  const view = generateResource(args);
  if (view !== undefined) return view;
  const { format = 'tsx', recipe, prompt, skillId } = args;
  if (!['tsx', 'json', 'recipe'].includes(format)) throw new Error('format 应是 tsx、json 或 recipe。');
  if (recipe !== undefined && (prompt !== undefined || skillId !== undefined))
    throw new Error('请单独提供 recipe，或提供 prompt 和可选的 skillId。');
  const result =
    recipe === undefined
      ? executeAgentSkill(validatePrompt(prompt, skillId), skillId)
      : executeRecipe(recipe);
  return format === 'recipe'
    ? createRecipe(result)
    : format === 'tsx'
      ? result.generatedTsx
      : result.toolOutputJson;
}
const respond = (id, payload) =>
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...payload }) + '\n');
const error = (id, code, message) => respond(id, { error: { code, message } });
let initialized = false;
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    error(null, -32700, 'Parse error');
    continue;
  }
  if (!object(req) || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    error(null, -32600, 'Invalid Request');
    continue;
  }
  const { id, method, params = {} } = req;
  if (id === undefined) continue; // Notifications, including initialized and cancelled.
  if (typeof id !== 'string' && !Number.isSafeInteger(id)) {
    error(null, -32600, 'Invalid id');
    continue;
  }
  if (!object(params)) {
    error(id, -32602, 'Invalid params');
    continue;
  }
  if (method === 'initialize') {
    if (typeof params.protocolVersion !== 'string') {
      error(id, -32602, 'Missing protocolVersion');
      continue;
    }
    initialized = true;
    respond(id, {
      result: {
        protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'aether-dv-ui', version: '1.0.0' },
      },
    });
  } else if (method === 'ping') respond(id, { result: {} });
  else if (!initialized) error(id, -32002, 'Initialize first');
  else if (method === 'tools/list') respond(id, { result: { tools } });
  else if (method === 'tools/call') {
    if (!tools.some((t) => t.name === params.name)) {
      error(id, -32602, 'Unknown tool');
      continue;
    }
    let text,
      isError = false;
    try {
      const value = run(params.name, params.arguments === undefined ? {} : params.arguments);
      text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    } catch (e) {
      isError = true;
      text = e.message;
    }
    respond(id, { result: { content: [{ type: 'text', text }], isError } });
  } else error(id, -32601, 'Method not found');
}
