import type { CSSProperties } from 'react';
import type { ArtProps } from './shared';

export function spin(a:ArtProps, period:number, kind='orbit', phase=0):CSSProperties {
  const seconds = Math.abs(period)/a.speed;
  return a.animated ? {
    animation:`dv-optics-${kind} ${seconds}s ${kind==='orbit'||kind==='trace'?'linear':'ease-in-out'} ${-phase*seconds}s infinite ${a.reverse!==(period<0)?'reverse':'normal'}`,
    transformOrigin:'0px 0px',
  } : {};
}
export function Optics({a}:{a:ArtProps}) {
  const {p,s,ink,uid:u}=a;
  return <defs>
    <style>{`
      @keyframes dv-optics-float{0%,100%{transform:translateY(2px)}50%{transform:translateY(-5px)}}
      @keyframes dv-optics-flash{0%,100%{opacity:.4}45%{opacity:1}}
      @keyframes dv-optics-orbit{to{transform:rotate(360deg)}}
      @keyframes dv-optics-trace{to{stroke-dashoffset:-240}}
      @media (prefers-reduced-motion:reduce){[data-ornament] .dv-optics *{animation:none!important}}
    `}</style>
    <linearGradient id={u+'-metal'}>
      <stop stopColor={s}/><stop offset=".095" stopColor={p}/><stop offset=".25" stopColor={s}/>
      <stop offset=".38" stopColor={p}/><stop offset=".47" stopColor={ink}/><stop offset=".54" stopColor={p}/>
      <stop offset=".7" stopColor={s}/><stop offset=".9" stopColor={p}/><stop offset="1" stopColor={s}/>
    </linearGradient>
    <linearGradient id={u+'-frost'} x2=".23" y2="1">
      <stop stopColor={ink}/><stop offset=".23" stopColor={p}/><stop offset=".77" stopColor={s}/><stop offset="1" stopColor={p}/>
    </linearGradient>
    <linearGradient id={u+'-steel'} x2="0" y2="1">
      <stop stopColor={s}/><stop offset=".35" stopColor="#030D23"/><stop offset=".7" stopColor="#0A1935"/>
      <stop offset="1" stopColor={s}/>
    </linearGradient>
    <radialGradient id={u+'-aura'}><stop stopColor={p} stopOpacity=".75"/><stop offset=".48" stopColor={s} stopOpacity=".48"/><stop offset="1" stopColor={s} stopOpacity="0"/></radialGradient>
    <radialGradient id={u+'-hot'}><stop stopColor="white"/><stop offset=".13" stopColor={ink} stopOpacity=".95"/><stop offset=".35" stopColor={p} stopOpacity=".56"/><stop offset="1" stopColor={p} stopOpacity="0"/></radialGradient>
    <g id={u+'-star'}>
      <circle r="15" fill={`url(#${u}-hot)`} opacity={a.glow}/>
      <path d="M0-7 1-1 12 0 1 1 0 7-1 1-12 0-1-1Z" fill={ink}/><circle r="1.6" fill="white"/>
    </g>
  </defs>;
}

function Orbit({a,rx,ry,period,phase=0}:{a:ArtProps;rx:number;ry:number;period:number;phase?:number}) {
  return <g transform={`scale(1 ${ry/rx})`}>
    <g style={spin(a,period,'orbit',phase)} transform={a.animated?undefined:`rotate(${phase*360})`}>
      <circle r={rx} stroke={a.p} pathLength="360" strokeDasharray="24 245 2 38 45 6" strokeWidth={2.5*a.step} opacity=".88"/>
      <g transform={`translate(${rx} 0) scale(.92 ${rx/ry})`}><use href={'#'+a.uid+'-star'}/></g>
    </g>
  </g>;
}

