import { ORNAMENTS, ORNAMENT_GROUPS, ornamentBox } from './components/ornaments/catalog';
import { exampleTsx, type ChartChoice } from './chartExamples';
import { chartInputHint } from './components/dataCharts/AnalyticsChart';
import { chartGroup, CHART_GROUPS, getAnalytics } from './components/dataCharts/analytics';
import { DATA_CHARTS, getChartDefaults } from './components/DvDataChart';
import { ADVANCED_FRAMES, FRAME_FAMILIES, frameFamily } from './components/frames/catalog';
import { FRAME_MARKS } from './components/frames/shared';
import { ADVANCED_HEADERS } from './components/AdvancedHeaders';
import { ADVANCED_SECTIONS } from './components/AdvancedSections';
import { DEFAULT_CHART_FRAME_CONFIG } from './components/ChartFrames';
import { DEFAULT_DECORATION_CONFIG } from './components/Decorations';
import { DEFAULT_HEADER_FRAME_CONFIG } from './components/HeaderFrames';
import { DEFAULT_LOADING_CONFIG } from './components/Loaders';
import { SHOWCASE_STATES } from './components/ShowcaseStates';
import { DEFAULT_EMPTY_CONFIG, EMPTY_STATE_COPY, EMPTY_STATE_PALETTES } from './components/EmptyStates';
import { MOTION_CATEGORIES, MOTION_STYLES, getMotionStyle } from './motionStyles';
import { ComponentCategory, ComponentMeta, ConfigFieldSchema, type ThemePreset } from './types';

