import type { ReactNode } from 'react';
import type { FrameArt, FrameSpec } from './shared';

export const CRYSTAL_FRAMES = [
  {
    variant: 'crystal-wings', name: '冰晶折翼', tags: ['蓝冰', '对称', '棱镜'],
    description: '冰蓝折翼沿边框两肩展开，双层导光条在底部汇入菱形晶石。',
    config: { title: '区域客流趋势', subtitle: 'VISITOR TRENDS', badge: 'LIVE', primaryColor: '#76F5FF', secondaryColor: '#2871FF', backgroundColor: '#041734', cornerSize: 20 },
    sample: 'area',
  },
  {
    variant: 'crystal-float', name: '悬浮镜面', tags: ['玻璃', '薄荷绿', '圆角'],
    description: '通透圆角玻璃叠在一层薄荷色悬浮底座上，左侧镜面折射细光。',
    config: { title: '园区能耗概览', subtitle: 'CAMPUS ENERGY', badge: 'TODAY', primaryColor: '#7CFFDA', secondaryColor: '#0BA4AC', backgroundColor: '#061F2F', cornerSize: 24 },
    sample: 'kpi-grid',
  },
  {
    variant: 'crystal-tide', name: '潮汐波廊', tags: ['海洋', '光带', '波浪'],
    description: '用交织的透明浪带和多根细光丝勾勒水面，标题下方以浅弧过渡。',
    config: { title: '近海潮位变化', subtitle: 'OCEAN TIDES', badge: '24H', primaryColor: '#50E5FF', secondaryColor: '#446AFF', backgroundColor: '#04142F', cornerSize: 14 },
    sample: 'waveform',
  },
  {
    variant: 'crystal-orbit', name: '珠光星环', tags: ['银河', '星球', '环轨'],
    description: '一颗珠光行星悬在半透明星环前方，两侧星链环抱深色面板。',
    config: { title: '卫星覆盖范围', subtitle: 'SATELLITE LINKS', badge: 'GEO', primaryColor: '#FFB9F1', secondaryColor: '#8260F9', backgroundColor: '#191031', cornerSize: 30 },
    sample: 'radar-map',
  },
  {
    variant: 'crystal-gilt', name: '鎏金典藏', tags: ['金色', '双线', '扇纹'],
    description: '对角扇纹、香槟金双线与细小菱形铆点围合出深色琥珀面板。',
    config: { title: '集团营收排行', subtitle: 'REVENUE RANK', badge: 'YTD', primaryColor: '#FFE6A5', secondaryColor: '#CF7930', backgroundColor: '#23171B', cornerSize: 16 },
    sample: 'bars',
  },
  {
    variant: 'crystal-amethyst', name: '紫晶棱堡', tags: ['紫晶', '多面体', '非对称'],
    description: '非对称切口嵌入紫色多面晶体，折射光自左肩斜向右下方延展。',
    config: { title: '算力资源利用率', subtitle: 'COMPUTE CAPACITY', badge: 'GPU', primaryColor: '#BEBDFF', secondaryColor: '#963BFF', backgroundColor: '#140D30', cornerSize: 26 },
    sample: 'gauge',
  },
] as const satisfies readonly FrameSpec[];

