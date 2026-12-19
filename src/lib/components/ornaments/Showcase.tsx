import type { ReactNode } from 'react';
import { Optics, spin } from './Optics';
import type { ArtProps } from './shared';

const carbon='#050D1E';
const repeat=(n:number, render:(i:number)=>ReactNode)=>Array.from({length:n},(_,i)=>render(i));
const mirror=(content:ReactNode)=><>{content}<g transform="scale(-1 1)">{content}</g></>;
const palette=(a:ArtProps)=>(key:string)=>'url(#'+a.uid+'-'+key+')';

function flare(a:ArtProps,x:number,y:number,size=1) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <use href={'#'+a.uid+'-star'} style={spin(a,2.9,'flash',x*.013)}/>
  </g>;
}

function sweep(a:ArtProps,d:string,period:number,length=18) {
  return <path d={d} stroke={a.ink} strokeLinecap="round" strokeWidth={a.step*1.3} pathLength="240"
    strokeDasharray={length+' '+(240-length)} style={spin(a,period,'trace',.19)}/>;
}

function Materials({a}:{a:ArtProps}) {
  const {p,s,uid:u,ink}=a;
  return <>
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-titanium'} x1=".24" x2=".6" y2=".86">
        <stop stopColor={ink}/><stop offset=".22" stopColor={p}/><stop offset=".48" stopColor={s}/>
        <stop offset=".54" stopColor={carbon}/><stop offset=".84" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <radialGradient id={u+'-globe'} cx=".31" cy=".23" r=".81">
        <stop stopColor={ink}/><stop offset=".28" stopColor={p}/><stop offset=".64" stopColor={s}/>
        <stop offset=".88" stopColor={carbon}/><stop offset="1" stopColor={s}/>
      </radialGradient>
      <linearGradient id={u+'-horizon'} x2="0" y2="1">
        <stop stopColor={s} stopOpacity="0"/><stop offset=".5" stopColor={s} stopOpacity=".85"/>
        <stop offset="1" stopColor={p}/>
      </linearGradient>
    </defs>
  </>;
}

// The two scissor wings sit behind a floating, bevelled lightning crystal.
export function Tempest(a:ArtProps) {
  const {p,s,n,ink,step:k,glow}=a,fill=palette(a);
  const bolt='M-4 -60H39L8 -10H34L-27 64 -9 10H-37Z';
  const lightning='M-100 -57 -85 -54 -83 -37 -63 -37 -56 -21 -39 -26 -26 -17';
  return <g className="dv-optics" strokeLinejoin="round">
    <Materials a={a}/>
    <g transform="translate(120 118)">
      <circle r="120" fill={fill('aura')} opacity={glow}/>
      <circle r="101" stroke={s} strokeDasharray="72 4 3 5" strokeWidth={k} opacity=".65"/>
      <g style={spin(a,37)}>
        {repeat(n,i=><path key={i} transform={`rotate(${360*i/n})`} d={i%3?'M0 88V94':'M0 86V97'}
          stroke={i%3?s:p} strokeWidth={k*(i%3?1:2)}/>)}
      </g>
      <path d="M-67 11 -33 -73 0 -93 33 -73 67 11 0 107Z" fill={fill('titanium')} stroke={p} strokeWidth={k}/>
      <path d="M-61 9 -28 -68 0 -81 29 -68 61 9 0 99Z" fill={carbon} stroke={s} strokeWidth={k}/>
      {mirror(<>
        <path d="M-116 -71 -65 -54 -27 -23 -26 43 -80 24Z" fill={fill('steel')} stroke={p} strokeWidth={k}/>
        {repeat(4,i=><g key={i} transform={`translate(${i*12} ${i*30}) scale(${1-i*.11} ${1-i*.08})`}>
          <path d="M-116 -73 -54 -54 -22 -25 -46 -14 -103 -48Z" fill={fill('titanium')} stroke={p} strokeWidth={k}/>
          <path d="M-116 -73 -75 -51 -46 -22 -102 -49Z" fill={s}/>
          <path d="M-116 -73 -54 -54 -38 -39 -69 -52Z" fill={p}/>
          <path d="M-116 -73 -59 -55 -69 -52Z" fill={ink}/>
          <path d="M-103 -52 -74 -40 -50 -24Z" fill={ink}/>
        </g>)}
        <path d="M-49 42 -29 70 -34 49 -12 77 -2 100Z" fill={fill('metal')}/>
        <path d="M-90 10 -77 24 -82 24 -65 54 -58 45 -46 77 -25 86 -21 91" stroke={p} strokeWidth={k}/>
      </>)}
      <circle r="54" fill={fill('steel')} stroke={fill('metal')} strokeWidth="6"/>
      <circle r="47" fill={carbon} stroke={s} strokeWidth="4.5"/>
      <circle r="43" stroke={p} strokeWidth={k*1.4} strokeDasharray="13 3.9"/>
      <circle r="38" fill={fill('aura')}/>
      <g style={spin(a,4.9,'float')}>
        <path d={bolt} transform="translate(4 5)" fill={s} stroke={carbon} strokeWidth={6}/>
        <path d={bolt} fill={fill('frost')} stroke={ink} strokeWidth={k*1.4}/>
        <path d="M39 -60 -18 -1 -37 10 -4 -60Z" fill={p}/>
        <path d="M39 -60 -4 -60 -37 10 0 -52Z" fill={ink}/>
        <path d="M34 -10 -3 1 -27 64Z" fill={p}/>
        <path d="M34 -10 -27 64 11 10Z" fill={ink}/>
        <path d="M-37 10 -9 10 -3 1Z" fill={s}/>
        {flare(a,30,-60,1.5)}
      </g>
      <g style={spin(a,2.8,'flash')}>
        {mirror(<>
          <path d={lightning} stroke={s} strokeWidth={k*4} opacity=".45"/>
          <path d={lightning} stroke={ink} strokeWidth={k}/>
          <path d="M-83 -37 -93 -22 -88 -22 -95 -8" stroke={p} strokeWidth={k*.76}/>
          {sweep(a,lightning,-1.6)}
        </>)}
      </g>
      {flare(a,-81,-39)}{flare(a,-15,69,.8)}{flare(a,72,24,.7)}
    </g>
  </g>;
}

