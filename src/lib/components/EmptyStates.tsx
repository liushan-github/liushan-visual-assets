import type { CSSProperties } from 'react';
import { stateValues } from './ShowcaseStates';
import { Cable, RotateCcw, FilterX, ShieldCheck, FileUp, Video, Star, PlugZap } from 'lucide-react';
import { EmptyConfig, EmptyVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { DvEmptyIcon, EMPTY_STATE_PALETTES } from './EmptyIcons';
import './empty-states.css';

export { EMPTY_STATE_PALETTES };

export const EMPTY_STATE_COPY: Record<
  EmptyVariant,
  Pick<EmptyConfig, 'title' | 'description' | 'code' | 'actionText'>
> = {
  ...stateValues(({ title, description, code, actionText }) => ({ title, description, code, actionText })),
  'no-data': {
    title: '暂无数据',
    description: '查询已完成，当前数据集共有 0 条记录。',
    code: 'NO DATA',
    actionText: '刷新数据',
  },
  'signal-lost': {
    title: '信号丢失',
    description: '当前通道未接收到有效数据，请检查数据源连接。',
    code: 'NO SIGNAL / 00',
    actionText: '重新连接',
  },
  'awaiting-data': {
    title: '等待数据接入',
    description: '监测任务已就绪，等待上游数据源推送。',
    code: 'STANDBY / 01',
    actionText: '检查连接',
  },
  'filtered-out': {
    title: '没有匹配的记录',
    description: '请调整查询条件或尝试其他时间范围。',
    code: 'ZERO MATCH / 03',
    actionText: '重置筛选',
  },
};

export const DEFAULT_EMPTY_CONFIG: EmptyConfig = {
  ...EMPTY_STATE_COPY['no-data'],
  ...EMPTY_STATE_PALETTES['no-data'],
  animated: true,
  animationSpeed: 1,
  glowIntensity: 58,
  showText: false,
  showAction: true,
  compact: false,
  size: 176,
};

export interface DvEmptyStateProps {
  variant?: EmptyVariant;
  config?: Partial<EmptyConfig>;
  className?: string;
  onAction?: () => void;
}

const actionIcons = {
  'power-off': PlugZap, 'access-denied': ShieldCheck, 'no-files': FileUp,
  'no-media': Video, maintenance: RotateCcw, 'no-favorites': Star,
  'no-data': RotateCcw,
  'signal-lost': RotateCcw,
  'awaiting-data': Cable,
  'filtered-out': FilterX,
};

export function DvEmptyState({
  variant = 'no-data',
  config,
  className = '',
  onAction,
}: DvEmptyStateProps) {
  const state = Object.prototype.hasOwnProperty.call(actionIcons, variant) ? variant : 'no-data';
  const ActionIcon = actionIcons[state];
  const c = resolveThemedConfig({
    ...DEFAULT_EMPTY_CONFIG,
    ...EMPTY_STATE_COPY[state],
    ...EMPTY_STATE_PALETTES[state],
  }, config, useDvTheme());
  const showAction = Boolean(c.showAction && onAction && c.actionText);
  const size = Number.isFinite(c.size) ? Math.max(1, c.size) : DEFAULT_EMPTY_CONFIG.size;
  const glow = Number.isFinite(c.glowIntensity)
    ? Math.max(0, Math.min(100, c.glowIntensity)) / 100
    : 0.55;
  const style = {
    '--dv-empty-primary': c.primaryColor,
    '--dv-empty-secondary': c.secondaryColor,
    '--dv-empty-size': size + 'px',
    '--dv-empty-glow': glow,
  } as CSSProperties;
  return (
    <div
      role="status"
      aria-label={c.title || EMPTY_STATE_COPY[state].title}
      data-variant={state}
      data-text={c.showText ? 'on' : 'off'}
      data-action={showAction ? 'on' : 'off'}
      data-motion={c.animated ? 'on' : 'off'}
      className={`dv-equipment-empty${c.compact ? ' is-compact' : ''} ${className}`}
      style={style}
    >
      <div className="dv-empty-shell">
        <div className="dv-empty-visual" aria-hidden="true">
          <DvEmptyIcon variant={state} config={{ ...c, size }} className="dv-empty-illustration" />
        </div>
        {(c.showText || showAction) && (
          <div className="dv-empty-message">
            {c.showText && c.code && (
              <div className="dv-empty-code">
                <i aria-hidden="true" />
                <span>{c.code}</span>
              </div>
            )}
            {c.showText && c.title && <h3 className="dv-empty-title">{c.title}</h3>}
            {c.showText && !c.compact && c.description && (
              <p className="dv-empty-description">{c.description}</p>
            )}
            {showAction && (
              <button
                type="button"
                className="dv-empty-action"
                aria-label={c.actionText}
                onClick={onAction}
              >
                <ActionIcon size={14} aria-hidden="true" />
                {c.showText && c.actionText}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
