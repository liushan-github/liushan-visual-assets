'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { THEME_PRESETS, useDvTheme } from '../index.js';
import { SANDBOX_SCENES, loaders } from './selection.js';
export { SANDBOX_SCENES };

const layer = { position: 'absolute', inset: 0 };
const toolbar = {
  position: 'absolute',
  bottom: 12,
  left: 12,
  right: 12,
  display: 'flex',
  justifyContent: 'end',
  flexWrap: 'wrap',
  gap: 5,
  pointerEvents: 'none',
};

export const DvSandbox = forwardRef(function DvSandbox(
  {
    scene = SANDBOX_SCENES[0].id,
    mode = 'physical',
    theme,
    controls = true,
    autoRotate = false,
    onModeChange,
    onInspect,
    onError,
    className,
    style,
    children,
  },
  ref,
) {
  const host = useRef(null);
  const model = useRef(null);
  const latest = useRef(null);
  const [tour, setTour] = useState(autoRotate);
  const [view, setView] = useState(mode);
  const [attempt, retry] = useState(0);
  const [failure, setFailure] = useState(null);
  const [ready, setReady] = useState(false);
  const inherited = useDvTheme();
  const chosen = typeof theme === 'string' ? THEME_PRESETS.find((item) => item.id === theme) : theme;
  const palette = chosen === undefined ? inherited : chosen;
  const info = SANDBOX_SCENES.find((item) => item.id === scene);
  const accent = palette?.primaryColor || info?.accent || '#79dfff';

  useEffect(() => setView(mode), [mode]);
  useEffect(() => setTour(autoRotate), [autoRotate, scene]);
  useEffect(() => {
    latest.current = { palette, view, tour, onInspect, onError };
  });
  useEffect(() => {
    model.current?.setStyle(palette, view);
  }, [palette, view]);
  useEffect(() => {
    model.current?.setMotion(tour, false);
  }, [tour]);

  useEffect(() => {
    let active = true;
    function fail(error) {
      if (!active) return;
      model.current?.dispose();
      model.current = null;
      setReady(false);
      setFailure(error);
      latest.current.onError?.(error);
    }
    async function start() {
      if (!info) throw new Error('此包未包含该场景');
      // Keep both WebGL and texture imports out of the server render.
      const [{ factories, mountModel }, make] = await Promise.all([import('./runtime.js'), loaders[scene]()]);
      if (!active) return;
      factories[scene] = make;
      const surface = host.current;
      const instance = mountModel(
        surface,
        scene,
        [],
        () => setTour(false),
        () => fail(new Error('WebGL 上下文已丢失')),
        info.accent,
        (point) => latest.current.onInspect?.({ scene, point }),
      );
      if (!instance) throw new Error('此浏览器无法启动 WebGL 2，请启用硬件加速');
      model.current = instance;
      Object.assign(surface.querySelector('canvas').style, {
        width: '100%',
        height: '100%',
        display: 'block',
      });
      const current = latest.current;
      instance.setStyle(current.palette, current.view);
      instance.setMotion(current.tour, false);
      setReady(true);
    }
    setReady(false);
    setFailure(null);
    start().catch(fail);
    return () => {
      active = false;
      model.current?.dispose();
      model.current = null;
    };
  }, [scene, attempt, info]);

  const camera = {
    zoom(factor) {
      if (Number.isFinite(factor) && factor > 0) model.current?.zoom(factor);
    },
    rotate(yaw, pitch) {
      if (Number.isFinite(yaw) && Number.isFinite(pitch)) model.current?.rotate(yaw, pitch);
    },
    closeUp() {
      setTour(false);
      model.current?.closeUp();
    },
    reset(top) {
      setTour(false);
      model.current?.reset(top === true);
    },
  };
  useImperativeHandle(ref, () => camera, []);

  function select(next) {
    if (next === view) return;
    setView(next);
    onModeChange?.(next);
  }
  function button(label, click, pressed, title = label) {
    return (
      <button
        type="button"
        onClick={click}
        title={title}
        aria-label={title}
        aria-pressed={pressed}
        style={{
          background: 'rgba(5,16,32,.87)',
          color: pressed ? accent : '#e1f0fb',
          font: '500 13px/1.2 system-ui,sans-serif',
          border: '1px solid ' + (pressed ? accent : '#42617a'),
          borderRadius: 5,
          minWidth: 32,
          padding: '7px 9px',
          cursor: 'pointer',
          pointerEvents: 'auto',
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <div
      className={className}
      role="region"
      aria-label={info?.name || '3D 沙盘'}
      data-scene={scene}
      data-mode={view}
      data-state={failure ? 'error' : ready ? 'ready' : 'loading'}
      style={{
        width: '100%',
        height: 460,
        backgroundColor: palette?.backgroundColor || '#061325',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div ref={host} style={layer} />
      {!ready && (
        <div
          role="status"
          style={{
            ...layer,
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
            color: accent,
            gap: 8,
            font: '14px/1.5 system-ui,sans-serif',
          }}
        >
          {failure ? failure.message : '正在载入场景…'}
          {failure && button('重试', () => retry((n) => n + 1))}
        </div>
      )}
      {children}
      {ready && controls && (
        <div role="group" aria-label="沙盘视角" style={toolbar}>
          {button('实景', () => select('physical'), view === 'physical')}
          {button('全息', () => select('hologram'), view === 'hologram')}
          {button('巡览', () => setTour((v) => !v), tour)}
          {view === 'physical' && button('近景', camera.closeUp)}
          {button('俯视', () => camera.reset(true))}
          {button('−', () => camera.zoom(1 / 1.2), undefined, '缩小')}
          {button('＋', () => camera.zoom(1.2), undefined, '放大')}
          {button('复位', () => camera.reset())}
        </div>
      )}
    </div>
  );
});
