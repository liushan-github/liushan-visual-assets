import type { DecorationConfig } from '../../types';

export const ORNAMENT_GROUPS = {
  core: '徽章与核心',
  signal: '标记与铭牌',
  line: '光带与分割',
};
export type OrnamentGroup = keyof typeof ORNAMENT_GROUPS;

interface Spec {
  variant: string;
  name: string;
  group: OrnamentGroup;
  description: string;
  tags: string[];
  config: Pick<DecorationConfig,'primaryColor'|'secondaryColor'|'text'|'subtext'|'count'>;
}
function design<V extends string>(variant: V, group: OrnamentGroup, name: string, description: string,
  tags: string[], primaryColor: string, secondaryColor: string, count: number, text='', subtext=''): Spec & {variant:V} {
  return { variant, group, name, description, tags, config:{primaryColor,secondaryColor,count,text,subtext} };
}

// Ordered in rows of three for the gallery. Old variant IDs stay valid.
export const NEON_ORNAMENTS = [
  design('art-warp','line','跃迁星舰','星舰沿蓝色跃迁轨迹穿过星门，两翼推进器喷射离子束。',['深空跃迁','引擎','星际','飞船'],'#66F5FF','#2464FF',24),
  design('art-quantum','signal','紫晶列阵铭牌','错落的紫晶簇从晶格台面生长，金属切角与光带勾勒双行标签。',['量子晶格','宝石','光学'],'#EEADFF','#763CFF',16,'量子计算','QUANTUM LAB'),
  design('art-biosphere','signal','绿芯生境铭牌','双叶包围水晶露珠，叶脉与圆弧一起托起生态指标。',['万物共生','绿色','叶子','环保'],'#A8FF91','#00BA91',15,'生态监测','ECO SYSTEM'),
  design('art-fusion','core','熔核反应堆','机械瓣片、同心线圈和交错的等离子弧围绕高温芯体旋转。',['聚变熔芯','机械','能源','动力'],'#FFE493','#FF6329',24),
  design('art-abyss','line','鲸跃星海','发光座头鲸跃过波浪，身侧的点纹呼应水面与星群。',['深海潜航','鲸鱼','海洋','水波'],'#75FFEE','#1477FC',22),
  design('art-velocity','line','赤焰流线赛车','流线跑车加速驶过格纹旗，车轮轮辐与尾灯光束产生速度感。',['极速赛道','跑车','汽车','赛事'],'#FFA6BB','#FF174D',20),
  design('art-astrolabe','core','鎏金浑天仪','金色经纬环在星图上交叠，恒星与行星环绕日心旋转。',['黄金星盘','天文','星座','行星'],'#FFE8AD','#C78940',24),
  design('art-twin','signal','孪生城域铭牌','玻璃塔楼和银蓝色模块沿等距地台排列，横向面板用来标记园区与楼栋。',['数字孪生','城市','建筑','楼宇'],'#D4EEFF','#5093F7',10,'城市中枢','CITY NODE'),
] as const;

export const SHOWCASE_ORNAMENTS = [
  design('art-tempest','core','雷霆翼章','钛蓝多层翼刃拥住闪电晶芯，周围有放电弧和精密校准环。',['磁暴雷霆','雷电','徽章','机翼'],'#91F6FF','#6741FF',24),
  design('art-loong','signal','游龙衔珠铭牌','双角金龙在流云间昂首追珠，朱红漆面嵌入描金回纹与花钉。',['赤金龙脉','东方龙','中国风','云纹'],'#FFE394','#ED3929',16,'龙城文旅','DRAGON CITY'),
  design('art-glacier','line','冰海极昼','雪峰、冰崖和碎浮冰映入极地海面，细小光点沿极光帷幕跃动。',['极地冰川','山脉','雪山','倒影'],'#F2FDFF','#239DF9',24),
  design('art-synth','line','暮色电音城','条带落日照亮棕榈树剪影和霓虹楼群，透视网格延伸到城市天际线。',['霓虹音浪','日落','蒸汽波','棕榈'],'#FF77D9','#8040FF',24),
  design('art-hivecore','core','钛金侦察蜂','机械蜂展开两对透光翼，背甲刻有蜂巢纹，金属腹节与晶眼同步闪烁。',['钛金蜂巢','蜜蜂','昆虫','机甲'],'#FFE955','#E48911',15),
  design('art-emerald','signal','翠星观测铭牌','双环气态行星悬浮在透明星图上，明暗条带、卫星与飞行轨迹交叠。',['翡翠星环','行星','卫星','天文'],'#84FFC4','#00AD91',22,'空间观测','DEEP ORBIT'),
] as const;

