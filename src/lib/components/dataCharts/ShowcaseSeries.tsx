import { bright, muted, mix, fit, short, type PlotProps, type PlotRow } from './plotShared';

// Keep labels clear of neighbouring samples, including at the minimum frame width.
function ticks(rows: PlotRow[], step: number, x: (i:number)=>number) {
  const stride=Math.ceil(51/step);
  return rows.map(({label},i)=>i%stride ? null :
    <text key={i} x={x(i)} y="211" textAnchor="middle" fill={muted}
      fontSize={fit(label,Math.min(52,step*stride-5),12)}>{label}</text>);
}

export function RangeBeam({ rows, width:w, primary:p, secondary:s, active, uid }:PlotProps) {
  const lo=Math.min(...rows.map(r=>r.other!)), hi=Math.max(...rows.map(r=>r.value));
  const span=hi-lo || Math.abs(hi)*.05 || 1;
  const raw=Math.max(span/4,Number.MIN_VALUE), decade=10**Math.floor(Math.log10(raw))||Number.MIN_VALUE;
  const interval=(raw/decade<1.2?1:raw/decade<2.5?2:raw/decade<5?5:10)*decade;
  const bottom=Math.floor((lo-.04*span)/interval)*interval, top=Math.ceil((hi+.04*span)/interval)*interval;
  const dx=(w-62)/rows.length, bar=Math.min(dx*.52,24);
  const x=(i:number)=>43+dx*(i+.5), y=(n:number)=>187-142*(n-bottom)/(top-bottom);
  const trace=(key:'value'|'other')=>rows.map((r,i)=>x(i)+','+y(r[key]!)).join(' ');
  return <>
    <defs>
      <linearGradient id={uid+'-beam'} x2="1" y2="0">
        <stop stopColor={bright} stopOpacity=".9"/><stop offset=".22" stopColor={p} stopOpacity=".35"/>
        <stop offset=".7" stopColor={s} stopOpacity=".12"/><stop offset="1" stopColor={bright} stopOpacity=".6"/>
      </linearGradient>
    </defs>
    {Array.from({length:1+Math.round((top-bottom)/interval)},(_,i)=>{
      const value=bottom+interval*i, t=short(+value.toPrecision(5));
      return <g key={i} transform={'translate(0 '+y(value)+')'}>
        <path d={'M41 0H'+(w-12)} stroke={p} strokeOpacity=".18" strokeDasharray="2 5"/>
        <text x="35" y="4" textAnchor="end" fontSize={fit(t,35,12)} fill={muted}>{t}</text>
      </g>;
    })}
    {(['value','other'] as const).map((key,k)=><g key={key} fill="none" stroke={k?s:p}>
      <polyline points={trace(key)} strokeWidth="6" opacity=".1"/>
      <polyline points={trace(key)} strokeWidth="1.35" strokeDasharray="3 3" opacity=".9"/>
      <polyline points={trace(key)} className="dv-a-trace" stroke={bright} strokeWidth="1.6" pathLength="200" strokeDasharray="6 194"/>
    </g>)}
    {rows.map(({value,other},i)=>{
      const a=y(value),b=y(other!),d=Math.max(.01,b-a),on=active===i,m=x(i);
      return <g key={i} data-index={i} transform={'translate('+m+' 0)'}>
        {on&&<rect x={-dx*.5} y="35" width={dx} height="157" fill={p} opacity=".09"/>}
        <rect x={-bar/2} y={a} width={bar} height={d} fill={'url(#'+uid+'-solid)'} rx="1.5"/>
        <rect x={-bar/2} y={a} width={bar} height={d} fill={'url(#'+uid+'-beam)'} rx="1.5"/>
        {[a,b].map((v,k)=><g key={k} transform={'translate(0 '+v+')'}>
          <path d={'M'+(-bar*.7)+' 0h'+bar*1.4} stroke={k?s:p} strokeWidth="4"/>
          <path d={'M'+(-bar*.64)+' 0h'+bar*1.28} stroke={bright} strokeWidth="1.3"/>
          <circle className="dv-a-glint" r={on?4:2.2} fill="white"/>
        </g>)}
        <rect x={-dx/2} width={dx} y="32" height="164" fill="transparent"/>
      </g>;
    })}
    {ticks(rows,dx,x)}
  </>;
}

