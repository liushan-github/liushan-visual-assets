import {bright, muted, mix, fit, short, type PlotProps} from './plotShared';

const turn=Math.PI*2;
const xy=(r:number,a:number)=>[r*Math.cos(a),r*Math.sin(a)];
const pt=(r:number,a:number)=>xy(r,a).join(' ');
const arc=(r:number,a:number,b:number)=>'M'+pt(r,a)+'A'+r+' '+r+' 0 '+(b-a>Math.PI?1:0)+' 1 '+pt(r,b);
const wedge=(inner:number,outer:number,a:number,b:number)=>
  arc(outer,a,b)+'L'+pt(inner,b)+'A'+inner+' '+inner+' 0 0 0 '+pt(inner,a)+'Z';

function ValueList({plot,x,colors,values}:{plot:PlotProps;x:number;colors:string[];values:string[]}) {
  const {width,active,rows}=plot;
  const h=Math.min(40,172/rows.length), w=width-x-5;
  return <g transform={'translate('+x+' '+(123-h*rows.length/2)+')'}>
    {rows.map((r,i)=>{
      const on=i===active,c=colors[i], t=values[i];
      return <g key={i} transform={'translate(0 '+i*h+')'} data-index={i}>
        <rect width={w} height={h-2} rx="3" fill={c} fillOpacity={on?.19:.035}/>
        <path d={'M0 '+(h-1)+'h'+w} stroke={c} strokeOpacity=".32"/>
        <path d={'M4 '+(h/2)+'l5 -6 5 6 -5 6Z'} fill={c}/>
        <text x="20" y={h/2+4} fontSize={fit(r.label,w*.53-21,14)} fill={on?bright:muted}>{r.label}</text>
        <text x={w-4} y={h/2+4} fontWeight="650" textAnchor="end" fontSize={fit(t,w*.45,15)} fill={c}>{t}</text>
      </g>;
    })}
  </g>;
}

