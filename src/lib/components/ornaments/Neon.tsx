import type { ReactNode } from 'react';
import type { ArtProps } from './shared';
import { Optics, spin } from './Optics';

const night='#041026';
const paint=(a:ArtProps)=>(key:string)=>'url(#'+a.uid+'-'+key+')';
const repeat=(n:number,element:(index:number)=>ReactNode)=>Array.from({length:n},(_,i)=>element(i));
const stars=(a:ArtProps,coords:number[][])=>coords.map(([x,y,r=1],i)=>
  <g key={i} transform={`translate(${x} ${y}) scale(${r})`}><use href={'#'+a.uid+'-star'} style={spin(a,2+i*.27,'flash',i*.37)}/></g>);
function trail(a:ArtProps,d:string,seconds:number,size=10) {
  return <path d={d} fill="none" stroke={a.ink} strokeWidth={1.6*a.step} pathLength="240" strokeLinecap="round"
    strokeDasharray={size+' '+(240-size)} style={spin(a,seconds,'trace',.2+seconds*.13)}/>;
}

function Coating({a}:{a:ArtProps}) {
  const {p,s,ink,uid:u}=a;
  return <>
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-ice'} x1=".25" y1="0" x2=".45" y2="1">
        <stop stopColor={ink}/><stop offset=".23" stopColor={p}/><stop offset=".51" stopColor={s}/>
        <stop offset=".66" stopColor={night}/><stop offset=".95" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <linearGradient id={u+'-ray'}>
        <stop stopColor={s} stopOpacity="0"/><stop offset=".54" stopColor={s}/><stop offset=".84" stopColor={p}/><stop offset="1" stopColor={ink}/>
      </linearGradient>
      <linearGradient id={u+'-foil'} x2=".92" y2=".4">
        <stop stopColor={ink}/><stop offset=".11" stopColor={p}/><stop offset=".37" stopColor={s}/>
        <stop offset=".6" stopColor={night}/><stop offset=".84" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <radialGradient id={u+'-pearl'} cx=".32" cy=".24" r=".81">
        <stop stopColor="white"/><stop offset=".17" stopColor={p}/><stop offset=".61" stopColor={s}/>
        <stop offset=".87" stopColor={night}/><stop offset="1" stopColor={p}/>
      </radialGradient>
    </defs>
  </>;
}

// Three different housings leave the same 207-unit text aperture. Keep the
// facet bevels outside it, including with a custom two-line label.
function Plaque({a,form}:{a:ArtProps;form:'crystal'|'leaf'|'city'}) {
  const {p,s,ink,uid:u,glow,step:k}=a,fill=paint(a);
  const leaf=form==='leaf',city=form==='city';
  const shell=leaf?'M81 94Q101 38 186 38H469Q469 145 351 145H162Q114 145 81 94Z':
    city?'M94 89 148 34H310L324 42H445L470 66V128L452 146H133Z':
    'M98 90 152 36H417L470 87 429 143H140Z';
  const inner=leaf?'M118 100Q147 47 197 47H459Q450 136 347 136H156Z':
    city?'M110 84 156 43H307L321 51H439L461 71V124L447 137H143Z':
    'M117 92 160 45H413L458 88 423 134H151Z';
  const accents=leaf?'M165 44Q301 44 465 43Q464 110 400 131':'M170 40H285M322 141H425';
  return <>
    <Coating a={a}/>
    <defs>
      <linearGradient id={u+'-plate'} x2="0" y2="1">
        <stop stopColor={s}/><stop offset=".17" stopColor={s} stopOpacity=".36"/>
        <stop offset=".56" stopColor={night} stopOpacity=".8"/><stop offset=".94" stopColor={s} stopOpacity=".38"/><stop offset="1" stopColor={p}/>
      </linearGradient>
    </defs>
    <ellipse cx="208" cy="90" rx="207" ry="88" fill={fill('aura')} opacity={glow*.73}/>
    <path d={shell} transform="translate(0 5)" fill={fill('foil')} stroke={s} strokeWidth={k}/>
    <path d={shell} fill={fill('metal')} stroke={p} strokeWidth={k}/>
    <path d={inner} fill={night} stroke={ink} strokeWidth={k*.8}/>
    <path d={inner} fill={fill('plate')}/>
    <path d={accents} stroke={ink} strokeWidth={k*2}/>
    <path d={shell} stroke={s} strokeDasharray="2 5" opacity=".5" transform="translate(0 -5)" strokeWidth={k}/>
    {trail(a,shell,5.75,16)}
    {!leaf&&<>
      <path d="M143 32H222L237 23H302M200 154H356L365 149H410" stroke={p} opacity=".63" strokeWidth={k}/>
      <path d="M248 23H294M266 154H308" stroke={p} strokeWidth={k*3}/>
      <path d="M167 125H403" stroke={p} strokeDasharray="2 4" strokeWidth={k} opacity=".49"/>
      {repeat(3,i=><path key={i} d="M0 -9 5 0 0 9H4L9 0 4 -9Z" transform={`translate(${409+i*10} 90)`} fill={p}
         style={spin(a,1.65,'flash',i/3)}/>)}
    </>}
  </>;
}