export function OrbitBeacon(a:ArtProps) {
  const {p,s,ink,uid:u,step:k,n,glow}=a;
  const paint=(key:string)=>`url(#${u}-${key})`;
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-beam'} x2="0" y2="1"><stop stopColor={p} stopOpacity="0"/><stop offset=".68" stopColor={p} stopOpacity=".15"/><stop offset="1" stopColor={p} stopOpacity=".7"/></linearGradient>
      <linearGradient id={u+'-edge'} x2="1" y2=".4">
        <stop stopColor="#020729"/><stop offset=".22" stopColor={s}/><stop offset=".72" stopColor={p}/><stop offset="1" stopColor={ink}/>
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="114" rx="116" ry="120" opacity={glow*.85} fill={paint('aura')}/>
    <g transform="translate(120 183)">
      <ellipse cy="19" rx="112" ry="33" fill={paint('aura')} opacity={glow}/>
      <ellipse cy="8" rx="111" ry="36" stroke={s} strokeDasharray="2 4" strokeWidth={k}/>
      <ellipse cy="8" rx="104" ry="33" stroke={p} opacity=".6" strokeWidth={k*.7}/>
      {[0,1,2].map(i=>{
        const r=94-i*12,h=30-i*3;
        return <g key={i} transform={`translate(0 ${5-i*7})`}>
          <path d={`M-${r} 0v7a${r} ${h} 0 0 0 ${r*2} 0v-7`} fill={paint('steel')} stroke={s}/>
          <ellipse rx={r} ry={h} fill="#061734" stroke={paint('metal')} strokeWidth={2.1*k}/>
          <ellipse rx={r-6} ry={h-3} stroke={p} opacity=".65" strokeWidth={k} strokeDasharray={i===2?'3 3':'52 18'} />
        </g>;
      })}
      <g transform="translate(0 -9)">
        <ellipse rx="57" ry="20" stroke={s} strokeWidth="4" fill={paint('aura')}/>
        <ellipse rx="47" ry="15" stroke={p} strokeWidth={1.6*k}/>
        <Orbit a={a} rx={64} ry={22} period={8} phase={.18}/>
        <ellipse rx="31" ry="9" stroke={ink} strokeWidth={1.4*k} fill={paint('hot')}/>
        <ellipse rx="57" ry="11" fill={paint('hot')} style={spin(a,2.8,'flash')} opacity={glow}/>
      </g>
      <g transform="translate(0 5)"><Orbit a={a} rx={103} ry={33} period={-14} phase={.4}/></g>
    </g>
    <path d="M57 69 183 69 151 174Q120 185 89 174Z" fill={paint('beam')} opacity={glow*.68}/>
    <path d="M112 111H128L121 176H119Z" fill={paint('beam')}/>
    {Array.from({length:n},(_,i)=>{
      const x=120+Math.cos(i*7.8)*(60+i%5*7),y=46+(i*53)%109;
      return <g key={i} style={spin(a,2+i%4,'flash',i/7)}>
        <path d={`M${x} ${y}v${6+i%15}`} stroke={p} strokeOpacity=".33" strokeWidth={k*.65}/>
        <circle cx={x} cy={y} r={i%4?.9:1.65} fill={i%2?p:ink}/>
      </g>;
    })}
    <g style={spin(a,5.8,'float')}>
      <g transform="translate(120 85) rotate(-22)">
        <ellipse rx="98" ry="26" stroke={p} opacity=".5" strokeWidth={k}/>
        <ellipse rx="91" ry="21" stroke={p} opacity=".59" strokeWidth={k*.7} strokeDasharray="3 6"/>
      </g>
      <g strokeLinejoin="round" strokeWidth={k*.9}>
        <path d="M120 13 164 64 156 102 120 145 84 102 76 64Z" stroke={ink} fill={paint('frost')}/>
        <path d="M120 13 76 64 120 81 164 64Z" fill={paint('edge')} stroke={p}/>
        <path d="M120 13 107 56 120 81 76 64Z" fill={ink} opacity=".66"/>
        <path d="M120 13 136 53 164 64Z" fill={ink}/>
        <path d="M120 13 120 81 136 53Z" fill={p}/>
        <path d="M120 81 164 64 156 102 120 145Z" fill={paint('edge')}/>
        <path d="M120 81 84 102 76 64Z" fill={s}/><path d="M120 81 84 102 120 145Z" fill={p} opacity=".48"/>
        <path d="M120 145 106 75.59 120 81 139 73.66Z" fill={paint('frost')} opacity=".7"/>
        <path d="M120 13V145M76 64 120 81 164 64M84 102 120 81 156 102" stroke={ink} opacity=".83"/>
        <path d="M120 13 76 64 84 102 120 145 156 102 164 64Z" stroke={ink} strokeWidth={k*1.45}/>
      </g>
      <g transform="translate(120 85) rotate(-22)">
        <path d="M-98 0A98 26 0 0 0 98 0" stroke={s} strokeWidth="6" opacity=".6"/>
        <path d="M-98 0A98 26 0 0 0 98 0" stroke={ink} strokeWidth={k*1.65}/>
        <Orbit a={a} rx={98} ry={26} period={6} phase={.34}/>
      </g>
      <use href={'#'+u+'-star'} x="120" y="13"/><use href={'#'+u+'-star'} x="164" y="64"/>
      <circle cx="120" cy="81" r="21" opacity={glow} fill={paint('hot')}/>
    </g>
  </g>;
}


