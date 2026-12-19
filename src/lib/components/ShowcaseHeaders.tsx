import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import type { NeonHeader } from './NeonHeaders';
import { dur } from '../utils/color';

function title<V extends string>(
  variant: V, name: string, tags: string[], description: string, title: string, subtitle: string,
  primaryColor: string, secondaryColor: string, backgroundColor: string,
) {
  return { variant, name, tags, description, config: {
    primaryColor, secondaryColor, backgroundColor, title, subtitle, titleSize: 28,
    height: 104, leftText: '', rightText: '', showStatus: false, showTime: false,
  } };
}

export const SHOWCASE_HEADERS = [
  title('tempest', '电弧双极', ['磁暴雷霆','电力','闪电','线圈'], '高压电极释放分叉电弧，磁场环和电流在两侧交替闪亮。',
    '电网运行指挥中心', 'POWER GRID CONTROL', '#91F6FF', '#6741FF', '#0B1030'),
  title('loong', '双龙衔珠', ['赤金龙脉','龙纹','祥云','国风'], '金龙从朱色祥云探出，交错的鳞甲、龙角和飘须环抱中央宝珠。',
    '华夏文旅数据中心', 'CULTURAL TOURISM', '#FFE394', '#ED3929', '#350C15'),
  title('glacier', '极地冰穹', ['极地冰川','科考','雪峰','冰崖'], '切面雪山从蓝冰断层中升起，冰锥沿山脊倒悬，投向下方水面。',
    '极地气候观测站', 'POLAR OBSERVATORY', '#F2FDFF', '#239DF9', '#062040'),
  title('synth', '落日棕榈', ['霓虹音浪','蒸汽波','音乐','日落'], '棕榈与城市天际线映在条纹落日前，激光网格向中央频谱汇聚。',
    '沉浸式声场控制台', 'SYNTHWAVE STUDIO', '#FF77D9', '#8040FF', '#1B0935'),
  title('hivecore', '蜂翼装甲', ['钛金蜂巢','工业','碳纤维','机甲'], '金属蜂翼包裹六边形芯片，黑金警戒带与铆钉固定碳纤维面板。',
    '智能制造调度中心', 'FACTORY CONTROL', '#FFE955', '#E48911', '#241B11'),
  title('emerald', '星环交汇', ['翡翠星环','深空','土星','卫星'], '两颗带环行星悬在星云间，弯曲轨迹绕过双星，卫星沿椭圆轨道运行。',
    '深空天体探测中心', 'ORBITAL DISCOVERY', '#84FFC4', '#00AD91', '#032B2F'),
] as const;
type Variant = typeof SHOWCASE_HEADERS[number]['variant'];
type Props = Omit<ComponentProps<typeof NeonHeader>, 'variant'> & { variant: Variant };
const times = (n:number, draw:(i:number)=>ReactNode) => Array.from({length:n},(_,i)=><g key={i}>{draw(i)}</g>);