export function Quantum(a:ArtProps) {
  const {p,s,ink,step:k,n,uid:u,glow}=a,fill=paint(a);
  return <g className="dv-optics">
    <Plaque a={a} form="crystal"/>
    <defs>
      <g id={u+'-shard'} strokeLinejoin="round">
        <path d="M0 -129 24 -105 23 -17 6 1 -16 -3 -28 -22 -24 -95Z" fill={fill('ice')} stroke={p} strokeWidth={1.5*k}/>
        <path d="M-24 -95 0 -129 6 -85Z" fill={ink}/>
        <path d="M6 -85 0 -129 24 -105Z" fill={p}/>
        <path d="M6 -85 24 -105 23 -17 6 1Z" fill={fill('foil')}/>
        <path d="M-24 -95 6 -85 6 1 -16 -3Z" fill={fill('frost')} opacity=".72"/>
        <path d="M-24 -95 6 -85 -20 -39Z" fill={s} opacity=".46"/>
        <path d="M-24 -95 6 -85 24 -105M6 -85V1" stroke={ink} strokeWidth={k*1.3}/>
        <path d="M-14 -91 -5 -88 -14 -26Z" fill={ink} opacity=".62"/>
        <path d="M7 -47 19 -69 22 -16 7 -1Z" fill={p} opacity=".57"/>
      </g>
    </defs>
    <ellipse cx="98" cy="92" rx="94" ry="86" fill={fill('aura')} opacity={glow}/>
    <ellipse cx="97" cy="141" rx="86" ry="28" fill={fill('steel')} stroke={p} strokeWidth={k*1.3}/>
    <ellipse cx="97" cy="141" rx="81" ry="24" stroke={p} strokeDasharray={`2 ${220/n}`} strokeWidth={k*2}/>
    <ellipse cx="97" cy="133" rx="70" ry="22" fill={fill('metal')} stroke={ink} strokeWidth={k}/>
    <ellipse cx="97" cy="132" rx="60" ry="19" fill={night}/>
    {[[101,121,34,.75],[88,127,-33,.78],[102,140,-4,1],[74,135,-55,.55],[119,140,44,.62],[89,147,-18,.6],[103,145,16,.47]].map(([x,y,t,z],i)=>
      <use key={i} href={'#'+u+'-shard'} transform={`translate(${x} ${y}) rotate(${t}) scale(${z})`}/>)}
    <ellipse cx="99" cy="135" rx="77" ry="14" fill={fill('hot')} opacity={glow}/>
    {stars(a,[[94,13,1.3],[101,54],[48,62,.85],[143,83],[154,137],[416,38]])}
  </g>;
}

