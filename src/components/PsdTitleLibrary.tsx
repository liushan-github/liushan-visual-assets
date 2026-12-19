import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Folder,
  Layers3,
  LayoutPanelTop,
  PanelTop,
  RotateCcw,
  Search,
  Text,
  X,
} from 'lucide-react';
import { DvEmptyState } from '../lib/components/EmptyStates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DvThemeProvider, useDvTheme } from '../lib/DvThemeProvider';
import {
  DvMainTitle,
  DvSectionTitle,
  DvFramedTitle,
  PsdTitleArtwork,
} from '../lib/components/PsdTitles';
import {
  getPsdTitleImage,
  getPsdTitleLayers,
  getPsdTitleLayerDownload,
  getPsdTitleLayerUrl,
  getPsdTitleStyle,
  getPsdTitleStyles,
  getPsdTitleVector,
  hasAuthoredPsdTitleVector,
  LOCAL_TITLE_CUTOUTS,
  PSD_CUTOUT_SOURCE_NAMES,
  PSD_TITLE_CATEGORIES,
  type PsdTitleCategory,
  type PsdTitleConfig,
  type PsdTitleLayer,
  type PsdTitleStyle,
} from '../lib/psdTitles';
import { getMatchingThemePreset } from '../lib/theme';
import { THEME_PRESETS, type ThemePreset } from '../lib/types';
import './psd-title-library.css';

const categories: PsdTitleCategory[] = ['main', 'section', 'framed'];
const icons = { main: PanelTop, section: Text, framed: LayoutPanelTop };
const pageSize = 18;
// Board colors sampled from the merged Photoshop canvases.
const sheetColors: Record<string, string> = {
  '可视化大屏标题栏设计素材.psd': '#121212',
  '大标题PSD素材.psd': '#030C17',
  '大标题合集-62个.psd': '#030E21',
  '大标题合集-64个.psd': '#030C17',
  '小标题加框合集-35个.psd': '#030E21',
  '小标题合集-55个.psd': '#000E1A',
};
const renderers = { main: DvMainTitle, section: DvSectionTitle, framed: DvFramedTitle };

export function PsdCollectionLinks({ onOpen }: { onOpen: (category: PsdTitleCategory) => void }) {
  return (
    <nav className="psd-shortcuts" aria-label="标题素材分类">
      {categories.map((category) => {
        const Icon = icons[category];
        return (
          <button key={category} onClick={() => onOpen(category)}>
            <Icon size={18} />
            <span>
              <strong>{PSD_TITLE_CATEGORIES[category].name}</strong>
              <small>{getPsdTitleStyles(category).length} 款可调用</small>
            </span>
            <ArrowRight size={14} />
          </button>
        );
      })}
    </nav>
  );
}

type Colors = Pick<PsdTitleConfig, 'primaryColor' | 'secondaryColor'>;
type Palette = readonly [string, string];
type TitleMode = 'code' | 'cutout';
const modes: Record<TitleMode, string> = {
  code: '代码版',
  cutout: '无字切图',
};
const colorFields = [
  { key: 'primaryColor', name: '主色' },
  { key: 'secondaryColor', name: '辅色' },
] as const;

function snippet(entry: PsdTitleStyle, {
  renderMode, title, withContent, config, theme, inherit,
}: {
  renderMode: TitleMode;
  title?: string;
  withContent: boolean;
  config?: PsdTitleConfig;
  theme: ThemePreset | null;
  inherit: boolean;
}): string {
  const name = PSD_TITLE_CATEGORIES[entry.category].component;
  const imports: string[] = [name];
  if (theme) imports.push('DvThemeProvider');
  if (theme && inherit) imports.push('useDvTheme');
  const props = [`variant=${JSON.stringify(entry.id)}`, `renderMode=${JSON.stringify(renderMode)}`];
  if (title) props.push(`title={${JSON.stringify(title)}}`);
  if (config && Object.keys(config).length) {
    const options = Object.entries(config).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
    props.push(`config={{ ${options.join(', ')} }}`);
  }
  const indent = theme ? '      ' : '    ';
  const element = withContent
    ? `${indent}<${name} ${props.join(' ')}>\n${indent}  <p>在线设备 · 128 台</p>\n${indent}</${name}>`
    : `${indent}<${name} ${props.join(' ')} />`;
  const palette = theme && JSON.stringify(getMatchingThemePreset(theme)?.id ?? theme);
  const markup = theme
    ? `    <DvThemeProvider theme={${inherit ? 'theme ?? ' : ''}${palette}}>\n${element}\n    </DvThemeProvider>`
    : element;
  const declaration = theme && inherit ? '\n  const theme = useDvTheme();' : '';
  return `import { ${imports.join(', ')} } from '@aether-dv/ui';\n\nexport function DashboardTitle() {${declaration}\n  return (\n${markup}\n  );\n}`;
}

