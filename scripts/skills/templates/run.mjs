#!/usr/bin/env node
import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { generateResource, listResources, resourceFields } from './resources.mjs';
import {
  AGENT_SKILLS,
  createRecipe,
  executeAgentSkill,
  executeRecipe,
  parseRecipe,
  recipeLimit,
  validatePrompt,
} from './engine.mjs';

const help = `柳杉可视化素材库 · Node.js 18+

  node scripts/run.mjs --list
  node scripts/run.mjs --prompt "/dv-chart 仪表盘 83%" --out Gauge.tsx
  node scripts/run.mjs --prompt "园区运营" --skill aether-screen-scaffold --format recipe --out recipe.json
  node scripts/run.mjs --input recipe.json --format json
  node scripts/run.mjs --resources
  node scripts/run.mjs --title main-design-001 --text "园区监控" --out Banner.tsx
  node scripts/run.mjs --scene smart-park --mode hologram --out Campus.tsx

  --list                  列出技能 ID、命令、用途与示例，输出 JSON
  --resources             列出本包包含的标题素材与 3D 场景，输出 JSON
  --title ID              SVG 标题组件，可选 --text 文案
  --scene ID              沙盘组件，可选 --mode physical|hologram
  --prompt 文本           自动识别技能，可使用 /dv- 命令
  --skill 技能ID          与 --prompt 合用，指定运行技能
  --input 配方路径        重放工作台配方，使用 - 从标准输入读取
  --format tsx|json|recipe 默认输出 TSX，也可选择解析结果或可重放的配方
  --out 路径              默认写入标准输出，路径 - 也表示标准输出
  --force                 允许覆盖 --out 指定的文件
  --help                  显示帮助

资源命令支持 tsx 或 json，使用 --resources 列出的 ID。也可使用 --prompt "/dv-title ID 文案"
或 --prompt "/dv-scene ID 全息"。生成的 TSX 使用 @aether-dv/ui，命令行工具本身无需安装依赖。`;

function options(args) {
  const flags = ['help', 'list', 'resources', 'force'];
  const values = ['prompt', 'skill', 'input', 'format', 'out', ...Object.keys(resourceFields)];
  const opts = Object.create(null);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const match = /^--([a-z]+)(?:=([\s\S]*))?$/.exec(arg);
    if (!match || !(flags.includes(match[1]) || values.includes(match[1]))) {
      throw new Error(`未知参数 ${arg}，可用 --help 查看用法。`);
    }
    const [, name, inline] = match;
    if (name in opts) throw new Error(`不允许重复传入 --${name}。`);
    if (flags.includes(name)) {
      if (inline !== undefined) throw new Error(`--${name} 不接受参数值。`);
      opts[name] = true;
    } else {
      const value = inline ?? args[++i];
      if (!value || (inline === undefined && value.startsWith('--')))
        throw new Error(`--${name} 缺少参数值。`);
      opts[name] = value;
    }
  }
  if (opts.help) return opts;
  if (
    [opts.list, opts.resources, opts.input, opts.prompt, opts.title, opts.scene].filter(Boolean).length !== 1
  ) {
    throw new Error(
      '请指定 --list、--resources、--prompt、--input、--title 或 --scene 中的一项。可用 --help 查看用法。',
    );
  }
  if (opts.skill && !opts.prompt) throw new Error('--skill 只能与 --prompt 合用。');
  if (opts.force && (!opts.out || opts.out === '-')) throw new Error('--force 需要明确的 --out 文件路径。');
  const listing = opts.list || opts.resources;
  opts.format ??= listing ? 'json' : 'tsx';
  if (listing && opts.format !== 'json') throw new Error('--list 和 --resources 仅支持输出 JSON。');
  if (listing && (opts.text || opts.render || opts.mode)) throw new Error('列出清单时不能指定生成参数。');
  if (!['tsx', 'json', 'recipe'].includes(opts.format))
    throw new Error('--format 请使用 tsx、json 或 recipe。');
  return opts;
}

async function readRecipe(path) {
  const stream = path === '-' ? process.stdin : createReadStream(path);
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > recipeLimit) throw new Error(`配方文件不能超过 ${recipeLimit / 1024} KB。`);
    chunks.push(chunk);
  }
  return parseRecipe(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
}

async function generate(opts) {
  if (opts.resources) return JSON.stringify(listResources(), null, 2);
  if (opts.list) {
    return JSON.stringify(
      AGENT_SKILLS.map(({ id, cnName, version, triggers, description, samplePrompts }) => ({
        id,
        cnName,
        version,
        command: triggers[0],
        description,
        samplePrompts,
      })),
      null,
      2,
    );
  }
  const view = generateResource(opts);
  if (view !== undefined) return view;
  const result = opts.input
    ? executeRecipe(await readRecipe(opts.input))
    : executeAgentSkill(validatePrompt(opts.prompt, opts.skill), opts.skill);
  if (opts.format === 'json') return result.toolOutputJson;
  if (opts.format === 'recipe') return JSON.stringify(createRecipe(result), null, 2);
  return result.generatedTsx;
}

try {
  const opts = options(process.argv.slice(2));
  const text = opts.help ? help : await generate(opts);
  const output = text.endsWith('\n') ? text : text + '\n';
  if (opts.help || !opts.out || opts.out === '-') process.stdout.write(output);
  else await writeFile(opts.out, output, { flag: opts.force ? 'w' : 'wx' });
} catch (error) {
  const message =
    error.code === 'EEXIST' ? `文件 ${error.path} 已存在。确认替换时才使用 --force。` : error.message;
  console.error('柳杉可视化素材库 CLI · ' + message);
  process.exitCode = 1;
}
