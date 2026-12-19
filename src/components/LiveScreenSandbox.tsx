import { ORNAMENTS, ORNAMENT_GROUPS, ornamentSpec, sceneDecorationLabels } from '../lib/components/ornaments/catalog';
import { useDvTheme } from '../lib/DvThemeProvider';
import type { SceneStyle } from './sandbox/three/optics';
import { usePreviewFullscreen } from './usePreviewFullscreen';
import { FrameOptions } from './FrameOptions';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyEvent, type ReactNode } from 'react';
import {
  Check, ChevronLeft, ChevronRight, Code2, Loader2, Maximize2, Minimize2, RefreshCw, Settings2,
  SlidersHorizontal, Sparkles, RotateCcw, ChartNoAxesCombined,
} from 'lucide-react';
import { DvChartFrame } from '../lib/components/ChartFrames';
import { DvDecoration } from '../lib/components/Decorations';
import { DvHeaderFrame } from '../lib/components/HeaderFrames';
import { COMPONENT_REGISTRY } from '../lib/registry';
import { DASHBOARD_SCENARIOS } from '../lib/skills/skillsEngine';
import {
  type ChartFrameVariant,
  type DashboardScenario, type DecorationVariant, type EmptyVariant, type HeaderFrameVariant,
  type LoadingVariant, type ThemePreset,
} from '../lib/types';
import { DvDataChart, type DvDataChartProps } from '@aether-dv/ui';
import { SceneArt } from './sandbox/SceneArt';
import { SceneModel, SceneStats } from './sandbox/SceneModel';
import { scenes } from './sandbox/scenes';
import './screen-sandbox.css';

type FrameChoice = ChartFrameVariant | 'mixed';
type EmptyModule = { moduleId: string; variant: EmptyVariant };

interface LiveScreenSandboxProps {
  scenario: DashboardScenario;
  activeTheme: ThemePreset;
  onThemeChange?: (next: ThemePreset | null) => void;
  onSelectScenario: (scenario: DashboardScenario) => void;
  onUpdateScenario: (patch: Partial<DashboardScenario>) => void;
  onInspectComponent: (componentId: string) => void;
  onOpenQuickSkill: () => void;
  initialEmpty?: EmptyModule | null;
}

interface ScenarioScreenProps {
  scenario: DashboardScenario;
  theme: ThemePreset;
  originalSceneColors?: boolean;
  sceneStyle?: SceneStyle;
  onStyleChange?: (style: SceneStyle) => void;
  onThemeChange?: (next: ThemePreset | null) => void;
  frameOverride?: FrameChoice;
  scanline?: boolean;
  emptyModule?: EmptyModule | null;
  loadingIds?: string[];
  renderChart?: (chart: DvDataChartProps) => ReactNode;
  presentationControls?: ReactNode;
  onInspectComponent?: (componentId: string) => void;
}

function SceneClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <time dateTime={now.toISOString()}>
    <span>{now.toLocaleDateString('zh-CN')}</span>
    {now.toTimeString().slice(0, 8)}
  </time>;
}