export function Hivecore(a:ArtProps) {
  const {uid:u,p,s,step:k,n,ink,glow}=a,fill=palette(a);
  const hex='M0 -10 8.66 -5V5L0 10 -8.66 5V-5Z';
  const wing='M14 -4C21 -37 64 -77 101 -73Q129 -67 88 -25L24 -2Z';
  return <g className="dv-optics" strokeLinejoin="round">
    <Materials a={a}/>
    <defs>
      <pattern id={u+'-cells'} patternUnits="userSpaceOnUse" width="17.32" height="30">
        <path d={hex} stroke={p} strokeWidth=".75"/>
        <path d={hex} transform="translate(8.66 15)" stroke={p} strokeWidth=".75"/>
        <path d={hex} transform="translate(17.32 0)" stroke={p} strokeWidth=".75"/>
        <path d={hex} transform="translate(0 30)" stroke={p} strokeWidth=".75"/>
        <path d={hex} transform="translate(17.32 30)" stroke={p} strokeWidth=".75"/>
      </pattern>
    </defs>
    <g transform="translate(120 119)">
      <circle r="119" fill={fill('aura')} opacity={glow*.8}/>
      <path d={hex} transform="scale(11.3)" stroke={s} strokeWidth=".08" strokeDasharray="1 1.5" opacity=".76"/>
      <path d={hex} transform="scale(9.6)" stroke={p} strokeWidth=".09" fill={fill('cells')} fillOpacity=".13" opacity=".42"/>
      <g style={spin(a,-42)}>
        {repeat(n,i=><path key={i} transform={`rotate(${360*i/n})`} d="M-3 102H3L5 105H-5Z"
          opacity={i%3?.45:1} fill={p}/>)}
      </g>
      {mirror(<>
        <path d="M12 5 51 28 69 69 76 70M14 -10 66 6 100 -7M13 12 33 34 34 65 47 89" stroke={s} strokeWidth="3.7"/>
        <path d="M12 5 51 28 69 69M14 -10 66 6 100 -7M13 12 33 34 34 65 47 89" stroke={ink} strokeWidth={k}/>
        <circle cx="51" cy="28" r="5" fill={fill('globe')}/>
        <path d="M20 3 90 -16Q115 -22 103 3L85 26Q69 41 20 11Z" fill={fill('steel')} stroke={p} strokeWidth={k}/>
        <path d="M29 4 98 -7 79 23Z" fill={fill('horizon')} opacity=".7"/>
        <path d="M28 5 78 14 97 -7 63 10" stroke={p} strokeWidth={k}/>
        <path d={wing} fill={fill('titanium')} stroke={ink} strokeWidth={k*1.7}/>
        <path d={wing} fill={fill('cells')} fillOpacity=".54"/>
        <path d="M22 -15 53 -49 102 -68 66 -33 88 -25 23 -5Z" fill={carbon} opacity=".7"/>
        <path d="M22 -15 53 -49 102 -68 66 -33 88 -25 23 -5 66 -33 53 -49" stroke={p} strokeWidth={k}/>
        <path d="M95 -60 66 -34 42 -22Z" fill={ink}/>
        <path d="M23 -33 13 -66 44 -89" stroke={p} strokeWidth={k*1.65}/>
        <circle cx="44" cy="-89" r="4" fill={fill('globe')}/>
        {sweep(a,wing,4.7)}
      </>)}
      <path d="M0 108 -27 47 -25 12H25L27 47Z" fill={fill('metal')} stroke={s}/>
      <path d="M0 94Q-38 55 -23 8H23Q38 55 0 94Z" fill={carbon} stroke={p} strokeWidth={k}/>
      {repeat(4,i=><g key={i} transform={`translate(0 ${16+i*16}) scale(${[1,1,.86,.62][i]} 1)`}>
        <path d="M-25 0Q0 13 25 0L23 10Q0 23 -23 10Z" fill={fill('metal')} stroke={s} strokeWidth={k}/>
        <path d="M-25 0Q0 13 25 0" stroke={ink} strokeWidth={k}/>
      </g>)}
      <path d="M0 -42 30 -27 24 8 0 25 -24 8 -30 -27Z" fill={fill('metal')} stroke={p} strokeWidth={k}/>
      <path d="M0 -37 23 -23 18 4 0 18 -18 4 -23 -23Z" fill={carbon}/>
      <path d={hex} transform="translate(0 -8) scale(1.7)" fill={fill('globe')} stroke={p}/>
      <path d="M0 -71 21 -60 24 -40 0 -24 -24 -40 -21 -60Z" fill={fill('steel')} stroke={p} strokeWidth={k}/>
      {mirror(<>
        <path d="M0 -71 21 -60 16 -52 6 -47 0 -29Z" fill={fill('frost')}/>
        <path d="M3 -42 22 -56 18 -39 7 -35Z" fill={p} style={spin(a,2.2,'flash')}/>
        <circle cx="12" cy="-43" r="2.6" fill={ink}/>
        {flare(a,79,-66,.76)}
      </>)}
      {flare(a,1,-9,1.55)}
    </g>
  </g>;
}

