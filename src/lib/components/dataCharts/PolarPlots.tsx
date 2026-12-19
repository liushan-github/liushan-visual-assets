import { bright, muted, short, mix, fit, clampPercent, type PlotProps } from './plotShared';
import { polar } from './geometry';

const point=(radius:number,angle:number)=>{
  const {x,y}=polar(radius,angle);
  return x+' '+y;
};

function arc(radius:number,start:number,end:number,back=false) {
  return 'A'+radius+' '+radius+' 0 '+(Math.abs(end-start)>180?1:0)+' '+(back?0:1)+' '+point(radius,end);
}

function sector(inner:number,outer:number,start:number,sweep:number) {
  const end=start+Math.min(359.999,sweep);
  return 'M'+point(outer,start)+arc(outer,start,end)+' L'+point(inner,end)+arc(inner,end,start,true)+'Z';
}

export function Orbit({variant,rows,primary:p,secondary:s,width:w,active,uid}:PlotProps) {
  const rose=variant==='night-rose',track=variant==='radial-track',n=rows.length;
  const total=rows.reduce((sum,d)=>sum+d.value,0);
  const max=Math.max(...rows.map(d=>d.value),1e-12);
  const cx=Math.min(118,w*.27),x=cx+105,dy=Math.min(40,171/n);
  const groupColors=[p,mix(p,s,.51),s,mix(s,'#ff9fc1',.72),'#ffcd83','#52edbe','#78a4ff','#c0b2ff'];
  const tones=rows.map((_,i)=>rose?mix(p,s,i/Math.max(1,n-1)):groupColors[i%groupColors.length]);
  let angle=-90;
  const largest=rows.findIndex(r=>r.value===max);
  const display=active===null ? (track?'达成率':rose?short(total):total?short(max/total*100)+'%':'—')
    : (track?short(rows[active].value)+'%':short(rows[active].value));
  const caption=active===null ? rows[largest]?.label || '占比' : '当前值';
  const hole=track ? Math.max(19,75-12*n) : rose?23:48;
  return <>
    <g transform={'translate('+cx+' 125)'}>
      <circle r="90" fill={'url(#'+uid+'-aura)'}/>
      <circle r="85" stroke={p} strokeWidth=".8" opacity=".45" fill="none"/>
      <circle r="80" pathLength="180" stroke={p} strokeWidth="3.5" opacity=".55" strokeDasharray=".52 1.48" fill="none" className="dv-a-spin"/>
      {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} d="M-3 -84L0 -89 3 -84Z" fill={p}/>)}
      {!rose&&!track&&<circle r="58" stroke={p} strokeOpacity=".12" fill="none" strokeWidth="28"/>}
      {rows.map(({value},i)=>{
        const proportion=total ? value/total : 0, sweep=rose ? 360/n : track?clampPercent(value)*3.6:360*proportion;
        const band=(75-hole)/n;
        const inner=track?75-band*(i+1)+band*.25:hole;
        const outer=rose?Math.sqrt(hole*hole+value/max*(75*75-hole*hole)):track?75-band*i:73;
        const gap=track?0:Math.min(2.6,sweep*.12), start=(track?-90:angle)+gap/2;
        const color=tones[i], selected=active===i;
        angle+=sweep;
        return <g key={i} data-index={i} opacity={active===null||selected?1:.48}>
          <defs>
            <linearGradient id={uid+'-ring'+i} x2=".43" y2="1">
              <stop stopColor={mix(color,bright,.42)}/><stop offset=".31" stopColor={color}/>
              <stop offset="1" stopColor={mix(color,'#0D2049',.42)}/>
            </linearGradient>
          </defs>
          {track&&<circle r={(outer+inner)/2} fill="none" stroke={color} strokeWidth={outer-inner} opacity=".17"/>}
          {value>0&&<>
            <path d={sector(inner,outer+(selected?2.5:0),start,sweep-gap)} fill={'url(#'+uid+'-ring'+i+')'} stroke={selected?bright:color} strokeWidth={selected?1.5:.6}/>
            {!track&&<path d={sector(Math.max(inner,outer-2),outer,start,sweep-gap)} fill={bright} opacity=".65"/>}
            {track&&<circle {...xy((inner+outer)/2,sweep-90)} r={Math.min(2.6,band*.25)} fill={bright}/>}
          </>}
        </g>;
      })}
      <circle r={hole-5} fill="#081529" fillOpacity=".65" stroke={p} strokeOpacity=".42" strokeDasharray="2 3"/>
      <text textAnchor="middle" y={hole>35?1:5} fontWeight="700" fontSize={fit(display,(hole-7)*1.83,rose?13:23)}>{display}</text>
      {hole>35&&!track&&<text fontSize={fit(caption,68,12)} fill={muted} textAnchor="middle" y="19">{caption}</text>}
    </g>
    {rows.map(({value,label},i)=>{
      const y=125+(i-(n-1)/2)*dy;
      const fraction=track?clampPercent(value)/100:total?value/total:0;
      const percentage=(fraction*100).toFixed(track&&Number.isInteger(value)?0:1)+'%';
      const length=w-x-6;
      return <g data-index={i} key={i} transform={'translate('+x+' '+y+')'}>
        <rect x="-6" y={-dy/2} width={length+10} height={dy} rx={4} fill={tones[i]} fillOpacity={active===i?.15:0}/>
        <path d="M0 -6l5 -5 5 5 -5 5Z" fill={tones[i]}/>
        <text x="17" y="0" fontSize={fit(label,length-77,Math.min(dy*.62,15))}>{label}</text>
        <text x={length} textAnchor="end" fontSize={Math.min(dy*.67,15)} fontWeight="650" fill={tones[i]}>{percentage}</text>
        <path d={'M0 7h'+length} stroke={tones[i]} strokeOpacity=".18" strokeWidth="3"/>
        <path d={'M0 7h'+length*fraction} stroke={tones[i]} strokeWidth="3"/>
      </g>;
    })}
  </>;
}

