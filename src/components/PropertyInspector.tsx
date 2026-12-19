import { useId, useState } from 'react';
import { ChevronDown, Palette, Redo2, RotateCcw, SlidersHorizontal, Undo2 } from 'lucide-react';
import type { ComponentMeta, ConfigFieldSchema, ThemePreset } from '../lib/types';
import { getMatchingThemePreset } from '../lib/theme';

interface PropertyInspectorProps {
  meta: ComponentMeta;
  config: Record<string, unknown>;
  activeTheme: ThemePreset | null;
  onChange: (key: string, value: unknown) => void;
  onReset: () => void;
  onApplyTheme: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

const GROUP_ORDER: ConfigFieldSchema['group'][] = ['外观色彩', '几何尺寸', '文案内容', '动效与状态'];

interface RangeProps {
  label: string;
  ariaLabel?: string;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function EditorRange({ label, ariaLabel, value, min = 0, max = 100, step = 1, unit, onChange }: RangeProps) {
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const current = value ?? min;
  const fill = (current - min) / (max - min) * 100;
  function commit() {
    if (draft?.trim() && Number.isFinite(Number(draft))) {
      const rounded = min + Math.round((Number(draft) - min) / step) * step;
      const next = Math.min(max, Math.max(min, Number(rounded.toFixed(6))));
      if (value !== next) onChange(next);
    }
    setDraft(undefined);
  }
  return <div className="editor-range-row">
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-label={ariaLabel} type="range" className="editor-range" min={min} max={max} step={step}
      value={current} style={{ backgroundImage: `linear-gradient(to right, var(--ws-brand) ${fill}%, #30405a ${fill}%)` }}
      onChange={event => onChange(event.target.valueAsNumber)}/>
    <div className="editor-number">
      <input aria-label={(ariaLabel ?? label) + '数值'} inputMode="decimal" type="text" placeholder="—"
        autoComplete="off" value={draft ?? value ?? ''} title={`${min} – ${max}${unit ?? ''}`}
        onFocus={event => event.target.select()} onChange={event => setDraft(event.target.value)} onBlur={commit}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') { setDraft(undefined); event.stopPropagation(); }
        }}/>
      {unit && <span>{unit}</span>}
    </div>
  </div>;
}

function fullHex(value: string): string | undefined {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return;
  const digits = match[1];
  return '#' + (digits.length === 3 ? digits.split('').map(digit => digit + digit).join('') : digits).toUpperCase();
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const normalized = fullHex(draft ?? value);
  const invalid = draft !== null && !normalized;

  function finishEdit() {
    if (draft !== null && normalized && normalized !== value) onChange(normalized);
    setDraft(null);
  }

  return <div className="editor-color-field">
    <div className="editor-field-row">
      <label htmlFor={id}>{label}</label>
      <div className="editor-color-input">
        <input type="color" aria-label={`选择${label}`} value={fullHex(value) ?? '#00F0FF'}
          onChange={event => { setDraft(null); onChange(event.target.value.toUpperCase()); }} />
        <input id={id} className="editor-hex" type="text" spellCheck={false} autoComplete="off" maxLength={8}
          value={draft ?? value} aria-invalid={invalid || undefined} aria-describedby={invalid ? id + '-hint' : undefined}
          onChange={event => {
            const input = event.target.value;
            setDraft(input);
            const hex = fullHex(input);
            if (hex && /^#?[0-9a-f]{6}$/i.test(input)) onChange(hex);
          }}
          onBlur={finishEdit}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') { setDraft(null); event.stopPropagation(); }
          }} />
      </div>
    </div>
    {invalid && <p className="editor-field-error" id={id + '-hint'}>请输入 3 位或 6 位十六进制颜色。</p>}
  </div>;
}

