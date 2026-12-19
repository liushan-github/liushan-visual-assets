import type { CSSProperties, ComponentProps } from 'react';
import { SampleChart } from '../../components/SampleCharts';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import type { DataChartConfig, DataChartVariant } from '../types';
import { ANALYTICS, getAnalytics } from './dataCharts/analytics';
import { AnalyticsChart } from './dataCharts/AnalyticsChart';
import './data-chart.css';

export const DATA_CHARTS = [
  { variant:'area', name:'流光趋势图', title:'实时访问量', metricValue:'28,736', metricUnit:'次', trend:'+12.6%',
    primaryColor:'#56E5FF', secondaryColor:'#235DFF', series:'42, 59, 49, 73, 57, 88, 69, 93, 82, 110, 104, 137', description:'用连续曲线和渐变面积对比各时段的数值，适用于客流量、访问量和负载监测。' },
  { variant:'gauge', name:'弧光仪表盘', title:'资源利用率', metricValue:'78.6', metricUnit:'%', trend:'+6.2%',
    primaryColor:'#B8A3FF', secondaryColor:'#6450FA', series:'', description:'以环形刻度和高亮弧段显示 0 到 100 的单项指标。' },
  { variant:'waveform', name:'频谱柱状图', title:'带宽吞吐量', metricValue:'42.8', metricUnit:'Gbps', trend:'+11.5%',
    primaryColor:'#45F9CC', secondaryColor:'#138BFA', series:'31, 55, 82, 49, 35, 72, 65, 86, 92, 64, 39, 50, 77, 62, 32, 49, 66, 94', description:'用高低不同的连续柱列展示时间序列，适用于能耗、带宽和信号强度。' },
  { variant:'bars', name:'渐变横向排行', title:'产线达成率', metricValue:'89.2', metricUnit:'%', trend:'+3.6%',
    primaryColor:'#FFE1A3', secondaryColor:'#FF793E', series:'96, 92, 87, 82, 76', description:'并排展示各分组的百分比，支持编辑名称与数值。' },
  { variant:'radar-map', name:'星点网络拓扑', title:'节点在线率', metricValue:'99.86', metricUnit:'%', trend:'在线',
    primaryColor:'#67E4FF', secondaryColor:'#5873FF', series:'', description:'突出中心与周围节点的连接关系，适用于分布式网络和设备拓扑。' },
  { variant:'kpi-grid', name:'四象限指标组', title:'核心指标', metricValue:'12,496', metricUnit:'次', trend:'+5.8%',
    primaryColor:'#63FBD3', secondaryColor:'#2388E8', series:'', description:'在同一区域查看四项关键读数，适合沙盘底栏和概览面板。' },
  ...ANALYTICS,
] as const;

export function getChartDefaults(variant: DataChartVariant): DataChartConfig {
  const { primaryColor, secondaryColor, metricValue, metricUnit, trend, series } = DATA_CHARTS.find(v=>v.variant===variant) ?? DATA_CHARTS[0];
  const spec=getAnalytics(variant);
  if(spec) return {primaryColor,secondaryColor,metricValue:variant==='liquid-orb'||variant==='power-dial'?metricValue:'',metricUnit,trend,series,labels:spec.labels,
    animated:true,animationSpeed:1,...('weights' in spec && {weights:spec.weights}),...('comparison' in spec && {comparison:spec.comparison}),
    ...('captions' in spec && {captions:spec.captions})};
  return {primaryColor, secondaryColor, metricValue, metricUnit, trend, series,
    labels: variant==='bars'?'产线 A,产线 B,产线 C,产线 D,产线 E':'', animated:true, animationSpeed:1,
    ...(variant === 'kpi-grid' && {
      labels: '核心指标,响应时延,在线节点,链路趋势', captions: 'CURRENT,P99 LATENCY,100% READY,24H DELTA',
      secondValue: '3.2ms', thirdValue: '128/128',
    }),
  };
}

export interface DvDataChartProps {
  variant?: DataChartVariant;
  config?: Partial<DataChartConfig>;
  series?: readonly number[];
  comparison?: readonly number[];
  weights?: readonly number[];
  bars?: ComponentProps<typeof SampleChart>['bars'];
  metrics?: ComponentProps<typeof SampleChart>['metrics'];
  style?: CSSProperties;
  className?: string;
}

export function DvDataChart({ variant='area', config, series, comparison, weights, bars, metrics, className='', style }: DvDataChartProps) {
  const c = resolveThemedConfig(getChartDefaults(variant),config,useDvTheme());
  const spec=getAnalytics(variant);
  if (spec) return <div className={'dv-data-chart '+className} data-chart={variant} style={style}>
    <AnalyticsChart key={variant} variant={spec.variant} config={c} series={series} comparison={comparison} weights={weights}/>
  </div>;
  const numeric = Number.parseFloat(c.metricValue);
  if (variant === 'gauge' && Number.isFinite(numeric) && (numeric < 0 || numeric > 100))
    c.metricValue = String(Math.max(0,Math.min(100,numeric)));
  const raw = series ?? c.series.trim().split(/[,，\s]+/).filter(Boolean).map(Number);
  const values = raw.filter(Number.isFinite);
  const labels = c.labels.split(/[,，\n]/).map(v=>v.trim());
  const captions = c.captions?.split(/[,，\n]/).map(v=>v.trim());
  const cells = metrics ?? (variant==='kpi-grid' ? [
    [c.metricValue,c.metricUnit].filter(Boolean).join(' '), c.secondValue, c.thirdValue, c.trend,
  ].map((value,i)=>({k:labels[i] ?? '', v:value ?? '', sub:captions?.[i] ?? ''})) : undefined);
  const rows = bars ?? (variant==='bars' && values.length ? values.map((v,i)=>[labels[i]||String(i+1),Math.max(0,Math.min(100,v))] as const) : undefined);
  return <div className={'dv-data-chart '+className} data-chart={variant} style={style}>
    <SampleChart type={variant} {...c} series={values.length ? values : undefined} bars={rows} metrics={cells} />
  </div>;
}
