import type { MotionVariant } from "./motionStyles";

export type ComponentCategory = 'data-chart' | 'chart-frame' | 'header-frame' | 'decoration' | 'loading' | 'empty';

export type DataChartVariant = import('./components/frames/shared').FrameSample;
export interface DataChartConfig {
  primaryColor: string;
  secondaryColor: string;
  metricValue: string;
  metricUnit: string;
  trend: string;
  series: string;
  comparison?: string;
  weights?: string;
  labels: string;
  secondValue?: string;
  thirdValue?: string;
  captions?: string;
  animated: boolean;
  animationSpeed: number;
}

export type ChartFrameVariant =
  | import('./components/frames/catalog').AdvancedFrameVariant
  | 'chamfer'
  | 'brackets'
  | 'cyber-tab'
  | 'optic-grid'
  | 'segmented'
  | 'holo-card'
  | 'circuit'
  | 'notched'
  | 'section-ledger';

export type HeaderFrameVariant =
  | (typeof import('./components/AdvancedHeaders').ADVANCED_HEADERS)[number]['variant']
  | 'command'
  | 'orbital'
  | 'prism'
  | 'minimal-rail'
  | 'cyber-bridge'
  | 'split-horizon'
  | 'signal-deck'
  | 'facet-wing'
  | 'offset-ribbon';

export type DecorationVariant =
  | (typeof import('./components/AdvancedSections').ADVANCED_SECTIONS)[number]['variant']
  | import('./components/ornaments/catalog').OrnamentVariant
  | 'section-rail'
  | 'section-tab';

export type LoadingVariant =
  | 'orbital'
  | 'radar'
  | 'hex-matrix'
  | 'dna-wave'
  | 'core-reactor'
  | 'quantum-cube'
  | 'signal-bars'
  | 'pulse-dots'
  | 'segmented-ring'
  | 'comet-ring'
  | 'dot-orbit'
  | 'segment-rail'
  | 'stripe-rail'
  | MotionVariant;

export type EmptyVariant = import('./components/ShowcaseStates').ShowcaseEmptyVariant
  | 'no-data' | 'signal-lost' | 'awaiting-data' | 'filtered-out';

export interface EmptyConfig extends BaseDvConfig {
  showText?: boolean;
  title: string;
  description: string;
  code: string;
  showAction: boolean;
  actionText: string;
  compact: boolean;
  size: number;
}

export interface BaseDvConfig {
  primaryColor: string;
  secondaryColor: string;
  animated: boolean;
  animationSpeed: number; // 0.3 to 3.0 multiplier
  glowIntensity: number; // 0 to 100
}

