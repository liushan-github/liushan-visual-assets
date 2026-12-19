import { NEON_COLLECTIONS } from './neonCollections';

export const SHOWCASE_CHARTS = [
  {
    family:'tempest', collection:'磁暴雷霆', empty:'power-off', primaryColor:'#91F6FF', secondaryColor:'#6741FF',
    variant:'range-beam', name:'电弧区间图', title:'电压波动', group:'trend', tags:['区间柱','范围图','电压','上下限','峰谷'],
    metricValue:'242',metricUnit:'V',trend:'',captions:'最高,最低',labels:'00时,02时,04时,06时,08时,10时,12时,14时,16时,18时,20时,22时',
    series:'217,225,231,226,219,235,242,225,232,226,239,230',comparison:'206,208,215,207,201,213,221,202,214,218,222,206',
    description:'光柱连接同一时段的最低值和最高值，虚线串联上下界，顶部读数为全时段峰值。'
  },
  {
    family:'loong',collection:'赤金龙脉', empty:'access-denied',primaryColor:'#FFE394',secondaryColor:'#ED3929',
    variant:'jade-fan', name:'鎏金折扇占比图', title:'文化客流', group:'share', tags:['扇形','饼图','占比','折扇','国风'],
    metricValue:'12,800',metricUnit:'人次',trend:'今日客流',labels:'古城,园林,博物馆,剧场,集市',series:'4160,3264,2432,1856,1088',
    description:'以展开的折扇展示各组占比，扇面张角与读数成正比。选择扇面或右侧图例查看客流量。'
  },
  {
    family:'glacier',collection:'极地冰川',empty:'no-files',primaryColor:'#F2FDFF',secondaryColor:'#239DF9',
    variant:'ridge-lines', name:'冰峰山脊图', title:'冰层剖面', group:'trend',tags:['剖面图','山峦','山脊图','多序列','等距'],
    metricValue:'128',metricUnit:'m',trend:'最厚冰层',labels:'北坡,冰原,南坡',captions:'01,02,03,04,05,06,07,08,09,10,11,12,13',
    series:'15,34,61,40,94,128,70,77,35,51,69,31,17; 8,15,47,79,47,40,85,120,64,84,50,22,9; 3,42,82,55,20,45,41,68,35,55,87,38,9',
    description:'多排山脊沿深度方向依次错开，同一高度刻度比较多条测线。顶部显示所有测点的最大值。'
  },
  {
    family:'synth',collection:'霓虹音浪',empty:'no-media',primaryColor:'#FF77D9',secondaryColor:'#8040FF',
    variant:'stereo-pulse',name:'双声道脉冲图', title:'声道振幅', group:'compare',tags:['声波','脉冲','波形图','振幅','音频'],
    metricValue:'98',metricUnit:'%',trend:'',labels:Array.from({length:36},(_,i)=>('0'+i).slice(-2)+'s').join(','),captions:'左声道,右声道',
    series:'8,13,18,30,50,87,48,63,38,33,17,35,60,45,70,98,80,37,21,40,20,16,31,65,76,46,80,90,65,48,58,43,26,16,22,9',
    comparison:'10,18,25,42,35,66,85,40,48,14,22,12,36,61,70,39,77,65,32,18,14,28,46,81,56,31,18,38,55,78,50,30,32,18,11,8',
    description:'共享零线的两组振幅向上下伸展，光点标记峰值。支持 0 到 100 的百分比，顶部读数取双声道峰值。'
  },
  {
    family:'hivecore',collection:'钛金蜂巢',empty:'maintenance',primaryColor:'#FFE955',secondaryColor:'#E48911',
    variant:'hex-load',name:'蜂巢负载热图',title:'单元负载',group:'metric',tags:['六边形','蜂巢','热力分布','负载率'],
    metricValue:'62',metricUnit:'%',trend:'平均负载',labels:Array.from({length:23},(_,i)=>'单元 '+String(i+1).padStart(2,'0')).join(','),
    series:'36,65,84,52,34,64,46,42,79,95,64,70,89,62,90,61,39,71,51,88,47,68,29',
    description:'每个蜂房对应一个单元，明暗和刻度显示 0 到 100 的负载率。顶部显示均值，指向单元查看编号与负载。'
  },
  {
    family:'emerald',collection:'翡翠星环',empty:'no-favorites',primaryColor:'#84FFC4',secondaryColor:'#00AD91',
    variant:'orbit-rank',name:'行星轨道排行',title:'轨道里程',group:'compare',tags:['轨迹','星球','里程','排行','环状条形图'],
    metricValue:'36,000',metricUnit:'km',trend:'总里程',series:'5260,9820,8730,7410,4780',labels:'天枢,天玑,天璇,天权,玉衡',
    description:'各轨道按里程降序向内排列，亮弧角度按榜首归一化。选择亮弧或榜单即可核对各自里程。'
  },
] as const;

export const SHOWCASE_COLLECTIONS = SHOWCASE_CHARTS.map(({family,collection,primaryColor,secondaryColor,variant,empty})=>{
  const section = ('section-'+family) as `section-${typeof family}`;
  const art = ('art-'+family) as `art-${typeof family}`;
  const frame = ('prism-'+family) as `prism-${typeof family}`;
  const loading = ('ring-load-'+family) as `ring-load-${typeof family}`;
  return {
    id:family, name:collection, primaryColor, secondaryColor,
    header:family, section, art, frame, chart:variant, empty, loading,
    items:['header-'+family,'deco-'+section,'deco-'+art,'frame-'+frame,'chart-'+variant,'empty-'+empty,'load-'+loading],
  };
});

export const DESIGN_COLLECTIONS = [...SHOWCASE_COLLECTIONS, ...NEON_COLLECTIONS];
export type DesignCollection = typeof DESIGN_COLLECTIONS[number];