// Dragon silhouette faces the pearl. Keep every whisker left of the text slot.
export function Loong(a:ArtProps) {
  const {p,s,n,ink,glow,step:k}=a,fill=palette(a);
  const panel='M91 33H431Q431 61 463 61V121Q431 121 431 149H91Z';
  const inner='M95 42H421Q421 69 453 69V113Q421 113 421 140H95Z';
  const cloud='M4 0H46Q55 0 55 -6C55 -21 37 -16 41 -8Q44 -4 48 -8M10 5H57Q73 3 64 -10Q61 -15 55 -11M0 10H78';
  const mane='M120 47Q90 16 64 19L82 32Q54 20 29 27L52 42Q22 36 6 59L31 55Q9 68 7 91L27 81Q7 108 26 134L27 109Q44 152 83 160Q62 141 74 123Q106 103 126 71Z';
  return <g className="dv-optics" strokeLinejoin="round">
    <Materials a={a}/>
    <ellipse cx="131" cy="91" rx="129" ry="86" fill={fill('aura')} opacity={glow}/>
    <path d={panel} transform="translate(0 5)" fill={s} stroke={s} strokeWidth="3"/>
    <path d={panel} fill={fill('titanium')} stroke={p} strokeWidth={k*2}/>
    <path d={inner} fill={carbon}/>
    <path d={inner} fill={s} opacity=".32" stroke={ink} strokeWidth={k}/>
    <path d="M135 50H414Q417 72 444 76V106Q417 111 414 132H145" stroke={p} strokeWidth={k*.78}/>
    {repeat(n,i=><path key={i} transform={`translate(${160+i*249/n} 38)`} d="M-2 0 0 -2 2 0 0 2Z" fill={p}/>)}
    <path d="M191 29H245M349 29H402M191 154H245M349 154H402" stroke={p} strokeWidth={k}/>
    <path d="M266 32Q284 30 299 19Q309 29 332 32M266 149Q284 151 299 162Q309 152 332 149" fill={fill('metal')} stroke={p}/>
    <path d="M418 90 431 77 444 90 431 103Z" fill={fill('titanium')} stroke={p} strokeWidth={k}/>
    <circle cx="431" cy="90" r="5" fill={fill('globe')}/>
    {sweep(a,panel,7)}
    <g stroke={p} strokeLinecap="round" strokeWidth={k*1.6}>
      <path d={cloud} transform="translate(158 26) scale(.73)"/>
      <path d={cloud} transform="translate(165 161) scale(1 -1)"/>
      <path d={cloud} transform="translate(397 30) scale(-.92 .7)"/>
    </g>
    <path d={mane} fill={fill('titanium')} stroke={p} strokeWidth={k}/>
    <path d="M91 45Q40 35 24 57Q47 43 72 53Q21 59 15 80Q36 62 47 69Q20 87 33 114Q33 93 62 79Q39 112 68 141Q60 107 103 93Z" fill={carbon} opacity=".66"/>
    <path d="M99 52Q80 48 64 58Q80 47 54 39Q87 36 101 43L112 39Z" fill={p}/>
    <path d="M80 84C18 120 91 185 121 133Q79 144 112 104Z" fill={s} stroke={p} strokeWidth={k}/>
    {repeat(5,i=><path key={i} transform={`translate(${73+i*5} ${103+i*7}) rotate(${32-i*12})`}
      d="M0 0Q11 11 24 2Q13 17 0 0Z" fill={p}/>)}
    <path d="M85 60 56 42 33 39 65 37Q43 29 39 7L57 22 65 9 66 26 84 35 81 18 91 25 95 46Z" fill={fill('frost')} stroke={p} strokeWidth={k}/>
    <path d="M102 46 96 24 76 5 97 12 112 28 130 13 121 38Z" fill={fill('metal')} stroke={p} strokeWidth={k}/>
    <path d="M74 72Q81 40 118 39L110 46 131 43 128 52Q135 63 147 68L158 64 170 74 162 89 139 89 125 82 106 91 118 103 153 110 139 121Q92 121 65 92Z" fill={fill('titanium')} stroke={p} strokeWidth={1.8*k}/>
    <path d="M112 81Q148 89 159 89L119 88 104 94 151 108 135 111 90 95Z" fill={carbon}/>
    <path d="M130 84 133 99 140 87M150 89 151 96 156 88M128 105 133 98 137 107" fill={ink}/>
    <path d="M67 73 42 74 58 59 38 61 54 49Q75 48 87 58ZM85 91Q60 97 46 122L52 97 30 102Q57 77 79 75Z" fill={fill('metal')} stroke={p}/>
    <path d="M76 56Q105 50 123 75L100 72Z" fill={carbon}/>
    <path d="M73 40Q104 48 125 71L97 56 86 58Z" fill={ink}/>
    <path d="M93 62 115 70 101 71Z" fill={ink}/><circle cx="103" cy="67" r="2.9" fill={s}/>
    <path d="M139 72 163 72 156 80 148 80Z" fill={p}/><path d="M147 73 155 75 160 72Z" fill={carbon}/>
    <path d="M136 80C106 79 107 124 53 121Q18 112 9 144M155 78C182 81 194 43 169 48Q151 55 166 61" stroke={p} strokeWidth={k*1.6}/>
    <path d="M140 113Q154 141 130 149L154 143 149 160Q179 141 157 113Z" fill={fill('frost')}/>
    <g style={spin(a,4.1,'float')}>
      <ellipse cx="185" cy="104" rx="30" ry="33" fill={fill('aura')} opacity={glow}/>
      <circle cx="185" cy="104" r="14" fill={fill('globe')} stroke={p} strokeWidth={k}/>
      {flare(a,180,99,.86)}
    </g>
    {flare(a,105,66,.64)}{flare(a,429,88,.79)}
  </g>;
}

