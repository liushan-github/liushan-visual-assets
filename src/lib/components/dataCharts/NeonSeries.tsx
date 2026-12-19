import { bright, muted, short, mix, fit, type PlotProps } from './plotShared';

const ticks = (count:number)=>Array.from({length:count},(_,i)=>i);
const bound=(value:number)=>{
  if(value<=0)return 1;
  const scale=Math.pow(10,Math.floor(Math.log10(value)));
  return Math.ceil(value*2/scale)*scale/2;
};

function Grid({w,limit,p,top=46,bottom=186,left=46,right=14,labelGap=7}:{
  w:number;limit:number;p:string;top?:number;bottom?:number;left?:number;right?:number;labelGap?:number;
}) {
  return <>{ticks(5).map(i=>{
    const y=bottom-(bottom-top)*i/4, text=short(limit*i/4);
    return <g key={i}>
      <text x={left-labelGap} y={y+4} textAnchor="end" fill={muted} fontSize={fit(text,left-labelGap-2,12)}>{text}</text>
      <path d={'M'+left+' '+y+'H'+(w-right)} stroke={p} strokeOpacity={i?.18:.38} strokeDasharray={i?'3 4':undefined}/>
    </g>;
  })}</>;
}

export function Bubbles({width:w,uid,primary:p,secondary:s,rows,captions,active}:PlotProps) {
  const xmax=bound(Math.max(...rows.map(r=>r.value))*1.1);
  const ymax=bound(Math.max(...rows.map(r=>r.other??0))*1.1);
  const maxWeight=Math.max(...rows.map(r=>r.weight??1));
  const maxRadius=Math.min(22,110/Math.sqrt(rows.length));
  // A bubble centered on either zero axis must clear its labels, even when selected.
  const x0=48+maxRadius,y0=193-maxRadius,top=55,span=w-x0-18;
  const data=rows.map((row,i)=>({...row,i})).sort((a,b)=>(b.weight??1)-(a.weight??1));
  const names=captions.slice(0,3).map((t,i)=>['X ','Y ','● '][i]+t).join('   /   ');
  return <>
    <text x={w-4} y="20" fontSize={fit(names,w*.58,13)} fill={p} textAnchor="end">{names}</text>
    <Grid w={w} limit={ymax} p={p} left={x0} right={18} top={top} bottom={y0} labelGap={maxRadius+7}/>
    {ticks(6).map(i=>{
      const x=x0+i*span/5, text=short(xmax*i/5);
      return <g key={i}>
        <path stroke={p} strokeOpacity=".15" d={'M'+x+' '+top+'V'+y0}/>
        <text x={x} y="210" textAnchor="middle" fontSize={fit(text,Math.min(35,span/6),12)} fill={muted}>{text}</text>
      </g>;
    })}
    {data.map(({i,value,weight,other},j)=>{
      const x=x0+value*span/xmax, y=y0-(other??0)/ymax*(y0-top);
      const r=maxRadius*Math.sqrt((weight??1)/maxWeight);
      const color=mix(p,s,j/Math.max(1,data.length-1));
      return <g key={i} data-index={i} transform={'translate('+x+' '+y+')'} opacity={active===null||active===i?1:.46}>
        <defs>
          <radialGradient id={uid+'-orb'+i} cx=".33" cy=".24" r=".8">
            <stop stopColor={bright}/><stop offset=".18" stopColor={color}/><stop offset=".62" stopColor={s} stopOpacity=".32"/>
            <stop offset=".84" stopColor={color} stopOpacity=".48"/><stop offset="1" stopColor={color}/>
          </radialGradient>
        </defs>
        <circle r={r} fill={'url(#'+uid+'-orb'+i+')'} stroke={color} strokeWidth="1"/>
        <ellipse cx={-r*.2} cy={-r*.61} rx={r*.36} ry={r*.13} transform="rotate(-21)" fill={bright} className="dv-a-glint"/>
        {active===i&&<circle r={r+4} fill="none" stroke={bright} strokeDasharray="3 2"/>}
      </g>;
    })}
  </>;
}

