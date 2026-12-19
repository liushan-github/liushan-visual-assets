import { useId, useState, type CSSProperties, type FC, type KeyboardEvent, type PointerEvent } from 'react';
import { dur } from '../lib/utils/color';
import { curve, seriesGeometry } from '../lib/components/dataCharts/geometry';
import { Gauge, NodeMap } from '../lib/components/dataCharts/Instruments';
import '../lib/components/dataCharts/plots.css';

export type SampleChartType = import('../lib/components/frames/shared').FrameSample;

interface SampleChartProps {
  type: SampleChartType;
  primaryColor: string;
  secondaryColor: string;
  metricValue?: string;
  metricUnit?: string;
  trend?: string;
  animated?: boolean;
  animationSpeed?: number;
  series?: readonly number[];
  metrics?: readonly { k: string; v: string; sub: string }[];
  bars?: readonly (readonly [string, number])[];
}

type Reading = Required<Pick<SampleChartProps, 'metricValue' | 'metricUnit' | 'trend'>>;
const primary = 'var(--plot-primary)';
const secondary = 'var(--plot-secondary)';
const numberFormat = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 12 });
const defaultArea = [24, 33, 28, 46, 41, 37, 57, 68, 51, 59, 56, 77, 71, 63, 79, 95, 86];
const defaultWave = [27, 42, 57, 47, 31, 53, 74, 89, 70, 50, 44, 62, 76, 58, 37, 26, 38, 62, 55, 81, 97, 76, 51, 43, 64, 74, 48, 39, 57, 69];
const defaultBars = [['NODE-A1', 92], ['NODE-B4', 85], ['NODE-C2', 78], ['NODE-D7', 73], ['NODE-E9', 64]] as const;

function Readout({ metricValue, metricUnit, trend, probe }: Reading & { probe?: string }) {
  const negative = /^[-−]/.test(trend);
  return <div className="dv-plot-reading">
    <strong title={metricValue}>{metricValue}</strong>
    <span title={metricUnit}>{metricUnit}</span>
    {probe ? <output>{probe}</output> : trend && <b title={trend}>
      {(negative || trend.startsWith('+')) && <svg aria-hidden="true" width="14" height="12" viewBox="0 0 14 12">
        <path d="M1 10 5.5 5.5l2.7 2.7L13 2m-4 0h4v4" transform={negative ? 'translate(0,12) scale(1,-1)' : undefined}
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>}
      <span>{trend}</span>
    </b>}
  </div>;
}

function TimeSeries({ columns, series, reading }: {
  columns: boolean;
  series?: readonly number[];
  reading: Reading;
}) {
  const id = useId().replace(/:/g, '');
  const [cursor, setCursor] = useState<number | null>(null);
  const data = series?.filter(Number.isFinite);
  const values = data?.length ? data : columns ? defaultWave : defaultArea;
  const last = values.length - 1;
  const {points, low, high, baseline} = seriesGeometry(values, columns);
  const path = columns ? '' : curve(points);
  const index = Math.min(cursor ?? last, last);
  const point = points[index];
  const label = (i: number) => {
    if (values !== defaultArea) return String(i + 1).padStart(2, '0');
    const minutes = Math.round(i / last * 1440);
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  };
  const probe = (values === defaultArea ? '' : '#') + label(index) + ' · ' + numberFormat.format(point.value);
  const ticks = Math.min(4, last);
  const columnWidth = 66 / values.length;

  function inspect(event: PointerEvent<HTMLDivElement>) {
    const {left, width} = event.currentTarget.getBoundingClientRect();
    if (!width) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - left) / width));
    setCursor(columns ? Math.min(last, Math.floor(ratio * values.length)) : Math.round(ratio * last));
  }

  function step(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number | null> = {
      ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
      Home: 0, End: last, Escape: null,
    };
    const next = moves[event.key];
    if (next === undefined || (event.key === 'Escape' && cursor === null)) return;
    event.stopPropagation();
    event.preventDefault();
    setCursor(next === null ? null : Math.max(0, Math.min(last, next)));
  }

  return <div className="dv-plot-body">
    <Readout {...reading} probe={cursor === null ? undefined : probe}/>
    <div className="dv-series">
      <div className="dv-series-graph" role="slider" tabIndex={0} aria-label={columns ? '频谱各列读数' : '趋势各点读数'}
        aria-valuemin={1} aria-valuemax={values.length} aria-valuenow={index + 1} aria-valuetext={probe}
        onKeyDown={step} onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setCursor(index); }}
        onBlur={() => setCursor(null)} onPointerMove={inspect} onPointerDown={inspect}
        onPointerLeave={e => { if (e.pointerType !== 'touch') setCursor(null); }} onPointerCancel={() => setCursor(null)}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id={id+'-fill'} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={primary} stopOpacity={columns ? 1 : .56}/>
              <stop offset=".56" stopColor={secondary} stopOpacity={columns ? .88 : .29}/>
              <stop offset="1" stopColor={secondary} stopOpacity={columns ? .3 : .04}/>
            </linearGradient>
            <linearGradient id={id+'-line'}>
              <stop stopColor={secondary}/><stop offset=".42" stopColor={primary}/>
              <stop offset=".74" stopColor="var(--plot-ice)"/><stop offset="1" stopColor={primary}/>
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map(y =>
            <path key={y} d={`M0 ${y}h100`} className="dv-series-guide" strokeDasharray={y === 100 ? undefined : '3 4'}/>)}
          {columns ? points.map(({x,y}, i) => {
            const left = x - columnWidth / 2;
            return <g key={i} opacity={cursor === null || index === i ? 1 : .52}>
              <rect x={left} y={Math.min(y,baseline)} width={columnWidth} height={Math.abs(y - baseline)}
                fill={i === index && cursor !== null ? primary : `url(#${id}-fill)`}/>
              <path d={`M${left} ${y}h${columnWidth}`} className="dv-column-cap"
                stroke={index === i && cursor !== null ? '#fff' : 'var(--plot-ice)'}
                style={{animationDelay:`calc(-${i * .12} * var(--plot-second))`}}/>
            </g>;
          }) : <>
            <path d={`${path} L100 ${baseline} H0 Z`} fill={`url(#${id}-fill)`}/>
            <g fill="none" className="dv-series-line">
              <path d={path} stroke={`url(#${id}-line)`}/>
              <path d={path} className="dv-series-glint" pathLength="100" stroke="white" strokeDasharray="7 93"/>
            </g>
          </>}
          {baseline > 0 && baseline < 100 && <path d={`M0 ${baseline}h100`} className="dv-series-guide"/>}
        </svg>
        {!columns && points.map(({x,y},i) => i !== index && i > 0 && i < last &&
          i % Math.max(1, Math.ceil(last/6)) === 0 && <i key={i} className="dv-series-dot" style={{left:x+'%',top:y+'%'}}/>)}
        {cursor !== null && <i className="dv-series-hair" style={{left:point.x+'%'}}/>}
        {!columns && <i className="dv-series-dot is-current" style={{left:point.x+'%',top:point.y+'%'}}/>}
        <div className="dv-series-ticks">
          {Array.from({length: ticks+1}, (_, i) => {
            const n = Math.round(i * last / (ticks || 1));
            return <span key={n} style={{left:points[n].x+'%'}}>{label(n)}</span>;
          })}
        </div>
      </div>
      <div className="dv-series-scale" aria-hidden="true">
        {[high, (high + low) / 2, low].map((v,i) => <span key={i}>{numberFormat.format(v)}</span>)}
      </div>
    </div>
  </div>;
}

