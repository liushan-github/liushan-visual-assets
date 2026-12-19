import type { CSSProperties, ReactNode } from 'react';
import type { HeaderFrameConfig } from '../types';
import { dur } from '../utils/color';

function scene<V extends string>(
  variant: V, name: string, tags: string[], description: string,
  title: string, subtitle: string, primaryColor: string, secondaryColor: string, backgroundColor: string,
) {
  const config: Partial<HeaderFrameConfig> = {
    primaryColor, secondaryColor, backgroundColor, title, subtitle, height: 104, titleSize: 28,
    leftText: '', rightText: '', showStatus: false, showTime: false,
  };
  return { variant, name, tags, description, config };
}

export const NEON_HEADERS = [
  scene('warp','曲速星舰',['深空跃迁','飞船','航天','机械翼'],
    '银蓝舰体从两侧的跃迁光轨中驶来，驾驶舱、折翼和喷流沿中轴交汇。',
    '深空探索指挥中心','DEEP SPACE COMMAND','#66F5FF','#2464FF','#031638'),
  scene('quantum','幻彩晶簇',['量子晶格','晶体','紫晶','光学'],
    '通透晶簇以多层折面反射星光，漂浮碎晶与晶格连线环绕两端。',
    '量子计算调度平台','QUANTUM COMPUTING','#EEADFF','#763CFF','#190C38'),
  scene('biosphere','生命之树',['万物共生','数字森林','树叶','生态'],
    '枝脉从数字土壤中生长，层叠叶片与绿色光点共同构成生态监测标题。',
    '智慧林业监测中心','FOREST INTELLIGENCE','#A8FF91','#00BA91','#022820'),
  scene('fusion','烈焰聚变',['聚变熔芯','反应堆','能源','机甲'],
    '橙金色等离子团在多层磁环中旋转，两侧由金属导管与机械锁扣连接。',
    '聚变能源控制中心','FUSION OPERATIONS','#FFE493','#FF6329','#30140F'),
  scene('abyss','鲸跃深蓝',['深海潜航','鲸鱼','海洋','水波'],
    '蓝鲸穿过声呐弧线与层叠海流，腹部褶纹与星点斑纹随光线显现。',
    '海洋生态观测平台','OCEAN OBSERVATORY','#75FFEE','#1477FC','#031933'),
  scene('velocity','霓虹超跑',['极速赛道','赛车','竞速','车联网'],
    '竞速跑车以低矮流线、旋转轮毂和尾灯光带呈现速度，方格旗纹在上方飘扬。',
    '车联网运行指挥台','MOBILITY CONTROL','#FFA6BB','#FF174D','#2D091C'),
  scene('astrolabe','星轨天仪',['黄金星盘','天文','浑天仪','星座'],
    '鎏金子午圈、太阳指针和宝石星体环绕天球，星座连线延伸到标题下缘。',
    '天文观测数据中心','CELESTIAL ATLAS','#FFE8AD','#C78940','#231730'),
  scene('twin','云上城芯',['数字孪生','智慧城市','建筑','立体园区'],
    '层叠的虚拟楼群立在等距网格上，空中连廊和数据光束穿梭在建筑之间。',
    '城市数字孪生平台','DIGITAL TWIN CITY','#D4EEFF','#5093F7','#071935'),
] as const;

type Variant = typeof NEON_HEADERS[number]['variant'];
interface NeonProps {
  variant: Variant;
  config: HeaderFrameConfig;
  id: string;
  w: number;
  l: number;
  c: number;
  sw: number;
  glow: number;
  url: (key: string) => string;
  flow: (path: string, length?: number, seconds?: number, delay?: number) => ReactNode;
  star: (x: number, y: number, radius: number) => ReactNode;
  glowLine: (x: number, y: number, radius: number) => ReactNode;
}
const repeat = (n: number, render: (i: number)=>ReactNode) =>
  Array.from({length:n},(_,i)=><g key={i}>{render(i)}</g>);

