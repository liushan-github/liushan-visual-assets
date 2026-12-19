import { SHOWCASE_CHARTS } from '../../showcaseCollections';
import { NEON_CHARTS } from '../../neonCollections';

// Shared by the picker, frame previews, editor and DvDataChart.
export const ANALYTICS = [
  ...SHOWCASE_CHARTS,
  ...NEON_CHARTS,
  {
    variant:'orbit-share', name:'星环占比图', title:'供能结构', group:'share', tags:['环图','环形图','饼图','构成'],
    primaryColor:'#4BF6ED',secondaryColor:'#5664FF',metricValue:'1,500',metricUnit:'MWh',trend:'+8.3%',
    labels:'光伏,风电,水电,其他', series:'630,420,285,165',
    description:'按实际数值计算各项占比。指向圆环或右侧图例，查看对应分组的原始值。'
  },
  {
    variant:'dual-trend', name:'双线趋势对比', title:'客流对比', group:'trend', tags:['折线图','曲线','同比','面积图'],
    primaryColor:'#66FAFF',secondaryColor:'#A486FF',metricValue:'1,529',metricUnit:'人次',trend:'+33.7%',
    series:'67,86,74,115,125,99,128,164,131,155,173,212',comparison:'46,71,96,72,85,110,85,96,122,101,120,140',
    captions:'本周,上周', labels:'08时,09时,10时,11时,12时,13时,14时,15时,16时,17时,18时,19时',
    description:'同一刻度下对比两条曲线。移动指针或用方向键查看各时段的两组读数。'
  },
  {
    variant:'prism-columns', name:'立体晶柱图', title:'分区吞吐量', group:'compare',tags:['柱状图','3D','立方柱'],
    primaryColor:'#80FBFF',secondaryColor:'#1675FE',metricValue:'4,850',metricUnit:'件',trend:'+6.8%',
    series:'360,620,480,850,580,740,960,260',labels:'华东,华南,华中,西北,华北,东北,西南,海外',
    description:'用立体晶柱展示分区数量。柱体从零线开始，正负值分别向上和向下延伸。'
  },
  {
    variant:'ability-radar', name:'多维能力雷达', title:'设备综合评分', group:'compare',tags:['雷达图','蛛网图','打分'],
    primaryColor:'#65FAD3',secondaryColor:'#7982FF',metricValue:'83',metricUnit:'分',trend:'+4.5%',
    labels:'稳定性,响应,吞吐,能效,安全,扩展',series:'93,70,89,76,90,80',comparison:'55,84,48,92,55,66',captions:'当前,基线',
    description:'比较两组数据在不同维度的表现。外圈代表 100 分，支持 3 至 12 个维度。'
  },
  {
    variant:'stair-funnel',name:'分层转化漏斗',title:'流程转化',group:'share',tags:['漏斗图','转化率','转化路径'],
    primaryColor:'#79EDFF',secondaryColor:'#9453FF',metricValue:'21.6',metricUnit:'%',trend:'+2.1%',
    labels:'访问,注册,试用,询价,签约',series:'12000,9860,7200,5430,2592',
    description:'按输入顺序显示各环节的规模和相对起点的留存率。适合转化、工单和生产流程。'
  },
  {
    variant:'heat-grid',name:'时段热力矩阵',title:'每周负荷',group:'trend',tags:['热力图','矩阵','时段','日历'],
    primaryColor:'#55FCE7',secondaryColor:'#6064FF',metricValue:'96',metricUnit:'MW',trend:'峰值',
    labels:'周一,周二,周三,周四,周五,周六,周日', captions:'00时,02时,04时,06时,08时,10时,12时,14时,16时,18时,20时,22时',
    series:'17,12,8,32,53,75,69,46,58,91,77,38; 21,16,7,40,64,78,72,59,68,77,70,36; 16,9,5,24,58,88,71,66,74,86,76,37; 32,18,11,21,49,63,57,38,68,96,81,45; 28,14,15,42,72,95,84,68,84,90,95,60; 17,5,4,12,43,55,41,26,35,59,74,45; 15,9,3,9,34,38,29,26,33,58,63,29',
    description:'颜色越亮代表负荷越高。分号分隔各行，逗号分隔各列，可逐格查看数值。'
  },
  {
    variant:'flow-split',name:'流向桑基图',title:'算力分配',group:'share',tags:['桑基图','流量','流向分布'],
    primaryColor:'#54FFDF',secondaryColor:'#3984FF',metricValue:'2,400',metricUnit:'核',trend:'已调度',
    labels:'推理服务,模型训练,渲染,存储,其他',series:'864,672,456,264,144',captions:'算力池',
    description:'展示一个来源流向多个目标的分配关系。每条分支的宽度按实际流量计算。'
  },
  {
    variant:'delta-falls',name:'收支瀑布图',title:'库存变动',group:'trend',tags:['瀑布图','增减','累计'],
    primaryColor:'#58F8CD',secondaryColor:'#FF836B',metricValue:'635',metricUnit:'件',trend:'+27%',
    labels:'期初,入库,领用,退回,调拨,补货',series:'500,180,-124,63,-79,95',
    description:'第一项为起始值，其后各项按正负累加。虚线连接相邻阶段，末列自动计算合计。'
  },
  {
    variant:'night-rose',name:'极夜玫瑰图',title:'行业产值',group:'share',tags:['南丁格尔','玫瑰图','极坐标'],
    primaryColor:'#FDC870',secondaryColor:'#FD536A',metricValue:'871',metricUnit:'万元',trend:'+16.2%',
    labels:'制造,物流,金融,能源,科技,文旅,农业,服务',series:'162,112,89,128,138,66,74,102',
    description:'各扇区角度相同，面积与数值成正比。图例同步显示分组和占比。'
  },
  {
    variant:'mirror-bars',name:'双向对比条形图',title:'分站进出流量',group:'compare',tags:['条形图','龙卷风','正反对比','对称'],
    primaryColor:'#64E3FF',secondaryColor:'#FFA958',metricValue:'7,850',metricUnit:'人次',trend:'高峰',
    series:'870,610,520,734,790,476',comparison:'650,870,680,540,430,680',labels:'西站,东站,南站,北站,机场,港口',captions:'进站,出站',
    description:'左右共用最大刻度，以居中分组名为轴对比两组非负数据。'
  },
  {
    variant:'liquid-orb',name:'水位球仪表',title:'水库蓄水率',group:'metric',tags:['水球图','水波','进度','液位'],
    primaryColor:'#54FFF0',secondaryColor:'#2268FF',metricValue:'68.5',metricUnit:'%',trend:'+3.2%',
    series:'',labels:'',captions:'当前水位,剩余容量',
    description:'用双层水波和刻度呈现 0 到 100 的百分比，右侧同步显示剩余比例。'
  },
  {
    variant:'radial-track',name:'多环目标进度',title:'计划达成率',group:'metric',tags:['径向','进度环','完成率'],
    primaryColor:'#ACFF7D',secondaryColor:'#16C1FA',metricValue:'72',metricUnit:'%',trend:'+5.9%',
    labels:'建设,配套,测试,交付',series:'94,82,65,47',
    description:'每条同心环按 0 到 100 的固定刻度展示独立进度。适合同时跟踪多项计划。'
  },
] as const;
export type AnalyticalVariant = typeof ANALYTICS[number]['variant'];
const records = new Map<string,typeof ANALYTICS[number]>(ANALYTICS.map(v=>[v.variant,v]));
export const getAnalytics = (variant:string)=>records.get(variant);
export const CHART_GROUPS = {trend:'趋势与变化',share:'构成与流向',compare:'分组对比',metric:'指标与状态'};
const existingGroups:Record<string,keyof typeof CHART_GROUPS> = {
  area:'trend', waveform:'trend', bars:'compare', gauge:'metric','kpi-grid':'metric','radar-map':'share',
};
export const chartGroup = (variant:string) => getAnalytics(variant)?.group ?? existingGroups[variant];