// A stylised hemisphere. Meridians and land points use the same orthographic projection.
function sphere(lon:number,lat:number) {
  const angle=(lon-90)*Math.PI/180, phi=lat*Math.PI/180;
  const x=Math.sin(angle)*Math.cos(phi), y=Math.sin(phi), z=Math.cos(angle)*Math.cos(phi);
  return [120+86*x, 118-86*(y*.94-z*.342), z*.94+y*.342];
}
const coasts = [
  [[-12,36],[2,43],[13,45],[6,54],[15,55],[21,70],[44,68],[60,73],[90,72],[104,77],[153,70],[178,65],[157,58],[143,51],[139,43],[130,42],[129,36],[124,38],[121,31],[122,26],[109,20],[107,16],[109,11],[105,9],[100,15],[102,5],[99,8],[94,19],[89,22],[84,18],[80,11],[77,8],[72,19],[68,23],[58,26],[55,24],[55,16],[42,12],[35,28],[29,33],[23,39],[12,37]],
  [[-16,23],[-8,35],[10,37],[20,31],[32,31],[35,20],[42,12],[51,11],[41,-11],[33,-25],[25,-34],[17,-30],[12,-9],[9,3],[3,6],[-8,4]],
  [[112,-13],[129,-11],[137,-16],[142,-11],[153,-26],[149,-38],[132,-33],[113,-34]],
  [[95,6],[119,-7],[106,-7],[99,0]],[[108,1],[116,7],[119,1],[116,-4],[110,-3]],
  [[129,31],[140,42],[145,44],[142,36],[132,32]],[[119,20],[123,26],[124,22]],
  [[120,18],[125,12],[126,6],[123,6],[119,14]],[[134,-3],[150,-5],[146,-10],[135,-8]],
  [[45,-14],[50,-15],[46,-26],[43,-21]],[[80,9],[82,7],[81,5]],
];
function inside(x:number,y:number,outline:number[][]) {
  let hits=0;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const [x1,y1]=outline[i], [x2,y2]=outline[j];
    if ((y1>y)!==(y2>y) && x<(x2-x1)*(y-y1)/(y2-y1)+x1) hits++;
  }
  return hits%2===1;
}
function dots(){
  const paths=['','',''];
  for(let lat=-50;lat<=76;lat+=2.6){
    for(let lon=-15;lon<182;lon+=2.63/Math.cos(lat*Math.PI/180)){
      const [x,y,z]=sphere(lon,lat);
      if (z<.09 || !coasts.some(outline=>inside(lon,lat,outline))) continue;
      paths[Math.min(2,Math.floor(z*3))]+=`M${x.toFixed(2)} ${y.toFixed(2)}h.01`;
    }
  }
  return paths;
}
let land:string[] | undefined;
export function SkyDome(a:ArtProps){
  const {p,s,ink,uid:u,glow,n,step:k}=a;
  const paint=(key:string)=>`url(#${u}-${key})`;
  const stops=[[121,31],[77,28],[104,1],[56,25],[138,36],[116,-24]].map(([lon,lat])=>sphere(lon,lat));
  const [ox,oy]=stops[0];
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <radialGradient id={u+'-sea'} cx=".55" cy=".47" r=".55">
        <stop stopColor="#050F32"/><stop offset=".62" stopColor="#0B214A"/>
        <stop offset=".85" stopColor={s}/><stop offset=".98" stopColor={p}/><stop offset="1" stopColor={ink}/>
      </radialGradient>
      <clipPath id={u+'-clip'}><circle cx="120" cy="118" r="85.8"/></clipPath>
    </defs>
    <circle cx="120" cy="118" r="117" fill={paint('aura')} opacity={glow}/>
    <g transform="translate(120 118)">
      <circle r="103" stroke={s} strokeOpacity=".54" strokeDasharray="2 5"/>
      <circle r="99" stroke={p} strokeOpacity=".36" strokeDasharray="67 16 2 6"/>
      <ellipse rx="117" ry="38" transform="rotate(-30)" stroke={p} opacity=".58"/>
      <g style={spin(a,45)}>
        {Array.from({length:n*2},(_,i)=><path key={i} d={i%6?'M0 -98v4':'M0-104v11'} stroke={p} opacity={i%6?.6:1} strokeWidth={k} transform={`rotate(${i*180/n})`}/>)}
      </g>
    </g>
    <circle cx="120" cy="118" r="86" fill={paint('sea')} stroke={ink} strokeWidth={k}/>
    <g clipPath={paint('clip')}>
      <g opacity=".31" stroke={p} strokeWidth=".62">
        {Array.from({length:8},(_,i)=><ellipse key={i} cx="120" cy="118" rx={11+i*10} ry="86"/>)}
        {Array.from({length:11},(_,i)=>{
          const lat=(i-5)*.247,r=86*Math.cos(lat);
          return <path key={i} d={`M${120-r} ${118-81*Math.sin(lat)}a${r} ${r*.342} 0 0 0 ${r*2} 0`}/>;
        })}
      </g>
      {(land??=dots()).map((d,i)=><path key={i} d={d} stroke={i===2?p:ink} strokeWidth={(1.15+i*.55)*Math.sqrt(k)} strokeLinecap="round" opacity={.56+i*.22}/>)}
      {stops.slice(1).map(([x,y],i)=>{
        const d=`M${ox} ${oy}Q${(ox+x)/2+16} ${Math.min(y,oy)-40} ${x} ${y}`;
        return <g key={i}>
          <path d={d} stroke={ink} strokeOpacity=".72" strokeWidth={k}/>
          <path d={d} stroke="white" pathLength="240" strokeDasharray="20 220" strokeWidth={2*k} style={spin(a,3.6+i*.36,'trace',.25*i)}/>
          <circle cx={x} cy={y} r="3" stroke="white" fill={s}/><circle cx={x} cy={y} r="9" fill={paint('hot')} opacity={glow}/>
        </g>;
      })}
      <circle cx={ox} cy={oy} r="8" stroke={ink} style={spin(a,2,'flash')}/><use href={'#'+u+'-star'} x={ox} y={oy}/>
    </g>
    <g transform="translate(120 118) rotate(-30)">
      <path d="M-117 0A117 38 0 0 0 117 0" stroke={s} strokeWidth="7" opacity=".49"/>
      <path d="M-117 0A117 38 0 0 0 117 0" stroke={ink} strokeWidth={k*1.6}/>
      <path d="M-111 0A111 41 0 0 0 111 0" stroke={p} strokeDasharray="4 4" strokeWidth={k}/>
      <use href={'#'+u+'-star'} x="-91" y="24"/><use href={'#'+u+'-star'} x="95" y="22"/>
      <path d="M-117 0A117 38 0 0 0 117 0" stroke="white" pathLength="240" strokeWidth="3" strokeDasharray="1 239" strokeLinecap="round" style={spin(a,4.8,'trace')}/>
    </g>
  </g>;
}

