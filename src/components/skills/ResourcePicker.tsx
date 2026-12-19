import { useState, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Package,
  Download,
  Search,
  Boxes,
  ArrowRight,
  X,
  FileJson2,
  FileUp,
} from 'lucide-react';
import { PsdTitleArtwork } from '../../lib/components/PsdTitles';
import {
  getPsdTitleStyle,
  PSD_TITLE_CATEGORIES,
  type PsdTitleCategory,
} from '../../lib/psdTitles';
import {
  parseResources,
  resourceCommands,
  sceneList,
  titleList,
  type Resources,
} from '../../lib/skills/resources';
import { CopyButton, download } from './Transfer';
import './resources.css';

const previews = import.meta.glob<string>('../../assets/resource-previews/*.jpg', {
  query: '?url',
  import: 'default',
  eager: true,
});
const tabs = [
  ...(['main', 'section', 'framed'] as const).map((category) => ({
    category,
    name: PSD_TITLE_CATEGORIES[category].name,
    rows: titleList.filter((item) => item.category === category),
  })),
  { category: 'scene', name: '3D 沙盘', rows: sceneList },
] as const;
const all = tabs.flatMap((item) => item.rows.map((t) => t.id));
function Preview({ id }: { id: string }) {
  const [error, fail] = useState(false);
  const title = getPsdTitleStyle(id);
  if (title) {
    return (
      <span className="rp-picture">
        <PsdTitleArtwork
          entry={title}
          renderMode="code"
          decorative
          style={{ width: `min(100% - 24px, (100cqh - 24px) * ${title.width / title.height})` }}
        />
      </span>
    );
  }
  const src = previews['../../assets/resource-previews/' + id + '.jpg'];
  return (
    <span className="rp-picture">
      {error ? '预览不可用' : src ? <img src={src} alt="" onError={() => fail(true)} /> : null}
    </span>
  );
}

