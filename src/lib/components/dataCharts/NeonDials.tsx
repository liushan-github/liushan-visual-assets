import { bright, muted, short, meanValue, mix, fit, type PlotProps } from './plotShared';
import { polar } from './geometry';

const point=(r:number,a:number)=>{
  const {x,y}=polar(r,a);
  return x.toFixed(4)+' '+y.toFixed(4);
};
function ring(inner:number,outer:number,start:number,end:number) {
  const long=end-start>180?1:0;
  return 'M'+point(outer,start)+'A'+outer+' '+outer+' 0 '+long+' 1 '+point(outer,end)+
    'L'+point(inner,end)+'A'+inner+' '+inner+' 0 '+long+' 0 '+point(inner,start)+'Z';
}

export function HoloPie({rows,width:w,uid,primary:p,secondary:s,active}:PlotProps) {
  const cx=Math.min(w*.293,139),x=cx*2+15, r=cx*.85;
  const total=rows.reduce((v,row)=>v+row.value,0);
  const colors=[p,s,mix(s,'#CF86FF',.69),'#FFBE6A','#95FFB7','#F689B8'];
  const step=Math.min(42,168/rows.length);
  let start=-116;
  const slices=rows.map(({value},i)=>{
    const sweep=total?360*value/total:0, end=start+sweep, gap=Math.min(1.45,sweep*.08);
    const mid=start+sweep/2;
    const d=ring(r*.52,r,start+gap,end-gap);
    const rim=ring(r*.966,r,start+gap,end-gap);
    const offset=polar(active===i?7:1.1,mid);
    start=end;
    return {i,d,rim,offset,color:colors[i],value};
  });
  const selection=active??rows.findIndex(row=>row.value===Math.max(...rows.map(a=>a.value)));
  return <>
    <g transform={'translate('+cx+' 113)'}>
      <ellipse cy="36" rx={cx} ry={r*.7} fill={'url(#'+uid+'-aura)'}/>
      <g transform="translate(0 34) scale(1 .58)">
        <circle r={r+12} stroke={p} strokeOpacity=".35" fill="none"/>
        <circle r={r+8} pathLength="200" stroke={s} strokeOpacity=".9" strokeWidth="4" strokeDasharray="1 2" fill="none" className="dv-a-spin"/>
        <circle r={r+2} stroke={p} strokeWidth="1.3" fill="#091D3C" fillOpacity=".6"/>
      </g>
      <g transform="scale(1 .61)">
        {slices.map(({i,color})=><defs key={i}>
          <linearGradient id={uid+'-slice'+i} x2=".15" y2="1">
            <stop stopColor={mix(color,bright,.56)}/><stop offset=".42" stopColor={color}/>
            <stop offset="1" stopColor={mix(color,'#17356B',.24)}/>
          </linearGradient>
          <linearGradient id={uid+'-wall'+i}>
            <stop stopColor={mix(color,'#071432',.7)}/><stop offset=".6" stopColor={mix(color,'#05132B',.32)}/>
            <stop offset="1" stopColor={mix(color,'#071432',.75)}/>
          </linearGradient>
        </defs>)}
        {!total&&<circle fill="none" r={r*.76} stroke={p} strokeOpacity=".2" strokeWidth={r*.48}/>}
        {slices.filter(t=>t.value>0).sort((a,b)=>a.offset.y-b.offset.y).map(({i,d,offset,color})=>
          <g key={i} data-index={i} transform={'translate('+offset.x+' '+offset.y+')'}>
            <path id={uid+'-cast'+i} d={d} fill={'url(#'+uid+'-wall'+i+')'}/>
            {Array.from({length:13},(_,j)=><use key={j} href={'#'+uid+'-cast'+i} y={26-2*j}/>)}
            <path d={d} transform="translate(0 23)" stroke={color} strokeWidth="1.6" fill="none" opacity=".62"/>
          </g>)}
        {slices.map(({i,d,rim,offset,value,color})=>value>0&&<g key={i} data-index={i} transform={'translate('+offset.x+' '+offset.y+')'}>
          <path d={d} fill={'url(#'+uid+'-slice'+i+')'} stroke={active===i?bright:color} strokeWidth="1.4"/>
          <path d={rim} fill={bright} opacity=".7"/>
        </g>)}
      </g>
      <text y="11" textAnchor="middle" fontSize="18" fontWeight="700">{total?short(+(100*rows[selection].value/total).toFixed(1))+'%':'—'}</text>
    </g>
    {rows.map(({value,label},i)=>{
      const size=w-x-4, fraction=total?value/total:0;
      return <g key={i} data-index={i} transform={'translate('+x+' '+(124+step*(i-(rows.length-1)/2))+')'}>
        <rect x="-5" y={-step/2} width={size+8} height={step} rx="4" fill={colors[i]} fillOpacity={active===i?.15:0}/>
        <path d="M0 -11H11L8 -2H-3Z" fill={colors[i]}/>
        <text x="17" fontSize={fit(label,size-73,14)}>{label}</text>
        <text x={size} textAnchor="end" fill={colors[i]} fontSize="14" fontWeight="650">{(fraction*100).toFixed(1)}%</text>
        <path d={'M0 8h'+size} stroke={colors[i]} strokeWidth="3.4" strokeOpacity=".18"/>
        <path d={'M0 8h'+size*fraction} stroke={colors[i]} strokeWidth="3.4"/>
      </g>;
    })}
  </>;
}

