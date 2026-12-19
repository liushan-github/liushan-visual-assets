import type { ReactNode } from 'react';
import type { FrameArt, FrameSpec } from './shared';

export const ATLAS_FRAMES = [
  {
    variant: 'atlas-chart', name: '经纬航图', tags: ['经纬线', '地图', '标尺'],
    description: '双层经纬刻度环绕图面，四角用菱形交点定位，底边落在一枚罗盘针上。',
    config: { title: '区域分布态势', subtitle: 'REGIONAL ATLAS', badge: 'GIS', primaryColor: '#6CF8FE', secondaryColor: '#3388F9', backgroundColor: '#031930', cornerSize: 14 },
    sample: 'radar-map',
  },
  {
    variant: 'atlas-radar', name: '极坐标雷达', tags: ['雷达', '方位', '弧形'],
    description: '四角采用同心扇形刻度，两侧方位指针与流动的测距弧线呼应。',
    config: { title: '目标追踪总览', subtitle: 'RADAR TRACKING', badge: 'SCAN', primaryColor: '#83FFBB', secondaryColor: '#0DB993', backgroundColor: '#021D1D', cornerSize: 24 },
    sample: 'gauge',
  },
  {
    variant: 'atlas-optic', name: '光学取景', tags: ['取景框', '光学', '监控'],
    description: '分离式取景角标和细密的胶片齿孔围绕画幅，底部保留镜头刻度。',
    config: { title: '视频接入统计', subtitle: 'OPTICAL CHANNELS', badge: 'REC', primaryColor: '#FFDA86', secondaryColor: '#F88439', backgroundColor: '#21170F', cornerSize: 20 },
    sample: 'bars',
  },
  {
    variant: 'atlas-sonar', name: '声呐舷窗', tags: ['波浪', '海洋', '声场'],
    description: '波纹从标题下方穿过，圆弧舷窗两侧标注水深刻度，水波在底部汇聚。',
    config: { title: '海域声场监测', subtitle: 'SONAR CHANNEL', badge: 'ECHO', primaryColor: '#61F2FF', secondaryColor: '#3355ED', backgroundColor: '#041432', cornerSize: 26 },
    sample: 'waveform',
  },
  {
    variant: 'atlas-flight', name: '领航双翼', tags: ['航线', '导航', '飞行'],
    description: '航向指示器嵌入上沿，分段翼线向中央收拢，在下沿形成悬浮的双翼底托。',
    config: { title: '空域流量分析', subtitle: 'FLIGHT DENSITY', badge: 'AIR', primaryColor: '#ACDDFF', secondaryColor: '#3D82FC', backgroundColor: '#081731', cornerSize: 18 },
    sample: 'area',
  },
  {
    variant: 'atlas-stars', name: '星座穹顶', tags: ['星云', '星图', '天文'],
    description: '非对称星座连线与纤细的双曲线相映，微光沿紫色穹顶划过。',
    config: { title: '卫星运行概况', subtitle: 'STELLAR NETWORK', badge: 'SAT', primaryColor: '#E3C1FF', secondaryColor: '#9754FF', backgroundColor: '#180C37', cornerSize: 22 },
    sample: 'kpi-grid',
  },
] as const satisfies readonly FrameSpec[];

// Draw each ruler as one path. Place an equal number of divisions either
// side of the central mark and keep the terminal graduations full length.
function ruler(length: number, step = 6, depth = 5) {
  if (length < step * 2) return '';
  const n = Math.max(2, Math.round(length / step / 10) * 10);
  return Array.from({ length: n + 1 }, (_, i) =>
    `M${(i * length / n).toFixed(2)} 0v${i % 5 ? depth * .46 : depth}`).join('');
}