export function Emerald(a:ArtProps) {
  const {uid:u,p,s,n,ink,step:k,glow}=a,fill=palette(a);
  const slot='M109 29H352L392 43Q463 43 463 91Q463 139 394 139L353 151H98Z';
  const orbit='M-100 0A100 22 0 0 0 100 0';
  return <g className="dv-optics">
    <Materials a={a}/>
    <defs>
      <clipPath id={u+'-meridian'}><circle r="65"/></clipPath>
      <linearGradient id={u+'-shadow'} x1=".3" x2=".66" y2=".92">
        <stop stopColor={p} stopOpacity=".03"/><stop offset=".5" stopColor={s} stopOpacity="0"/>
        <stop offset="1" stopColor={carbon} stopOpacity=".93"/>
      </linearGradient>
    </defs>
    <path d={slot} fill={carbon} stroke={fill('metal')} strokeWidth={k*2}/>
    <path d={slot} fill={fill('horizon')} opacity=".31"/>
    <path d="M148 39H348L387 50Q455 50 455 91Q455 132 387 132L348 141H148" stroke={p} strokeWidth={k}/>
    <path d="M436 49Q472 59 472 90Q472 123 435 134" stroke={s} strokeWidth={k*3}/>
    <path d="M142 23H288L324 12M195 153H249L268 164H350" stroke={p} strokeWidth={k} opacity=".8"/>
    <circle cx="324" cy="12" r="3.5" fill={fill('globe')}/>
    {sweep(a,slot,6)}
    <path d="M228 124Q313 128 393 124" stroke={p} strokeWidth={k} strokeDasharray="5 5"/>
    {repeat(3,i=><circle key={i} cx="428" cy="90" r={15-i*5} stroke={p} strokeWidth={k}
      opacity={.5+i*.25} strokeDasharray="4 3"/>)}
    {flare(a,428,90,.69)}
    <g transform="translate(102 89) rotate(-23)">
      <ellipse rx="105" ry="89" fill={fill('aura')} opacity={glow}/>
      {repeat(n,i=>{
        const t=i*Math.PI*2/n;
        return <circle key={i} cx={Math.cos(t)*(80+i%4*5)} cy={Math.sin(t)*(72+i%5*2)}
          r={.8+i%4*.32} fill={i%3?p:ink} style={spin(a,2+i%3,'flash',i*.13)}/>;
      })}
      <g style={spin(a,5.5,'float')}>
        <ellipse rx="100" ry="22" stroke={fill('metal')} strokeWidth={k*3}/>
        <ellipse rx="85" ry="17" stroke={p} strokeWidth={k}/>
        <circle r="65" fill={fill('globe')} stroke={p} strokeWidth={k}/>
        <g clipPath={fill('meridian')}>
          {repeat(21,i=><path key={i} d={`M-70 ${-61+i*6}q70 ${22-i*.7} 140 1`}
            stroke={[ink,p,carbon,s][i%4]} opacity={i%2?.18:.28} strokeWidth={i%4===2?6:2}/>)}
          <ellipse cx="-15" cy="-21" rx="18" ry="5.8" fill={ink} opacity=".52"/>
          <ellipse cx="-15" cy="-21" rx="11" ry="3" fill={s}/>
          <circle r="65" fill={fill('shadow')}/>
          <path d="M-70 7Q-9 49 66 20" stroke={carbon} opacity=".48" strokeWidth="7"/>
        </g>
        <path d={orbit} stroke={fill('metal')} strokeWidth={k*4}/>
        <path d={orbit} stroke={ink} strokeWidth={k}/>
        <path d="M-85 0A85 17 0 0 0 85 0M-89 0A89 19 0 0 0 89 0" stroke={p} strokeWidth={k}/>
        {sweep(a,orbit,3.9,24)}
        {flare(a,-68,16,1.23)}{flare(a,86,11,.81)}
      </g>
      <g style={spin(a,36)}>
        <circle cx="45" cy="-64" r="10" fill={fill('globe')} stroke={p}/>
        <circle cx="-68" cy="35" r="6.5" fill={fill('globe')}/>
      </g>
    </g>
    {flare(a,332,141)}
  </g>;
}

