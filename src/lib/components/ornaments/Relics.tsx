import type { ArtProps } from './shared';
import { Optics, spin } from './Optics';

const mirrored = ['', 'translate(240 0) scale(-1 1)'];
const night = '#04132D';
const paint = (uid:string) => (name:string) => 'url(#'+uid+'-'+name+')';

export function AegisCrest(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-glass'} x2=".5" y2="1">
        <stop stopColor={p}/><stop offset=".35" stopColor={s}/><stop offset=".9" stopColor={night}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <path id={u+'-shield'} pathLength="240" d="M120 19 Q144 44 201 48 L194 113 Q191 181 120 226 Q49 181 46 113 L39 48 Q96 44 120 19Z"/>
    </defs>
    <circle cx="120" cy="120" r="119" fill={fill('aura')} opacity={glow}/>
    <circle cx="120" cy="120" r="100" stroke={p} strokeWidth={k} strokeDasharray="1 4.236" opacity=".75"/>
    {mirrored.map(t=><g transform={t} key={t}>
      {[0,1,2,3].map(i=><g key={i} transform={'translate('+(i*7)+' '+(i*26)+')'}>
        <path d="M3 48 72 75 84 102 18 79Z" fill={fill('steel')} stroke={p} strokeWidth={.85*k}/>
        <path d="M3 48 72 75 82 88 18 76Z" fill={fill('frost')}/>
        <path d="M3 48 70 75 71 79 24 63Z" fill={ink}/>
        <path d="M5 51 30 70 67 83 19 77Z" fill={s}/>
      </g>)}
      {Array.from({length:n},(_,i)=>{
        const y=40+161*(i+.25)/n;
        return <circle key={i} cx={12+(i*43%29)} cy={y} r={i%3===0?1.6:.8} fill={p} style={spin(a,3,'flash',i*.351)}/>;
      })}
    </g>)}
    <use href={'#'+u+'-shield'} fill={fill('steel')} stroke={p} strokeWidth={2*k}/>
    <use href={'#'+u+'-shield'} fill={fill('metal')} transform="translate(2.4 -1) scale(.98 .97)"/>
    {mirrored.map(t=><g key={t} transform={t}>
      <path d="M120 18V35Q86 60 53 58L41 47Q90 43 120 18Z" fill={fill('frost')}/>
      <path d="M42 49 55 56 63 124 48 114Z" fill={ink}/>
      <path d="M48 114 64 122 Q75 172 120 196V219Q57 177 48 114Z" fill={fill('frost')}/>
      <path d="M120 218 Q83 183 79 165L96 183 120 203Z" fill={ink}/>
    </g>)}
    <use href={'#'+u+'-shield'} fill={night} stroke={ink} strokeWidth={k} transform="translate(16.8 17) scale(.86 .82)"/>
    <use href={'#'+u+'-shield'} fill={fill('glass')} stroke={p} strokeWidth={1.6*k} transform="translate(22.8 23) scale(.81 .76)"/>
    <path d="M120 42V193Q75 163 68 126L60 63Q95 58 120 42Z" fill={p} opacity=".23"/>
    <path d="M60 63 120 42 183 62 118 125Z" fill={ink} opacity=".16"/>
    <path d="M67 111 120 193 82 144Z M151 147 120 193 171 125Z" fill={p} opacity=".46"/>
    <use href={'#'+u+'-shield'} stroke={ink} strokeWidth={2.4*k} transform="translate(5 4) scale(.96 .95)" strokeDasharray="9 231" style={spin(a,4,'trace')}/>
    <path d="M74 112 89 98 112 117 156 76 168 89 112 155Z" fill={night} opacity=".7"/>
    <path d="M74 106 89 93 112 112 160 71 168 82 112 148Z" fill={ink}/>
    <path d="M74 106 112 130 168 82 112 148Z" fill={fill('frost')}/>
    <path d="M112 130 112 148 74 106Z" fill={p}/>
    {[[114,23],[48,50],[120,218],[167,79]].map(([x,y],i)=>
      <use key={i} href={'#'+u+'-star'} x={x} y={y} style={spin(a,2.8,'flash',i/4)}/>)}
  </g>;
}