function xy(radius:number,angle:number) {
  const {x,y}=polar(radius,angle);
  return {cx:x,cy:y};
}

export function Radar({rows,primary:p,secondary:s,width:w,active,uid}:PlotProps) {
  const axes=rows.map((row,i)=>({...row,angle:-90+360*i/rows.length}));
  const polygon=(r:number)=>axes.map(d=>point(r,d.angle)).join(' ');
  const R=70;
  return <g transform={'translate('+w/2+' 124)'}>
    <circle r="90" fill={'url(#'+uid+'-aura)'}/>
    {[.2,.4,.6,.8,1].map(f=><polygon key={f} points={polygon(R*f)} stroke={p} strokeOpacity={.13+.25*f} strokeDasharray={f<1?'3 2':undefined} fill={p} fillOpacity=".025"/>)}
    {axes.map(({angle},i)=><path key={i} d={'M0 0L'+point(R,angle)} stroke={p} strokeOpacity=".26"/>)}
    {[s,p].map((color,index)=>{
      const locations=axes.map(d=>polar(R*clampPercent(index?d.value:d.other??0)/100,d.angle));
      return <g key={index}>
        <polygon points={locations.map(pt=>pt.x+' '+pt.y).join(' ')} stroke={color} strokeWidth="2.1"
          strokeDasharray={index?undefined:'4 2'} fill={color} fillOpacity={index?.24:.36} strokeLinejoin="round"/>
        {locations.map(({x,y},i)=><circle key={i} cx={x} cy={y} r={active===i?5:3} strokeWidth="1.8" stroke={color} fill={bright}/>)}
      </g>;
    })}
    {axes.map(({label,angle,value},i)=>{
      const {x,y}=polar(85,angle),side=Math.abs(x)>21;
      const text=label+' '+short(value);
      const font=fit(text,side?w/2-Math.abs(x)-4:82,rows.length>8?12:14);
      const half=180/rows.length;
      return <g key={i} data-index={i}>
        <path d={'M0 0L'+point(82,angle-half)+arc(82,angle-half,angle+half)+'Z'} fill={p} fillOpacity={active===i?.1:0}/>
        <text x={x} y={y+4+(!side&&rows.length>8?Math.sign(y)*3:0)} textAnchor={side?(x<0?'end':'start'):'middle'} fontSize={font}>
          {label}<tspan dx={font*.4} fontWeight="650" fill={p}>{short(value)}</tspan>
        </text>
      </g>;
    })}
    <circle r="4" stroke={p} strokeWidth="1.5" fill={bright} className="dv-a-glint" pointerEvents="none"/>
  </g>;
}

export function Liquid({rows,primary:p,secondary:s,uid,width:w,captions}:PlotProps) {
  const value=clampPercent(rows[0].value);
  const y=70-1.4*value, x=w*.29;
  return <>
    <g data-index={0} transform={'translate('+x+' 123)'}>
      <defs>
        <clipPath id={uid+'-bulb'}><circle r="70"/></clipPath>
        <radialGradient id={uid+'-glass'} cx=".45" cy=".41" r=".62">
          <stop stopColor={p} stopOpacity="0"/><stop offset=".68" stopColor="#061327" stopOpacity=".14"/>
          <stop offset=".88" stopColor={p} stopOpacity=".18"/><stop offset="1" stopColor={bright} stopOpacity=".6"/>
        </radialGradient>
      </defs>
      <circle r="88" fill={'url(#'+uid+'-aura)'}/>
      <circle r="82" fill="none" stroke={p} strokeOpacity=".54" pathLength="240" strokeWidth="6" strokeDasharray=".8 2.2"/>
      <circle r="75" stroke={p} strokeWidth="1.6" fill="#051630"/>
      <g clipPath={'url(#'+uid+'-bulb)'}>
        <g transform={'translate(0 '+y+')'}>
          {[s,p].map((c,i)=><path key={i} fill={i?'url(#'+uid+'-solid)':c} opacity={i?.9:.7}
            d={value===100||value===0?'M-300 0H300V180H-300Z':'M-300 0q35 -16 70 0t70 0t70 0t70 0t70 0t70 0t70 0t70 0V180H-300Z'}
            className={i?'dv-a-wave':'dv-a-wave dv-a-back'}/>)}
        </g>
        <circle r="70" fill={'url(#'+uid+'-glass)'}/>
        <path d="M-56 -26Q-41 -56 -9 -59" stroke={bright} opacity=".6" strokeWidth="4" strokeLinecap="round" fill="none"/>
        <text y="8" textAnchor="middle" stroke="#092045" strokeOpacity=".56" strokeWidth="3" paintOrder="stroke" fontSize="29" fontWeight="700">{short(value)}%</text>
      </g>
    </g>
    {[value,100-value].map((v,i)=>{
      const title=i?captions[1]??'':'已用容量',length=w*.405;
      return <g key={i} transform={'translate('+w*.56+' '+(81+79*i)+')'}>
        <text fill={muted} fontSize={fit(title,length,14)}>{title}</text>
        <text y="30" fontSize="25" fontWeight="650" fill={i?bright:p}>{short(v)}%</text>
        <path d={'M0 43h'+length} stroke={p} strokeOpacity=".22" strokeWidth="5"/>
        <path d={'M0 43h'+v/100*length} stroke={i?s:p} strokeWidth="5"/>
      </g>;
    })}
  </>;
}