export function Biosphere(a:ArtProps) {
  const {p,s,ink,n,step:k,glow}=a,fill=paint(a);
  const leaf='M90 149C15 141 8 90 14 54Q72 53 91 121Z';
  const top='M92 150C72 90 94 26 183 11C181 103 138 141 92 150Z';
  const vein='M90 149Q90 94 166 29M90 149Q64 91 23 64';
  return <g className="dv-optics">
    <Plaque a={a} form="leaf"/>
    <circle cx="94" cy="90" r="82" stroke={s} strokeOpacity=".65" strokeDasharray="93 45 4 6" strokeWidth={k}/>
    <circle cx="94" cy="90" r="76" fill={fill('aura')} opacity={glow}/>
    <path d={leaf} fill={fill('frost')} stroke={p} strokeWidth={k}/>
    <path d="M14 54Q76 57 92 140Q56 91 14 54" fill={fill('foil')}/>
    <path d={top} fill={fill('frost')} stroke={p} strokeWidth={k}/>
    <path d="M92 150C111 132 154 117 183 11Q102 78 92 150" fill={fill('foil')}/>
    <path d="M92 150Q93 60 183 11Q107 22 91 105" fill={p} opacity=".35"/>
    <path d="M100 111Q134 104 161 77M113 86Q146 80 168 61M126 66 157 51M112 88Q106 69 115 52M71 114 33 102M54 88 47 69"
      stroke={p} strokeWidth={k*1.25} strokeLinecap="round"/>
    <path d={vein} stroke={ink} strokeWidth={k*2}/>
    {trail(a,vein,4)}
    <path d="M124 60Q130 48 144 42L139 57A9 9 0 1 1 124 60" fill={fill('pearl')} stroke={p}/>
    <g style={spin(a,4.9,'float')}>
      <path d="M90 70Q121 111 121 124A31 31 0 0 1 59 124Q59 110 90 70Z" fill={fill('pearl')} stroke={ink} strokeWidth={k*1.5}/>
      <path d="M69 117Q75 103 88 86 86 100 78 113Q69 126 69 117" fill={ink}/>
      <path d="M72 137Q95 157 110 126" fill={p} opacity=".78"/>
    </g>
    <path d="M117 143Q216 174 251 136M405 116Q411 74 451 61Q446 101 405 116Z" fill={fill('frost')} opacity=".82"/>
    <path d="M403 122Q412 105 446 70" stroke={p} strokeWidth={k}/>
    {repeat(n,i=>{
      const angle=(i*3.88),radius=67+(i*19)%16;
      return <circle key={i} cx={94+Math.cos(angle)*radius} cy={91+Math.sin(angle)*radius} r={.67+i%4*.36} fill={ink} style={spin(a,3,'flash',i/n)}/>;
    })}
    {stars(a,[[68,117],[180,13,.92],[423,46,.78],[39,110]])}
  </g>;
}

export function Twin(a:ArtProps) {
  const {p,s,n,ink,step:k,glow}=a,fill=paint(a);
  function block(x:number,y:number,w:number,h:number,key:number) {
    const d=w*.47;
    const lines=Math.max(2,Math.round((h-5)/Math.max(4,98/n)));
    const hatch=Array.from({length:lines},(_,i)=>`M${-w+2} ${-d+4+i*(h-6)/lines}l${w-2} ${d-1} ${w-2} ${1-d}`).join('');
    return <g transform={`translate(${x} ${y-h})`} key={key}>
      <path d={`M${-w} ${-d}L0 0V${h}L${-w} ${h-d}Z`} stroke={s} strokeWidth={k} fill={fill('foil')}/>
      <path d={`M${w} ${-d}L0 0V${h}L${w} ${h-d}Z`} fill={fill('steel')} stroke={p} strokeWidth={k}/>
      <path d={hatch} stroke={p} strokeWidth={k*1.28} opacity=".86"/>
      <path d={`M${-w*.62} ${-d*.62}v${h}M${w*.47} ${-d*.47}v${h}M${w*.72} ${-d*.72}v${h}`} stroke={night} strokeWidth={k*.87}/>
      <path d={`M0 0v${h}`} stroke={ink} strokeWidth={k}/>
      <path d={`M${-w} ${-d} 0 ${-2*d} ${w} ${-d} 0 0Z`} fill={p} stroke={ink} strokeWidth={k}/>
      <path d={`M${-w*.73} ${-d} 0 ${-1.73*d} ${w*.73} ${-d} 0 ${-.27*d}Z`} fill={s}/>
    </g>;
  }
  const deck='M6 125 94 88 187 122 106 165Z';
  return <g className="dv-optics">
    <Plaque a={a} form="city"/>
    <ellipse cx="99" cy="115" rx="96" ry="60" fill={fill('aura')} opacity={glow}/>
    <path d="M6 125V133L106 174 187 131V122" fill={fill('foil')} stroke={s} strokeWidth={k}/>
    <path d={deck} fill={night} stroke={p} strokeWidth={k*1.6}/>
    <path d="M15 125L100 92 176 123 105 159Z" fill={s} fillOpacity=".49" stroke={p}/>
    {trail(a,deck,4.1,27)}
    {[[52,120,22,53],[92,118,23,84],[130,130,17,61],[152,125,14,28],[82,142,21,59],[42,132,14,23],[110,151,15,31]].map(([x,y,w,h],i)=>block(x,y,w,h,i))}
    <path d="M92 22V5M88 22V16M52 57V47M130 60V44" stroke={p} strokeWidth={k*1.4}/>
    {stars(a,[[92,7],[52,46],[130,44],[109,164],[438,49]])}
  </g>;
}