export function JadeHourglass(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-crystal'}>
        {[[0,s,.9],[.13,p,.24],[.19,ink,.65],[.26,p,.15],[.63,s,.28],[.85,p,.56],[.97,s,.94],[1,ink,1]].map(([offset,stopColor,stopOpacity])=>
          <stop key={offset} offset={offset} stopColor={String(stopColor)} stopOpacity={stopOpacity}/>)}
      </linearGradient>
      <g id={u+'-lid'}>
        <path d="M38 25V37A82 19 0 0 0 202 37V25Z" fill={fill('metal')} stroke={s} strokeWidth={k}/>
        <path d="M39 28V34A81 18 0 0 0 201 34V28A81 18 0 0 1 39 28Z" fill={night} opacity=".85"/>
        <ellipse cx="120" cy="25" rx="82" ry="19" fill={fill('steel')} stroke={p} strokeWidth={k*1.5}/>
        <ellipse cx="120" cy="24" rx="71" ry="15" stroke={fill('metal')} strokeWidth="3.7"/>
        <ellipse cx="120" cy="24" rx="61" ry="11.7" stroke={p} strokeWidth={k} strokeDasharray="18 3 2 3"/>
        <ellipse cx="120" cy="25" rx="80" ry="18" stroke={ink} strokeWidth={2*k} pathLength="240" strokeDasharray="21 219" style={spin(a,5,'trace')}/>
      </g>
      <path id={u+'-vessel'} d="M59 38 Q57 84 109 113 Q120 119 109 127 Q57 156 59 202 A61 14 0 0 0 181 202 Q183 156 131 127 Q120 119 131 113 Q183 84 181 38Z"/>
    </defs>
    <ellipse cx="120" cy="120" rx="117" ry="120" fill={fill('aura')} opacity={glow}/>
    <use href={'#'+u+'-lid'} y="179"/>
    {mirrored.map(t=><g key={t} transform={t}>
      <rect x="40" y="34" width="11" height="169" rx="5" fill={fill('metal')}/>
      {[41,57,173,187].map(y=><rect key={y} x="36" y={y} width="19" height="10" rx="3" fill={fill('metal')} stroke={s} strokeWidth={.65*k}/>)}
      <path d="M35 71V167M30 90V148" stroke={s} strokeWidth={k}/>
      <path d="M29 87V155" stroke={p} strokeWidth={k*3} strokeDasharray="2 4"/>
    </g>)}
    <use href={'#'+u+'-vessel'} fill={night} opacity=".88"/>
    <use href={'#'+u+'-vessel'} fill={fill('crystal')} stroke={p} strokeWidth={k}/>
    <path d="M71 71Q84 96 113 111Q120 115 120 122Q120 115 127 111Q156 96 169 71Z" fill={fill('frost')}/>
    <ellipse cx="120" cy="71" rx="49" ry="10" fill={p} stroke={ink} strokeWidth={k}/>
    <ellipse cx="120" cy="71" rx="37" ry="6" fill={s} opacity=".5"/>
    <path d="M63 201Q68 183 114 167Q120 164 126 167Q172 183 177 201A57 12 0 0 1 63 201Z" fill={fill('frost')}/>
    <path d="M65 197Q80 179 120 166Q152 174 167 191Q117 177 65 197Z" fill={p} opacity=".6"/>
    <path d="M120 111V170" stroke={p} strokeWidth="2"/>
    <path d="M120 112V171" stroke={ink} strokeWidth="3.8" strokeDasharray="12 18" pathLength="240" style={spin(a,2.5,'trace')}/>
    {Array.from({length:n},(_,i)=>{
      const t=(i*17.53%10)/10;
      return <g key={i} fill={ink} style={spin(a,2.1,'flash',i*.312)}>
        <circle r={.8+i%3*.42} cx={120+Math.sin(i*7)*40*t} cy={171+t*31}/>
        <circle r={.9+i%3*.46} cx={120+Math.cos(i*11)*34*t} cy={105-t*31}/>
        <circle r={.62+i%3*.34} cx={120+Math.sin(i*11)*4*t} cy={122+41*t}/>
      </g>;
    })}
    {mirrored.map(t=><path key={t} transform={t} d="M64 47Q65 81 104 103Q75 80 75 46Z M64 191Q66 159 101 139Q79 158 74 185Z" fill={ink} opacity=".72"/>)}
    <use href={'#'+u+'-lid'}/>
    <circle cx="120" cy="166" r="28" opacity={glow} fill={fill('hot')}/>
    <use href={'#'+u+'-star'} x="120" y="167" style={spin(a,1.5,'flash')}/>
    <use href={'#'+u+'-star'} x="62" y="38"/>
    <use href={'#'+u+'-star'} x="187" y="215"/>
  </g>;
}