export function PowerDial({rows,width:w,uid,primary:p,secondary:s}:PlotProps) {
  const value=rows[0].value,angle=180+1.8*value;
  const cx=w/2;
  return <g transform={'translate('+cx+' 177)'} data-index={0}>
    <defs>
      <linearGradient id={uid+'-rim'} x2="0" y2="1"><stop stopColor={bright}/><stop offset=".4" stopColor={p}/><stop offset="1" stopColor={s}/></linearGradient>
      <radialGradient id={uid+'-axle'} cx=".34" cy=".21" r=".78">
        <stop stopColor="white"/><stop offset=".19" stopColor={p}/><stop offset=".52" stopColor={s}/>
        <stop offset=".78" stopColor="#431E21"/><stop offset="1" stopColor={p}/>
      </radialGradient>
    </defs>
    <path d={ring(1,142,180,360)} fill={'url(#'+uid+'-aura)'}/>
    <path d={ring(136,138,180,360)} fill={'url(#'+uid+'-rim)'}/>
    <path d={ring(81,83,184,356)} fill={p} opacity=".42"/>
    <path d={ring(58,74,180,360)} fill={s} opacity=".09"/>
    {Array.from({length:50},(_,i)=>{
      const a=180+i*3.6,c=mix(s,p,i/49);
      const portion=Math.min(1,Math.max(0,value/2-i));
      return <g key={i}>
        <path d={ring(109,128,a+.35,a+3.25)} fill={c} opacity=".17"/>
        {portion>0&&<path d={ring(109,128,a+.35,a+.35+2.9*portion)} fill={c}/>}
        <path d={ring(62,71,a+.6,a+2.8)} fill={c} opacity={.14+.5*portion}/>
      </g>;
    })}
    {Array.from({length:101},(_,i)=>{
      const a=180+i*1.8;
      return <g key={i}>
        <path d={'M'+point(133,a)+'L'+point(i%10?130:126,a)} stroke={p} strokeWidth={i%10?.8:2.4}/>
        {i%10===0&&<text x={polar(95,a).x} y={polar(95,a).y+4.5} fill={i<=value?bright:muted} textAnchor="middle" fontSize="13">{i}</text>}
      </g>;
    })}
    <path d={'M'+(-cx+6)+' 3H-21M21 3H'+(cx-6)} stroke={s} strokeOpacity=".65"/>
    {[-1,1].map(d=><g key={d} transform={'scale('+d+' 1)'}>
      <path d={'M67 21H'+(cx-44)+'l18-12h14'} fill="none" stroke={p} opacity=".58"/>
      <path d="M78 12h28l-4 5H74ZM110 12h9l-4 5h-9ZM123 12h5l-4 5h-5Z" fill={s}/>
    </g>)}
    <g transform={'rotate('+angle+')'}>
      <path d="M-15 0 7 -6 121 0 7 6Z" fill={s}/>
      <path d="M-9 0 6 -4 121 0 8 1Z" fill={bright}/>
      <circle cx="120" r="6" fill={p} opacity=".65" className="dv-a-glint"/>
      <circle cx="120" r="2.5" fill="white"/>
    </g>
    <circle r="16" fill="#081429" stroke={p} strokeWidth="1.6"/>
    <circle r="11" fill={'url(#'+uid+'-axle)'}/>
    <text fontSize="23" y="39" textAnchor="middle" fontWeight="700" fill={bright}>{short(value)}%</text>
  </g>;
}

export function PolarClock({rows,width:w,uid,primary:p,secondary:s,active}:PlotProps) {
  const n=rows.length,cx=Math.min(130,w*.31),gap=360/n;
  const values=rows.map(row=>row.value);
  const max=Math.max(...values),min=Math.min(...values);
  const high=values.indexOf(max),low=values.indexOf(min);
  const current=active??high;
  return <>
    <g transform={'translate('+cx+' 125)'}>
      <circle r="90" fill={'url(#'+uid+'-aura)'}/>
      <circle r="84" fill="none" stroke={p} opacity=".7" strokeDasharray=".4 1.6" pathLength="240" strokeWidth="4" className="dv-a-spin"/>
      {[32,50,65,80,89].map(radius=><circle key={radius} r={radius} stroke={p} strokeOpacity=".32" fill="none"/>)}
      {rows.map(({value},i)=>{
        const a=gap*i-90, half=gap*.406;
        const radius=34+(max?value/max:0)*45;
        return <g key={i} data-index={i} opacity={active===null||active===i?1:.5}>
          <path d={ring(29,85,a-gap*.499,a+gap*.499)} fill="transparent"/>
          {value>0&&<path d={ring(34,radius,a-half,a+half)} fill={mix(s,p,max?value/max:0)}/>}
          {value>0&&<path d={ring(Math.max(34,radius-1.5),radius,a-half,a+half)} fill={bright}/>}
        </g>;
      })}
      <circle r="29" fill="#13141F" stroke={s}/>
      <text y="0" fontSize={fit(rows[current].label,49,13)} textAnchor="middle" fill={p}>{rows[current].label}</text>
      <text y="18" fontSize={fit(short(values[current]),49,16)} textAnchor="middle" fontWeight="700">{short(values[current])}</text>
    </g>
    {[high,low,-1].map((index,i)=>{
      const x=cx+112, label=i===2?'平均值':(i?'谷值':'峰值')+' · '+rows[index].label;
      const v=i===2?meanValue(values.reduce((a,b)=>a+b,0),n):values[index];
      return <g key={i} transform={'translate('+x+' '+(61+i*58)+')'} data-index={index<0?undefined:index}>
        <path d="M-9 -8v36" stroke={p} opacity=".43" strokeWidth="2"/>
        <text fontSize={fit(label,w-x-3,13)} fill={muted}>{label}</text>
        <text y="25" fontWeight="660" fontSize={fit(short(v),w-x-3,21)} fill={i?p:bright}>{short(v)}</text>
      </g>;
    })}
  </>;
}