// Star streaks and the track have a vanishing point just beyond the nose.
function Contrails({a,road=false}:{a:ArtProps;road?:boolean}) {
  const {p,s,n,ink,glow,step:k}=a, fill=paint(a);
  return <>
    <Coating a={a}/>
    <ellipse cx="272" cy="84" rx="266" ry="75" fill={fill('aura')} opacity={glow*.53}/>
    {repeat(n,i=>{
      const x=4+(i*81)%189;
      const y=5+(i*113)%149;
      const d=`M${x} ${y}L${Math.min(590,x+128+i*43%397)} ${road?y-1:68+(y-68)*.47}`;
      return <g key={i}>
        <path d={d} stroke={i%3?s:p} strokeWidth={(i%3+.6)*k*.65} opacity={.12+i%5*.086}/>
        {i%4===1&&<path d={d} stroke={ink} strokeOpacity=".7" strokeWidth={k*.85} pathLength="240" strokeDasharray="10 230" style={spin(a,-1.5-i*.035,'trace',i*.27)}/>}
      </g>;
    })}
  </>;
}

export function Warp(a:ArtProps) {
  const {p,s,ink,step:k,glow}=a,fill=paint(a);
  const body='M208 76Q307 63 391 56Q434 30 476 43L565 53Q595 57 581 61L414 95 241 109Z';
  function engine(x:number,y:number,z:number) {
    return <g transform={`translate(${x} ${y}) scale(${z})`}>
      <path d="M-196 1 -37 -7 -8 -12 16 -9V10L-33 8Z" fill={fill('ray')}/>
      <path d="M-187 3 -37 -1 14 -5V5Z" fill={fill('ray')} opacity=".84"/>
      <path d="M-84 1 -17 -3 18 -2V3Z" fill={ink}/>
      <path d="M4 -12 59 -15 109 -8 130 -1 99 11 54 14 5 11Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M9 -7 51 -8 64 -3 119 -2 87 6 25 7Z" fill={night}/>
      <path d="M9 -1H54L65 1H116M66 -8H89" stroke={p} strokeWidth={k*1.6}/>
      {repeat(5,i=><path key={i} transform={'translate('+(10+i*6)+' 0)'} d="M0 -10 3 -10V9H0Z" fill={fill('frost')}/>)}
      <ellipse rx="6" ry="14" fill={s} stroke={p} strokeWidth={k*1.5}/>
      <ellipse rx="4" ry="11" fill={ink}/>
      <ellipse rx="34" ry="23" fill={fill('hot')} opacity={glow}/>
      <g style={spin(a,1.2,'flash')}><ellipse rx="89" ry="6" fill={fill('hot')}/></g>
    </g>;
  }
  return <g className="dv-optics">
    <Contrails a={a}/>
    <g style={spin(a,5.6,'float')}>
      <path d="M304 67 176 18 288 20 445 61Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M179 18 280 22 365 47 251 32Z" fill={ink}/>
      <path d="M197 21H278L302 28H208Z" fill={s}/>
      {engine(224,38,.86)}
      <path d="M269 78 216 10 242 13 337 64Z" fill={fill('foil')} stroke={p} strokeWidth={k}/>
      <path d="M216 10 242 13 316 55 273 40Z" fill={p}/>
      <path d="M244 20 280 42 251 35Z" fill={s}/>
      <path d={body} fill={fill('ice')} stroke={p} strokeWidth={k*1.25}/>
      <path d="M288 75Q362 74 398 56Q435 30 476 43L564 53 464 54 379 81Z" fill={ink} opacity=".91"/>
      <path d="M409 58Q440 25 488 48L508 55 434 70Z" fill={fill('steel')} stroke={p} strokeWidth={k}/>
      <path d="M424 54Q447 35 484 48L494 54 442 57Z" fill={fill('frost')}/>
      <path d="M437 43 442 57 449 65M435 70 412 59" stroke={night} strokeWidth={k*2.2}/>
      <path d="M334 91 449 77 464 72 531 62 490 76 415 94 260 105Z" fill={night}/>
      <path d="M429 83 534 64 571 60 525 67 500 73Z" fill={ink}/>
      <path d="M322 83 388 66 429 76 402 91Z" fill={fill('metal')}/>
      <path d="M356 83 417 76 397 87Z" fill={night}/>
      {engine(196,84,1)}
      <path d="M283 96 439 83 293 142 168 149Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M165 150 256 107 390 94 250 131Z" fill={ink}/>
      <path d="M166 149 266 125 351 113 293 142Z" fill={fill('foil')}/>
      <path d="M208 139 242 125 304 113 280 123Z" fill={s}/>
      <path d="M283 136 321 123M296 132 342 114M287 129 321 118" stroke={p} strokeWidth={k}/>
      <path d="M274 120 368 66 439 71 335 119Z" fill={fill('frost')}/>
      <path d="M245 101 312 63 358 59 316 93Z" fill={fill('steel')} stroke={p} strokeWidth={k}/>
      <path d="M261 97 307 66H342L294 95Z" fill={s} opacity=".64"/>
      {repeat(5,i=><path key={i} d="M0 0l7 -6" stroke={p} strokeWidth={k*1.6} transform={`translate(${287+i*7} 87)`}/>)}
      {engine(255,108,1.2)}
      {stars(a,[[478,45,.85],[574,58,1.34],[261,101],[176,147],[254,38]])}
    </g>
  </g>;
}