export function StereoPulse({rows,primary:p,secondary:s,width:w,active,uid}:PlotProps) {
  const dx=(w-32)/rows.length, size=Math.min(17,dx*.64), middle=114;
  const x=(i:number)=>16+(i+.5)*dx;
  return <>
    <defs>
      {[p,s].map((color,k)=><linearGradient key={k} id={uid+'-signal'+k} x2="0" y2="1">
        <stop stopColor="white"/><stop offset=".14" stopColor={mix(bright,color,.55)}/>
        <stop offset=".48" stopColor={color}/><stop offset="1" stopColor={color} stopOpacity=".23"/>
      </linearGradient>)}
    </defs>
    {[43,78.5,114,149.5,185].map((y,i)=><path key={i} d={'M7 '+y+'H'+(w-7)}
      stroke={p} strokeDasharray={i===2?'none':'2 4'} strokeOpacity={i===2?.8:.21}/>)}
    <ellipse cx={w/2} cy={middle} rx={w/2} ry="83" opacity=".7" fill={'url(#'+uid+'-aura)'}/>
    {rows.map((row,i)=><g key={i} transform={'translate('+x(i)+' '+middle+')'} data-index={i}>
      {active===i&&<path d="M0 -79V79" stroke={bright} strokeDasharray="3 2"/>}
      {[row.value,row.other!].map((v,k)=>{
        const height=v*.7;
        return height>0&&<g key={k} transform={k?'scale(1 -1)':undefined}>
          <rect x={-size/2} width={size} y={-height-1.6} height={height} rx={size*.2} fill={'url(#'+uid+'-signal'+k+')'}/>
          <path d={'M'+(-size/2)+' '+(-height-4)+'h'+size} stroke={k?s:p} strokeWidth="2" className="dv-a-glint" style={{animationDelay:-i*.08+'s'}}/>
          {(v>=90||active===i)&&<circle r="2.5" cy={-height-4} fill="white"/>}
        </g>;
      })}
      <rect x={-dx/2} y="-81" height="162" width={dx} fill={active===i?bright:'transparent'} fillOpacity=".18"/>
    </g>)}
    {ticks(rows,dx,x)}
  </>;
}

export function RidgeLines({rows,width:w,uid,primary:p,secondary:s,labels,captions,active}:PlotProps) {
  const count=rows[rows.length-1].row!+1, cols=rows.length/count;
  const peak=Math.max(...rows.map(r=>r.value))||1;
  const depth=count===1?0:Math.min(41,102/(count-1)), spread=(count-1)*depth;
  const length=w-84-spread*.31, height=143-spread*.76;
  const selected=active===null?undefined:rows[active]?.row;
  const stride=Math.max(1,Math.ceil(38*(cols-1)/length));
  return <>
    <path d={'M65 193h'+length+'l'+spread*.31+' -'+spread+'h-'+length+'Z'} fill={s} fillOpacity=".12" stroke={s} strokeOpacity=".32"/>
    {Array.from({length:count},(_,k)=>{
      const group=rows.slice(k*cols,(k+1)*cols);
      const d=spread-k*depth,x0=65+d*.31,base=193-d;
      const x=(i:number)=>x0+(cols===1?.5:i/(cols-1))*length,y=(value:number)=>base-height*value/peak;
      const path='M'+group.map((r,i)=>x(i)+' '+y(r.value)).join('L');
      const color=mix(p,s,.07+.5*k/Math.max(1,count-1)), title=labels[k]||'测线 '+(k+1);
      return <g key={k} opacity={selected===undefined||selected===k?1:.33}>
        <defs>
          <linearGradient id={uid+'-ice'+k} gradientUnits="userSpaceOnUse" x1="0" y1={base-height} x2="0" y2={base}>
            <stop stopColor={p}/><stop offset=".4" stopColor={color} stopOpacity=".85"/>
            <stop offset=".8" stopColor={s} stopOpacity=".59"/><stop offset="1" stopColor="#061634" stopOpacity=".75"/>
          </linearGradient>
        </defs>
        <path d={'M'+(x0-12)+' '+base+'h'+(length+13)} stroke={color} strokeOpacity=".66"/>
        <text x={x0-11} y={base-4} textAnchor="end" fontSize={fit(title,50,13)} fill={mix(bright,color,.24)}>{title}</text>
        <path d={path+'V'+base+'H'+x0+'Z'} fill={'url(#'+uid+'-ice'+k+')'}/>
        {group.slice(1).map((r,i)=><path key={i} d={'M'+x(i)+' '+y(group[i].value)+'L'+x(i+1)+' '+y(r.value)+' '+(x(i)+.5*(x(i+1)-x(i)))+' '+base+'Z'}
          fill={i%2?bright:s} opacity={i%2?.17:.23}/>)}
        <path d={path} stroke={color} strokeWidth="2.1" fill="none" strokeLinejoin="round"/>
        <path d={path} className="dv-a-trace" stroke="white" pathLength="200" strokeDasharray="16 184" strokeWidth="2" fill="none"/>
        {group.map(({value},i)=>{
          const index=k*cols+i, mark=active===index||value===peak;
          const prev=group[Math.max(0,i-1)].value, next=group[Math.min(group.length-1,i+1)].value;
          const l=cols===1?x0:i?(x(i-1)+x(i))/2:x(i)-5;
          const r=cols===1?x0+length:i<cols-1?(x(i+1)+x(i))/2:x(i)+5;
          return <g key={index} data-index={index}>
            <path d={'M'+l+' '+(base+2)+'V'+(y((prev+value)/2)-4)+'L'+x(i)+' '+(y(value)-4)+' '+r+' '+(y((value+next)/2)-4)+'V'+(base+2)+'Z'}
              fill="transparent"/>
            <path d={'M'+x(i)+' '+y(value)+'V'+base} stroke={color} strokeOpacity={mark?.9:.33}/>
            <circle cx={x(i)} cy={y(value)} r={mark?4:1.65} fill={bright} stroke={color}/>
            {k===count-1&&i%stride===0&&<text x={x(i)} y="211" fontSize={fit(captions[i]||String(i+1),29,11)}
              fill={muted} textAnchor="middle">{captions[i]||String(i+1)}</text>}
          </g>;
        })}
      </g>;
    })}
  </>;
}
