import { DESIGN_COLLECTIONS } from '../showcaseCollections';
import { CATEGORY_META, COMPONENT_REGISTRY, generateTsxCode, tsxExportName, tsxLiteral } from '../registry';
import { getMotionStyle } from '../motionStyles';
import { frameExample, type ChartChoice } from '../chartExamples';
import { ORNAMENTS, ornamentSpec, ornamentBox, sceneDecorationLabels } from '../components/ornaments/catalog';
import { PSD_TITLE_CATEGORIES, PSD_TITLE_STYLES } from '../psdTitles';
import { scenarioPreset } from './scenarioPreset';
import { PARK_SCENARIO } from './parkScenario';
import { examplePanelData } from './panelData';
import skillInstructions from '../../../skills/aether-dv-ui/SKILL.md?raw';
import {
  ChartFrameVariant,
  ComponentCategory,
  DashboardScenario,
  DataChartVariant,
  DecorationVariant,
  HeaderFrameVariant,
  LoadingVariant,
  EmptyVariant,
  THEME_PRESETS,
  ThemePreset,
} from '../types';

export interface AgentSkill {
  id: string;
  slug: string;
  name: string;
  cnName: string;
  version: string;
  category: 'layout' | 'chart' | 'frame' | 'header' | 'theme' | 'loading' | 'empty';
  triggers: string[];
  description: string;
  capabilities: string[];
  samplePrompts: string[];
  inputSchema: Record<string, string>;
}

export interface SkillExecutionStep {
  step: string;
  detail: string;
  status: 'done';
  latencyMs: number;
}

export interface SkillExecutionResult {
  skill: AgentSkill;
  prompt: string;
  timestamp: string;
  steps: SkillExecutionStep[];
  summary: string;
  theme: ThemePreset;
  scenario: DashboardScenario;
  targetComponentId: string;
  targetConfigPatch: Record<string, unknown>;
  exportName: string;
  outputKind: 'component' | 'screen';
  exampleChart?: DataChartVariant;
  generatedTsx: string;
  toolOutputJson: string;
}