function ridgePoint(i:number,j:number) {
  const d=(x:number,w:number)=>Math.exp(-Math.pow((i-x)/w,2));
  const height=69*d(15+4*j,5)+110*d(33-2*j,6)+52*d(50-6*j,5)+Math.sin(.73*i+5*j)*4;
  return [300+(i-32)*(8.05+j*.97),130+22*j-height*(1-j**1.5)];
}

// Interpolate the original mesh nodes so the two families of curves cross
// exactly at their shared vertices, even when viewed at large magnification.
function ridgePath(points:number[][]) {
  const pt=(x:number,y:number)=>x.toFixed(2)+' '+y.toFixed(2);
  return 'M'+pt(points[0][0],points[0][1])+points.slice(1).map(([x,y],i)=>{
    const [ax,ay]=points[i];
    const [bx,by]=points[Math.max(0,i-1)];
    const [cx,cy]=points[Math.min(i+2,points.length-1)];
    return 'C'+pt(ax+(x-bx)/6,ay+(y-by)/6)+' '+pt(x-(cx-ax)/6,y-(cy-ay)/6)+' '+pt(x,y);
  }).join('');
}

export function MountainRidge(a:ArtProps){
  const {uid:u,p,s,ink,glow,n,step:k}=a;
  const rows=Array.from({length:n+1},(_,j)=>Array.from({length:65},(_,i)=>ridgePoint(i,j/n)));
  const crest=ridgePath(rows[0]);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-ridge'} x2="0" y2="1"><stop stopColor={p} stopOpacity=".6"/><stop offset=".47" stopColor={s} stopOpacity=".25"/><stop offset="1" stopColor={s} stopOpacity="0"/></linearGradient>
    </defs>
    <ellipse cx="285" cy="104" rx="251" ry="56" fill={`url(#${u}-aura)`} opacity={glow*.55}/>
    <path d={crest+' L559 158H40Z'} fill={`url(#${u}-ridge)`}/>
    {rows.map((row,j)=><path d={ridgePath(row)} key={j} stroke={j/n<.35?p:s} strokeWidth={k*.87} opacity={.87-.73*j/n}/>)}
    {rows[0].map((_,i)=><path d={ridgePath(rows.map(row=>row[i]))} key={i} stroke={p} strokeWidth={k*.8} strokeOpacity={i%3?.29:.62}/>)}
    <path d={crest} fill="none" stroke={p} strokeWidth={7*k} opacity={.2*glow}/>
    <path d={crest} fill="none" stroke={ink} strokeWidth={1.8*k}/>
    <path d={crest} fill="none" stroke="white" strokeWidth={2.6*k} pathLength="240" strokeDasharray="21 219" style={spin(a,5,'trace')}/>
    {[8,15,23,33,42,50,57].map((i,j)=>{
      const [x,y]=rows[0][i],h=Math.min(y-9,j%2?31:20);
      return <g key={i} transform={`translate(${x} ${y})`}><path d={`M0 3v-${3+h}`} stroke={p} strokeWidth={k}/>
        <circle cy={-h} r="3" stroke={ink} strokeWidth={k} fill={s}/>
        <circle cy={-h} r="12" fill={`url(#${u}-hot)`} opacity={glow}/><use href={'#'+u+'-star'} style={spin(a,2+j*.31,'flash',i/10)}/>
        <path d={`M0 6V${144-y}`} stroke={p} strokeWidth={k} strokeDasharray="2 5"/>
      </g>;
    })}
  </g>;
}