export const ORNAMENTS = [
  ...SHOWCASE_ORNAMENTS,
  ...NEON_ORNAMENTS,
  design('aegis-crest','core','蓝晶翼盾','双翼展开，棱面水晶盾牌内嵌白金勾标。可用于安全监测和可信认证。',['防护','认证','盾牌','安全'],'#67F2FF','#225BFF',14),
  design('cloud-pavilion','line','云海金阙','层叠飞檐与金色日轮呼应，云纹环绕远山，适合作为文旅或城市大屏的分隔。',['国风','建筑','山水','金色'],'#FFE8A6','#F18B35',16),
  design('relay-satellite','signal','星链中继牌','立体卫星展开两翼电池板，地面站铭牌与环轨连接，用于通信和测控状态。',['航天','卫星','通信','链路'],'#C6B6FF','#695AFF',12,'星地链路','RELAY · 07'),
  design('jade-hourglass','core','翡翠沙漏','流沙穿过翡翠玻璃，抛光金属支架和分层椭圆底座衬托粒子。适合时序与等待状态。',['时间','倒计时','流沙','玻璃'],'#98FFDE','#00B7A0',19),
  design('helix-strand','line','双螺旋光链','两组带有高光的球体前后交织，由半透明连杆连接。适合科研大屏的章节分隔。',['基因','DNA','分子','科研'],'#61F2FC','#AC68FF',34),
  design('alarm-beacon','signal','警示灯铭牌','透明红色灯罩内旋转扫光，斜纹安全标识衬托事件名称。适合运维和告警。',['报警','故障','应急','事件'],'#FFBA7A','#FF304E',16,'异常预警','LEVEL  02'),
  design('orbit-beacon','core','悬浮能量晶体','双锥晶体悬浮在分层投影台上，环轨光点围绕晶体公转。适合孪生地图和空间节点。',['轨道信标装饰','底座','全息','钻石'],'#5EEDFF','#3157FF',18),
  design('aurora-ribbon','line','极光丝带','多层纤维曲线形成有纵深的波浪光带，适合页眉底纹和分区衔接。',['曲线','波浪','流体'],'#72F5FF','#9660FF',26),
  design('prism-tag','signal','琉璃数据栈','用悬浮的通透晶片和玻璃铭牌标识数据接入点。',['立方体','悬浮标签','节点'],'#61FFCF','#009FBD',14,'数据中枢','DATA HUB'),
  design('laurel-crest','core','鎏金月桂勋章','金色冠冕与两侧月桂衬托名次，可用于排行榜或荣誉展示。',['徽章','排名','金牌'],'#FFE79F','#F28F22',16,'01','TOP RANK'),
  design('pulse-divider','line','冰锋棱镜分割线','以多面棱镜作为对称轴，金属刻度和细光束分隔两组内容。',['脉冲刻度分割线','飞翼','装饰线'],'#72E6FF','#2571FF',20),
  design('corner-hud','signal','全息定位浮标','立体定位针和引线连接地图点位与地名，适合实景标注。',['全息角标坐标','地图','气泡'],'#70EDFF','#286BFF',12,'滨江新区','31.23°N   121.47°E'),
  design('hex-badge','core','紫晶六角徽章','多层折射的六边形晶面围合等级数字，适合突出等级、评分与状态。',['六角徽章光环','六边形','等级'],'#DEB6FF','#7351FD',18,'S','LEVEL'),
  design('mountain-ridge','line','数字地形曲面','以透视网格勾勒起伏的山脊，用波峰上的细光柱标记采集点。',['山脉','线框','地貌','点阵'],'#67FFDC','#0985EE',24),
  design('data-ticker','signal','电能刻度铭牌','闪电图腾搭配斜切刻度槽，可用于能耗、峰值和告警提示。',['遥测数据刻度带','金属','能源'],'#FFDF80','#FF6C28',22,'峰值负荷','86.4  MW'),
  design('radar-ring','core','星环精密表盘','多圈电弧、机械刻度与仪表指针围绕核心读数，适合关键指标。',['轨道 KPI 光环','转盘','雷达'],'#6CF7FF','#176CFC',24,'98.6%','在线率'),
  design('flow-conduit','line','光纤传输通路','多条光纤交错分合，光点沿路径定向穿梭，可以反向播放。',['数据流电路导管','拓扑连线','数据流'],'#53FFD4','#0889D9',16),
  design('vector-flag','signal','竞速序号旗','层叠的红色尾翼、方格旗纹理和切角数字牌，适用于工位、车道和队列编号。',['竞速','编号','旗帜'],'#FF858D','#E71446',12,'03','赛道编号'),
  design('sky-dome','core','环轨数字地球','点阵陆地、经纬网和卫星弧线叠出立体地球，适合作为区域分布图的中心。',['经纬','星球','全球'],'#79F4FF','#1E65EE',18),
  design('equalizer','line','熔金频谱','渐变柱列与镜面倒影组成节奏光带，可调整柱数和律动速度。',['遥测频谱矩阵','音频','音波'],'#FFE887','#FF633B',38),
  design('title-wing','signal','天穹折翼','双侧蓝银翼片与中心发光宝石衬托分区标题，可替换主副标题。',['翼展标题装饰','双翼','标题条'],'#91E5FF','#4A7EFF',14,'全域感知','GLOBAL SENSING'),
] as const;
export type OrnamentVariant = typeof ORNAMENTS[number]['variant'];
const byId = new Map<string,typeof ORNAMENTS[number]>(ORNAMENTS.map(item=>[item.variant,item]));
export const ornamentSpec = (variant:string) => byId.get(variant);

// Use the same label slots in a live scene and in its generated example.
export function sceneDecorationLabels(variant:string, badge:string, moduleNumber:number) {
  const spec=ornamentSpec(variant);
  if (variant==='vector-flag') return {text:String(moduleNumber).padStart(2,'0'),subtext:badge};
  return {text:spec?.config.text==='' ? '' : badge,subtext:''};
}

export function ornamentBox(variant:OrnamentVariant) {
  const family = byId.get(variant)!.group;
  if (family === 'core') return {width:240,height:240};
  if (family === 'line' || variant === 'title-wing') return {width:600,height:160};
  return {width:480,height:180};
}