export function ShowcaseHeader({ variant, config, id, w, l, c, sw, glow, url, flow, star, glowLine }:Props) {
  const { primaryColor:p, secondaryColor:s, backgroundColor:b, animated, animationSpeed } = config;
  const ink='#040914', white='#FEFFFF', hair=.52*sw;
  const sheen=url('polish'), metal=url('metal'), light=url('pool'), face=url('foil');
  const pulse=(i:number,period=2.4):CSSProperties|undefined=>animated?{
    animation:`dv-pulse-soft ${dur(period,animationSpeed)} ease-in-out ${dur(-.29*i,animationSpeed)} infinite`,
  }:undefined;
  const spin=(period:number):CSSProperties|undefined=>animated?{
    animation:`dv-spin-cw ${dur(period,animationSpeed)} linear infinite`,transformOrigin:'0px 0px',
  }:undefined;
  // Wide wings stretch with the rail, while each subject is fitted to a
  // fixed-height plane to keep round objects round at dashboard aspect ratios.
  const k=l/360;
  const fit=(x:number,y:number,space:number,scale=1)=>{
    const r=Math.min(1,l/space)*scale;
    return `translate(${x} ${y}) scale(${r/k} ${r})`;
  };
  const dust=(n:number)=>times(n,i=><circle cx={(i*53+24)%358} cy={5+i*37%72} r={i%6?.65:1.3}
    fill={i%3?p:white} opacity={.28+(i*31%11)*.04}/>);
  const energy=(path:string,delay=0)=><>
    <path d={path} stroke={s} strokeWidth={sw*6} opacity={.4*glow}/>
    <path d={path} stroke={p} strokeWidth={sw}/>
    {flow(path,55,3.2,delay)}
  </>;

  function tempest(){
    const branch=(d:string,i:number)=><g style={pulse(i,.92)}>
      <path d={d} stroke={s} strokeWidth={sw*8} opacity={glow*.55}/>
      <path d={d} stroke={p} strokeWidth={sw*2.4} opacity=".52"/>
      <path d={d} stroke={white} strokeWidth={sw*.8}/>
    </g>;
    return <>
      {dust(23)}
      <path d="M0 3H102L147 31H212L301 9H360V34L229 61 156 36H52Z" fill={url('horizon')}/>
      <path d="M0 71H162L192 56H289L360 70V85H319L298 94H201L162 81H0Z" fill={metal}/>
      <path d="M0 72H169L183 66H301L276 74H175L167 79H0Z" fill={ink}/>
      {times(17,i=><path d="M0 0l-4 5h4l4-5Z" transform={`translate(${12+9*i} 73)`} fill={p} opacity={.18+.04*i}/>)}
      <path d="M1 86H130L183 95H273M248 34L313 13H357" stroke={s} strokeWidth={hair}/>
      <ellipse cx="216" cy="39" rx="179" ry="48" fill={light}/>
      {branch('M0 38 52 21 46 35 115 24 100 39 143 35 165 48 192 32 207 41',0)}
      {branch('M210 27 156 9 161 23 136 12 58 8M147 37 115 54 108 48 71 61 18 58',1)}
      {branch('M221 41 250 27 282 44 289 32 302 41 332 23 360 23M258 31 292 17 309 18 334 7',2)}
      <g transform={fit(221,43,125)}>
        <ellipse rx="60" ry="43" fill={light}/>
        <g style={spin(14)}>
          <circle r="39" stroke={s} strokeDasharray="25 6 1 5 3 9" strokeWidth="1.5"/>
          <circle r="35" stroke={p} strokeDasharray="3 6" strokeWidth={hair}/>
        </g>
        <path d="M-27 29H27L38 42H-38Z" fill={metal}/>
        <rect x="-12" y="-21" width="24" height="54" fill={b} stroke={s}/>
        {times(7,i=><g transform={`translate(0 ${-11+7*i})`}>
          <ellipse rx={14+i*1.5} ry="5" fill={ink} stroke={s} strokeWidth={hair}/>
          <ellipse rx={14+i*1.5} ry="3.9" cy="-2" fill={metal} stroke={p} strokeWidth={hair}/>
          <ellipse rx="9" ry="3" cy="-2" fill={white} opacity=".65" style={pulse(i,1.5)}/>
        </g>)}
        <path d="M-4 -33H4V-23H-4Z" fill={sheen}/>
        <rect x="-29" y="-28" width="58" height="16" rx="8" fill={metal} stroke={p} strokeWidth={sw}/>
        <ellipse cy="-25" rx="23" ry="3.4" fill={p}/>
        <ellipse cy="-25" rx="13" ry="2.4" fill={ink}/>
        {star(0,-33,6)}{star(-24,-21,4)}
        <path d="M-5 -11H6L-2 3H7L-8 25 -3 8H-12Z" stroke={b} strokeWidth="2.2" fill={white}/>
      </g>
      {energy('M0 68H164L203 89H301L332 78H360')}
    </>;
  }

  function loong(){
    const cloud=<path d="M0 18Q21 17 24 9C28 0 39 1 43 6C54 -10 72 0 65 10C81 4 82 16 94 16H43Q27 16 29 10Q34 5 38 10"/>;
    return <>
      {dust(26)}
      <path d="M0 34Q85 57 158 12T360 17V85H0Z" fill={url('well')}/>
      {times(4,i=><g transform={`translate(${3+86*i} ${[8,61,12,66][i]}) scale(${1-i*.07})`} stroke={p} strokeWidth={hair} fill={b} opacity=".8">{cloud}</g>)}
      <path d="M0 84Q81 84 124 81T219 83Q280 90 360 77" stroke={sheen} strokeWidth={sw*2.8}/>
      {times(3,i=><path d={`M0 ${90+3*i}Q130 ${79+2*i} 190 ${92+2*i}T360 ${78+3*i}`} stroke={i===0?p:s} strokeWidth={hair}/>)}
      <path d="M1 27C75 97 95 -18 214 44L217 73C118 8 73 113 1 27Z" fill={metal} stroke={p} strokeWidth={hair}/>
      {times(17,i=>{
        const y=44+14*Math.sin(i*.35);
        return <g transform={`translate(${21+11.2*i} ${y}) rotate(${24*Math.cos(i*.35)}) scale(${.63+i*.021})`}>
          <path d="M-9 -3Q-4 -20 9 -8Q5 3 -9 5Z" fill={sheen} stroke={b} strokeWidth={hair}/>
          <path d="M-6 -7Q-12 2 -5 8Q3 7 9 -3Q1 -6 -6 -7Z" fill={url('tower')} stroke={p} strokeWidth={hair}/>
          <path d="M-11 -9L-19 -22Q-2 -18 3 -10Z" fill={metal}/>
        </g>;
      })}
      <g transform={fit(250,47,282)}>
        <path d="M-46 6Q-58 -21 -99 -15Q-79 -7 -75 0Q-94 -2 -119 15Q-94 8 -83 16Q-98 17 -108 38Q-77 23 -59 29L-23 23Z" fill={sheen} stroke={p} strokeWidth={hair}/>
        <path d="M-46 -9C-70 -21 -49 -28 -94 -40L-68 -38 -75 -46 -51 -36 -30 -33 -42 -23 1 -11Z" fill={metal} stroke={p} strokeWidth={hair}/>
        <path d="M-33 -7Q-47 -27 -8 -32L-14 -39Q-5 -38 4 -34L20 -42Q14 -28 -7 -25L-9 -11" fill={sheen} stroke={p} strokeWidth={hair}/>
        <path d="M-52 16Q-70 -15 -83 -25L-49 -17 -40 -25Q-19 -28 5 -19L19 -9Q36 -13 41 -5L39 7 20 7Q6 12 2 14L24 19 36 15Q29 28 12 27L-9 26Q-26 39 -51 32L-39 24 -72 32Z" fill={url('tower')} stroke={p} strokeWidth={sw}/>
        <path d="M-39 -9Q-43 -23 -67 -19L-51 -6 -34 0M-33 6Q-49 -6 -68 4L-47 7 -63 21 -35 16 -45 28 -8 17Z" fill={sheen}/>
        <path d="M-29 -9 -11 -16 8 -13 22 -5 40 -5 38 5 18 4 -1 11 -18 5Z" fill={metal}/>
        <path d="M-20 -8Q8 -11 10 1Q-2 9 -20 -8Z" fill={ink} stroke={p} strokeWidth={hair}/>
        <path d="M-13 -6 5 0Q-8 3 -13 -6M7 9 13 7 10 15M18 7 23 5 20 12M22 19 27 19 24 14" fill={white}/>
        <path d="M-28 -23Q-23 -11 7 -9L12 -3Q-4 -7 -18 -6L-38 -14 -21 -13Z" fill={sheen}/>
        <ellipse cx="30" cy="-4" rx="5" ry="2" fill={ink}/>
        <path d="M-5 17Q6 23 30 21L8 27 -13 24 -18 34 -13 40Q-28 40 -23 24Z" fill={sheen}/>
        <path d="M31 0C72 -6 39 -32 72 -31C91 -31 81 -15 74 -21M27 3C61 9 46 40 -4 34Q-32 31 -35 44" stroke={p} strokeWidth={sw}/>
        {star(-5,-2,3.3)}
        <circle cx="64" cy="9" r="11" fill={url('gem')} stroke={p} strokeWidth={hair}/>
        <g style={pulse(0)}>{star(62,6,5)}</g>
      </g>
      {flow('M0 84Q81 84 124 81T219 83Q280 90 360 77',75,5)}
    </>;
  }

  function glacier(){
    const crag=(x:number,y:number,scale:number,opacity=1)=>
      <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
        <path d="M-115 63L-83 42 -72 43 -48 17 -33 25 0 0 14 12 25 9 48 37 63 32 90 58 115 63Z" fill={face} stroke={p} strokeWidth={hair}/>
        <path d="M-113 63L-64 52 -41 34 -47 46 -23 32 0 0 -9 32 -1 28 -17 57 -36 63Z" fill={p}/>
        <path d="M-15 62 0 0 11 42 20 35 35 62Z" fill={s}/>
        <path d="M0 0 14 12 25 9 20 18 41 42 15 29 10 37Z" fill={white}/>
        <path d="M4 13 8 53 17 60 26 46 48 60 33 40 16 27 12 42Z" fill={b} opacity=".8"/>
        <path d="M-83 42 -72 43 -48 17 -38 24 -49 22 -54 34 -63 32 -67 39 -85 49ZM63 32 83 53 66 45 60 46 44 44Z" fill={p}/>
        <path d="M-70 63 -41 45 -44 50 -17 42 -15 36 -9 32M-38 29 -48 19 -52 38 -63 54M37 29 52 60 64 53 61 48 77 58" stroke={white} strokeWidth={hair}/>
        <path d="M-115 63H115L31 45 -29 59 -76 55Z" fill={url('mist')}/>
      </g>;
    return <>
      <path d="M0 0L117 58 258 7 360 1V91H0Z" fill={url('well')}/>
      <g transform={fit(175,42,124)}>
        <circle r="38" fill={url('moon')} stroke={p} strokeWidth={hair}/>
        <g style={spin(42)}>
          <circle r="41" stroke={p} strokeDasharray="9 4 1 2" strokeWidth={hair}/>
          <circle r="47" stroke={s} strokeDasharray="31 4 3 9" strokeWidth={hair}/>
        </g>
      </g>
      {dust(27)}
      {crag(91,25,.68,.7)}{crag(278,32,.62,.8)}{crag(210,7,1)}
      {crag(44,49,.35)}{crag(124,40,.53)}{crag(293,42,.46)}
      <path d="M0 66L77 71 132 66 188 70 269 63 305 71 360 66 360 80 259 84 228 79 190 90 147 78 65 84 0 77Z" fill={face} stroke={p} strokeWidth={hair}/>
      {times(23,i=>{
        const x=2+15.2*i,h=8+(i*13)%19;
        return <g transform={`translate(${x} ${66+Math.sin(i*.7)*1.7})`}>
          <path d={`M0 0L13 2 6 ${h}Z`} fill={i%2?face:s}/>
          <path d={`M2 0L8 1 6 ${h}Z`} fill={p} opacity=".6"/>
        </g>;
      })}
      {energy('M0 68L71 72 132 66 188 70 269 64 305 71 360 66')}
      <path d="M0 86H107M146 90H240M31 93H94M249 88H335" stroke={s} strokeWidth={hair}/>
      <g style={pulse(0)}>{star(210,7,5)}{star(258,73,4)}</g>
    </>;
  }

  function synth(){
    const palm=(x:number,y:number,z:number)=><g transform={fit(x,y,120,z)} fill={ink} stroke={p} strokeWidth={hair*.71}>
      <path d="M-14 0Q-3 -21 -5 -39Q1 -18 -8 0Z"/>
      {[-83,-48,-7,29,73].map((a,i)=>
        <path key={i} transform={`translate(-5 -37) rotate(${a}) scale(${i<2?-1:1} 1)`}
          d="M0 0Q7 -24 30 -19L21 -16 17 -12 17 -15 11 -8 12 -12 7 -4 7 -8Z"/>)}
    </g>;
    return <>
      <path d="M0 4H360V94H0Z" fill={url('well')}/>
      {dust(36)}
      <g transform={fit(185,43,124)}>
        <ellipse rx="99" ry="57" fill={light}/>
        <circle r="41" fill={url('sunset')}/>
        {times(7,i=><rect x="-41" y={-9+6*i} width="82" height={1+i*.53} fill={b}/>)}
        <path d="M-42 -1H42M-38 14H38" stroke={white} strokeWidth={hair}/>
      </g>
      {times(33,i=>{
        const h=(Math.sin(i*.4)+1)*9+7+((i*17)%11);
        return <g transform={`translate(${11*i} 69)`}>
          <rect width="10" height={h} y={-h} fill={i%2?url('tower'):b} stroke={s} strokeWidth={hair}/>
          <path d={`M2 -3V${-h+1}M6 -2V${-h+2}`} stroke={i%3?p:white} strokeDasharray="1 2" strokeWidth={i%3?1:2} opacity=".79"/>
        </g>;
      })}
      {palm(83,69,.9)}{palm(244,69,1.05)}{palm(275,69,.67)}
      <path d="M0 69H360V98H0Z" fill={url('tower')}/>
      {times(17,i=><path d={`M${i*22.5} 98L${102+9*i} 69`} stroke={p} strokeWidth={hair} opacity=".72"/>)}
      <path d="M0 72H360M0 77H360M0 84H360M0 95H360" stroke={s} strokeWidth={sw}/>
      {energy('M0 69H360')}{star(220,69,6)}
    </>;
  }

  function hivecore(){
    const hive='M0 -12 10 -6 10 6 0 12 -10 6 -10 -6Z';
    return <>
      <path d="M0 13H272L311 28H360V81H152L132 70H0Z" fill={ink} stroke={s} strokeWidth={hair}/>
      {times(14,i=><g transform={`translate(${12+i*21} 31)`}>
        <path d={hive} fill={i%4?b:s} fillOpacity=".38" stroke={s} strokeOpacity=".54" strokeWidth={hair}/>
        <path transform="translate(10 18)" d={hive} fill={i%4===2?p:b} fillOpacity=".35" stroke={s} strokeWidth={hair} style={pulse(i,4)}/>
      </g>)}
      <path d="M0 8H142L160 22H30L22 18H0ZM0 63H150L211 79 185 91H131L106 75H0Z" fill={metal} stroke={p} strokeWidth={hair}/>
      {times(12,i=><path d={`M${29+9*i} 13l6 6`} stroke={b} strokeWidth="4"/>)}
      <path d="M0 30H106L141 42H0ZM0 79H88L101 88H0Z" fill={sheen}/>
      <path d="M0 32H104L125 39H0ZM0 80H87L94 85H0Z" fill={url('carbon')}/>
      <g transform={fit(229,48,262)}>
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <path d="M-6 -7 -51 -41 -123 -41 -88 -13 -70 -13 -61 -5 -32 1Z" fill={sheen} stroke={p} strokeWidth={hair}/>
          <path d="M-28 -9 -57 -35 -109 -35 -83 -19 -71 -22 -50 -11Z" fill={url('carbon')}/>
          <path d="M-32 10 -78 21 -111 2 -82 -4 -42 0Z" fill={metal} stroke={p} strokeWidth={hair}/>
          <path d="M-1 5 -68 14 -112 40 -59 38 -40 27Z" fill={sheen}/>
          <path d="M-95 34 -75 24 -58 26 -38 18 -65 33Z" fill={ink}/>
          <path d="M-101 -32 -68 -33 -45 -16 -76 -26Z" fill={p}/>
          {star(-109,-35,3)}
        </g>)}
        <path d={hive} transform="scale(3.75)" fill={metal} stroke={p} strokeWidth=".27"/>
        <path d={hive} transform="scale(3.14)" fill={url('carbon')} stroke={b} strokeWidth=".76"/>
        <g style={spin(18)}>
          <circle r="27" fill={ink} stroke={p} strokeDasharray="19 3 1 5" strokeWidth="2.3"/>
          {times(6,i=><path transform={`rotate(${i*60})`} d="M0 -4 -13 -17 0 -23 8 -19Z" fill={sheen}/>)}
        </g>
        <path d={hive} fill={url('gem')} stroke={p} strokeWidth="1.5"/>
      </g>
      {energy('M0 91H145L163 97H255L301 80H360')}
    </>;
  }

  function emerald(){
    const arc='M0 77C95 -24 200 100 360 70';
    return <>
      {dust(68)}
      <ellipse cx="220" cy="43" rx="206" ry="54" fill={light}/>
      {times(8,i=><path d={`M0 ${45+i*6}C77 ${-15+i*4} 190 ${117-3*i} 360 ${63+i*2}`} stroke={i%3?s:p} strokeWidth={hair} opacity=".42"/>)}
      {energy(arc)}
      <g transform={fit(82,25,54)}><circle r="11" fill={url('sphere')}/><ellipse rx="22" ry="4" transform="rotate(32)" stroke={p} strokeWidth={hair}/></g>
      <g transform={fit(212,47,232)}>
        <g transform="rotate(-16)">
          {times(7,i=><ellipse rx={66+i*6.3} ry={9+1.5*i} stroke={i%2?p:s} strokeWidth={i===1?3:hair}/>)}
          <circle r="42" fill={url('sphere')} stroke={p} strokeWidth={hair}/>
          <g clipPath={url('orb-cut')}>
            {times(14,i=><path d={`M-45 ${-44+i*6.5}Q0 ${-27+i*6.5} 45 ${-44+i*6.5}`}
              stroke={i%3?s:white} strokeWidth={i%4===1?5.2:1.1} opacity=".27"/>)}
            <path d="M-40 -24Q-23 -48 18 -41Q41 -30 42 -6Q22 -31 -40 -20Z" fill={p} opacity=".44"/>
            <ellipse cx="-14" cy="-32" rx="25" ry="9" fill={light}/>
          </g>
          {times(7,i=><path d={`M${-66-i*6.3} 0a${66+i*6.3} ${9+i*1.5} 0 0 0 ${132+i*12.6} 0`} stroke={i%3?p:white} strokeWidth={i===1?3:hair}/>)}
          {flow('M-92 0a92 19 0 1 0 184 0a92 19 0 1 0 -184 0',17,8)}
          <g style={pulse(3)}>{star(92,0,4.1)}</g>
          <circle cx="56" cy="-13" r="7" fill={url('sphere')} stroke={p} strokeWidth={hair}/>
          {star(-28,-30,4.8)}
        </g>
      </g>
      <g style={pulse(1)}>{star(51,50,3)}{star(319,26,4)}</g>
    </>;
  }

  const span=c-l;
  const middle=()=>{
    const shift=(x:number)=>l+x;
    switch(variant){
      case 'tempest':
        return <>
          <path d={`M${l-22} 4H${c}V93H${c-46}L${c-56} 84H${l+7}L${l-21} 66Z`} fill={url('panel')}/>
          <path d={`M${l-22} 4L${l-3} 20V62L${l+15} 80H${c-54}L${c-38} 94H${c}M${l-7} 9H${c-62}L${c-54} 15H${c}`} stroke={p} strokeWidth={hair}/>
          <path d={`M${l-24} 12l16 11V43L${l-19} 34Z M${c-52} 83H${c}V96H${c-31}Z`} fill={metal}/>
          {times(4,i=><path d={`M${c-41+7*i} 84l8 8`} stroke={p} strokeWidth={2.6}/>)}
        </>;
      case 'loong':
        return <>
          <path d={`M${l-9} 18Q${l+26} 4 ${c} 7V92Q${l+53} 94 ${l-9} 76Z`} fill={url('panel')}/>
          <path d={`M${l-8} 76Q${l+55} 97 ${c} 91M${l-8} 16Q${l+39} 3 ${c} 7`} stroke={p} strokeWidth={hair}/>
          <path d={`M${l} 78Q${l+53} 89 ${c} 85M${l} 19Q${l+42} 8 ${c} 11`} stroke={p} strokeWidth={sw*1.5}/>
          <path d={`M${c-40} 87q-14 -6 -26 -1q8 0 12 3q19 7 36 -2l10 -3`} fill={sheen}/>
          <path d={`M${l-8} 38v-21h23v8h-10v-4m-13 35v19h23v-8h-10v4`} stroke={p} strokeWidth={sw*1.55}/>
        </>;
      case 'glacier':
        return <>
          <path d={`M${l} 1L${c} 14V88L${l} 76Z`} fill={url('well')}/>
          <path d={`M${l-12} 67L${c-54} 85 ${c} 76V91L${c-60} 95 ${l+17} 86 ${l-22} 79Z`} fill={face}/>
          {times(8,i=><path d={`M${shift(i*span/8)} ${77+i}l${span/11} ${(i*7)%11+5} 8 -5Z`} fill={i%3?s:p} opacity=".8"/>)}
          <path d={`M${l} 66Q${l+40} 89 ${c} 79M${l+23} 13L${c} 5`} stroke={p} strokeWidth={hair}/>
        </>;
      case 'synth':
        return <>
          <path d={`M${l-20} 18L${c} 9V92L${l-22} 66Z`} fill={url('well')}/>
          <path d={`M${l-20} 68L${c} 86M${l} 22L${c} 5`} stroke={s} strokeWidth={sw*1.7}/>
          {times(28,i=><path d={`M${l+span*(i+.5)/28} ${81+i*.36}v${-7-(i*37)%13*.79}`}
            stroke={i%3?p:s} strokeWidth={span/56} style={pulse(i,1.7)}/>)}
          {energy(`M${l} 69L${c} 96`)}
        </>;
      case 'hivecore':
        return <>
          <path d={`M${c} 3H${l+6}L${l-15} 11V69L${l+23} 96H${c}`} fill={url('carbon')} stroke={s} strokeWidth={hair}/>
          <path d={`M${c} 10H${l+16}L${l} 17V68L${l+17} 80H${c}`} fill={url('panel')} stroke={p} strokeWidth={hair}/>
          <path d={`M${l+16} 84H${c-40}L${c-26} 95H${l+30}Z`} fill={sheen}/>
          {times(9,i=><path d={`M${l+26+i*(span-57)/9} 86l6 7`} stroke={ink} strokeWidth={3}/>)}
          <circle cx={l-7} cy="22" r="4" fill={metal}/><circle cx={l-7} cy="64" r="4" fill={metal}/>
        </>;
      case 'emerald':
        return <>
          {times(4,i=><path d={`M${l-5} ${64+i*3}Q${l+53} ${91+i*3} ${c} ${79+i*5}`} stroke={i%2?s:p} strokeWidth={hair} opacity=".74"/>)}
          {energy(`M${l-16} 63Q${l+41} 90 ${c} 84`)}
          <path d={`M${l+8} 20Q${l+57} 2 ${c} 4`} stroke={p} strokeWidth={hair} strokeDasharray="16 4 2 3"/>
          <circle cx={l+20} cy="17" r="3" fill={p}/>
        </>;
    }
  };
  // At the narrowest widths the title only leaves 32 units on each side.
  // Use one identifying element instead of compressing the entire landscape.
  const emblem=()=>{
    switch(variant){
      case 'tempest':return <>
        <path d="M-3 -27H13L2 -6H14L-10 27 -4 4H-15Z" fill={sheen} stroke={p} strokeWidth={sw}/>
        {star(2,-6,5)}
      </>;
      case 'loong':return <>
        <path d="M-15 -10Q-20 -30 -6 -32Q8 -32 6 -22Q4 -14 -3 -20Q3 -26 -5 -27Q-16 -26 -5 -10M-15 10Q-20 30 -6 32Q8 32 6 22Q4 14 -3 20Q3 26 -5 27Q-16 26 -5 10" fill={sheen}/>
        <circle r="14" fill={url('gem')} stroke={p} strokeWidth={sw}/>{star(-4,-6,4)}
      </>;
      case 'glacier':return <g style={spin(25)}>
        {times(6,i=><path d="M0 0V-19M-5 -14L0 -9 5 -14" transform={`rotate(${i*60})`} stroke={p} strokeWidth={sw*2}/>)}
      </g>;
      case 'synth':return <>
        <circle r="19" fill={url('sunset')}/>
        {times(4,i=><path d={`M-19 ${-.5+i*4}H19`} stroke={b} strokeWidth={1+i*.28}/>)}
      </>;
      case 'hivecore':return <>
        <path d="M0 -20L17 -10V10L0 20 -17 10V-10Z" fill={metal} stroke={p} strokeWidth={sw}/>
        <circle r="13" fill={ink} stroke={p} strokeWidth={hair} strokeDasharray="8 3" style={spin(9)}/>
        <circle r="8" fill={url('gem')}/>
      </>;
      case 'emerald':return <g transform="rotate(-34)">
        <circle r="13" fill={url('sphere')} stroke={p} strokeWidth={hair}/>
        <path d="M-12 -3C-37 6 27 6 12 -3M-14 -1C-33 8 28 8 15 -1" stroke={p} strokeWidth={hair}/>
      </g>;
    }
  };
  const subject=l<68 ? <g transform={fit(180,47,44)}>
    <ellipse rx="27" ry="46" fill={light}/>{emblem()}
  </g> : {tempest,loong,glacier,synth,hivecore,emerald}[variant]();
  const axis=middle();
  const blendHorizon = l>=68 && (variant==='glacier'||variant==='synth'||variant==='emerald');
  return <>
    <defs>
      <linearGradient id={id+'-polish'} x1="0" y1="0" x2=".39" y2="1">
        <stop stopColor={white}/><stop offset=".23" stopColor={p}/><stop offset=".62" stopColor={s}/>
        <stop offset=".84" stopColor={p}/><stop offset="1" stopColor={white}/>
      </linearGradient>
      <linearGradient id={id+'-metal'} x2="0" y2="1">
        <stop stopColor={white}/><stop offset=".11" stopColor={p}/><stop offset=".29" stopColor={s}/>
        <stop offset=".44" stopColor={b}/><stop offset=".56" stopColor={ink}/><stop offset=".78" stopColor={s}/>
        <stop offset=".9" stopColor={p}/><stop offset="1" stopColor={b}/>
      </linearGradient>
      <radialGradient id={id+'-gem'} cx=".36" cy=".31" r=".72">
        <stop stopColor={white}/><stop offset=".32" stopColor={p}/><stop offset=".72" stopColor={s}/>
        <stop offset="1" stopColor={ink}/>
      </radialGradient>
      {variant==='synth'&&<linearGradient id={id+'-sunset'} x2="0" y2="1">
        <stop stopColor="#FFEB9B"/><stop offset=".27" stopColor="#FF9264"/><stop offset=".63" stopColor={p}/>
        <stop offset="1" stopColor={s}/>
      </linearGradient>}
      {variant==='emerald'&&<>
        <radialGradient id={id+'-sphere'} cx=".82" cy=".84" r=".97">
          <stop stopColor={ink}/><stop offset=".45" stopColor={b}/><stop offset=".77" stopColor={s}/>
          <stop offset=".92" stopColor={p}/><stop offset="1" stopColor={white}/>
        </radialGradient>
        <clipPath id={id+'-orb-cut'}><circle r="42"/></clipPath>
      </>}
      {variant==='glacier'&&<linearGradient id={id+'-moon'} x2="0" y2="1">
        <stop stopColor={white}/><stop offset=".42" stopColor={s}/><stop offset="1" stopColor={s} stopOpacity=".1"/>
      </linearGradient>}
      {variant==='hivecore'&&<pattern id={id+'-carbon'} width="12" height="8" patternTransform="skewX(-27)" patternUnits="userSpaceOnUse">
        <rect width="12" height="8" fill={ink}/><path d="M0 0H6V4H0ZM6 4H12V8H6Z" fill={p} opacity=".12"/>
        <path d="M0 1H6M6 5H12" stroke={white} strokeWidth=".61" opacity=".17"/>
      </pattern>}
      {blendHorizon && <>
        <linearGradient id={id+'-scene-fade'} gradientUnits="userSpaceOnUse" x1="0" x2="360" y1="0" y2="0">
          <stop stopColor="white" stopOpacity="0"/><stop offset=".09" stopColor="white"/>
          <stop offset=".79" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
        </linearGradient>
        <mask id={id+'-edges'} maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="100">
          <rect width="360" height="100" fill={url('scene-fade')}/>
        </mask>
      </>}
      <g id={id+'-subject'} mask={blendHorizon?url('edges'):undefined}>{subject}</g>
      <g id={id+'-axis'}>{axis}</g>
    </defs>
    <ellipse cx={c} cy="45" rx={span*1.47} ry="46" fill={url('well')} opacity=".65"/>
    {[false,true].map(flip=><g key={String(flip)} transform={flip?`translate(${w} 0) scale(-1 1)`:undefined} strokeLinejoin="round">
      <use href={'#'+id+'-axis'}/>
      <use href={'#'+id+'-subject'} transform={`scale(${k} 1)`}
        opacity={w>=625 && (flip ? config.rightText||config.showTime : config.leftText||config.showStatus) ? .46 : 1}/>
    </g>)}
    {variant==='loong'&&<circle cx={c} cy="87" r="9.7" fill={url('gem')} stroke={p} strokeWidth={sw}/>}
    {variant==='hivecore'&&<path transform={`translate(${c} 88)`} d="M-26 -4L-16 9H16L26 -4Z" fill={metal}/>}
    {glowLine(c,86,span*.76)}{star(c,86,3.6)}
  </>;
}