const CHART_FRAME_SCHEMA: ConfigFieldSchema[] = [
  { key: 'primaryColor', label: '主荧光色', type: 'color', group: '外观色彩' },
  { key: 'secondaryColor', label: '辅助渐变色', type: 'color', group: '外观色彩' },
  { key: 'backgroundColor', label: '容器底色', type: 'color', group: '外观色彩' },
  { key: 'backgroundOpacity', label: '背景透明度', type: 'range', group: '外观色彩', min: 0.1, max: 0.95, step: 0.05 },
  { key: 'glowIntensity', label: '辉光强度', type: 'range', group: '外观色彩', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'strokeWidth', label: '描边线宽', type: 'range', group: '几何尺寸', min: 1, max: 3, step: 0.25, unit: 'px' },
  { key: 'cornerSize', label: '切角/圆角尺寸', type: 'range', group: '几何尺寸', min: 8, max: 32, step: 2, unit: 'px' },
  { key: 'padding', label: '内边距', type: 'range', group: '几何尺寸', min: 8, max: 32, step: 2, unit: 'px' },
  { key: 'showHeader', label: '显示内置标题栏', type: 'boolean', group: '文案内容' },
  { key: 'title', label: '容器标题', type: 'text', group: '文案内容' },
  { key: 'subtitle', label: '副标题 / 通道码', type: 'text', group: '文案内容' },
  { key: 'badge', label: '状态徽章', type: 'text', group: '文案内容' },
  { key: 'animated', label: '开启流光动效', type: 'boolean', group: '动效与状态' },
  { key: 'animationSpeed', label: '动效倍率', type: 'range', group: '动效与状态', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
  { key: 'showScanline', label: 'HUD 扫描纹路', type: 'boolean', group: '动效与状态' },
  { key: 'loading', label: '模拟 Loading 态', type: 'boolean', group: '动效与状态' },
  { key: 'empty', label: '模拟空数据态', type: 'boolean', group: '动效与状态' },
  { key: 'emptyVariant', label: '空数据样式', type: 'select', group: '动效与状态', options:
    Object.entries(EMPTY_STATE_COPY).map(([value, { title: label }]) => ({ value, label })) },
  { key: 'emptyShowText', label: '显示空态文案', type: 'boolean', group: '文案内容' },
  { key: 'emptyTitle', label: '空数据标题', type: 'text', group: '文案内容' },
  { key: 'emptyDescription', label: '空数据说明', type: 'text', group: '文案内容' },
  {
    key: 'loadingVariant',
    label: '内置 Loading 样式',
    type: 'select',
    group: '动效与状态',
    options: [
      { label: '陀螺轨道 Orbital', value: 'orbital' },
      { label: '声呐雷达 Radar', value: 'radar' },
      { label: '蜂巢矩阵 Hex', value: 'hex-matrix' },
      { label: '双相波形 Wave', value: 'dna-wave' },
      { label: '反应堆 Reactor', value: 'core-reactor' },
      { label: '量子棱柱 Cube', value: 'quantum-cube' },
      { label: '信号频谱 Bars', value: 'signal-bars' },
      { label: '脉冲粒子 Dots', value: 'pulse-dots' },
      { label: '分段刻度环', value: 'segmented-ring' },
      { label: '弧光进度环', value: 'comet-ring' },
      { label: '环形点阵', value: 'dot-orbit' },
      { label: '分舱进度条', value: 'segment-rail' },
      { label: '斜纹进度条', value: 'stripe-rail' },
      ...MOTION_STYLES.map(style => ({ label: MOTION_CATEGORIES[style.category].name + ' · ' + style.name, value: style.id })),
    ],
  },
];

const HEADER_FRAME_SCHEMA: ConfigFieldSchema[] = [
  { key: 'primaryColor', label: '主荧光色', type: 'color', group: '外观色彩' },
  { key: 'secondaryColor', label: '辅助翼色', type: 'color', group: '外观色彩' },
  { key: 'backgroundColor', label: '头部底色', type: 'color', group: '外观色彩' },
  { key: 'glowIntensity', label: '辉光强度', type: 'range', group: '外观色彩', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'height', label: '头部栏高度', type: 'range', group: '几何尺寸', min: 64, max: 112, step: 2, unit: 'px' },
  { key: 'titleSize', label: '主标题字号', type: 'range', group: '几何尺寸', min: 18, max: 32, step: 1, unit: 'px' },
  { key: 'strokeWidth', label: '边框线宽', type: 'range', group: '几何尺寸', min: 1, max: 3, step: 0.25, unit: 'px' },
  { key: 'title', label: '主标题文案', type: 'text', group: '文案内容' },
  { key: 'subtitle', label: '英文副标题', type: 'text', group: '文案内容' },
  { key: 'leftText', label: '左翼遥测信息', type: 'text', group: '文案内容' },
  { key: 'rightText', label: '右翼同步信息', type: 'text', group: '文案内容' },
  { key: 'statusText', label: '状态胶囊文案', type: 'text', group: '文案内容' },
  { key: 'showStatus', label: '显示状态指示', type: 'boolean', group: '动效与状态' },
  { key: 'showTime', label: '显示实时时钟', type: 'boolean', group: '动效与状态' },
  { key: 'animated', label: '开启能量脉冲', type: 'boolean', group: '动效与状态' },
  { key: 'animationSpeed', label: '动效倍率', type: 'range', group: '动效与状态', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
];

const DECORATION_SCHEMA: ConfigFieldSchema[] = [
  { key: 'primaryColor', label: '主荧光色', type: 'color', group: '外观色彩' },
  { key: 'secondaryColor', label: '辅助色', type: 'color', group: '外观色彩' },
  { key: 'glowIntensity', label: '辉光强度', type: 'range', group: '外观色彩', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'strokeWidth', label: '描边线宽', type: 'range', group: '几何尺寸', min: 1, max: 3, step: 0.25, unit: 'px' },
  { key: 'scale', label: '整体缩放', type: 'range', group: '几何尺寸', min: 0.7, max: 1.4, step: 0.05, unit: 'x' },
  { key: 'count', label: '元素/刻度数', type: 'range', group: '几何尺寸', min: 6, max: 24, step: 1 },
  { key: 'text', label: '主文案 / KPI', type: 'text', group: '文案内容' },
  { key: 'subtext', label: '辅助坐标/标签', type: 'text', group: '文案内容' },
  { key: 'animated', label: '开启动效', type: 'boolean', group: '动效与状态' },
  { key: 'reverse', label: '反向运动', type: 'boolean', group: '动效与状态' },
  { key: 'animationSpeed', label: '动效倍率', type: 'range', group: '动效与状态', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
];

const ornamentComponents = ORNAMENTS.map(({variant,group,name,description,tags,config}):ComponentMeta => {
  const schema = DECORATION_SCHEMA.map((field):ConfigFieldSchema=>{
    if (field.key==='count') return {...field, min:4,max:48, label:variant==='equalizer'?'频谱柱数':'细节数量'};
    if (field.key==='strokeWidth') return {...field,min:0.5,max:2,step:0.1};
    if (field.key==='text') return {...field,label:'主文字'};
    if (field.key==='subtext') return {...field,label:'副文字'};
    return field;
  });
  schema.splice(6,0,{key:'showText',label:'显示文字',type:'boolean',group:'文案内容'});
  return {
    id:'deco-'+variant,category:'decoration',componentName:'DvDecoration',variant,cnName:name,
    tags:[...tags,ORNAMENT_GROUPS[group]],description,defaultSize:ornamentBox(variant),
    defaultConfig:{...DEFAULT_DECORATION_CONFIG,strokeWidth:1,showText:true,...config},schema,
  };
});

const LOADING_SCHEMA: ConfigFieldSchema[] = [
  { key: 'primaryColor', label: '主荧光色', type: 'color', group: '外观色彩' },
  { key: 'secondaryColor', label: '辅助色', type: 'color', group: '外观色彩' },
  { key: 'glowIntensity', label: '辉光强度', type: 'range', group: '外观色彩', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'size', label: '图形尺寸', type: 'range', group: '几何尺寸', min: 52, max: 148, step: 4, unit: 'px' },
  { key: 'strokeWidth', label: '线条粗细', type: 'range', group: '几何尺寸', min: 1, max: 3.5, step: 0.25, unit: 'px' },
  { key: 'showText', label: '显示状态文字', type: 'boolean', group: '文案内容' },
  { key: 'text', label: '加载文案', type: 'text', group: '文案内容' },
  { key: 'showProgress', label: '显示进度百分比', type: 'boolean', group: '动效与状态' },
  { key: 'progress', label: '进度数值', type: 'range', group: '动效与状态', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'animated', label: '开启加载动效', type: 'boolean', group: '动效与状态' },
  { key: 'animationSpeed', label: '动效倍率', type: 'range', group: '动效与状态', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
];

const EMPTY_SCHEMA: ConfigFieldSchema[] = [
  { key: 'primaryColor', label: '主荧光色', type: 'color', group: '外观色彩' },
  { key: 'secondaryColor', label: '辅助色', type: 'color', group: '外观色彩' },
  { key: 'glowIntensity', label: '辉光强度', type: 'range', group: '外观色彩', min: 0, max: 100, step: 5, unit: '%' },
  { key: 'size', label: '图形尺寸', type: 'range', group: '几何尺寸', min: 48, max: 320, step: 4, unit: 'px' },
  { key: 'compact', label: '紧凑模式', type: 'boolean', group: '几何尺寸' },
  { key: 'showText', label: '显示空态文案', type: 'boolean', group: '文案内容' },
  { key: 'title', label: '空状态标题', type: 'text', group: '文案内容' },
  { key: 'description', label: '说明文案', type: 'text', group: '文案内容' },
  { key: 'code', label: '状态代码', type: 'text', group: '文案内容' },
  { key: 'actionText', label: '操作按钮文字', type: 'text', group: '文案内容' },
  { key: 'showAction', label: '显示操作按钮', type: 'boolean', group: '动效与状态' },
  { key: 'animated', label: '开启动效', type: 'boolean', group: '动效与状态' },
  { key: 'animationSpeed', label: '动效倍率', type: 'range', group: '动效与状态', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
];

export const CATEGORY_META: Record<
  ComponentCategory,
  { label: string; enLabel: string; countDesc: string }
> = {
  'data-chart': { label: '数据图表', enLabel: 'DATA CHARTS', countDesc: '独立图表和指标读数' },
  'chart-frame': {
    label: '图表容器',
    enLabel: 'CHART FRAMES',
    countDesc: '晶面光影、工业机甲、航图仪表与经典 SVG 边框',
  },
  'header-frame': {
    label: '自定义大标题',
    enLabel: 'HEADER BARS',
    countDesc: '晶面、星轨、城市天际线与动态流光标题',
  },
  decoration: {
    label: '装饰元素',
    enLabel: 'DECORATIONS',
    countDesc: '徽章与核心、光带与分割、标记与铭牌',
  },
  loading: {
    label: '加载与进度',
    enLabel: 'LOADERS',
    countDesc: '雷达扫描、轨道陀螺、蜂巢、反应堆',
  },
  empty: {
    label: '空状态', enLabel: 'EMPTY STATES', countDesc: '数据、连接、文件、权限、媒体、收藏与维护等场景的无字 SVG 图标',
  },
};

const motionComponents = MOTION_STYLES.map((item): ComponentMeta => {
  const linear = item.category === 'linear-progress';
  const loading = item.category === 'ring-loading';
  const category = MOTION_CATEGORIES[item.category];
  const size = linear ? 550 : 140;
  return {
    id: 'load-' + item.id, componentName: category.component, cnName: item.name, category: 'loading', variant: item.id,
    description: item.description, tags: [category.name, '动效'],
    defaultSize: { width: size, height: linear ? 52 : size },
    defaultConfig: { primaryColor: item.primaryColor, secondaryColor: item.secondaryColor, size,
      progress: item.progress, ...(loading && { showProgress: false }), animated: true, animationSpeed: 1 },
    schema: [
      { key: 'primaryColor', label: '主色', type: 'color', group: '外观色彩' },
      { key: 'secondaryColor', label: '渐变辅助色', type: 'color', group: '外观色彩' },
      { key: 'size', label: linear ? '轨道宽度' : '图形尺寸', type: 'range', group: '几何尺寸', min: linear ? 140 : 44, max: linear ? 900 : 240, step: 1, unit: 'px' },
      ...(loading ? [{ key: 'showProgress', label: '指定进度', type: 'boolean', group: '动效与状态' } as const] : []),
      { key: 'progress', label: '进度数值', type: 'range', group: '动效与状态', min: 0, max: 100, step: 1, unit: '%' },
      { key: 'animated', label: '开启动效', type: 'boolean', group: '动效与状态' },
      { key: 'animationSpeed', label: '动画速度', type: 'range', group: '动效与状态', min: 0.25, max: 4, step: 0.25, unit: '×' },
    ],
  };
});

export function isSectionHeading(meta: ComponentMeta) {
  return meta.category === 'decoration' && meta.variant.startsWith('section-');
}

export function componentLabel(meta: ComponentMeta) {
  return isSectionHeading(meta) ? '自定义小标题' : CATEGORY_META[meta.category].label;
}

const advancedFrameSchema: ConfigFieldSchema[] = [...CHART_FRAME_SCHEMA, {
  key: 'headingMark', label: '标题图形', type: 'select', group: '文案内容',
  options: Object.entries(FRAME_MARKS).map(([value, label]) => ({ value, label })),
}];

const customFrames = ADVANCED_FRAMES.map(({ variant, name, description, config, tags }): ComponentMeta => ({
  id: 'frame-' + variant, componentName: 'DvChartFrame', category: 'chart-frame', variant,
  cnName: name, description, tags: [FRAME_FAMILIES[frameFamily(variant)], '数据面板', '边框', ...tags],
  defaultConfig: { ...DEFAULT_CHART_FRAME_CONFIG, ...config, headingMark: 'auto' },
  defaultSize: { width: 480, height: 292 }, schema: advancedFrameSchema,
}));

const customHeaders = ADVANCED_HEADERS.map(({ variant, name, description, tags, config }): ComponentMeta => ({
  id: 'header-' + variant, componentName: 'DvHeaderFrame', category: 'header-frame', variant,
  cnName: name, description, tags: ['大标题', '标题栏', ...tags],
  defaultConfig: { ...DEFAULT_HEADER_FRAME_CONFIG, ...config },
  defaultSize: { width: 1080, height: config.height ?? DEFAULT_HEADER_FRAME_CONFIG.height },
  schema: HEADER_FRAME_SCHEMA,
}));

const customSections = ADVANCED_SECTIONS.map(({ variant, name, description, tags, config }): ComponentMeta => ({
  id: 'deco-' + variant, componentName: 'DvDecoration', category: 'decoration', variant,
  cnName: name, description, tags: ['小标题', '分区标题', ...tags],
  defaultConfig: { ...DEFAULT_DECORATION_CONFIG, ...config },
  defaultSize: { width: 440, height: 80 }, schema: DECORATION_SCHEMA,
}));

const dataCharts = DATA_CHARTS.map(({variant,name,title,description}):ComponentMeta => {
  const schema: ConfigFieldSchema[] = [
    {key:'primaryColor',label:'主色',type:'color',group:'外观色彩'},
    {key:'secondaryColor',label:'辅助色',type:'color',group:'外观色彩'},
    {key:'metricValue',label:variant==='gauge'?'读数（0–100）':'主要读数',type:'text',group:'文案内容'},
    {key:'metricUnit',label:'单位',type:'text',group:'文案内容'},
    {key:'trend',label:'变化值',type:'text',group:'文案内容'},
    {key:'animated',label:'开启动效',type:'boolean',group:'动效与状态'},
    {key:'animationSpeed',label:'动效倍率',type:'range',group:'动效与状态',min:.3,max:2.5,step:.1,unit:'x'},
  ];
  if (variant === 'kpi-grid') {
    const first = schema.findIndex(field=>field.key==='metricValue');
    schema.splice(first,3,...[
      ['labels','四项名称'],['metricValue','第一项读数'],['metricUnit','第一项单位'],['secondValue','第二项读数'],
      ['thirdValue','第三项读数'],['trend','第四项读数'],['captions','四项说明'],
    ].map(([key,label])=>({key,label,type:'text' as const,group:'文案内容' as const})));
  }
  if (['area','waveform','bars'].includes(variant)) schema.push({key:'series',label:'数据序列（逗号分隔）',type:'text',group:'文案内容'});
  if (variant==='bars') schema.push({key:'labels',label:'分组名称（逗号分隔）',type:'text',group:'文案内容'});
  const spec=getAnalytics(variant);
  if (spec) {
    if ('comparison' in spec || variant==='heat-grid') schema.splice(schema.findIndex(field=>field.key==='trend'),1);
    if (variant==='power-dial') {
      schema[2].label='功率负载（0–100）';
      schema.splice(schema.findIndex(field=>field.key==='metricUnit'),1);
    } else if (variant==='liquid-orb') {
      schema[2].label='水位（0–100）';
      schema.splice(schema.findIndex(field=>field.key==='metricUnit'),1);
    } else {
      const method = variant==='stair-funnel'?'转化率':['ability-radar','radial-track','pace-lanes','voxel-matrix','hex-load'].includes(variant)?'平均值':['heat-grid','strata-wave','range-beam','stereo-pulse','ridge-lines'].includes(variant)?'峰值':variant==='bubble-field'?'权重合计':'合计';
      schema[2].label='主要读数（留空自动显示'+method+'）';
    }
    const input=(key:string,label:string)=>schema.push({key,label,type:'text',group:'文案内容'});
    if(variant==='power-dial')input('labels','指标名称');
    else if(variant!=='liquid-orb'){
      input('series',chartInputHint(spec.variant));
      if('comparison' in spec)input('comparison',variant==='range-beam'?'最低值（与最高值等长）':variant==='stereo-pulse'?'右声道（与左声道等长）':variant==='bubble-field'?'纵轴数据（与横轴等长）':'对比序列（与主序列等长）');
      if(variant==='bubble-field')input('weights','气泡权重（每项大于零）');
      input('labels',variant==='ridge-lines'?'测线名称（逗号分隔）':variant==='heat-grid'?'行名称（逗号分隔）':'分组名称（逗号分隔）');
    }
    if('captions' in spec)input('captions',variant==='bubble-field'?'横轴、纵轴、权重名称':variant==='ridge-lines'?'测点名称（逗号分隔）':variant==='heat-grid'?'列名称（逗号分隔）':variant==='flow-split'?'来源名称':variant==='liquid-orb'?'标题与剩余量名称':'图例名称（逗号分隔）');
  }
  return {id:'chart-'+variant, componentName:'DvDataChart', category:'data-chart',variant,
    cnName:name, description,tags:[title,'图表','数据',CHART_GROUPS[chartGroup(variant)],...(spec?.tags??[]),...(spec&&'collection' in spec?[spec.collection]:[]),variant==='area'?'折线 面积图':variant==='radar-map'?'雷达':variant==='kpi-grid'?'KPI':''],
    defaultConfig:{...getChartDefaults(variant)},defaultSize:{width:510,height:260},schema};
});

const emptyPreviewDefaults = { ...DEFAULT_EMPTY_CONFIG, showAction: false };

export const COMPONENT_REGISTRY: ComponentMeta[] = [
  // ================= CHART FRAMES =================
  {
    id: 'frame-chamfer',
    componentName: 'DvChartFrame',
    cnName: '切角校准容器',
    category: 'chart-frame',
    variant: 'chamfer',
    description: '45° 航天切角外轮廓 + 强化角铁 + 沿周界循环流动的激光追踪线，支持无拉伸任意尺寸缩放。',
    tags: ['切角', '流光', 'ResizeObserver'],
    defaultSize: { width: 460, height: 290 },
    defaultConfig: { ...DEFAULT_CHART_FRAME_CONFIG },
    schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-brackets',
    componentName: 'DvChartFrame',
    cnName: '战术角标容器',
    category: 'chart-frame',
    variant: 'brackets',
    description: '开放式光学 L 形角标锁定结构，四隅微脉冲点阵与虚线辅助导轨，适合高信息密度多图表排布。',
    tags: ['极简', 'L角标', '高密度'],
    defaultSize: { width: 460, height: 290 },
    defaultConfig: {
      ...DEFAULT_CHART_FRAME_CONFIG,
      title: '区域吞吐流量趋势',
      subtitle: 'INGRESS BANDWIDTH · NODE-04',
      badge: 'SYNC',
    },
    schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-cyber-tab',
    componentName: 'DvChartFrame',
    cnName: '阶梯标签容器',
    category: 'chart-frame',
    variant: 'cyber-tab',
    description: '左上阶梯式异形标题槽直接融入 SVG 边框轮廓，右肩配有斜向工业防滑纹路与右下切角楔块。',
    tags: ['异形槽', '工业斜纹', '主图表'],
    defaultSize: { width: 480, height: 300 },
    defaultConfig: {
      ...DEFAULT_CHART_FRAME_CONFIG,
      title: '核心链路延迟分布',
      subtitle: 'LATENCY MATRIX · P99',
      badge: '99.98%',
    },
    schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-optic-grid',
    componentName: 'DvChartFrame',
    cnName: '光学准星容器',
    category: 'chart-frame',
    variant: 'optic-grid',
    description: '四角光学十字准星与双侧精密刻度标尺，适合地图、雷达、精密传感器和设备孪生视图。',
    tags: ['准星', '标尺刻度', '仪器感'],
    defaultSize: { width: 460, height: 290 },
    defaultConfig: {
      ...DEFAULT_CHART_FRAME_CONFIG,
      title: '光学雷达姿态监测',
      subtitle: 'OPTIC ALIGNMENT · 0.02°',
      badge: 'LOCKED',
      showScanline: true,
    },
    schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-segmented',
    componentName: 'DvChartFrame',
    cnName: '装甲分段容器',
    category: 'chart-frame',
    variant: 'segmented',
    description: '模块化分段外装甲导轨与能量节点连接，内部嵌套连续流光电路框，极具立体层次感。',
    tags: ['分段导轨', '能量节点', '重工业'],
    defaultSize: { width: 470, height: 295 },
    defaultConfig: {
      ...DEFAULT_CHART_FRAME_CONFIG,
      title: '电网主变载荷监测',
      subtitle: 'SUBSTATION LOAD · MW',
      badge: 'ONLINE',
    },
    schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-holo-card',
    componentName: 'DvChartFrame',
    cnName: '全息极简卡片',
    category: 'chart-frame',
    variant: 'holo-card',
    description: '轻量化现代指挥舱玻璃质感，顶部高光等离子灯丝与四角微铆钉，兼顾通透感与科技识别度。',
    tags: ['轻量化', '顶部灯丝', '现代大屏'],
    defaultSize: { width: 440, height: 270 },
    defaultConfig: {
      ...DEFAULT_CHART_FRAME_CONFIG,
      title: 'AI 推理节点能效比',
      subtitle: 'INFERENCE EFFICIENCY',
      badge: 'OPTIMAL',
      cornerSize: 12,
    },
    schema: CHART_FRAME_SCHEMA,
  },

  // ================= HEADER FRAMES (5) =================
  {
    id: 'header-command',
    componentName: 'DvHeaderFrame',
    cnName: '翼展指挥头部栏',
    category: 'header-frame',
    variant: 'command',
    description: '经典进化的航天翼展式大屏顶栏：居中梯形标题舱、双翼斜切飞翼纹、由中心向两侧并发的能量脉冲。',
    tags: ['居中翼展', '双脉冲', '左右插槽'],
    defaultSize: { width: 920, height: 86 },
    defaultConfig: { ...DEFAULT_HEADER_FRAME_CONFIG },
    schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'header-orbital',
    componentName: 'DvHeaderFrame',
    cnName: '穹顶弧轨头部栏',
    category: 'header-frame',
    variant: 'orbital',
    description: '流畅二次贝塞尔弧形中心穹顶，顶部集成精密方位角刻度尺与底部钻石锚点，优雅且富太空感。',
    tags: ['弧形穹顶', '方位刻度', '太空感'],
    defaultSize: { width: 920, height: 86 },
    defaultConfig: {
      ...DEFAULT_HEADER_FRAME_CONFIG,
      title: '星轨遥感态势感知平台',
      subtitle: 'ORBITAL CONSTELLATION TELEMETRY',
      leftText: 'ORBIT LEO-09 · 仰角 42.6°',
      statusText: 'TRACKING',
    },
    schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'header-prism',
    componentName: 'DvHeaderFrame',
    cnName: '棱镜要塞头部栏',
    category: 'header-frame',
    variant: 'prism',
    description: '多面体棱镜居中主标题框，左右独立悬浮切角副舱托盘，适合需要清晰区隔导航/状态区的指挥屏。',
    tags: ['三舱分离', '棱镜多面', '重视觉'],
    defaultSize: { width: 920, height: 88 },
    defaultConfig: {
      ...DEFAULT_HEADER_FRAME_CONFIG,
      title: '智慧能源全域调度中心',
      subtitle: 'SMART GRID DISPATCH MATRIX',
      leftText: '华东大区 · 绿电占比 64.2%',
      statusText: 'GRID STABLE',
    },
    schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'header-minimal-rail',
    componentName: 'DvHeaderFrame',
    cnName: '精密仪表头部栏',
    category: 'header-frame',
    variant: 'minimal-rail',
    description: '克制利落的现代工业控制室顶栏：极细 1px 阶梯地平线、流光导轨与低侵入布局，释放更多图表空间。',
    tags: ['极简工业', '低高度', '高屏占比'],
    defaultSize: { width: 920, height: 74 },
    defaultConfig: {
      ...DEFAULT_HEADER_FRAME_CONFIG,
      height: 74,
      titleSize: 22,
      title: '全球实时金融风控中枢',
      subtitle: 'QUANTUM RISK ENGINE · REALTIME',
      leftText: 'TPS 142,890 / SEC',
      statusText: 'ZERO BREACH',
    },
    schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'header-cyber-bridge',
    componentName: 'DvHeaderFrame',
    cnName: '双层舰桥头部栏',
    category: 'header-frame',
    variant: 'cyber-bridge',
    description: '双层舰桥式结构，上层窄轨坐标带 + 下层主视窗，主标题两侧内置动态跳动频谱条，现场冲击力极强。',
    tags: ['双层舰桥', '内置频谱', '强动效'],
    defaultSize: { width: 920, height: 90 },
    defaultConfig: {
      ...DEFAULT_HEADER_FRAME_CONFIG,
      height: 90,
      title: '城市安全态势联合指挥舱',
      subtitle: 'METROPOLIS CYBER DEFENSE BRIDGE',
      leftText: 'DEFCON 4 · 防护节点 2,048',
      statusText: 'SHIELD ON',
    },
    schema: HEADER_FRAME_SCHEMA,
  },

  // ================= DECORATIONS (7) =================
  ...ornamentComponents,

  // ================= LOADERS (6) =================
  {
    id: 'load-orbital',
    componentName: 'DvLoading',
    cnName: '陀螺轨道加载',
    category: 'loading',
    variant: 'orbital',
    description: '三层差速轨道与发光卫星节点，支持中心进度百分比显示，是大屏异步图表最通用的科技 Loading。',
    tags: ['通用首选', '双轴旋转', '支持进度'],
    defaultSize: { width: 240, height: 180 },
    defaultConfig: { ...DEFAULT_LOADING_CONFIG },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'load-radar',
    componentName: 'DvLoading',
    cnName: '声呐雷达扫描',
    category: 'loading',
    variant: 'radar',
    description: '360° 扇形渐变扫描波束配合距离环与目标回波亮点，最契合地图、安全态势与设备检索场景。',
    tags: ['雷达波束', '目标回波', '态势感'],
    defaultSize: { width: 240, height: 180 },
    defaultConfig: {
      ...DEFAULT_LOADING_CONFIG,
      text: 'SCANNING TARGETS',
    },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'load-hex-matrix',
    componentName: 'DvLoading',
    cnName: '蜂巢矩阵波纹',
    category: 'loading',
    variant: 'hex-matrix',
    description: '7 单元蜂巢六边形晶格依次触发等离子缩放波纹，适合集群计算、AI 模型推理与数据聚合等待态。',
    tags: ['蜂巢晶格', '集群感', '波纹相位'],
    defaultSize: { width: 240, height: 180 },
    defaultConfig: {
      ...DEFAULT_LOADING_CONFIG,
      text: 'COMPUTING MATRIX',
    },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'load-dna-wave',
    componentName: 'DvLoading',
    cnName: '双相正弦波形',
    category: 'loading',
    variant: 'dna-wave',
    description: '双相位发光粒子呈 DNA 正弦波交错律动，轻量横向布局，适合时序流式图表与顶部状态条加载。',
    tags: ['横向轻量', '双相粒子', '流式数据'],
    defaultSize: { width: 260, height: 160 },
    defaultConfig: {
      ...DEFAULT_LOADING_CONFIG,
      text: 'STREAMING DATA',
    },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'load-core-reactor',
    componentName: 'DvLoading',
    cnName: '反应堆充能环',
    category: 'loading',
    variant: 'core-reactor',
    description: '12 块弧形反应堆充能矩阵配合中心读数盘，适合全屏初始化启动与重型大屏预加载遮罩。',
    tags: ['全屏启动', '进度读数', '反应堆'],
    defaultSize: { width: 240, height: 180 },
    defaultConfig: {
      ...DEFAULT_LOADING_CONFIG,
      text: 'INITIALIZING CORE',
      showProgress: true,
      progress: 84,
    },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'load-quantum-cube',
    componentName: 'DvLoading',
    cnName: '量子棱柱扫描',
    category: 'loading',
    variant: 'quantum-cube',
    description: '等轴测 3D 线框立方体配合上下往复的激光扫描平面，完美匹配数字孪生、BIM 与 3D 模型加载。',
    tags: ['数字孪生', '等轴测3D', '激光扫描'],
    defaultSize: { width: 240, height: 180 },
    defaultConfig: {
      ...DEFAULT_LOADING_CONFIG,
      text: 'BUILDING 3D TWIN',
    },
    schema: LOADING_SCHEMA,
  },
  {
    id: 'frame-circuit', componentName: 'DvChartFrame', cnName: '电路导轨容器', category: 'chart-frame', variant: 'circuit',
    description: '多级导轨电路走线与流光节点，适合实时设备拓扑和能源链路图。', tags: ['电路导轨','节点流光'], defaultSize: {width: 460,height: 290},
    defaultConfig: {...DEFAULT_CHART_FRAME_CONFIG, title:'能源链路拓扑',subtitle:'CIRCUIT / GRID-07'}, schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'frame-notched', componentName: 'DvChartFrame', cnName: '双凹槽装甲容器', category: 'chart-frame', variant: 'notched',
    description: '对称双凹槽结构、底部状态刻度和流动光轨，适合高优先级主数据面板。', tags: ['双凹槽','装甲结构'], defaultSize: {width: 460,height: 290},
    defaultConfig: {...DEFAULT_CHART_FRAME_CONFIG, title:'核心调度数据',subtitle:'CORE / PRIORITY-01'}, schema: CHART_FRAME_SCHEMA,
  },
  {
    id: 'header-split-horizon', componentName: 'DvHeaderFrame', cnName: '分轨地平线顶栏', category: 'header-frame', variant: 'split-horizon',
    description: '中心下沉的分轨地平线结构，两侧数据刻度相互呼应。', tags: ['地平线','分轨'], defaultSize: {width: 920,height: 86},
    defaultConfig: {...DEFAULT_HEADER_FRAME_CONFIG,title:'全域数据观测中心'}, schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'header-signal-deck', componentName: 'DvHeaderFrame', cnName: '信号矩阵甲板', category: 'header-frame', variant: 'signal-deck',
    description: '双侧高密度信号甲板与同步动态频谱，适合实时通信监控。', tags: ['信号矩阵','甲板'], defaultSize: {width: 920,height: 86},
    defaultConfig: {...DEFAULT_HEADER_FRAME_CONFIG,title:'星际通信指挥甲板'}, schema: HEADER_FRAME_SCHEMA,
  },
  {
    id: 'load-signal-bars', componentName: 'DvLoading', cnName: '信号频谱加载', category: 'loading', variant: 'signal-bars',
    description: '13通道独立相位动态频谱，适合监测链路数据加载。', tags: ['频谱','轻量'], defaultSize: {width: 240,height: 180},
    defaultConfig: {...DEFAULT_LOADING_CONFIG,text:'SIGNAL ACQUIRING'}, schema: LOADING_SCHEMA,
  },
  {
    id: 'load-pulse-dots', componentName: 'DvLoading', cnName: '脉冲粒子加载', category: 'loading', variant: 'pulse-dots',
    description: '七级信号粒子依次亮起，适合短时指标刷新。', tags: ['粒子','轻量'], defaultSize: {width: 240,height: 180},
    defaultConfig: {...DEFAULT_LOADING_CONFIG,text:'FETCHING DATA'}, schema: LOADING_SCHEMA,
  },
  ...SHOWCASE_STATES.map(({ variant, title, description, tags, series }): ComponentMeta => ({
    id: 'empty-' + variant, componentName: 'DvEmptyState', cnName: title, category: 'empty', variant,
    description, tags: [series, ...tags], defaultSize: { width: 420, height: 300 },
    defaultConfig: { ...emptyPreviewDefaults, ...EMPTY_STATE_COPY[variant], ...EMPTY_STATE_PALETTES[variant] },
    schema: EMPTY_SCHEMA,
  })),
  {
    id: 'empty-no-data', componentName: 'DvEmptyState', cnName: '暂无数据', category: 'empty', variant: 'no-data',
    description: '透明收纳箱上方浮出空白记录，表示查询完成、当前没有数据。', tags: ['空数据', '无数据', '零记录', '空数据集'], defaultSize: {width: 420,height: 300},
    defaultConfig: { ...emptyPreviewDefaults }, schema: EMPTY_SCHEMA,
  },
  {
    id: 'empty-signal-lost', componentName: 'DvEmptyState', cnName: '信号丢失', category: 'empty', variant: 'signal-lost',
    description: '断开的电波与天线旁的琥珀色标记表示数据连接已中断。', tags: ['离线','重试'], defaultSize: {width: 420,height: 300},
    defaultConfig: { ...emptyPreviewDefaults, ...EMPTY_STATE_COPY['signal-lost'], ...EMPTY_STATE_PALETTES['signal-lost'] }, schema: EMPTY_SCHEMA,
  },
  {
    id: 'empty-awaiting-data', componentName: 'DvEmptyState', cnName: '等待数据接入', category: 'empty', variant: 'awaiting-data',
    description: '玻璃沙漏里的光点缓缓落下，表示通道已就绪，正在等待数据。', tags: ['等待','接入'], defaultSize: {width: 420,height: 300},
    defaultConfig: { ...emptyPreviewDefaults, ...EMPTY_STATE_COPY['awaiting-data'], ...EMPTY_STATE_PALETTES['awaiting-data'] }, schema: EMPTY_SCHEMA,
  },
  {
    id: 'empty-filtered-out', componentName: 'DvEmptyState', cnName: '筛选结果为空', category: 'empty', variant: 'filtered-out',
    description: '放大镜悬在记录上方，镜片内的叉号表示筛选结果为空。', tags: ['无结果','筛选'], defaultSize: {width: 420,height: 300},
    defaultConfig: { ...emptyPreviewDefaults, ...EMPTY_STATE_COPY['filtered-out'], ...EMPTY_STATE_PALETTES['filtered-out'] }, schema: EMPTY_SCHEMA,
  },
  {
    id: 'header-facet-wing', componentName: 'DvHeaderFrame', cnName: '晶蓝折翼标题栏',
    category: 'header-frame', variant: 'facet-wing', tags: ['大标题', '对称折翼', '园区'],
    description: '深蓝晶面托住居中标题，双侧折翼向屏幕边缘延伸，适合园区和城市驾驶舱。',
    defaultSize: { width: 960, height: 84 }, schema: HEADER_FRAME_SCHEMA,
    defaultConfig: { ...DEFAULT_HEADER_FRAME_CONFIG, title: '智慧园区运行中心', subtitle: 'SMART CAMPUS OPERATIONS',
      primaryColor: '#66E4FF', secondaryColor: '#4678FF', height: 84, titleSize: 25, showTime: false, showStatus: false, leftText: '', rightText: '' },
  },
  {
    id: 'header-offset-ribbon', componentName: 'DvHeaderFrame', cnName: '左锚折带标题栏',
    category: 'header-frame', variant: 'offset-ribbon', tags: ['大标题', '非对称', '折带'],
    description: '将主标题固定在左侧，与折线延伸的横梁相连，给右侧状态信息留出空间。',
    defaultSize: { width: 960, height: 84 }, schema: HEADER_FRAME_SCHEMA,
    defaultConfig: { ...DEFAULT_HEADER_FRAME_CONFIG, title: '园区综合管理平台', subtitle: 'CAMPUS MANAGEMENT', leftText: '', rightText: '数据已同步' },
  },
  {
    id: 'frame-section-ledger', componentName: 'DvChartFrame', cnName: '导轨数据面板',
    category: 'chart-frame', variant: 'section-ledger', tags: ['小标题加框', '数据面板', '导轨'],
    description: '由小标题加框素材提炼的分区面板，以顶部折线导轨、短刻度和细边框组织图表。',
    defaultSize: { width: 460, height: 260 }, schema: CHART_FRAME_SCHEMA,
    defaultConfig: { ...DEFAULT_CHART_FRAME_CONFIG, title: '园区能耗趋势', subtitle: 'ENERGY CONSUMPTION', badge: 'LIVE',
      primaryColor: '#68DCCF', secondaryColor: '#278BA9', glowIntensity: 32, showScanline: false },
  },
  {
    id: 'deco-section-rail', componentName: 'DvDecoration', cnName: '菱标分区标题',
    category: 'decoration', variant: 'section-rail', tags: ['小标题', '菱标', '折线'],
    description: '菱形定位标记牵出渐隐折线，将图表分组标题和英文副标题对齐。',
    defaultSize: { width: 420, height: 64 }, schema: DECORATION_SCHEMA,
    defaultConfig: { ...DEFAULT_DECORATION_CONFIG, text: '园区能耗趋势', subtext: 'ENERGY CONSUMPTION',
      primaryColor: '#62E9EA', secondaryColor: '#3789BD', count: 12 },
  },
  {
    id: 'deco-section-tab', componentName: 'DvDecoration', cnName: '折带分区标题',
    category: 'decoration', variant: 'section-tab', tags: ['小标题', '渐变色带', '面板'],
    description: '带切角的半透明渐变标题带，可单独用于列表、地图浮层和侧栏分组。',
    defaultSize: { width: 420, height: 64 }, schema: DECORATION_SCHEMA,
    defaultConfig: { ...DEFAULT_DECORATION_CONFIG, text: '区域设备监测', subtext: 'DEVICE MONITORING', primaryColor: '#79ACFF', secondaryColor: '#5862BD' },
  },
  ...([
    ['segmented-ring', '分段刻度进度环', '分段圆弧随数值逐段点亮，适合设备利用率与资源占用指标。', 'CAPACITY', 72, '#5AE8D8', '#289CBA'],
    ['comet-ring', '弧光进度环', '连续圆弧与亮色端点标记当前进度，可用于同步、传输或任务完成度。', 'SYNC PROGRESS', 85, '#75C6FF', '#2879E7'],
    ['dot-orbit', '环形点阵加载', '以明暗渐变的点阵呈现等待态，也可传入进度值展示完成比例。', 'LOADING', undefined, '#B79CFF', '#7665DF'],
    ['segment-rail', '分舱刻度进度条', '独立刻度沿细长轨道依次点亮，适合空间紧凑的横向任务指示。', 'DATA TRANSFER', 75, '#F5BD66', '#DA873E'],
    ['stripe-rail', '斜纹轨道进度条', '在渐变轨道内叠加斜纹，同时呈现任务状态与完成比例。', 'SYNCHRONIZING', 52, '#7ECFEF', '#3DA3C5'],
  ] as const).map(([variant, cnName, description, text, progress, primaryColor, secondaryColor]): ComponentMeta => ({
    id: `load-${variant}`, componentName: 'DvLoading', cnName, category: 'loading', variant, description,
    tags: ['加载', '进度', variant.endsWith('rail') ? '条形' : '环形'],
    defaultSize: { width: variant.endsWith('rail') ? 360 : 220, height: variant.endsWith('rail') ? 96 : 180 },
    defaultConfig: { ...DEFAULT_LOADING_CONFIG, text, progress, primaryColor, secondaryColor, size: 108, glowIntensity: 36, showProgress: progress !== undefined },
    schema: LOADING_SCHEMA,
  })),
  ...dataCharts,
  ...customFrames,
  ...customHeaders,
  ...customSections,
  ...motionComponents,
];

const snippetNames: Record<ComponentCategory, string> = {
  'data-chart': 'DataPanel',
  'chart-frame': 'TelemetryPanel',
  'header-frame': 'CommandHeader',
  decoration: 'HudAccent',
  loading: 'ChartLoader',
  empty: 'NoDataPanel',
};

export function tsxExportName(meta: ComponentMeta) {
  return getMotionStyle(meta.variant) ? 'DashboardIndicator' : snippetNames[meta.category];
}

// Embed user text as a literal even when a consumer inlines the snippet in HTML.
export function tsxLiteral(value: unknown, spaces?: number): string {
  return JSON.stringify(value, null, spaces).replace(/</g, '\\u003c');
}

export function generateTsxCode(
  meta: ComponentMeta, config: Record<string, unknown>, activeTheme?: ThemePreset | null, chart: ChartChoice = 'none',
): string {
  const { componentName, variant, category } = meta;
  const isFrame = category === 'chart-frame';
  const withExample = isFrame && chart !== 'none';
  const motion = getMotionStyle(variant);
  const palette = activeTheme ?? meta.defaultConfig;
  let readTheme = false;
  const fields = new Set(meta.schema.map(field => field.key));
  if (!motion) Object.keys(meta.defaultConfig).forEach(key => fields.add(key));
  const entries = Object.entries(config)
    .filter(([key, value]) => fields.has(key) && value !== undefined)
    .map(([key, value]) => {
      let inherited = '';
      if (activeTheme !== undefined && (key === 'primaryColor' || key === 'secondaryColor' || key === 'backgroundColor')) {
        const source = palette[key];
        if (typeof value === 'string' && typeof source === 'string' && source.toLowerCase() === value.toLowerCase()) {
          readTheme = true;
          inherited = `theme?.${key} ?? `;
        }
      }
      return `    ${key}: ${inherited}${tsxLiteral(value)},`;
    }).join('\n');

  // The consumer can override the serialized defaults, pass live chart data or
  // replace example children. Pass through the component's actual React props.
  const imports = [componentName, withExample && 'DvDataChart', readTheme && 'useDvTheme'].filter(Boolean);
  const style = isFrame ? " style={{ width: '100%', height: 300, ...props.style }}"
    : category === 'data-chart' ? ' style={{ height: 260, ...props.style }}' : '';
  const tag = `<${componentName} {...props} variant=${tsxLiteral(variant)} config={settings}${style}`;
  const element = withExample
    ? `${tag}>
      {props.children === undefined ? (
        ${exampleTsx(variant, chart, 'settings')}
      ) : props.children}
    </${componentName}>`
    : category === 'empty'
    ? `<div style={{ width: '100%', height: 300 }}>
      ${tag} />
    </div>`
    : `${tag} />`;

  return `import type { ComponentProps } from 'react';
import { ${imports.join(', ')} } from '@aether-dv/ui';

type Props = Omit<ComponentProps<typeof ${componentName}>, 'variant'>;

export function ${tsxExportName(meta)}({ config, ...props }: Props = {}) {${readTheme ? '\n  const theme = useDvTheme();' : ''}
  const settings = {
${entries}
    ...config,
  } satisfies NonNullable<Props['config']>;

  return (
    ${element}
  );
}`;
}

export function generateJsonConfig(meta: ComponentMeta, config: Record<string, unknown>): string {
  return JSON.stringify(
    {
      component: meta.componentName,
      variant: meta.variant,
      category: meta.category,
      config,
    },
    null,
    2
  );
}