export function Glacier(a:ArtProps) {
  const {uid:u,p,s,n,ink,step:k,glow}=a,fill=palette(a);
  const summit=(x:number,y:number,size:number,flip=1)=><g transform={`translate(${x} ${y}) scale(${flip*size} ${size})`}>
    <path d="M-125 89 -74 63 -46 42 -38 44 0 0 17 21 27 19 57 52 72 55 111 89Z" fill={fill('frost')}/>
    <path d="M0 0 17 21 27 19 57 52 72 55 111 89H-20L2 47 -5 39Z" fill={s}/>
    <path d="M8 16 15 31 34 37 27 22 57 55 81 78 26 63Z" fill={carbon} opacity=".63"/>
    <path d="M-25 39 0 0 -5 39 -13 34 -31 64 -44 58 -78 75Z" fill={ink}/>
    <path d="M-89 76 -46 42 -38 44 0 0 -40 51 -44 48Z" fill={ink}/>
    <path d="M-31 69 0 42 -25 88H-60ZM19 57 48 89 16 81Z" fill={s}/>
    <path d="M33 67 14 43 51 69ZM-43 46 -78 77 -106 83Z" fill={carbon} opacity=".43"/>
    <path d="M-16 23 -3 6 -10 31 -21 49Z" fill={p}/>
    <path d="M0 0 -5 39 2 47 -20 89M27 19 35 39 52 53" stroke={ink} strokeWidth={k*.72}/>
  </g>;
  return <g className="dv-optics">
    <Materials a={a}/>
    <defs>
      <linearGradient id={u+'-lake'} x2="0" y2="1"><stop stopColor={p}/><stop offset=".32" stopColor={s}/><stop offset="1" stopColor={carbon} stopOpacity="0"/></linearGradient>
      <clipPath id={u+'-shelf'}><path d="M8 105H592L427 159H132Z"/></clipPath>
      <g id={u+'-mountains'}>
        <path d="M7 105 85 77 100 82 165 48 190 69 211 60 303 89 439 52 476 77 506 71 595 105Z" fill={s} opacity=".7"/>
        {summit(174,41,.72,-1)}{summit(368,35,.79)}{summit(443,61,.49,-1)}
        {summit(273,12,1.05)}{summit(107,72,.37)}{summit(330,66,.44,-1)}
        <path d="M13 105 94 92 122 95 206 81 236 85 271 78 313 90 358 85 411 95 489 89 593 105Z" fill={fill('steel')}/>
        {repeat(25,i=><path key={i} d="M-13 0V-13L0 -17 13 -15V0Z" fill={i%3?p:s} opacity=".72"
          transform={`translate(${84+i*18} 105) scale(1 ${.28+.36*(1+Math.sin(i*5))})`}/>)}
      </g>
    </defs>
    <ellipse cx="306" cy="76" rx="287" ry="77" fill={fill('aura')} opacity={glow}/>
    {repeat(n,i=><g key={i} transform={`translate(${65+i*470/n} 83)`} opacity={.34+.23*Math.sin(i*7)}>
      <path d={`M0 0l12 ${-34-19*Math.cos(i*8/n)}l8 8L0 0Z`} fill={fill('horizon')} style={spin(a,6,'flash',i/n)}/>
      <circle cx="10" cy={-42-(i*37%34)} r={i%5?.9:1.75} fill={p}/>
    </g>)}
    <circle cx="388" cy="44" r="29" fill={fill('frost')}/>
    <circle cx="388" cy="44" r="36" stroke={p} strokeWidth={k} strokeDasharray="2 3" opacity=".7"/>
    <use href={'#'+u+'-mountains'}/>
    <g clipPath={fill('shelf')}>
      <path d="M0 105H600V160H0Z" fill={fill('lake')} opacity=".68"/>
      <use href={'#'+u+'-mountains'} transform="translate(0 168) scale(1 -.6)" opacity=".57"/>
      {repeat(n,i=><path key={i} d={`M${100+i*107%386} ${107+i*31%41}h${12+i*19%48}`} opacity={.23+i%4*.17} stroke={i%2?p:ink} strokeWidth={k*.68}/>)}
    </g>
    <path d="M7 105H593" stroke={p} strokeWidth={k}/>
    {sweep(a,'M7 105H593',6,26)}
    {[[98,125,1],[422,139,.72],[494,118,.52],[236,145,.45]].map(([x,y,r])=>
      <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
        <path d="M-29 -2 18 -8 55 0 -8 6Z" fill={ink}/>
        <path d="M-29 -2 -8 6 55 0 41 7 -9 13 -29 5Z" fill={fill('frost')}/>
      </g>)}
    {flare(a,272,14,1.6)}{flare(a,159,102)}{flare(a,387,106,1.25)}
  </g>;
}

