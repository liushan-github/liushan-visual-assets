import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  BarChart3,
  Bookmark,
  Braces,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CodeXml,
  Download,
  Expand,
  Eye,
  FileInput,
  Frame,
  Gauge,
  Heading1,
  Inbox,
  LayoutDashboard,
  LibraryBig,
  LoaderCircle,
  Package,
  Palette,
  Play,
  Plug,
  RotateCcw,
  Settings2,
  Shuffle,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  AGENT_SKILLS,
  executeAgentSkill,
  type AgentSkill,
  type SkillExecutionResult,
} from '../lib/skills/skillsEngine';
import {
  createRecipe,
  executeRecipe,
  parseRecipe,
  validatePrompt,
  type SkillRecipe,
} from '../lib/skills/recipe';
import { ResourcePicker } from './skills/ResourcePicker';
import { resourceList } from '../lib/skills/resources';
import {
  archiveFilename,
  reactStarter,
  skillPackage,
  exportResources,
  type PackProgress,
} from '../lib/skills/packageExport';
import { THEME_PRESETS, type ThemePreset } from '../lib/types';
import { SkillPreview } from './skills/SkillPreview';
import { Catalog, Integration } from './skills/Integration';
import { CopyButton, download, DownloadButton, Importer, Modal } from './skills/Transfer';
import './skills/studio.css';

interface SkillsStudioProps {
  activeTheme: ThemePreset;
  initialPrompt?: string;
  onApplyToSandbox: (result: SkillExecutionResult) => void;
  onApplyToWorkbench: (result: SkillExecutionResult) => void;
}
type Saved = { name: string; recipe: SkillRecipe };
const libraryKey = 'aether.skills.saved.v1';
const labels = {
  layout: ['整屏编排', LayoutDashboard],
  chart: ['数据图表', BarChart3],
  frame: ['图表边框', Frame],
  header: ['大标题', Heading1],
  theme: ['主题配色', Palette],
  loading: ['加载与进度', LoaderCircle],
  empty: ['空状态', Inbox],
} as const;
const views = [
  ['preview', '效果预览', Eye],
  ['tsx', 'React TSX', CodeXml],
  ['json', '输出 JSON', Braces],
  ['recipe', '配方', Bookmark],
] as const;
type View = (typeof views)[number][0];
const initial =
  '/dv-screen 生成「智慧园区运营中心」大屏，园区青碧主题，使用 skyline 标题和 crystal-float 边框';