export function TitleWing(a:ArtProps){
  const {uid:u,p,s,ink,step:k,n,glow}=a;
  const paint=(key:string)=>`url(#${u}-${key})`;
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-wing'} x2="1" y2=".28"><stop stopColor={ink}/><stop offset=".34" stopColor={p}/><stop offset=".59" stopColor={s}/><stop offset="1" stopColor="#071230"/></linearGradient>
      <g id={u+'-side'} strokeLinejoin="round">
        <path d="M24 18 176 47 213 117 253 118 196 132 124 111 165 108 117 92 148 89 78 64 121 64Z" fill={paint('steel')} stroke={s} strokeWidth={k}/>
        <path d="M9 13 153 38 184 80 116 54Z" fill={paint('wing')}/>
        <path d="M9 13 156 41 173 59 137 44Z" fill={ink}/>
        <path d="M9 13 142 45 167 65 129 54Z" fill={p} opacity=".8"/>
        <path d="M36 39 153 69 191 107 151 92Z" fill={paint('wing')} stroke={p}/>
        <path d="M36 39 151 73 186 102 151 80Z" fill={p}/>
        <path d="M59 67 152 95 192 122 150 113Z" fill={paint('wing')}/>
        <path d="M59 67 152 95 170 109 153 103Z" fill={ink}/>
        <path d="M97 96 153 115 186 136 149 125Z" fill={paint('frost')}/>
        <path d="M146 24 180 40 220 113 260 125 189 118 180 78Z" fill={paint('metal')} stroke={p}/>
        <path d="M146 24 177 47 190 89 185 84Z" fill={ink}/>
        <path d="M168 22 197 56 216 111 189 61Z" fill={paint('frost')}/>
        <path d="M190 31 212 61 219 97 202 56Z" fill={p} opacity=".66"/>
        <path d="M18 75 146 129 171 141H249L281 125" stroke={s} strokeWidth={k}/>
        <path d="M86 115 153 144H229M67 14 141 22 172 36" stroke={p} strokeWidth={k} strokeDasharray="2 4"/>
        {Array.from({length:Math.ceil(n/2)},(_,i)=><path key={i} d="M0 0h4l7 5H8Z" transform={`translate(${198+68*i/Math.ceil(n/2)} 131)`} fill={p} opacity={.9-.9*i/n}/>)}
        <path d="M12 13 154 40 188 97 203 117 278 122" stroke={ink} strokeWidth={2*k} pathLength="240" strokeDasharray="36 204" style={spin(a,3.4,'trace')}/>
        <use href={'#'+u+'-star'} x="180" y="42" style={spin(a,2.5,'flash')}/>
      </g>
    </defs>
    <ellipse cx="300" cy="90" rx="280" ry="67" opacity={glow*.75} fill={paint('aura')}/>
    <path d="M162 36 207 40H393L438 36 396 117 300 132 204 117Z" fill={paint('steel')} stroke={p} strokeWidth={k} opacity=".8"/>
    <path d="M204 44H396M218 114H382" stroke={paint('metal')} strokeWidth={2*k}/>
    <path d="M228 34H276L283 38H317L324 34H372" stroke={p} strokeWidth={k}/>
    <path d="M220 119H380L300 139Z" fill={paint('metal')}/>
    <use href={'#'+u+'-side'}/><use href={'#'+u+'-side'} transform="translate(600 0) scale(-1 1)"/>
    <path d="M270 123 300 116 330 123 300 146Z" fill={paint('steel')} stroke={ink}/>
    <path d="M279 124 300 117 321 124 300 141Z" fill={paint('frost')}/>
    <path d="M279 124H321L300 119Z" fill={ink}/>
    <path d="M300 141V124L321 124Z" fill={s}/>
    <ellipse cx="300" cy="124" rx="68" ry="10" fill={paint('hot')} opacity={glow} style={spin(a,3.5,'flash')}/>
  </g>;
}

