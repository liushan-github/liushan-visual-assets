import { bright, muted, short, mix, fit, type PlotProps } from './plotShared';
import { curve } from './geometry';

export function Cartesian({width:w,variant,rows,uid,primary:p,secondary:s,active}:PlotProps) {
  const dual=variant==='dual-trend',falls=variant==='delta-falls';
  const x0=47,x1=w-14,len=x1-x0,top=52,bottom=184;
  const n=rows.length,dx=len/(dual?Math.max(1,n-1):n);
  const location=(i:number)=>dual&&n===1?x0+len/2:x0+(dual?i:i+.5)*dx;
  let sum=0;
  const segments=rows.map((d,i)=>{
    const base=falls && i<n-1 ? sum:0;
    sum=base+d.value;
    return {base,end:sum,second:d.other??0};
  });
  const data=segments.flatMap(d=>[d.base,d.end,d.second]);
  const hi=Math.max(...data,0),lo=Math.min(...data,0);
  const range=hi-lo || 1;
  const exp=Math.pow(10,Math.floor(Math.log10(range/4)));
  const step=exp*Math.ceil(range/(4*exp));
  const limit=Math.max(Math.ceil(hi/step),lo===0?1:0)*step;
  const lower=Math.floor(lo/step)*step;
  const scale=(v:number)=>bottom-(bottom-top)*(v-lower)/(limit-lower);
  const gap=Math.max(1,Math.ceil(n*44/len));
  return <>
    {Array.from({length:Math.round((limit-lower)/step)+1},(_,i)=>{
      const value=lower+i*step, y=scale(value), label=short(value);
      return <g key={i}>
        <text x={x0-9} y={y+4} fontSize={fit(label,36,12)} textAnchor="end" fill={muted}>{label}</text>
        <path d={'M'+x0+' '+y+'H'+x1} stroke={p} strokeOpacity={Math.abs(value)<step*.001?.36:.15} strokeDasharray={Math.abs(value)<step*.001?undefined:'3 4'}/>
      </g>;
    })}
    {dual ? [s,p].map((color,series)=>{
      const points=segments.map(({end,second},i)=>({x:i*dx,y:scale(series?end:second)}));
      const line=n===1 ? 'M0 '+points[0].y+'H'+len : curve(points);
      return <g key={series} transform={'translate('+x0+' 0)'}>
        <defs>
          <linearGradient id={uid+'-area'+series} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".45"/><stop offset="1" stopColor={color} stopOpacity=".015"/>
          </linearGradient>
        </defs>
        <path d={line+' V'+bottom+'H0Z'} fill={'url(#'+uid+'-area'+series+')'}/>
        <path d={line} fill="none" stroke={color} strokeOpacity=".14" strokeWidth="7"/>
        <path d={line} stroke={color} strokeWidth="2.7" fill="none" strokeLinejoin="round"/>
        <path d={line} stroke={bright} strokeWidth="2.4" fill="none" pathLength="200" strokeDasharray="12 188" className="dv-a-trace"/>
        {points.map(({y},i)=>(n<22||i===active||i===n-1)&&<g key={i} transform={'translate('+(location(i)-x0)+' '+y+')'}>
          {(active??n-1)===i&&<circle r="10" fill={color} fillOpacity=".24" className="dv-a-glint"/>}
          <circle r={i===active?4.8:3.05} stroke={color} fill={i===active?bright:'#101C35'} strokeWidth="2"/>
        </g>)}
      </g>;
    }) : segments.map(({base,end},i)=>{
      const x=location(i),v=end-base,isTotal=falls&&i===n-1;
      const y=scale(end),y0=scale(base);
      const size=Math.min(45,dx*.58),d=Math.min(5,dx*.12);
      const color=isTotal?bright:v>=0?p:s;
      const label=(falls&&i>0&&!isTotal&&v>0?'+':'')+short(v);
      return <g key={i} opacity={active===null||active===i?1:.62}>
        {falls ? <>
          {i<n-1&&<path d={'M'+(x+size/2)+' '+y+'h'+(dx-size)} stroke={muted} strokeDasharray="3 2"/>}
          <rect x={x-size/2} y={Math.min(y,y0)} width={size} height={Math.abs(y-y0)} fill={color} fillOpacity=".22"/>
          <rect x={x-size/2} y={Math.min(y,y0)} width={size} height={Math.abs(y-y0)}
            fill={color} opacity=".64" mask={'url(#'+uid+'-fade)'}/>
          <path d={'M'+(x-size/2)+' '+y+'h'+size} stroke={color} strokeWidth="2.7"/>
        </> : v!==0&&<g transform={'translate('+x+' '+y+')'}>
          <path d={'M'+(-size/2)+' 0L0 '+d+'v'+(y0-y)+'l'+(-size/2)+' '+(-d)+'Z'} fill={'url(#'+uid+'-solid)'}/>
          <path d={'M'+(size/2)+' 0L0 '+d+'v'+(y0-y)+'l'+size/2+' '+(-d)+'Z'} fill={'url(#'+uid+'-solid)'} opacity=".52"/>
          <path d={'M0 '+d+'V'+(d+y0-y)} stroke={p} opacity=".8"/>
          <path d={'M'+(-size/2)+' 0L0 '+(-d)+' '+size/2+' 0 0 '+d+'Z'} fill={mix(p,bright,.54)} stroke={p} strokeWidth="1.2"/>
          <path d={'M'+(-size/2)+' 0L0 '+d+' '+size/2+' 0'} fill="none" stroke={bright} strokeWidth="1.3" className="dv-a-glint"/>
        </g>}
        {(n<=12||active===i)&&<text x={x} y={v<0?Math.min(197,y+13):y-(falls?6:10)} fontWeight="600" textAnchor="middle"
          fontSize={fit(label,dx*.96,13)} fill={falls?color:bright}>{label}</text>}
      </g>;
    })}
    {rows.map(({label},i)=>{
      const x=location(i);
      return <g key={i} data-index={i}>
        {active===i&&dual&&<path d={'M'+x+' 40V188'} stroke={bright} strokeOpacity=".6" strokeDasharray="2 4"/>}
        {((i%gap===0 && (n-i>gap/2 || gap===1))||i===n-1)&&
          <text x={x} y="213" fontSize={fit(label,Math.min(dx*gap,dual&&i===n-1?29:58),12.8)}
            fill={active===i?bright:muted} textAnchor="middle">{label}</text>}
        <rect x={Math.max(x0-8,x-dx/2)} y="34" width={Math.min(x1+8,x+dx/2)-Math.max(x0-8,x-dx/2)} height="184" fill={p} fillOpacity={active===i?.055:0}/>
      </g>;
    })}
  </>;
}

