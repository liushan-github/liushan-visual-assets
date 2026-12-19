import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Box,
  Focus,
  MapPin,
  MapPinOff,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scan,
  X,
} from 'lucide-react';
import { getMatchingThemePreset } from '../../lib/theme';
import type { SceneStyle } from './three/optics';
import { THEME_PRESETS, type ThemePreset, type DashboardModuleSpec } from '../../lib/types';
import { SceneArt } from './SceneArt';
import type { Scene } from './scenes';
import { mountModel } from './three/viewer';

interface Props {
  name: string;
  scene: Scene;
  ornament: ReactNode;
  loading: boolean;
  palette: ThemePreset | null;
  onThemeChange?: (next: ThemePreset | null) => void;
  style: SceneStyle;
  onStyleChange: (style: SceneStyle) => void;
}

export function SceneModel({
  name,
  scene,
  ornament,
  loading,
  palette,
  style,
  onStyleChange,
  onThemeChange,
}: Props) {
  const [selected, setSelected] = useState(-1);
  const [hidden, setHidden] = useState(false);
  const [tour, setTour] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [renderer, setRenderer] = useState<'starting' | 'webgl' | 'fallback'>('starting');
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<typeof mountModel>>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const point = scene.points[selected];
  const themeId = palette ? (getMatchingThemePreset(palette)?.id ?? 'custom') : 'original';
  const appearance = useRef({ palette, style });
  useLayoutEffect(() => {
    appearance.current = { palette, style };
    viewer.current?.setStyle(palette, style);
  }, [palette, style]);

  useEffect(() => {
    function fallback() {
      setTour(false);
      viewer.current?.dispose();
      viewer.current = null;
      setRenderer('fallback');
    }
    // Start after layout to avoid acquiring a throwaway context on a StrictMode remount.
    const start = requestAnimationFrame(() => {
      try {
        viewer.current = mountModel(
          host.current!,
          name,
          buttons.current,
          () => setTour(false),
          fallback,
          scene.accent,
        );
        viewer.current?.setStyle(appearance.current.palette, appearance.current.style);
        setRenderer(viewer.current ? 'webgl' : 'fallback');
      } catch (error) {
        console.error('沙盘初始化失败', error);
        fallback();
      }
    });
    return () => {
      cancelAnimationFrame(start);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [name, attempt, scene.accent]);

  useEffect(() => {
    viewer.current?.setMotion(tour && !loading, hidden);
    if (!tour || loading) return;
    const timer = window.setInterval(() => setSelected((i) => (i + 1) % scene.points.length), 3600);
    return () => window.clearInterval(timer);
  }, [tour, scene, loading, hidden, renderer]);

  function select(index: number) {
    setTour(false);
    const next = index === selected ? -1 : index;
    viewer.current?.inspectAnchor(next);
    setSelected(next);
  }
  function close() {
    buttons.current[selected]?.focus({ preventScroll: true });
    select(-1);
  }
  function toggleView() {
    const layer = dialog.current!;
    layer.close();
    if (expanded) layer.show();
    else layer.showModal();
    setExpanded(!expanded);
    expandButton.current?.focus({ preventScroll: true });
  }
  function reset(top = false) {
    select(-1);
    viewer.current?.reset(top);
  }
  function zoom(factor: number) {
    setTour(false);
    viewer.current?.zoom(factor);
  }

  return (
    <dialog
      open
      className="cockpit-model"
      ref={dialog}
      data-scene={name}
      data-renderer={renderer}
      data-palette={themeId}
      data-scene-style={style}
      aria-label={scene.name + '三维沙盘'}
      inert={loading}
      onCancel={(event) => {
        event.preventDefault();
        if (expanded) toggleView();
      }}
      onKeyDown={(e) => {
        if (expanded) e.stopPropagation();
        if (e.key === 'Escape' && (point || expanded)) {
          e.preventDefault();
          e.stopPropagation();
          if (point) close();
          else toggleView();
        }
      }}
    >
      <div
        ref={host}
        className="cockpit-viewer"
        tabIndex={renderer === 'webgl' ? 0 : -1}
        aria-label={scene.alt + '，方向键旋转，加减键缩放，Home 键复位'}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || !viewer.current) return;
          switch (e.key) {
            case 'ArrowLeft':
              viewer.current.rotate(0.13, 0);
              break;
            case 'ArrowRight':
              viewer.current.rotate(-0.13, 0);
              break;
            case 'ArrowUp':
              viewer.current.rotate(0, -0.09);
              break;
            case 'ArrowDown':
              viewer.current.rotate(0, 0.09);
              break;
            case 'Home':
              reset();
              break;
            case '+':
            case '=':
              zoom(1.25);
              break;
            case '-':
              zoom(0.8);
              break;
            default:
              return;
          }
          e.preventDefault();
          e.stopPropagation();
          setTour(false);
        }}
      />
      {renderer === 'starting' && (
        <span role="status" className="cockpit-start">
          正在构建三维场景…
        </span>
      )}
      <div
        className={renderer === 'fallback' ? 'cockpit-model-photo' : 'cockpit-pins'}
        style={{ '--ratio': scene.ratio } as CSSProperties}
      >
        {renderer === 'fallback' && <SceneArt scene={scene} name={name} />}
        {scene.points.map((p, i) => (
          <button
            key={renderer === 'fallback' ? 'still-' + p.name : p.name}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            className="cockpit-map-point"
            style={{ left: p.x + '%', top: p.y + '%' }}
            hidden={hidden || renderer === 'starting'}
            onClick={() => select(i)}
            aria-pressed={selected === i}
            aria-label={p.name}
            title={'查看' + p.name + '数据'}
          >
            <span>{p.name}</span>
            <i aria-hidden="true" />
          </button>
        ))}
      </div>
      {!expanded && ornament}
      <div className="cockpit-model-tools">
        <button
          aria-label={hidden ? '显示标记' : '隐藏标记'}
          title={hidden ? '显示标记' : '隐藏标记'}
          aria-pressed={!hidden}
          onClick={() => {
            setHidden(!hidden);
            select(-1);
          }}
        >
          {hidden ? <MapPinOff size={14} /> : <MapPin size={14} />}
        </button>
        <button
          onClick={() => {
            if (!tour) {
              setHidden(false);
              setSelected((i) => (i < 0 ? 0 : i));
            }
            setTour(!tour);
          }}
          aria-pressed={tour}
        >
          {tour ? <Pause size={12} /> : <Play size={12} />}
          {tour ? '暂停巡览' : '自动巡览'}
        </button>
        {renderer === 'webgl' && (
          <div className="scene-mode" role="group" aria-label="三维材质">
            {(['physical', 'hologram'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={style === mode}
                title={mode === 'physical' ? '实景光照与材质' : '全息轮廓与动态光带'}
                onClick={() => onStyleChange(mode)}
              >
                {mode === 'physical' ? '实景' : '全息'}
              </button>
            ))}
          </div>
        )}
      </div>
      {(renderer === 'webgl' || expanded) && (
        <div className="cockpit-model-tools cockpit-cameras">
          {renderer === 'webgl' && (
            <>
              <button title="缩小" aria-label="缩小" onClick={() => zoom(0.8)}>
                <Minus size={15} />
              </button>
              <button title="放大" aria-label="放大" onClick={() => zoom(1.25)}>
                <Plus size={15} />
              </button>
              {style === 'physical' && (
                <button
                  type="button"
                  className="cockpit-closeup"
                  title="依次查看三个近景机位"
                  aria-label="切换近景"
                  onClick={() => {
                    select(-1);
                    viewer.current?.closeUp();
                  }}
                >
                  <Focus size={15} />
                  <span>近景</span>
                </button>
              )}
              <button title="俯视" aria-label="俯视" onClick={() => reset(true)}>
                <Scan size={15} />
              </button>
              <button title="复位视角" aria-label="复位视角" onClick={() => reset()}>
                <RotateCcw size={14} />
              </button>
            </>
          )}
          <button ref={expandButton} onClick={toggleView} className="cockpit-expand" aria-expanded={expanded}>
            {expanded ? (
              <>
                <Minimize2 size={14} />
                收起场景
              </>
            ) : (
              <>
                <Box size={15} />
                展开 3D
              </>
            )}
          </button>
        </div>
      )}
      {expanded && onThemeChange && renderer === 'webgl' && (
        <div className="scene-palette" role="group" aria-label="沙盘主题">
          <button
            type="button"
            aria-label="组件原色"
            aria-pressed={!palette}
            title="组件原色"
            onClick={() => onThemeChange(null)}
          >
            <RotateCcw size={14} />
          </button>
          {THEME_PRESETS.map((theme) => (
            <button
              key={theme.id}
              type="button"
              title={theme.cnName}
              aria-label={theme.cnName}
              style={{ '--tone': theme.primaryColor, '--shade': theme.secondaryColor } as CSSProperties}
              onClick={() => onThemeChange(theme)}
              aria-pressed={themeId === theme.id}
            >
              <i />
            </button>
          ))}
        </div>
      )}
      {expanded && (
        <div className="cockpit-model-info">
          <strong>{scene.name}</strong>
          <span>拖动旋转 · 右键平移 · 滚轮缩放</span>
        </div>
      )}
      {renderer === 'fallback' && (
        <div role="status" className="cockpit-fallback">
          三维渲染不可用，当前为静态预览
          <button
            onClick={() => {
              setRenderer('starting');
              setAttempt((n) => n + 1);
            }}
          >
            重试
          </button>
        </div>
      )}
      <div aria-live={tour ? 'off' : 'polite'}>
        {point && (
          <div className="cockpit-detail">
            <span>{point.name}</span>
            <small>{point.label}</small>
            <strong>{point.value}</strong>
            <button aria-label="关闭节点详情" onClick={close}>
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

export function SceneStats({
  module,
  spatial,
  scene,
}: {
  module: DashboardModuleSpec;
  spatial?: DashboardModuleSpec;
  scene: Scene;
}) {
  const metrics = [module, spatial].flatMap((m) => (m ? [[m.metricUnit, m.metricValue, m.trend]] : []));
  return (
    <dl className="cockpit-kpis">
      {[...metrics, ...scene.stats].map(([label, value, trend], i) => (
        <div key={i}>
          <dt>{label}</dt>
          <dd>
            {value}
            <small>{trend}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}