export const DASHBOARD_SCENARIOS: DashboardScenario[] = [
  scenarioPreset({
    id: 'smart-city',
    name: '城市数字孪生指挥舱',
    industry: '智慧城市 / 孪生治理',
    themeId: 'harbor-blue',
    headerVariant: 'aurora-crown',
    headerTitle: '全域数字孪生指挥中心',
    headerSubtitle: 'METROPOLIS DIGITAL TWIN · V4.2',
    leftText: 'SECTOR-07 · 物联感知节点 12,840',
    rightText: 'SYNC 8ms',
    statusText: 'SYSTEM NOMINAL',
    defaultFrameVariant: 'crystal-wings',
    decorationVariant: 'radar-ring',
    loadingVariant: 'orbital',
    modules: [
      {
        id: 'm1',
        title: '城市运行态势',
        subtitle: 'URBAN TRAFFIC & FLOW · CH-01',
        badge: 'LIVE',
        chartType: 'area',
        metricValue: '98.4',
        metricUnit: '指数',
        trend: '+4.2%',
      },
      {
        id: 'm2',
        title: '各区感知覆盖',
        subtitle: 'REGIONAL IOT COVERAGE',
        badge: '6 ZONES',
        chartType: 'bars',
        metricValue: '12,840',
        metricUnit: '在线终端',
        trend: '+128',
      },
      {
        id: 'm3',
        title: '城市空间总览',
        subtitle: 'SPATIAL TELEMETRY RADAR',
        badge: 'LOCKED',
        chartType: 'radar-map',
        metricValue: '99.96%',
        metricUnit: '空间精度',
        trend: '0 异常',
      },
      {
        id: 'm4',
        title: '网关实时吞吐',
        subtitle: 'EDGE GATEWAY THROUGHPUT',
        badge: '42.8 Gbps',
        chartType: 'waveform',
        metricValue: '42.8',
        metricUnit: 'Gbps',
        trend: '+11.5%',
      },
      {
        id: 'm5',
        title: '枢纽承载率',
        subtitle: 'CORE CAPACITY GAUGE',
        badge: 'OPTIMAL',
        chartType: 'gauge',
        metricValue: '76.4%',
        metricUnit: '健康负载',
        trend: '-2.1%',
      },
      {
        id: 'm6',
        title: '城市治理指标',
        subtitle: 'GOVERNANCE KPI MATRIX',
        badge: 'REALTIME',
        chartType: 'kpi-grid',
        metricValue: '142ms',
        metricUnit: '平均响应',
        trend: '-18ms',
      },
    ],
  }),
  scenarioPreset({
    id: 'smart-energy',
    name: '智慧新能源电网调度',
    industry: '新能源 / 碳中和电网',
    themeId: 'emerald-matrix',
    headerVariant: 'vector-drive',
    headerTitle: '智慧绿电全域调度中心',
    headerSubtitle: 'QUANTUM RENEWABLE GRID MATRIX',
    leftText: '华东新能源网 · 绿电占比 68.4%',
    rightText: 'FREQ 50.00Hz',
    statusText: 'GRID BALANCED',
    defaultFrameVariant: 'mecha-hive',
    decorationVariant: 'flow-conduit',
    loadingVariant: 'hex-matrix',
    modules: [
      {
        id: 'e1',
        title: '风光储联合出力',
        subtitle: 'PV + WIND GENERATION · MW',
        badge: 'PEAK',
        chartType: 'area',
        metricValue: '4,820',
        metricUnit: 'MW',
        trend: '+16.8%',
      },
      {
        id: 'e2',
        title: '电站荷电率',
        subtitle: 'BESS STATE OF CHARGE',
        badge: 'SOC',
        chartType: 'bars',
        metricValue: '84.2%',
        metricUnit: '平均SOC',
        trend: '+5.4%',
      },
      {
        id: 'e3',
        title: '能源厂区总览',
        subtitle: 'ENERGY PLANT OVERVIEW',
        badge: '500kV',
        chartType: 'radar-map',
        metricValue: '99.99%',
        metricUnit: '供电可靠率',
        trend: '稳定',
      },
      {
        id: 'e4',
        title: '电网谐波监测',
        subtitle: 'HARMONIC WAVEFORM',
        badge: '50.00Hz',
        chartType: 'waveform',
        metricValue: '0.02%',
        metricUnit: '频偏',
        trend: '优',
      },
      {
        id: 'e5',
        title: '碳减排达成率',
        subtitle: 'CARBON OFFSET TARGET',
        badge: 'ECO',
        chartType: 'gauge',
        metricValue: '89.5%',
        metricUnit: '目标达成',
        trend: '+8.1%',
      },
      {
        id: 'e6',
        title: '充换电与微网指标',
        subtitle: 'MICROGRID TELEMETRY',
        badge: 'SYNC',
        chartType: 'kpi-grid',
        metricValue: '3.42',
        metricUnit: '万吨CO₂',
        trend: '+22%',
      },
    ],
  }),
  scenarioPreset({
    id: 'aerospace-ops',
    name: '星轨航天测控指挥大厅',
    industry: '航天航空 / 卫星测控',
    themeId: 'amber-ops',
    headerVariant: 'solar-eclipse',
    headerTitle: '星轨星座联合测控中心',
    headerSubtitle: 'ORBITAL CONSTELLATION MISSION CONTROL',
    leftText: 'LEO-09 过境窗口 · 仰角 42.6°',
    rightText: 'T+04:18:22',
    statusText: 'TRACK LOCK',
    defaultFrameVariant: 'atlas-flight',
    decorationVariant: 'sky-dome',
    loadingVariant: 'radar',
    modules: [
      {
        id: 'a1',
        title: '遥测信噪比',
        subtitle: 'X-BAND SNR TELEMETRY · dB',
        badge: 'X-BAND',
        chartType: 'area',
        metricValue: '24.6',
        metricUnit: 'dB',
        trend: '+1.8dB',
      },
      {
        id: 'a2',
        title: '测控站负载',
        subtitle: 'GROUND STATION ALLOCATION',
        badge: '6 STATIONS',
        chartType: 'bars',
        metricValue: '18 / 18',
        metricUnit: '链路锁相',
        trend: '100%',
      },
      {
        id: 'a3',
        title: '近地轨道星座',
        subtitle: 'LEO ORBITAL TRACKING',
        badge: '36 SATS',
        chartType: 'radar-map',
        metricValue: '542.8',
        metricUnit: 'km 轨高',
        trend: '±0.01°',
      },
      {
        id: 'a4',
        title: '姿控角速度',
        subtitle: 'ADCS GYRO TELEMETRY',
        badge: 'STABLE',
        chartType: 'waveform',
        metricValue: '0.004',
        metricUnit: 'deg/s',
        trend: '锁定',
      },
      {
        id: 'a5',
        title: '太阳翼供电余量',
        subtitle: 'SOLAR ARRAY POWER',
        badge: 'NOMINAL',
        chartType: 'gauge',
        metricValue: '92.1%',
        metricUnit: '母线余量',
        trend: '+3.0%',
      },
      {
        id: 'a6',
        title: '载荷指令队列',
        subtitle: 'COMMAND UPLINK MATRIX',
        badge: 'ENCRYPTED',
        chartType: 'kpi-grid',
        metricValue: '0',
        metricUnit: '丢包率',
        trend: 'CRC OK',
      },
    ],
  }),
  scenarioPreset({
    id: 'ai-compute',
    name: '智算集群算力调度中心',
    industry: 'AI 算力 / 大模型集群',
    themeId: 'violet-nebula',
    headerVariant: 'ion-circuit',
    headerTitle: '万卡智算集群调度中枢',
    headerSubtitle: 'NEBULA AI SUPERCLUSTER TELEMETRY',
    leftText: 'FP8 算力 18.4 EFLOPS · RDMA 400G',
    rightText: 'MFU 62.4%',
    statusText: 'CLUSTER HOT',
    defaultFrameVariant: 'mecha-wafer',
    decorationVariant: 'hex-badge',
    loadingVariant: 'quantum-cube',
    modules: [
      {
        id: 'c1',
        title: '集群吞吐量',
        subtitle: 'INFERENCE TOKENS / SEC',
        badge: 'LIVE',
        chartType: 'area',
        metricValue: '2.84M',
        metricUnit: 'tok/s',
        trend: '+34.2%',
      },
      {
        id: 'c2',
        title: 'GPU 显存利用率',
        subtitle: 'HBM3E UTILIZATION BY POD',
        badge: '8 PODS',
        chartType: 'bars',
        metricValue: '91.4%',
        metricUnit: '平均显存',
        trend: '+2.6%',
      },
      {
        id: 'c3',
        title: '算力互联拓扑',
        subtitle: 'FABRIC TOPOLOGY HEALTH',
        badge: '400GbE',
        chartType: 'radar-map',
        metricValue: '1.8μs',
        metricUnit: 'RDMA延迟',
        trend: '零拥塞',
      },
      {
        id: 'c4',
        title: '训练损失曲线',
        subtitle: 'DISTRIBUTED TRAINING',
        badge: 'STEP 94K',
        chartType: 'waveform',
        metricValue: '1.182',
        metricUnit: 'Loss',
        trend: '-0.04',
      },
      {
        id: 'c5',
        title: '液冷能效 PUE',
        subtitle: 'LIQUID COOLING PUE',
        badge: 'PUE 1.09',
        chartType: 'gauge',
        metricValue: '94.8%',
        metricUnit: '热效率',
        trend: '优',
      },
      {
        id: 'c6',
        title: '作业队列与节点健康',
        subtitle: 'SCHEDULER METRICS',
        badge: 'SYNC',
        chartType: 'kpi-grid',
        metricValue: '10,240',
        metricUnit: '活跃加速卡',
        trend: '99.92%',
      },
    ],
  }),
  scenarioPreset({
    id: 'cyber-sec',
    name: '网络安全态势联合防御',
    industry: '网络安全 / SOC 应急',
    themeId: 'crimson-alert',
    headerVariant: 'flight-deck',
    headerTitle: '全域网络安全态势指挥舱',
    headerSubtitle: 'AEGIS CYBER DEFENSE OPERATIONS',
    leftText: 'DEFCON-3 · 实时拦截 14,290 次/分',
    rightText: 'WAF ACTIVE',
    statusText: 'SHIELD ARMED',
    defaultFrameVariant: 'mecha-armor',
    decorationVariant: 'equalizer',
    loadingVariant: 'core-reactor',
    modules: [
      {
        id: 's1',
        title: '流量清洗趋势',
        subtitle: 'MITIGATION BANDWIDTH · Gbps',
        badge: 'ACTIVE',
        chartType: 'area',
        metricValue: '318.4',
        metricUnit: 'Gbps',
        trend: '100%拦截',
      },
      {
        id: 's2',
        title: '威胁类型分布',
        subtitle: 'THREAT VECTOR BREAKDOWN',
        badge: 'SOC',
        chartType: 'bars',
        metricValue: '1,428',
        metricUnit: '高危事件',
        trend: '-28%',
      },
      {
        id: 's3',
        title: '全球威胁态势',
        subtitle: 'GLOBAL THREAT RADAR',
        badge: 'SCANNING',
        chartType: 'radar-map',
        metricValue: '42',
        metricUnit: '封禁源IP段',
        trend: '实时更新',
      },
      {
        id: 's4',
        title: '网关认证频谱',
        subtitle: 'ZERO-TRUST AUTH STREAM',
        badge: 'TLS 1.3',
        chartType: 'waveform',
        metricValue: '99.98%',
        metricUnit: '校验通过',
        trend: '正常',
      },
      {
        id: 's5',
        title: '安全防护评分',
        subtitle: 'SECURITY POSTURE SCORE',
        badge: 'TIER-S',
        chartType: 'gauge',
        metricValue: '96.2%',
        metricUnit: '防护指数',
        trend: '+1.4%',
      },
      {
        id: 's6',
        title: '资产风险概览',
        subtitle: 'ASSET SURFACE MATRIX',
        badge: 'LOCKED',
        chartType: 'kpi-grid',
        metricValue: '0',
        metricUnit: '未修复漏洞',
        trend: '安全',
      },
    ],
  }),
  PARK_SCENARIO,
];

