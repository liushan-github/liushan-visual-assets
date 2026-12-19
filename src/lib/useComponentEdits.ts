import { useReducer } from 'react';
import type { ThemePreset } from './types';
import { COMPONENT_REGISTRY } from './registry';
import { getMotionStyle } from './motionStyles';

type Config = Record<string, unknown>;
type Configs = Record<string, Config>;
type Edits = { past: Config[]; future: Config[]; key?: string; at?: number };
type State = { configs: Configs; edits: Record<string, Edits> };
type Event =
  | { type: 'theme'; theme: ThemePreset | null; patch?: { id: string; values: Config } }
  | { type: 'reset' | 'colors'; id: string; theme: ThemePreset | null }
  | { type: 'edit'; id: string; key: string; value: unknown; at: number }
  | { type: 'applyTitle'; id: string; copy: Record<string,string> }
  | { type: 'undo'; id: string }
  | { type: 'redo'; id: string };

function paletteColors(defaults: Config, theme: ThemePreset | null) {
  const colors = theme ?? defaults;
  return {
    primaryColor: colors.primaryColor, secondaryColor: colors.secondaryColor,
    ...('backgroundColor' in defaults && {backgroundColor: colors.backgroundColor}),
  };
}

function applyPalette(theme: ThemePreset | null, current: Configs = {}): State {
  const configs = Object.fromEntries(COMPONENT_REGISTRY.map(({ id, defaultConfig }) => [
    id, { ...(current[id] ?? defaultConfig), ...paletteColors(defaultConfig, theme) },
  ]));
  return { configs, edits: {} };
}

function reduce(state: State, e: Event): State {
  if (e.type === 'theme') {
    const next = applyPalette(e.theme, state.configs);
    if (e.patch) Object.assign(next.configs[e.patch.id], e.patch.values);
    // A history entry contains the entire local palette. Don't revive colors
    // from a previous global theme when the user undoes a subsequent change.
    return next;
  }
  const { id } = e;
  const current = state.configs[id];
  const history = state.edits[id] ?? {past: [], future: []};
  const update = (value: Config, edits: Edits): State => ({
    configs: { ...state.configs, [id]: value }, edits: { ...state.edits, [id]: edits },
  });
  if (e.type === 'undo') {
    if (!history.past.length) return state;
    return update(history.past[history.past.length-1], {past: history.past.slice(0,-1), future:[current,...history.future]});
  }
  if (e.type === 'redo') {
    if (!history.future.length) return state;
    return update(history.future[0], {past:[...history.past,current], future:history.future.slice(1)});
  }
  const past = [...history.past.slice(-39), current];
  if (e.type==='applyTitle') {
    if(Object.entries(e.copy).every(([key,value])=>current[key]===value)) return state;
    return update({...current,...e.copy},{past,future:[]});
  }
  if (e.type === 'edit') {
    if (current[e.key] === e.value) return state;
    const specified = e.key === 'progress' && getMotionStyle(id.slice('load-'.length))?.category === 'ring-loading';
    // Coalesce the stream of input events from a single slider drag or word.
    const merge = typeof e.value !== 'boolean' && history.key === e.key && e.at - (history.at ?? 0) < 550;
    return update({ ...current, [e.key]: e.value, ...(specified && {showProgress: true}) },
      {past: merge ? history.past : past, future:[], key:e.key, at:e.at});
  }
  const defaults = COMPONENT_REGISTRY.find(meta=>meta.id===id)?.defaultConfig;
  if (!defaults) return state;
  const next = { ...(e.type === 'reset' ? defaults : current), ...paletteColors(defaults,e.theme) };
  if (JSON.stringify(next) === JSON.stringify(current)) return state;
  return update(next, {past,future:[]});
}

export function useComponentEdits(theme: ThemePreset | null) {
  return useReducer(reduce, theme, applyPalette);
}