type Backdrop = 'dark' | 'light' | 'checker';
const backdrops: { id: Backdrop; name: string }[] = [
  { id: 'dark', name: '深色' },
  { id: 'light', name: '浅色' },
  { id: 'checker', name: '棋盘格' },
];
const previewZooms = [
  { scale: 'fit', text: '适应', label: '适应画布' },
  { scale: 1, text: '100%', label: '查看原尺寸' },
  { scale: 2, text: '200%', label: '200%' },
  { scale: 4, text: '400%', label: '400%' },
  { scale: 8, text: '800%', label: '800%' },
] as const;
type PreviewZoom = typeof previewZooms[number]['scale'];

function LayerSwitch({ mode, onChange }: {
  mode: TitleMode;
  onChange: (value: TitleMode) => void;
}) {
  return (
    <div className="psd-layer-switch" role="group" aria-label="标题预览方式">
      {(Object.keys(modes) as TitleMode[]).map((item) => (
        <button key={item} type="button" aria-pressed={mode === item} onClick={() => onChange(item)}>
          {modes[item]}
        </button>
      ))}
    </div>
  );
}

function SourceLayer({ layer, onDownloadError, withinGroupImage = false }: {
  layer: PsdTitleLayer;
  onDownloadError: (failed: boolean) => void;
  withinGroupImage?: boolean;
}) {
  const children = layer.children ?? [];
  const group = layer.kind === 'group';
  const Icon = group ? Folder : Layers3;
  const [left, top, right, bottom] = layer.bounds;
  const dimensions = right > left && bottom > top ? `${right - left} × ${bottom - top}` : '';
  const filename = `${layer.name.replace(/[/\\:]/g, '·').trim()} [${layer.id}].png`;
  const label = (
    <>
      <ChevronRight className="psd-source-layer-chevron" size={13} aria-hidden="true" />
      <Icon size={14} aria-hidden="true" />
      <span className="psd-source-layer-name" title={`图层 ID ${layer.id}`}>{layer.name}</span>
      {layer.file ? (
        <>
          {dimensions && <small className="psd-source-layer-size">{dimensions}</small>}
          <a
            href={getPsdTitleLayerUrl(layer.file)}
            download={filename}
            aria-label={`下载${layer.name} PNG`}
            onClick={async (event) => {
              const file = layer.file;
              if (!file || !import.meta.env.PROD) return;
              event.preventDefault();
              onDownloadError(false);
              try {
                const link = document.createElement('a');
                link.href = await getPsdTitleLayerDownload(file);
                link.download = filename;
                link.click();
              } catch {
                onDownloadError(true);
              }
            }}
          >
            <ArrowDownToLine size={13} aria-hidden="true" /> PNG
          </a>
        </>
      ) : layer.note ? (
        <small className="psd-source-layer-note">{layer.note}</small>
      ) : !children.length && withinGroupImage ? (
        <small className="psd-source-layer-note">随组图导出</small>
      ) : null}
    </>
  );
  return (
    <li className="psd-source-layer" data-psd-layer-id={layer.id}>
      {children.length ? (
        <details>
          <summary className="psd-source-layer-row">{label}</summary>
          <ul>
            {children.map((child) => (
              <SourceLayer layer={child} onDownloadError={onDownloadError} withinGroupImage={withinGroupImage || (group && Boolean(layer.file))} key={child.id} />
            ))}
          </ul>
        </details>
      ) : (
        <div className="psd-source-layer-row">{label}</div>
      )}
    </li>
  );
}

