import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Blocks,
  Bot,
  Box,
  Braces,
  Check,
  ChevronRight,
  FileCode2,
  FileJson2,
  Folder,
  Package,
  Plug,
  Terminal,
  Download,
  type LucideIcon,
} from 'lucide-react';
import {
  AGENT_SKILLS,
  generateAgentManifestJson,
  type SkillExecutionResult,
} from '../../lib/skills/skillsEngine';
import { COMPONENT_REGISTRY } from '../../lib/registry';
import { resourceCommands, type Resources } from '../../lib/skills/resources';
import { createRecipe } from '../../lib/skills/recipe';
import { bundledFile, kitName, skillPackage } from '../../lib/skills/packageExport';
import { CopyButton, DownloadButton, download } from './Transfer';

const clients = [
  {
    name: 'Codex',
    folder: '.agents/skills',
    invoke: '$aether-dv-ui',
    docs: 'https://developers.openai.com/codex/skills/',
  },
  {
    name: 'Claude Code',
    folder: '.claude/skills',
    invoke: '/aether-dv-ui',
    docs: 'https://code.claude.com/docs/en/skills',
  },
  {
    name: 'Cursor',
    folder: '.cursor/skills',
    invoke: '使用 aether-dv-ui',
    docs: 'https://cursor.com/docs/context/skills',
  },
];
const routes = [
  { title: '安装到 Agent', desc: 'Codex · Claude Code · Cursor', icon: Bot },
  { title: '接入 React', desc: '组件包与可运行工程', icon: Blocks },
  { title: '命令行调用', desc: 'Node.js · 无需安装依赖', icon: Terminal },
  { title: 'MCP 工具', desc: '本地 stdio 服务', icon: Plug },
];
const resources = [
  { label: 'SKILL.md', path: 'SKILL.md', icon: FileCode2 },
  { label: '组件清单', path: 'references/manifest.json', icon: Braces },
  { label: '配方 Schema', path: 'references/recipe.schema.json', icon: FileJson2 },
  { label: '调用指南', path: 'references/integration.md', icon: FileCode2 },
];
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="sk-step">
      <i>{n}</i>
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </section>
  );
}
function Snippet({ code }: { code: string }) {
  return (
    <div className="sk-snippet">
      <pre>{code}</pre>
      <CopyButton text={code} />
    </div>
  );
}
interface CatalogProps {
  select: (id: string) => void;
}
export function Catalog({ select }: CatalogProps) {
  const [query, setQuery] = useState('');
  const [category, filter] = useState('');
  const kinds = {
    'data-chart': '图表',
    'chart-frame': '边框',
    'header-frame': '标题',
    decoration: '装饰',
    loading: '加载',
    empty: '空状态',
  };
  const items = COMPONENT_REGISTRY.filter(
    (c) =>
      (!category || c.category === category) &&
      [c.cnName, c.category, c.componentName, c.id].some((f) =>
        f.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  return (
    <div className="sk-catalog">
      <div className="sk-line">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="搜索包内组件"
          placeholder="搜索名称或变体 ID"
        />
        <select aria-label="组件类别" value={category} onChange={(e) => filter(e.target.value)}>
          <option value="">全部类别</option>
          {Object.entries(kinds).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <small>{items.length} 项</small>
      </div>
      <div className="sk-lookup" key={category + query}>
        {items.map((c) => (
          <div key={c.id}>
            <span>{c.cnName}</span>
            <code>{c.componentName}</code>
            <code>{c.variant}</code>
            <CopyButton text={c.variant} label="复制变体" />
            <button className="sk-btn sk-tint" onClick={() => select(c.id)}>
              试用
            </button>
          </div>
        ))}
        {!items.length && <p>没有匹配的组件，请尝试其他关键词。</p>}
      </div>
    </div>
  );
}
function Files({ select }: CatalogProps) {
  const [current, choose] = useState(0);
  const resource = resources[current];
  const content = useMemo(() => bundledFile(resource.path), [resource]);
  const file = resource.path.split('/').pop()!;
  const isCatalog = current === 1;
  return (
    <details className="sk-filepanel">
      <summary>
        <Folder />
        包内文件与组件检索
        <ChevronRight />
      </summary>
      <div>
        <div className="sk-line">
          {resources.map(({ label, icon: Icon }, i) => (
            <button
              key={label}
              className="sk-btn sk-quiet"
              aria-pressed={current === i}
              onClick={() => choose(i)}
            >
              <Icon />
              {label}
            </button>
          ))}
          <span className="sk-grow" />
          <CopyButton key={file} text={content} />
          <DownloadButton name={file} contents={content}>
            下载 {file}
          </DownloadButton>
        </div>
        {isCatalog ? <Catalog select={select} /> : <pre className="sk-text">{content}</pre>}
      </div>
    </details>
  );
}

interface GuideProps extends CatalogProps {
  resources: Resources;
  pick: () => void;
  result: SkillExecutionResult;
  starter: () => void;
  getSkill: () => void;
  toRun: () => void;
}
export function Integration({ result, starter, getSkill, toRun, select, resources, pick }: GuideProps) {
  const [index, setIndex] = useState(0);
  const { titles, scenes } = resources;
  const extras = [
    titles.length ? '标题 ' + titles[0].id + '，文字为「运行监测」' : '',
    scenes.length ? '全息沙盘 ' + scenes[0].id : '',
  ]
    .filter(Boolean)
    .join(' 和 ');
  const [host, setHost] = useState(0);
  const [serverDir, setServerDir] = useState('');
  const client = clients[host];
  const size = useMemo(() => Math.round(skillPackage().size / 1024), []);
  const mcpPath = serverDir.trim().replace(/[\\/]+$/, '') || '/absolute/path/aether-dv-ui';
  const example = JSON.stringify(
    { mcpServers: { 'aether-dv-ui': { command: 'node', args: [mcpPath + '/scripts/mcp.mjs'] } } },
    null,
    2,
  );
  const action = (title: string, Icon: LucideIcon, fn: () => void) => (
    <button className="sk-btn sk-tint" onClick={fn}>
      <Icon />
      {title}
    </button>
  );
  return (
    <div className="sk-layout sk-connect">
      <aside className="sk-side">
        <h2>接入方式</h2>
        <nav aria-label="外部接入方式">
          {routes.map(({ title, desc, icon: Icon }, i) => (
            <button key={title} onClick={() => setIndex(i)} aria-pressed={index === i}>
              <Icon />
              <span>
                {title}
                <small>{desc}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </nav>
        <div className="sk-bundle">
          <h3>
            <Box />
            {kitName}
          </h3>
          <p>
            {AGENT_SKILLS.length} 项技能 · {COMPONENT_REGISTRY.length} 个组件 · 基础包 {size} KB
          </p>
          <ul>
            {['SKILL.md', 'agents/openai.yaml', 'assets/ui/', 'references/', 'scripts/'].map((path) => (
              <li key={path}>
                <Check />
                {path}
              </li>
            ))}
          </ul>
          <p>
            {extras
              ? '另含 ' + titles.length + ' 款标题、' + scenes.length + ' 套沙盘。'
              : '可选配标题和 3D 沙盘。'}
            Skill 包不含运行器的需求文本。
          </p>
          {action('按需选择资源', Blocks, pick)}
        </div>
      </aside>
      <div className="sk-body">
        <article className="sk-card sk-manual">
          <header>
            <h2>{routes[index].title}</h2>
            {index === 0 && (
              <div className="sk-line">
                {clients.map((c, i) => (
                  <button
                    key={c.name}
                    className="sk-btn sk-quiet"
                    aria-pressed={i === host}
                    onClick={() => setHost(i)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </header>
          {index === 0 && (
            <>
              <Step n={1} title="下载完整的 Skill 目录">
                <p>内含生成脚本、组件库、类型声明和配方示例。可以直接交给其他团队使用。</p>
                {action('下载 aether-dv-ui.zip', Package, getSkill)}
              </Step>
              <Step n={2} title={'放入 ' + client.name + ' 项目'}>
                <p>
                  将 ZIP 放在项目根目录，在 macOS 或 Linux 终端执行以下命令，或手动将解压出的整个目录放入{' '}
                  <code>{client.folder}/</code>。更新时请先移走旧目录，避免保留旧版文件。
                </p>
                <Snippet
                  key={client.folder}
                  code={'mkdir -p ' + client.folder + ' && unzip -n aether-dv-ui.zip -d ' + client.folder}
                />
                <p>
                  入口文件为 <code>{client.folder}/aether-dv-ui/SKILL.md</code>。
                  <a href={client.docs} rel="noreferrer" target="_blank">
                    查看官方目录说明 ↗
                  </a>
                </p>
              </Step>
              <Step n={3} title="在项目会话中调用">
                <Snippet
                  key={client.invoke}
                  code={
                    client.invoke +
                    (extras
                      ? ' 请用技能内的生成脚本生成' + extras + '，并将 TSX 接入当前 React 工程。'
                      : ' 生成一套智慧园区运营大屏，使用星舰琥珀主题和 mecha-hive 边框。请交付 React 代码与可重放配方。')
                  }
                />
                <p>若客户端暂未列出技能，重开项目会话。运行生成脚本需要 Node.js 18 或更高版本。</p>
              </Step>
              {extras && (
                <Step n={4} title="在项目根目录验证所选资源">
                  <p>以下命令输出 TSX，不会改写项目文件。仅测试本地生成器时无需登录客户端。</p>
                  <Snippet
                    key={client.folder}
                    code={resourceCommands(resources).replace(
                      /node scripts\//g,
                      'node ' + client.folder + '/' + kitName + '/scripts/',
                    )}
                  />
                </Step>
              )}
            </>
          )}
          {index === 1 && (
            <>
              <Step n={1} title="获取当前结果的独立工程">
                <p>
                  当前导出 <code>{result.exportName}</code>，包含 TSX、本地组件包和本次需求文本。使用 Node.js
                  20.19+ 或 22.12+，首次安装需获取 React 和构建工具。
                  {extras && ' 资源预览在 src/Resources.tsx，资源清单位于 resources.json。'}
                </p>
                <div className="sk-line">
                  {action('下载 React 工程', Download, starter)}
                  <button className="sk-btn sk-quiet" onClick={toRun}>
                    修改需求 <ArrowRight />
                  </button>
                </div>
              </Step>
              <Step n={2} title="解压后启动">
                <Snippet code={'cd aether-example\nnpm install\nnpm run dev'} />
                <p>
                  运行 <code>npm run build</code> 可执行类型检查和生产构建。
                </p>
              </Step>
              <Step n={3} title="迁入已有项目">
                <p>
                  将 <code>vendor/ui</code> 与 <code>src/Generated.tsx</code> 复制到目标项目相同位置。兼容
                  React 18 和 19。
                </p>
                <Snippet code="npm install ./vendor/ui" />
                <Snippet
                  code={`import '@aether-dv/ui/style.css';\nimport { ${result.exportName} } from './Generated';\n\nexport default function App() {\n  return <${result.exportName} />;\n}`}
                />
                <p>
                  {result.outputKind === 'screen'
                    ? '通过 modules 按模块 ID 接入业务数据。默认地图为图表示例，可通过 children 替换。'
                    : '通过 config 或组件原有的数据属性覆盖示例值。'}
                </p>
              </Step>
            </>
          )}
          {index === 2 && (
            <>
              <Step n={1} title="解压 Skill 包后查看命令">
                <p>进入 aether-dv-ui 目录，使用 Node.js 18+ 执行，无需启动工作台。</p>
                <Snippet code="node scripts/run.mjs --list" />
                {extras && (
                  <>
                    <p>查看当前包的资源，并用已选 ID 生成 TSX。资源命令支持 tsx 和 json 两种输出格式。</p>
                    <Snippet code={'node scripts/run.mjs --resources\n' + resourceCommands(resources)} />
                  </>
                )}
              </Step>
              <Step n={2} title="生成组件或配置">
                <Snippet
                  code={'node scripts/run.mjs --prompt "/dv-chart gauge 82%" --format tsx --out Gauge.tsx'}
                />
                <p>输出支持 tsx、json、recipe。不指定 --out 时结果写入标准输出。</p>
              </Step>
              <Step n={3} title="重放当前工作台配方">
                <p>将下载的 recipe.json 放在解压目录中。每次执行都从原始输入生成结果。</p>
                <DownloadButton name="recipe.json" contents={JSON.stringify(createRecipe(result), null, 2)}>
                  下载当前配方
                </DownloadButton>
                <Snippet code="node scripts/run.mjs --input recipe.json --format tsx --out Generated.tsx" />
              </Step>
            </>
          )}
          {index === 3 && (
            <>
              <Step n={1} title="指定解压目录">
                <p>输入包含 SKILL.md 的文件夹绝对路径。使用 Node.js 18+ 在本地运行，无需 API 密钥。</p>
                <input
                  placeholder="/absolute/path/aether-dv-ui"
                  aria-label="Skill 目录绝对路径"
                  value={serverDir}
                  onChange={(e) => setServerDir(e.target.value)}
                />
              </Step>
              <Step n={2} title="配置 stdio 服务器">
                <p>
                  在支持 mcpServers 的客户端合并以下配置，保留其他服务。
                  {!serverDir.trim() && '请先替换示例路径。'}
                </p>
                <Snippet code={example} />
              </Step>
              <Step n={3} title="调用两个只读工具">
                <p>
                  <code>aether_catalog</code> 可列出技能和主题，传 query 可检索变体。
                  <code>aether_generate</code> 接受 prompt 或 recipe，直接返回文本。
                </p>
                <Snippet code={JSON.stringify({ prompt: '/dv-chart gauge 82%', format: 'tsx' }, null, 2)} />
                {extras && (
                  <p>
                    用 aether_catalog 的 kind 参数查询 title 或 scene。以下为 aether_generate
                    可直接使用的参数。
                  </p>
                )}
                {!!titles.length && (
                  <Snippet
                    code={JSON.stringify({ title: titles[0].id, text: '运行监测', format: 'tsx' }, null, 2)}
                  />
                )}
                {!!scenes.length && (
                  <Snippet
                    code={JSON.stringify({ scene: scenes[0].id, mode: 'hologram', format: 'tsx' }, null, 2)}
                  />
                )}
              </Step>
            </>
          )}
        </article>
        <Files select={select} />
        <div className="sk-line sk-more">
          需要工作台的标题素材索引？
          <button
            className="sk-btn sk-quiet"
            onClick={() => download('aether-dv-skills.json', generateAgentManifestJson())}
          >
            <FileJson2 />
            下载工作台清单
          </button>
        </div>
      </div>
    </div>
  );
}