export function CloudPavilion(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-sun'} x2="0" y2="1">
        <stop stopColor={ink}/><stop offset=".15" stopColor={p}/><stop offset=".9" stopColor={s}/>
      </linearGradient>
      <linearGradient id={u+'-fog'} x2="0" y2="1">
        <stop stopColor={s} stopOpacity=".56"/><stop offset="1" stopColor={s} stopOpacity="0"/>
      </linearGradient>
      <g id={u+'-cloud'}>
        <path d="M0 20H62C87 20 87 0 69 0C54 0 56 15 67 14C73 13 74 8 68 7M50 14C58-5 35-13 26 3C19-8 4 2 13 10M5 14H33" stroke={p} strokeWidth={k*1.5} strokeLinecap="round"/>
        <path d="M-9 26H48M54 26H64M21 8H34Q42 7 40 1" stroke={s} strokeWidth={k}/>
      </g>
      <g id={u+'-eave'}>
        <path d="M-33 0V19H33V0" fill={night} stroke={s} strokeWidth={k}/>
        {Array.from({length:11},(_,i)=>
          <rect key={i} x={i*5.5-29} y="6" width="3.6" height="10" fill={fill('sun')} opacity={i%3===0?1:.68}/>)}
        <path d="M-54-7Q-50 1-31-2Q-12-5 0-16Q12-5 31-2Q50 1 54-7Q52 4 36 5H-36Q-52 4-54-7Z" fill={night} stroke={p} strokeWidth={k*1.45}/>
        {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
          <path d="M1-13Q15-2 46 0L31 3H0Z" fill={fill('steel')}/>
          <path d="M8-5 30 3M3-9 18 3M26 4H50L53 2" stroke={p} strokeWidth={k*.9}/>
          <path d="M48 4V13" stroke={p} strokeWidth={k*.8}/>
          <ellipse cx="48" cy="10" rx="2.3" ry="3.5" fill={s}/>
        </g>)}
      </g>
    </defs>
    <ellipse cx="300" cy="84" rx="194" ry="75" opacity={glow} fill={fill('aura')}/>
    <circle cx="300" cy="74" r="53" fill={fill('sun')}/>
    <circle cx="300" cy="74" r="59" stroke={p} strokeWidth={.85*k}/>
    <path d="M236 74a64 64 0 1 1 128 0" stroke={p} strokeWidth={4*k} strokeDasharray="1 4" opacity=".62"/>
    <path d="M7 127Q45 122 103 80L120 85L162 51L196 70L212 57L261 110L337 98L395 69L410 74L460 38L503 77L518 74L584 127" fill={fill('fog')} stroke={s} strokeWidth={k} opacity=".75"/>
    <path d="M172 58 139 107 159 65 165 71 162 51ZM460 38 428 99 460 63 461 75 467 57 481 57Z" fill={p} opacity=".52"/>
    {['','translate(600 0) scale(-1 1)'].map((t,j)=><g key={j} transform={t}>
      <path d="M19 85C86 62 94 136 176 106C212 93 214 83 241 86L293 120L294 145H117Q83 108 19 85Z" fill={fill('fog')}/>
      {Array.from({length:8},(_,i)=><path key={i}
        d={'M'+(8+i*8)+' '+(88+6*i)+'C97 '+(56+i*9)+' 91 '+(145+4*i)+' 173 '+(108+i*5)+'S225 '+(91+4*i)+' 282 '+(112+i*4)}
        stroke={i%3===0?p:s} strokeWidth={k*(i===0?2:.85)} opacity={1-i*.095}/>)}
      <path d="M10 88C97 56 91 145 173 108S225 91 282 112" pathLength="240" stroke={ink} strokeWidth={2.4*k} strokeDasharray="18 222" style={spin(a,4,'trace',j/2)}/>
      <use href={'#'+u+'-cloud'} transform={j===1?'translate(68 39) scale(.79)':'translate(53 46) scale(.68)'}/>
      <use href={'#'+u+'-cloud'} transform="translate(145 91) scale(.85)"/>
      {Array.from({length:n},(_,i)=><circle key={i} cx={20+(i*127+j*29)%218} cy={15+(i*59+j*23)%92} r={i%4===0?1.8:.85} fill={p} style={spin(a,2.65,'flash',i*.328)}/>)}
      <use href={'#'+u+'-star'} x="167" y="111" style={spin(a,3,'flash',j/2)}/>
    </g>)}
    <path d="M300 11V42M296 25H304M297 21H303" stroke={s} strokeWidth={k*2}/>
    <use href={'#'+u+'-eave'} transform="translate(300 52) scale(.61 1.2)"/>
    <use href={'#'+u+'-eave'} transform="translate(300 77) scale(.87 1.1)"/>
    <use href={'#'+u+'-eave'} transform="translate(300 104) scale(1.23 1.16)"/>
    <path d="M230 132H370L340 120H260Z" fill={fill('steel')} stroke={p} strokeWidth={k*1.5}/>
    {[0,1,2,3].map(i=><path key={i} d={'M'+(177+28*i)+' '+(138+4*i)+'h'+(246-56*i)} stroke={fill('metal')} strokeWidth={1.5*k}/>)}
    <use href={'#'+u+'-star'} x="300" y="12" style={spin(a,3,'flash')}/>
  </g>;
}