export function PropertyInspector({ meta, config, activeTheme, onChange, onReset, onApplyTheme, onUndo, onRedo }: PropertyInspectorProps) {
  const prefix = useId();
  const palette = activeTheme ?? meta.defaultConfig;
  return <aside className="editor-panel editor-inspector" aria-label="组件属性">
    <div className="editor-panel-head">
      <h2><SlidersHorizontal size={16} aria-hidden="true"/>组件属性</h2>
      <div className="editor-tools">
        <button className="editor-icon" disabled={!onUndo} onClick={onUndo} aria-label="撤销" title="撤销 (⌘ / Ctrl + Z)"><Undo2 size={15}/></button>
        <button className="editor-icon" disabled={!onRedo} onClick={onRedo} aria-label="重做" title="重做 (⌘ / Ctrl + Shift + Z)"><Redo2 size={15}/></button>
        <button type="button" className="editor-quiet-button" onClick={onReset} title="重置组件配置">
          <RotateCcw size={13} aria-hidden="true"/>重置
        </button>
      </div>
    </div>
    <div className="editor-theme-row">
      <div><i style={{ backgroundColor: String(palette.primaryColor) }}/><i style={{ backgroundColor: String(palette.secondaryColor) }}/>
        <span>{activeTheme ? getMatchingThemePreset(activeTheme)?.cnName ?? '自定义配色' : '组件原色'}</span></div>
      <button type="button" className="editor-quiet-button" onClick={onApplyTheme}><Palette size={13} aria-hidden="true"/>{activeTheme ? '套用主题' : '恢复原色'}</button>
    </div>
    {GROUP_ORDER.map(group => {
      const fields = meta.schema.filter(field => field.group === group);
      if (!fields.length) return null;
      return <details key={group} className="editor-group" open>
        <summary><ChevronDown size={14} aria-hidden="true"/>{group}<small>{fields.length}</small></summary>
        <div className="editor-fields">{fields.map(field => {
          const value = config[field.key] ?? meta.defaultConfig[field.key];
          const id = prefix + field.key;
          if (field.type === 'color') return <ColorField key={field.key} label={field.label} value={String(value ?? '#00F0FF')}
            onChange={next => onChange(field.key, next)}/>;
          if (field.type === 'boolean') return <div className="editor-field-row" key={field.key}>
            <label htmlFor={id}>{field.label}</label>
            <input id={id} type="checkbox" role="switch" className="editor-switch" checked={Boolean(value)}
              onChange={event => onChange(field.key, event.target.checked)} />
          </div>;
          if (field.type === 'range') return <EditorRange key={field.key} label={field.label} min={field.min} max={field.max}
            step={field.step} unit={field.unit} value={value == null ? undefined : Number(value)}
            onChange={next => onChange(field.key, next)}/>;
          if (['series', 'comparison', 'weights', 'labels', 'captions'].includes(field.key)) return <div className="editor-series" key={field.key}>
            <div>
              <label htmlFor={id}>{field.label.replace(/（.*）$/, '')}</label>
              <small id={id + '-hint'}>{field.key==='series'&&meta.variant==='heat-grid'?'分号或换行分行，逗号分列':field.label.match(/（(.+)）$/)?.[1]??'逗号或换行分隔'}</small>
            </div>
            <textarea id={id} aria-describedby={id + '-hint'} rows={meta.variant==='heat-grid'&&field.key==='series'?6:meta.variant === 'waveform' ? 3 : 2}
              value={field.key==='series'&&meta.variant==='heat-grid'?String(value??'').replace(/; */g,'\n'):String(value ?? '')} spellCheck={false} onChange={event => onChange(field.key, event.target.value)}/>
          </div>;
          return <div className="editor-stacked-field" key={field.key}>
            <label htmlFor={id}>{field.label}</label>
            {field.type === 'select' ? <select id={id} value={String(value ?? '')} onChange={event => onChange(field.key, event.target.value)}>
              {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : <input id={id} type="text" value={String(value ?? '')} onChange={event => onChange(field.key, event.target.value)} />}
          </div>;
        })}</div>
      </details>;
    })}
  </aside>;
}