const variantsFor = (category: ComponentCategory) => COMPONENT_REGISTRY.filter(item => item.category === category).map(item => item.variant).join(' | ');

export const AGENT_SKILLS: AgentSkill[] = [
  {
    id: 'aether-screen-scaffold',
    slug: 'aether-screen-scaffold',
    name: 'Big-Screen Scaffold Architect',
    cnName: '大屏全域架构生成 Skill',
    version: '2.1.0',
    category: 'layout',
    triggers: ['/dv-screen', '生成大屏', '搭建指挥中心', 'dashboard scaffold'],
    description:
      '根据行业场景与自然语言需求，一键编排头部栏边框、多列图表容器、HUD 装饰组件与异步 Loading 策略，直接输出完整可运行的 React 大屏 TSX 与实时沙盘预览。',
    capabilities: [
      '按行业需求选用园区、城市、能源、航天、智算或安全场景',
      '按图表用途组合标题栏、分区小标题与数据面板',
      '同步生成光学色板与完整 React TSX 脚手架',
    ],
    samplePrompts: [
      '/dv-screen 生成智慧园区运营大屏，使用晶蓝折翼标题栏和导轨数据面板',
      '为智慧新能源电网生成量子翡翠风全域调度大屏，使用棱镜头部栏',
      '生成航空航天卫星测控指挥中心，星舰琥珀配色 + 穹顶弧轨头部栏',
      '搭建网络安全态势应急大屏，战术赤红主题 + 双层舰桥顶栏',
    ],
    inputSchema: {
      domain: 'string (行业场景描述)',
      theme: THEME_PRESETS.map(theme => theme.id).join(' | '),
      headerVariant: variantsFor('header-frame'),
      frameVariant: variantsFor('chart-frame'),
      decorationVariant: variantsFor('decoration'),
      loadingVariant: variantsFor('loading'),
    },
  },
  {
    id: 'aether-data-chart', slug: 'aether-data-chart', name: 'Data Charts', cnName: '数据图表', version: '1.0.0', category: 'chart',
    triggers: ['/dv-chart', '数据图表', '仪表盘'],
    description: '生成独立图表，设置读数、主色与动效速度。',
    capabilities: ['支持趋势、占比、流向、分组对比与指标图表', '可在编辑器中调整序列与分组', '导出 DvDataChart 调用代码'],
    samplePrompts: ['水位球仪表，进度 83.5%，主色 #57fff6', '流向桑基图，主色 #45f9cc，1.5x', '多维能力雷达，深空青蓝'],
    inputSchema: { variant: variantsFor('data-chart'), metricValue: 'string', animationSpeed: 'number' },
  },
  {
    id: 'aether-frame-composer',
    slug: 'aether-frame-composer',
    name: 'Chart Frame Border Composer',
    cnName: '图表容器边框编排 Skill',
    version: '2.0.4',
    category: 'frame',
    triggers: ['/dv-frame', '图表边框', '容器配置', 'border box'],
    description:
      '依据图表类型（地图/雷达/趋势折线/高密度指标）精准匹配最适合的 DvChartFrame 变体，并自动封装切角、描边、流光倍率与扫描线配置项。',
    capabilities: [
      '自动计算 ResizeObserver 无拉伸几何参数',
      '支持内置异步 Loading 态与标题槽联动封装',
      '输出类型安全的 ChartFrameConfig JSON 与 TSX',
    ],
    samplePrompts: [
      '使用「冰晶折翼」展示区域客流趋势，切换到深空青蓝主题',
      '为三维数字孪生雷达图配置光学准星容器，开启 HUD 扫描纹路与深空青蓝',
      '配置高密度 KPI 指标区的战术角标容器，极简低辉光、快速流光',
    ],
    inputSchema: {
      frameVariant: variantsFor('chart-frame'),
      chartPurpose: 'trend | radar | kpi | topology | map',
      glowIntensity: 'number (0-100)',
      showScanline: 'boolean',
    },
  },
  {
    id: 'aether-header-architect',
    slug: 'aether-header-architect',
    name: 'Command Header Bar Architect',
    cnName: '指挥头部栏设计 Skill',
    version: '1.9.0',
    category: 'header',
    triggers: ['/dv-header', '头部栏', '大屏顶栏', 'header border'],
    description:
      '专门构建对称平衡的大屏头部栏边框容器，自动生成中英文主副标题、左翼状态信标、右翼实时时钟插槽及能量脉冲动效参数。',
    capabilities: [
      '支持对称折翼、左锚折带与多种仪表顶栏',
      '自动平衡左翼/中标题/右翼黄金三栏比例',
      '一键集成实时时钟与系统健康状态胶囊',
    ],
    samplePrompts: [
      '设计「全球智能制造工厂监控平台」翼展指挥头部栏，星舰琥珀金配色',
      '生成极简现代风格的金融风控精密仪表头部栏，高度 74px',
    ],
    inputSchema: {
      title: 'string',
      variant: variantsFor('header-frame'),
      showTime: 'boolean',
      showStatus: 'boolean',
    },
  },
  {
    id: 'aether-theme-harmonizer',
    slug: 'aether-theme-harmonizer',
    name: 'Optical Theme Harmonizer',
    cnName: '暗室光学配色调和 Skill',
    version: '1.8.2',
    category: 'theme',
    triggers: ['/dv-theme', '配色', '换肤', 'theme tokens'],
    description:
      '针对暗室大屏长时间值守防视觉疲劳原则，将任意行业情绪自动映射为主荧光色、辅助渐变色与深邃容器底色，保证文字与图表的高可读性。',
    capabilities: [
      '从样式库识别场景色板名称或主题 ID',
      '一键将全局主题同步到所有边框、顶栏与装饰件',
      '导出可覆盖的主题色与 JSON 色板',
    ],
    samplePrompts: [
      '切换为 AI 万卡智算中心适用的脉冲紫晶全息主题',
      '为高危应急告警大屏生成战术赤红高对比光学配色',
    ],
    inputSchema: {
      mood: 'string (行业或色彩倾向)',
      glowIntensity: 'number (0-100)',
    },
  },
  {
    id: 'aether-loading-orchestrator',
    slug: 'aether-loading-orchestrator',
    name: 'Async Loading Orchestrator',
    cnName: '异步加载与装饰编排 Skill',
    version: '1.7.5',
    category: 'loading',
    triggers: ['/dv-loading', 'loading', '加载动画', '装饰件'],
    description:
      '生成独立加载、环形进度和横向进度组件，支持运行时更新进度与动效速度。',
    capabilities: [
      '按任务类型选择环形、条形进度或等待动效',
      '支持 0 到 100 的进度数值和自定义颜色',
      '可在现有 React 组件中控制进度和动画',
    ],
    samplePrompts: [
      '为 3D 数字孪生模型加载配置量子棱柱扫描 Loading，并加速至 1.5x',
      '生成全屏初始化反应堆充能环 Loading，显示 88% 进度读数',
      '/dv-loading 使用分舱刻度进度条，显示 75% 进度',
    ],
    inputSchema: {
      variant: variantsFor('loading'),
      progress: 'number (0-100)',
      showProgress: 'boolean',
      animationSpeed: 'number',
    },
  },
  {
    id: 'aether-empty-state', slug: 'aether-empty-state', name: 'Data Empty State Orchestrator', cnName: '空数据状态编排 Skill', version: '1.0.0', category: 'empty',
    triggers: ['/dv-empty', '空数据', '暂无数据', '数据为空'],
    description: '为数据、连接、权限、文件、媒体、维护和收藏等场景选择无字 SVG 图标，并配置图表容器和可选操作。',
    capabilities: ['区分零记录、断电、文件为空、访问受限等状态', '统一光学主题与无障碍文案', '输出 DvEmptyState 和图表空态配置'],
    samplePrompts: ['查询成功但当前记录为零，使用暂无数据插画', '为智慧城市监测面板配置数据源离线的空数据状态', '为能源调度屏配置等待数据接入空态', '为无匹配筛选结果配置空数据容器'],
    inputSchema: { variant: variantsFor('empty'), showText: 'boolean', title: 'string', description: 'string', showAction: 'boolean' },
  },
];