export function HelixStrand(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  // Cubic Hermite spans give the backbone and connecting rungs the same coordinates.
  const phase=(t:number)=>t*4.5*Math.PI-.5;
  const x=(t:number)=>21+t*558;
  const y=(t:number,side:number)=>80+side*48*Math.sin(phase(t));
  const dy=(t:number,side:number)=>side*48*4.5*Math.PI*Math.cos(phase(t));
  const span=(i:number,b:number)=>{
    const l=i/n,r=(i+1)/n,h=(r-l)/3;
    return 'C'+x(l+h)+' '+(y(l,b)+h*dy(l,b))+' '+x(r-h)+' '+(y(r,b)-h*dy(r,b))+' '+x(r)+' '+y(r,b);
  };
  const beads=[1,-1].flatMap(b=>Array.from({length:n+1},(_,i)=>({
    i,b,t:i/n,z:b*Math.cos(phase(i/n)),name:b>0?'blue':'violet',
  }))).sort((c,d)=>c.z-d.z);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-bond'} gradientUnits="userSpaceOnUse" x1="0" y1="32" x2="0" y2="128">
        <stop stopColor={p}/><stop offset=".45" stopColor={p} stopOpacity=".36"/>
        <stop offset=".55" stopColor={s} stopOpacity=".48"/><stop offset="1" stopColor={s}/>
      </linearGradient>
      {[p,s].map((color,i)=><radialGradient key={i} id={u+(i?'-violet':'-blue')} cx=".33" cy=".25" r=".77">
        <stop stopColor={ink}/><stop offset=".19" stopColor={color}/><stop offset=".42" stopColor={color}/>
        <stop offset=".89" stopColor={night}/><stop offset="1" stopColor={color}/>
      </radialGradient>)}
    </defs>
    <ellipse cx="300" cy="80" rx="275" ry="78" fill={fill('aura')} opacity={glow*.5}/>
    {Array.from({length:n+1},(_,i)=>{
      const t=i/n;
      return <g key={i}>
        <path d={'M'+x(t)+' '+y(t,1)+'V'+y(t,-1)} stroke={fill('bond')} strokeWidth={k*3.5} opacity=".78"/>
        <circle cx={x(t)} cy={80+Math.sin(i*7)*67} r="1.4" fill={ink} style={spin(a,3.3,'flash',t*3)}/>
      </g>;
    })}
    {beads.map(({z,b,i,t,name})=>{
      const r=6+z*2.8,accent=b===1?p:s;
      return <g key={b+'-'+i}>
        {i<n&&<path d={'M'+x(t)+' '+y(t,b)+span(i,b)} stroke={accent} strokeWidth={(4+z)*k} opacity={.85+z*.15}/>}
        <circle cx={x(t)} cy={y(t,b)} r={r} fill={fill(name)} stroke={accent} strokeWidth={.87*k}/>
        <circle cx={x(t)-r*.33} cy={y(t,b)-r*.4} r={r*.22} fill={ink}/>
        {i%3===0&&<g opacity={glow*.85}><circle cx={x(t)} cy={y(t,b)} r={r*2.5} fill={fill('hot')} style={spin(a,4,'flash',-t+b*.32)}/></g>}
      </g>;
    })}
    {[1,-1].map(b=><path key={b} d={'M'+x(0)+' '+y(0,b)+Array.from({length:n},(_,i)=>span(i,b)).join(' ')} pathLength="240" stroke={ink} strokeWidth={k*2} strokeDasharray="8 232" style={spin(a,4*b,'trace')}/>)}
  </g>;
}

