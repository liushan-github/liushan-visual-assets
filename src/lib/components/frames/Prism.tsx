import type { ReactNode } from 'react';
import type { FrameArt, FrameSpec } from './shared';

export const PRISM_FRAMES = [
  {
    variant:'prism-tempest', name:'脉冲电网', tags:['磁暴雷霆','电力','机械','闪电'],
    description:'双侧电极锁紧嵌板，交错折线与蓝紫电弧沿着顶栏和底部导体穿行。',
    config:{title:'电压波动',subtitle:'VOLTAGE RANGE',badge:'V',primaryColor:'#91F6FF',secondaryColor:'#6741FF',backgroundColor:'#0B1039',cornerSize:21},
    sample:'range-beam',
  },
  {
    variant:'prism-loong', name:'丹阙流云', tags:['赤金龙脉','国风','回纹','朱漆'],
    description:'赤色漆面配重檐金线，云纹衬托日轮，四角嵌入贯穿式回纹与小金钉。',
    config:{title:'文化客流',subtitle:'VISITOR PROFILE',badge:'文旅',primaryColor:'#FFE394',secondaryColor:'#ED3929',backgroundColor:'#321118',cornerSize:15},
    sample:'jade-fan',
  },
  {
    variant:'prism-glacier', name:'极昼冰原', tags:['极地冰川','冰川','雪线','雪山'],
    description:'雪线在玻璃边缘起伏，山峰投下淡蓝阴影，角部的冰晶折射出明亮切面。',
    config:{title:'冰层剖面',subtitle:'ICE PROFILE',badge:'ICE',primaryColor:'#F2FDFF',secondaryColor:'#239DF9',backgroundColor:'#071F3C',cornerSize:27},
    sample:'ridge-lines',
  },
  {
    variant:'prism-synth', name:'落日电台', tags:['霓虹音浪','霓虹','棕榈','日落'],
    description:'分层日落和霓虹都市点亮弧形顶栏，两侧音轨刻度延伸到底部透视网格。',
    config:{title:'声道振幅',subtitle:'STEREO PULSE',badge:'L/R',primaryColor:'#FF77D9',secondaryColor:'#8040FF',backgroundColor:'#1C0D37',cornerSize:26},
    sample:'stereo-pulse',
  },
  {
    variant:'prism-hivecore', name:'蜂窝机匣', tags:['钛金蜂巢','机甲','蜂窝','六边形'],
    description:'黑钛金属压条、蜂窝通风孔与斜向警示纹形成工业外壳，两侧卡扣带有金色紧固件。',
    config:{title:'单元负载',subtitle:'CELL LOAD',badge:'HUB',primaryColor:'#FFE955',secondaryColor:'#E48911',backgroundColor:'#15171E',cornerSize:16},
    sample:'hex-load',
  },
  {
    variant:'prism-emerald', name:'翡翠轨道舱', tags:['翡翠星环','天体','轨迹','星空'],
    description:'双曲线边缘模拟舷窗轮廓，带环行星掠过星图，发光节点沿轨迹移动。',
    config:{title:'轨道里程',subtitle:'ORBIT DISTANCE',badge:'KM',primaryColor:'#84FFC4',secondaryColor:'#00AD91',backgroundColor:'#001E22',cornerSize:29},
    sample:'orbit-rank',
  },
] as const satisfies readonly FrameSpec[];
export type PrismVariant=typeof PRISM_FRAMES[number]['variant'];