function detectTheme(prompt: string, fallbackId: string): ThemePreset {
  const p = prompt.toLowerCase();
  const exact = THEME_PRESETS.find(theme => p.includes(theme.id) || p.includes(theme.cnName) || p.includes(theme.name.toLowerCase()));
  if (exact) return exact;
  // A palette request wins over the domain. For instance, an energy
  // dashboard can use a gold palette while retaining its energy data.
  if (/琥珀|金色|金黄|暖金|黄金|香槟金|金系|金主题|橙|黄色|amber|gold|orange|yellow/.test(p)) {
    return THEME_PRESETS.find((t) => t.id === 'amber-ops')!;
  }
  if (/翡翠|绿色|绿主题|绿系|翠绿|青绿|碧绿|emerald|green/.test(p)) {
    return THEME_PRESETS.find((t) => t.id === 'emerald-matrix')!;
  }
  if (/紫|nebula|violet|purple/.test(p)) {
    return THEME_PRESETS.find((t) => t.id === 'violet-nebula')!;
  }
  if (/红|crimson|\bred\b/.test(p)) {
    return THEME_PRESETS.find((t) => t.id === 'crimson-alert')!;
  }
  if (/蓝|青|深空|海洋|cyan|blue/.test(p)) {
    return THEME_PRESETS.find((t) => t.id === 'cyber-cyan')!;
  }
  if (/制造|工厂|工业|industrial/.test(p) && fallbackId === 'harbor-blue') {
    return THEME_PRESETS.find((t) => t.id === 'amber-ops')!;
  }
  return THEME_PRESETS.find((t) => t.id === fallbackId) ?? THEME_PRESETS[0];
}

function detectBaseScenario(prompt: string): DashboardScenario {
  const p = prompt.toLowerCase();
  const named = DASHBOARD_SCENARIOS.find(scenario => p.includes(scenario.id) || p.includes(scenario.name));
  if (named) return named;
  if (/能源|电网|绿电|光伏|风电|碳|energy|grid/.test(p)) {
    return DASHBOARD_SCENARIOS.find((s) => s.id === 'smart-energy')!;
  }
  if (/园区|校园|campus|industrial park|smart park/.test(p)) return PARK_SCENARIO;
  if (/航天|卫星|星轨|测控|火箭|航空|aero|orbit|space/.test(p)) {
    return DASHBOARD_SCENARIOS.find((s) => s.id === 'aerospace-ops')!;
  }
  if (/算力|智算|gpu|\bai\b|大模型|模型|compute|cluster/.test(p)) {
    return DASHBOARD_SCENARIOS.find((s) => s.id === 'ai-compute')!;
  }
  if (/安全|防御|攻击|应急|告警|\bsoc\b|cybersecurity|security/.test(p)) {
    return DASHBOARD_SCENARIOS.find((s) => s.id === 'cyber-sec')!;
  }
  return DASHBOARD_SCENARIOS[0];
}

function detectHeaderVariant(prompt: string, fallback: HeaderFrameVariant): HeaderFrameVariant {
  const p = prompt.toLowerCase();
  if (/晶蓝折翼|折翼/.test(p)) return 'facet-wing';
  if (/左锚|非对称折带/.test(p)) return 'offset-ribbon';
  if (/弧轨|穹顶|orbital/.test(p)) return 'orbital';
  if (/棱镜|三舱|prism/.test(p)) return 'prism';
  if (/极简|仪表|minimal-rail/.test(p)) return 'minimal-rail';
  if (/舰桥|双层|bridge/.test(p)) return 'cyber-bridge';
  if (/分轨|地平线|split-horizon/.test(p)) return 'split-horizon';
  if (/信号甲板|signal-deck/.test(p)) return 'signal-deck';
  if (/翼展指挥|command/.test(p)) return 'command';
  return fallback;
}

function detectFrameVariant(prompt: string, fallback: ChartFrameVariant): ChartFrameVariant {
  const p = prompt.toLowerCase();
  if (/导轨数据面板|小标题加框/.test(p)) return 'section-ledger';
  if (/准星|光学|雷达图|optic/.test(p)) return 'optic-grid';
  if (/角标|极简|高密度|bracket/.test(p)) return 'brackets';
  if (/阶梯|标签|异形|cyber-tab/.test(p)) return 'cyber-tab';
  if (/分段|装甲|segment/.test(p)) return 'segmented';
  if (/全息|卡片|轻量化|holo/.test(p)) return 'holo-card';
  if (/切角|chamfer/.test(p)) return 'chamfer';
  if (/电路|导轨|circuit/.test(p)) return 'circuit';
  if (/凹槽|notched/.test(p)) return 'notched';
  return fallback;
}