export function Abyss(a:ArtProps) {
  const {p,s,n,ink,step:k,glow,uid:u}=a,fill=paint(a);
  const whale='M150 57Q152 36 188 27C234 14 304 14 359 62Q405 104 445 70Q423 126 336 109C304 104 276 108 238 113Q182 118 150 57Z';
  const belly='M151 54C174 79 210 80 228 72Q243 65 264 70L328 101C292 99 258 115 221 112Q177 108 151 54Z';
  function water(front:boolean) {
    const waves=Math.ceil(n*.5);
    return repeat(waves,i=>{
      const y=front?121+i*19/waves:96+i*35/waves;
      const d=`M5 ${y+15}C89 ${y-25*i/waves-39} 115 ${y+31} 212 ${y+6} S355 ${y+i*1.5-24} 430 ${y+8}S527 ${y-45+i*24/waves} 595 ${y}`;
      return <g key={i}>
        <path d={d} stroke={i%3===0?p:s} strokeWidth={k*(front?1.25:1)} opacity={.7-i/waves*.55}/>
        {i%6===0&&trail(a,d,4.65+i*.27,8)}
      </g>;
    });
  }
  return <g className="dv-optics">
    <Coating a={a}/>
    <defs>
      <linearGradient id={u+'-back'} x2="0" y2="1">
        <stop stopColor={p}/><stop offset=".12" stopColor={s}/><stop offset=".44" stopColor="#0B306A"/>
        <stop offset=".59" stopColor={night}/><stop offset=".87" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <clipPath id={u+'-throat'}><path d={belly}/></clipPath>
    </defs>
    <ellipse cx="302" cy="91" rx="296" ry="65" opacity={glow} fill={fill('aura')}/>
    {water(false)}
    <g style={spin(a,6.4,'float')}>
      <path d="M299 36Q340 45 360 19Q354 50 365 71L326 60Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M400 85Q453 78 443 16Q464 30 465 53Q485 40 520 47C483 48 469 92 418 95Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M423 88Q461 76 443 16Q474 56 450 75Q475 47 506 47L467 63Q447 89 423 88" fill={p} opacity=".62"/>
      <path d={whale} fill={'url(#'+u+'-back)'} stroke={p} strokeWidth={k}/>
      <path d="M155 44Q211 3 295 34Q247 24 207 42Z" fill={p} opacity=".47"/>
      <path d="M178 34Q216 14 278 27Q235 21 202 34Z" fill={ink} opacity=".94"/>
      <path d={belly} fill={fill('frost')}/>
      <g clipPath={'url(#'+u+'-throat)'}>
        {repeat(9,i=><path key={i} d={`M${149+6*i} ${55+i*2}Q${189+i*12} ${77+9*i} 312 ${79+i*8}`} fill="none" stroke={s} strokeWidth={k*.88} opacity=".9"/>)}
      </g>
      <path d="M151 54Q184 86 226 72" stroke={night} strokeWidth={k*2.1}/>
      <path d="M223 65Q234 53 244 67Q229 74 223 65Z" fill={night}/>
      <circle cx="233" cy="65" r="4.1" fill={p}/><circle cx="234" cy="65" r="2.85" fill={night}/>
      <circle cx="231.7" cy="63.8" r="1.48" fill={ink}/>
      {repeat(n,i=><circle key={i} cx={251+(i*37)%117} cy={33+i*29%32+((i*37)%117)*.22} r={i%4===0?1.8:.95} fill={p} opacity={.25+(i%5)*.14}/>)}
      <path d="M252 72C284 55 313 110 370 125Q307 141 255 89Q248 81 252 72Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
      <path d="M261 76Q314 121 370 125Q299 137 261 76" fill={p} opacity=".85"/>
      {stars(a,[[163,44,.88],[306,38],[451,69],[378,94,.65],[103,81,.66]])}
    </g>
    {repeat(12,i=><circle key={i} cx={94+i*37%49+Math.sin(i)*15} cy={21+i*29%76} r={1.2+i%5*.94} stroke={p} strokeWidth={k*.76}
      fill={fill('aura')} style={spin(a,2+i%4,'flash',.32*i)}/>)}
    {water(true)}
    {stars(a,[[524,109],[280,120],[67,116]])}
  </g>;
}