export function RelaySatellite(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-field'} x2=".7" y2="1">
        <stop stopColor={p}/><stop offset=".08" stopColor={s}/><stop offset=".75" stopColor={night}/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <g id={u+'-arrays'}>
        <path d="M18 0H43" stroke={ink} strokeWidth="7"/>
        <path d="M18 1H43" stroke={s} strokeWidth="3"/>
        <rect x="32" y="-18" rx="2" width="53" height="36" fill={fill('field')} stroke={p} strokeWidth={k*2}/>
        <path d="M33-9H84M33 0H84M33 9H84 M42-17V17M53-17V17M64-17V17M75-17V17" stroke={p} strokeWidth={k*.85}/>
        <path d="M34-17H72L49 17H34Z" fill={ink} opacity=".22"/>
        <path d="M32-18H86L81-21H36Z" fill={ink}/>
        <path d="M32 18H86V22H32Z" fill={s}/>
      </g>
    </defs>
    <path d="M139 52 194 27H411A55 55 0 0 1 411 137H210L145 119Z" stroke={s} strokeWidth={k*2} fill={night} fillOpacity=".9"/>
    <path d="M125 61 217 34H407A47 47 0 0 1 407 128H217L149 113Z" stroke={p} strokeWidth={k} fill={fill('steel')}/>
    <path d="M163 47 217 34H411Q435 35 448 57L201 58Z" fill={p} opacity=".14"/>
    <path d="M186 50 218 34H406A47 47 0 0 1 453 82" stroke={ink} strokeWidth={k*2.5} strokeDasharray="35 205" pathLength="240" style={spin(a,4,'trace')}/>
    <path d="M185 32 204 24H259L247 32ZM299 27H359L347 32H292Z" fill={fill('metal')}/>
    <path d="M199 138H404Q454 138 469 94" stroke={p} strokeWidth={k}/>
    <path d="M228 145H366" stroke={s} strokeWidth={k*2} strokeDasharray="19 5 1 4"/>
    {Array.from({length:n},(_,i)=><rect key={i} x={230+i*151/n} y="120" width={88/n} height="4" fill={p} style={spin(a,3,'flash',-i/n)}/>)}
    {[10,18,26].map((r,i)=><path key={r} d={'M'+(416+r*.7)+' '+(85-r*.7)+'a'+r+' '+r+' 0 0 1 0 '+(r*1.4)} stroke={p} strokeLinecap="round" strokeWidth={k*3} style={spin(a,2,'flash',-i/3)}/>)}
    <circle cx="416" cy="85" r="3" fill={ink}/>
    <ellipse cx="97" cy="89" rx="95" ry="88" fill={fill('aura')} opacity={glow}/>
    <g transform="translate(96 88)">
      <circle r="76" stroke={s} strokeWidth={k} strokeDasharray="146 25 13 9 7 24"/>
      <circle r="81" stroke={p} strokeWidth={k*2.2} strokeDasharray="1 5" opacity=".6"/>
      <ellipse rx="92" ry="36" transform="rotate(26)" stroke={p} opacity=".8" strokeWidth={k}/>
      <g style={spin(a,20)}>
        <circle r="76" stroke={ink} strokeWidth={k*2} pathLength="240" strokeDasharray="12 228"/>
        <use href={'#'+u+'-star'} y="-76"/>
      </g>
      <g transform="rotate(-34)">
        <g style={spin(a,6,'float')}>
          <use href={'#'+u+'-arrays'}/><use href={'#'+u+'-arrays'} transform="scale(-1 1)"/>
          <rect x="-22" y="-30" width="44" height="62" rx="5" stroke={p} strokeWidth={k} fill={fill('metal')}/>
          <path d="M-22 9H22V25H-22Z" fill={fill('steel')}/>
          <path d="M-14 32V41H14V32ZM-20-20H20V-10H-20Z" fill={fill('metal')} stroke={ink} strokeWidth={k}/>
          <path d="M-24 38Q0 51 24 38L18 32H-18Z" fill={s}/>
          <circle r="12" fill={night} stroke={p} strokeWidth={k*2}/>
          <circle r="8" fill={fill('frost')}/>
          <circle r="3" fill={ink}/>
          <path d="M-27-46A27 23 0 0 0 27-46Z" fill={fill('frost')} stroke={p} strokeWidth={k}/>
          <ellipse cy="-45" rx="27" ry="8" fill={fill('steel')} stroke={ink} strokeWidth={k*2}/>
          <path d="M-12-42 0-61 12-42" stroke={p} strokeWidth={k*2}/>
          <use href={'#'+u+'-star'} y="-61" style={spin(a,2,'flash')}/>
        </g>
      </g>
    </g>
  </g>;
}

