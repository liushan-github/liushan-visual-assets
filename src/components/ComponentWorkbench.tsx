import { getAnalytics } from '../lib/components/dataCharts/analytics';
import { preparePlot } from '../lib/components/dataCharts/AnalyticsChart';
import type { DataChartConfig } from '../lib/types';
import { downloadVector, vectorLabel } from './vectorExport';
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft, ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Code2, Copy, Download,
  Grid3x3, Maximize, Minus, Moon, Pause, Play, Plus, RotateCcw, Scan, Sun, Terminal, X,
} from 'lucide-react';
import { componentLabel, isSectionHeading, COMPONENT_REGISTRY, generateJsonConfig, generateTsxCode } from '../lib/registry';
import type { ComponentCategory, ComponentMeta, ThemePreset } from '../lib/types';
import { FrameOptions, ExampleOptions, frameGroups } from './FrameOptions';
import { getFrameSpec } from '../lib/components/frames/catalog';
import { ComponentPreview } from './ComponentPreview';
import { getMotionStyle, MOTION_CATEGORIES } from '../lib/motionStyles';
import { PropertyInspector, EditorRange } from './PropertyInspector';
import type { SampleChartType } from './SampleCharts';
import { usePreviewFullscreen } from './usePreviewFullscreen';
import './editor.css';

