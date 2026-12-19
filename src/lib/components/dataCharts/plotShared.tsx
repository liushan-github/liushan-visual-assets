import type { AnalyticalVariant } from './analytics';

export interface PlotRow {
  label: string;
  value: number;
  other?: number;
  weight?: number;
  row?: number;
  col?: number;
}

export interface PlotProps {
  variant: AnalyticalVariant;
  rows: PlotRow[];
  captions: string[];
  labels: string[];
  width: number;
  primary: string;
  secondary: string;
  uid: string;
  active: number | null;
}

const format=new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:12});
export const number=(v:number)=>format.format(v);
export const meanValue=(sum:number,count:number)=>{
  const mean=sum/count;
  return Math.abs(mean)<1 ? +mean.toPrecision(4) : +mean.toFixed(2);
};
export const short=(v:number)=>Math.abs(v)>=1e8 ? number(+((v/1e8).toFixed(1)))+'亿'
  : Math.abs(v)>=1e4 ? number(+((v/1e4).toFixed(1)))+'万' : Math.abs(v)>0 && Math.abs(v)<.01 ? v.toExponential(1) : number(+v.toPrecision(5));
export const fit=(s:string,width:number,size=14)=>{
  const length=Array.from(s).reduce((sum,c)=>sum+(/[^\x00-\x7F]/.test(c)?1:.61),0);
  return Math.min(size,width/Math.max(1,length));
};
// Standalone files also work in viewers that predate CSS color-mix.
export function mix(a:string,b:string,t:number) {
  const weight=Math.min(1,Math.max(0,t));
  if (![a,b].every(c=>/^#[0-9a-f]{6}$/i.test(c))) {
    return 'color-mix(in srgb, '+b+' '+(weight*100).toFixed(2)+'%, '+a+')';
  }
  return '#'+[1,3,5].map(i=>{
    const first=parseInt(a.slice(i,i+2),16),second=parseInt(b.slice(i,i+2),16);
    return Math.round(first+(second-first)*weight).toString(16).padStart(2,'0');
  }).join('');
}
export const bright='#F1FAFF',muted='#A6BED6';
export const clampPercent=(value:number)=>Math.min(100,Math.max(0,value));

export function Legend({width,captions,primary,secondary}:PlotProps) {
  return <g fontWeight="500">
    {[primary,secondary].map((c,i)=>{
      const x=width-172+i*89, text=captions[i]||('系列 '+(i+1));
      return <g key={i} transform={'translate('+x+' 15)'}>
        <path d="M0 0h19" stroke={c} strokeWidth="2"/>
        <circle cx="9.5" r="3.7" fill="#0B1632" stroke={c} strokeWidth="2"/>
        <text x="26" y="5" fontSize={fit(text,55,13)}>{text}</text>
      </g>;
    })}
  </g>;
}