function loadSaved(): Saved[] {
  try {
    const data = JSON.parse(localStorage.getItem(libraryKey) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.flatMap((row) => {
      if (!row || typeof row.name !== 'string') return [];
      try {
        return [{ name: row.name, recipe: parseRecipe(JSON.stringify(row.recipe)) }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function SkillsStudio({
  initialPrompt,
  activeTheme,
  onApplyToSandbox,
  onApplyToWorkbench,
}: SkillsStudioProps) {
  const [page, setPage] = useState(location.hash);
  const guide = page === '#skills/connect';
  const picker = page === '#skills/resources';
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const resources = resourceList(selected);
  const [progress, setProgress] = useState<PackProgress | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [result, setResult] = useState(() => {
    try {
      return executeAgentSkill(validatePrompt(initialPrompt || initial));
    } catch {
      return executeAgentSkill(initial);
    }
  });
  const [draft, setDraft] = useState(initialPrompt || result.prompt);
  const [view, setView] = useState<View>('preview');
  const [modal, setModal] = useState<'save' | 'import' | 'preview' | 'delete' | 'catalog' | null>(null);
  const [saved, setSaved] = useState(loadSaved);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const main = useRef<HTMLElement>(null);
  const skill = result.skill;
  const title = labels[skill.category][0];
  const dirty = draft.trim() !== result.prompt;
  const recipe = JSON.stringify(createRecipe(result), null, 2);
  const texts = { tsx: result.generatedTsx, json: result.toolOutputJson, recipe };
  const filenames = { tsx: result.exportName + '.tsx', json: 'result.json', recipe: 'recipe.json' };
  useEffect(() => {
    const sync = () => setPage(location.hash);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      abort.current?.abort();
      window.clearTimeout(timer.current);
    };
  }, []);
  function tell(message: string) {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(''), 2600);
  }
  function changePage(next: string) {
    if (location.hash !== next) location.hash = next;
    setPage(next);
    main.current?.closest('.app-content')?.scrollTo(0, 0);
  }
  function update(next: SkillExecutionResult) {
    setResult(next);
    setDraft(next.prompt);
    setError('');
    setView('preview');
    setModal(null);
    if (guide || picker) changePage('#skills');
  }
  function run(value = draft, chosen = skill) {
    try {
      const text = validatePrompt(value);
      const next = executeAgentSkill(text, chosen.id);
      update(next);
      tell('已生成 ' + next.exportName);
    } catch (e) {
      setError(e instanceof Error ? e.message : '运行失败，请检查输入。');
    }
  }
  function choose(item: AgentSkill) {
    const prompt = item.category === 'layout' ? initial : item.samplePrompts[0];
    setSample(0);
    update(executeAgentSkill(prompt, item.id));
  }
  function tryComponent(id: string) {
    const target = executeAgentSkill(id);
    update(target);
    main.current?.closest('.app-content')?.scrollTo(0, 0);
  }
  function another() {
    const i = (sample + 1) % skill.samplePrompts.length;
    setSample(i);
    run(skill.samplePrompts[i]);
  }
  function changeTheme(id: string) {
    // Record an explicit theme in the prompt, so a recipe stays portable.
    let text = draft.trim();
    if (!text) return;
    for (const theme of THEME_PRESETS) {
      text = text
        .split(theme.id)
        .join('')
        .split(theme.cnName + '主题')
        .join('')
        .split(theme.cnName)
        .join('');
    }
    text = text
      .replace(/(?:主色|primaryColor)\s*[：:=]?\s*#[a-f\d]{3,6}\b/gi, '')
      .replace(/[，,\s]*主题[：:]?\s*$/, '')
      .replace(/[，,][，,\s]+/g, '，')
      .replace(/[，,\s]+$/, '');
    const preset = THEME_PRESETS.find((t) => t.id === id)!;
    run(text + '，' + preset.cnName + '主题');
  }
  function replay(input: SkillRecipe) {
    update(executeRecipe(input));
    tell('已重放配方');
  }
  function persist(list: Saved[]) {
    try {
      localStorage.setItem(libraryKey, JSON.stringify(list));
      setSaved(list);
      setModal(null);
      return true;
    } catch {
      setError('当前浏览器无法写入本地存储，可改用下载配方。');
      return false;
    }
  }
  function save() {
    if (!name.trim()) return;
    if (saved.some((row) => row.name === name.trim())) {
      setError('已有同名配方，请换一个名称。');
      return;
    }
    if (persist([{ name: name.trim(), recipe: createRecipe(result) }, ...saved])) tell('已保存到本地配方');
  }
  function close() {
    setModal(null);
    setError('');
  }
  async function runExport(project: boolean) {
    if (abort.current) return;
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setProgress({ label: '准备文件', percent: 0 });
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 24));
      controller.signal.throwIfAborted();
      const blob = selected.size
        ? await exportResources(resources, project ? result : null, setProgress, controller.signal)
        : project
          ? reactStarter(result)
          : skillPackage();
      controller.signal.throwIfAborted();
      const name = project ? 'aether-example.zip' : archiveFilename;
      download(name, blob);
      tell(name + ' · ' + (blob.size / 1048576).toFixed(2) + ' MB');
    } catch (e) {
      tell(controller.signal.aborted ? '已取消打包' : e instanceof Error ? e.message : '打包失败');
    } finally {
      abort.current = null;
      setBusy(false);
      setProgress(null);
    }
  }
  const getSkill = () => void runExport(false);
  const starter = () => void runExport(true);
  const currentTitle =
    title + ' · ' + (result.outputKind === 'screen' ? result.scenario.headerTitle : result.targetComponentId);
  return (
    <main ref={main} className="sk-studio">
      <header className="sk-top">
        <nav aria-label="工作台视图">
          <button aria-pressed={!guide && !picker} onClick={() => changePage('#skills')}>
            <Terminal />
            运行器
          </button>
          <button aria-pressed={picker} onClick={() => changePage('#skills/resources')}>
            <Boxes />
            按需打包{selected.size > 0 && <small className="rp-count">{selected.size}</small>}
          </button>
          <button aria-pressed={guide} onClick={() => changePage('#skills/connect')}>
            <Plug />
            外部接入
          </button>
        </nav>
        <div className="sk-line">
          <button className="sk-btn" onClick={() => setModal('import')}>
            <FileInput />
            导入配方
          </button>
          <button className="sk-btn sk-main" disabled={busy} onClick={getSkill}>
            <Package />
            下载 Skill 包
          </button>
        </div>
      </header>
      {progress && (
        <div className="rp-progress" role="status">
          <span>
            {progress.label} · {progress.percent}%
          </span>
          <progress max={100} value={progress.percent} />
          <button className="sk-btn" onClick={() => abort.current?.abort()}>
            取消打包
          </button>
        </div>
      )}
      {picker ? (
        <ResourcePicker
          selected={selected}
          onChange={setSelected}
          resources={resources}
          busy={busy}
          skill={getSkill}
          starter={starter}
          guide={() => changePage('#skills/connect')}
        />
      ) : guide ? (
        <Integration
          resources={resources}
          pick={() => changePage('#skills/resources')}
          select={tryComponent}
          getSkill={getSkill}
          result={result}
          starter={starter}
          toRun={() => changePage('#skills')}
        />
      ) : (
        <div className="sk-layout">
          <aside className="sk-side">
            <h2>
              技能目录 <span>{AGENT_SKILLS.length}</span>
            </h2>
            <nav aria-label="技能目录">
              {AGENT_SKILLS.map((item) => {
                const [label, Icon] = labels[item.category];
                return (
                  <button
                    key={item.id}
                    aria-pressed={item.id === skill.id}
                    title={item.description}
                    onClick={() => choose(item)}
                  >
                    <Icon />
                    <span>
                      {label}
                      <small>{item.triggers[0]}</small>
                    </span>
                    <ChevronRight />
                  </button>
                );
              })}
            </nav>
            <section className="sk-saved">
              <h2>
                本地配方 <span>{saved.length}</span>
              </h2>
              {!saved.length && (
                <div>
                  <LibraryBig />
                  <p>保存常用需求，随时重放或分享给同事。</p>
                </div>
              )}
              {saved.map((item) => (
                <div className="sk-saved-entry" key={item.name}>
                  <button title={item.recipe.prompt} onClick={() => replay(item.recipe)}>
                    <Bookmark />
                    {item.name}
                  </button>
                  <button
                    className="sk-square"
                    aria-label={'删除配方 ' + item.name}
                    onClick={() => {
                      setName(item.name);
                      setModal('delete');
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </section>
          </aside>
          <section className="sk-body">
            <div className="sk-card sk-composer">
              <div className="sk-line">
                <h2>{title}</h2>
                <code>{skill.triggers[0]}</code>
                <span className="sk-grow" />
                <button className="sk-btn sk-quiet" onClick={() => setModal('catalog')}>
                  <LibraryBig />
                  选组件
                </button>
                <button className="sk-btn sk-quiet" onClick={another}>
                  <Shuffle />
                  换个示例
                </button>
                <button
                  className="sk-btn sk-quiet"
                  onClick={() => {
                    setError('');
                    setName(currentTitle);
                    setModal('save');
                  }}
                  disabled={dirty}
                >
                  <Bookmark />
                  保存配方
                </button>
              </div>
              <div className="sk-input">
                <textarea
                  rows={2}
                  aria-label="需求文本"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setError('');
                  }}
                  placeholder="描述要生成的内容，或输入 /dv- 命令"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      run();
                    }
                  }}
                />
                <div className="sk-line">
                  <label className="sk-palette">
                    <i style={{ background: result.theme.primaryColor }} />
                    <select
                      aria-label="生成主题"
                      value={result.theme.id}
                      disabled={!draft.trim()}
                      onChange={(e) => changeTheme(e.target.value)}
                    >
                      {THEME_PRESETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.cnName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="sk-shortcut">Shift + Enter 换行</span>
                  <span className="sk-grow" />
                  {dirty && (
                    <button
                      className="sk-btn sk-quiet"
                      onClick={() => {
                        setDraft(result.prompt);
                        setError('');
                      }}
                    >
                      <RotateCcw />
                      撤回编辑
                    </button>
                  )}
                  <button className="sk-btn sk-main" disabled={!draft.trim()} onClick={() => run()}>
                    <Play />
                    运行 Skill
                  </button>
                </div>
              </div>
              {error && !modal ? (
                <p className="sk-error" role="alert">
                  <CircleAlert />
                  {error}
                </p>
              ) : (
                dirty && <p className="sk-dirty">需求已编辑，运行后更新预览和导出内容。</p>
              )}
            </div>
            <div className="sk-card sk-result">
              <header>
                <nav aria-label="生成结果">
                  {views.map(([key, label, Icon]) => (
                    <button key={key} aria-pressed={key === view} onClick={() => setView(key)}>
                      <Icon />
                      {label}
                    </button>
                  ))}
                </nav>
                <div className="sk-line">
                  {view === 'preview' ? (
                    <button
                      className="sk-square"
                      title="放大预览"
                      aria-label="放大预览"
                      onClick={() => setModal('preview')}
                    >
                      <Expand />
                    </button>
                  ) : (
                    <>
                      <CopyButton key={view} text={texts[view]} />
                      <DownloadButton name={filenames[view]} contents={texts[view]}>
                        下载
                      </DownloadButton>
                    </>
                  )}
                  <button className="sk-btn sk-tint" onClick={starter} disabled={busy || dirty}>
                    <Download />
                    {busy ? '打包中…' : '下载 React 工程'}
                  </button>
                </div>
              </header>
              {view === 'preview' ? (
                <SkillPreview result={result} />
              ) : (
                <>
                  <div className="sk-meta">
                    <code>{filenames[view]}</code>
                    {view === 'tsx'
                      ? '入口需引入 @aether-dv/ui/style.css'
                      : view === 'recipe'
                        ? '可导入其它工作台或由命令行重放。'
                        : '解析后的配置。重放请使用配方。'}
                  </div>
                  <pre className="sk-text">
                    <code>{texts[view]}</code>
                  </pre>
                </>
              )}
              <footer className="sk-line">
                <span className="sk-status">
                  <CircleCheck />{' '}
                  {result.outputKind === 'screen'
                    ? '整屏 · ' + result.scenario.modules.length + ' 个模块'
                    : result.targetComponentId}
                </span>
                <span className="sk-grow" />
                <button className="sk-btn sk-quiet" onClick={() => onApplyToWorkbench(result)}>
                  <Settings2 />
                  组件精调
                </button>
                <button className="sk-btn" onClick={() => onApplyToSandbox(result)}>
                  应用到沙盘
                  <ArrowRight />
                </button>
              </footer>
            </div>
            <details className="sk-filepanel">
              <summary>
                <Gauge />
                运行详情{' '}
                <code>
                  {skill.slug} · v{skill.version}
                </code>
                <ChevronRight />
              </summary>
              <div>
                {result.steps.map((step) => (
                  <p key={step.step}>
                    <CircleCheck />
                    {step.detail}
                  </p>
                ))}
                <p>
                  工作台主题为{activeTheme.cnName}，导出使用本次需求生成的{result.theme.cnName}配色。
                </p>
              </div>
            </details>
          </section>
        </div>
      )}
      {modal === 'preview' && (
        <Modal title={currentTitle} wide close={close}>
          <SkillPreview result={result} />
        </Modal>
      )}
      {modal === 'catalog' && (
        <Modal title="选择组件试用" close={close}>
          <Catalog select={tryComponent} />
        </Modal>
      )}
      {modal === 'import' && <Importer apply={replay} close={close} />}
      {modal === 'save' && (
        <Modal title="保存本地配方" close={close}>
          <p>保存技能 ID 和需求文本到当前浏览器。要分享给同事，请在配方页下载 JSON。</p>
          <input
            autoFocus
            aria-label="配方名称"
            value={name}
            onChange={(e) => {
              setError('');
              setName(e.target.value);
            }}
            placeholder="给配方起个名字"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) save();
            }}
          />
          {error && (
            <p role="alert" className="sk-error">
              {error}
            </p>
          )}
          <footer>
            <button className="sk-btn" onClick={close}>
              取消
            </button>
            <button className="sk-btn sk-main" onClick={save} disabled={!name.trim()}>
              保存
            </button>
          </footer>
        </Modal>
      )}
      {modal === 'delete' && (
        <Modal title="删除本地配方" close={close}>
          <p>确定从当前浏览器删除「{name}」吗？</p>
          {error && (
            <p role="alert" className="sk-error">
              {error}
            </p>
          )}
          <footer>
            <button className="sk-btn" onClick={close}>
              取消
            </button>
            <button className="sk-btn sk-main" onClick={() => persist(saved.filter((v) => v.name !== name))}>
              删除
            </button>
          </footer>
        </Modal>
      )}
      {notice && (
        <div className="sk-toast" role="status">
          {notice}
          <button className="sk-square" aria-label="关闭通知" onClick={() => setNotice('')}>
            <X />
          </button>
        </div>
      )}
    </main>
  );
}
