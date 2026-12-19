import { useId } from 'react';
import { dialArc, polar } from './geometry';

const primary = 'var(--plot-primary)';
const secondary = 'var(--plot-secondary)';
const ice = 'var(--plot-ice)';

export function Gauge({metricValue, metricUnit, trend}: {metricValue: string; metricUnit: string; trend: string}) {
  const id = useId().replace(/:/g, '');
  const value = parseFloat(metricValue.replace(/,/g, ''));
  const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value / 100)) : 0;
  const end = polar(73, 140 + progress * 260);
  const showUnit = metricUnit.trim() !== '%';
  const reading = !showUnit && !metricValue.includes('%') ? metricValue+'%' : metricValue;
  const y = showUnit ? 1 : 7;
  const arc = dialArc(73, progress);

  return <div className="dv-plot-body dv-instrument">
    <div className="sample-dial">
      <svg viewBox="-108 -95 216 173" role="img" aria-label={reading + (showUnit ? ' '+metricUnit : '') + '，变化 ' + trend}>
        <defs>
          <linearGradient id={id+'-sweep'} x1="0" y1=".7" x2="1" y2=".3">
            <stop stopColor={secondary}/><stop offset=".65" stopColor={primary}/><stop offset="1" stopColor={ice}/>
          </linearGradient>
          <radialGradient id={id+'-glass'}>
            <stop stopColor={secondary} stopOpacity=".02"/><stop offset=".79" stopColor={secondary} stopOpacity=".10"/>
            <stop offset="1" stopColor={primary} stopOpacity=".18"/>
          </radialGradient>
        </defs>
        <path d={dialArc(65, 1)+' Z'} fill={`url(#${id}-glass)`}/>
        <g fill="none">
          <path d={dialArc(61,1)} stroke={primary} strokeOpacity=".42" strokeWidth=".8"/>
          <path d={dialArc(55,1)} stroke={primary} strokeOpacity=".4" strokeDasharray="1 3"/>
          <path d={dialArc(73,1)} stroke={primary} strokeOpacity=".15" strokeWidth="9"/>
          {progress > 0 && <>
            <path d={arc} stroke={primary} strokeWidth="15" className="dv-dial-halo" opacity=".3"/>
            <path d={arc} stroke={`url(#${id}-sweep)`} strokeWidth="9"/>
            <path d={dialArc(76,progress)} stroke="white" strokeOpacity=".38" strokeWidth="1"/>
          </>}
          {Array.from({length: 61}, (_,i) => {
            const angle = 140 + i * 260/60;
            const major = i%5 === 0;
            const a = polar(82, angle);
            const b = polar(major ? 91 : 86, angle);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={major ? ice : primary}
              strokeWidth={major ? 1.8 : 1.2} opacity={i/60 <= progress ? .92 : .29}/>;
          })}
          <circle cx={end.x} cy={end.y} r="10" fill={primary} opacity=".26" className="dv-plot-pulse"/>
          <circle cx={end.x} cy={end.y} r="5" fill="white" stroke={primary} strokeWidth="2"/>
        </g>
        <g textAnchor="middle">
          <text y={y} fill="white" fontSize={Math.min(30,148 / Math.max(1, reading.length))} fontWeight="680" letterSpacing="-.035em">{reading}</text>
          {showUnit && <text y="21" fill={ice} fontSize={Math.min(12,94 / Math.max(metricUnit.length,1))}>{metricUnit}</text>}
          <text y="57" fill={primary} fontSize={Math.min(14,75 / Math.max(trend.length,1))} fontWeight="650">{trend}</text>
          <g fontSize="11" fill="#abc0d5"><text x="-63" y="72">0</text><text x="63" y="72">100</text></g>
        </g>
      </svg>
    </div>
  </div>;
}

const satellites = [
  [-109, -12], [-68, -48], [64, -51],
  [110, -9], [88, 38], [-85, 41],
] as const;