interface ComponentWorkbenchProps {
  activeTheme: ThemePreset | null;
  selectedId: string;
  onBack: () => void;
  onSelectId?: (id: string) => void;
  configsById: Record<string, Record<string, unknown>>;
  onUpdateConfig: (id: string, key: string, value: unknown) => void;
  onResetConfig: (id: string) => void;
  onApplyThemeToComponent: (id: string) => void;
  onOpenSkillWithPrompt: (prompt: string) => void;
  onNotify: (message: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

type CodeTab = 'TSX' | 'JSON' | 'Skill';
const COMMANDS: Record<ComponentCategory, string> = {
  'chart-frame': '/dv-frame', 'header-frame': '/dv-header', 'data-chart': '/dv-chart',
  decoration: '/dv-screen', loading: '/dv-loading', empty: '/dv-empty',
};
const SURFACES = [
  { id: 'grid', label: '网格背景', icon: Grid3x3 },
  { id: 'dark', label: '深色背景', icon: Moon },
  { id: 'light', label: '浅色背景', icon: Sun },
] as const;
const SCALES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 6, 8];

function family(meta: ComponentMeta) {
  return getMotionStyle(meta.variant)?.category ?? (isSectionHeading(meta) ? 'section' : meta.category);
}

function downloadFile(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function highlight(line: string) {
  // Keep the code as selectable text, including user-entered strings.
  const parts = line.split(/("(?:[^"\\]|\\.)*"|'[^']*'|\b(?:import|from|export|function|type|const|return|satisfies|true|false|null|undefined|\d+(?:\.\d+)?)\b)/g);
  return parts.map((part, index) => {
    if (index % 2 === 0) return part;
    const kind = /^["']/.test(part) ? (parts[index + 1]?.startsWith(':') ? 'key' : 'string')
      : /^(true|false|null|undefined|\d)/.test(part) ? 'value' : 'keyword';
    return <span key={index} className={'editor-token-' + kind}>{part}</span>;
  });
}

export function ComponentWorkbench({
  activeTheme, selectedId, onSelectId, onBack, configsById, onUpdateConfig, onResetConfig,
  onApplyThemeToComponent, onOpenSkillWithPrompt, onNotify, onUndo, onRedo,
}: ComponentWorkbenchProps) {
  const meta = COMPONENT_REGISTRY.find(item => item.id === selectedId) ?? COMPONENT_REGISTRY[0];
  const config = configsById[meta.id] ?? meta.defaultConfig;
  const motion = getMotionStyle(meta.variant);
  const isFrame = meta.category === 'chart-frame';
  const ornament = meta.category === 'decoration' && !isSectionHeading(meta);
  const downloadLabel=vectorLabel(meta);
  const plot=getAnalytics(meta.variant);
  const chartError=plot && preparePlot({variant:plot.variant,config:config as unknown as DataChartConfig}).error;
  const isContainer = isFrame || meta.category === 'empty' || meta.category === 'data-chart';
  const canResize = ornament || isContainer || meta.category === 'header-frame' || isSectionHeading(meta);
  const group = family(meta);
  const siblings = isFrame ? frameGroups.flatMap(item => item.items) : COMPONENT_REGISTRY.filter(item => family(item) === group);
  const index = siblings.findIndex(item => item.id === meta.id);
  const [sampleChoice, setSampleChart] = useState<SampleChartType | 'none' | 'auto'>('auto');
  const sampleChart = sampleChoice === 'auto' ? getFrameSpec(meta.variant)?.sample ?? 'area' : sampleChoice;
  const [viewport, setViewport] = useState<{ group: string; width: number; height: number }>();
  const dimensions = viewport?.group === group ? viewport : meta.defaultSize;
  const previewWidth = ornament && viewport?.group !== group
    ? Math.round(dimensions.width * Number(config.scale ?? 1)) : dimensions.width;
  const [surface, setSurface] = useState<(typeof SURFACES)[number]['id']>('grid');
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [actionNotice, setActionNotice] = useState<string>();
  const [zoom, setZoom] = useState<number>();
  const [canvas, setCanvas] = useState({ width: 0, height: 0, fit: 1 });
  const [codeTab, setCodeTab] = useState<CodeTab>('TSX');
  const [showCode, setShowCode] = useState(true);
  const [copyResult, setCopyResult] = useState<{ code: string; copied: boolean }>();
  const title = useRef<HTMLHeadingElement>(null);
  const code = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const codeId = useId();
  const scale = zoom ?? canvas.fit;
  const previousScale = SCALES.filter(value => value < scale - 0.001).pop();
  const nextScale = SCALES.find(value => value > scale + 0.001);
  const prompt = `${COMMANDS[meta.category]} 使用「${meta.cnName}」(${meta.variant})，主色 ${config.primaryColor ?? meta.defaultConfig.primaryColor}，应用于大屏模块配置`;
  const activeCode = codeTab === 'TSX' ? generateTsxCode(meta, config, activeTheme, isFrame ? sampleChoice : undefined) :
    codeTab === 'JSON' ? generateJsonConfig(meta, config) : `${prompt}\n\n${generateJsonConfig(meta, config)}`;
  const copyState = copyResult?.code === activeCode ? copyResult : undefined;

  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (expanded && !modal.open) modal.showModal();
    else if (!expanded && modal.open) modal.close();
    else return;
    expandButton.current?.focus({ preventScroll: true });
  }, [expanded]);

  const presentation = usePreviewFullscreen<HTMLElement>(expanded, toggleFullscreen, expandButton);

  // Measure the unscaled component, so fitting a narrow screen never changes its layout.
  useLayoutEffect(() => {
    const area = stage.current;
    const object = preview.current;
    if (!area || !object) return;
    const measure = () => {
      const width = object.offsetWidth;
      const height = object.offsetHeight;
      if (!width || !height) return;
      const fit = Math.min((area.clientWidth - 44) / width, (area.clientHeight - 44) / height, expanded ? 3 : 1);
      setCanvas(prev => prev.width === width && prev.height === height && prev.fit === fit
        ? prev : { width, height, fit: Math.max(0.05, fit) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(object);
    return () => observer.disconnect();
  }, [expanded]);

  useLayoutEffect(() => {
    const area = stage.current;
    if (!area) return;
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2;
    area.scrollTop = (area.scrollHeight - area.clientHeight) / 2;
  }, [scale, canvas, expanded]);

  useEffect(() => {
    if (!copyResult) return;
    const timer = window.setTimeout(() => setCopyResult(undefined), 3000);
    return () => window.clearTimeout(timer);
  }, [copyResult]);

  useEffect(() => {
    if (!actionNotice) return;
    const timer = window.setTimeout(() => setActionNotice(undefined), 2400);
    return () => window.clearTimeout(timer);
  }, [actionNotice]);

  function toggleFullscreen() {
    setZoom(undefined);
    setActionNotice(undefined);
    setExpanded(!expanded);
  }

  function switchStyle(id: string) {
    if (ornament) setViewport(undefined);
    setActionNotice(undefined);
    onSelectId?.(id);
  }

  function step(direction: number) {
    if (siblings.length > 1) switchStyle(siblings[(index + direction + siblings.length) % siblings.length].id);
  }

  function handleKeys(event: KeyboardEvent) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey ||
      (event.target as Element).closest('input, select, textarea, summary, pre, .editor-stage-scroll, [contenteditable=true]')) return;
    if (onSelectId && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  function downloadIcon() {
    if (downloadLabel) {
      downloadVector(preview.current,meta);
      return;
    }
    const source = preview.current?.querySelector<SVGSVGElement>('svg[data-empty-icon]');
    if (!source) return;
    const icon = source.cloneNode(true) as SVGSVGElement;
    icon.removeAttribute('class');
    downloadFile(new XMLSerializer().serializeToString(icon), meta.variant + '.svg', 'image/svg+xml');
  }

  async function copyCode() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(activeCode);
      copied = true;
    } catch {
      const selection = window.getSelection();
      if (selection && code.current) {
        const range = document.createRange();
        range.selectNodeContents(code.current);
        selection.removeAllRanges();
        selection.addRange(range);
        try { copied = document.execCommand('copy'); } catch { copied = false; }
        if (copied) selection.removeAllRanges();
      }
    }
    setCopyResult({ code: activeCode, copied });
  }

  const switcher = <div className="editor-switcher">
    <div className="frame-select" aria-live="polite">
      <h1 ref={title} tabIndex={-1}>{meta.cnName}</h1>
      {onSelectId && siblings.length > 1 && <>
        <ChevronDown size={17} aria-hidden="true"/>
        <select aria-label={isFrame ? '切换边框' : '切换同类组件'} value={meta.id} onChange={e => switchStyle(e.target.value)}>
          {isFrame ? <FrameOptions/> : siblings.map(item => <option key={item.id} value={item.id}>{item.cnName}</option>)}
        </select>
      </>}
    </div>
    {onSelectId && siblings.length > 1 && <div className="editor-stepper">
      <button className="editor-icon" aria-label="上一款" title="上一款 (←)" onClick={() => step(-1)}><ChevronLeft size={16}/></button>
      <span>{index + 1} / {siblings.length}</span>
      <button className="editor-icon" aria-label="下一款" title="下一款 (→)" onClick={() => step(1)}><ChevronRight size={16}/></button>
    </div>}
  </div>;

  const panel = <section ref={presentation} className="editor-panel editor-preview" aria-label="实时预览">
    <div className="editor-panel-head">
      {expanded ? switcher : <h2><Scan size={16} aria-hidden="true"/>实时预览</h2>}
      <div className="editor-tools">
        <div className="editor-segment" role="group" aria-label="画布背景">
          {SURFACES.map(({ id, label, icon: Icon }) => <button key={id} aria-pressed={surface === id} aria-label={label}
            title={label} className="editor-icon" onClick={() => setSurface(id)}><Icon size={15}/></button>)}
        </div>
        <div className="editor-zoom" role="group" aria-label="缩放预览">
          <button className="editor-icon" aria-label="缩小预览" title="缩小预览" disabled={!previousScale} onClick={() => setZoom(previousScale)}><Minus size={14}/></button>
          <button aria-label="适应画布" title="适应画布" onClick={() => setZoom(undefined)}>{Math.round(scale * 100)}%</button>
          <button className="editor-icon" aria-label="放大预览" title="放大预览" disabled={!nextScale} onClick={() => setZoom(nextScale)}><Plus size={14}/></button>
        </div>
        <button className="editor-icon" aria-label={paused || config.animated === false ? '播放动效' : '暂停动效'} disabled={config.animated === false}
          title={config.animated === false ? '请在组件属性中开启动效' : paused ? '播放动效' : '暂停动效'}
          onClick={() => setPaused(value => !value)} aria-pressed={paused}>
          {paused || config.animated === false ? <Play size={15}/> : <Pause size={15}/>}
        </button>
        <button className="editor-icon" ref={expandButton} aria-label={expanded ? '退出全屏' : '全屏预览'}
          title={expanded ? '退出全屏 (Esc)' : '全屏预览'} onClick={toggleFullscreen}>
          {expanded ? <X size={19}/> : <Maximize size={16}/>}
        </button>
      </div>
    </div>
    <div className="editor-stage" data-surface={surface} data-paused={paused}>
      <div className="editor-stage-scroll" ref={stage}>
        <div className="editor-stage-sheet" style={{ width: canvas.width * scale, height: canvas.height * scale }}>
          <div ref={preview} className="editor-preview-object"
            style={{ width: meta.category === 'loading' ? 'max-content' : previewWidth, transform: `scale(${scale})` }}>
            <ComponentPreview meta={meta} config={config} width={dimensions.width} height={dimensions.height} chart={sampleChart}
              onAction={() => (expanded ? setActionNotice : onNotify)(`已触发「${String(config.actionText)}」操作`)}/>
          </div>
        </div>
      </div>
      {expanded && actionNotice && <p className="editor-action-notice" role="status">{actionNotice}</p>}
    </div>
    {(canResize || downloadLabel) && <div className="editor-canvas-controls">
      {canResize && <>
      <EditorRange label="宽度" ariaLabel="预览最大宽度" min={ornament?96:240} max={meta.category === 'header-frame' ? 1440 : 960} unit="px"
        value={previewWidth} onChange={width => setViewport({ ...dimensions, group, width })}/>
      {isContainer && <EditorRange label="高度" ariaLabel="预览高度" min={160} max={520} unit="px"
        value={dimensions.height} onChange={height => setViewport({ ...dimensions, group, height })}/>}
      <button className="editor-icon" title="重置尺寸" aria-label="重置尺寸" disabled={viewport?.group !== group}
        onClick={() => setViewport(undefined)}><RotateCcw size={14}/></button>
      {isFrame && <select aria-label="示例图表" value={sampleChoice} onChange={e => setSampleChart(e.target.value as typeof sampleChoice)}>
        <option value="auto">推荐图表</option><ExampleOptions editor/>
      </select>}
      </>}
      {(downloadLabel || meta.category === 'empty') && <button className="editor-quiet-button" onClick={downloadIcon}
        disabled={meta.category==='data-chart' && Boolean(chartError)} title={chartError || downloadLabel || '下载 SVG'}>
        <Download size={14} aria-hidden="true"/>{downloadLabel ?? '下载 SVG'}
      </button>}
    </div>}
  </section>;

  return <main className="component-editor" onKeyDown={handleKeys}>
    <header className="editor-intro">
      <div className="editor-breadcrumb"><button onClick={onBack}><ArrowLeft size={14} aria-hidden="true"/>返回</button>
        <ChevronRight size={12} aria-hidden="true"/><span>{motion ? MOTION_CATEGORIES[motion.category].name : componentLabel(meta)}</span>
        <code>{meta.variant}</code>
      </div>
      <div className="editor-intro-row">
        {expanded ? <span>{meta.cnName}</span> : switcher}
        <button className="editor-action" onClick={() => onOpenSkillWithPrompt(prompt)}><Terminal size={15} aria-hidden="true"/>使用 Skill 调整<ArrowUpRight size={14} aria-hidden="true"/></button>
      </div>
      <p>{meta.description}</p>
    </header>
    <div className="editor-layout">
      {!expanded && panel}
      <dialog className="editor-fullscreen" ref={dialog} aria-label="全屏预览" onCancel={event => {
        event.preventDefault();
        toggleFullscreen();
      }}>{expanded && panel}</dialog>
      <PropertyInspector key={meta.id} meta={meta} config={config} activeTheme={activeTheme}
        onChange={(k, v) => onUpdateConfig(meta.id, k, v)}
        onUndo={onUndo}
        onRedo={onRedo}
        onReset={() => onResetConfig(meta.id)}
        onApplyTheme={() => onApplyThemeToComponent(meta.id)}/>
      <section className="editor-panel editor-export">
        <div className="editor-panel-head">
          <h2><button onClick={() => setShowCode(!showCode)} aria-expanded={showCode} aria-controls={codeId}>
            <Code2 size={16} aria-hidden="true"/>代码与配置<ChevronDown size={14} className={showCode ? '' : 'editor-folded'} aria-hidden="true"/>
          </button></h2>
          {showCode && <>
            <div className="editor-segment editor-code-formats" role="group" aria-label="导出格式">
              {(['TSX', 'JSON', 'Skill'] as const).map(tab => <button key={tab} aria-pressed={tab === codeTab} onClick={() => setCodeTab(tab)}>{tab}</button>)}
            </div>
            <div className="editor-tools">
              <button className="editor-icon" aria-label={`下载 ${codeTab}`} title={`下载 ${codeTab}`}
                onClick={() => downloadFile(activeCode, meta.id + '.' + (codeTab === 'Skill' ? 'txt' : codeTab.toLowerCase()), codeTab === 'JSON' ? 'application/json' : 'text/plain')}>
                <Download size={15}/>
              </button>
              <button className="editor-copy" onClick={copyCode}>
                {copyState?.copied ? <Check size={14} aria-hidden="true"/> : <Copy size={14} aria-hidden="true"/>}
                {copyState?.copied ? '已复制' : '复制代码'}
              </button>
            </div>
          </>}
        </div>
        <div id={codeId} hidden={!showCode}>
          {isFrame && codeTab === 'TSX' && sampleChoice !== 'none' && <p className="editor-export-hint">选择「空图表插槽」可仅导出容器</p>}
          {copyState?.copied && <span role="status" className="sr-only">代码已复制</span>}
          {copyState?.copied === false && <p className="editor-copy-hint" role="status">代码已选中，可按 Ctrl+C 或 ⌘C 复制。</p>}
          <pre key={codeTab} tabIndex={0} aria-label={`${codeTab} 代码`}><code ref={code}>
            {activeCode.split('\n').map((line, number) => <Fragment key={number}>{number > 0 && '\n'}<span className="editor-line" data-line={number + 1}>{highlight(line)}</span></Fragment>)}
          </code></pre>
        </div>
      </section>
    </div>
  </main>;
}