export function Synth(a:ArtProps) {
  const {uid:u,p,s,n,step:k,glow}=a,fill=palette(a);
  const palm=(x:number,y:number,scale:number,flip:number)=><g transform={`translate(${x} ${y}) scale(${scale*flip} ${scale})`}>
    <path d="M-30 98Q2 48 -1 0Q10 49 -19 98Z" fill={carbon} stroke={s}/>
    {[-96,-60,-29,0,33,72,107,143].map((r,i)=><path key={r} d="M0 1Q17 -31 48 -7L39 -9 37 -6 29 -11 32 -6 23 -10 24 -6 15 -7 19 -4Z"
      transform={`rotate(${r}) scale(${.77+i%3*.18})`} fill={carbon} stroke={p} strokeWidth={k*.61}/>)}
  </g>;
  return <g className="dv-optics">
    <Materials a={a}/>
    <defs>
      <clipPath id={u+'-sun'}><circle cx="300" cy="65" r="59"/></clipPath>
      <clipPath id={u+'-grid'}><path d="M5 106H595L476 156H124Z"/></clipPath>
      <linearGradient id={u+'-dusk'} x2="0" y2="1">
        <stop stopColor="#FFF2B1"/><stop offset=".29" stopColor={p}/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <pattern id={u+'-lit'} patternUnits="userSpaceOnUse" width="9" height="11">
        <path d="M1 1H4M5 6H8M5 2H7" stroke={p} strokeWidth="1.75"/>
      </pattern>
    </defs>
    <ellipse cx="300" cy="82" rx="299" ry="81" fill={fill('aura')} opacity={glow*.92}/>
    <path d="M12 104Q105 66 182 82T311 72Q414 39 589 105Z" fill={fill('horizon')} opacity=".66"/>
    <g clipPath={fill('sun')}>
      <path d="M240 5H360V39H240ZM240 40H360V49H240ZM240 51H360V60H240ZM240 63H360V70H240ZM240 74H360V80H240ZM240 85H360V90H240ZM240 96H360V101H240Z" fill={fill('dusk')}/>
    </g>
    <circle cx="300" cy="65" r="64" stroke={p} strokeWidth={k*.67} opacity=".5"/>
    {repeat(2,side=><g key={side} transform={side?'translate(600 0) scale(-1 1)':undefined}>
      {repeat(13,i=>{
        const h=(i===7?71:i===10?50:8+(17*i+side*7)%29);
        return <g key={i} transform={`translate(${36+19*i} 106)`}>
          <path d={`M0 0v-${h}h20v${h}Z`} fill={carbon} stroke={s} strokeWidth={k*.8}/>
          <path d={`M1 -${h}h18v${h}H1Z`} fill={fill('lit')} opacity={i%2?.64:.32}/>
          <path d={`M1 -${h}h8M19 -${h}v${h}`} stroke={p} strokeWidth={k}/>
          {h>44&&<path d={`M6 -${h}v-9h3v-13m5 22v-9h-5`} stroke={p} strokeWidth={k}/>}
        </g>;
      })}
    </g>)}
    <g clipPath={fill('grid')}>
      <path d="M0 106H600V158H0Z" fill={carbon}/>
      {repeat(n+1,i=><path key={i} d={`M${300+(i/n-.5)*590} 106L${300+(i/n-.5)*2050} 163`} stroke={s} strokeWidth={k}/>)}
      {repeat(7,i=><path key={i} d={`M0 ${106+i*i*1.33}H600`} stroke={p} strokeOpacity=".8" strokeWidth={k}/>)}
      <ellipse cx="300" cy="106" rx="175" ry="48" fill={fill('aura')} opacity={glow}/>
    </g>
    {palm(101,45,.95,-1)}{palm(471,33,1.05,1)}{palm(519,69,.51,1)}
    <path d="M8 106H592" stroke={p} strokeWidth={k*1.6}/>
    {sweep(a,'M8 106H592',4.3,19)}
    {flare(a,175,14,.92)}{flare(a,341,24,1.24)}{flare(a,100,105)}{flare(a,300,106,1.9)}{flare(a,437,72,.6)}
  </g>;
}