export function NodeMap() {
  const id = useId().replace(/:/g, '');
  return <div className="dv-node-map">
    <svg viewBox="-165 -72 330 144" role="img" aria-label="六个外围节点与一个核心节点相连">
      <defs>
        <radialGradient id={id+'-field'}>
          <stop stopColor={primary} stopOpacity=".25"/><stop offset="1" stopColor={secondary} stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id+'-beam'}>
          <stop stopColor={primary} stopOpacity=".5"/><stop offset="1" stopColor={secondary} stopOpacity=".04"/>
        </linearGradient>
        <linearGradient id={id+'-plate'} x1=".15" y1="0" x2=".8" y2="1">
          <stop stopColor={ice}/><stop offset=".6" stopColor={primary}/><stop offset="1" stopColor={secondary}/>
        </linearGradient>
        <path id={id+'-hex'} d="M0 -13 22 -6V6L0 13 -22 6V-6Z"/>
      </defs>
      <ellipse rx="163" ry="72" fill={`url(#${id}-field)`}/>
      <g transform="scale(1 .52)">
        <g fill="none" stroke={primary}>
          {[32,53,80,113,130].map((r,i) => <circle key={r} r={r} opacity={i === 3 ? .4 : .22}
            strokeDasharray={i === 4 ? '1 4' : i === 2 ? '3 5' : undefined} strokeWidth={i === 4 ? 4 : 1}/>)}
          <circle r="119" pathLength="100" strokeDasharray="9 16" strokeWidth="2" opacity=".76" className="dv-map-rotation"/>
          <circle r="50" pathLength="100" strokeDasharray="18 7" strokeWidth="2" opacity=".54" className="dv-map-rotation dv-map-inner"/>
          <path d="M-150 0H150M0-139V139" opacity=".25" strokeDasharray="3 4"/>
        </g>
        <g className="dv-map-rotation">
          <path d="M0 0 61 -95A113 113 0 0 1 113 0Z" fill={`url(#${id}-beam)`} opacity=".8"/>
          <path d="M0 0H113" stroke={primary} opacity=".55" strokeWidth="1.5"/>
        </g>
      </g>
      {satellites.map(([x,y],i) => {
        const label = 'N-0'+(i+1);
        const route = `M0 0Q${x*.58} ${y*.5-21} ${x} ${y}`;
        return <g key={label} className="dv-node">
          <title>{label} ↔ CORE</title>
          <path d={route} fill="none" stroke={primary} strokeOpacity=".54"/>
          <path d={route} fill="none" stroke={ice} strokeWidth="1.8" strokeLinecap="round" pathLength="100" strokeDasharray="6 94"
            className="dv-node-stream" style={{animationDelay:`calc(-${i*.47} * var(--plot-second))`}}/>
          <g transform={`translate(${x} ${y})`}>
            <circle r="13" fill={primary} fillOpacity=".14"/>
            <circle r="8" stroke={primary} strokeOpacity=".7" fill="#101b32"/>
            <circle r="4.6" fill={`url(#${id}-plate)`}/>
            <text x={x<0?-16:16} y="3.8" textAnchor={x<0?'end':'start'} fontSize="10" fill="#c4d6eb">{label}</text>
          </g>
        </g>;
      })}
      <g stroke={ice} strokeWidth=".9">
        <use href={'#'+id+'-hex'} fill={secondary} opacity=".54" y="9"/>
        <use href={'#'+id+'-hex'} fill={secondary} y="3"/>
        <use href={'#'+id+'-hex'} fill={`url(#${id}-plate)`} y="-3"/>
      </g>
      <circle cy="-4" r="8" fill="white" opacity=".44" className="dv-plot-pulse"/>
      <circle cy="-4" r="4" fill="white"/>
      <text textAnchor="middle" y="39" fontSize="10" fontWeight="650" fill="white" letterSpacing="1.5">CORE</text>
    </svg>
  </div>;
}