export function AlarmBeacon(a:ArtProps) {
  const {uid:u,p,s,ink,n,step:k,glow}=a;
  const fill=paint(u);
  return <g className="dv-optics">
    <Optics a={a}/>
    <defs>
      <linearGradient id={u+'-siren'}>
        <stop stopColor={night}/><stop offset=".12" stopColor={s}/><stop offset=".33" stopColor={p}/><stop offset=".48" stopColor={s}/><stop offset=".75" stopColor="#780525"/><stop offset="1" stopColor={s}/>
      </linearGradient>
      <linearGradient id={u+'-light'}>
        <stop stopColor={ink}/><stop offset=".2" stopColor={p}/><stop offset="1" stopColor={s} stopOpacity="0"/>
      </linearGradient>
      <g id={u+'-ray'}>
        <path d="M0-5 86-39V46L0 9Z" fill={fill('light')} opacity={.8*glow}/>
        <path d="M0 1 87-1 87 3 0 4Z" fill={fill('light')}/>
      </g>
    </defs>
    <path d="M102 29H204L223 18H336L350 30H462V111L434 144H124Z" fill={night} stroke={s} strokeWidth={k*1.8}/>
    <path d="M112 38H453V102L425 136H143Z" fill={fill('steel')} stroke={p} strokeWidth={k*1.5}/>
    <path d="M212 30 227 22H327L337 30Z" fill={fill('metal')}/>
    <path d="M157 48H270M361 49H438V100L406 132" stroke={p} strokeWidth={k}/>
    <path d="M150 37H454V100L424 137H147" stroke={ink} strokeWidth={2*k} pathLength="240" strokeDasharray="25 215" style={spin(a,4,'trace')}/>
    <path d="M232 150H386M228 156H304 M405 145H434L466 110V69" stroke={s} strokeWidth={k}/>
    {Array.from({length:n},(_,i)=><g key={i} transform={'translate('+(167+246*i/n)+' 121)'}>
      <path d={'M0 0h'+(156/n)+'l-6 10h-'+(156/n)+'Z'} fill={i%4===0?p:s} style={spin(a,2,'flash',-i/n)}/>
    </g>)}
    <path d="M424 57 418 87H413L408 57Z" fill={p}/><circle cx="415" cy="98" r="5" fill={ink}/>
    <ellipse cx="89" cy="94" rx="88" ry="80" fill={fill('aura')} opacity={glow}/>
    <path d="M21 128V145A68 23 0 0 0 157 145V128Z" fill={fill('metal')} stroke={p} strokeWidth={k*1.6}/>
    <path d="M22 133V141A67 23 0 0 0 156 141V133A67 23 0 0 1 22 133Z" fill={night}/>
    <ellipse cx="89" cy="127" rx="68" ry="23" fill={fill('steel')} stroke={ink} strokeWidth={k*2}/>
    <path d="M33 125 41 61Q47 30 89 30Q131 30 137 61L145 125A56 17 0 0 1 33 125Z" fill={fill('siren')} stroke={p} strokeWidth={k*1.7}/>
    <ellipse cx="89" cy="121" rx="49" ry="15" fill={s} stroke={p} strokeWidth={k*1.6}/>
    <path d="M54 117Q89 108 124 117V126Q89 139 54 126Z" fill={fill('steel')} stroke={p}/>
    <rect x="73" y="82" rx="4" width="32" height="39" fill={fill('metal')}/>
    <g transform="translate(89 82)">
      <g style={spin(a,1.7,'flash')}>
        <use href={'#'+u+'-ray'}/><use href={'#'+u+'-ray'} transform="scale(-1 1)"/>
      </g>
      <g style={spin(a,4)}>
        <circle r="27" fill={s} stroke={ink} strokeWidth={k*1.8}/>
        <circle r="22" stroke={p} strokeWidth="5" strokeDasharray="48 7 29 54"/>
        <circle r="27" fill={fill('hot')}/>
        <circle r="9" fill={ink}/>
      </g>
    </g>
    {['','translate(178 0) scale(-1 1)'].map(t=><g key={t} transform={t}>
      <path d="M44 106 49 61Q51 44 74 41Q61 52 60 66L55 106Z" fill={ink} opacity=".68"/>
      <path d="M89 5V18M40 14 48 27M12 40 26 48" stroke={p} strokeWidth={k*4} strokeLinecap="round" style={spin(a,1.7,'flash')}/>
    </g>)}
    <use href={'#'+u+'-star'} x="43" y="140"/>
  </g>;
}