export function Velocity(a:ArtProps) {
  const {p,s,ink,uid:u,step:k,glow}=a,fill=paint(a);
  const body='M128 108 152 73 225 64 304 33Q328 23 385 32L447 65Q532 74 560 105L573 128H161Z';
  function wheel(x:number) {
    return <g transform={'translate('+x+' 117)'}>
      <circle r="37" fill={night}/>
      <circle r="31" fill="#090D1A" stroke={p} strokeWidth={k}/>
      <circle r="25" fill={fill('steel')} stroke={fill('ice')} strokeWidth={k*3}/>
      <g style={spin(a,1.66)}>
        {repeat(7,i=><g key={i} transform={'rotate('+i*360/7+')'}>
          <path d="M-5 -7 -1 -23 4 -24 1 -5Z" fill={fill('metal')}/>
          <path d="M-3 -9 -1 -22 1 -20" fill={ink}/>
        </g>)}
      </g>
      <circle r="8" fill={fill('pearl')} stroke={ink} strokeWidth={k*.86}/>
    </g>;
  }
  return <g className="dv-optics">
    <Contrails a={a} road/>
    <defs>
      <pattern id={u+'-flag'} width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="skewX(-24) rotate(-8)">
        <path d="M0 0H22V22H0Z M22 22H44V44H22Z" fill={ink}/>
      </pattern>
    </defs>
    <path d="M72 24 274 7 186 77 40 84Z" fill={'url(#'+u+'-flag)'} opacity=".36"/>
    <path d="M12 145H578L456 155H140Z" fill={fill('ray')} opacity={glow}/>
    <path d="M132 51 192 90H205L154 46H79L97 55Z" fill={fill('ice')} stroke={p} strokeWidth={k}/>
    <path d={body} fill={fill('ice')} stroke={p} strokeWidth={1.2*k}/>
    <path d="M134 103 202 76 382 65 470 72 397 111 280 122 170 118Z" fill={s}/>
    <path d="M230 65 305 34Q332 24 384 33L437 65Z" fill={night}/>
    <path d="M291 57 316 36Q343 29 377 36L411 59Z" fill={fill('steel')}/>
    <path d="M314 36H372L333 43 287 59Z" fill={p}/>
    <path d="M381 33 437 65H406Z" fill={p}/>
    <path d="M330 32 295 60H302Z" fill={night}/>
    <path d="M278 104 460 71 399 97 319 110Z" fill={fill('foil')}/>
    <path d="M274 120H422L461 91 420 131H268Z" fill={night}/>
    <path d="M324 119 422 119 443 98Z" fill={p}/>
    <path d="M143 90H182L151 103H126Z" fill={ink}/>
    <path d="M148 82Q226 62 289 70L261 74Q205 63 148 82Z" fill={ink}/>
    <path d="M282 76L313 74 302 82H284ZM277 88 317 87 287 106Z" fill={night}/>
    <path d="M424 65 394 54 388 66H411L424 76" fill={fill('ice')} stroke={p} strokeWidth={k}/>
    <path d="M520 88Q551 94 562 108L536 103Z" fill={ink}/>
    <path d="M521 126 536 108 560 113 574 123 592 129H515Z" fill={night} stroke={p} strokeWidth={k}/>
    <path d="M534 112 553 114 560 119H532Z" fill={s}/>
    <path d="M456 71Q493 73 536 91L500 81Z" fill={ink}/>
    <path d="M3 74H160L149 82H3ZM3 91H160L144 99H3Z" fill={fill('ray')}/>
    <path d="M12 106H164L150 114 66 114Z" fill={fill('ray')}/>
    <ellipse cx="151" cy="92" rx="92" ry="17" fill={fill('hot')} opacity={glow}/>
    <ellipse cx="546" cy="100" rx="53" ry="14" fill={fill('hot')} opacity={glow}/>
    {[221,481].map(x=><path key={x} transform={'translate('+x+' 117)'} d="M-41 6A41 41 0 0 1 41 6" stroke={p} strokeWidth={1.55*k} opacity=".89"/>)}
    {wheel(221)}{wheel(481)}
    {stars(a,[[550,100,1.27],[141,94],[369,30],[266,70,.7]])}
  </g>;
}
export function Fusion(a:ArtProps) {
  const {s,p,n,ink,step:k,glow,uid:u}=a,fill=paint(a);
  const vane='M-22 -107Q-3 -114 22 -107L16 -92 12 -87H-19L-28 -99Z';
  return <g className="dv-optics">
    <Coating a={a}/>
    <defs>
      <radialGradient id={u+'-plasma'} cx=".47" cy=".54" r=".56">
        <stop stopColor="white"/><stop offset=".32" stopColor={ink}/><stop offset=".53" stopColor={p}/>
        <stop offset=".71" stopColor={s}/><stop offset=".86" stopColor="#591720"/><stop offset="1" stopColor={p}/>
      </radialGradient>
      <g id={u+'-vane'}>
        <path d={vane} fill={fill('foil')} stroke={p} strokeWidth={k*.9}/>
        <path d="M-22 -107Q-6 -114 22 -107L15 -102 -20 -101Z" fill={p}/>
        <path d="M-13 -103H12L8 -93H-18Z" fill={night}/>
        <path d="M-11 -101H9L7 -96H-14Z" fill={s}/>
        <path d="M-9 -99H6" stroke={ink} strokeWidth={k*1.6}/>
        <path d="M-21 -89H10L17 -95 11 -85H-18Z" fill={s}/>
      </g>
      <g id={u+'-claw'}>
        <path d="M-43 -73Q-33 -82 -10 -82L14 -69 -1 -58 -29 -49Z" fill={fill('metal')} stroke={p} strokeWidth={k}/>
        <path d="M-39 -71Q-18 -82 -10 -79L10 -70 -17 -67 -29 -52Z" fill={night}/>
        {repeat(4,i=><path key={i} d="M-3 -74L-13 -65 -18 -66 -8 -76Z" transform={`translate(${-4*i} ${2*i})`} fill={i%2?ink:p}/>)}
        <path d="M-26 -53 -19 -63 6 -64 -1 -59Z" fill={ink}/>
        <path d="M-42 -73 -31 -53 -47 -31 -55 -31 -60 -42Z" fill={fill('ice')}/>
      </g>
    </defs>
    <g transform="translate(120 120)">
      <circle r="118" fill={fill('aura')} opacity={glow}/>
      <circle r="109" fill={night} stroke={fill('metal')} strokeWidth="3"/>
      <circle r="115" stroke={s} strokeWidth={k*1.5} strokeDasharray="39 9 4 3 1 3" style={spin(a,-28)}/>
      <circle r="97" stroke={s} strokeWidth="16" strokeOpacity=".56"/>
      <circle r="97" stroke={p} strokeWidth="9" strokeDasharray="2 2"/>
      {repeat(12,i=><use key={i} href={'#'+u+'-vane'} transform={'rotate('+30*i+')'}/>)}
      <circle r="77" stroke={s} strokeWidth="6"/>
      <circle r="77" stroke={p} strokeWidth={k*2.1}/>
      <circle r="81" stroke={ink} strokeWidth={k} strokeDasharray="13 4"/>
      <g style={spin(a,-32)}>
        {repeat(8,i=><use key={i} href={'#'+u+'-claw'} transform={'rotate('+45*i+')'}/>)}
      </g>
      <circle r="56" fill={night} stroke={fill('metal')} strokeWidth="5"/>
      <circle r="51" stroke={s} strokeWidth={k*3}/>
      <circle r="46" pathLength="240" stroke={p} strokeWidth="5" strokeDasharray={`${149/n} ${91/n}`} style={spin(a,9)}/>
      <g style={spin(a,6)}>
        {repeat(6,i=><path key={i} transform={'rotate('+i*60+')'} d="M-32 -27Q-8 -48 19 -36Q-17 -35 -22 -21Z" fill={fill('metal')}/>)}
      </g>
      <circle r="33" fill={'url(#'+u+'-plasma)'} stroke={p} strokeWidth={2*k}/>
      <ellipse rx="92" ry="12" fill={fill('hot')} opacity={glow}/>
      <g opacity={glow}>
        <circle r="68" fill={fill('hot')} style={spin(a,2,'flash')}/>
      </g>
      <g style={spin(a,-8)}>
        <circle r="65" pathLength="240" stroke={ink} strokeDasharray="2 58" strokeWidth={k*2}/>
        {stars(a,[[65,0],[0,-65],[-65,0],[0,65]])}
      </g>
    </g>
  </g>;
}

