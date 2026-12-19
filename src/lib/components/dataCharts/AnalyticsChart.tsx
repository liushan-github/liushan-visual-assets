import { useId, useState, type CSSProperties } from 'react';
import type { DataChartConfig } from '../../types';
import { useElementSize } from '../../hooks/useElementSize';
import { dur } from '../../utils/color';
import type { AnalyticalVariant } from './analytics';
import { number, meanValue, fit, Legend, bright, muted, clampPercent, type PlotRow, type PlotProps } from './plotShared';
import { Liquid, Orbit, Radar } from './PolarPlots';
import { Mirror, Cartesian, Matrix } from './CartesianPlots';
import { Flow, Funnel } from './FlowPlots';

import { HoloPie, PolarClock, PowerDial } from './NeonDials';
import { Bubbles, TwinColumns, StrataWave, ProgressRows } from './NeonSeries';

import { RangeBeam, StereoPulse, RidgeLines } from './ShowcaseSeries';
import { JadeFan, HexLoad, OrbitRank } from './ShowcasePolar';

const charts = {
  'range-beam':RangeBeam, 'stereo-pulse':StereoPulse, 'ridge-lines':RidgeLines,
  'jade-fan':JadeFan, 'hex-load':HexLoad, 'orbit-rank':OrbitRank,
  'holo-pie':HoloPie,'polar-clock':PolarClock,'power-dial':PowerDial,'bubble-field':Bubbles,
  'twin-columns':TwinColumns,'strata-wave':StrataWave,'pace-lanes':ProgressRows,'voxel-matrix':ProgressRows,
  'orbit-share':Orbit,'dual-trend':Cartesian,'prism-columns':Cartesian,'ability-radar':Radar,
  'stair-funnel':Funnel,'heat-grid':Matrix,'flow-split':Flow,'delta-falls':Cartesian,
  'night-rose':Orbit,'mirror-bars':Mirror,'liquid-orb':Liquid,'radial-track':Orbit,
} satisfies Record<AnalyticalVariant, (props:PlotProps)=>React.ReactNode>;

// The last line break is the spreadsheet's row terminator. Keep blank cells,
// including leading/trailing tabs and empty rows, aligned with their labels.
const normalizeRows=(text:string)=>text.replace(/\r\n?/g,'\n').replace(/\n$/, '');
const split=(text:string)=>normalizeRows(text).split(/[,，\n\t]/).map(item=>item.trim());
export function parseSeries(text:string): number[] {
  if (!text.trim()) return [];
  return split(text).flatMap(cell=>cell?cell.split(/\s+/).map(Number):[NaN]);
}
const limits:Partial<Record<AnalyticalVariant,number>> = {
  'range-beam':48, 'stereo-pulse':96, 'jade-fan':6, 'hex-load':36, 'orbit-rank':6,
  'holo-pie':6,'polar-clock':48,'bubble-field':100,'twin-columns':12,'strata-wave':250,'pace-lanes':8,'voxel-matrix':8,
  'orbit-share':8,'night-rose':8,'radial-track':6,'stair-funnel':8,'flow-split':8,
  'mirror-bars':10,'ability-radar':12,'delta-falls':15,'prism-columns':40,
};
export function chartInputHint(variant:AnalyticalVariant) {
  const upper=limits[variant];
  if(variant==='range-beam')return '最高值（最多 48 项）';
  if(variant==='stereo-pulse')return '左声道（0–100，最多 96 项）';
  if(variant==='hex-load')return '负载（0–100，最多 36 项）';
  if(variant==='ridge-lines')return '测点（每行一条测线，最多 5 行 × 32 列）';
  if(variant==='heat-grid') return '数值（逗号分列，分号换行）';
  if(variant==='ability-radar') return '评分（3–12 项，0–100）';
  if(variant==='pace-lanes'||variant==='voxel-matrix')return '进度（1–8 项，0–100）';
  if(variant==='bubble-field')return '横轴数据（最多 100 项）';
  if(variant==='radial-track') return '进度（1–6 项，0–100）';
  return upper?'数据序列（最多 '+upper+' 项）':'数据序列（逗号分隔）';
}

interface Input {
  variant: AnalyticalVariant;
  config: DataChartConfig;
  series?: readonly number[];
  comparison?: readonly number[];
  weights?: readonly number[];
}