export function VectorFlag(a:ArtProps){
  const {p,s,ink,uid:u,step:k,n,glow}=a;
  const paint=(key:string)=>`url(#${u}-${key})`;
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <pattern id={u+'-checks'} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="skewX(-22) rotate(-7)">
        <path fill={ink} d="M0 0h14v14H0ZM14 14h14v14H14Z"/>
      </pattern>
      <linearGradient id={u+'-tail'}><stop stopColor={s}/><stop offset=".55" stopColor={s} stopOpacity=".65"/><stop offset="1" stopColor={s} stopOpacity="0"/></linearGradient>
    </defs>
    <ellipse cx="211" cy="94" rx="210" ry="83" opacity={glow} fill={paint('aura')}/>
    <path d="M103 34H401L344 61H438L417 76H469L366 128 119 143 58 121Z" fill={paint('tail')}/>
    <path d="M294 38 463 18 393 93 244 108Z" fill={paint('checks')} opacity=".58"/>
    <path d="M128 70H460L369 122H427L354 136H88Z" fill={paint('tail')} stroke={p} strokeWidth={k}/>
    <path d="M134 45H388L335 129H99Z" fill={paint('steel')} stroke={s} strokeWidth={2*k}/>
    <path d="M130 54H375L339 115H120Z" fill="#071128" fillOpacity=".8"/>
    <path d="M153 51H379M138 121H345" stroke={p} strokeWidth={k}/>
    <path d="M182 52H371L337 116H135" pathLength="240" stroke={ink} strokeDasharray="24 216" strokeWidth={1.5*k} style={spin(a,4,'trace')}/>
    <path d="M76 16H210L134 164H19L52 106H23Z" fill={paint('steel')} stroke={p} strokeWidth={k*1.4}/>
    <path d="M87 21H195L135 154H34Z" fill={paint('frost')}/>
    <path d="M96 26H190L139 128 40 143Z" fill={s}/>
    <path d="M96 26H190L163 72 59 100Z" fill={p} fillOpacity=".42"/>
    <path d="M85 38 40 125H18L70 38ZM199 38 148 146H163L218 38Z" fill={paint('frost')}/>
    <path d="M88 20H194L177 24H98L75 68Z" fill={ink}/>
    {Array.from({length:n},(_,i)=><path key={i} d={`M0 0h${90/n}l-6 9h-${90/n}Z`} transform={`translate(${192+i*138/n} 128)`} fill={i%3===0?p:ink} opacity={.5+.45*i/n}/>)}
    <path d="M24 152H145L159 127M390 34 332 137H224" stroke={p} strokeWidth={k} strokeDasharray="3 4"/>
    <path d="M210 27H323M358 144H148" stroke={p} strokeWidth={1.5*k}/>
    <path d="M219 17H266L259 23H215Z" fill={ink}/>
    <g style={spin(a,2.55,'flash')}><use href={'#'+u+'-star'} x="193" y="21"/><use href={'#'+u+'-star'} x="336" y="124"/></g>
  </g>;
}