export function Astrolabe(a:ArtProps) {
  const {s,p,ink,n,step:k,glow,uid:u}=a,fill=paint(a);
  const zenith='M0 -100 9 -84 0 -70 -9 -84Z';
  return <g className="dv-optics">
    <Coating a={a}/>
    <defs>
      <linearGradient id={u+'-brass'} x2=".84" y2=".58">
        {[[0,s],[.17,p],[.26,'#713912'],[.38,p],[.52,ink],[.73,s],[.83,p],[.94,'#845021'],[1,p]].map(([t,c])=>
          <stop key={t} offset={t} stopColor={String(c)}/>)}
      </linearGradient>
      <radialGradient id={u+'-sky'} r=".63">
        <stop stopColor="#243B69"/><stop offset=".56" stopColor="#04112B"/><stop offset=".81" stopColor="#112459"/><stop offset="1" stopColor="#010313"/>
      </radialGradient>
      <g id={u+'-planet'}>
        <circle r="7.7" stroke={ink} strokeWidth=".6" fill={fill('pearl')}/>
        <circle r="16" fill={fill('aura')} opacity={glow}/>
      </g>
    </defs>
    <g transform="translate(120 120)">
      <circle r="118" fill={fill('aura')} opacity={glow*.74}/>
      <circle r="111" stroke={s} strokeWidth={k}/>
      <circle r="106" fill={'url(#'+u+'-sky)'} stroke={fill('brass')} strokeWidth={k*2}/>
      <circle r="101" pathLength="480" stroke={p} strokeWidth="5" strokeDasharray="1 3"/>
      <circle r="95" stroke={fill('brass')} strokeWidth={k*3}/>
      {repeat(8,i=><g key={i} transform={'rotate('+45*i+')'}>
        <path d={zenith} fill={fill('brass')} stroke={p} strokeWidth={k*.71}/>
        <path d="M0 -110 3 -84 0 -69 -3 -84Z" fill={ink}/>
        <path d="M-6 -88 Q-25 -95 -33 -84L-32 -75Q-16 -75 -6 -88 M-32 -75 C-18 -78 -33 -95 -25 -98" stroke={s} strokeWidth={k}/>
        <circle cx="-18" cy="-84" r="2" fill={p}/>
      </g>)}
      <g style={spin(a,-49)}>
        {repeat(n,i=>{
          const t=2.399963*i,r=35+2.74*(i*13%19);
          return <circle key={i} cx={Math.cos(t)*r} cy={Math.sin(t)*r} r={i%3?.95:1.54} fill={ink}/>;
        })}
        <path d="M-54 -27 -7 -52 23 -36 46 -41 67 7 38 30 19 50 -21 41 -59 23Z" stroke={p} strokeWidth={k} opacity=".45"/>
        {stars(a,[[-54,-27,.66],[-7,-52,.62],[23,-36,.6],[46,-41,.56],[67,7,.56],[38,30,.5],[19,50,.67],[-21,41,.5],[-59,23,.6]])}
      </g>
      <circle r="72" fill={fill('aura')} opacity={glow*.46} stroke={p} strokeWidth={k}/>
      <g transform="rotate(-22)">
        <ellipse rx="85" ry="35" stroke={fill('brass')} strokeWidth="5"/>
        <ellipse rx="80" ry="30" stroke={p} strokeWidth={k} strokeDasharray="2 4"/>
        <ellipse rx="34" ry="86" stroke={fill('brass')} strokeWidth="3"/>
        <path d="M0 -99V99M-88 0H88" stroke={p} strokeWidth={k*.65}/>
        <g style={spin(a,24)}>
          <circle r="54" stroke={p} strokeWidth={k*.65}/>
          <use x="54" href={'#'+u+'-planet'}/>
          <use x="-54" href={'#'+u+'-planet'} transform="scale(.66)"/>
        </g>
        <g style={spin(a,-26)}>
          {repeat(16,i=><path key={i} transform={'rotate('+22.5*i+')'} d={i%2?'M-3 -25 0 -41 4 -25Z':'M-5 -24 0 -50 5 -24Z'} fill={fill('brass')}/>)}
        </g>
        <circle r="28" fill={fill('pearl')} stroke={p} strokeWidth="2"/>
        <circle r="46" fill={fill('hot')} opacity={glow*.74}/>
        <path d="M-85 0A85 35 0 0 0 85 0" stroke={fill('brass')} strokeWidth="5"/>
        <path d="M-85 0A85 35 0 0 0 85 0" stroke={ink} strokeWidth={k*.87}/>
        <use transform="translate(-61 24.5) scale(1.25)" href={'#'+u+'-planet'}/>
        <use transform="translate(33 32) scale(.62)" href={'#'+u+'-planet'}/>
      </g>
      {repeat(4,i=><g key={i} transform={'rotate('+i*90+')'}>
        <path d="M-15 -105 0 -119 15 -105 0 -99Z" fill={fill('brass')} stroke={p}/>
        <path d="M-6 -106 0 -114 6 -106 0 -102Z" fill={fill('pearl')}/>
      </g>)}
      {stars(a,[[-7,-12],[79,-31],[-73,50],[37,81,.72]])}
    </g>
  </g>;
}