function detectLoadingVariant(prompt: string, fallback: LoadingVariant): LoadingVariant {
  const p = prompt.toLowerCase();
  if (/分段刻度环|分段进度环/.test(p)) return 'segmented-ring';
  if (/弧光|彗星/.test(p)) return 'comet-ring';
  if (/环形点阵|点阵环/.test(p)) return 'dot-orbit';
  if (/分舱|刻度进度条/.test(p)) return 'segment-rail';
  if (/斜纹/.test(p)) return 'stripe-rail';
  if (/雷达|声呐|radar/.test(p)) return 'radar';
  if (/蜂巢|矩阵|hex/.test(p)) return 'hex-matrix';
  if (/波形|正弦|dna|wave/.test(p)) return 'dna-wave';
  if (/反应堆|充能|reactor/.test(p)) return 'core-reactor';
  if (/量子|棱柱|3d|孪生|cube/.test(p)) return 'quantum-cube';
  if (/轨道|陀螺|orbital/.test(p)) return 'orbital';
  if (/频谱|signal-bars/.test(p)) return 'signal-bars';
  if (/粒子|pulse-dots/.test(p)) return 'pulse-dots';
  return fallback;
}

function detectDecorationVariant(prompt: string, fallback: DecorationVariant): DecorationVariant {
  const p = prompt.toLowerCase();
  const named=ORNAMENTS.find(item=>p.includes(item.name.toLowerCase()) || p.includes(item.variant));
  if (named) return named.variant;
  if (/月桂|金牌|勋章/.test(p)) return 'laurel-crest';
  if (/地球|星球/.test(p)) return 'sky-dome';
  if (/极光丝带|流光丝带/.test(p)) return 'aurora-ribbon';
  if (/地形|山脊/.test(p)) return 'mountain-ridge';
  if (/数据栈|琉璃/.test(p)) return 'prism-tag';
  if (/序号旗|竞速旗/.test(p)) return 'vector-flag';
  if (/菱标|折线小标题/.test(p)) return 'section-rail';
  if (/折带分区|色带小标题/.test(p)) return 'section-tab';
  if (/数据刻度|电能刻度|电能铭牌/.test(p)) return 'data-ticker';
  if (/分割线|刻度|divider/.test(p)) return 'pulse-divider';
  if (/光环|kpi|ring/.test(p)) return 'radar-ring';
  if (/频谱|equalizer/.test(p)) return 'equalizer';
  if (/角标|坐标|定位浮标|corner/.test(p)) return 'corner-hud';
  if (/导管|电路|光纤|conduit/.test(p)) return 'flow-conduit';
  if (/六角|徽章|hex/.test(p)) return 'hex-badge';
  if (/翼展|标题装饰|折翼|wing/.test(p)) return 'title-wing';
  if (/信标|能量晶体|悬浮晶体/.test(p)) return 'orbit-beacon';
  return fallback;
}

const additionalEmptyStates = [
  [/断电|停电|电源断开/, 'power-off'],
  [/无权限|权限不足|访问受限|拒绝访问/, 'access-denied'],
  [/无文件|目录为空|空文件夹|文件夹为空/, 'no-files'],
  [/无媒体|无视频|无音频|空播放列表/, 'no-media'],
  [/维护中|系统维护|检修中/, 'maintenance'],
  [/无收藏|未收藏|收藏夹为空/, 'no-favorites'],
] as const;

function detectEmptyVariant(prompt: string): EmptyVariant {
  const extra = additionalEmptyStates.find(([pattern]) => pattern.test(prompt));
  if (extra) return extra[1];
  if (/失联|离线|断开|信号丢失|连接中断|断连|offline|lost/.test(prompt)) return 'signal-lost';
  if (/筛选|无匹配|没有匹配|未匹配|未命中|filter/.test(prompt)) return 'filtered-out';
  if (/等待|待接入|待机|await/.test(prompt)) return 'awaiting-data';
  return 'no-data';
}

