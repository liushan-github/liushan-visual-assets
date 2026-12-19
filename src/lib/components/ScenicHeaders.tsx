import type { CSSProperties, ReactNode } from 'react';
import type { HeaderFrameConfig } from '../types';
import { dur } from '../utils/color';

interface ScenicProps {
  variant: string;
  config: HeaderFrameConfig;
  id: string;
  w: number;
  l: number;
  c: number;
  sw: number;
  glow: number;
  url: (name: string) => string;
  flow: (path: string, length?: number, seconds?: number, delay?: number) => ReactNode;
  star: (x: number, y: number, r: number) => ReactNode;
  glowLine: (x: number, y: number, radius: number) => ReactNode;
}

const list = (count: number, item: (i: number) => ReactNode) =>
  Array.from({length: count}, (_, i) => <g key={i}>{item(i)}</g>);

export function ScenicHeader({variant,config,id,w,l,c,sw,glow,url,flow,star,glowLine}:ScenicProps) {
  const {primaryColor:p,secondaryColor:s,backgroundColor:bg,animated,animationSpeed} = config;
  const edge = sw * .52;
  const span = c-l;
  const spin = (seconds:number):CSSProperties => animated ? {
    animation: `dv-spin-${seconds>0?'cw':'ccw'} ${dur(Math.abs(seconds),animationSpeed)} linear infinite`,
    transformOrigin: '0px 0px',
  } : {};
  const pulse = (seconds:number):CSSProperties => animated ? {
    animation: `dv-pulse-soft ${dur(seconds,animationSpeed)} ease-in-out infinite`,
  } : {};
  // Both wings use 320 horizontal units. Local round objects compensate for the
  // horizontal stretch, while the landscape extends to the edges of the screen.
  const compactScale=variant==='iris-array'||variant==='cloud-aisle' ? 1 : Math.min(1,Math.sqrt(l/135));
  const k = Math.min(1, l/(variant==='iris-array' ? 190 : 142));
  const landmark = (x:number,y:number,scale=1) =>
    `translate(${x} ${y}) scale(${320/l*k*scale} ${k*scale/compactScale})`;
  const stars = (count:number) => list(count,i=>
    <circle cx={(i*197+9)%315} cy={(i*i*11+5)%56} r={i%4===0 ? .98 : .6}
      fill={i%2?p:'#fff'} opacity={.2+(i*23%70)/100}/>);
  const reflections = (y:number) => list(18,i=>
    <path d={`M${(i*137+15)%296} ${y+(i*5)%14}h${4+(i*13)%19}`} stroke={i%3?s:p}
      strokeWidth={edge} opacity={.8-(i*5%14)/22}/>);
  const lit = (d:string,color=p) => <>
    <path d={d} stroke={color} strokeWidth={4*sw} opacity={.2*glow}/>
    <path d={d} stroke={color} strokeWidth={.9*sw}/>
    {flow(d,46,4)}
  </>;

  function scene(right:boolean) {
    switch(variant) {
      case 'harbor-span': {
        // Suspended outer deck, two-sided bridge pylon and a fan of stay cables.
        const deck='M0 65 Q131 63 320 79';
        return <>
          {stars(20)}
          <path d="M0 59 28 49 36 53 63 32 89 48 116 43 160 59 234 51 320 72V82H0Z" fill={url('mist')} opacity=".29"/>
          {list(18,i=>{
            const y=59-(i*43%23);
            return <path d={`M${i*11} 71 V${y}h9V71`} fill={url('tower')} stroke={s} strokeWidth=".4" opacity=".48"/>;
          })}
          <path d="M0 79H320V100H0Z" fill={url('horizon')} opacity=".8"/>
          {reflections(81)}
          <path d="M169 84h43m-37 3h31m-34 3h26m-20 4h18m-9 3h5" stroke={p} opacity=".53" strokeWidth="1.45"/>
          <path d="M0 55 Q92 57 189 11 Q241 54 320 67" stroke={s} strokeWidth={sw}/>
          {list(13,i=><>
            <path d={`M${26+i*11} ${65+i*.28}L187 ${13+i*3.25}L${315-i*7.9} ${78-i*.62}`}
              stroke={i%3?p:'#fff'} strokeWidth={edge*.82} opacity={.88-i*.029}/>
          </>)}
          <path d="M170 82 184 9 192 9 210 82H197L188 30 181 82Z" fill={url('steel')} stroke={p} strokeWidth={edge}/>
          <path d="M170 82 184 9 187 9 175 82ZM192 9 210 82 204 82Z" fill={s}/>
          <path d="M167 82H213L207 78H171Z" fill={url('foil')}/>
          <path d="M188 9V4" stroke={p} strokeWidth={sw}/>
          {star(188,7,4)}
          <path d={deck+'V84Q131 68 0 71Z'} fill={url('steel')}/>
          <path d="M0 70Q131 68 320 84" stroke={p} strokeWidth={edge} strokeDasharray="2 6"/>
          {lit(deck)}
          <path d="M0 63Q131 61 320 77" stroke="#fff" strokeWidth=".65" opacity=".65"/>
          {flow('M0 62Q131 60 320 76',83,5.1,2)}
          {star(121,67,3)}
        </>;
      }
      case 'fire-plume':
        return <>
          <path d="M3 6 Q145 28 287 18L320 79Q82 89 3 6Z" fill={url('well')}/>
          {list(8,i=>{
            const x=5+i*18,y=6+i*9;
            const quill=`M${x} ${y}Q${145+i*4} ${64+i*8} 320 82`;
            return <>
              <path d={quill+`Q${230-i*6} ${19+i*7} ${x} ${y}Z`} fill={url('flame')} stroke={s} strokeWidth={edge}/>
              <path d={`M${x} ${y}Q${135+i*6} ${55+i*7} 320 82Q${177+i*6} ${48+i*7} ${x} ${y}Z`}
                fill={url('foil')} opacity=".94"/>
              <path d={quill} stroke={p} opacity={.89-i*.07} strokeWidth={edge}/>
              {i%3===0 && flow(quill,47,3.6,i*.24)}
            </>;
          })}
          <path d="M132 5 Q252 39 320 80L265 30 228 23 259 38 187 12 228 32Z" fill={url('foil')}/>
          <path d="M206 6 Q286 17 320 79 L270 23 287 31Z" fill={url('flame')}/>
          <path d="M51 63Q147 96 320 85 M233 8Q298 17 320 62" stroke={p} strokeWidth={edge*.84}/>
          {star(265,31,4)}
          {star(87,34,3)}
        </>;
      case 'iris-array':
        return <>
          <path d="M0 18H178L217 32H320V71H199L162 86H0Z" fill={url('steel')}/>
          <path d="M0 22H177L212 36H320V65H192L159 80H0Z" fill={bg}/>
          <path d="M0 26H154L200 44H320M0 76H156L187 63H320" stroke={s} strokeWidth={edge}/>
          <path d="M0 32H128L175 51H0Z" fill={url('pcb')}/>
          <path d="M0 58H320M0 54H320" stroke={p} strokeWidth={edge} opacity=".42"/>
          {lit('M0 70H147L199 50H320')}
          {list(9,i=><path d={`M${9+i*12} 35l7 9h6l-7-9Z`} fill={url('foil')} opacity={.25+i*.08}/>)}
          <g transform={landmark(223,50)}>
            <path d="M-81 -13 -61 -13 -33 -40H33L61 -13H81V13H61L33 40H-33L-61 13H-81Z" fill={url('steel')} stroke={p} strokeWidth={edge}/>
            <circle r="46" fill={bg} stroke={url('foil')} strokeWidth={2.6*sw}/>
            <circle r="41" stroke={p} strokeDasharray="1 2.22" strokeWidth="4"/>
            <g style={spin(-24)}>
              <circle r="44" stroke={p} strokeWidth="3.5" strokeDasharray="40 29.115"/>
              <circle r="35.5" stroke={url('foil')} strokeWidth="4"/>
            </g>
            <g style={spin(32)}>
              {list(9,i=><path transform={`rotate(${40*i})`} d="M-12 -31Q0 -36 11 -31L22 -11 12 -4Z"
                fill={url('flame')} stroke={p} strokeWidth={edge*.7}/>)}
            </g>
            <circle r="16" fill={url('planet')} stroke={s} strokeWidth="2"/>
            <ellipse rx="11" ry="5" cy="-7" fill={p} opacity=".34"/>
            {star(-7,-9,3.4)}
            <circle r="4" fill={p} style={pulse(2.6)}/>
          </g>
        </>;
      case 'wind-valley':
        return <>
          <path d="M0 36Q40 20 135 45T320 38V80H0Z" fill={url('mist')} opacity=".22"/>
          <path d="M0 53Q95 26 203 61T320 49V80H0Z" fill={url('tower')} stroke={s} strokeWidth={edge}/>
          {[ [46,21,.59],[269,5,.66],[109,14,.88],[201,0,1] ].map(([x,y,scale])=>
            <g key={x} transform={landmark(x,79-y,scale)}>
              <path d="M-3 0 -1 -46 1 -46 3 0Z" fill={url('steel')} stroke={p} strokeWidth={edge}/>
              <g transform="translate(0 -46)">
                <g transform={`rotate(${x})`}>
                  <g style={spin(6.5+scale*4)}>
                    {list(3,i=><path d="M0 0Q-4 -7 -3 -13L1 -31 1 -9Z" transform={`rotate(${120*i})`}
                      fill={url('foil')} stroke={p} strokeWidth={edge}/>)}
                  </g>
                </g>
                <circle r="2.9" fill="#fff" stroke={p} strokeWidth={sw}/>
              </g>
            </g>)}
          <path d="M0 53Q124 56 190 69Q239 78 320 64V84H0Z" fill={url('tower')}/>
          <path d="M0 62 156 73 320 80 216 94 0 89Z" fill={url('steel')} stroke={p} strokeWidth={edge}/>
          <path d="M0 69 284 82M0 77 266 85M0 84 239 90" stroke={p} strokeWidth={edge} opacity=".82"/>
          {list(13,i=>{
            const x=16+i*22;
            return <path d={`M${x} ${62+Math.min(x,156)*.07+Math.max(0,x-156)*.043}L${x*.75} ${89+x*.017}`} stroke={p} strokeWidth={edge} opacity=".72"/>;
          })}
          {lit('M0 62 156 73 320 80')}
          {star(156,73,3.5)}
        </>;
      case 'palace-gold': {
        const eave='M-91 -5Q-71 6 -48 -2T-19 -22H19Q31 -5 48 -2T91 -5Q73 14 0 13T-91 -5Z';
        const roof=<>
          <path d={eave} fill={url('steel')} stroke={p} strokeWidth={edge}/>
          {list(17,i=><path d={`M${(i-8)*2.25} -21Q${(i-8)*4.4} 2 ${(i-8)*9.1} ${10-((i-8)/4)**2}`} stroke={p} strokeWidth={edge*.8} opacity=".77"/>)}
          <path d="M-91 -5Q-81 9 0 10T91 -5M-23 -26Q-21 -21 0 -22T23 -26" stroke={p} strokeWidth={sw}/>
          <path d="M-74 9Q0 23 74 9" stroke={p} strokeWidth="2.7" strokeDasharray="2.5 2"/>
          <path d="M-5 -22 0 -32 5 -22Z" fill={p}/>
        </>;
        return <>
          {stars(14)}
          <path d="M0 54H50a7 7 0 0 1 14 0h27a6 6 0 0 0 0-12h-3a11 11 0 0 0-21 -5h-21a4 4 0 1 1 0-8h7M0 59H83M22 44H64a5 5 0 1 0 0-10" stroke={p} strokeWidth={edge} opacity=".75"/>
          <path d="M237 36h53a5 5 0 0 0 0-10h-2a11 11 0 0 0-22 0h-29a3 3 0 0 1 0-6h12M267 41h53" stroke={p} strokeWidth={edge} opacity=".58"/>
          <g transform="translate(170 34)">
            <rect x="-60" y="7" width="120" height="40" fill={bg} stroke={s} strokeWidth={edge}/>
            <rect x="-49" y="1" width="98" height="19" fill={url('pcb')}/>
            {list(9,i=><path d={`M${(i-4)*14} 6v41`} stroke={p} strokeWidth="2"/>)}
            <g transform="scale(.84 1)">{roof}</g>
            <g transform="translate(0 20) scale(1.25 .8)">{roof}</g>
            <path d="M-69 46H69L81 51H-81Z" fill={url('foil')}/>
            {star(0,-27,3.3)}
            {star(-112,17,2.9)}
          </g>
          <path d="M0 75H95M247 75H320M0 84H320" stroke={s} strokeWidth={edge}/>
          {list(17,i=><path d={`M${i*19} 74v7`} stroke={p} strokeWidth={edge}/>)}
          {lit('M0 80H320')}
          {reflections(85)}
        </>;
      }
      case 'polar-range': {
        const peak=(x:number,y:number,z:number)=>(
          <g transform={`translate(${x} ${y}) scale(${z})`}>
            <path d="M-144 80 -83 53 -64 33 -53 35 -26 20 0 0 23 19 32 17 58 42 112 76 132 82Z" fill={url('tower')}/>
            <path d="M-144 80 -83 53 -64 33 -53 35 -26 20 0 0 -27 49 -42 45 -89 73Z" fill={url('foil')}/>
            <path d="M0 0 23 19 32 17 58 42 112 76 53 51 30 27 27 42Z" fill={url('mist')}/>
            <path d="M0 0 -14 38 -37 55 -27 49ZM12 16 28 57 4 37ZM32 17 62 53 41 34Z" fill={s} opacity=".87"/>
            <path d="M-53 35 -26 20 0 0 -17 25 -15 17 -43 40 -31 27ZM-87 58 -64 33 -75 54ZM0 0 19 24 9 18 11 26Z" fill="#fff" opacity=".92"/>
            <path d="M-33 46 -74 67 -53 51 -58 45 -36 34ZM-64 33 -57 53 -71 50Z" fill={s}/>
            <path d="M-105 63 -64 33 -53 35 -26 20 0 0 23 19 32 17 58 42" stroke={p} strokeWidth={edge}/>
          </g>);
        return <>
          <path d="M0 16C94 77 175 -22 320 13V52C215 15 119 94 0 45Z" fill={url('mist')} opacity=".67"/>
          <path d="M0 42C94 85 192 -28 320 22V31C156 -8 85 95 0 49Z" fill={url('foil')} opacity=".54"/>
          {stars(36)}
          <g transform={landmark(243,30,.9)}>
            <circle r="25" fill={url('pool')} opacity={glow}/>
            <circle r="19" fill={url('foil')} stroke={p} strokeWidth={edge}/>
          </g>
          <g opacity=".72">{peak(29,32,.68)}{peak(231,45,.55)}</g>
          {peak(134,11,.97)}
          {peak(213,45,.51)}
          <path d="M0 69 32 58 76 73 132 61 176 70 235 73 262 62 320 80V100H0Z" fill={url('ridge')}/>
          <path d="M0 75 32 63 47 72 104 77 186 71 268 77 320 80" stroke={s} strokeWidth={sw}/>
          {lit('M0 87Q102 69 196 78T320 80')}
          {star(134,11,3.9)}
        </>;
      }
      case 'cloud-aisle': {
        const vanishingX=361;
        const racks=Array.from({length:7},(_,i)=>vanishingX*(1-.78**i));
        return <>
          <path d="M0 3 320 34V67L0 98Z" fill={url('well')} opacity=".55"/>
          <path d="M0 8 320 36M0 4 320 32M0 93 320 67M0 98 320 71" stroke={s} strokeWidth={edge}/>
          {racks.map((x,i)=>{
            const depth=1-x/vanishingX;
            return <g key={x} transform={`translate(${x} 50) scale(${depth}) skewY(5.4)`}>
              <path d="M2 -41H63V29L2 41Z" fill={bg} stroke={s} strokeWidth={sw}/>
              <path d="M63 -41 79 -36V17L63 29Z" fill={url('tower')} stroke={p} strokeWidth={edge}/>
              <path d="M7 -35V34M57 -35V24" stroke={p} strokeWidth="2.2" opacity=".7"/>
              {list(8,j=><g transform={`translate(11 ${-34+j*8.6}) skewY(${-1.46*j})`}>
                <rect width="41" height="5" fill={url('tower')} stroke={s} strokeWidth=".65"/>
                <path d="M3 2.5H24" stroke={p} strokeWidth="2" strokeDasharray="1 2.4" opacity=".55"/>
                <path d="M32 2.5H40" stroke={j%3?p:'#fff'} strokeWidth="2.4" strokeDasharray="2.4 1.1" style={pulse(1+(i+j)%4*.45)}/>
              </g>)}
              <path d="M66 -37V24" stroke={p} strokeWidth={sw}/>
            </g>;
          })}
          {lit('M0 99L286 70H320')}
          {lit('M0 1L286 29H320')}
          <path d="M48 98 295 75H320M48 2 295 24H320" stroke={p} strokeWidth={edge} opacity=".72"/>
          {star(286,70,4)}
          {star(286,29,3)}
        </>;
      }
      case 'express-rail':
        return <>
          <path d="M0 31H320V83H0Z" fill={url('well')}/>
          <path d="M0 9Q189 12 320 65M0 21Q183 22 320 65" stroke={p} strokeWidth={sw} opacity=".7"/>
          {list(14,i=>{
            const x=i*22;
            return <path d={`M${x} ${9+6*i/14+50*(i/14)**2}l12 12 10 -8`} stroke={p} strokeWidth={edge} opacity=".7"/>;
          })}
          <path d="M0 76H320L0 96ZM0 93 320 79V84L0 100Z" fill={url('steel')}/>
          <path d="M0 84H320M0 88H320" stroke={p} strokeDasharray="4 4" opacity=".44"/>
          {right ? <>
            {list(6,i=><g transform={`translate(${5+i*44} ${22+i*i}) scale(${1-i*.115} ${(54-i*i)/52})`}>
              <path d="M0 0H45L22 12V52H12V12Z" fill={url('steel')} stroke={p} strokeWidth={edge}/>
              <path d="M0 2H43M12 12H22" stroke={p} strokeWidth={1.5*sw}/>
            </g>)}
            <path d="M0 54 320 73 0 68Z" fill={url('foil')}/>
            <path d="M0 58 320 73M0 62 320 73" stroke={bg} strokeWidth="2"/>
            {flow('M320 70 0 54',104,2.6)}
          </> : <>
            <path d="M0 32H171C201 32 212 44 237 53S286 62 289 69Q290 76 249 76H0Z" fill={url('foil')} stroke={p} strokeWidth={edge}/>
            <path d="M0 32H171Q201 32 224 48Q187 37 147 36H0Z" fill="#fff"/>
            <path d="M0 42H169L191 56H0Z" fill={bg}/>
            {list(10,i=><rect x={4+i*16} y="44" width="12" height="9" rx="2" fill={url('tower')}/>)}
            <path d="M181 39Q207 38 237 54L251 59Q217 56 202 50Z" fill={bg}/>
            <path d="M0 62H161Q203 62 229 68H272Q264 74 244 77H0Z" fill={bg}/>
            <path d="M0 65H142Q203 65 239 74H0Z" fill={s}/>
            <path d="M0 58H137Q202 58 233 67" stroke="#fff" strokeWidth={sw}/>
            <path d="M250 61 282 66 264 66Z" fill="white"/>
            {star(272,65,4.3)}
          </>}
          {lit('M0 79H320')}
          {flow('M0 92 320 79',90,2.5,1.2)}
        </>;
    }
  }

  function base() {
    const top=c+span;
    const start=(y:number)=>`M${l} ${y}H${top}`;
    switch (variant) {
      case 'fire-plume':
        return <>
          <path d={`M${l} 82Q${c} 74 ${top} 82L${c} 94Z`} fill={url('flame')}/>
          <path d={`M${l} 85L${c} 97L${top} 85`} stroke={p} strokeWidth={edge}/>
          {glowLine(c,83,span)}
          <g transform={`translate(${c} 82)`}>
            <path d="M-35 0Q-16 -6 -7 0L0 -6 7 0Q16 -6 35 0L16 2 0 14 -16 2Z" fill={url('foil')} stroke={p} strokeWidth={edge}/>
            <path d="M-9 0 0 14 9 0 0 7Z" fill={bg}/>
            {star(0,-2,3.3)}
          </g>
        </>;
      case 'iris-array':
        return <>
          <path d={`M${l} 32l17 -20H${top-17}l17 20M${l} 65l17 16H${top-17}l17 -16`} stroke={url('span')} strokeWidth={sw}/>
          <path d={`M${l} 70l19 16H${top-19}l19 -16`} stroke={s} strokeWidth={sw}/>
          <path d={`M${l+38} 90H${top-38}`} stroke={p} strokeWidth="4" strokeDasharray="1 4"/>
          <path d={`M${c-9} 82h18l-9 11Z`} fill={p}/>
          {glowLine(c,82,span*.76)}
        </>;
      case 'palace-gold':
        return <>
          {lit(start(80))}
          <path d={start(84)} stroke={s} strokeWidth={sw}/>
          <path d={`M${l+10} 11H${top-10}`} stroke={p} strokeWidth={edge} opacity=".48"/>
          <g transform={`translate(${c} 81)`}>
            {list(7,i=>{
              const r=i===3?11:5;
              return <path transform={`translate(${(i-3)*17})`} d={`M-${r} 0L0 -${r} ${r} 0 0 ${r}Z`}
                fill={i===3?url('foil'):bg} stroke={p} strokeWidth={edge}/>;
            })}
            {star(0,0,4.8)}
          </g>
        </>;
      case 'cloud-aisle':
        return <>
          <path d={`M${l} 29  ${l+21} 11H${top-21}L${top} 29M${l} 70  ${l+21} 88H${top-21}L${top} 70`}
            stroke={s} strokeWidth={edge}/>
          <path d={`M${l} 70l28 13H${top-28}l28 -13`} stroke={url('span')} strokeWidth={sw}/>
          <path d={`M${c-48} 91h96`} stroke={p} strokeWidth="3" strokeDasharray="6 4"/>
          {glowLine(c,83,span*.84)}
        </>;
      case 'express-rail':
        return <>
          <path d={start(81)} stroke={url('steel')} strokeWidth="7"/>
          {lit(start(79))}
          {flow(start(83),235,2.6)}
          {glowLine(c,79,span)}
        </>;
      default: {
        const y=variant==='harbor-span'?79:80;
        const line=`M${l} ${y}Q${c} ${y+6} ${top} ${y}`;
        return <>
          <ellipse cx={c} cy={y+5} rx={span*1.37} ry="14" fill={url('pool')} opacity=".51"/>
          {lit(line)}
          {glowLine(c,y+3,span*1.24)}
          {star(c,y+3,4.3)}
          {variant==='harbor-span'&&<path d={`M${l} 84Q${c} 90 ${top} 84`} stroke={p} strokeWidth={edge} strokeDasharray="2 4"/>}
        </>;
      }
    }
  }

  const slotVisible=w*config.height/100>=650;
  const fade=['wind-valley','polar-range','harbor-span','express-rail'].includes(variant);
  return <>
    <defs>
      <linearGradient id={id+'-ridge'} x2="0" y2="1">
        <stop stopColor={s}/><stop offset=".62" stopColor={bg}/><stop offset="1" stopColor={bg} stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={id+'-fade'} gradientUnits="userSpaceOnUse" x1={variant==='polar-range'?232:273} x2="320">
        <stop stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </linearGradient>
      <mask id={id+'-mist-end'} maskUnits="userSpaceOnUse" x="-5" y="-5" width="330" height="110">
        <rect x="-5" y="-5" width="330" height="110" fill={url('fade')}/>
      </mask>
      <linearGradient id={id+'-steel'} x2="0" y2="1">
        <stop stopColor="#fff"/><stop offset=".12" stopColor={p}/><stop offset=".23" stopColor={s}/>
        <stop offset=".48" stopColor={bg}/><stop offset=".67" stopColor={s}/><stop offset=".76" stopColor={p}/>
        <stop offset=".82" stopColor={s}/><stop offset="1" stopColor={bg}/>
      </linearGradient>
      <linearGradient id={id+'-flame'} x2=".28" y2="1">
        <stop stopColor="#fff"/><stop offset=".19" stopColor={p}/><stop offset=".42" stopColor={s}/>
        <stop offset=".75" stopColor={bg}/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <g id={id+'-landscape'}>{scene(false)}</g>
    </defs>
    <ellipse cx={c} cy="54" rx={span*1.4} ry="52" fill={url('pool')} opacity=".18"/>
    {[false,true].map(right=>{
      const dim=slotVisible && (right ? config.rightText || config.showTime : config.leftText || config.showStatus);
      return <g key={String(right)} transform={`translate(${right?w:0} ${80*(1-compactScale)}) scale(${(right?-l:l)/320} ${compactScale})`}
        opacity={dim ? .46 : 1} strokeLinejoin="round" mask={fade?url('mist-end'):undefined}>
        {right&&variant==='express-rail' ? scene(true) : <use href={'#'+id+'-landscape'}/>}
      </g>;
    })}
    {fade&&<path d={`M${l*.78} 80H${w-l*.78}`} stroke={p} strokeWidth={edge} opacity=".7"/>}
    {base()}
  </>;
}