export function CrystalArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, id, url, flow, spark }: FrameArt) {
  const mid = w / 2;
  // Decorative features keep their thickness on wide screens and shrink in small cards.
  const k = Math.min(1, w / 240, h / 145);
  const edge = url('edge');
  const pane = url('pane');
  const light = url('light');
  const facet = url('facet');
  const shine = url('shine');
  const fine = .52 * sw;
  const pair = (art: ReactNode) => <>{art}<g transform={`translate(${w} 0) scale(-1 1)`}>{art}</g></>;
  const body = (d: string) => <>
    <path d={d} fill={fill}/>
    <path d={d} fill={pane} stroke={edge} strokeWidth={sw}/>
  </>;
  const glint = (x: number, y: number, r: number) =>
    <ellipse cx={x} cy={y} rx={r} ry={8 * k} fill={light} opacity={glow}/>;
  const rounded = (x: number, y: number, bottom: number, r: number) =>
    `M${x+r} ${y} H${w-x-r} q${r} 0 ${r} ${r} V${bottom-r} q0 ${r} ${-r} ${r} H${x+r} q${-r} 0 ${-r} ${-r} V${y+r} q0 ${-r} ${r} ${-r}Z`;

  switch (variant) {
    case 'crystal-wings': {
      const cut = Math.min(24 * k, c);
      const span = Math.min(mid * .79, 142);
      const ridge = `M6 ${cut+5} L${cut+5} 6 H${w-cut-5} L${w-6} ${cut+5} V${h-cut*.65-5} l${-cut*.65} ${cut*.65} H${cut*.65+6} L6 ${h-cut*.65-5}Z`;
      const beam = `M${w*.13} 6 H${w*.87}`;
      const seam = `M6 ${head-4} H${w*.24} l6 4 H${w*.76-6} l6 -4 H${w-6}`;
      return <>
        {body(ridge)}
        {pair(<>
          <path d={`M2 ${cut+3} L${cut+3} 2 H${span} L${span*.73} 10 H${cut+6} L7 ${cut+10} 2 ${h*.45}Z`} fill={facet}/>
          <path d={`M2 ${cut+3} L${cut+3} 2 ${span} 2 ${cut+8} 6Z`} fill={p} opacity=".77"/>
          <path d={`M${cut+8} 6 L${span} 2 ${span*.73} 10Z M2 ${cut+3} L7 ${cut+10} 2 ${h*.45}Z`} fill={s} opacity=".88"/>
          <path d={`M2 ${cut+3} L${cut+8} 6 ${span} 2`} stroke="white" strokeWidth={fine} opacity=".82"/>
          <path d={`M3 ${h*.55} V${h-cut*.7-6} l${cut*.7+3} ${cut*.7+3} H${mid*.68}`} stroke={p} strokeWidth={sw} opacity=".65"/>
          <path d={`M6 ${h-cut*.65-5} l${cut*.65} ${cut*.65} H${mid-8*k} L${mid-28*k} ${h-9*k} H${cut*.65+8}Z`} fill={facet}/>
          {spark(cut+8, 6, 3*k)}
        </>)}
        {flow(beam, 5.8, 65)}
        {head > 0 && <>
          <path d={seam} stroke={edge} strokeWidth={sw}/>
          <path d={`M${w*.24} ${head-4} l6 4 H${w*.76-6} l6 -4Z`} fill={shine}/>
          {glint(mid, head, mid*.56)}
        </>}
        <g transform={`translate(${mid} ${h-7*k}) scale(${k})`}>
          <path d="M-12 0 0 -6 12 0 0 6Z" fill={bg} stroke={p} strokeWidth={fine}/>
          <path d="M-7 0 0 -4 7 0 0 4Z" fill={facet}/>
        </g>
        {spark(mid,h-7*k,3*k)}
      </>;
    }
    case 'crystal-float': {
      const radius = Math.min(c+3, h*.27, w*.18);
      const lower = h-9*k;
      const rim = rounded(4, 3, lower, radius);
      const track = `M5 ${h*.63} V${radius+4} q0 ${-radius} ${radius} ${-radius} H${w*.7}`;
      return <>
        <path d={rounded(9, 12, h-2, radius)} fill={s} fillOpacity=".065" stroke={edge} strokeWidth={fine}/>
        <path d={`M12 ${lower-radius} Q12 ${h-2} ${radius+12} ${h-2} H${w-radius-12} Q${w-12} ${h-2} ${w-12} ${lower-radius}Z`} fill={shine} opacity=".42"/>
        {body(rim)}
        <path d={rounded(7,6,lower-3,radius-3)} fill="none" stroke={p} strokeWidth={fine} opacity=".19"/>
        <path d={track} stroke={p} strokeWidth={sw} opacity=".68"/>
        {flow(track, 6, 112)}
        <path d={`M7 ${h*.52} V${radius+5} Q7 6 ${radius+7} 6 H${w*.59} L${w*.43} ${h*.38} Q${w*.35} ${h*.5} 7 ${h*.52}Z`} fill={pane} opacity=".56"/>
        <path d={`M${w*.2} ${lower-1} H${w-radius-5} q${radius} 0 ${radius} ${-radius} V${h*.55}`} fill="none" stroke={p} strokeWidth={sw} opacity=".72"/>
        {head > 0 && <>
          <path d={`M14 ${head} H${w-14}`} stroke={shine} strokeWidth={sw}/>
          <rect x="15" y={head-1.5} width={Math.min(w*.19,74)} height="3" rx="1.5" fill={p} opacity=".82"/>
        </>}
        {glint(mid,lower+2*k,mid*.82)}
        {spark(radius+13,4,3*k)}
        {spark(w-radius-9,lower-1,2.6*k)}
      </>;
    }
    case 'crystal-tide': {
      const r = Math.min(c, 18*k);
      const y = h-3;
      const crest = (u: number) => `M3 ${y-(9+u*12)*k} C${w*.26} ${y-(33-u*28)*k} ${w*.58} ${y+(11-u*18)*k} ${w-3} ${y-(23-u*15)*k}`;
      const trough = `V${y-r} Q${w-3} ${y} ${w-r-3} ${y} H${r+3} Q3 ${y} 3 ${y-r}Z`;
      const cut = `M3 ${r+4} Q3 4 ${r+3} 4 H${w-r-3} Q${w-3} 4 ${w-3} ${r+4} ${trough}`;
      const seam = `M3 ${head-5} C${w*.32} ${head+6} ${w*.64} ${head-8} ${w-3} ${head}`;
      return <>
        <defs><clipPath id={id+'-sea'}><path d={cut}/></clipPath></defs>
        {body(cut)}
        <g clipPath={`url(#${id}-sea)`}>
          <path d={`${crest(0)} V${h} H3Z`} fill={facet} opacity=".56"/>
          <path d={`${crest(1)} V${h} H3Z`} fill={s} opacity=".44"/>
          {Array.from({ length: 8 }, (_,i) => {
            const outer = i === 0 || i === 7;
            return <path key={i} d={crest(i/7)} stroke={i < 4 ? p : s}
              strokeWidth={outer ? sw : fine*.64} opacity={outer ? .94 : .55}/>;
          })}
          {flow(crest(0), 5.5, 105)}
          {flow(crest(1), 7.8, 50)}
          <path d={`M3 4 H${w-3} V${r+4} C${w*.61} -9 ${w*.32} 20 3 ${r+4}Z`} fill={shine} opacity=".65"/>
          {head > 0 && <>
            <path d={seam} stroke={p} strokeWidth={fine} opacity=".8"/>
            <path d={`${seam} C${w*.67} ${head-13} ${w*.22} ${head+7} 3 ${head-5}`} fill={shine}/>
          </>}
        </g>
        {glint(mid,y-10*k,mid*.45)}
        {pair(<path d={`M3 ${h*.57} V${r+4} Q3 4 ${r+3} 4 H${w*.26}`} stroke={p} strokeWidth={sw} opacity=".71"/>)}
      </>;
    }
    case 'crystal-orbit': {
      const r = Math.min(c+6, h*.28, w*.23);
      const y = h-14*k;
      const ring = `M2 ${y} C${w*.2} ${y+18*k} ${w*.74} ${y+10*k} ${w-2} ${y-10*k}`;
      const tail = `M2 ${y} C${w*.12} ${y-7*k} ${w*.74} ${y-14*k} ${w-2} ${y-10*k}`;
      const arc = `M12 ${r+4} Q12 4 ${r+12} 4 H${w-r-12} Q${w-12} 4 ${w-12} ${r+4}`;
      const orb = id+'-moon';
      return <>
        <defs>
          <radialGradient id={orb} cx=".29" cy=".26" r=".76">
            <stop stopColor="#fff"/><stop offset=".32" stopColor={p}/>
            <stop offset=".75" stopColor={s}/><stop offset="1" stopColor={bg}/>
          </radialGradient>
        </defs>
        <path d={tail} stroke={p} strokeWidth={fine} opacity=".48"/>
        {body(rounded(8,4,y+2,r))}
        <path d={arc} stroke={shine} strokeWidth={sw*1.4}/>
        <path d={ring} stroke={p} strokeWidth={sw*.8} opacity=".89"/>
        <path d={`${ring} C${w*.68} ${y+15*k} ${w*.19} ${y+22*k} 2 ${y}Z`} fill={shine} opacity=".77"/>
        {flow(ring,6,84)}
        <ellipse cx={w*.75} cy={y+1} rx={50*k} ry={23*k} fill={light} opacity={glow}/>
        <g transform={`translate(${w*.75} ${y+1}) rotate(-15) scale(${k})`}>
          <ellipse rx="18" ry="3.8" stroke={p} strokeWidth={fine} opacity=".58"/>
          <circle r="8.5" fill={`url(#${orb})`} stroke={p} strokeWidth=".66"/>
          <path d="M-18 0 a18 3.8 0 0 0 36 0" stroke={p} strokeWidth={sw}/>
          <path d="M-13 2.6 Q-3 5 8 3.4" stroke="white" strokeWidth={fine}/>
        </g>
        {pair(<>
          <path d={`M8 ${h*.38} Q0 ${h*.51} 8 ${h*.65}`} stroke={s} strokeWidth={sw}/>
          <circle cx="5" cy={h*.46} r={2*k} fill={`url(#${orb})`}/>
          <circle cx="8" cy={h*.62} r={1.4*k} fill={p}/>
          <circle cx={r+14} cy="4" r={2.2*k} fill={p}/>
          {spark(r+14,4,3*k)}
        </>)}
        {head>0 && <>
          <path d={`M12 ${head-3} Q${mid} ${head+3} ${w-12} ${head-3}`} stroke={shine} strokeWidth={sw}/>
          <g transform={`translate(${mid} ${head}) scale(${k})`}>
            <path d="M-26 0 -6 -1 -1 -5 0 -6 6 -1 26 0 6 1 0 6 -6 1Z" fill={facet}/>
            <circle cx="-32" r="1.3" fill={p}/><circle cx="32" r="1.3" fill={p}/>
          </g>
          {spark(mid, head, 3.5*k)}
        </>}
        {spark(w*.25, y+8*k, 4*k)}
      </>;
    }
    case 'crystal-gilt': {
      const bevel = Math.min(c+3, 26*k);
      const outer = `M${bevel} 3 H${w-bevel} L${w-3} ${bevel} V${h-bevel} L${w-bevel} ${h-3} H${bevel} L3 ${h-bevel} V${bevel}Z`;
      const inner = `M${bevel+2} 7 H${w-bevel-2} L${w-7} ${bevel+2} V${h-bevel-2} L${w-bevel-2} ${h-7} H${bevel+2} L7 ${h-bevel-2} V${bevel+2}Z`;
      const jewel = (x: number, y: number) =>
        <path transform={`translate(${x} ${y}) scale(${k})`} d="M-4 0 0 -4 4 0 0 4Z" fill={facet} stroke={p} strokeWidth=".6"/>;
      const foot = `M${w*.19} ${h-5} H${w*.81}`;
      const fan = <g transform={`translate(2 2) scale(${bevel/24})`}>
        <path d="M2 25 2 2 25 2 15 15Z" fill={s} opacity=".3"/>
        <path d="M0 36V0H36L27 4H4V27Z" fill={facet}/>
        <path d="M2 2 27 4 4 27Z" fill={bg} stroke={p} strokeWidth={fine}/>
        {[0,1,2,3,4,5,6].map(i=><path key={i} d={`M3 3 L${5+3.5*i} ${26-3.5*i}`} stroke={i%2?p:s} strokeWidth={i===3?sw*1.1:fine}/>)}
        <path d="M3 3H9V9H3Z" fill={facet}/>
      </g>;
      return <>
        {body(outer)}
        <path d={inner} stroke={p} strokeWidth={fine} opacity=".68"/>
        {pair(<>{fan}<g transform={`translate(0 ${h}) scale(1 -1)`}>{fan}</g></>)}
        <path d={`M${w*.18} 5 H${w*.82}`} stroke={shine} strokeWidth="3.2"/>
        <path d={foot} stroke={shine} strokeWidth="3.2"/>
        {flow(foot,8,105)}
        {jewel(mid,5)}
        {jewel(mid,h-5)}
        {spark(mid,h-5,3*k)}
        {head > 0 && <>
          <path d={`M12 ${head} H${mid-11*k} l${11*k} ${-5*k} l${11*k} ${5*k} H${w-12}`} stroke={p} opacity=".68" strokeWidth={fine}/>
          <path d={`M${w*.19} ${head-3} H${mid-11*k} L${mid} ${head+5*k} L${mid+11*k} ${head-3} H${w*.81}`} stroke={shine} strokeWidth={fine}/>
          {jewel(mid,head)}
          {glint(mid,head,mid*.5)}
        </>}
      </>;
    }
    case 'crystal-amethyst': {
      const cut = Math.min(c+8, h*.22, w*.16);
      const shell = `M${cut} 4 H${w-12} l8 8 V${h-cut} L${w-cut} ${h-4} H12 L4 ${h-12} V${cut}Z`;
      const stone = <g transform={`scale(${cut/32})`}>
        <path d="M2 55 2 19 19 2 75 2 28 11 11 28Z" fill={facet} stroke={p} strokeWidth=".55"/>
        <path d="M2 19 19 2 28 11 11 28Z" fill={s}/>
        <path d="M2 19 19 2 16 16 11 28Z" fill={p} opacity=".85"/>
        <path d="M19 2 75 2 28 6Z M11 28 2 19 2 55Z" fill="#fff" opacity=".6"/>
        <path d="M16 16 28 6 28 11 11 28Z" fill={facet}/>
        <path d="M2 19 16 16 19 2 28 6 75 2 M11 28 16 16 28 11" stroke="#fff" strokeWidth=".75" opacity=".82"/>
        <path d="M33 11 43 5 77 3Z M3 61 9 33 9 41Z" fill={s} opacity=".76"/>
      </g>;
      const seam = `M4 ${head} H${w*.51} l10 -6 H${w-4}`;
      const trail = `M5 ${h*.72} V${cut} L${cut} 5 H${w*.72}`;
      return <>
        {body(shell)}
        <path d={`M${cut} 4 H${w*.72} L${w*.42} ${h*.63} 4 ${h*.81} V${cut}Z`} fill={pane} opacity=".57"/>
        {head>0 && <>
          <path d={`${seam} V${head-1} H${w*.51+10} l-10 6 H4Z`} fill={shine} opacity=".7"/>
          <path d={seam} stroke={edge} strokeWidth={sw}/>
          {spark(w*.51+10, head-6, 3.2*k)}
        </>}
        <path d={`M${w*.77} 4 H${w-12} l8 8 V${h*.5} M${w*.23} ${h-4} H12 l-8 -8 V${h*.5}`} stroke={p} strokeWidth={sw}/>
        {stone}
        <g transform={`translate(${w} ${h}) scale(-1 -1)`}>{stone}</g>
        {flow(trail,5,66)}
        {spark(cut*.5,cut*.5,4*k)}
        {spark(w-cut*.5,h-cut*.5,4*k)}
      </>;
    }
    default: return null;
  }
}