function extractCustomTitle(prompt: string): string | undefined {
  const explicit = prompt.match(/(?:标题|\btitle\b)\s*(?:为|叫|[：:=])?\s*[「"《“]([^」"》”]+)[」"》”]/i);
  const plain = prompt.match(/(?:标题|\btitle\b)\s*(?:为|叫|[：:=])\s*([^，,。;；\n]+)/i);
  const quoted = Array.from(prompt.matchAll(/[「"《“]([^」"》”]+)[」"》”]/g))
    .map(match => match[1].trim())
    .find(text => !COMPONENT_REGISTRY.some(item => item.cnName === text || item.id === text || item.variant === text));
  return (explicit?.[1] ?? plain?.[1] ?? quoted)?.trim() || undefined;
}

const chartAliases = [
  [/区间柱|电弧区间|电压波动|范围柱/, 'range-beam'],
  [/折扇占比|扇形图|折扇图/, 'jade-fan'],
  [/山脊图|山峦图|冰层剖面/, 'ridge-lines'],
  [/双声道|声道振幅|音频脉冲/, 'stereo-pulse'],
  [/蜂巢负载|蜂窝热力|六边形热图/, 'hex-load'],
  [/星轨排行|轨道里程|行星轨道排行/, 'orbit-rank'],
  [/全息环图|悬浮环图|立体环图/, 'holo-pie'],
  [/气泡图|散点图|晶球图/, 'bubble-field'],
  [/双圆柱|双生柱|分组柱/, 'twin-columns'],
  [/涡轮仪表|指针仪表|功率仪表/, 'power-dial'],
  [/堆叠面积|潮汐图/, 'strata-wave'],
  [/竞速排行|分道排行|赛道排行/, 'pace-lanes'],
  [/极坐标柱|时钟柱|星盘图/, 'polar-clock'],
  [/立方矩阵|机柜占用|立方存量/, 'voxel-matrix'],
] as const;

export function executeAgentSkill(prompt: string, skillId?: string): SkillExecutionResult {
  let mark = performance.now();
  const elapsed = () => {
    const previous = mark;
    mark = performance.now();
    return Math.round((mark - previous) * 100) / 100;
  };
  const customTitle = extractCustomTitle(prompt);
  // Ignore quoted titles during routing. Text such as “离线设备” or
  // “/dv-chart” in a heading must not change the requested operation.
  const input = prompt.replace(/[「"《“]([^」"》”]+)[」"》”]/g,
    (match, value: string) => value.trim() === customTitle ? ' ' : match);
  const lower = input.toLowerCase();
  const tokens = new Set(lower.match(/[a-z0-9-]+/g) ?? []);
  const score = (item: typeof COMPONENT_REGISTRY[number]) => tokens.has(item.id) ? 3
    : tokens.has(item.variant) ? 2 : lower.includes(item.cnName.toLowerCase()) ? 1 : 0;
  const matched = COMPONENT_REGISTRY.filter(score).sort((a,b) => score(b) - score(a) || b.cnName.length - a.cnName.length);
  const named = (category: ComponentCategory) => matched.find(item => item.category === category);
  const command = lower.match(/(?:^|\s)(\/dv-[a-z-]+)\b/)?.[1];
  const family = DESIGN_COLLECTIONS.find(f => lower.includes(f.name.toLowerCase()));
  const chartAlias = chartAliases.find(([test])=>test.test(lower))?.[1];
  const decoration = named('decoration') ?? (family && /小标题|分区标题|装饰/.test(lower)
    ? COMPONENT_REGISTRY.find(item=>item.variant===(/小标题|分区标题/.test(lower)?family.section:family.art))
    : undefined);
  const explicitScene = DASHBOARD_SCENARIOS.some(item => tokens.has(item.id));
  const wantsScreen = /(?:生成|搭建|创建|设计).*(?:大屏(?!的?(?:标题|顶栏|头部栏))|指挥中心|运营中心|驾驶舱)|智慧园区.*(?:大屏|运营中心)|dashboard scaffold|(?:看板|大屏).*(?:统一边框|所有图表|所有面板)|(?:搭建|生成|创建).*看板/.test(lower);
  const inferred = named('empty') || additionalEmptyStates.some(([pattern]) => pattern.test(lower)) || /空数据|空状态|空态|暂无数据|数据为空|无数据|没有数据|记录数?为[零0]|[零0]\s*条(?:记录|数据)|离线|等待接入/.test(lower) ? 'empty'
    : wantsScreen ? 'layout'
    : /头部栏|顶栏|大标题|大屏的?标题|标题栏|header/.test(lower) || named('header-frame') ? 'header'
    : decoration && !named('chart-frame') && !named('data-chart') ? 'layout'
    : /loading|加载|反应堆|进度条|进度环/.test(lower) || named('loading') ? 'loading'
    : /容器|边框|准星|面板/.test(lower) || named('chart-frame') ? 'frame'
    : /数据图表|仪表盘|趋势图|折线图|频谱柱|横向排行|指标组|漏斗|玫瑰图|南丁格尔|热力|瀑布图|双向对比|多环目标|水球|水位球|桑基|雷达图|占比图|环形图|饼图|柱状图|双线/.test(lower) || named('data-chart') || chartAlias || (family && /图表/.test(lower)) ? 'chart'
    : /配色|主题|换肤/.test(lower) ? 'theme' : 'layout';
  const skill = AGENT_SKILLS.find(item => item.triggers[0] === command)
    ?? AGENT_SKILLS.find(item => item.id === skillId || item.slug === skillId || item.triggers[0] === skillId)
    ?? AGENT_SKILLS.find(item => item.category === inferred)!;

  // Style IDs are opaque. "kpi-grid" must not select the electrical grid,
  // and a frame such as "mecha-alert" must not change the scene's palette.
  const styleIds = new Set(matched.flatMap(item => [item.id, item.variant]));
  const intent = lower.replace(/[a-z0-9-]+/g, token => styleIds.has(token) ? ' ' : token);
  const base = detectBaseScenario(intent);
  const routeMs = elapsed();
  const preset = detectTheme(intent, base.themeId);
  const primary = input.match(/(?:主色|primarycolor)\s*[：:=]?\s*(#[a-f\d]{6}|#[a-f\d]{3})\b/i)?.[1];
  const secondary = input.match(/(?:辅(?:助)?色|secondarycolor)\s*[：:=]?\s*(#[a-f\d]{6}|#[a-f\d]{3})\b/i)?.[1];
  const background = input.match(/(?:背景色|底色|backgroundcolor)\s*[：:=]?\s*(#[a-f\d]{6}|#[a-f\d]{3})\b/i)?.[1];
  const theme = {
    ...preset,
    primaryColor: primary ?? preset.primaryColor,
    secondaryColor: secondary ?? preset.secondaryColor,
    backgroundColor: background ?? preset.backgroundColor,
  };
  const themeMs = elapsed();
  const headerVariant = named('header-frame')?.variant as HeaderFrameVariant | undefined ?? family?.header ?? detectHeaderVariant(lower, base.headerVariant);
  const frameVariant = named('chart-frame')?.variant as ChartFrameVariant | undefined ?? (family?.frame as ChartFrameVariant | undefined) ?? detectFrameVariant(lower, base.defaultFrameVariant);
  const loadingVariant = named('loading')?.variant as LoadingVariant | undefined ?? (family && 'loading' in family ? family.loading : detectLoadingVariant(lower, base.loadingVariant));
  const chartType = named('data-chart')?.variant ?? chartAlias ?? family?.chart ?? (
    /双线|双曲线/.test(lower)?'dual-trend':/环形图|环图|饼图|占比图/.test(lower)?'orbit-share':
    /柱状|晶柱|立体柱/.test(lower)?'prism-columns':/雷达图|能力雷达/.test(lower)?'ability-radar':
    /漏斗/.test(lower)?'stair-funnel':/热力/.test(lower)?'heat-grid':/桑基|流向图/.test(lower)?'flow-split':
    /瀑布/.test(lower)?'delta-falls':/南丁格尔|玫瑰/.test(lower)?'night-rose':/双向|镜像条/.test(lower)?'mirror-bars':
    /水位球|水球|液位/.test(lower)?'liquid-orb':/多环|目标进度/.test(lower)?'radial-track':
    /仪表盘/.test(lower) ? 'gauge' : /排行/.test(lower) ? 'bars'
    : /频谱|波形/.test(lower) ? 'waveform' : /拓扑/.test(lower) ? 'radar-map' : /指标组/.test(lower) ? 'kpi-grid' : 'area');
  const chart = COMPONENT_REGISTRY.find(meta=>meta.id === 'chart-'+chartType)!;
  const decorationVariant = decoration?.variant as DecorationVariant | undefined ?? (family?.art as DecorationVariant | undefined) ?? detectDecorationVariant(lower, base.decorationVariant);
  const emptyVariant = named('empty')?.variant as EmptyVariant | undefined ?? (family && 'empty' in family ? family.empty : detectEmptyVariant(lower));

  const speedMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:[x×](?!\s*\d)|倍)/);
  const motion = skill.category === 'loading' && getMotionStyle(loadingVariant);
  const animationSpeed = speedMatch
    ? Math.max(motion ? .25 : .3, Math.min(motion ? 4 : 2.5, Number(speedMatch[1])))
    : /快速|加速/.test(lower)
    ? 1.6
    : 1;

  const glowInput = lower.match(/(?:辉光|glowintensity)\s*[：:=]?\s*(\d+(?:\.\d+)?)/)?.[1];
  const glowIntensity = glowInput !== undefined ? Math.min(100, Number(glowInput))
    : /低辉光|克制/.test(lower) ? 30 : /高对比|强辉光/.test(lower) ? 85 : 65;
  const showScanline = /扫描|scanline|准星/.test(lower) && !/(?:关闭|禁用|不要|无)\s*(?:扫描|scanline)/.test(lower);
  const numeric = lower.match(/(-?\d+(?:\.\d+)?)\s*[%％]/)?.[1]
    ?? lower.match(/(?:读数|进度|metricvalue|progress)\s*[：:=]?\s*(-?\d+(?:\.\d+)?)/)?.[1];
  const progress = numeric === undefined ? undefined : Math.max(0, Math.min(100, Number(numeric)));
  const meter = ['gauge', 'liquid-orb', 'power-dial'].includes(chartType);
  const chartReading = String((meter ? progress : numeric) ?? chart.defaultConfig.metricValue);
  const synthesizedScenario: DashboardScenario = {
    ...base, animationSpeed,
    themeId: theme.id,
    headerVariant,
    headerTitle: customTitle ?? base.headerTitle,
    defaultFrameVariant: frameVariant,
    decorationVariant,
    loadingVariant,
    modules: base.modules.map((m, idx) => ({
      ...m,
      ...(skill.category === 'chart' && idx === 0 && {
        chartType: chartType as DashboardScenario['modules'][number]['chartType'], title: chart.cnName, subtitle: chartType.toUpperCase(),
        metricValue: chartReading, metricUnit: String(chart.defaultConfig.metricUnit), trend: String(chart.defaultConfig.trend),
      }),
      frameVariant,
    })),
  };

  const standaloneDecoration = skill.category === 'layout' && decoration && !named('chart-frame') && !named('header-frame')
    && !wantsScreen && !explicitScene;
  let targetComponentId = `frame-${frameVariant}`;
  let targetConfigPatch: Record<string, unknown> = {
    primaryColor: theme.primaryColor,
    secondaryColor: theme.secondaryColor,
    backgroundColor: theme.backgroundColor,
    glowIntensity,
    animationSpeed,
    showScanline,
    loadingVariant,
  };

  if (skill.category === 'chart') {
    targetComponentId = chart.id;
    targetConfigPatch = { primaryColor:theme.primaryColor, secondaryColor:theme.secondaryColor, metricValue:chartReading, animationSpeed };
  } else if (skill.category === 'header') {
    const height = lower.match(/(?:高度|height)\s*[：:=]?\s*(\d+)/)?.[1];
    targetComponentId = `header-${headerVariant}`;
    targetConfigPatch = {
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      backgroundColor: theme.backgroundColor,
      title: synthesizedScenario.headerTitle,
      subtitle: synthesizedScenario.headerSubtitle,
      ...(height && { height: Math.max(64, Math.min(112, Number(height))) }),
      ...(/(?:关闭|隐藏|不要)\s*(?:时间|时钟)/.test(lower) && { showTime: false }),
      ...(/(?:关闭|隐藏|不要)\s*状态/.test(lower) && { showStatus: false }),
      glowIntensity,
      animationSpeed,
    };
  } else if (skill.category === 'loading') {
    targetComponentId = `load-${loadingVariant}`;
    targetConfigPatch = {
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      ...(!motion && { glowIntensity }),
      animationSpeed,
      ...(progress !== undefined && {
        progress,
        ...((!motion || motion.category === 'ring-loading') && { showProgress: true }),
      }),
    };
  } else if (standaloneDecoration) {
    targetComponentId = decoration.id;
    targetConfigPatch = { primaryColor: theme.primaryColor, secondaryColor: theme.secondaryColor, glowIntensity, animationSpeed,
      ...(customTitle && { text:customTitle }) };
  } else if (skill.category === 'empty') {
    targetComponentId = `empty-${emptyVariant}`;
    targetConfigPatch = { primaryColor: theme.primaryColor, secondaryColor: theme.secondaryColor, glowIntensity, animationSpeed,
      ...(customTitle && { title:customTitle }) };
  } else if (skill.category === 'frame' && customTitle) {
    targetConfigPatch.title = customTitle;
  }

  const target = COMPONENT_REGISTRY.find(item => item.id === targetComponentId)!;
  const componentOutput = ['frame', 'chart', 'header', 'loading', 'empty'].includes(skill.category) || !!standaloneDecoration;
  const outputKind = componentOutput ? 'component' : 'screen';
  const exportName = componentOutput ? tsxExportName(target) : 'SynthesizedBigScreen';
  if (componentOutput && /(?:静态|关闭动效|禁用动画|无动画|不动)/.test(lower)) targetConfigPatch.animated = false;
  if (!motion && ['loading', 'empty', 'decoration'].includes(target.category)) {
    if (/(?:无字|不要文字|隐藏(?:文字|文案))/.test(lower)) targetConfigPatch.showText = false;
    else if (/显示(?:文字|文案)/.test(lower)) targetConfigPatch.showText = true;
  }
  const componentMs = elapsed();
  const example: ChartChoice = skill.category !== 'frame' ? 'none'
    : chart.variant === 'area' && !named('data-chart') && !/趋势|折线/.test(lower) ? 'auto'
    : chartType as DataChartVariant;
  const exampleChart = frameExample(frameVariant, example)?.type;
  const generatedTsx = componentOutput
    ? generateTsxCode(target, { ...target.defaultConfig, ...targetConfigPatch }, preset, example)
    : generateScreenTsx(synthesizedScenario, theme, { glowIntensity, animationSpeed, showScanline });
  const toolOutputJson = JSON.stringify(
    {
      skill: skill.slug,
      version: skill.version,
      outputKind,
      exportName,
      exampleChart,
      prompt,
      scenario: synthesizedScenario,
      resolvedTheme: theme,
      composition: {
        header: { component: 'DvHeaderFrame', variant: headerVariant },
        primaryFrame: { component: 'DvChartFrame', variant: frameVariant },
        decoration: { component: 'DvDecoration', variant: decorationVariant },
        loader: { component: 'DvLoading', variant: loadingVariant },
        empty: { component: 'DvEmptyState', variant: emptyVariant },
      },
      targetComponentId,
      configPatch: targetConfigPatch,
    },
    null,
    2
  );

  const steps: SkillExecutionStep[] = [
    {
      step: '01 · Intent & Domain Parse',
      detail: `识别场景「${synthesizedScenario.industry}」，选择 ${skill.slug}`,
      status: 'done',
      latencyMs: routeMs,
    },
    {
      step: '02 · Optical Palette Harmonize',
      detail: `选定暗室色板「${theme.cnName}」(${theme.primaryColor} / ${theme.secondaryColor})`,
      status: 'done',
      latencyMs: themeMs,
    },
    {
      step: '03 · Component Topology Match',
      detail: componentOutput ? `选择 ${target.componentName} 的 ${target.variant} 样式`
        : `顶栏 ${headerVariant}，${synthesizedScenario.modules.length} 个面板使用 ${frameVariant}`,
      status: 'done',
      latencyMs: componentMs,
    },
    {
      step: '04 · Config & TSX Synthesis',
      detail: `已生成 ${exportName} 组件及 JSON 配置`,
      status: 'done',
      latencyMs: elapsed(),
    },
  ];

  return {
    skill,
    prompt,
    timestamp: new Date().toLocaleTimeString(),
    steps,
    summary: componentOutput ? `已生成「${target.cnName}」，可通过 ${exportName} 的 config 属性覆盖默认配置。`
      : `已为「${synthesizedScenario.headerTitle}」生成 ${synthesizedScenario.modules.length} 个图表面板，统一使用 ${frameVariant} 边框。`,
    theme,
    scenario: synthesizedScenario,
    targetComponentId,
    targetConfigPatch,
    exportName,
    outputKind,
    exampleChart,
    generatedTsx,
    toolOutputJson,
  };
}

function generateScreenTsx(
  scenario: DashboardScenario,
  theme: ThemePreset,
  options: { glowIntensity: number; animationSpeed: number; showScanline: boolean },
): string {
  const mapIndex = scenario.modules.findIndex(mod => mod.chartType === 'radar-map');
  const labels = sceneDecorationLabels(
    scenario.decorationVariant, scenario.modules[mapIndex]?.badge ?? scenario.name, Math.max(1, mapIndex + 1),
  );
  const art = ornamentSpec(scenario.decorationVariant);
  const bounds = art && ornamentBox(art.variant);
  const artWidth = bounds ? Math.floor(64 * bounds.width / bounds.height) : 396;
  const header = {
    title: scenario.headerTitle, subtitle: scenario.headerSubtitle, leftText: scenario.leftText,
    rightText: scenario.rightText, statusText: scenario.statusText,
  };
  const tokens = {
    primaryColor: theme.primaryColor, secondaryColor: theme.secondaryColor, backgroundColor: theme.backgroundColor,
    glowIntensity: options.glowIntensity, animationSpeed: options.animationSpeed,
  };
  const examples = scenario.modules.map(panel =>
    `  ${tsxLiteral(panel.id)}: ${tsxLiteral(examplePanelData(scenario.id, panel.chartType))},`
  ).join('\n');
  return `import type { ComponentProps, ReactNode } from 'react';
import { DvChartFrame, DvDataChart, DvDecoration, DvHeaderFrame } from '@aether-dv/ui';

const defaults = ${tsxLiteral(tokens, 2)};
const header = ${tsxLiteral(header, 2)};
const panels = ${tsxLiteral(scenario.modules, 2)} as const;

type PanelData = Omit<ComponentProps<typeof DvDataChart>, 'variant'> & {
  title?: string;
  subtitle?: string;
  badge?: string;
  loading?: boolean;
  empty?: boolean;
  children?: ReactNode;
};

// 演示数据。传入 modules 中对应面板的 series、bars、metrics 或 config 可替换示例。
const examples: Record<typeof panels[number]['id'], PanelData> = {
${examples}
};

export type ScreenProps = {
  title?: string;
  theme?: Partial<typeof defaults>;
  toolbar?: ReactNode;
  isLoading?: boolean;
  modules?: Partial<Record<typeof panels[number]['id'], PanelData>>;
};

export function SynthesizedBigScreen({
  title = header.title, theme, toolbar, isLoading = false, modules = {},
}: ScreenProps = {}) {
  const colors = { ...defaults, ...theme };
  const divider = {
    flex: 1, height: 1, opacity: .5,
    background: 'linear-gradient(to right, transparent, ' + colors.primaryColor + ')',
  };
  return (
    <main style={{
      backgroundColor: colors.backgroundColor, color: '#f1f6ff',
      boxSizing: 'border-box', minHeight: '100vh', padding: 16,
    }}>
      <DvHeaderFrame variant=${tsxLiteral(scenario.headerVariant)} config={{ ...colors, ...header, title }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 64, marginBlock: 8 }}>
        <span style={divider} />
        {toolbar === undefined ? (
          <div style={{ width: ${artWidth}, minWidth: 0 }}>
            <DvDecoration variant=${tsxLiteral(scenario.decorationVariant)} config={{
              ...colors, text: ${tsxLiteral(labels.text)}, subtext: ${tsxLiteral(labels.subtext)}, scale: 1,
            }} />
          </div>
        ) : toolbar}
        <span style={{ ...divider, transform: 'scaleX(-1)' }} />
      </div>
      <div style={{
        display: 'grid', gap: 16,
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, max(320px, calc((100% - 32px) / 3))), 1fr))',
      }}>
        {panels.map(panel => {
          const {
            title: heading = panel.title, subtitle = panel.subtitle, badge = panel.badge,
            loading = isLoading, empty = false, children, config, ...data
          } = modules[panel.id] ?? {};
          const provided = data.series ?? data.bars ?? data.metrics ?? config?.series ?? config?.metricValue;
          const sample = provided === undefined ? examples[panel.id] : {};
          return (
            <DvChartFrame key={panel.id} variant={panel.frameVariant} headingHeight={50}
              style={{ height: 'clamp(240px, calc(50vh - 116px), 560px)', minWidth: 0 }}
              config={{
                ...colors, padding: 14, strokeWidth: 1, title: heading, subtitle, badge,
                showScanline: ${options.showScanline}, loading, empty: !loading && empty, loadingVariant: ${tsxLiteral(scenario.loadingVariant)},
              }}
            >
              {loading || empty ? null : children === undefined ? (
                <DvDataChart {...sample} {...data} variant={panel.chartType} config={{
                  ...colors, metricValue: panel.metricValue, metricUnit: panel.metricUnit,
                  trend: panel.trend, ...config,
                }} />
              ) : children}
            </DvChartFrame>
          );
        })}
      </div>
    </main>
  );
}`;
}

export function generateSkillMarkdown(): string {
  return skillInstructions;
}

export function generateAgentManifestJson(): string {
  return JSON.stringify(
    {
      schemaVersion: '1.0',
      package: '@aether-dv/ui',
      stylesheet: '@aether-dv/ui/style.css',
      componentCategories: CATEGORY_META,
      skills: AGENT_SKILLS.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        cnName: s.cnName,
        category: s.category,
        version: s.version,
        description: s.description,
        command: s.triggers[0],
        triggers: s.triggers,
        samplePrompts: s.samplePrompts,
        capabilities: s.capabilities,
        inputSchema: s.inputSchema,
      })),
      themes: THEME_PRESETS,
      scenarios: DASHBOARD_SCENARIOS,
      psdTitleMode: 'index-only',
      psdTitles: PSD_TITLE_STYLES.map(entry => ({
        category: entry.category, component: PSD_TITLE_CATEGORIES[entry.category].component, variant: entry.id,
        name: entry.name, width: entry.width, height: entry.height,
        renderMode: 'code', editableTitle: Boolean(entry.textBox),
        portable: false,
      })),
      components: COMPONENT_REGISTRY.map((c) => ({
        id: c.id,
        componentName: c.componentName,
        exportName: tsxExportName(c),
        category: c.category,
        variant: c.variant,
        cnName: c.cnName,
        description: c.description,
        tags: c.tags,
        defaultSize: c.defaultSize,
        defaultConfig: c.defaultConfig,
        schema: c.schema,
        portable: true,
      })),
    },
    null,
    2
  );
}