export function AtlasArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, url, flow, spark }: FrameArt) {
  const x = w / 2;
  const y = h / 2;
  const fine = sw * .54;
  const side = (node: ReactNode) => <>
    {node}<g transform={`translate(${w} 0) scale(-1 1)`}>{node}</g>
  </>;
  const corners = (node: ReactNode) => side(<>
    {node}<g transform={`translate(0 ${h}) scale(1 -1)`}>{node}</g>
  </>);
  const plate = (d: string) => <>
    <path d={d} fill={fill}/>
    <path d={d} fill={url('pane')} stroke={url('edge')} strokeWidth={fine}/>
  </>;
  const bloom = (cx: number, cy: number, rx: number, ry: number) => (
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url('light')} opacity={.64 * glow}/>
  );
  const dots = (d: string, color = p) => <path d={d} stroke={color} strokeWidth={sw} strokeDasharray=".1 4" strokeLinecap="round" opacity=".56"/>;

  switch (variant) {
    case 'atlas-chart': {
      const a = Math.min(c + 5, y * .55);
      const top = `M${a} 3H${w - a}`;
      const base = `M${a} ${h-4}H${x-19}l7 -5h24l7 5H${w-a}`;
      return <g fill="none">
        {plate(`M5 5H${w-5}V${h-5}H5Z`)}
        <path d={top} stroke={p} strokeWidth={fine} opacity=".76"/>
        <path d={base} stroke={url('shine')} strokeWidth={sw}/>
        <path transform={`translate(${a} 4)`} d={ruler(w-2*a, 7, 6)} stroke={p} strokeWidth={fine} opacity=".63"/>
        {side(<>
          <path transform={`translate(4 ${h-a}) rotate(-90)`} d={ruler(h-2*a)} stroke={p} strokeWidth={fine} opacity=".68"/>
          <path d={`M${a} ${h-8}H${x-20}`} stroke={s} strokeWidth={2.3*sw} strokeDasharray="7 2" opacity=".5"/>
          <path d={`M1 ${y}l9 -4v8Z`} fill={p}/>
        </>)}
        {corners(<>
          <path d={`M${a} 5H5V${a} M10 2V${a} M2 10H${a}`} stroke={p} strokeWidth={fine}/>
          <path d="M10 5l5 5-5 5-5-5Z" fill={bg} stroke={p} strokeWidth={fine}/>
          <circle cx="10" cy="10" r="1.85" fill={p}/>
        </>)}
        {head > 0 && <>
          <path d={`M10 13H${w-10}V${head}H10Z`} fill={url('pane')} opacity=".5"/>
          <path d={`M10 ${head}H${w-10}`} stroke={p} opacity=".51" strokeWidth={fine}/>
          {Array.from({length:7}, (_,i) => <path key={i} d={`M${x+i*w*.055} 10q8 12 -4 ${head-11}`} stroke={p} strokeWidth={fine} opacity=".12"/>)}
          <path d={`M${x-20} 23Q${x*1.4} 38 ${w-12} 25M${x-20} 32Q${x*1.4} 47 ${w-12} 34`} stroke={p} strokeWidth={fine} opacity=".14"/>
        </>}
        {bloom(x,h-7,50,10)}
        <path d={`M${x} ${h-15}l10 13-10-3-10 3Z`} fill={url('facet')} stroke={p} strokeWidth={fine}/>
        <path d={`M${x} ${h-14}v9l-9 3Z`} fill={s}/>
        {flow(top,5,80)}
      </g>;
    }
    case 'atlas-radar': {
      const r = Math.min(c + 6, y - 6);
      const d = `M${r+4} 4H${w-r-4}a${r} ${r} 0 0 1 ${r} ${r}V${h-r-4}a${r} ${r} 0 0 1 -${r} ${r}H${r+4}a${r} ${r} 0 0 1 -${r} -${r}V${r+4}a${r} ${r} 0 0 1 ${r} -${r}Z`;
      const arc = (inset: number) => `M${r+4} ${inset}a${r+4-inset} ${r+4-inset} 0 0 0 -${r+4-inset} ${r+4-inset}`;
      const foot = Math.min(w*.26,110);
      return <g fill="none">
        {plate(d)}
        {corners(<>
          <path d={arc(1.8)} stroke={p} strokeWidth={2*sw} strokeDasharray="1.3 3.6" />
          <path d={arc(5)} stroke={p} strokeWidth={sw}/>
          <path d={arc(9.5)} stroke={s} strokeWidth={fine} strokeDasharray="6 2" />
          <path d={`M${r+4} 2v10M2 ${r+4}h10`} stroke={p} strokeWidth={fine}/>
          <path d={`M${r+4} 6l6 -3h${Math.min(35,x-r-14)}`} stroke={p} strokeWidth={fine}/>
        </>)}
        {side(<>
          <path d={`M4 ${y-10}L11 ${y} 4 ${y+10}Z`} stroke={p} fill={s} fillOpacity=".5" strokeWidth={fine}/>
          <circle cx="5" cy={y} r="2" fill={p}/>
          {h > 130 && dots(`M8 ${r+10}V${y-14}M8 ${h-r-10}V${y+14}`)}
        </>)}
        {head > 0 && <>
          <path d={`M10 ${head}H${w-10}`} stroke={p} strokeWidth={fine} opacity=".48" strokeDasharray="5 2"/>
          {[.45,.62,.8,1].map(k=><ellipse key={k} cx={x} cy={head-7} rx={w*.28*k} ry={14*k} fill={s} fillOpacity=".033" stroke={p} opacity=".14" strokeWidth={fine}/>)}
          <path d={`M${x} ${head-7}l${w*.18} -17 -8 17Z`} fill={p} opacity=".1"/>
        </>}
        <ellipse cx={x} cy="5" rx={Math.min(45,w*.18)} ry="4" fill={url('light')} opacity={glow}/>
        <path d={`M${x-6} 3h12l-6 7Z`} fill={p}/>
        <g transform={`translate(${x} ${h-4})`}>
          <path d={`M-${foot} 0Q0 -18 ${foot} 0Z`} fill={s} fillOpacity=".23" stroke={p} strokeWidth={fine}/>
          <path d={`M-${foot} 0Q0 -13 ${foot} 0`} stroke={p} strokeWidth={2.6} strokeDasharray="1 4"/>
          {spark(0,-9,3.6)}
        </g>
        {flow(d,8,53)}
      </g>;
    }
    case 'atlas-optic': {
      const a = Math.min(c + 8, y - 11);
      const band = `M${a} 5H${w-a}`;
      return <g fill="none">
        <rect x="6" y="6" width={w-12} height={h-12} fill={fill}/>
        <rect x="9" y="9" width={w-18} height={h-18} fill={url('pane')} stroke={s} strokeWidth={fine} strokeOpacity=".46"/>
        {corners(<>
          <path d={`M2 ${a}V2H${a}l-4 4H6V${a-4}Z`} fill={url('facet')}/>
          <path d={`M2 ${a+4}V2H${a+4}`} stroke={p} strokeWidth={sw}/>
          <path d="M10 18V10H18" stroke={p} strokeWidth={sw}/>
        </>)}
        {side(<>
          <path d={`M4 ${a+8}V${h-a-8}`} stroke={p} strokeWidth={4} strokeDasharray="4.5 4" opacity=".65"/>
          <path d={`M2 ${y}H13`} stroke={p} strokeWidth={sw}/>
          <path d={`M8 ${y-7}v14`} stroke={p} strokeWidth={fine}/>
        </>)}
        <path d={band} stroke={p} strokeDasharray="7 3 1 3" strokeWidth={fine} opacity=".68"/>
        {head > 0 && <>
          <path d={`M10 10H${w-10}V${head}H10Z`} fill={s} opacity=".09"/>
          <path d={`M10 ${head}H${w-10}`} stroke={url('shine')} strokeWidth={sw}/>
          <path d={`M14 ${head}h${w*.22}m${w*.56-28} 0h${w*.22}`} stroke={p} strokeWidth={sw}/>
          {dots(`M${w*.43} ${head-3}H${w*.57}`)}
        </>}
        <path transform={`translate(${a+7} ${h-9})`} d={ruler(w-2*a-14,5,7)} stroke={p} strokeWidth={fine}/>
        <path d={`M${x} ${h-14}l6 7v5h-12v-5Z`} fill={url('facet')} stroke={p} strokeWidth={fine}/>
        {bloom(x,h-9,w*.1,9)}
        {flow(band,4,100)}
      </g>;
    }
    case 'atlas-sonar': {
      const a = Math.min(c+7,y-6);
      const edge = `M${a+4} 4H${w-a-4}Q${w-4} 4 ${w-4} ${a+4}V${h-a-4}Q${w-4} ${h-4} ${w-a-4} ${h-4}H${a+4}Q4 ${h-4} 4 ${h-a-4}V${a+4}Q4 4 ${a+4} 4Z`;
      const wave = (high: number, amp: number, pad: number) =>
        `M${pad} ${high} C${w*.23} ${high-amp} ${w*.29} ${high+amp} ${x} ${high}S${w*.77} ${high+amp} ${w-pad} ${high}`;
      const surface = wave(head,10,6);
      const bottom = wave(h-8,12,a);
      return <g fill="none">
        {plate(edge)}
        {corners(<>
          <path d={`M2 ${a+8}Q2 2 ${a+8} 2`} stroke={s} strokeWidth={sw*1.6}/>
          <path d={`M5 ${a+4}Q5 5 ${a+4} 5`} stroke={p} strokeWidth={sw}/>
          <path d={`M9 ${a}Q9 9 ${a} 9`} stroke={p} strokeDasharray=".8 2.4" strokeWidth={fine}/>
        </>)}
        {side(<>
          <path transform={`translate(4 ${h-a-6}) rotate(-90)`} d={ruler(h-2*a-12,5,6)} stroke={p} strokeWidth={fine} opacity=".7"/>
          <path d={`M3 ${y-7}q9 7 0 14`} stroke={p} strokeWidth={sw}/>
          <circle cx="5" cy={y} r="1.8" fill={p}/>
        </>)}
        {head > 0 && <>
          <path d={`${surface}V${a+4}Q${w-6} 6 ${w-a-4} 6H${a+4}Q6 6 6 ${a+4}Z`} fill={s} opacity=".14"/>
          {[6,12,18].map(amp => <path key={amp} d={wave(head-3,-amp,9)} stroke={p} opacity={amp/56} strokeWidth={fine}/>)}
          <path d={surface} stroke={p} strokeWidth={fine}/>
          {flow(surface,5,140)}
        </>}
        {bloom(x,5,w*.32,11)}
        <path d={`M${a} 5H${w-a}`} stroke={url('shine')} strokeWidth={sw}/>
        <path d={bottom} stroke={p} strokeWidth={fine}/>
        <path d={wave(h-7,-11,a)} stroke={s} strokeWidth={sw}/>
        {[8,13,18].map(r=><path key={r} d={`M${x-r} ${h-3}q${r} -${r} ${r*2} 0`} stroke={p} strokeWidth={fine} opacity=".86"/>)}
        {flow(bottom,3.6,110)}
        {spark(x,h-5,3.3)}
      </g>;
    }
    case 'atlas-flight': {
      const a = Math.min(c+1,x*.43,y*.54);
      const b = Math.min(x*.48,95);
      const rail = `M4 ${h-a}L${a} ${h-4}H${x-b}l9 -6H${x+b-9}l9 6H${w-a}L${w-4} ${h-a}`;
      return <g fill="none">
        {plate(`${rail}V${a}L${w-a} 4H${a}L4 ${a}Z`)}
        {side(<>
          <path d={`M4 ${y-6}V${a}L${a} 4H${x-28}`} stroke={p} strokeWidth={sw}/>
          <path d={`M8 ${a+12}V${a+2}L${a+2} 8H${x-36}`} stroke={s} strokeWidth={fine}/>
          <path d={`M3 ${y-11}l6 7v${y-a-3}l-6 -7Z`} fill={url('facet')}/>
          <path d={`M10 ${h-a-8}l${a-1} ${a-1}H${x-b-1}`} stroke={s} strokeWidth={fine}/>
          <path d={`M${x-b+3} ${h-4}l7 -4h${b-19}l4 6Z`} fill={url('facet')} opacity=".88"/>
          <path d={`M${x-b+8} ${h-5}h${b-20}`} stroke={p} strokeWidth={3.8} strokeDasharray="1.6 4"/>
        </>)}
        {head > 0 && <>
          <path d={`M8 ${head-2}H${w*.51}l9 5H${w-8}V${a}L${w-a} 8H${a}L8 ${a}Z`} fill={s} opacity=".09"/>
          <path d={`M8 ${head-2}H${w*.51}l9 5H${w-8}M8 ${head+2}H${w*.49}`} stroke={p} strokeWidth={fine} opacity=".6"/>
          <path d={`M${w*.55} ${head}H${w-10}`} stroke={p} strokeDasharray="1 5" strokeWidth={3}/>
        </>}
        <path d={`M${x-26} 3h17l9 4 9 -4h17`} stroke={p} strokeWidth={sw}/>
        <path d={`M${x-11} 7l11 5 11 -5-11 2Z`} fill={p}/>
        <path d={rail} stroke={p} strokeWidth={sw} opacity=".68"/>
        {flow(rail,4.5,116)}
        {spark(x,h-10,4)}
      </g>;
    }
    case 'atlas-stars': {
      const a = Math.min(y*.64,c+6);
      const roof = `M5 ${a}Q5 8 ${a} 8Q${x} -4 ${w-a} 8Q${w-5} 8 ${w-5} ${a}`;
      const lowerArc = `Q${w-5} ${h-8} ${w-a} ${h-8}Q${x} ${h+4} ${a} ${h-8}Q5 ${h-8} 5 ${h-a}`;
      const constellation = (base: number, flip: boolean) => {
        const points = [[.04,0],[.13,-5],[.22,2],[.34,-1],[.4,2],[.44,-2],[.59,1],[.68,-6],[.83,1],[.93,-3]] as const;
        return <g transform={`translate(${flip?w:0} ${base}) scale(${flip?-1:1} 1)`}>
          <polyline points={points.map(([k,v])=>`${w*k},${v}`).join(' ')} stroke={p} strokeWidth={fine} opacity=".54"/>
          {points.map(([k,v],i) => <circle key={i} cx={k*w} cy={v} r={i%3?1.15:1.85} fill={i%3?p:'#fff'}/>)}
          {spark(w*.68,-6,3)}
        </g>;
      };
      return <g fill="none">
        {plate(`${roof}V${h-a}${lowerArc}Z`)}
        {corners(<>
          <path d={`M2 ${a+7}Q0 2 ${a+9} 3`} stroke={s} strokeWidth={sw}/>
          <path d={`M9 ${a+2}Q9 10 ${a+5} 11`} stroke={p} strokeWidth={fine} strokeDasharray="1 4"/>
          <circle cx="6" cy="6" r="2" fill={p}/>
        </>)}
        {side(<>
          <path d={`M5 ${a}Q-2 ${y} 5 ${h-a}`} stroke={p} strokeWidth={fine}/>
          <path d={`M5 ${y-9}l5 9-5 9-4-9Z`} fill={url('facet')}/>
          {spark(5,y,3.4)}
        </>)}
        {head > 0 && <>
          <path d={`${roof}V${head}Q${x} ${head-9} 5 ${head}Z`} fill={s} opacity=".12"/>
          {constellation(head-1,false)}
        </>}
        {bloom(x,4,x*.71,17)}
        <path d={roof} stroke={url('shine')} strokeWidth={sw}/>
        {flow(roof,5.6,94)}
        {constellation(h-9,true)}
        <path d={`M${w-5} ${h-a}${lowerArc}`} stroke={url('shine')} strokeWidth={sw}/>
        {spark(x,4,3.8)}
      </g>;
    }
    default: return null;
  }
}
