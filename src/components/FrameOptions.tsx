import { ANALYTICS } from '../lib/components/dataCharts/analytics';
import { COMPONENT_REGISTRY } from '../lib/registry';
import { frameFamily, FRAME_FAMILIES } from '../lib/components/frames/catalog';
import type { FrameSample } from '../lib/components/frames/shared';

export const frameOptions = COMPONENT_REGISTRY.filter(item => item.category === 'chart-frame');
export const frameGroups = Object.entries(FRAME_FAMILIES).map(([key, label]) => ({
  key, label, items: frameOptions.filter(meta => frameFamily(meta.variant) === key),
}));

export function FrameOptions({ useVariant = false }: { useVariant?: boolean }) {
  return frameGroups.map(({ key, label, items }) => <optgroup key={key} label={label}>
    {items.map(meta => <option key={meta.id} value={useVariant ? meta.variant : meta.id}>{meta.cnName}</option>)}
  </optgroup>);
}

export const CHART_EXAMPLES: Record<FrameSample | 'none', string> = {
  ...Object.fromEntries(ANALYTICS.map(({variant,name})=>[variant,name])) as Record<typeof ANALYTICS[number]['variant'],string>,
  area: '趋势面积图', bars: '节点排行条', gauge: '能效仪表盘', waveform: '遥测频谱波',
  'radar-map': '空间雷达网', 'kpi-grid': '四宫格 KPI', none: '只看边框',
};
export function ExampleOptions({ editor = false }: { editor?: boolean }) {
  return Object.entries(CHART_EXAMPLES).map(([key, label]) => <option key={key} value={key}>{editor && key === 'none' ? '空图表插槽' : label}</option>);
}