function SourceLayerCuts({ entry }: { entry: PsdTitleStyle }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ layers: readonly PsdTitleLayer[] } | 'error'>();
  const [downloadFailed, setDownloadFailed] = useState(false);
  useEffect(() => {
    if (!attempt) return;
    let active = true;
    getPsdTitleLayers(entry).then(
      (layers) => { if (active) setResult({ layers }); },
      () => { if (active) setResult('error'); },
    );
    return () => { active = false; };
  }, [entry, attempt]);
  return (
    <details className="psd-source-layers" onToggle={(event) => {
      if (event.currentTarget.open) setAttempt(current => current || 1);
    }}>
      <summary>
        <Folder size={16} aria-hidden="true" />
        PSD 图层切图
        <ChevronRight className="psd-source-layers-chevron" size={14} aria-hidden="true" />
      </summary>
      {result === 'error' ? (
        <div className="psd-source-layers-message">
          <p role="status">图层清单暂时无法读取。</p>
          <button type="button" onClick={() => { setResult(undefined); setAttempt(current => current + 1); }}>
            重试
          </button>
        </div>
      ) : result?.layers.length ? (
        <>
          <ul className="psd-source-layer-list" aria-label="PSD 原始图层">
            {result.layers.map(layer => <SourceLayer layer={layer} onDownloadError={setDownloadFailed} key={layer.id} />)}
          </ul>
          {downloadFailed && <p role="status" className="psd-source-layers-message">PNG 暂时无法读取，请再次点击下载。</p>}
        </>
      ) : (
        <p role="status" className="psd-source-layers-message">
          {result ? '该款暂无分层切图。' : '正在读取 PSD 图层…'}
        </p>
      )}
    </details>
  );
}