export function preparePlot({variant,config,series,comparison,weights}:Input) {
  const labels=split(config.labels),captions=split(config.captions??'');
  const paired=['stereo-pulse','range-beam','ability-radar','mirror-bars','dual-trend','bubble-field','twin-columns','strata-wave'].includes(variant);
  const rows:PlotRow[]=[];
  let error='';
  if(variant==='liquid-orb'||variant==='power-dial'){
    const input=config.metricValue.trim().replace(/%$/,'');
    const val=input?Number(input):NaN;
    rows.push({label:variant==='power-dial'?labels[0]:captions[0],value:clampPercent(val)});
    if(variant==='power-dial'&&(!Number.isFinite(val)||val<0||val>100))error='请输入 0 到 100 的百分比';
  }else if(variant==='heat-grid'||variant==='ridge-lines'){
    const columns=captions.some(Boolean) ? captions.length : series?.length || 1;
    const matrix=series ? Array.from({length:Math.ceil(series.length/columns)},(_,i)=>series.slice(i*columns,(i+1)*columns))
      :normalizeRows(config.series).split(/[;；\n]/).map(parseSeries);
    if(matrix.some(line=>line.length!==matrix[0].length))error='每行的数据列数需一致';
    const [maxRows,maxCols]=variant==='ridge-lines'?[5,32]:[12,48];
    if(matrix.length>maxRows||matrix.some(d=>d.length>maxCols)) error='最多支持 '+maxRows+' 行和 '+maxCols+' 列';
    matrix.forEach((line,row)=>line.forEach((value,col)=>rows.push({row,col,value,
      label:(labels[row]||'第 '+(row+1)+' 行')+' · '+(captions[col]||'第 '+(col+1)+' 列')})));
  }else{
    const a=series??parseSeries(config.series);
    const b=comparison??parseSeries(config.comparison??'');
    const sizes=variant==='bubble-field'?(weights??parseSeries(config.weights??'')):undefined;
    a.forEach((value,i)=>rows.push({label:labels[i]||String(i+1),value,other:paired?b[i]:undefined,weight:sizes?.[i]}));
    if(sizes&&(sizes.length!==a.length||sizes.some(v=>!Number.isFinite(v)||v<=0||v>1e100)))error='每个点需要一个大于零的气泡权重';
    if(variant==='range-beam'&&rows.some(r=>r.value<(r.other??r.value)))error='最高值不能低于对应的最低值';
    if(variant==='pace-lanes'||variant==='orbit-rank')rows.sort((a,b)=>b.value-a.value);
    if(paired&&a.length!==b.length)error='两组数据的项数需一致';
    if(variant==='ability-radar'&&a.length<3) error='雷达图至少需要 3 个维度';
    const max=limits[variant]??2048;
    if(a.length>max) error='请将数据控制在 '+max+' 项以内';
    if(variant==='delta-falls'&&a.length)rows.push({label:'合计',value:a.reduce((v,sum)=>v+sum,0)});
  }
  if(!rows.length)error='请填写数据序列';
  if(rows.some(r=>!Number.isFinite(r.value)||(r.other!==undefined&&!Number.isFinite(r.other))))error='请检查空单元格和无效数字';
  if(rows.some(r=>Math.abs(r.value)>1e100||Math.abs(r.other??0)>1e100))error='数值过大，请调整计量单位';
  if(!['range-beam','prism-columns','delta-falls','dual-trend','heat-grid'].includes(variant)&&rows.some(r=>r.value<0||(r.other??0)<0))error='该图表需要非负数据';
  if(['stereo-pulse','hex-load','ability-radar','radial-track','pace-lanes','voxel-matrix'].includes(variant)&&rows.some(r=>Math.max(r.value,r.other??0)>100))error='数值范围为 0 到 100';
  return {labels,captions,rows,error,paired};
}

// A custom metric overrides the calculated headline. Keep it blank to
// follow updates to either series in the editor and in embedded charts.
export function summarize(variant:AnalyticalVariant,rows:PlotRow[]) {
  if(!rows.length) return '';
  const sum=rows.reduce((total,r)=>total+r.value,0);
  switch(variant) {
    case 'delta-falls': return number(rows[rows.length-1].value);
    case 'stair-funnel': return rows[0].value ? number(+(100*rows[rows.length-1].value/rows[0].value).toFixed(2)) : '—';
    case 'bubble-field': return number(rows.reduce((acc,r)=>acc+(r.weight??0),0));
    case 'strata-wave': return number(Math.max(...rows.map(r=>r.value+(r.other??0))));
    case 'stereo-pulse': return number(Math.max(...rows.map(r=>Math.max(r.value,r.other??0))));
    case 'range-beam': case 'ridge-lines': case 'heat-grid': return number(Math.max(...rows.map(r=>r.value)));
    case 'hex-load': case 'ability-radar': case 'radial-track': case 'pace-lanes': case 'voxel-matrix':return number(meanValue(sum,rows.length));
    case 'mirror-bars':return number(rows.reduce((total,r)=>total+(r.other??0),sum));
    default:return number(sum);
  }
}

