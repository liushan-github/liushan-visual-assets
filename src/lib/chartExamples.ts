import { getFrameSpec, type AdvancedFrameVariant } from './components/frames/catalog';
import type { DataChartVariant } from './types';

// Previews and snippets share these readings. The frame itself remains an empty slot.
const readings: Partial<Record<AdvancedFrameVariant, [string, string, string]>> = {
  'crystal-wings': ['24,860', '人次', '+12.8%'],
  'crystal-float': ['28.6', 'MWh', '−3.2%'],
  'crystal-tide': ['2.43', 'm', '+0.12 m'],
  'crystal-orbit': ['97.3%', '覆盖率', '24 SAT'],
  'crystal-gilt': ['83.5', '达成率 %', '+7.1%'],
  'crystal-amethyst': ['76.2', 'GPU %', '+3.1%'],
  'mecha-hive': ['82.6', '负荷率 %', '+1.6%'],
  'mecha-vault': ['99.2%', '良品率', '+0.4%'],
  'mecha-alert': ['6.32', 'mm/s', '+1.8%'],
  'mecha-wafer': ['64.7', 'CPU %', '+2.3%'],
  'mecha-turbo': ['88.4', 'EFF %', '+1.7%'],
  'mecha-armor': ['1,245', '设备', '99.6% 在线'],
  'atlas-chart': ['128', '站点', '6 个分区'],
  'atlas-radar': ['92.7', 'LOCK %', '+5.2%'],
  'atlas-optic': ['96.8', '接入率 %', '+2.4%'],
  'atlas-sonar': ['48.6', 'dB', '−0.3 dB'],
  'atlas-flight': ['1,596', '架次', '+9.6%'],
  'atlas-stars': ['238', '在线卫星', '+5.2%'],
};

const examples = {
  'crystal-gilt': [['华东', 96], ['华南', 89], ['华中', 82], ['华北', 67]],
  'mecha-hive': [['PACK 01', 76], ['PACK 02', 87], ['PACK 03', 95], ['PACK 04', 72]],
  'atlas-optic': [['北区', 100], ['南区', 96], ['东区', 99], ['西区', 92]],
} as const;

const metrics: Partial<Record<AdvancedFrameVariant, { k: string; v: string; sub: string }[]>> = {
  'crystal-float': [
    { k: '今日用电', v: '28.6 MWh', sub: 'ELECTRICITY' },
    { k: '今日用水', v: '316 m³', sub: 'WATER' },
    { k: '光伏发电', v: '6.8 MWh', sub: 'SOLAR' },
    { k: '节能率', v: '12.8%', sub: 'SAVINGS' },
  ],
  'mecha-vault': [
    { k: '良品率', v: '99.2%', sub: 'YIELD' },
    { k: '生产节拍', v: '3.2 s', sub: 'CYCLE TIME' },
    { k: '完成件数', v: '12,648', sub: 'OUTPUT' },
    { k: '设备稼动率', v: '95.7%', sub: 'UPTIME' },
  ],
  'atlas-stars': [
    { k: '在轨卫星', v: '242', sub: 'IN ORBIT' },
    { k: '在线卫星', v: '238', sub: 'ONLINE' },
    { k: '遥测时延', v: '32 ms', sub: 'LATENCY' },
    { k: '链路可用率', v: '98.3%', sub: 'AVAILABILITY' },
  ],
};

export type ChartChoice = DataChartVariant | 'auto' | 'none';

export function frameExample(variant: string, choice: ChartChoice = 'auto') {
  if (choice === 'none') return null;
  const spec = getFrameSpec(variant);
  const type = choice === 'auto' ? spec?.sample ?? 'area' : choice;
  const recommended = spec && spec.sample === type;
  const reading = recommended ? readings[spec.variant] ?? [] : variant === 'section-ledger' && type === 'area' ? ['28.6', 'MWh'] : [];
  const bars = type === 'bars' ? examples[variant as keyof typeof examples] : undefined;
  return {
    type, bars,
    metrics: recommended ? metrics[spec.variant] : undefined,
    config: {
      ...(reading[0] && {metricValue:reading[0], metricUnit:reading[1]}),
      ...(reading[2] && {trend:reading[2]}),
    },
  };
}

export function exampleTsx(variant: string, choice: ChartChoice, frameConfig: string) {
  const example = frameExample(variant, choice);
  if (!example) return '{/* 在此放入 ECharts、AntV 或自定义图表 */}';
  const {type, config, bars, metrics} = example;
  const partial = Object.entries(config).map(([key,value])=>', '+key+': '+JSON.stringify(value)).join('');
  const prop = bars ? ' bars={'+JSON.stringify(bars)+'}' : metrics ? ' metrics={'+JSON.stringify(metrics)+'}' : '';
  return `<DvDataChart variant="${type}" config={{ ...${frameConfig}${partial} }}${prop} />`;
}