export function PrismMark({variant,p,s}:{variant:PrismVariant;p:string;s:string}) {
  switch(variant){
    case 'prism-tempest':return <>
      <path d="M5 2 12 7 6 15 0 5ZM21 5 25 3 22 12 18 14Z" fill={s}/>
      <path d="M12 1H22L15 10H21L6 25 10 14H5Z" fill={p} stroke="#FFF"/>
      <path d="M12 1H22L5 14Z" fill="#fff"/>
    </>;
    case 'prism-loong':return <>
      <path d="M13 1 25 13 13 25 1 13Z" fill={s} stroke={p}/>
      <path d="M8 11 12 7 13 9 16 7 15 12 19 10 17 14 13 15 10 14 11 17 15 18 10 19 6 15 9 13Z" fill={p}/>
      <circle cx="18" cy="16" r="1.7" fill="#fff"/>
    </>;
    case 'prism-glacier':return <>
      <path d="M0 21 10 4 15 11 19 8 26 21Z" fill={p}/>
      <path d="M10 4 15 11 10 21H6L11 13ZM19 8 26 21H19Z" fill={s}/>
      <path d="M0 21 10 4 6 16Z" fill="#fff"/>
    </>;
    case 'prism-synth':return <>
      <circle cx="13" cy="13" r="12" stroke={s}/>
      {[8,13,19,9,14].map((h,i)=><path key={i} d={`M${5+i*4} ${13-h/2}v${h}`} stroke={i===2?'#fff':p} strokeWidth="2.4" strokeLinecap="round"/>)}
    </>;
    case 'prism-hivecore':return <>
      {[[13,6],[7,17],[19,17]].map(([x,y])=><path key={x} transform={`translate(${x} ${y})`} d="M0 -6 5 -3V3L0 6 -5 3V-3Z" fill={x===13?p:s} stroke={p}/>)}
      <path d="M2 14 7 11 12 14 7 17Z" fill="#fff"/>
    </>;
    case 'prism-emerald':return <g transform="rotate(-27 13 13)">
      <circle cx="13" cy="13" r="8" fill={s}/>
      <path d="M5 12a8 8 0 0 1 16 0Q11 20 5 12" fill={p}/>
      <ellipse cx="13" cy="13" rx="13" ry="4" stroke="#fff" strokeWidth="1.35"/>
      <circle cx="21" cy="5" r="1.7" fill={p}/>
    </g>;
  }
}

const repeat=(count:number,fn:(i:number)=>ReactNode)=>Array.from({length:count},(_,i)=>fn(i));