export function Mirror({rows,width:w,primary:p,secondary:s,active}:PlotProps) {
  const dy=Math.min(39,178/rows.length),cx=w/2;
  const max=Math.max(1e-12,...rows.flatMap(d=>[d.value,d.other??0])),length=cx-72;
  return <g transform={'translate('+cx+' 125)'}>
    <path d="M-34 -87V87M34 -87V87" stroke={muted} strokeOpacity=".25"/>
    {rows.map(({value,other,label},i)=>{
      const y=(i-(rows.length-1)/2)*dy;
      return <g key={i} data-index={i} transform={'translate(0 '+y+')'}>
        <rect x={-cx} y={-dy/2} width={w} height={dy} fill={p} fillOpacity={i===active?.1:0}/>
        <text y="5" textAnchor="middle" fontSize={fit(label,59,Math.min(14,dy*.72))}>{label}</text>
        {[value,other??0].map((v,j)=>{
          const c=j?s:p,dir=j?1:-1,x=dir*35,span=length*v/max,t=short(v);
          return <g key={j}>
            <path d={'M'+x+' 0h'+(length*dir)} stroke={c} strokeOpacity=".09" strokeWidth={dy*.45}/>
            <path d={'M'+x+' 0h'+(span*dir)} stroke={c} strokeOpacity=".74" strokeDasharray="4 1" strokeWidth={dy*.45}/>
            <path d={'M'+x+' 0h'+(span*dir)} stroke={c} strokeOpacity=".23" strokeWidth={dy*.45}/>
            <path d={'M'+(x+span*dir)+' '+(-dy*.225)+'v'+dy*.45} stroke={bright} strokeWidth="1.7" className="dv-a-glint"/>
            <text x={x+(span+6)*dir} y="4.5" fill={c} textAnchor={j?'start':'end'} fontSize={fit(t,31,Math.min(13,dy*.64))}>{t}</text>
          </g>;
        })}
      </g>;
    })}
  </g>;
}

export function Matrix({rows,width:w,primary:p,secondary:s,active,captions,labels}:PlotProps) {
  const levels=rows.map(d=>d.value);
  const max=Math.max(...levels),min=Math.min(...levels);
  const cols=Math.max(...rows.map(r=>r.col??0))+1, lines=Math.max(...rows.map(r=>r.row??0))+1;
  const x=47,dx=(w-x-3)/cols,dy=146/lines;
  const color=(f:number)=>f<.45?mix('#0E2139',s,f*1.82+.1):mix(s,p,(f-.45)*1.818);
  const jump=Math.max(1,Math.ceil(42/dx));
  return <>
    <g transform={'translate('+(w-162)+' 18)'} fill={muted} fontSize="12">
      <text x="0" textAnchor="end">{short(min)}</text>
      {Array.from({length:10},(_,i)=><rect key={i} x={7+11*i} width="10" y="-9" height="9" rx="1" fill={color(i/9)}/>)}
      <text x="123">{short(max)}</text>
    </g>
    {Array.from({length:lines},(_,i)=>{
      const label=labels[i]||String(i+1);
      return <text key={i} x={x-9} y={44+dy*(i+.5)+4} textAnchor="end" fontSize={fit(label,36,Math.min(dy*.74,13))} fill={muted}>{label}</text>;
    })}
    {Array.from({length:cols},(_,i)=>{
      const title=captions[i]||String(i+1);
      return i%jump===0&&<text key={i} x={x+dx*(i+.5)} y="211" textAnchor="middle"
        fontSize={fit(title,Math.min(40,dx*jump),12)} fill={muted}>{title}</text>;
    })}
    {rows.map(({row=0,col=0,value},i)=>{
      const f=max===min?.55:(value-min)/(max-min);
      return <rect key={i} data-index={i} x={x+dx*col} y={44+dy*row} width={dx-Math.min(dx*.12,3.5)} height={dy-Math.min(dy*.14,3)}
        rx="2.4" fill={color(f)} stroke={active===i?bright:'none'} strokeWidth="2" className={f>.93?'dv-a-glint':''}/>;
    })}
  </>;
}