function TitlePreview({
  entry,
  onClose,
  onStep,
  canPrevious,
  canNext,
  mode,
  onMode,
  saved,
  onSave,
  background,
  onBackground,
}: {
  background: Backdrop;
  onBackground: (value: Backdrop) => void;
  saved: boolean;
  onSave: (id: string) => void;
  entry: PsdTitleStyle;
  onClose: () => void;
  onStep: (direction: number) => void;
  canPrevious: boolean;
  canNext: boolean;
  mode: TitleMode;
  onMode: (value: TitleMode) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const codePanel = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState<PreviewZoom>('fit');
  const zoomed = zoom !== 'fit';
  const previewWidth = zoomed
    ? entry.width * zoom
    : `min(100%, ${entry.width}px, ${(entry.width / entry.height) * (entry.category === 'framed' ? 54 : 32)}dvh)`;
  const [edit, setEdit] = useState(false);
  const [title, setTitle] = useState('');
  const [withContent, setWithContent] = useState(false);
  const [status, setStatus] = useState('');
  const [paletteChoice, setPaletteChoice] = useState('theme');
  const [colors, setColors] = useState<Colors>({});
  const [sourcePalette, setSourcePalette] = useState<Palette>();
  const inheritedTheme = useDvTheme();
  const useSourceColors = paletteChoice === 'source';
  const previewTheme = useSourceColors ? null : paletteChoice === 'theme'
    ? inheritedTheme
    : THEME_PRESETS.find(theme => theme.id === paletteChoice) ?? null;
  const config = mode === 'code' ? { ...colors, ...(useSourceColors && { followTheme: false }) } : undefined;
  const hasArtwork = !LOCAL_TITLE_CUTOUTS || mode === 'code' || Boolean(entry.cutout);
  const canEdit = hasArtwork && Boolean(entry.textBox);
  const [download, setDownload] = useState<{ id:string; url:string }>();
  const Renderer = renderers[entry.category];
  const previewTitle = edit && canEdit ? title : undefined;
  const framed = hasArtwork && entry.category === 'framed' && entry.role !== 'cover';
  const code = snippet(entry, {
    renderMode: mode, title: previewTitle, withContent: framed && withContent, config,
    theme: mode === 'code' ? previewTheme : null, inherit: paletteChoice === 'theme',
  });
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    element?.showModal();
    return () => {
      element?.close();
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!LOCAL_TITLE_CUTOUTS || !entry.cutout) return;
    let active = true;
    getPsdTitleImage(entry, 'cutout').then(
      (url) => {
        if (active) setDownload({id:entry.id,url});
      },
      () => {
        if (active) setStatus('素材图片未能读取');
      },
    );
    return () => {
      active = false;
    };
  }, [entry]);
  useEffect(() => {
    if (mode !== 'code') return;
    let active = true;
    getPsdTitleVector(entry).then(
      (vector) => { if (active) setSourcePalette(vector.palette); },
      () => { if (active) setStatus('矢量样式未能读取'); },
    );
    return () => { active = false; };
  }, [entry, mode]);

  function downloadSvg() {
    const vector = stage.current?.querySelector<SVGSVGElement>('svg[data-title-vector]');
    if (!vector) return;
    const svg = vector.cloneNode(true) as SVGSVGElement;
    svg.querySelector('[data-adaptive-title-lines]')?.remove();
    for (const property of ['position', 'inset', 'width', 'height', 'pointer-events']) {
      svg.style.removeProperty(property);
    }
    svg.setAttribute('width', String(entry.width));
    svg.setAttribute('height', String(entry.height));
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${entry.id}.svg`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus('已复制 React 调用');
    } catch {
      const selection = window.getSelection();
      if (selection && codePanel.current) {
        const range = document.createRange();
        range.selectNodeContents(codePanel.current);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
          if (document.execCommand('copy')) {
            selection.removeAllRanges();
            setStatus('已复制 React 调用');
            return;
          }
        } catch {
          /* Manual copy remains available. */
        }
      }
      setStatus('请选中下方代码复制');
    }
  }
  return (
    <dialog
      ref={dialog}
      className="psd-detail"
      aria-labelledby="psd-detail-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="psd-detail-body">
        <header className="psd-detail-head">
          <div>
            <small>{PSD_TITLE_CATEGORIES[entry.category].name}</small>
            <h2 id="psd-detail-heading">{entry.name}</h2>
          </div>
          <div className="psd-detail-actions">
            <button
              aria-label={saved ? '取消收藏标题' : '收藏标题'}
              title={saved ? '取消收藏标题' : '收藏标题'}
              aria-pressed={saved}
              onClick={() => onSave(entry.id)}
            >
              <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button aria-label="上一款" disabled={!canPrevious} onClick={() => onStep(-1)}>
              <ChevronLeft size={17} />
            </button>
            <button aria-label="下一款" disabled={!canNext} onClick={() => onStep(1)}>
              <ChevronRight size={17} />
            </button>
            <button aria-label="关闭标题预览" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>
        <div
          ref={stage}
          className={`psd-large-stage bg-${background} group-${entry.category}${zoomed ? ' psd-native-size' : ''}`}
          style={{ backgroundColor: background === 'dark' ? previewTheme?.backgroundColor ?? sheetColors[entry.source] : undefined }}
          role={zoomed ? 'region' : undefined}
          tabIndex={zoomed ? 0 : undefined}
          aria-label={zoomed ? `${zoom * 100}% 预览，可滚动查看细节` : undefined}
        >
          <div className="psd-preview-art" style={{ width: previewWidth }}>
            <div>
              <DvThemeProvider theme={previewTheme}>
                <Renderer
                  {...{
                    variant: entry.id,
                    title: previewTitle,
                    renderMode: mode,
                    config,
                    children: framed && withContent ? <p>在线设备 · 128 台</p> : undefined,
                  }}
                />
              </DvThemeProvider>
            </div>
          </div>
        </div>
        {LOCAL_TITLE_CUTOUTS && !hasArtwork && (
          <p role="status" className="psd-font-note">
            该款暂无无字切图，可切换至代码版。
          </p>
        )}
        <div className="psd-preview-options">
          {LOCAL_TITLE_CUTOUTS && (
            <LayerSwitch
              mode={mode}
              onChange={(value) => {
                onMode(value);
                setStatus('');
              }}
            />
          )}
          <div className="psd-backgrounds" role="group" aria-label="预览背景">
            {backdrops.map((item) => (
              <button
                key={item.id}
                aria-pressed={background === item.id}
                onClick={() => onBackground(item.id)}
              >
                <i className={`bg-${item.id}`} />
                {item.name}
              </button>
            ))}
          </div>
          <div className="psd-layer-switch psd-zoom" role="group" aria-label="预览缩放">
            {previewZooms.map(({ scale, text, label }) => (
              <button key={scale} type="button" aria-label={label} aria-pressed={scale === zoom}
                onClick={() => setZoom(scale)}>
                {text}
              </button>
            ))}
          </div>
          <div className="psd-download-options">
            {mode === 'code' && (
              <button type="button" onClick={downloadSvg} disabled={!sourcePalette}>
                <ArrowDownToLine size={14} /> 下载 SVG
              </button>
            )}
            {LOCAL_TITLE_CUTOUTS && download?.id === entry.id && (
              <a
                href={download.url}
                download={entry.cutout?.split('/').pop()}
              >
                <ArrowDownToLine size={14} />
                下载无字 PNG
              </a>
            )}
          </div>
        </div>
        {mode === 'code' && (
          <div className="psd-palette-controls" role="group" aria-label="矢量配色">
            <label>
              配色
              <select aria-label="代码版配色" value={paletteChoice} onChange={(event) => {
                setPaletteChoice(event.target.value);
                if (event.target.value === 'source') setColors({});
                setStatus('');
              }}>
                <option value="theme">跟随当前主题</option>
                <option value="source">素材原色</option>
                {THEME_PRESETS.map(theme => <option value={theme.id} key={theme.id}>{theme.cnName}</option>)}
              </select>
            </label>
            {colorFields.map(({ key, name }, index) => {
              const value = colors[key] ?? previewTheme?.[key] ?? sourcePalette?.[index];
              return (
                <div key={key} className="psd-color">
                  <label>
                    {name}
                    <input
                      type="color"
                      value={value?.length === 4 ? '#' + value.slice(1).replace(/./g, digit => digit + digit) : value ?? '#000000'}
                      disabled={!value}
                      onChange={(event) => {
                        setColors({ ...colors, [key]: event.target.value });
                        setStatus('');
                      }}
                    />
                  </label>
                  {colors[key] && (
                    <button type="button" aria-label={`重置${name}`} title={`重置${name}`} onClick={() => {
                      const next = { ...colors };
                      delete next[key];
                      setColors(next);
                      setStatus('');
                    }}>
                      <RotateCcw size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <dl className="psd-metadata">
          {LOCAL_TITLE_CUTOUTS ? (
            <>
              <div>
                <dt>来源文件</dt>
                <dd>{entry.source}</dd>
              </div>
              <div>
                <dt>{entry.sourceGroup ? '图层组' : '素材编号'}</dt>
                <dd>{entry.sourceGroup ?? entry.sourceIndex}</dd>
              </div>
            </>
          ) : (
            <>
              <div>
                <dt>素材编号</dt>
                <dd>{entry.id}</dd>
              </div>
              <div>
                <dt>素材格式</dt>
                <dd>SVG 代码版</dd>
              </div>
            </>
          )}
          <div>
            <dt>素材尺寸</dt>
            <dd>
              {entry.width} × {entry.height} px
            </dd>
          </div>
          {LOCAL_TITLE_CUTOUTS && entry.cutoutSource && (
            <div>
              <dt>无字图片来源</dt>
              <dd>{PSD_CUTOUT_SOURCE_NAMES[entry.cutoutSource]}</dd>
            </div>
          )}
          {LOCAL_TITLE_CUTOUTS && entry.cutout && (
            <div className="psd-export-location">
              <dt>整款 PNG 文件</dt>
              <dd>{entry.cutout}</dd>
            </div>
          )}
        </dl>
        {LOCAL_TITLE_CUTOUTS && <SourceLayerCuts entry={entry} />}
        <div className="psd-live-controls">
          {canEdit && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={edit}
                  onChange={(e) => {
                    setEdit(e.target.checked);
                    setStatus('');
                  }}
                />
                添加标题
              </label>
              {edit && (
                <input
                  type="text"
                  aria-label="主标题文字"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setStatus('');
                  }}
                />
              )}
            </>
          )}
          {framed && (
            <label>
              <input
                type="checkbox"
                checked={withContent}
                onChange={(e) => {
                  setWithContent(e.target.checked);
                  setStatus('');
                }}
              />
              预览内容插槽
            </label>
          )}
        </div>
        {edit && canEdit && entry.textBox?.fontFamily && (
          <p className="psd-font-note">
            标题字体 <code>{entry.textBox.fontFamily}</code> · 本机缺少时使用系统字体
          </p>
        )}
        {hasArtwork && (
          <div className="psd-code">
            <header>
              <strong>
                <Code2 size={15} />
                React 调用
              </strong>
              <button onClick={copy}>
                {status.includes('已复制') ? <Check size={14} /> : <Copy size={14} />}
                {status.includes('已复制') ? '已复制' : '复制代码'}
              </button>
            </header>
            <pre tabIndex={0}>
              <code ref={codePanel}>{code}</code>
            </pre>
          </div>
        )}
        <p aria-live="polite" className="psd-status">
          {status}
        </p>
      </div>
    </dialog>
  );
}

// A full-resolution title can contain thousands of gradient stops. Keep its
// layout box in the catalogue, and mount the SVG only near the viewport.
function TitleThumbnail({ entry, mode, paused }: {
  entry: PsdTitleStyle;
  mode: TitleMode;
  paused: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    if (paused || !box.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([item]) => setNearby(item.isIntersecting), {
      rootMargin: '100px 0px',
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [paused]);
  return (
    <div ref={box} style={{
      width: `min(100%, ${entry.width}px, ${(entry.width / entry.height) * (entry.category === 'framed' ? 148 : 90)}px)`,
      aspectRatio: `${entry.width} / ${entry.height}`,
    }}>
      {nearby && !paused && <PsdTitleArtwork entry={entry} renderMode={mode} decorative />}
    </div>
  );
}

export function PsdTitleLibrary({
  category,
  selectedId,
  onNavigate,
  favorites,
  onSave,
}: {
  favorites: string[];
  onSave: (id: string) => void;
  category: PsdTitleCategory;
  selectedId?: string;
  onNavigate: (category: PsdTitleCategory, entry?: string) => void;
}) {
  const [filters, setFilters] = useState({ query: '', authored: false, page: 1 });
  const [background, setBackground] = useState<Backdrop>('dark');
  const [mode, setMode] = useState<TitleMode>('code');
  const theme = useDvTheme();
  const top = useRef<HTMLDivElement>(null);
  const entries = useMemo(() => getPsdTitleStyles(category), [category]);
  const filtered = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (!filters.authored || hasAuthoredPsdTitleVector(entry.id)) &&
        [
          entry.name,
          entry.id,
          entry.source,
          String(entry.sourceIndex),
          '#' + String(entry.sourceIndex).padStart(2, '0'),
          entry.sourceGroup,
          entry.textBox?.text,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query),
    );
  }, [entries, filters.query, filters.authored]);
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(filters.page, lastPage);
  const start = (page - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  const selected = selectedId ? getPsdTitleStyle(selectedId) : undefined;
  const selectedIndex = filtered.findIndex((entry) => entry.id === selectedId);
  function jump(next: number) {
    setFilters({ ...filters, page: next });
    top.current?.scrollIntoView({ block: 'start' });
  }
  return (
    <main className="library-page psd-page">
      <div className="psd-intro">
        <div>
          <h1>标题素材库</h1>
          <p>
            按类别挑选标题，调整配色和文字，下载 SVG{LOCAL_TITLE_CUTOUTS && '、PNG'} 或复制 React 调用。
          </p>
        </div>
      </div>
      <nav className="psd-categories" aria-label="标题分类">
        {categories.map((id) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              aria-current={category === id ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon size={18} />
              <strong>{PSD_TITLE_CATEGORIES[id].name}</strong>
              <small>{getPsdTitleStyles(id).length}</small>
            </button>
          );
        })}
      </nav>
      <div className="psd-browser-head" ref={top}>
        <div className="section-title">
          <span className="title-mark" />
          <h2>{PSD_TITLE_CATEGORIES[category].name}</h2>
          <span className="result-count">{filtered.length}</span>
        </div>
        <div className="psd-filters">
          {LOCAL_TITLE_CUTOUTS && <LayerSwitch mode={mode} onChange={setMode} />}
          <select
            aria-label="筛选 SVG 还原方式"
            value={filters.authored ? 'authored' : 'all'}
            onChange={(e) => setFilters({ ...filters, authored: e.target.value === 'authored', page: 1 })}
          >
            <option value="all">全部款式</option>
            <option value="authored">精细重绘 SVG</option>
          </select>
          <div className="catalog-search">
            <Search size={14} />
            <input
              aria-label="搜索标题款式"
              onKeyDown={event=>{
                if(event.key==='Escape'){setFilters({...filters,query:'',page:1});event.currentTarget.blur();}
                if(event.key==='Enter' && !event.nativeEvent.isComposing && visible.length) { event.preventDefault(); onNavigate(category,visible[0].id); }
              }}
              type="search"
              placeholder="搜索款式、编号或文案"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value, page: 1 })}
            />
            {!filters.query && <kbd>/</kbd>}
          </div>
          <select
            aria-label="图库预览背景"
            value={background}
            onChange={(e) => setBackground(e.target.value as Backdrop)}
          >
            {backdrops.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}背景
              </option>
            ))}
          </select>
        </div>
      </div>
      {visible.length > 0 ? (
        <>
          <div className={`psd-grid psd-grid-${category}`}>
            {visible.map((entry) => (
              <article key={entry.id} className="psd-card">
                <div
                  className={`psd-thumb bg-${background}`}
                  aria-hidden="true"
                  style={{
                    backgroundColor: background === 'dark'
                      ? (mode === 'code' ? theme?.backgroundColor : undefined) ?? sheetColors[entry.source]
                      : undefined,
                  }}
                >
                  <TitleThumbnail entry={entry} mode={mode} paused={Boolean(selected)} />
                </div>
                <footer>
                  <div>
                    <h3>
                      <button onClick={() => onNavigate(category, entry.id)}>{entry.name}</button>
                    </h3>
                    <span>
                      {LOCAL_TITLE_CUTOUTS && mode === 'cutout' && entry.cutoutSource && PSD_CUTOUT_SOURCE_NAMES[entry.cutoutSource] + ' · '}
                      {!LOCAL_TITLE_CUTOUTS || entry.name.startsWith(entry.source.replace(/\.psd$/i, '') + ' · ') ? (
                        entry.textBox?.text || '可自定义标题'
                      ) : (
                        <>
                          {entry.source.replace(/\.psd$/i, '')} ·{' '}
                          {entry.sourceGroup ?? '#' + String(entry.sourceIndex).padStart(2, '0')}
                        </>
                      )}
                    </span>
                  </div>
                  <button
                    className="psd-card-bookmark"
                    title={favorites.includes(entry.id) ? '取消收藏' : '收藏标题'}
                    aria-label={`${favorites.includes(entry.id) ? '取消收藏' : '收藏'}${entry.name}`}
                    aria-pressed={favorites.includes(entry.id)}
                    onClick={() => onSave(entry.id)}
                  >
                    <Bookmark size={15} fill={favorites.includes(entry.id) ? 'currentColor' : 'none'} />
                  </button>
                </footer>
              </article>
            ))}
          </div>
          <div className="psd-pager">
            <span>
              {start + 1}–{Math.min(start + pageSize, filtered.length)} / {filtered.length}
            </span>
            <div>
              <button aria-label="上一页" disabled={page === 1} onClick={() => jump(page - 1)}>
                <ArrowLeft size={14} />
              </button>
              <span>
                {page} / {lastPage}
              </span>
              <button aria-label="下一页" disabled={page === lastPage} onClick={() => jump(page + 1)}>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="catalog-empty">
          <DvEmptyState
            variant="filtered-out"
            config={{ title: '没有匹配的标题样式', description: '', code: '', actionText: '清除筛选' }}
            onAction={() => setFilters({ query: '', authored: false, page: 1 })}
          />
        </div>
      )}
      {selected && selected.category === category && (
        <TitlePreview
          key={selected.id}
          entry={selected}
          mode={mode}
          onMode={setMode}
          saved={favorites.includes(selected.id)}
          onSave={onSave}
          background={background}
          onBackground={setBackground}
          onClose={() => onNavigate(category)}
          canPrevious={selectedIndex > 0}
          canNext={selectedIndex >= 0 && selectedIndex < filtered.length - 1}
          onStep={(direction) => {
            const index = selectedIndex + direction;
            setFilters({ ...filters, page: Math.floor(index / pageSize) + 1 });
            onNavigate(category, filtered[index].id);
          }}
        />
      )}
    </main>
  );
}
