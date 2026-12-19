# 外部调用

在解压出的 `aether-dv-ui` 目录执行以下 Node 命令。所有运行逻辑都在本地，脚本不需要 API 密钥。CLI 结果以 UTF-8 写入标准输出。只有明确传入 `--out` 时才写文件，已存在的文件需要显式传入 `--force` 才能覆盖。

## 项目级安装

把解压后的完整 aether-dv-ui 目录放在项目对应的位置，重新打开项目会话。更新时先保留旧目录备份，再完整换入新目录，避免混用不同的清单和资源。

| 客户端 | 项目内位置 | 调用示例 |
| --- | --- | --- |
| Codex | `.agents/skills/aether-dv-ui/` | `$aether-dv-ui 列出包内标题和 3D 场景` |
| Claude Code | `.claude/skills/aether-dv-ui/` | `/aether-dv-ui 列出包内标题和 3D 场景` |
| Cursor | `.cursor/skills/aether-dv-ui/` | `使用 aether-dv-ui，列出包内标题和 3D 场景` |

客户端自身的模型对话需要可用的账号和网络。只运行本地生成命令无需登录。使用项目技能与手动配置 MCP 是两种独立的接入方式。

## 按需导出的标题和沙盘

`node scripts/run.mjs --resources` 列出资源。示例仅在相应 ID 已选时适用，未收录的款式不会回退到其他样式。资源输出支持 tsx 和 json。标题与场景分别生成文件，保留 assets/ui 的所有内容。
 
```sh
node scripts/run.mjs --title main-design-001 --text "园区运行" --out Header.tsx
node scripts/run.mjs --scene smart-park --mode hologram --out Park.tsx
```

MCP 查询示例为 `aether_catalog({"kind":"title","query":"main-design"})`、`aether_catalog({"kind":"scene"})`。生成示例为 `aether_generate({"title":"main-design-001","text":"运行监测"})`、`aether_generate({"scene":"smart-park","mode":"hologram"})`。沙盘请在支持 WebGL 2 的浏览器中运行。

团队可在工作台「按需打包 → 导入清单」选择 references/resources.json，恢复同一组选项。清单只包含选择，实际交付时请分享完整 ZIP。

## 选择场景和主题

有多个行业词时用场景 ID 确认模板。可选 smart-city、smart-park、smart-energy、aerospace-ops、ai-compute 和 cyber-sec。主题 ID 包括 cyber-cyan、amber-ops、emerald-matrix、violet-nebula、crimson-alert、harbor-blue 和 campus-jade。

例如 `/dv-screen smart-energy 标题「智慧园区能源看板」，主题 amber-ops，统一 mecha-hive 边框`。这里使用能源数据模板，标题可独立设置为园区业务名称。

## 配方与代码

```sh
node scripts/run.mjs --list
node scripts/run.mjs --prompt "/dv-loading 使用 stripe-rail 52%" --format recipe --out loading.recipe.json
node scripts/run.mjs --input loading.recipe.json --format json
node scripts/run.mjs --input loading.recipe.json --format tsx --out MyLoading.tsx
```

配方是生成输入。工具返回的 JSON 是解析结果，TSX 是生成代码。只有配方能在工作台的“导入配方”中重放。用同一版技能包保证解析规则一致。配方不保存应用在运行时传入的业务数据，交付时请同时提供调用方代码和数据映射。传递外部输入时使用参数数组或标准输入，避免把原始文本拼入 shell 命令。

```json
{ "schemaVersion": "1.0", "skillId": "aether-data-chart", "prompt": "/dv-chart 使用 gauge 83.5%" }
```

参见 [JSON Schema](recipe.schema.json)。额外字段会被拒绝，命令与技能 ID 需要相符。配方允许 1–4000 字符的需求，文件最大 64 KiB。可用 `--input -` 从管道读取。

## 在 Node.js 中直接调用

```js
import { readFile } from 'node:fs/promises';
import { parseRecipe, executeRecipe } from './scripts/engine.mjs';

const input = await readFile('./references/example.recipe.json', 'utf8');
const result = executeRecipe(parseRecipe(input));
console.log(result.exportName, result.generatedTsx);
```

## MCP 本地工具

支持 stdio 的客户端可使用 `node` 启动 `scripts/mcp.mjs`。在客户端的服务器设置中填入脚本的绝对路径，保留已有的其他服务器。以下片段适用于使用 `mcpServers` 字段的客户端。

```json
{
  "mcpServers": {
    "aether-dv-ui": {
      "command": "node",
      "args": ["/absolute/path/aether-dv-ui/scripts/mcp.mjs"]
    }
  }
}
```

先调用 `aether_catalog` 获取技能与主题。传 `query` 可检索组件，例如 `{"query":"gauge"}`。再调用 `aether_generate`，传入 `{"prompt":"/dv-chart gauge 83.5%","format":"tsx"}`。也可指定技能 ID 或提供 `recipe`。两项工具只返回数据，不读写用户项目。

## 现有 React 工程

将整个 `assets/ui` 复制到目标工程的 `vendor/aether-ui`，包含类型和样式。已有同名包时先检查版本与导出项。以 npm 工程为例，在目标工程根目录执行以下命令。

```sh
npm install ./vendor/aether-ui
```

在应用入口加一次 `import '@aether-dv/ui/style.css'`，再从生成的 TSX 按其具名导出调用组件。要求 React 和 React DOM 18 或 19，使用现代 JSX 转换。图表父容器需要明确高度。支持 CSS 的打包器即可，不需要额外配置 Tailwind。需要纯客户端渲染的框架可在边界组件使用 `'use client'`。

生成整屏时可传 `title`、`isLoading`、`theme` 与按模块 ID 索引的 `modules`。以智慧园区第一张图表为例。

```tsx
<SynthesizedBigScreen title="实时运营" modules={{
  p1: { title: '今日人流', series: [2, 7, 12, 16], config: { metricValue: '37' } },
}} />
```

接入已有图表可通过对应模块的 `children` 覆盖默认图表。检查生成文件里的模块 ID。单组件使用其实际导出的 props。