function BarList({ rows, reading }: {rows: NonNullable<SampleChartProps['bars']>; reading: Reading}) {
  return <div className="dv-plot-body dv-rank" data-dense={rows.length > 6}>
    <Readout {...reading}/>
    <ol className="sample-bar-list" style={{'--rows': Math.max(rows.length,1)} as CSSProperties}>
      {rows.map(([label, raw], i) => {
        const value = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
        return <li key={i} title={label + ' · ' + value + '%'}>
          <i aria-hidden="true">{String(i+1).padStart(2,'0')}</i>
          <span>{label}</span>
          <div className="dv-rank-track"><div style={{width: value + '%'}}/></div>
          <b>{numberFormat.format(value)}%</b>
        </li>;
      })}
    </ol>
  </div>;
}

const glyphs = [
  'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  'M2 12h4l3-9 5 18 3-9h5',
  'M9 2h6v6H9z M2 16h6v6H2z M16 16h6v6h-6z M5 16v-4h14v4 M12 12V8',
  'M2 19l7-8 4 4 9-11M14 4h8v8',
];

function MetricGrid({ cells }: {cells: NonNullable<SampleChartProps['metrics']>}) {
  return <div className="dv-plot-body dv-metrics" style={{'--row-count': Math.max(1, Math.ceil(cells.length / 2))} as CSSProperties}>
    {cells.map(({k,v,sub}, i) =>
      <div className="sample-cell" key={i} title={[k,v,sub].join(' · ')}>
        <b>{k}</b>
        <strong>{v}</strong>
        <small>{sub}</small>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
          <path d={glyphs[i % glyphs.length]}/>
        </svg>
      </div>)}
  </div>;
}

export const SampleChart: FC<SampleChartProps> = ({
  type, primaryColor, secondaryColor, metricValue = '98.4', metricUnit = 'INDEX', trend = '+4.2%',
  animated = true, animationSpeed = 1, bars, metrics, series,
}) => {
  const reading = {metricValue, metricUnit, trend};
  const style = {
    '--plot-primary': primaryColor,
    '--plot-secondary': secondaryColor,
    '--plot-second': dur(1, animationSpeed),
  } as CSSProperties;
  function renderPlot() {
    switch (type) {
      case 'area':
      case 'waveform':
        return <TimeSeries key={type} columns={type === 'waveform'} series={series} reading={reading}/>;
      case 'bars':
        return <BarList rows={bars ?? defaultBars} reading={reading}/>;
      case 'gauge':
        return <Gauge {...reading}/>;
      case 'kpi-grid':
        return <MetricGrid cells={metrics ?? [
          { k: '核心指标', v: [metricValue,metricUnit].filter(Boolean).join(' '), sub: 'CURRENT' },
          { k: '响应时延', v: '3.2ms', sub: 'P99 LATENCY' },
          { k: '在线节点', v: '128/128', sub: '100% READY' },
          { k: '链路趋势', v: trend, sub: '24H DELTA' },
        ]}/>;
      case 'radar-map':
        return <div className="dv-plot-body dv-topology"><NodeMap/><Readout {...reading}/></div>;
    }
  }
  return <section className="dv-plot" data-motion={animated} style={style}>{renderPlot()}</section>;
};
