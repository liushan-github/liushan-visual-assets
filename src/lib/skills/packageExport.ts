import {
  strToU8,
  unzipSync,
  zipSync,
  strFromU8,
  Zip,
  ZipDeflate,
  ZipPassThrough,
  type Unzipped,
} from 'fflate';
import resourceStyles from '../../../scripts/skills/templates/Resources.css?raw';
import skillUrl from '../../../skills/aether-dv-ui.zip?url&inline';
import type { SkillExecutionResult } from './skillsEngine';
import { addTitles } from './titlePack';
import { addSandboxes } from './sandboxPack';
import { resourceDemo, resourceCommands, type Resources } from './resources';
import { createRecipe } from './recipe';
import { LIBRARY_NAME } from '../../brand';

export const kitName = 'aether-dv-ui';
export const archiveFilename = kitName + '.zip';
const utf8 = (data: unknown) => strToU8(JSON.stringify(data, null, 2) + '\n');
const stamp = new Date(2020, 0, 1);
let cached: Uint8Array | undefined;

function archiveBytes() {
  if (!cached) {
    const base64 = skillUrl.split(',')[1];
    if (!base64) throw new Error('技能包未打包进页面，请重新执行 npm run build。');
    cached = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  }
  return cached;
}

export function skillPackage() {
  return new Blob([new Uint8Array(archiveBytes())], { type: 'application/zip' });
}

// Only read the application-owned archive. User imports are limited to data-only JSON.
function starterFiles(result: SkillExecutionResult, resources?: Resources) {
  const root = 'aether-example/';
  const files: Unzipped = {};
  const prefix = kitName + '/assets/ui/';
  const library = unzipSync(archiveBytes(), { filter: ({ name }) => name.startsWith(prefix) });
  for (const [name, bytes] of Object.entries(library)) {
    files[root + 'vendor/ui/' + name.slice(prefix.length)] = bytes;
  }
  if (!files[root + 'vendor/ui/index.js']) throw new Error('组件包缺少入口文件。');
  files[root + 'package.json'] = utf8({
    name: 'aether-example',
    private: true,
    type: 'module',
    version: '1.0.0',
    scripts: { dev: 'vite', build: 'tsc --noEmit && vite build', preview: 'vite preview' },
    dependencies: { '@aether-dv/ui': 'file:./vendor/ui', react: '19.2.6', 'react-dom': '19.2.6' },
    devDependencies: {
      '@types/react': '19.2.7',
      '@types/react-dom': '19.2.3',
      typescript: '5.9.3',
      vite: '7.3.7',
    },
  });
  files[root + 'tsconfig.json'] = utf8({
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      jsx: 'react-jsx',
      strict: true,
      noEmit: true,
      types: ['vite/client'],
      skipLibCheck: true,
    },
    include: ['src'],
  });
  files[root + 'index.html'] = strToU8(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${LIBRARY_NAME} · React 示例</title><style>body{margin:0}*{box-sizing:border-box}</style></head>
<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`);
  const component = result.outputKind === 'component';
  const wrap = component
    ? `<main style={{ display:'grid', placeItems:'center', minHeight:'100dvh', padding:16, background:${JSON.stringify(result.theme.backgroundColor)} }}>
      <div style={{ width:'100%', maxWidth:${result.skill.category === 'header' ? 1400 : 720}, display:'grid', placeItems:'center' }}>
        <${result.exportName} />
      </div>
    </main>`
    : '<' + result.exportName + ' />';
  files[root + 'src/main.tsx'] = strToU8(`import { createRoot } from 'react-dom/client';
import '@aether-dv/ui/style.css';
import { ${result.exportName} } from './Generated';

${resources ? "import { Resources } from './Resources';" : ''}
createRoot(document.getElementById('root')!).render(
  <div data-aether-dv="">
    ${resources ? '<Resources>' + wrap + '</Resources>' : wrap}
  </div>
);
`);
  files[root + 'src/Generated.tsx'] = strToU8(result.generatedTsx + '\n');
  files[root + 'recipe.json'] = utf8(createRecipe(result));
  files[root + 'result.json'] = strToU8(result.toolOutputJson + '\n');
  files[root + 'README.md'] = strToU8(`# ${LIBRARY_NAME} · React 示例

使用 Node.js 20.19+ 或 22.12+。在本目录运行以下命令。首次安装需要能获取 React、Vite 和 TypeScript。

\`\`\`sh
npm install
npm run dev
\`\`\`

使用 npm run build 做类型检查和生产构建。组件 ${result.exportName} 位于 src/Generated.tsx，入口为 src/main.tsx。界面数据为示例，请接入自己的业务数据。

迁移到其他 React 项目时，将 vendor/ui 整个目录复制到项目中。在目标项目运行 npm install ./vendor/ui，入口引入 @aether-dv/ui/style.css，然后复制生成的 TSX。无需工作台源码或 Vite 别名。

${component ? '通过 config 覆盖组件属性，其他可用数据属性见生成文件中的 Props。' : '通过 title、theme、isLoading 和 modules 更新整屏。按 panels 数组的模块 ID 传入业务配置。地图为图表示例，可传 children 换成自有地图。'}

recipe.json 可导回 Skills 工作台或交给技能包的 scripts/run.mjs 重放。result.json 是生成结果。两者含本次需求文本，分享前请检查内容。
`);
  if (resources) {
    files[root + 'src/Resources.css'] = strToU8(resourceStyles);
    files[root + 'src/Resources.tsx'] = strToU8(resourceDemo(resources, result.theme.id));
    files[root + 'resources.json'] = utf8(resources);
    files[root + 'README.md'] = strToU8(
      strFromU8(files[root + 'README.md']) +
        '\n按需资源清单见 resources.json。src/Resources.tsx 演示可用资源，点击「查看运行器结果」进入原示例。3D 需要浏览器开启 WebGL 2。复制组件时保留整个 vendor/ui 以便加载资源。\n',
    );
  }
  return files;
}