export function ScenarioScreen({
  scenario, theme, originalSceneColors = false, sceneStyle, onStyleChange, onThemeChange, frameOverride = 'mixed', scanline = false, emptyModule,
  loadingIds = [], onInspectComponent, presentationControls, renderChart = chart => <DvDataChart {...chart} />,
}: ScenarioScreenProps) {
  const [localStyle,setLocalStyle] = useState<SceneStyle>(sceneStyle ?? 'hologram');
  const presenting = Boolean(presentationControls);
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    if (!presenting) { setCompact(false); return; }
    const media = window.matchMedia('(max-width: 885px), (max-height: 562px)');
    const resize = () => setCompact(media.matches);
    resize();
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, [presenting]);
  const tokens = {
    primaryColor: theme.primaryColor, secondaryColor: theme.secondaryColor,
    backgroundColor: theme.backgroundColor, glowIntensity: 24, strokeWidth: 1, animated: true, animationSpeed: scenario.animationSpeed ?? 1,
  };
  // Legacy copied TSX may still pass "mixed". Resolve it once for the whole screen.
  const variant = frameOverride === 'mixed' ? scenario.defaultFrameVariant : frameOverride;
  const model = scenes[scenario.id];
  const preset = DASHBOARD_SCENARIOS.find(s => s.id === scenario.id);
  const spatialId = preset?.modules.find(m => m.chartType === 'radar-map')?.id;
  const spatial = scenario.modules.find(m => m.id === spatialId);
  const compactOrnament = ornamentSpec(scenario.decorationVariant)?.group === 'core';
  const variables = {
    '--screen-accent': theme.primaryColor, '--screen-secondary': theme.secondaryColor,
    '--screen-panel': theme.backgroundColor,
  } as CSSProperties;

  function inspectButton(id: string, label: string, chart = false, disabled = false) {
    return onInspectComponent && (
      <button className="cockpit-inspect" disabled={disabled} onClick={() => onInspectComponent(id)} aria-label={label} title={label}>
        {chart ? <ChartNoAxesCombined size={14} aria-hidden="true"/> : <SlidersHorizontal size={14} aria-hidden="true"/>}
      </button>
    );
  }

  return (
    <section className="cockpit-screen" data-compact={compact || undefined} data-screen-frame={variant} style={variables} aria-label={scenario.headerTitle}>
      <div className="cockpit-telemetry">
        <span className="cockpit-status">{scenario.statusText}</span>
        <span className="cockpit-side-info">{scenario.leftText}</span>
        <i aria-hidden="true" />
        <span className="cockpit-side-info">{scenario.rightText}</span>
        <SceneClock/>
        {inspectButton('header-' + scenario.headerVariant, '调节大屏标题')}
        {presentationControls}
      </div>
      <div className="cockpit-screen-head">
        <DvHeaderFrame variant={scenario.headerVariant} config={{
          ...tokens, title: scenario.headerTitle, subtitle: scenario.headerSubtitle,
          leftText: '', rightText: '', showStatus: false, showTime: false, height: compact ? 60 : 80, titleSize: compact ? 20 : 26,
        }} />
      </div>

      <div className="cockpit-modules">
        {scenario.modules.map((mod, i) => {
          // A Skill can replace a module's chart without changing its grid position.
          const slot = preset?.modules.find(p => p.id === mod.id)?.chartType ?? mod.chartType;
          const map = slot === 'radar-map' && mod.chartType === 'radar-map' && model;
          const stats = slot === 'kpi-grid' && mod.chartType === 'kpi-grid' && model;
          const loading = loadingIds.includes(mod.id);
          return (
            <DvChartFrame key={mod.id} className={'cockpit-module cockpit-' + slot}
              variant={variant} headingHeight={compact ? 36 : 50} headerExtra={
                <div className="cockpit-module-actions">
                  {mod.chartType !== 'radar-map' && mod.badge && <span className="cockpit-badge">{mod.badge}</span>}
                  {!map && !stats && inspectButton('chart-' + mod.chartType, '编辑' + mod.title + '图表', true, loading)}
                  {inspectButton('frame-' + variant, '调节' + mod.title + '边框', false, loading)}
                </div>
              }
              config={{
                ...tokens, padding: 14, backgroundOpacity: 0.64, title: mod.title,
                subtitle: mod.subtitle, badge: '', showScanline: scanline,
                loading, loadingText: '正在同步数据',
                loadingVariant: scenario.loadingVariant, empty: emptyModule?.moduleId === mod.id,
                emptyVariant: emptyModule?.variant,
              }}
            >
              {map ? (
                <SceneModel key={scenario.id} name={scenario.id} scene={model} loading={loading}
                  palette={originalSceneColors ? null : theme} onThemeChange={onThemeChange}
                  style={onStyleChange && sceneStyle ? sceneStyle : localStyle} onStyleChange={onStyleChange ?? setLocalStyle}
                  ornament={<div aria-hidden="true" className={'cockpit-ornament ' + (compactOrnament ? 'is-compact' : 'is-wide')}>
                    <DvDecoration variant={scenario.decorationVariant} config={{
                      ...tokens, ...sceneDecorationLabels(scenario.decorationVariant,mod.badge,i+1), scale: 1,
                    }}/>
                  </div>}/>
              ) : stats ? (
                <SceneStats module={mod} spatial={spatial} scene={model}/>
              ) : <div className="min-h-0 flex-1" inert={loading}>
                {renderChart({
                  variant: mod.chartType, bars: mod.chartType === 'bars' ? model?.bars : undefined,
                  series: mod.chartType === 'area' || mod.chartType === 'waveform' ? model?.[mod.chartType] : undefined,
                  config: { primaryColor: theme.primaryColor, secondaryColor: theme.secondaryColor,
                    metricValue: mod.metricValue, metricUnit: mod.metricUnit, trend: mod.trend, animationSpeed: tokens.animationSpeed },
                })}
              </div>}
            </DvChartFrame>
          );
        })}
      </div>
    </section>
  );
}