export function TwinColumns({width:w,uid,primary:p,secondary:s,rows,active}:PlotProps) {
  const limit=bound(Math.max(...rows.flatMap(r=>[r.value,r.other??0])));
  const dx=(w-60)/rows.length, r=Math.min(17,dx*.18), ry=Math.min(5,r*.29);
  return <>
    <Grid w={w} limit={limit} p={p} top={49}/>
    <defs>
      {[p,s].map((color,i)=><linearGradient key={i} id={uid+'-tube'+i}>
        <stop stopColor={color}/><stop offset=".18" stopColor={color} stopOpacity=".76"/>
        <stop offset=".29" stopColor={bright} stopOpacity=".75"/><stop offset=".43" stopColor={color} stopOpacity=".61"/>
        <stop offset=".84" stopColor={color} stopOpacity=".24"/><stop offset="1" stopColor={color}/>
      </linearGradient>)}
    </defs>
    {rows.map(({value,other,label},i)=><g key={i} transform={'translate('+(46+(i+.5)*dx)+' 186)'} data-index={i}>
      <rect x={-dx/2} y="-148" width={dx} height="180" fill={p} fillOpacity={active===i?.1:0}/>
      {[value,other??0].map((v,j)=>{
        if(!v)return null;
        const h=137*v/limit,c=j?s:p;
        return <g key={j} transform={'translate('+((j?1:-1)*r*1.14)+' 0)'}>
          <ellipse rx={r+2} ry={ry+1} fill={c} opacity=".31"/>
          <path d={'M'+(-r)+' 0 v-'+h+'h'+(2*r)+'v'+h+'a'+r+' '+ry+' 0 0 1 '+(-r*2)+' 0Z'}
            fill={'url(#'+uid+'-tube'+j+')'} stroke={c} strokeWidth=".75"/>
          <ellipse cy={-h} rx={r} ry={ry} stroke={bright} strokeWidth=".85" fill={mix(c,bright,.28)}/>
          <ellipse cy={-h} rx={r*.74} ry={ry*.63} fill={c} className="dv-a-glint"/>
          {active===i&&<text y={-h-8} textAnchor="middle" fontWeight="bold" fontSize={fit(short(v),dx*.48,12)}>{short(v)}</text>}
        </g>;
      })}
      <text textAnchor="middle" y="25" fontSize={fit(label,dx-4,13)} fill={muted}>{label}</text>
    </g>)}
  </>;
}

export function StrataWave({width:w,uid,primary:p,secondary:s,rows,active}:PlotProps) {
  const max=bound(Math.max(...rows.map(r=>r.value+(r.other??0))));
  const span=w-67,n=rows.length,step=span/Math.max(1,n-1);
  const pos=(i:number)=>46+(n===1?span*.5:i*step);
  const skip=Math.ceil(42/step);
  return <>
    <Grid w={w} limit={max} p={p} right={21}/>
    {[s,p].map((color,layer)=>{
      const y=rows.map(r=>186-140*(r.value+(layer?0:(r.other??0)))/max);
      // Both layers use identical easing at each sample. Non-negative
      // contributions therefore stay non-negative between samples too.
      let path='M46 '+y[0];
      if(n===1)path+='h'+span;
      for(let i=1;i<n;i++){
        const middle=pos(i)-step/2;
        path+='C'+middle+' '+y[i-1]+' '+middle+' '+y[i]+' '+pos(i)+' '+y[i];
      }
      return <g key={layer}>
        <defs>
          <linearGradient id={uid+'-sea'+layer} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor={color} stopOpacity=".8"/><stop offset=".55" stopColor={color} stopOpacity=".32"/><stop offset="1" stopColor={color} stopOpacity=".045"/>
          </linearGradient>
        </defs>
        <path d={path+' V186H46Z'} fill={'url(#'+uid+'-sea'+layer+')'}/>
        <path d={path} stroke={color} strokeOpacity=".16" strokeWidth="8" fill="none"/>
        <path d={path} stroke={color} strokeWidth="2.5" fill="none"/>
        <path d={path} stroke="white" strokeWidth="2" fill="none" className="dv-a-trace" pathLength="200" strokeDasharray="14 186"/>
        {y.map((v,i)=>(i===active||i%skip===0)&&<g key={i}>
          <path d={'M'+pos(i)+' '+v+'V186'} stroke={color} strokeOpacity=".45" strokeDasharray="1 4"/>
          <circle cx={pos(i)} cy={v} r={active===i?4.7:2.7} fill="#041B3B" stroke={bright} strokeWidth="1.5"/>
        </g>)}
      </g>;
    })}
    {rows.map(({label},i)=><g key={i} data-index={i}>
      {i%skip===0&&<text x={pos(i)} y="211" textAnchor="middle" fontSize={fit(label,39,12)} fill={muted}>{label}</text>}
      <rect x={n===1?46:Math.max(40,pos(i)-step/2)} y="35" width={n===1?span:Math.min(w-16,pos(i)+step/2)-Math.max(40,pos(i)-step/2)}
        height="182" fill={p} fillOpacity={active===i?.14:0}/>
    </g>)}
  </>;
}