export function reactStarter(result: SkillExecutionResult) {
  const files = starterFiles(result);
  return new Blob([new Uint8Array(zipSync(files, { level: 6, mtime: stamp }))], { type: 'application/zip' });
}

export function bundledFile(name: string) {
  const key = kitName + '/' + name;
  return new TextDecoder().decode(unzipSync(archiveBytes(), { filter: (entry) => entry.name === key })[key]);
}

export type PackProgress = { label: string; percent: number };
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function exportResources(
  resources: Resources,
  result: SkillExecutionResult | null,
  progress: (state: PackProgress) => void,
  signal: AbortSignal,
) {
  const { titles, scenes, titleFormat } = resources;
  const step = (label: string, percent: number) => {
    signal.throwIfAborted();
    progress({ label, percent: Math.round(percent) });
  };
  const files = result ? starterFiles(result, resources) : unzipSync(archiveBytes());
  const base = kitName + '/';
  const prefix = result ? 'aether-example/vendor/ui/' : base + 'assets/ui/';
  const pkg = JSON.parse(strFromU8(files[prefix + 'package.json']));
  const extensions: Unzipped = {};
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
  if (titles.length) {
    if (titleFormat !== 'code') throw new Error('标题仅支持 SVG 代码版。');
    step('正在整理标题', 1);
    await addTitles(extensions, ids(titles), (done, total) =>
      step('处理标题 ' + done + ' / ' + total, ((scenes.length ? 42 : 65) * done) / total),
    );
    pkg.exports['./titles'] = { types: './titles/index.d.ts', import: './titles/index.js' };
  }
  if (scenes.length) {
    const start = titles.length ? 42 : 0;
    step('正在收集模型与材质', start);
    await addSandboxes(extensions, ids(scenes), (done, total) =>
      step('处理材质 ' + done + ' / ' + total, start + ((65 - start) * done) / total),
    );
    pkg.exports['./sandbox'] = { types: './sandbox/index.d.ts', import: './sandbox/index.js' };
  }
  for (const [path, data] of Object.entries(extensions)) files[prefix + path] = data;
  files[prefix + 'package.json'] = utf8(pkg);
  if (!result) {
    files[base + 'references/resources.json'] = utf8(resources);
    const manifest = JSON.parse(strFromU8(files[base + 'references/manifest.json']));
    manifest.portable.resources = 'references/resources.json';
    files[base + 'references/manifest.json'] = utf8(manifest);
    const doc = base + 'SKILL.md';
    files[doc] = strToU8(
      strFromU8(files[doc]).replace(
        '## 按需资源',
        '## 按需资源\n\n已包含 ' +
          titles.length +
          ' 款标题和 ' +
          scenes.length +
          ' 套 3D 沙盘。见 [资源清单](references/resources.json)。以下命令使用本包实际包含的 ID。\n\n```sh\n' +
          resourceCommands(resources) +
          '\n```',
      ),
    );
  }
  // Already compressed images can pass through. Yield between entries to keep
  // navigation, progress and cancellation responsive even on the full catalog.
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const archive = new Zip((error, data) => {
    if (error) throw error;
    parts.push(new Uint8Array(data));
  });
  const names = Object.keys(files).sort();
  let last = performance.now();
  for (const [i, name] of names.entries()) {
    if (performance.now() - last > 28) {
      step('正在压缩文件', 65 + (34 * i) / names.length);
      await pause();
      last = performance.now();
    }
    signal.throwIfAborted();
    const file = /\.(?:jpe?g|png|webp)$/i.test(name)
      ? new ZipPassThrough(name)
      : new ZipDeflate(name, { level: 5 });
    file.mtime = stamp;
    archive.add(file);
    file.push(files[name], true);
    delete files[name];
  }
  archive.end();
  step('打包完成', 100);
  return new Blob(parts, { type: 'application/zip' });
}