export function AnalyticsChart(input:Input) {
  const {variant,config:c}=input;
  const {labels,captions,rows,error,paired}=preparePlot(input);
  const {ref,width,height}=useElementSize();
  const w=height>0&&width>0?Math.max(342,Math.min(605,220*width/height)):432;
  const uid='dv-plot-'+variant+'-'+useId().replace(/[^\w-]/g,'');
  const [index,select]=useState<number|null>(null);
  const active=index!==null&&index>=0&&index<rows.length?index:null;
  const probe=active===null?null:rows[active];
  const tip=probe ? [probe.label,(paired?(captions[0]||'A')+' ':'')+number(probe.value),
      ...(probe.other===undefined?[]:[(captions[1]||'B')+' '+number(probe.other)]),
      ...(probe.weight===undefined?[]:[(captions[2]||'权重')+' '+number(probe.weight)])].join('   ·   '):'';
  const Plot=charts[variant], p=c.primaryColor, s=c.secondaryColor;
  const plot:PlotProps={variant,rows,active,captions,labels,width:w,uid,primary:p,secondary:s};
  const metric=variant==='power-dial' ? labels[0] : variant==='liquid-orb' ? (captions[0]||'水位') : c.metricValue.trim() || (error?'':summarize(variant,rows));
  const measure=fit(metric,w*.3,variant==='liquid-orb'?19:26);
  const offset=5+measure*Array.from(metric).reduce((sum,t)=>sum+(/[^\x00-\x7F]/.test(t)?1:.59),0);
  return <div className="dv-analytical" ref={ref} data-moving={c.animated&&c.animationSpeed>0}
    style={{'--dv-plot-duration':dur(4.2,c.animationSpeed)} as CSSProperties}>
    {error ? <div className="dv-input-hint" role="status">{error}</div> :
    <svg viewBox={'0 0 '+w+' 220'} width="100%" height="100%" fill={bright}
      tabIndex={0} role="group" aria-label={'数据图表，'+rows.length+' 项，使用方向键查看数据'}
      onPointerDown={e=>{
        const hit=(e.target as SVGElement).closest('[data-index]');
        select(hit?Number(hit.getAttribute('data-index')):null);
      }} onPointerMove={e=>{
        const hit=(e.target as SVGElement).closest('[data-index]');
        select(hit?Number(hit.getAttribute('data-index')):null);
      }} onPointerLeave={e=>{if(e.pointerType!=='touch')select(null)}} onBlur={()=>select(null)}
      onKeyDown={e=>{
        const forward=e.key==='ArrowRight'||e.key==='ArrowDown';
        if(!forward&&e.key!=='ArrowLeft'&&e.key!=='ArrowUp')return;
        e.preventDefault();
        select(((active??(forward?-1:0))+(forward?1:-1)+rows.length)%rows.length);
      }}>
      <defs>
        <radialGradient id={uid+'-aura'}>
          <stop stopColor={p} stopOpacity=".14"/><stop offset=".77" stopColor={s} stopOpacity=".29"/><stop offset="1" stopColor={p} stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={uid+'-solid'} x2="0" y2="1">
          <stop stopColor={p}/><stop offset=".65" stopColor={s} stopOpacity=".87"/><stop offset="1" stopColor={s} stopOpacity=".46"/>
        </linearGradient>
        <linearGradient id={uid+'-opacity'} x2="0" y2="1">
          <stop stopColor="white"/><stop offset="1" stopColor="white" stopOpacity=".28"/>
        </linearGradient>
        <mask id={uid+'-fade'}><rect width={w} height="220" fill={'url(#'+uid+'-opacity)'}/></mask>
      </defs>
      <Plot {...plot}/>
      <g pointerEvents="none">
        {probe ? <g aria-live="polite">
          <rect x="2" width={w-4} height="31" rx="5" fill="#0A192D"/>
          <text x={w/2} y="21.5" fontWeight="600" fill={p} textAnchor="middle" fontSize={fit(tip,w-16,16)}>{tip}</text>
        </g>:<>
          <text x="3" y="24" fontWeight="680" fontSize={measure}>{metric}</text>
          <text x={offset+5} y="23" fontSize={fit(c.metricUnit,Math.max(32,w-offset-188),14)} fill={muted}>{variant==='liquid-orb'||variant==='power-dial'?'':c.metricUnit}</text>
          {variant==='bubble-field'?null:paired?<Legend {...plot}/>:variant!=='heat-grid'&&
            <text x={w-5} y="22" fill={p} textAnchor="end" fontSize={fit(c.trend,w*.36,16)} fontWeight="600">{c.trend}</text>}
        </>}
      </g>
    </svg>}
  </div>;
}