export function NeonHeader({variant, config, id, w, l, c, sw, glow, url, flow, star, glowLine}:NeonProps) {
  const {primaryColor:p, secondaryColor:s, backgroundColor:b, animated, animationSpeed} = config;
  const white='#F6FCFF', dark='#030B1D', hair=sw*.48;
  const spin=(period:number):CSSProperties=>animated ? {
    animation:`dv-spin-${period>0?'cw':'ccw'} ${dur(Math.abs(period),animationSpeed)} linear infinite`,
    transformOrigin:'0px 0px',
  } : {};
  const blink=(period:number,offset=0):CSSProperties=>animated ? {
    animation:`dv-pulse-soft ${dur(period,animationSpeed)} ease-in-out ${dur(-offset,animationSpeed)} infinite`,
  } : {};

  // Each half uses 360 horizontal units. Keep round objects round, including
  // at wide dashboard ratios, and compress the illustration on small screens.
  const stretch=l/360;
  const compact=Math.min(1,Math.sqrt(stretch/.78));
  const anchor=(x:number,y:number,space:number,scale=1)=>{
    const k=scale*Math.min(1,l/space);
    return `translate(${x} ${y}) scale(${k/stretch} ${k/compact})`;
  };
  const beam=(d:string, speed=4.5, delay=0)=><>
    <path d={d} stroke={s} strokeWidth={sw*4} opacity={glow*.37}/>
    <path d={d} stroke={p} strokeWidth={sw}/>
    {flow(d,54,speed,delay)}
  </>;
  const dust=(n:number)=>repeat(n,i=>
    <circle cx={((i+23)*179)%349} cy={5+(33*i*i+13*i)%69} r={i%5===0?1.12:.57}
      opacity={.23+i*7%12*.052} fill={i%3?s:white}/>);
  const aura=(x:number,y:number,rx:number,ry:number)=>
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={url('pool')} opacity={glow*.69}/>;
  const jewel=(x:number,y:number,r:number)=><g transform={`translate(${x} ${y}) scale(${r})`}>
    <path d="M-1 0 0 -1 1 0 0 1Z" fill={s}/>
    <path d="M-1 0 0 -1 1 0 0 -.22Z" fill={white}/>
    <path d="M0 -.22 1 0 0 1Z" fill={p}/>
  </g>;

  function warp() {
    return <>
      {dust(22)}
      {repeat(12,i=><path d={`M0 ${9+i*7.4}L${69+(i*41)%151} ${33+i*3.6}`}
        stroke={i%3?s:p} strokeWidth={i%4===1?1.7:.65} opacity={.22+(i%4)*.09}/>)}
      <path d="M0 72H231L329 31H360L327 65 239 87H0Z" fill={url('mist')} opacity=".41"/>
      {beam('M0 83H177L281 68 318 78H360',2.6)}
      <path d="M0 89H169L222 82M0 75H93" stroke={s} strokeWidth={sw}/>
      <path d="M239 84 284 75 300 78 267 84Z" fill={url('chrome')}/>
      {repeat(9,i=><path transform={`translate(${279+i*8} 87)`} d="M0 0l6 -5h5l-6 5Z" fill={p} opacity={.26+i*.075}/>)}
      <path d="M0 28L140 39V55L0 48ZM0 61L135 54V69L0 73Z" fill={url('exhaust')}/>
      {aura(118,54,129,31)}
      {beam('M0 36L145 46',1.45)}
      {beam('M0 68L136 61',1.3,.48)}
      <g transform={anchor(218,49,281)}>
        <path d="M-65 -5 -91 -39 -60 -36 29 -9 60 8Z" fill={url('plate')} stroke={p} strokeWidth={hair}/>
        <path d="M-82 -34 -65 -32 9 -11 -64 -18Z" fill={s}/>
        <path d="M-62 -21 -74 -31 -50 -25 -39 -15Z" fill={dark}/>
        <path d="M-108 5 -119 -18 -47 -8 -39 6 -85 18Z" fill={url('chrome')} stroke={white} strokeWidth={hair}/>
        <path d="M-116 -11 -94 -9 -78 9 -98 12Z" fill={b}/>
        {repeat(3,i=><path key={i} d={`M${-115+4*i} -6l5 13`} stroke={p} strokeWidth="2"/>)}
        <path d="M-90 -5 -49 -13 -34 -29 -12 -30 8 -15 49 -11 117 6 48 16 -74 19 -95 12Z" fill={url('chrome')} stroke={p} strokeWidth={hair}/>
        <path d="M-45 -13 -32 -25 -17 -26 0 -15Z" fill={b}/>
        <path d="M-83 -4 -38 -11 17 -12 75 1 -46 3Z" fill={url('plate')}/>
        <path d="M-5 -10C13 -29 44 -22 69 -6L99 1 46 1Z" fill={url('canopy')} stroke={p} strokeWidth={hair}/>
        <path d="M6 -13Q20 -26 44 -16L28 -17Z" fill={white}/>
        <path d="M-74 9 46 3 115 6 54 13 -72 17Z" fill={b}/>
        <path d="M-15 9 55 5 118 6 53 8Z" fill={p}/>
        <path d="M-89 9 -117 32 -60 32 10 11 50 9 -29 1Z" fill={url('plate')} stroke={p} strokeWidth={hair}/>
        <path d="M-107 28 -54 10 20 8 -64 27Z" fill={s}/>
        <path d="M-89 23 -57 12 -10 10 -61 18Z" fill={dark}/>
        <path d="M-119 32 -72 29 13 10 -67 36Z" fill={url('chrome')}/>
        <path d="M-100 10 -45 1 -11 6 -46 15 -101 19Z" fill={url('chrome')}/>
        <path d="M-99 12 -46 5 -17 6 -68 11Z" fill={p}/>
        {repeat(5,i=><path d={`M${-61+i*6} ${8-i*.57}l-4 5`} stroke={dark} strokeWidth="2"/>)}
        <g style={blink(1.6)}>{star(-103,14,5.8)}{star(-111,-5,4.6)}</g>
        {star(109,6,3.4)}
      </g>
    </>;
  }

  function quantum() {
    const shard=(x:number,y:number,size:number,rot:number)=>(
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${size})`}>
        <path d="M0 -77 18 -54 15 -7 0 1 -17 -5 -20 -51Z" fill={url('crystal')} stroke={p} strokeWidth={hair}/>
        <path d="M0 -77 -20 -51 -6 -41 8 -54Z" fill={p}/>
        <path d="M0 -77 -20 -51 -8 -53Z" fill={white}/>
        <path d="M0 -77 8 -54 18 -54Z" fill={s} opacity=".8"/>
        <path d="M8 -54 -6 -41 -3 -15 6 -4Z" fill={url('plate')}/>
        <path d="M8 -54 18 -54 15 -7 6 -4Z" fill={url('mist')} stroke={p} strokeWidth=".5"/>
        <path d="M-20 -51 -6 -41 -3 -15 -17 -5Z" fill={s} opacity=".7"/>
        <path d="M-15 -15 15 -45 -12 -7Z" fill={p} opacity=".48"/>
        <path d="M-17 -5 -3 -15 6 -4 15 -7 0 1Z" fill={b}/>
        <path d="M-3 -15 -6 -41 8 -54 18 -54M-20 -51 -6 -41" stroke={white} strokeWidth={hair}/>
      </g>
    );
    return <>
      {aura(201,51,146,46)}
      <path d="M0 52 36 29 91 52 137 13 192 43 279 20 359 75M0 16 36 29 42 68 91 52 103 80 137 13 227 79 279 20 339 21 319 48 349 82" stroke={p} opacity=".44" strokeWidth={hair}/>
      {dust(24)}
      {[[36,29],[91,52],[137,13],[279,20],[339,21],[42,68]].map(([x,y],i)=>
        <g key={i} style={blink(2+i*.37,i)}>{jewel(x,y,i%2?3:5)}</g>)}
      <path d="M0 76 147 63 282 70 360 79 168 95Z" fill={url('mist')} opacity=".73"/>
      <ellipse cx="193" cy="80" rx="140" ry="12" fill={b} stroke={s} strokeWidth={hair}/>
      <ellipse cx="193" cy="80" rx="106" ry="8" stroke={p} strokeWidth={sw} strokeDasharray="3 3"/>
      {beam('M0 82Q172 98 360 78')}
      <g transform={anchor(187,81,232)}>
        {shard(-19,-6,.82,-56)}{shard(11,-6,.88,51)}{shard(-7,0,.94,-22)}
        {shard(8,-1,1,12)}{shard(19,3,.65,44)}{shard(-20,3,.5,-62)}
        {shard(-4,4,.5,-10)}
        {star(10,-54,6)}{star(-42,-18,4.4)}
      </g>
      <path d="M58 71Q115 106 297 39" stroke={p} strokeWidth={hair}/>
      {flow('M58 71Q115 106 297 39',44,3.2)}
      {glowLine(176,85,134)}
    </>;
  }

  function biosphere() {
    // A canopy is assembled leaf by leaf. A single spiral angle keeps the
    // leaves separated and each rib joins the trunk or one of its branches.
    const leaf=(x:number,y:number,angle:number,size:number)=>(
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
        <path d="M0 0Q-14 -11 0 -27Q13 -11 0 0Z" fill={url('leaf')} stroke={p} strokeWidth=".52"/>
        <path d="M0 0Q-14 -11 0 -27Q-4 -10 0 0Z" fill={p} opacity=".72"/>
        <path d="M0 1Q-4 -11 0 -26M-1 -7l4 -7M-2 -12l-4 -5" stroke={white} opacity=".81" strokeWidth=".67"/>
      </g>
    );
    return <>
      {dust(26)}
      {aura(183,45,132,47)}
      {repeat(15,i=>{
        const x=9+i*23,y=21+i*41%36;
        return <g opacity={.25+.2*(i%3)}>
          <path d={`M${x} 79V${y}m-7 49V${y+13}`} stroke={s} strokeDasharray="2 3"/>
          <circle cx={x} cy={y} r={i%3?1.5:2.5} fill={p} style={blink(3+i*.18,i)}/>
        </g>;
      })}
      <path d="M0 46 Q57 36 128 62T296 64Q335 60 360 78Q260 96 0 99Z" fill={url('horizon')}/>
      {repeat(7,i=><path d={`M0 ${53+i*6}C86 ${24+i*15} 122 ${103-i*4} 204 77S315 ${65+5*i} 360 78`}
        stroke={i<3?p:s} strokeWidth={hair} opacity={.78-.075*i}/>)}
      {beam('M0 72C87 91 103 60 182 73S297 91 360 78',4.8)}
      <g transform={anchor(180,82,215)}>
        <ellipse rx="98" ry="10" fill={url('pool')} opacity=".65"/>
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <path d="M-2 -1C18 -14 3 -27 40 -41Q51 -45 56 -60Q49 -48 38 -46C15 -40 17 -35 6 -32Q20 -44 12 -57C15 -41 8 -41 0 -30Z"
            fill={url('leaf')}/>
          {repeat(4,i=>{
            const x=13+i*14, y=-37-i*3+(i===3?9:0);
            return <>
              <path d={`M4 -24 Q${x/2} -36 ${x} ${y}q12 -1 17 -6`} stroke={p} strokeWidth={1.3}/>
              {leaf(x,y,6+i*16,.97-i*.065)}
              {leaf(x+2,y,112+i*3,.6+i*.04)}
              {leaf(x+2,y,-22+i*9,.67)}
            </>;
          })}
          <path d="M3 -22Q15 -32 23 -24" stroke={p} strokeWidth="1.1"/>
          {leaf(54,-27,80,.89)}{leaf(23,-24,141,.53)}
          <path d="M0 -2Q21 -14 53 -2T97 -2 M6 -3Q37 -2 57 3" stroke={p} fill="none" strokeWidth=".9"/>
        </g>)}
        <path d="M-19 0C24 -9 -26 -36 0 -56C-9 -32 28 -18 4 -3L19 0Q-1 3 -19 0" fill={url('leaf')}/>
        <path d="M-3 -1Q13 -10 1 -29T0 -56" stroke={white} strokeWidth="1.4"/>
        {leaf(-1,-47,-36,.95)}{leaf(0,-47,38,1.07)}{leaf(0,-52,0,.97)}
        {star(-33,-57,3)}{star(20,-40,4.1)}{star(0,-3,5)}
      </g>
    </>;
  }

  function fusion() {
    return <>
      <path d="M0 17H117L157 36H293L338 8H360V80H332L306 95H109L77 74H0Z" fill={url('chrome')}/>
      <path d="M0 20H117L158 39H305L338 16H350V75L303 91H112L77 71H0Z" fill={b}/>
      <path d="M0 24H90L113 37H215M0 69H98L123 82H360" stroke={p} strokeWidth={hair}/>
      {repeat(3,i=><g transform={`translate(0 ${32+i*14})`}>
        <path d="M0 0H327" stroke={url('edge')} strokeWidth="9"/>
        {beam('M0 -2H207',2.3,i*.7)}
      </g>)}
      {repeat(6,i=><g transform={`translate(${i*17+8} 19) skewX(24)`}>
        <path d="M0 0h11v55H0Z" fill={url('chrome')}/>
        <path d="M2 12h6v29H2Z" fill={dark}/>
        <path d="M3 14h4v18H3Z" fill={p} style={blink(1.9,i*.21)}/>
      </g>)}
      {repeat(5,i=><path transform={`translate(${258+i*15} 44)`} d="M0 0H7L-5 26H-12Z" fill={url('plate')} opacity={1-i*.09}/>)}
      <path d="M285 66 342 13H360M269 72 324 70 342 79H360" stroke={p} strokeWidth={hair}/>
      <g transform={anchor(199,50,132)}>
        <path d="M-71 -12 -53 -16 -31 -39H28L56 -17 72 -11V12L51 21 26 39H-28L-58 19 -71 15Z" fill={url('chrome')} stroke={p} strokeWidth={hair}/>
        <circle r="48" fill={dark} stroke={url('chrome')} strokeWidth="3"/>
        {repeat(12,i=><g transform={`rotate(${i*30})`}>
          <path d="M-11 -45H11L7 -36H-7Z" fill={url('chrome')} stroke={p} strokeWidth=".6"/>
          <circle cy="-41" r="2" fill={dark}/><circle cy="-41" r=".94" fill={p}/>
        </g>)}
        <circle r="34" fill={url('sun')} stroke={s} strokeWidth="2"/>
        <g style={spin(-17)}>
          <circle r="32" stroke={white} strokeWidth="3" strokeDasharray="10 3 3 4.106"/>
          <circle r="27" stroke={p} strokeWidth="3" strokeDasharray="1 2.14159"/>
        </g>
        <g style={spin(8)}>
          {repeat(7,i=><path transform={`rotate(${i*360/7})`}
            d="M0 -24Q20 -22 5 3L-6 -3Q10 -14 0 -24Z" fill={p} stroke={white} strokeWidth=".5"/>)}
        </g>
        <circle r="18" fill={url('glint')} style={blink(1.6)}/>
        <circle r="8.5" fill={white}/>
        {aura(0,0,68,36)}{star(0,0,8)}
      </g>
    </>;
  }

  function abyss() {
    return <>
      <path d="M0 8L140 88H220L66 8ZM143 10L223 80H258L203 10Z" fill={url('horizon')} opacity=".38"/>
      <g transform={anchor(213,59,174)}>
        {repeat(6,i=><circle r={14+11*i} stroke={i%3?p:s} opacity={.68-i*.09} strokeWidth={hair}
          strokeDasharray={i%2===0?'2 3':undefined}/>)}
        <g style={spin(15)}>
          <path d="M0 0L-28 -56A63 63 0 0 1 21 -59Z" fill={url('mist')} opacity=".42"/>
          <path d="M0 0L21 -59" stroke={p} strokeWidth={hair}/>
        </g>
      </g>
      {repeat(18,i=><circle cx={20+i*18} cy={14+i*17%53} r={i%4+.5}
        fill={url('planet')} stroke={p} strokeWidth=".42" opacity=".53" style={blink(2.3+i*.1,i*.4)}/>)}
      <path d="M0 64Q71 45 151 71T308 73L360 78Q292 93 0 95Z" fill={url('horizon')}/>
      {repeat(7,i=><path d={`M0 ${54+i*5}C87 ${108-i*9} 151 ${7+i*12} 230 ${56+i*4}S314 ${79-i*2} 360 78`}
        stroke={i%3?s:p} opacity={.62-i*.05} strokeWidth={hair}/>)}
      <g transform={anchor(177,42,293)}>
        <path d="M-80 -2Q-65 -24 -93 -34Q-99 -24 -93 -13Q-119 -22 -133 -6Q-99 -7 -91 4Z" fill={url('plate')} stroke={p} strokeWidth={hair}/>
        <path d="M-92 -5Q-77 7 -49 4Q-28 2 -10 -8Q-15 -18 -24 -22Q-4 -23 7 -15C48 -33 105 -36 119 -18C129 -7 111 8 83 13Q55 26 19 15C-19 6 -29 21 -61 17Q-94 12 -92 -5Z"
          fill={url('whale')} stroke={p} strokeWidth={hair}/>
        <path d="M-84 7Q-65 21 -24 11C33 -4 59 8 119 -13Q102 15 69 16Q42 23 18 14Q-6 8 -37 15Q-66 22 -84 7Z" fill={url('plate')}/>
        {repeat(5,i=><path d={`M${40+i*9} ${5-i}Q${61+i*8} ${25-i*2.3} ${95+i*4} ${4-i*2}`} stroke={s} strokeWidth=".85"/>)}
        <path d="M49 3Q80 2 119 -13M30 -20Q84 -35 107 -24" stroke={p} strokeWidth="1.3"/>
        <path d="M37 5Q26 35 -24 37Q4 25 8 6Q19 -4 37 5Z" fill={url('whale')} stroke={p} strokeWidth={hair}/>
        <path d="M25 14Q12 31 -15 34L-25 37Q4 24 8 7Z" fill={s} opacity=".84"/>
        <circle cx="66" cy="-6" r="3.5" fill={dark} stroke={p} strokeWidth="1"/>
        <circle cx="67" cy="-7" r="1.2" fill={white}/>
        {repeat(22,i=><circle cx={-32+i*4} cy={7-Math.sin(i*.07)*22-i*7%6} r={i%3===0?1.34:.69} fill={p} opacity=".68"/>)}
        {star(92,-28,3.6)}
      </g>
      {beam('M0 74 Q64 43 118 69T236 79 360 78',5.6)}
      {star(83,62,3.4)}
    </>;
  }

  function velocity() {
    return <>
      <path d="M0 33Q80 -2 199 21T355 50L302 57Q161 19 0 62Z" fill={url('race')} opacity=".64"/>
      {repeat(10,i=><path d={`M0 ${30+i*6}L${149+i*11} ${42+i*4}`} stroke={i%3?s:p}
        strokeWidth={i%3===0?1.21:2.3} opacity={.18+i*.052}/>)}
      <path d="M0 83Q227 93 360 68L320 88 0 98Z" fill={url('horizon')}/>
      <path d="M0 39L132 44V64L0 61Z" fill={url('exhaust')}/>
      {beam('M0 45L125 49',1.1)}
      {beam('M0 57L125 52',1.5,.6)}
      {beam('M0 83H311L330 78H360',2.8)}
      <g transform={anchor(188,49,311)}>
        <ellipse cy="30" rx="136" ry="7" fill={url('pool')} opacity={glow}/>
        <path d="M-109 8 -121 -16 -129 -18 -131 -23 -90 -21 -88 -17 -111 -16 -99 3Z" fill={url('plate')}/>
        <path d="M-113 -9 -69 -15C-28 -37 4 -37 53 -10L105 -2 128 12 135 21H94L76 24H-82L-121 15Z"
          fill={url('car')} stroke={p} strokeWidth={hair}/>
        <path d="M-67 -10C-28 -37 6 -32 47 -10Z" fill={url('canopy')} stroke={p} strokeWidth={hair}/>
        <path d="M-31 -27 -26 -28 -23 -9H-33ZM-1 -29 5 -28 37 -10H29Z" fill={dark}/>
        <path d="M-33 -26Q-11 -32 19 -19L-7 -24Z" fill={white}/>
        <path d="M-111 -8 -64 -15 -56 -10 -87 -6ZM-68 -8 51 -9 112 2 62 -3 -28 0Z" fill={p}/>
        <path d="M-100 5H-53L-29 11H10L-13 18H-45ZM-51 22L-11 20 64 4 55 17 31 23Z" fill={b}/>
        <path d="M-75 17H-43L29 13 -15 19Z" fill={p}/>
        <path d="M46 -10 76 -7 107 -1 118 6 91 2ZM-124 10 -94 9 -100 17 -122 15Z" fill={dark}/>
        <path d="M91 -1 113 2 121 8 107 4Z" fill={white}/>
        <path d="M108 15H125L134 19 96 21Z" fill={dark}/>
        <path d="M-39 -4h34L-12 3H-44Z" fill={dark}/>
        {repeat(4,i=><path transform={`translate(${-37+i*6} -3)`} d="M0 0h3L0 5h-3Z" fill={s}/>)}
        <path d="M-125 -5Q-116 4 -98 1L-106 -4Z" fill={p}/>
        <path d="M-125 19H-57L-27 22H50L55 25H-100ZM96 20H137V24H91Z" fill={url('chrome')}/>
        {[-79,77].map(x=><g key={x} transform={`translate(${x} 13)`}>
          <circle r="21" fill={dark} stroke={b} strokeWidth="1.7"/>
          <circle r="15" fill={b} stroke={url('chrome')} strokeWidth="2.4"/>
          <circle r="12" stroke={s} strokeWidth="1.2"/>
          <g style={spin(4.5)}>
            {repeat(7,i=><path transform={`rotate(${i*360/7})`} d="M-3 -2 -2 -12 1 -14 1 -6 4 -2Z" fill={url('plate')}/>)}
          </g>
          <circle r="4" fill={s} stroke={p} strokeWidth="1.1"/>
          <circle r="1.6" fill={white}/>
        </g>)}
        <path d="M-103 8A25 25 0 0 1 -55 7 M53 7A25 25 0 0 1 101 8" stroke={p} strokeWidth={hair}/>
        <g style={blink(1.7)}>{star(117,5,5)}{star(-114,-2,5)}</g>
      </g>
    </>;
  }

  function astrolabe() {
    const strings='M3 54L39 58 73 22 103 31 134 10 154 51 211 22 247 33 287 17 327 43 359 31';
    return <>
      {dust(42)}
      <path d={strings} stroke={p} strokeWidth={hair} opacity=".57"/>
      {flow(strings,35,6.3)}
      <path d="M7 24 53 11 73 22M39 58 97 71 103 31 154 51M247 33 277 71 327 43" stroke={s} opacity=".86" strokeWidth={hair}/>
      {[[39,58],[73,22],[103,31],[134,10],[247,33],[287,17],[327,43],[97,71],[277,71]].map(([x,y],i)=>
        <g key={i} style={blink(2.5+i*.25,i*.43)}>{star(x,y,i%3===1?4.2:2.6)}</g>)}
      <path d="M0 74Q182 105 360 78M58 86Q194 111 340 83" stroke={url('edge')} strokeWidth={sw}/>
      {beam('M0 77Q185 92 360 78',7)}
      <g transform={anchor(188,51,177)}>
        <ellipse rx="85" ry="26" fill={url('pool')} opacity={glow*.54}/>
        <path d="M-108 0H108M-63 -16H61M-64 16H64" stroke={s} strokeWidth={hair}/>
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <path d="M46 -9 Q89 -9 98 0 87 9 43 9L61 0Z" stroke={p} strokeWidth={hair}/>
          {jewel(99,0,5)}{jewel(78,0,3.4)}{jewel(57,16,2.3)}
          <circle cx="74" cy="-16" r="4" fill={url('planet')} stroke={p} strokeWidth=".6"/>
        </g>)}
        <g style={spin(44)}>
          <circle r="45.5" stroke={p} strokeDasharray="1.5 3.2647" strokeWidth="4"/>
          <circle r="43" fill={b} stroke={url('chrome')} strokeWidth="3"/>
          <circle r="39" stroke={s} strokeWidth={hair}/>
          {repeat(16,i=><g transform={`rotate(${i*22.5})`}>
            <path d="M-3 -42 -1 -47 1 -47 3 -42Z" fill={url('plate')}/>
            <path d="M0 -39V-34" stroke={p} strokeWidth={hair}/>
          </g>)}
        </g>
        <g style={spin(-27)}>
          {repeat(3,i=><ellipse transform={`rotate(${i*60+24})`} rx="14" ry="37" stroke={url('chrome')} strokeWidth="1.5"/>)}
          <circle r="30" stroke={p} strokeDasharray="1 3" strokeWidth="1.8"/>
          <circle cx="-29" r="4" fill={url('plate')}/>
          <circle cx="25" cy="14" r="3" fill={white}/>
        </g>
        <ellipse rx="66" ry="17" transform="rotate(-18)" stroke={url('plate')} strokeWidth="1.55"/>
        <ellipse rx="66" ry="17" transform="rotate(17)" stroke={p} strokeWidth={hair} opacity=".66"/>
        <circle cx="53" cy="-26" r="6" fill={url('sun')} stroke={p} strokeWidth="1"/>
        <g transform="rotate(26)">
          {repeat(8,i=><g transform={`rotate(${i*45}) scale(1 ${i%2? .56:1})`}>
            <path d="M0 -35 -7 -5H7Z" fill={s}/><path d="M0 -35 -7 -5H0Z" fill={p}/>
          </g>)}
        </g>
        <circle r="12" fill={b} stroke={url('plate')} strokeWidth="2.4"/>
        <circle r="9" fill={url('sun')}/>
        {star(0,0,4.6)}{star(-57,9,4)}
      </g>
    </>;
  }

  function twin() {
    // Axonometric footprint, with light and shadow planes meeting at the
    // exact same coordinates as the facade grid, terraces and roof.
    const block=(x:number,y:number,r:number,h:number,detail:boolean)=>{
      const rise=r*.41;
      return <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
        <path d={`M0 0l-${r} -${rise}v-${h}l${r} ${rise}Z`} fill={url('building')} stroke={p} strokeWidth={hair}/>
        <path d={`M0 0l${r} -${rise}v-${h}l-${r} ${rise}Z`} fill={url('tower')} stroke={p} strokeWidth={hair}/>
        {[-1,1].map(direction=><g key={direction} transform={`scale(${direction} 1) skewY(-22.294)`}>
          {repeat(Math.floor((h-4)/5),i=><path d={`M2 ${-(5+i*5)}h${r-5}`}
            stroke={direction>0?s:white} strokeDasharray={detail?'3.5 2':undefined}
            strokeWidth={detail?1.9:1.25} opacity={.52+(i*7%4)*.09}/>)}
          <path d={`M3 -1v-${h-2}M${r-3} -1v-${h-2}`} stroke={p} strokeWidth={hair*.68}/>
        </g>)}
        <g transform={`translate(0 -${h})`}>
          <path d={`M0 0l${r} -${rise} -${r} -${rise} -${r} ${rise}Z`} fill={url('plate')} stroke={white} strokeWidth={hair}/>
          <path transform="scale(.64)" d={`M0 0l${r} -${rise} -${r} -${rise} -${r} ${rise}Z`} fill={detail?s:p}/>
        </g>
      </g>;
    };
    return <>
      <path d="M0 61L168 29 360 75 254 98H31L0 91Z" fill={url('mist')} opacity=".47"/>
      {repeat(9,i=><path d={`M${2+i*25} 59l130 34M${117+i*27} 64l-123 33`} stroke={s} strokeWidth=".74" opacity=".65"/>)}
      {dust(21)}
      {repeat(13,i=>{
        const x=10+i*26, y=28+(i*19)%34;
        return <path d={`M${x} 69V${y}l9 -4 9 4V69Z`} fill={url('tower')} stroke={s} opacity=".58" strokeWidth={hair*.85}/>;
      })}
      {block(79,72,22,36,false)}
      {block(123,77,18,47,true)}
      {block(176,71,28,45,true)}
      {block(242,72,19,36,false)}
      {block(296,76,17,25,true)}
      <path d="M57 54 92 65 175 43 260 60 286 54" stroke={b} strokeWidth="8"/>
      <path d="M57 53 92 64 175 42 260 59 286 53" stroke={s} strokeWidth="5"/>
      {beam('M57 51 92 62 175 40 260 57 286 51',3.2)}
      {block(43,83,20,19,true)}
      {block(96,88,23,26,false)}
      {block(150,85,21,28,true)}
      {block(208,89,22,61,false)}
      {block(208,26,14,7,true)}
      <path d="M208 14V3M200 16V8" stroke={p} strokeWidth={hair}/>
      {star(208,6,4)}
      {block(253,81,13,14,true)}
      {block(282,89,20,21,false)}
      <path d="M0 80L91 96 229 90 289 96 360 78" stroke={s} strokeWidth={sw*2.2}/>
      {beam('M0 78L91 94 229 88 289 94 360 78',4)}
      {glowLine(202,91,72)}
    </>;
  }

  const right=w-l, span=c-l;
  const mechanical=variant==='warp'||variant==='velocity'||variant==='fusion'||variant==='twin';
  const border=mechanical
    ? `M${l} 78L${l+28} 83H${c-40}L${c-25} 88H${c+25}L${c+40} 83H${right-28}L${right} 78`
    : `M${l} 78Q${c} ${variant==='astrolabe'?96:92} ${right} 78`;
  const wings={warp,quantum,biosphere,fusion,abyss,velocity,astrolabe,twin};
  const slotVisible=w*config.height/100>=650;

  function footer() {
    if (mechanical) return <>
      <path d={`M${l-19} 9L${l} 2H${right}L${right+19} 9V63L${right} 78H${l}L${l-19} 63Z`}
        fill={url('panel')} opacity=".7"/>
      <path d={`M${l-16} 49V15L${l} 6H${c-32}M${c+32} 6H${right}l16 9V49`}
        stroke={url('span')} strokeWidth={hair} opacity=".75"/>
      <path d={`M${c-37} 3h74l-10 6h-54Z`} fill={url('chrome')} opacity=".9"/>
      <path d={`M${c-11} 4h22l-4 3h-14Z`} fill={p}/>
      <path d={border+`L${right-19} 87H${c+45}L${c+28} 94H${c-28}L${c-45} 87H${l+19}Z`}
        fill={url('chrome')}/>
      <path d={border} stroke={url('span')} strokeWidth={sw}/>
      {flow(border,70,4)}
      {glowLine(c,88,span*.67)}
      {variant==='velocity'?<g transform={`translate(${c} 88)`}>
        {repeat(3,i=><path d={`M${-22+i*17} -5l7 5 -7 5h10l7 -5 -7 -5Z`} fill={i%2?p:white}/>)}
      </g>:<>
        <path d={`M${c-25} 86L${c} 77l25 9 -25 12Z`} fill={b} stroke={p} strokeWidth={hair}/>
        {variant==='fusion'?<circle cx={c} cy="87" r="8" fill={url('sun')}/>:jewel(c,87,9)}
        {star(c,86,3.1)}
      </>}
    </>;
    return <>
      <path d={border+`H${l}Z`} fill={url('horizon')}/>
      <path d={border} stroke={url('span')} strokeWidth={sw}/>
      {flow(border,69,5.2)}
      {glowLine(c,85,span*.76)}
      {variant==='astrolabe'&&<>
        <path d={`M${l} 78Q${c} 108 ${right} 78M${l+16} 15Q${c} -10 ${right-16} 15`} stroke={s} strokeWidth={hair}/>
        {[-33,-20,20,33].map(dx=><g key={dx}>{jewel(c+dx,88,3.7)}</g>)}
        <g transform={`translate(${c} 87)`}>
          <circle r="9.2" fill={b} stroke={p} strokeWidth={hair}/>
          {repeat(8,i=><path transform={`rotate(${45*i})`} d="M-2 -1 0 -11 2 -1Z" fill={i%2?s:p}/>)}
        </g>
      </>}
      {variant==='quantum'&&<>
        {jewel(c,86,11)}{jewel(c-18,86,4)}{jewel(c+18,86,4)}
      </>}
      {variant==='biosphere'&&<g transform={`translate(${c} 85)`}>
        <path d="M0 5Q-19 6 -23 -7Q-3 -9 0 5Q3 -9 23 -7Q19 6 0 5Z" fill={url('leaf')}/>
        <path d="M0 6Q-10 -3 0 -11Q10 -3 0 6Z" fill={p}/>
      </g>}
      {variant==='abyss'&&<path d={`M${l} 78Q${c-span/2} 102 ${c} 87T${right} 78`} stroke={s} strokeWidth={sw}/>}
      {star(c,85,3.3)}
    </>;
  }

  // Symbols below live in this SVG's namespace, so exported artwork remains
  // usable when multiple variants are inserted inline on the same page.
  return <>
    <defs>
      <linearGradient id={id+'-chrome'} x2="0" y2="1">
        <stop stopColor={white}/><stop offset=".1" stopColor={p}/><stop offset=".24" stopColor={s}/>
        <stop offset=".46" stopColor={dark}/><stop offset=".54" stopColor={b}/><stop offset=".7" stopColor={s}/>
        <stop offset=".79" stopColor={p}/><stop offset=".94" stopColor={s}/><stop offset="1" stopColor={b}/>
      </linearGradient>
      <linearGradient id={id+'-plate'} x2=".18" y2=".92">
        <stop stopColor={white}/><stop offset=".36" stopColor={p}/>
        <stop offset=".88" stopColor={s}/><stop offset="1" stopColor={b}/>
      </linearGradient>
      <linearGradient id={id+'-canopy'} x2=".15" y2=".97">
        <stop stopColor={p}/><stop offset=".31" stopColor={s}/><stop offset=".53" stopColor={b}/><stop offset=".98" stopColor={dark}/>
      </linearGradient>
      <linearGradient id={id+'-exhaust'}>
        <stop stopColor={s} stopOpacity="0"/><stop offset=".45" stopColor={s} stopOpacity=".79"/><stop offset=".85" stopColor={p}/>
        <stop offset="1" stopColor={white}/>
      </linearGradient>
      <linearGradient id={id+'-crystal'} x2=".35" y2="1">
        <stop stopColor={p}/><stop offset=".41" stopColor={s}/><stop offset=".59" stopColor={b}/><stop offset=".78" stopColor={s}/>
        <stop offset="1" stopColor={white}/>
      </linearGradient>
      <linearGradient id={id+'-leaf'} x1=".2" x2=".8" y2="1">
        <stop stopColor={white}/><stop offset=".33" stopColor={p}/><stop offset=".79" stopColor={s}/><stop offset="1" stopColor={b}/>
      </linearGradient>
      <radialGradient id={id+'-sun'}>
        <stop stopColor={white}/><stop offset=".23" stopColor={p}/><stop offset=".57" stopColor={s}/>
        <stop offset=".72" stopColor={b}/><stop offset=".9" stopColor={s}/><stop offset="1" stopColor={p}/>
      </radialGradient>
      <linearGradient id={id+'-whale'} x2=".16" y2="1">
        <stop stopColor={p}/><stop offset=".35" stopColor={s}/><stop offset=".64" stopColor={b}/>
        <stop offset=".9" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <linearGradient id={id+'-car'} x2="0" y2="1">
        <stop stopColor={p}/><stop offset=".38" stopColor={s}/><stop offset=".52" stopColor={p}/>
        <stop offset=".57" stopColor={s}/><stop offset=".93" stopColor={b}/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <linearGradient id={id+'-building'} x2=".22" y2="1">
        <stop stopColor={p}/><stop offset=".2" stopColor={s}/>
        <stop offset=".69" stopColor={b}/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <pattern id={id+'-race'} width="27" height="21" patternUnits="userSpaceOnUse" patternTransform="rotate(4) skewX(-36)">
        <path d="M0 0H13.5V10.5H0ZM13.5 10.5H27V21H13.5Z" fill={p}/>
      </pattern>
      <g id={id+'-wings'}>{wings[variant]()}</g>
    </defs>
    <ellipse cx={c} cy="53" rx={span*1.52} ry="50" fill={url('well')} opacity=".58"/>
    {footer()}
    {[false,true].map(mirror=>{
      const dim=slotVisible && (mirror?config.rightText||config.showTime:config.leftText||config.showStatus);
      return <g key={String(mirror)} transform={`translate(${mirror?w:0} ${78*(1-compact)}) scale(${mirror?-stretch:stretch} ${compact})`}
        strokeLinejoin="round" opacity={dim ? .45 : 1}>
        <use href={'#'+id+'-wings'}/>
      </g>;
    })}
  </>;
}
