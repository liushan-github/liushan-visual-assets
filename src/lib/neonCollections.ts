// One record per coordinated family. IDs remain short, stable API values.
export const NEON_CHARTS = [
  {
    family:'warp', collection:'深空跃迁', primaryColor:'#66F5FF', secondaryColor:'#2464FF',
    variant:'holo-pie', name:'全息悬浮环图', title:'供能构成', group:'share', tags:['立体','饼图','圆环','占比'],
    metricValue:'2,000',metricUnit:'MWh',trend:'+8.4%', labels:'推进,维生,通信,储备',series:'830,550,370,250',
    description:'悬浮的立体圆环按数值分配角度。指向扇区或图例查看数值，各项合计自动更新。'
  },
  {
    family:'quantum',collection:'量子晶格',primaryColor:'#EEADFF',secondaryColor:'#763CFF',
    variant:'bubble-field',name:'晶球散点图', title:'节点分布', group:'compare', tags:['气泡','气泡图','散点图','三维数据'],
    metricValue:'580',metricUnit:'节点',trend:'',labels:'一区,二区,三区,四区,五区,六区,七区,八区,九区,十区,十一区,十二区',
    series:'8,18,24,33,45,57,65,70,75,86,92,97',comparison:'26,55,18,68,39,79,28,58,16,76,37,57',
    weights:'18,64,38,88,55,77,20,95,42,36,31,16',captions:'时延 ms,负荷 %,节点数',
    description:'横纵坐标由两组等长的数值确定，球体面积编码第三组数据。移动指针可查看各组的三项数值。'
  },
  {
    family:'biosphere',collection:'万物共生',primaryColor:'#A8FF91',secondaryColor:'#00BA91',
    variant:'twin-columns', name:'双生圆柱图', title:'分区碳汇', group:'compare',tags:['柱状图','分组','对比','立体'],
    metricValue:'368',metricUnit:'吨',trend:'',labels:'湿地,林地,农田,绿廊,湖区,山地',
    series:'45,82,53,66,32,90',comparison:'29,58,71,39,41,72', captions:'本期,上期',
    description:'成对的透明光柱按同一零刻度比较两期数据。顶部读数汇总第一组，指向柱体可核对两组读数。'
  },
  {
    family:'fusion',collection:'聚变熔芯',primaryColor:'#FFE493',secondaryColor:'#FF6329',
    variant:'power-dial', name:'涡轮指针仪表', title:'输出功率', group:'metric', tags:['仪表盘','指针','刻度','功率'],
    metricValue:'78.4',metricUnit:'%',trend:'+3.8%',labels:'功率负载',series:'',
    description:'扇形金属标尺和精密指针同步显示额定负载百分比。输入 0 到 100 的读数。'
  },
  {
    family:'abyss',collection:'深海潜航',primaryColor:'#75FFEE',secondaryColor:'#1477FC',
    variant:'strata-wave', name:'潮汐堆叠面积图', title:'海域波幅', group:'trend',tags:['面积图','趋势','堆叠','潮汐'],
    metricValue:'7.1',metricUnit:'米',trend:'',series:'1.8,3.7,1.9,2.6,3.2,1.9,3.8,2.7,1.3,2.8,3.5,2.6',
    comparison:'1.2,2.1,2.7,1.3,2,2.7,3.3,1.5,2.4,2,2.9,1.8',captions:'涌浪,风浪',
    labels:'00时,02时,04时,06时,08时,10时,12时,14时,16时,18时,20时,22时',
    description:'以两层曲面展示各时段的组成，顶部读数为两项之和的峰值。移动指针可查看同一时刻的分量。'
  },
  {
    family:'velocity',collection:'极速赛道',primaryColor:'#FFA6BB',secondaryColor:'#FF174D',
    variant:'pace-lanes', name:'竞速分道排行', title:'车队进度', group:'compare',tags:['排行','进度条','竞速','完成率'],
    metricValue:'75.8',metricUnit:'%',trend:'平均进度',series:'84,96,74,58,67',labels:'火翼,赤焰,银梭,飞驰,流星',
    description:'把 0 到 100 的百分比从高到低排序，尖端游标指示每条赛道的真实进度，顶部显示平均值。'
  },
  {
    family:'astrolabe',collection:'黄金星盘',primaryColor:'#FFE8AD',secondaryColor:'#C78940',
    variant:'polar-clock',name:'星盘极坐标柱图',title:'时段分布',group:'trend',tags:['极坐标','小时','环形柱状','日内分布'],
    metricValue:'1,256',metricUnit:'次',trend:'全天',
    labels:'00时,01时,02时,03时,04时,05时,06时,07时,08时,09时,10时,11时,12时,13时,14时,15时,16时,17时,18时,19时,20时,21时,22时,23时',
    series:'22,15,9,6,18,25,34,56,82,96,77,60,49,56,68,62,78,106,91,76,59,47,38,26',
    description:'以顺时针极坐标绘制等间隔时段。柱长表示数值，侧边列出峰值、低值和平均值。'
  },
  {
    family:'twin',collection:'数字孪生',primaryColor:'#D4EEFF',secondaryColor:'#5093F7',
    variant:'voxel-matrix',name:'立方存量矩阵',title:'机柜占用',group:'metric',tags:['点阵','机房','容量','机柜','占用率'],
    metricValue:'71',metricUnit:'%',trend:'平均占用',labels:'机房 A,机房 B,机房 C,机房 D,机房 E',series:'84,55,92,47,77',
    description:'每行用 20 个发光立方单元表示容量，单格对应 5%，未满一格时按比例点亮。顶部为各组平均占用。'
  },
] as const;

export const NEON_COLLECTIONS=NEON_CHARTS.map(({family,collection,primaryColor,secondaryColor,variant})=>({
  id:family, name:collection, primaryColor, secondaryColor,
  header:family, section:'section-'+family, art:'art-'+family, frame:'neon-'+family, chart:variant,
  items:['header-'+family,'deco-section-'+family,'deco-art-'+family,'frame-neon-'+family,'chart-'+variant],
}));