export function ProgressRows({variant,width:w,uid,primary:p,secondary:s,rows,active}:PlotProps) {
  const voxel=variant==='voxel-matrix',n=rows.length;
  const dy=Math.min(43,178/n), x=voxel?78:98, span=w-x-58;
  const unit=span/20,bar=dy*.4;
  return <>
    <defs>
      <linearGradient id={uid+'-speed'}>
        <stop stopColor={s} stopOpacity=".28"/><stop offset=".62" stopColor={s}/><stop offset="1" stopColor={p}/>
      </linearGradient>
      <pattern id={uid+'-flags'} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 0h4v4H0ZM4 4h4v4H4Z" fill={bright}/>
      </pattern>
    </defs>
    {rows.map(({value,label},i)=>{
      const y=124+(i-(n-1)/2)*dy,pos=span*value/100;
      return <g key={i} data-index={i} transform={'translate('+x+' '+y+')'}>
        <rect x={-x} y={-dy/2} width={w} height={dy} fill={p} fillOpacity={active===i?.09:0}/>
        {!voxel&&<g transform={'translate('+(5-x)+' -11)'}>
          <path d="M6 0H31L24 22H0Z" fill={i===0?s:i<3?mix(s,'#101833',.55):'#192940'} stroke={i<3?p:'none'}/>
          <text x="15" y="16" fontSize="15" textAnchor="middle" fontStyle="italic" fontWeight="750">{i+1}</text>
        </g>}
        <text x="-12" y="5" fill={i===0?bright:muted} textAnchor="end" fontSize={fit(label,voxel?64:48,14)}>{label}</text>
        <text x={w-x-3} y="5" fontWeight="650" fontSize={fit(short(value)+'%',49,14)} textAnchor="end" fill={i===0?bright:p}>{short(value)}%</text>
        {voxel ? <>
          <defs><clipPath id={uid+'-clip'+i}><rect x="0" y={-bar} width={pos} height={bar*2}/></clipPath></defs>
          <defs><g id={uid+'-stack'+i}>
            {ticks(20).map(k=><g key={k} transform={'translate('+(unit*k)+' '+(-bar*.32)+') scale('+unit/14+' '+bar/16+')'}>
              <path d="M0 1L6 -3 12 1 6 5Z" fill={p}/>
              <path d="M0 1L6 5V15L0 11Z" fill={s}/>
              <path d="M12 1L6 5V15L12 11Z" fill={mix(s,'#12285D',.38)}/>
              <path d="M0 1L6 5 12 1M6 5V15" fill="none" stroke={bright} strokeWidth=".6"/>
            </g>)}
          </g></defs>
          <use href={'#'+uid+'-stack'+i} opacity=".17"/>
          <use href={'#'+uid+'-stack'+i} clipPath={'url(#'+uid+'-clip'+i+')'}/>
          {value>0&&<circle cx={Math.max(1,pos-3)} cy={-bar*.45} r="2.25" fill={bright} className="dv-a-glint"/>}
        </>:<g transform="skewX(-18)">
          <rect y={-bar/2} width={span} height={bar} fill={s} opacity=".19"/>
          <rect y={-bar/2} width={pos} height={bar} fill={'url(#'+uid+'-speed)'}/>
          <path d={'M0 '+(-bar/2)+'H'+pos} stroke={p} strokeWidth="1.6"/>
          <rect x={span-17} y={-bar/2} width="17" height={bar} fill={'url(#'+uid+'-flags)'} opacity=".62"/>
          {value>0&&<><path d={'M'+pos+' '+(-bar*.7)+'v'+bar*1.4} stroke="white" strokeWidth="2.6" className="dv-a-glint"/>
            <path d={'M0 0H'+pos} stroke={bright} strokeWidth={bar*.34} strokeOpacity=".38" strokeDasharray="3 3"/></>}
        </g>}
      </g>;
    })}
  </>;
}