interface Props {
  selected: Set<string>;
  onChange: (ids: Set<string>) => void;
  resources: Resources;
  busy: boolean;
  skill: () => void;
  starter: () => void;
  guide: () => void;
}
export function ResourcePicker({
  selected,
  onChange,
  resources,
  busy,
  skill,
  starter,
  guide,
}: Props) {
  const [category, setCategory] = useState<PsdTitleCategory | 'scene'>('main');
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const active = tabs.find((t) => t.category === category)!;
  const filtered = active.rows.filter(
    (row) =>
      (!chosen || selected.has(row.id)) &&
      (row.id + ' ' + row.name).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const size = category === 'main' ? 10 : 12;
  const pages = Math.max(1, Math.ceil(filtered.length / size)),
    page = Math.min(cursor, pages - 1);
  const visible = filtered.slice(page * size, (page + 1) * size);
  const full = filtered.length > 0 && filtered.every((item) => selected.has(item.id));
  function change(ids: string[], include: boolean) {
    const next = new Set(selected);
    ids.forEach((id) => {
      if (include) next.add(id);
      else next.delete(id);
    });
    onChange(next);
  }
  const count = selected.size;
  const commands = resourceCommands(resources);
  const upload = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  async function restore(file: File) {
    try {
      if (file.size > 300000) throw new Error('请导入不超过 300 KB 的 resources.json 清单。');
      const { ids, converted } = parseResources(await file.text());
      onChange(ids);
      setCategory(tabs.find((t) => t.rows.some((r) => ids.has(r.id)))!.category);
      setCursor(0);
      setQuery('');
      setChosen(true);
      setStatus('已恢复 ' + ids.size + ' 项选择。' + (converted ? '标题已切换为 SVG 代码版。' : ''));
    } catch (e) {
      setStatus(e instanceof Error ? e.message : '清单读取失败。');
    }
  }
  function jump(next: number) {
    setCursor(next);
    document.querySelector('.rp-browse')?.scrollIntoView({ block: 'start' });
  }
  return (
    <div className="rp-layout">
      <section className="rp-browse">
        <div className="rp-heading">
          <h2>选择资源</h2>
          <label className="rp-search">
            <Search />
            <input
              type="search"
              placeholder="搜索当前分类名称或 ID"
              aria-label="搜索资源"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
            />
          </label>
        </div>
        <div className="rp-tabs" role="group" aria-label="资源分类">
          {tabs.map((t) => {
            const n = t.rows.filter((r) => selected.has(r.id)).length;
            return (
              <button
                key={t.category}
                aria-pressed={category === t.category}
                onClick={() => {
                  setCategory(t.category);
                  setQuery('');
                  setCursor(0);
                }}
              >
                {t.name}{' '}
                <small>
                  {n ? n + '/' : ''}
                  {t.rows.length}
                </small>
              </button>
            );
          })}
        </div>
        <div className="rp-actions">
          <label>
            <input
              type="checkbox"
              checked={chosen}
              onChange={(e) => {
                setChosen(e.target.checked);
                setCursor(0);
              }}
            />
            仅看已选
          </label>
          <span>{filtered.length} 项</span>
          <button
            disabled={busy || !filtered.length}
            onClick={() =>
              change(
                filtered.map((t) => t.id),
                !full,
              )
            }
          >
            {full ? '取消全选' : query.trim() ? '全选搜索结果' : '全选当前分类'}
          </button>
        </div>
        <div className={'rp-grid rp-' + category}>
          {visible.map((item) => (
            <button
              className="rp-tile"
              key={item.id}
              data-id={item.id}
              disabled={busy}
              aria-pressed={selected.has(item.id)}
              onClick={() => change([item.id], !selected.has(item.id))}
            >
              <Preview id={item.id} />
              <span className="rp-caption">
                <span>
                  <strong title={item.name}>
                    {item.name.replace('可视化大屏标题栏设计素材 · 样式', '可视化标题栏 · ')}
                  </strong>
                  <code>{item.id}</code>
                </span>
                <i>{selected.has(item.id) && <Check />}</i>
              </span>
            </button>
          ))}
        </div>
        {!filtered.length && (
          <div className="rp-zero">
            {chosen ? '当前分类没有匹配的已选资源' : '未找到匹配的资源'}
            <button
              className="sk-btn"
              onClick={() => {
                setQuery('');
                setChosen(false);
                setCursor(0);
              }}
            >
              显示全部
            </button>
          </div>
        )}
        {pages > 1 && (
          <div className="rp-pagination">
            <button className="sk-btn" aria-label="上一页" disabled={!page} onClick={() => jump(page - 1)}>
              <ChevronLeft />
            </button>
            <select aria-label="跳转页码" value={page} onChange={(e) => jump(Number(e.target.value))}>
              {Array.from({ length: pages }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1} / {pages}
                </option>
              ))}
            </select>
            <button
              className="sk-btn"
              aria-label="下一页"
              disabled={page + 1 >= pages}
              onClick={() => jump(page + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </section>
      <aside className="rp-package">
        <div className="rp-heading">
          <h2>
            <Boxes />
            打包清单
          </h2>
          <button
            className="rp-link"
            onClick={() => onChange(new Set(all))}
            disabled={busy || count === all.length}
          >
            全部加入
          </button>
        </div>
        <input
          type="file"
          accept=".json,application/json"
          aria-label="导入资源清单"
          hidden
          ref={upload}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void restore(file);
          }}
        />
        {status && (
          <p className="rp-status" role="status">
            {status}
            <button onClick={() => setStatus('')} aria-label="关闭提示">
              <X />
            </button>
          </p>
        )}
        <div className="rp-included">
          <strong>基础组件库</strong>
          <span>
            <Check />
            始终包含
          </span>
        </div>
        {tabs.map((t) => {
          const included = t.rows.filter((r) => selected.has(r.id));
          return (
            <div key={t.category} className="rp-row">
              <span>{t.name}</span>
              <b>{included.length}</b>
              <button
                aria-label={'移除全部' + t.name}
                disabled={busy || !included.length}
                onClick={() =>
                  change(
                    included.map((i) => i.id),
                    false,
                  )
                }
              >
                <X />
              </button>
            </div>
          );
        })}
        <div className="rp-formats">
          <strong>标题 · SVG 代码版</strong>
          <p>支持主题换色和文字编辑。</p>
        </div>
        <div className="rp-downloads">
          <button className="sk-btn sk-main" disabled={busy} onClick={skill}>
            <Package />
            {count ? '导出 Skill 包 · ' + count + ' 项' : '导出基础 Skill 包'}
          </button>
          <button className="sk-btn" disabled={busy} onClick={starter}>
            <Download />
            导出 React 工程
          </button>
          <p>
            {resources.scenes.length ? '沙盘含模型、贴图和交互，需 WebGL 2。' : ''}React
            工程另含上次运行的需求和配方。
          </p>
        </div>
        <div className="rp-heading">
          <button className="rp-link" disabled={busy} onClick={() => upload.current?.click()}>
            <FileUp />
            导入清单
          </button>
          {count > 0 && (
            <>
              <button
                className="rp-link"
                onClick={() => download('resources.json', JSON.stringify(resources, null, 2))}
              >
                <FileJson2 />
                下载清单
              </button>
              <button className="rp-link" disabled={busy} onClick={() => onChange(new Set())}>
                清空已选
              </button>
            </>
          )}
        </div>
        {count > 0 && (
          <details className="rp-sample">
            <summary>查看调用示例</summary>
            <p>在解压后的 Skill 目录中运行</p>
            <pre>{commands}</pre>
            <CopyButton text={commands} label="复制命令" />
          </details>
        )}
        <button className="rp-guide" onClick={guide}>
          接入 Codex、Claude Code 或 Cursor <ArrowRight />
        </button>
      </aside>
    </div>
  );
}