export function PrismArt(a:FrameArt) {
  const {variant,w,h,c,sw,p,s,bg,fill,head:t,id,url,flow,spark,glow}=a;
  const x=w/2,y=h/2,k=Math.min(1,w/300,h/170),hair=Math.max(.45,sw*.48);
  const r=Math.max(5,Math.min(c,30*k))+3;
  const side=(art:ReactNode)=><>{art}<g transform={`translate(${w} 0) scale(-1 1)`}>{art}</g></>;
  const corners=(art:ReactNode)=>side(<>{art}<g transform={`translate(0 ${h}) scale(1 -1)`}>{art}</g></>);
  const seam=(d:string)=><><path d={d} stroke={url('shine')} strokeWidth={sw}/>{flow(d,5.8,70)}</>;
  const plate=(path:string,header:ReactNode,base?:ReactNode)=><>
    <defs>
      <clipPath id={id+'-shell'}><path d={path}/></clipPath>
      <clipPath id={id+'-header'}><rect width={w} height={t}/></clipPath>
      <linearGradient id={id+'-alloy'} x2=".14" y2="1">
        <stop stopColor="white"/><stop offset=".22" stopColor={p}/><stop offset=".41" stopColor={s}/>
        <stop offset=".52" stopColor={bg}/><stop offset=".95" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <linearGradient id={id+'-bar'} x2=".95" y2=".1">
        <stop stopColor={s} stopOpacity=".62"/><stop offset=".4" stopColor={s} stopOpacity=".19"/>
        <stop offset=".72" stopColor={p} stopOpacity=".24"/><stop offset="1" stopColor={s} stopOpacity=".47"/>
      </linearGradient>
    </defs>
    <path d={path} fill={fill}/>
    <path d={path} fill={url('pane')} stroke={url('edge')} strokeWidth={sw}/>
    <g clipPath={url('shell')}>
      {base}
      {t>0&&<g clipPath={url('header')}>
        <rect width={w} height={t} fill={url('bar')}/>
        {header}
      </g>}
    </g>
  </>;
  const cut=`M${r} 4H${w-r}L${w-4} ${r}V${h-r}L${w-r} ${h-4}H${r}L4 ${h-r}V${r}Z`;
  const round=`M${r} 4H${w-r}Q${w-4} 4 ${w-4} ${r}V${h-r}Q${w-4} ${h-4} ${w-r} ${h-4}H${r}Q4 ${h-4} 4 ${h-r}V${r}Q4 4 ${r} 4Z`;
  const metal=url('alloy');
  const motif=(content:ReactNode)=>w>=330 && t>0 && <g transform={`translate(${w*.69} ${t/2}) scale(${Math.min(1,w/440,t/54)})`}>{content}</g>;
  switch(variant) {
    case 'prism-tempest': {
      const wire=`M5 ${t}H${x-19}l7 -5h31l6 5H${w-5}`;
      const arc='M-91 15 -60 5 -53 11 -23 -5 -13 1 16 -11 18 -6 63 -24';
      return <>
        {plate(cut,<>
          <path d={`M0 0H${x+16}L${x-16} ${t}H0Z`} fill={bg} opacity=".7"/>
          {motif(<>
            <path d="M-46 -30H29L-9 -2H15L-50 35 -28 5H-63Z" fill={p} opacity=".22"/>
            <path d={arc} stroke={s} strokeWidth={9*sw} opacity=".4"/>
            <path d={arc} stroke={p} strokeWidth={sw*1.85}/>
            <path d={arc} stroke="white" strokeWidth={hair}/>
            <path d="M-23 -5 -20 -12 6 -29M18 -6 22 1 10 9 27 10 13 27" stroke={p} strokeWidth={hair}/>
            {flow(arc,2.7)}{spark(-22,-5,6)}
          </>)}
        </>)}
        {t>0&&seam(wire)}
        {side(<>
          <path d={`M3 ${r+31*k}V${r}L${r} 3H${r+54*k}l-10 7H${r+4}L10 ${r+3}V${r+20*k}Z`} fill={metal} stroke={p} strokeWidth={hair}/>
          <path d={`M4 ${r}L${r} 4h${39*k}`} stroke="white" strokeWidth={hair}/>
          <path d={`M4 ${y-30*k}l6 8v${44*k}l-6 8Z`} fill={s} stroke={p} strokeWidth={hair}/>
          <path d={`M4 ${h-r-25*k}V${h-r}L${r} ${h-4}h${33*k}`} stroke={p} strokeWidth={2*sw}/>
          {repeat(5,i=><path key={i} d={`M${r+33*k+i*7*k} ${h-9*k-3}l${5*k} ${7*k}h${4*k}l${-5*k} ${-7*k}Z`} fill={i%2?p:s}/>)}
        </>)}
        {seam(`M${x*.57} ${h-4}L${x-24*k} ${h-4}l5 -6h${48*k-10}l5 6H${x*1.43}`)}
        {spark(x,h-9)}
      </>;
    }
    case 'prism-loong': {
      const cloud='M-58 7H-9Q-3 7 -3 1A7 7 0 0 0 -17 0Q-17 5 -12 2M-34 1Q-36 -8 -21 -7Q-8 -20 3 -5Q11 -5 8 5Q6 10 -1 11H-34M-51 15H26';
      return <>
        {plate(round,<>
          <rect width={w} height={t} fill={s} opacity=".26"/>
          {motif(<>
            <circle r="19" fill={s}/>
            <circle r="22" stroke={p} strokeWidth={hair}/>
            <path d={cloud} stroke={p} strokeWidth={sw} strokeLinecap="round"/>
            <path d={cloud} transform="translate(2 -9) scale(-.83 .72)" stroke={p} strokeWidth={sw}/>
            {spark(2,-19)}
          </>)}
        </>)}
        {t>0&&seam(`M7 ${t}H${w-7}`)}
        {corners(<g transform={`scale(${k})`}>
          <path d={`M4 43V${r}Q4 4 ${r} 4H49`} stroke={p} strokeWidth={sw}/>
          <path d="M12 38V23H23V12H37M4 19H16V4M9 30H15V28" stroke={p} strokeWidth={sw*1.13}/>
          <path d="M10 7 14 11 10 15 6 11Z" fill={p}/>
          <path d="M24 4V9H34V4M4 24H9V34H4" stroke={p} strokeWidth={hair}/>
        </g>)}
        {side(<path d={`M7 39V${h-39}M4 ${y-14*k}l4 ${14*k} -4 ${14*k}`} stroke={p} strokeWidth={hair} opacity=".68"/>)}
        <path d={`M${x-61*k} ${h-4}h${40*k}l${21*k} ${-9*k} ${21*k} ${9*k}h${40*k}`} stroke={p} fill={s} strokeWidth={hair}/>
        {spark(x,h-8,3)}
      </>;
    }
    case 'prism-glacier': {
      const peak='M-92 28 -67 8 -55 12 -36 -11 -26 -3 -3 -23 13 -2 32 -12 57 12 64 10 89 28Z';
      const outline=`M${r} 4H${w-17*k}Q${w-4} 4 ${w-4} ${20*k}V${h-r}L${w-r} ${h-4}H${26*k}L4 ${h-15*k}V${r}Z`;
      return <>
        {plate(outline,<>
          {motif(<>
            <circle cx="36" cy="-5" r="17" fill={p} opacity=".4"/>
            <path d={peak} fill={s} stroke={p} strokeWidth={hair}/>
            <path d="M-92 28 -67 8 -55 12 -36 -11 -48 11 -37 8 -65 28ZM-55 28 -3 -23 -10 7 -23 3 -31 18ZM8 15 32 -12 26 7 45 14 30 12 21 23Z" fill={p}/>
            <path d="M-3 -23 13 -2 20 10 2 4 -10 23Z" fill={bg} opacity=".59"/>
            <path d="M-21 -6 -3 -23 -10 -4ZM14 4 32 -12 23 -1Z" fill="white"/>
            {spark(-3,-22,4)}
          </>)}
        </>)}
        {t>0&&seam(`M4 ${t}H${w-4}`)}
        <path d={`M4 ${r+32*k}V${r}L${r} 3H${x*.48}M${x*1.53} ${h-4}H${w-r}L${w-4} ${h-r}V${h-r-36*k}`} stroke={p} strokeWidth={sw}/>
        {side(<g transform={`translate(0 ${h}) scale(${k})`}>
          <path d="M4 -35 23 -9 50 -16 98 -3H21L4 -15Z" fill={metal} stroke={p} strokeWidth={hair}/>
          <path d="M4 -35 18 -14 20 -4 10 -17ZM23 -9 50 -16 36 -4Z" fill={p}/>
          <path d="M39 -5 55 -12 86 -5Z" fill="#fff" opacity=".8"/>
          {spark(49,-14,3)}
        </g>)}
        {seam(`M${x*.53} ${h-3}H${1.47*x}`)}
      </>;
    }
    case 'prism-synth': {
      const edge=`M4 ${y}V${r}Q4 4 ${r} 4H${w-r}Q${w-4} 4 ${w-4} ${r}V${y}`;
      return <>
        <defs><clipPath id={id+'-solar'}><circle r="21"/></clipPath></defs>
        {plate(round,<>
          {motif(<>
            <circle r="28" fill={url('light')} opacity={glow}/>
            <path d="M-23 -23H23V-5H-23ZM-23 -3H23V2H-23ZM-23 4H23V8H-23ZM-23 11H23V15H-23ZM-23 19H23V24H-23Z" fill={p} clipPath={url('solar')}/>
            {repeat(12,i=>{
              const z=Math.floor(Math.abs(i-5.5))*(3+i%4)+4;
              return <path key={i} d={`M${-48+i*8} 27v-${z}h7v${z}`} fill={bg} stroke={s} strokeWidth={hair}/>;
            })}
            <path d="M24 27Q18 11 30 -11L19 -2 23 -10 14 -10 21 -15 29 -12 26 -21 33 -14 44 -19 39 -12 51 -7 37 -8 41 2 32 -8Q25 8 29 27Z" fill={bg} stroke={p} strokeWidth={hair}/>
          </>)}
        </>,<>
          {repeat(17,i=><path key={i} d={`M${x+(i-8)*w*.041} ${h-17*k}L${(i-8)*w*.11+x} ${h}`}
            stroke={p} strokeWidth={hair} opacity=".43"/>)}
          <path d={`M2 ${h-17*k}H${w-2}M2 ${h-13*k}H${w-2}M2 ${h-8*k}H${w-2}`} stroke={s} opacity=".54" strokeWidth={hair}/>
          <ellipse cx={x} cy={h} rx={x} ry={20*k} fill={url('light')} opacity={glow*.5}/>
        </>)}
        <path d={edge} stroke={p} strokeWidth={sw*1.5}/>
        {flow(edge,5)}
        {t>0&&seam(`M6 ${t}H${w-6}`)}
        {side(<>
          <path d={`M4 ${y}V${h-r}Q4 ${h-4} ${r} ${h-4}H${x}`} stroke={s} strokeWidth={sw*1.6}/>
          {repeat(6,i=><path key={i} d={`M3 ${h-r-(i*8+2)*k}h${k*(i%3+1)*3}`} stroke={p} strokeWidth={sw*2}/>)}
        </>)}
        {spark(x,h-8,4.5)}
      </>;
    }
    case 'prism-hivecore': {
      const armor='M24 3H91L83 11H28L11 28V41L3 49V24Z';
      return <>
        <defs>
          <pattern id={id+'-honey'} patternUnits="userSpaceOnUse" width="24.25" height="42">
            {[[0,0],[24.25,0],[0,42],[24.25,42],[12.125,21]].map(([x0,y0],i)=><path key={i}
              d="M0 -12 10.4 -6V6L0 12 -10.4 6V-6Z" transform={`translate(${x0} ${y0})`} stroke={p} strokeWidth={hair} fill={bg}/>)}
          </pattern>
        </defs>
        {plate(cut,<>
          <path d={`M0 0H${x+28*k}L${x-8*k} ${t}H0Z`} fill={bg} opacity=".72"/>
          <path d={`M${x+34*k} 0H${w}V${t}H${x-2*k}Z`} fill={url('honey')} opacity=".68"/>
          {motif(<path d="M0 -24 21 -12V12L0 24 -21 12V-12ZM0 -17 -15 -8V8L0 17 15 8V-8Z" fill={p} fillRule="evenodd"/>)}
        </>)}
        {t>0&&seam(`M5 ${t}H${x*.82}l6 -4h${x*.32}l6 4H${w-4}`)}
        {corners(<g transform={`scale(${k})`}>
          <path d={armor} fill={metal} stroke={p} strokeWidth={hair}/>
          <path d="M4 44V25L25 4H82" stroke={p} strokeWidth={sw}/>
          {repeat(6,i=><path key={i} d={`M${38+i*8} 3l-5 8h4l5 -8Z`} fill={bg}/>)}
          <circle cx="18" cy="17" r="5.5" fill={bg} stroke={p} strokeWidth={hair}/>
          <path d="M16 19 20 15" stroke={p} strokeWidth={sw}/>
        </g>)}
        {side(<g transform={`translate(0 ${y}) scale(${k})`}>
          <path d="M3 -30 12 -21V21L3 30Z" fill={metal} stroke={s}/>
          <path d="M4 -22V22" stroke={p} strokeWidth={sw*1.6}/>
          {spark(5,0,3)}
        </g>)}
        <path d={`M${x-37*k} ${h-3}l${10*k} ${-7*k}h${54*k}l${10*k} ${7*k}Z`} fill={metal}/>
      </>;
    }
    case 'prism-emerald': {
      const orbit=`M3 ${h-r}Q3 ${h-4} ${r} ${h-4}H${x-37*k}q${37*k} ${-16*k} ${74*k} 0H${w-r}Q${w-3} ${h-4} ${w-3} ${h-r}`;
      return <>
        <defs>
          <radialGradient id={id+'-planet'} cx=".28" cy=".2" r=".9">
            <stop stopColor="white"/><stop offset=".28" stopColor={p}/><stop offset=".65" stopColor={s}/><stop offset=".93" stopColor={bg}/><stop offset="1" stopColor={p}/>
          </radialGradient>
        </defs>
        {plate(round,<>
          {motif(<g transform="rotate(-20)">
            <ellipse rx="96" ry="17" stroke={p} strokeWidth={hair} opacity=".56"/>
            <ellipse rx="43" ry="8" stroke={p} strokeWidth={hair}/>
            <circle r="20" fill={url('planet')} stroke={p} strokeWidth={hair}/>
            <path d="M-43 0A43 8 0 0 0 43 0" stroke={p} strokeWidth={sw*2.1}/>
            <path d="M-34 0A34 6 0 0 0 34 0" stroke="white" strokeWidth={hair}/>
            <circle cx="-43" cy="-14" r="5.5" fill={url('planet')} stroke={p} strokeWidth={hair}/>
            {spark(31,5,4)}
          </g>)}
        </>,<>
          {repeat(18,i=><circle key={i} cx={w*(i*43%19)/19} cy={h*(i*73%31)/31} r={i%3?.8:1.6} fill={p} opacity=".25"/>)}
          <path d={`M4 ${y}Q${x} ${h+43} ${w-4} ${y}M4 ${y+20}Q${x} ${h+63} ${w-4} ${y+20}`} stroke={s} strokeWidth={hair} opacity=".25"/>
        </>)}
        {t>0&&seam(`M4 ${t-4}Q${x} ${t+8} ${w-4} ${t-4}`)}
        <path d={orbit} stroke={p} strokeWidth={sw}/>
        {flow(orbit,7.3)}
        {side(<>
          <path d={`M4 ${y-16*k}V${r}Q4 4 ${r} 4H${x*.76}`} stroke={p} strokeWidth={sw}/>
          <path d={`M8 ${y-34*k}q${5*k} ${34*k} 0 ${68*k}`} stroke={s} strokeWidth={sw}/>
          <circle cx={7} cy={y} r={5*k} fill={url('planet')} stroke={p} strokeWidth={hair}/>
        </>)}
        <circle cx={x} cy={h-10*k} r={6*k} fill={url('planet')} stroke={p} strokeWidth={hair}/>
        {spark(x-5*k,h-11*k,3)}
      </>;
    }
    default:return null;
  }
}