export function LiveScreenSandbox({
  scenario, activeTheme, onThemeChange, onSelectScenario, onUpdateScenario, onInspectComponent, onOpenQuickSkill,
  initialEmpty,
}: LiveScreenSandboxProps) {
  const originalSceneColors = !useDvTheme() && !!onThemeChange;
  const [sceneStyle,setSceneStyle] = useState<SceneStyle>(() => {
    try { return localStorage.getItem('aether.sandbox.material') === 'hologram' ? 'hologram' : 'physical'; }
    catch { return 'physical'; }
  });
  useEffect(() => {
    try { localStorage.setItem('aether.sandbox.material',sceneStyle); }
    catch { /* Theme and camera controls work with storage disabled. */ }
  },[sceneStyle]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [frameOverride, setFrameOverride] = useState<FrameChoice>('mixed');
  const [scanline, setScanline] = useState(false);
  const [emptyModule, setEmptyModule] = useState<EmptyModule | null>(initialEmpty ?? null);
  const [loadingIds, setLoadingIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [presenting, setPresenting] = useState(false);
  const refreshTimers = useRef<number[]>([]);
  const copyTimer = useRef<number | undefined>(undefined);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const presentButton = useRef<HTMLButtonElement>(null);
  const exitButton = useRef<HTMLButtonElement>(null);
  const stageRef = usePreviewFullscreen<HTMLDivElement>(presenting, exitPresentation, presentButton);

  const current = DASHBOARD_SCENARIOS.findIndex(s => s.id === scenario.id);

  function changeScene(index: number, group?: HTMLElement) {
    const count = DASHBOARD_SCENARIOS.length;
    const next = (index + count) % count;
    if (current !== next) {
      if (presenting) stageRef.current?.scrollTo(0, 0);
      setFrameOverride('mixed');
      setCopyStatus('');
      onSelectScenario(DASHBOARD_SCENARIOS[next]);
    }
    group?.querySelectorAll('button')[next]?.focus();
  }

  function sceneKeys(event: ReactKeyEvent<HTMLElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const wrapped = !presenting && event.currentTarget.offsetWidth <= 670;
    const next = event.key === 'ArrowRight' ? current+1 : event.key === 'ArrowLeft' ? current-1 :
      wrapped && event.key === 'ArrowDown' ? current+3 : wrapped && event.key === 'ArrowUp' ? current-3 :
      event.key === 'Home' ? 0 : event.key === 'End' ? DASHBOARD_SCENARIOS.length-1 : undefined;
    if (next === undefined) return;
    event.preventDefault();
    if (presenting && !(event.target as HTMLElement).closest('.sandbox-present-nav')) {
      exitButton.current?.focus({ preventScroll: true });
    }
    changeScene(next, presenting ? undefined : event.currentTarget);
  }

  function clearRefresh() {
    refreshTimers.current.forEach(window.clearTimeout);
    refreshTimers.current = [];
  }

  const initialEmptyId = initialEmpty?.moduleId;
  const initialEmptyVariant = initialEmpty?.variant;
  useEffect(() => {
    clearRefresh();
    setLoadingIds([]);
    setRefreshing(false);
    setEmptyModule(initialEmptyId && initialEmptyVariant ? { moduleId: initialEmptyId, variant: initialEmptyVariant } : null);
    return clearRefresh;
  }, [scenario.id, initialEmptyId, initialEmptyVariant]);

  useEffect(() => { setFrameOverride('mixed'); }, [scenario.id, scenario.defaultFrameVariant]);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useEffect(() => {
    if (presenting) exitButton.current?.focus();
  }, [presenting]);

  function resetSettings() {
    if (current >= 0) onSelectScenario(DASHBOARD_SCENARIOS[current]);
    clearRefresh();
    setFrameOverride('mixed');
    setScanline(false);
    setSceneStyle('physical');
    setLoadingIds([]);
    setRefreshing(false);
    setEmptyModule(null);
  }

  function simulateRefresh() {
    clearRefresh();
    setRefreshing(scenario.modules.length > 0);
    setLoadingIds(scenario.modules.map((mod) => mod.id));
    refreshTimers.current = scenario.modules.map((mod, index) => window.setTimeout(() => {
      setLoadingIds((ids) => ids.filter((id) => id !== mod.id));
      if (index === scenario.modules.length - 1) setRefreshing(false);
    }, 750 + index * 230));
  }

  function toggleLoading() {
    clearRefresh();
    setRefreshing(false);
    setLoadingIds(loadingIds.length ? [] : scenario.modules.map((mod) => mod.id));
  }

  async function copyCode() {
    const props = JSON.stringify({
      scenario, theme: activeTheme, originalSceneColors, sceneStyle,
      frameOverride: frameOverride === 'mixed' ? scenario.defaultFrameVariant : frameOverride,
      scanline, emptyModule,
      loadingIds: refreshing ? [] : loadingIds,
    }, null, 2);
    const code = `import { DvDataChart } from '@aether-dv/ui';
import { ScenarioScreen } from '@/components/LiveScreenSandbox';

const preview = ${props} satisfies import('react').ComponentProps<typeof ScenarioScreen>;

export default function Dashboard() {
  return <ScenarioScreen {...preview} renderChart={chart => <DvDataChart {...chart} />} />;
}
`;
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus('已复制 TSX');
    } catch {
      const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = scenario.id + '.tsx';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setCopyStatus('已下载 TSX');
    }
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyStatus(''), 2200);
  }

  function exitPresentation() {
    setPresenting(false);
  }

  const registryOptions = (category: 'header-frame' | 'chart-frame' | 'decoration' | 'loading' | 'empty') =>
    COMPONENT_REGISTRY.filter((item) => item.category === category).map((item) => (
      <option key={item.id} value={item.variant}>{item.cnName}</option>
    ));

  return (
    <main className="screen-sandbox" style={{ '--screen-accent': activeTheme.primaryColor } as CSSProperties}>
      <div className="sandbox-inner">
        <div className="sandbox-heading">
          <div className="sandbox-title">
            <h1>实景沙盘</h1>
            <p>拖动旋转沙盘，滚轮缩放，点选节点查看指标。</p>
          </div>
          <button className="sandbox-control sandbox-skill" onClick={onOpenQuickSkill}><Sparkles size={15}/>运行 Skill</button>
          <div className="sandbox-actions">
            <button className="sandbox-control" ref={settingsButton} onClick={() => setSettingsOpen(!settingsOpen)}
              aria-expanded={settingsOpen} aria-controls="sandbox-settings">
              <Settings2 size={15}/>演示设置
            </button>
            <button className="sandbox-control" onClick={simulateRefresh} disabled={refreshing}>
              <RefreshCw className={refreshing ? 'animate-spin' : ''} size={14}/>{refreshing ? '刷新中' : '模拟刷新'}
            </button>
            <button className="sandbox-control" onClick={copyCode}>
              {copyStatus ? <Check size={15} /> : <Code2 size={15} />}<span aria-live="polite">{copyStatus || '复制 TSX'}</span>
            </button>
            <button className="sandbox-control sandbox-present" ref={presentButton} onClick={() => setPresenting(true)}>
              <Maximize2 size={14}/>全屏预览
            </button>
          </div>
        </div>
        <div className="sandbox-scenarios" role="group" aria-label="应用场景" onKeyDown={sceneKeys}>
          {DASHBOARD_SCENARIOS.map((item,index) => {
            const scene = scenes[item.id];
            const Icon = scene?.icon;
            return <button key={item.id} className="sandbox-scenario" aria-pressed={current===index}
              tabIndex={current===index || (current<0 && index===0) ? 0 : -1}
              style={{ '--scene-color': originalSceneColors ? scene?.accent : activeTheme.primaryColor } as CSSProperties}
              onClick={()=>changeScene(index)} title={item.name}>
              {scene && <span className={'sandbox-thumb' + (originalSceneColors ? '' : ' is-themed')} aria-hidden="true"><SceneArt scene={scene} name={item.id}/></span>}
              {Icon && <Icon size={17} aria-hidden="true"/>}
              <span>{scene?.name ?? item.name}</span>
            </button>;
          })}
        </div>
        {settingsOpen && (
          <div id="sandbox-settings" className="sandbox-settings" onKeyDown={event=>{
            if (event.key === 'Escape') {
              setSettingsOpen(false);
              settingsButton.current?.focus();
            }
          }}>
            <label>大屏标题<select value={scenario.headerVariant} onChange={(e) => onUpdateScenario({ headerVariant: e.target.value as HeaderFrameVariant })}>
              {registryOptions('header-frame')}
            </select></label>
            <label>模块边框<select value={frameOverride} onChange={(e) => setFrameOverride(e.target.value as FrameChoice)}>
              <option value="mixed">场景默认 · {COMPONENT_REGISTRY.find(item => item.id === 'frame-' + scenario.defaultFrameVariant)?.cnName}</option><FrameOptions useVariant/>
            </select></label>
            <label>空间装饰<select value={scenario.decorationVariant} onChange={(e) => onUpdateScenario({ decorationVariant: e.target.value as DecorationVariant })}>
              {Object.entries(ORNAMENT_GROUPS).map(([group,label])=>
                <optgroup label={label} key={group}>
                  {ORNAMENTS.filter(item=>item.group===group).map(item=>
                    <option value={item.variant} key={item.variant}>{item.name}</option>)}
                </optgroup>)}
              <optgroup label="自定义小标题">
                {COMPONENT_REGISTRY.filter(item=>item.category==='decoration' && !ornamentSpec(item.variant)).map(item=>
                  <option key={item.id} value={item.variant}>{item.cnName}</option>)}
              </optgroup>
            </select></label>
            <label>加载动效<select value={scenario.loadingVariant} onChange={(e) => onUpdateScenario({ loadingVariant: e.target.value as LoadingVariant })}>
              {registryOptions('loading')}
            </select></label>
            <label>空数据模块<select value={emptyModule?.moduleId ?? ''} onChange={(e) => setEmptyModule(e.target.value ? { moduleId: e.target.value, variant: emptyModule?.variant ?? 'no-data' } : null)}>
              <option value="">关闭</option>
              {scenario.modules.map((mod) => <option key={mod.id} value={mod.id}>{mod.title}</option>)}
            </select></label>
            {emptyModule && <label>空数据样式<select value={emptyModule.variant} onChange={(e) => setEmptyModule({ ...emptyModule, variant: e.target.value as EmptyVariant })}>
              {registryOptions('empty')}
            </select></label>}
            <label className="sandbox-toggle"><input type="checkbox" checked={scanline} onChange={(e) => setScanline(e.target.checked)} />扫描纹理</label>
            <button className="sandbox-control" onClick={toggleLoading} aria-pressed={loadingIds.length > 0}>
              <Loader2 size={14} />{loadingIds.length ? '结束加载' : '常驻加载'}
            </button>
            <button className="sandbox-control" onClick={resetSettings}><RotateCcw size={14}/>恢复默认</button>
          </div>
        )}

        <div className={'sandbox-stage' + (presenting ? ' is-presenting' : '')} ref={stageRef} tabIndex={-1}
          role={presenting ? 'dialog' : undefined} aria-modal={presenting || undefined}
          aria-label={presenting ? '全屏预览' : undefined} onKeyDown={presenting ? e=>{
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') e.stopPropagation();
            sceneKeys(e);
          } : undefined}>
          <ScenarioScreen scenario={scenario} theme={activeTheme} frameOverride={frameOverride}
            presentationControls={presenting && <div className="sandbox-present-nav">
              <button className="sandbox-control" onClick={()=>changeScene(current-1)} aria-label="上一场景"><ChevronLeft size={16}/></button>
              <span aria-live="polite">{scenes[scenario.id]?.name ?? scenario.name}</span>
              <button className="sandbox-control" onClick={()=>changeScene(current+1)} aria-label="下一场景"><ChevronRight size={16}/></button>
              <button className="sandbox-control sandbox-exit" ref={exitButton} onClick={exitPresentation}>
                <Minimize2 size={14}/>退出全屏
              </button>
            </div>}
            originalSceneColors={originalSceneColors} onThemeChange={onThemeChange}
            sceneStyle={sceneStyle} onStyleChange={setSceneStyle}
            scanline={scanline} emptyModule={emptyModule} loadingIds={loadingIds}
            onInspectComponent={presenting ? undefined : onInspectComponent} />
        </div>
        <div className="sandbox-foot"><span><i />演示数据</span><span>{scenario.modules.length} 个模块<span aria-hidden="true"> · </span>{activeTheme.cnName}</span></div>
      </div>
    </main>
  );
}