export function JadeFan(plot:PlotProps) {
  const {primary:p,secondary:s,uid,width:w,rows,active}=plot;
  const sum=rows.reduce((a,b)=>a+b.value,0);
  const left=Math.min(w*.57,301), scale=(left-9)/244;
  const colors=rows.map((_,i)=>[p,s,mix(s,p,.53),mix(p,bright,.56),mix(s,'#D35B97',.56),mix('#63ECB8',p,.24)][i]);
  const span=Math.PI*.92,start=-Math.PI/2-span/2;
  const rates=rows.map(r=>sum?r.value/sum:0);
  let angle=start;
  const sectors=rates.map(r=>{const a=angle;angle+=r*span;return [a,angle]});
  return <>
    <defs>
      {colors.map((c,i)=><radialGradient key={i} id={uid+'-leaf'+i} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="116">
        <stop stopColor="#100A1D"/><stop offset=".39" stopColor={c} stopOpacity=".52"/>
        <stop offset=".75" stopColor={c}/><stop offset="1" stopColor={mix(c,bright,.22)}/>
      </radialGradient>)}
      <linearGradient id={uid+'-silk'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-116">
        <stop stopColor={p}/><stop offset=".5" stopColor={p} stopOpacity=".15"/><stop offset="1" stopColor="#fff"/>
      </linearGradient>
    </defs>
    <g transform={'translate('+left/2+' '+(119+scale*49)+') scale('+scale+')'}>
      <path d={arc(122,start,start+span)} fill="none" stroke={p} strokeWidth="3" strokeDasharray="1 5" opacity=".78"/>
      <path d={wedge(39,113,start,start+span)} fill={s} fillOpacity=".09" stroke={p} strokeOpacity=".27"/>
      {sectors.map(([a,b],i)=>{
        if(a>=b)return null;
        const r=active===i?120:114;
        return <g key={i} data-index={i} opacity={active!==null&&active!==i?.55:1}>
          <path d={wedge(38,r,a,b)} fill={'url(#'+uid+'-leaf'+i+')'} stroke="#22101C" strokeWidth=".8"/>
          <path d={arc(r-4,a,b)} fill="none" stroke={bright} strokeOpacity=".78"/>
          <path d={arc(53,a,b)} fill="none" stroke={bright} strokeDasharray="2 3" opacity=".76"/>
          <path d={arc(97,a,b)} stroke={bright} fill="none" strokeOpacity=".51" strokeWidth=".8"/>
        </g>;
      })}
      <g pointerEvents="none">
        {Array.from({length:27},(_,i)=>{
          const a=start+span*i/26,b=a+span/26;
          return <g key={i}>
            <path d={'M0 0L'+pt(114,a)} stroke={'url(#'+uid+'-silk)'} strokeWidth={i===0||i===26?3:1.45}/>
            {i<26&&<path d={wedge(38,113,a,(a+b)/2)} fill="#240A02" fillOpacity=".16"/>}
            {i%2===1&&<circle cx={xy(105,a)[0]} cy={xy(105,a)[1]} r="1.5" fill={bright}/>}
          </g>;
        })}
        <path d="M-5 5Q-11 20 0 27Q11 20 5 5" fill="none" stroke={p} strokeWidth="2"/>
        <circle r="11" fill={s} stroke={p} strokeWidth="3"/>
        <circle r="5" fill={p} className="dv-a-glint"/>
      </g>
    </g>
    <ValueList plot={plot} x={left+5} colors={colors} values={rates.map(n=>sum?+(n*100).toFixed(1)+'%':'—')}/>
  </>;
}

export function HexLoad({width:w,rows,active,primary:p,secondary:s,uid}:PlotProps) {
  const n=rows.length,root=Math.sqrt(3);
  // Alternate long and short rows, then center the last partially filled row.
  const choices=Array.from({length:n},(_,i)=>{
    const cols=i+1, lengths:number[]=[];
    for(let left=n;left>0;){
      const take=Math.min(left,Math.max(1,cols-lengths.length%2));lengths.push(take);left-=take;
    }
    return {lengths,r:Math.min(70,(w-16)/(cols*root),174/(.5+1.5*lengths.length))};
  });
  const {r,lengths}=choices.sort((a,b)=>b.r-a.r)[0];
  const hex=(size:number)=>Array.from({length:6},(_,i)=>pt(size,turn*i/6-Math.PI/2)).join(' ');
  let index=0;
  return <>
    <defs>
      <linearGradient id={uid+'-foil'} x1="0" y1="0" x2=".68" y2="1">
        <stop stopColor={bright} stopOpacity=".44"/><stop offset=".48" stopColor={p} stopOpacity="0"/>
        <stop offset=".52" stopColor={s} stopOpacity=".26"/><stop offset="1" stopColor="#0A111E" stopOpacity=".58"/>
      </linearGradient>
    </defs>
    {lengths.map((count,line)=>Array.from({length:count},(_,j)=>{
      const i=index++, value=rows[i].value, t=value/100, on=i===active;
      const x=w/2+(j-(count-1)/2)*r*root,y=122+(line-(lengths.length-1)/2)*r*1.5;
      const color=mix(s,p,t),ink=mix('#0B172A',color,t*t*.98);
      const label=short(value);
      return <g data-index={i} key={i} transform={'translate('+x+' '+y+')'}>
        <polygon points={hex(r*.94)} fill={ink} stroke={on?'white':color} strokeOpacity={on?1:.69} strokeWidth={on?2:1}/>
        <polygon points={hex(r*.88)} fill={'url(#'+uid+'-foil)'}/>
        <polygon points={hex(r*.79)} pathLength="100" strokeDasharray={(t*100)+' 101'} fill="none"
          stroke={on||t>.73?bright:p} strokeWidth={r*.077} className={t>=.8?'dv-a-glint':undefined}/>
        <text textAnchor="middle" y={r*.2} fontSize={fit(label,r*1.2,Math.min(r*.55,18))}
          fontWeight="750" fill={bright} stroke="#071124" strokeWidth="2.3" strokeOpacity=".72" paintOrder="stroke" >{label}</text>
      </g>;
    }))}
  </>;
}

export function OrbitRank(plot:PlotProps) {
  const {primary:p,secondary:s,width:w,uid,rows,active}=plot;
  const left=Math.min(300,w*.54), max=rows[0].value, start=-Math.PI*.57;
  const colors=rows.map((_,i)=>mix(p,mix(s,'#63A4FF',.79),i/Math.max(1,rows.length-1)));
  const gap=58/rows.length, thick=Math.min(9,gap*.58);
  return <>
    <defs>
      <radialGradient id={uid+'-globe'} cx=".27" cy=".24" r=".79">
        <stop stopColor="white"/><stop offset=".31" stopColor={p}/><stop offset=".73" stopColor={s}/>
        <stop offset="1" stopColor="#02142A"/>
      </radialGradient>
    </defs>
    <g transform={'translate('+left/2+' 124) scale('+Math.min(1.13,(left-15)/183)+') rotate(-14) scale(1 .82)'}>
      <circle r="92" fill={'url(#'+uid+'-aura)'} opacity=".53"/>
      <circle r="92" fill="none" stroke={p} strokeWidth="3" opacity=".34" strokeDasharray="1 5" className="dv-a-spin"/>
      {rows.map(({value},i)=>{
        const radius=87-gap*(i+.5), a=start+turn*.93*(max?value/max:0),[x,y]=xy(radius,a);
        return <g key={i} data-index={i} opacity={active===null||active===i?1:.49}>
          <circle r={radius} fill="none" stroke="transparent" strokeWidth={gap}/>
          <path d={arc(radius,start,start+turn*.93)} fill="none" stroke={colors[i]} strokeWidth={thick} opacity=".17"/>
          {value>0&&<>
            <path d={arc(radius,start,a)} stroke={colors[i]} fill="none" strokeWidth={thick} strokeLinecap="round"/>
            <path d={arc(radius,start,a)} stroke="white" fill="none" strokeWidth={1.15} opacity=".53" className="dv-a-trace" pathLength="200" strokeDasharray="24 176"/>
            <circle cx={x} cy={y} r={thick*.68} fill="white" stroke={colors[i]} className="dv-a-glint"/>
          </>}
        </g>;
      })}
      <g transform="scale(1 1.22)">
        <circle r="20" fill={'url(#'+uid+'-globe)'} stroke={p}/>
        <path d="M-19 -5C-46 8 -18 11 8 6Q42 0 19 -5" stroke={bright} strokeWidth="2.1" fill="none"/>
        <circle cx="-23" cy="6" r="2.6" fill={p}/>
      </g>
    </g>
    <ValueList plot={plot} x={left+6} colors={colors} values={rows.map(r=>short(r.value))}/>
  </>;
}
