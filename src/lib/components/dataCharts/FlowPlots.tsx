import { bright, muted, short, mix, fit, type PlotProps } from './plotShared';

export function Funnel({width:w,rows,primary:p,secondary:s,active,uid}:PlotProps) {
  const cx=w*.26, n=rows.length, dy=Math.min(51,171/n), height=dy*.79;
  const max=Math.max(...rows.map(d=>d.value),1e-12),first=rows[0].value;
  const radius=(i:number)=>cx*.94*(rows[i]?.value??rows[n-1].value*.78)/max;
  return <>
    {rows.map(({label,value},i)=>{
      const h=height,top=radius(i),bottom=radius(i+1);
      const ratio=first?short(value/first*100)+'%':'—';
      const c=mix(p,s,i/Math.max(1,n-1));
      const y=126+(i-(n-1)/2)*dy,mid=(top+bottom)/2;
      return <g key={i} data-index={i} transform={'translate(0 '+y+')'} opacity={active===null||active===i?1:.56}>
        <defs>
          <linearGradient id={uid+'-segment'+i}>
            <stop stopColor={c}/><stop offset=".28" stopColor={c} stopOpacity=".69"/><stop offset=".65" stopColor={c} stopOpacity=".43"/>
            <stop offset="1" stopColor={c}/>
          </linearGradient>
        </defs>
        <rect y={-dy/2} width={w} height={dy} fill={c} fillOpacity={active===i?.085:0}/>
        <g transform={'translate('+cx+' '+(-h/2)+')'}>
          <path d={'M'+(-top)+' 0Q0 11 '+top+' 0L'+bottom+' '+h+'q'+(-bottom)+' 9 '+(-2*bottom)+' 0Z'}
            fill={'url(#'+uid+'-segment'+i+')'} stroke={c} strokeWidth=".9"/>
          <ellipse rx={top} ry={Math.min(5.5,dy*.13)} fill={c} fillOpacity=".56" stroke={mix(c,bright,.3)} strokeWidth="1.15"/>
          <path d={'M'+(-top*.78)+' 2L'+(-bottom*.78)+' '+(h+1)} stroke={bright} strokeWidth="2" opacity=".54"/>
        </g>
        <path d={'M'+(cx+mid+3)+' 0H'+w*.525} stroke={c} strokeOpacity=".64" strokeDasharray="2 3"/>
        <circle cx={w*.525} r={2.5} fill={c} className="dv-a-glint"/>
        <text x={w*.55} y="5" fontSize={fit(label,w*.145,Math.min(14,dy*.62))}>{label}</text>
        <text x={w*.832} y="5" textAnchor="end" fontWeight="600" fontSize={fit(short(value),w*.137,Math.min(15,dy*.61))}>{short(value)}</text>
        <text x={w-4} y="5" fill={c} textAnchor="end" fontSize={fit(ratio,w*.14,Math.min(14,dy*.61))}>{ratio}</text>
      </g>;
    })}
  </>;
}

export function Flow({width:w,rows,primary:p,secondary:s,active,captions,uid}:PlotProps) {
  const total=rows.reduce((sum,d)=>sum+d.value,0);
  const n=rows.length, gap=Math.min(13,76/n),span=170-(n-1)*gap;
  const left=w*.18,right=w*.63;
  let start=0;
  return <>
    <rect x={left-9} y={125-span/2} width="9" height={total?span:0} rx="1.5" fill={p}/>
    <text x={left-15} y="130" textAnchor="end" fontSize={fit(captions[0]||'',left-16,15)}>{captions[0]}</text>
    {rows.map(({label,value},i)=>{
      const h=total ? span*value/total : 0,y=125-span/2+start,z=40+start+i*gap;
      start+=h;
      const c=mix(p,s,i/Math.max(1,n-1));
      const a=left+(right-left)*.44,b=right-(right-left)*.44;
      return <g key={i} data-index={i} opacity={active===null||active===i?1:.38}>
        <defs>
          <linearGradient id={uid+'-flow'+i}>
            <stop stopColor={p} stopOpacity=".69"/><stop offset=".55" stopColor={c} stopOpacity=".22"/><stop offset="1" stopColor={c} stopOpacity=".66"/>
          </linearGradient>
        </defs>
        {value>0&&<>
          <path d={'M'+left+' '+y+'C'+a+' '+y+' '+b+' '+z+' '+right+' '+z+'v'+h+
            'C'+b+' '+(z+h)+' '+a+' '+(y+h)+' '+left+' '+(y+h)+'Z'} stroke={c} strokeOpacity=".65" strokeWidth=".7" fill={'url(#'+uid+'-flow'+i+')'}/>
          <path d={'M'+left+' '+(y+h/2)+'C'+a+' '+(y+h/2)+' '+b+' '+(z+h/2)+' '+right+' '+(z+h/2)}
            stroke={bright} strokeWidth="1.5" opacity=".85" pathLength="200" strokeDasharray="13 187"
            className="dv-a-trace" style={{animationDelay:(-.6*i)+'s'}} fill="none"/>
        </>}
        <rect x={right} y={z} width="8" height={h} rx="1.4" fill={c}/>
        <g transform={'translate(0 '+(z+h/2)+')'}>
          <rect x={right} y={-(h+gap)/2} width={w-right} height={h+gap} fill="transparent"/>
          <text x={right+16} y="5" fontSize={fit(label,w*.19,Math.min(14,.8*gap+h*.34))} fill={muted}>{label}</text>
          <text x={w-3} y="5" fontWeight="650" textAnchor="end" fontSize={fit(short(value),w*.123,Math.min(15,.8*gap+h*.34))} fill={c}>{short(value)}</text>
        </g>
      </g>;
    })}
  </>;
}