export interface ChartFrameConfig extends BaseDvConfig {
  backgroundColor: string;
  backgroundOpacity: number; // 0 to 1
  strokeWidth: number; // 1 to 3
  cornerSize: number; // 8 to 32
  padding: number; // 8 to 32
  showHeader: boolean;
  headingMark?: keyof typeof import('./components/frames/shared').FRAME_MARKS;
  title: string;
  subtitle: string;
  badge: string;
  showScanline: boolean;
  loading: boolean;
  loadingText: string;
  loadingVariant: LoadingVariant;
  empty: boolean;
  emptyVariant: EmptyVariant;
  emptyShowText?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export interface HeaderFrameConfig extends BaseDvConfig {
  backgroundColor: string;
  title: string;
  subtitle: string;
  leftText: string;
  rightText: string;
  statusText: string;
  showStatus: boolean;
  showTime: boolean;
  strokeWidth: number;
  height: number; // 64 to 112
  titleSize: number; // 18 to 32
}

export interface DecorationConfig extends BaseDvConfig {
  showText?: boolean;
  text: string;
  subtext: string;
  strokeWidth: number;
  count: number; // e.g. equalizer bars or tick segments
  reverse: boolean;
  scale: number; // 0.6 to 1.5
}

export interface LoadingConfig extends BaseDvConfig {
  size: number; // 48 to 160
  text: string;
  showText: boolean;
  strokeWidth: number;
  progress?: number; // optional numeric readout 0-100
  showProgress: boolean;
}

export type AnyComponentConfig =
  | DataChartConfig
  | ChartFrameConfig
  | HeaderFrameConfig
  | DecorationConfig
  | LoadingConfig
  | EmptyConfig;

export interface ThemePreset {
  id: string;
  name: string;
  cnName: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  accentDesc: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'cyber-cyan',
    name: 'Deep Cyan Ops',
    cnName: '深空极光',
    primaryColor: '#00F0FF',
    secondaryColor: '#3B82F6',
    backgroundColor: '#061326',
    accentDesc: '经典航天测控与智慧城市高对比光学青蓝',
  },
  {
    id: 'amber-ops',
    name: 'Starship Amber',
    cnName: '星舰琥珀',
    primaryColor: '#F59E0B',
    secondaryColor: '#F97316',
    backgroundColor: '#171006',
    accentDesc: '工业能源与智能制造战术暖金视效',
  },
  {
    id: 'emerald-matrix',
    name: 'Quantum Emerald',
    cnName: '量子翡翠',
    primaryColor: '#10B981',
    secondaryColor: '#06B6D4',
    backgroundColor: '#041815',
    accentDesc: '新能源电网与生态环保遥测翡翠绿',
  },
  {
    id: 'violet-nebula',
    name: 'Nebula Pulse',
    cnName: '脉冲紫晶',
    primaryColor: '#A855F7',
    secondaryColor: '#38BDF8',
    backgroundColor: '#100A20',
    accentDesc: 'AI算力集群与量子计算全息紫蓝',
  },
  {
    id: 'crimson-alert',
    name: 'Tactical Crimson',
    cnName: '战术赤红',
    primaryColor: '#FB7185',
    secondaryColor: '#F43F5E',
    backgroundColor: '#1B090F',
    accentDesc: '网络安全态势与应急告警高危红',
  },
  {
    id: 'harbor-blue', name: 'Riverfront Blue', cnName: '申城夜蓝',
    primaryColor: '#6EC8E5', secondaryColor: '#4689C3', backgroundColor: '#030D1A',
    accentDesc: '取自申城数字孪生底图的江蓝、建筑高光和夜景底色。',
  },
  {
    id: 'campus-jade', name: 'Campus Jade', cnName: '园区青碧',
    primaryColor: '#59E7B6', secondaryColor: '#3794B4', backgroundColor: '#04172D',
    accentDesc: '取自园区综合管理平台的青绿状态色、蓝色导轨和模型底色。',
  },
];

export type ConfigFieldType = 'color' | 'range' | 'boolean' | 'text' | 'select';

export interface ConfigFieldSchema {
  key: string;
  label: string;
  type: ConfigFieldType;
  group: '外观色彩' | '几何尺寸' | '文案内容' | '动效与状态';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { label: string; value: string }[];
}

export interface ComponentMeta {
  id: string;
  componentName: string;
  cnName: string;
  category: ComponentCategory;
  variant: DataChartVariant | ChartFrameVariant | HeaderFrameVariant | DecorationVariant | LoadingVariant | EmptyVariant;
  description: string;
  tags: string[];
  defaultSize: { width: number; height: number };
  defaultConfig: Record<string, unknown>;
  schema: ConfigFieldSchema[];
}

export interface DashboardModuleSpec {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  chartType: DataChartVariant;
  frameVariant: ChartFrameVariant;
  metricValue: string;
  metricUnit: string;
  trend: string;
}

export interface DashboardScenario {
  animationSpeed?: number;
  id: string;
  name: string;
  industry: string;
  themeId: string;
  headerVariant: HeaderFrameVariant;
  headerTitle: string;
  headerSubtitle: string;
  leftText: string;
  rightText: string;
  statusText: string;
  defaultFrameVariant: ChartFrameVariant;
  decorationVariant: DecorationVariant;
  loadingVariant: LoadingVariant;
  modules: DashboardModuleSpec[];
}
