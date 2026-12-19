import type { ReactNode } from 'react';
import type { FrameArt, FrameSpec } from './shared';

export const MECHA_FRAMES = [
  {
    variant: 'mecha-hive', name: '蜂巢能源', tags: ['六边形', '电池', '储能'],
    description: '蜂巢纹理沿标题渐隐，六角能量节点与底部充电槽相接。',
    config: { title: '储能单元负荷', subtitle: 'ENERGY CELLS', badge: 'BMS', primaryColor: '#99FFA8', secondaryColor: '#05B99A', backgroundColor: '#031B19', cornerSize: 22 },
    sample: 'bars',
  },
  {
    variant: 'mecha-vault', name: '黑金铆舱', tags: ['铆钉', '金属', '精工'],
    description: '四枚金属铆钉锁定深色护板，金色车削倒角与内凹铭牌相互呼应。',
    config: { title: '精密产线概况', subtitle: 'FACTORY INDEX', badge: 'A01', primaryColor: '#FFE2A0', secondaryColor: '#DB8E32', backgroundColor: '#191615', cornerSize: 14 },
    sample: 'kpi-grid',
  },
  {
    variant: 'mecha-alert', name: '赤焰警戒', tags: ['警示带', '安全', '报警'],
    description: '对角布置的警示带配合双侧灯带，分隔线留出三道警戒刻痕。',
    config: { title: '设备异常波形', subtitle: 'FAULT DETECTION', badge: 'WARN', primaryColor: '#FF7960', secondaryColor: '#F72756', backgroundColor: '#240817', cornerSize: 20 },
    sample: 'waveform',
  },
  {
    variant: 'mecha-wafer', name: '晶圆引脚', tags: ['芯片', '焊盘', '计算'],
    description: '圆角封装外露金属引脚，精细走线在上下两道总线处汇合。',
    config: { title: '计算资源占用', subtitle: 'PROCESSOR LOAD', badge: 'GPU', primaryColor: '#A9C6FF', secondaryColor: '#8054FF', backgroundColor: '#0C1230', cornerSize: 18 },
    sample: 'area',
  },
  {
    variant: 'mecha-turbo', name: '竞速风道', tags: ['赛车', '方格旗', '仪表'],
    description: '斜切扰流板延伸至右侧通风槽，顶部方格旗与底部加速线形成对角。',
    config: { title: '动力系统效率', subtitle: 'POWER TRAIN', badge: 'RPM', primaryColor: '#FFD641', secondaryColor: '#FF541B', backgroundColor: '#20100C', cornerSize: 26 },
    sample: 'gauge',
  },
  {
    variant: 'mecha-armor', name: '深蓝装甲', tags: ['分层装甲', '折翼', '驾驶舱'],
    description: '蓝色棱面装甲扣合四角，双向箭阵沿导光槽收拢至底部中央。',
    config: { title: '园区设备分布', subtitle: 'SITE NETWORK', badge: 'MAP', primaryColor: '#59F1FF', secondaryColor: '#2475FF', backgroundColor: '#03152D', cornerSize: 24 },
    sample: 'radar-map',
  },
] as const satisfies readonly FrameSpec[];

export function MechaArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, id, url, flow, spark }: FrameArt) {
  const x = w / 2;
  const y = h / 2;
  const k = Math.min(c, x * .43, y * .55);
  const fine = Math.max(.65, sw * .54);
  const edge = url('edge');
  const face = url('facet');
  const light = url('light');
  const tint = url('pane');
  const shine = url('shine');
  const local = (name: string) => `url(#${id}-mech-${name})`;
  const pair = (node: ReactNode) => <>
    <g>{node}</g><g transform={`translate(${w} 0) scale(-1 1)`}>{node}</g>
  </>;
  const corners = (node: ReactNode) => pair(<>
    <g>{node}</g><g transform={`translate(0 ${h}) scale(1 -1)`}>{node}</g>
  </>);
  const shell = (d: string) => <>
    <path d={d} fill={fill}/>
    <path d={d} fill={tint} stroke={edge} strokeWidth={sw}/>
  </>;

  switch (variant) {
    case 'mecha-hive': {
      const a = k * .7;
      const cut = `M${a + 3} 3 H${w - a - 3} L${w - 3} ${a + 3} V${h - a - 3} L${w - a - 3} ${h - 3} H${a + 3} L3 ${h - a - 3} V${a + 3}Z`;
      const rail = `M7 ${head} H${x * .95} l5 -3 H${w - 7}`;
      const n = Math.min(5, Math.floor(h / 42));
      const cell = 'M-5 0 -2.5 -4.33 H2.5 L5 0 2.5 4.33 H-2.5Z';
      return <g>
        <defs>
          <pattern id={id+'-mech-cells'} patternUnits="userSpaceOnUse" width="18" height="10.392">
            <path d="M3 5.196 6 0H12L15 5.196 12 10.392H6Z M0 5.196H3 M15 5.196H18" stroke={p} strokeWidth=".75" fill="none"/>
            <path d="M4.8 5.196 6.9 1.56H11.1L13.2 5.196 11.1 8.83H6.9Z" fill={s} opacity=".35"/>
          </pattern>
          <linearGradient id={id+'-mech-fade'} x1="0" x2="1">
            <stop stopColor="#fff" stopOpacity=".06"/><stop offset=".45" stopColor="#fff" stopOpacity=".025"/>
            <stop offset="1" stopColor="#fff" stopOpacity=".38"/>
          </linearGradient>
          <mask id={id+'-mech-wash'}><rect width={w} height={h} fill={local('fade')}/></mask>
        </defs>
        {shell(cut)}
        {head > 0 && <>
          <path d={`M${a+4} 4 H${w-a-4} L${w-4} ${a+4} V${head-3} H4 V${a+4}Z`} fill={local('cells')} mask={local('wash')}/>
          <path d={rail} stroke={edge} strokeWidth={fine} fill="none"/>
          <path d={`M8 ${head - 3} H${x * .53} l-5 3 H8Z`} fill={p} opacity=".57"/>
          {flow(rail, 4.5)}
        </>}
        {corners(<>
          <path d={`M3 ${a + 11} V${a + 3} L${a + 3} 3 h12`} fill="none" stroke={p} strokeWidth={sw}/>
          <path d={`M6 ${a + 6} l${a} ${-a} h12`} stroke={s} strokeWidth={fine} fill="none"/>
        </>)}
        {pair(<g transform={`translate(6 ${y})`}>
          {Array.from({length:n}, (_,i) => <g key={i} transform={`translate(0 ${(i - (n - 1) / 2) * 11})`}>
            <path d={cell} fill={bg} stroke={p} strokeWidth={fine} opacity=".92"/>
            <path d={cell} transform="scale(.61)" fill={i === 0 ? p : s} opacity={1-i*.14}/>
          </g>)}
        </g>)}
        <g transform={`translate(${x} ${h - 6})`}>
          <path d="M-34 3 -27 -4H27L34 3Z" fill={bg} stroke={s} strokeWidth={fine}/>
          <path d="M-24 0H-7M7 0H24" stroke={p} strokeWidth="3.2" strokeDasharray="2 2"/>
          <ellipse rx="25" ry="6" fill={light} opacity={glow}/>
          <path d={cell} fill={face} stroke={p} strokeWidth={fine}/>
          <path d={cell} transform="scale(.59)" fill={bg}/>
          {spark(0, 0, 2)}
        </g>
      </g>;
    }
    case 'mecha-vault': {
      const a = Math.min(13, 4 + k * .38);
      const arm = Math.min(x * .52, k * 1.7 + 9);
      const base = Math.min(68, x * .37);
      const rail = `M14 ${head} H${w-14}`;
      return <g>
        <defs>
          <linearGradient id={id+'-mech-brass'} x2="0" y2="1">
            <stop stopColor={p}/><stop offset=".21" stopColor={s}/><stop offset=".38" stopColor={p}/>
            <stop offset=".53" stopColor={bg}/><stop offset=".82" stopColor={s}/><stop offset="1" stopColor={p}/>
          </linearGradient>
          <linearGradient id={id+'-mech-carbon'} x2=".3" y2="1">
            <stop stopColor={p} stopOpacity=".28"/><stop offset=".5" stopColor={bg}/>
            <stop offset=".53" stopColor={s} stopOpacity=".29"/><stop offset="1" stopColor={bg}/>
          </linearGradient>
        </defs>
        <rect x="3" y="3" width={w-6} height={h-6} rx={a} fill={fill} stroke={s} strokeOpacity=".52" strokeWidth={sw}/>
        <rect x="7" y="7" width={w-14} height={h-14} rx={a*.67} fill={tint} stroke={p} strokeWidth={fine} strokeOpacity=".34"/>
        <rect x={arm-2} y="1.5" width={w-2*arm+4} height="4" fill={local('brass')}/>
        {head > 0 && <>
          <path d={`M11 10 H${w*.68} l${-head*.52} ${head-11} H11Z`} fill={local('carbon')} opacity=".57"/>
          <path d={rail} stroke={p} strokeOpacity=".57" strokeWidth={fine}/>
          <path d={`M14 ${head-3}h${x*.58}l-4 3H14Z`} fill={local('brass')}/>
          {flow(rail, 6)}
        </>}
        {corners(<>
          <path d={`M2 27 V${a} Q2 2 ${a} 2 H${arm} l-6 6 H16 l-8 8 V23Z`} fill={bg} stroke={p} strokeWidth={fine}/>
          <path d={`M3 24 V${a} Q3 3 ${a} 3 H${arm-3} l-4 4 H15 l-8 8 V21Z`} fill={local('brass')} opacity=".83"/>
          <circle cx="9" cy="9" r="5.4" fill={bg} stroke={s} strokeWidth={fine}/>
          <circle cx="9" cy="9" r="3.8" fill={local('brass')}/>
          <path d="M6.8 11.2 11.2 6.8" stroke={bg} strokeWidth="1.45"/>
        </>)}
        {pair(<path d={`M4 30V${h-30}`} stroke={p} strokeDasharray="1 4" strokeWidth="2.6" opacity=".53"/>)}
        <path d={`M${x-base} ${h-3}l8 -8 h${base*2-16} l8 8Z`} fill={local('carbon')} stroke={p} strokeWidth={fine}/>
        <path d={`M${x-base+10} ${h-7} h${base*2-20}`} stroke={p} strokeWidth="2.2" strokeDasharray="1.5 3"/>
        {spark(x, h-11, 2.3)}
      </g>;
    }
    case 'mecha-alert': {
      const a = k * .76;
      const len = Math.min(w*.39, 136);
      const corner = `M2 ${a+12} V${a+2} L${a+2} 2 h${len}`;
      const band = `M${a+4} 4 h${len-4} l-5 5 H${a-1}Z`;
      const rail = `M12 ${head} H${w*.59} M${w*.59+19} ${head} H${w-12}`;
      const lamp = Math.min(40, h*.14);
      return <g>
        <defs>
          <pattern id={id+'-mech-warning'} patternUnits="userSpaceOnUse" width="9" height="6" patternTransform="skewX(-38)">
            <rect width="5" height="6" fill={p}/>
          </pattern>
        </defs>
        {shell(`M${a+2} 2 H${w-6} l4 4 V${h-a-2} L${w-a-2} ${h-2} H6 l-4 -4 V${a+2}Z`)}
        {head > 0 && <>
          <rect x="8" y={head-14} width={w-16} height="14" fill={shine} opacity=".16"/>
          <path d={rail} fill="none" stroke={s} strokeWidth={sw}/>
          <path d={`M${w*.59} ${head+3} l4 -6 m2 6 l4 -6 m2 6 4 -6`} stroke={p} strokeWidth={sw+1}/>
        </>}
        {[0,180].map(turn=><g key={turn} transform={`rotate(${turn} ${x} ${y})`}>
          <path d={corner} stroke={p} strokeWidth={sw} fill="none"/>
          {flow(corner, 3.3)}
          <path d={band} fill={bg}/>
          <path d={band} fill={local('warning')}/>
          <path d={`M${w-31} 3 H${w-7} l4 4 v19`} fill="none" stroke={s} strokeWidth={sw+1}/>
          <circle cx={w-9} cy="9" r="2" fill={p}/>
          <ellipse cx="5" cy={y} rx="13" ry={lamp*1.3} fill={light} opacity={glow}/>
          <path d={`M2 ${y-lamp} l6 6 v${2*lamp-12} l-6 6Z`} fill={s} stroke={p} strokeWidth={fine}/>
          <path d={`M5 ${y-lamp+5} v${lamp*2-10}`} stroke={p} strokeWidth="2"/>
          {spark(5,y,2)}
        </g>)}
      </g>;
    }
    case 'mecha-wafer': {
      const r = k * .55;
      const n = Math.max(3, Math.floor((h - 2*r - 32) / 8));
      const span = Math.min(x * .5, 76);
      const track = `M13 ${head} H${x - 9} l4 -3 h10 l4 3 H${w-13}`;
      return <g>
        <defs>
          <linearGradient id={id+'-mech-pin'}>
            <stop stopColor={p}/><stop offset=".27" stopColor={s}/><stop offset=".77" stopColor={p}/>
            <stop offset="1" stopColor={s}/>
          </linearGradient>
        </defs>
        <rect x="6.5" y="4" width={w-13} height={h-8} rx={r} fill={fill} stroke={edge} strokeWidth={sw}/>
        <rect x="10" y="8" width={w-20} height={h-16} rx={r*.72} fill={tint} stroke={s} strokeOpacity=".62" strokeWidth={fine}/>
        {pair(<>
          <path d={`M6 ${y-4*n} v${8*n}`} stroke={bg} strokeWidth="3"/>
          {Array.from({length:n},(_,i)=><rect key={i} x="1" y={y-4*n+8*i+2} width="7" height="4" rx=".8"
            fill={local('pin')} opacity={i%4 ? .6 : 1}/>)}
          {Array.from({length:3},(_,i) => <g key={i} transform={`translate(${15+i*5} 0)`}>
            <path d={`M0 ${h-13} l${5+i} ${5+i} H${x-20-i*5}`} stroke={p} strokeOpacity=".55" fill="none" strokeWidth={fine}/>
            <circle cy={h-13} r="1.6" fill={i===0 ? p : s}/>
          </g>)}
        </>)}
        <path d={`M${x-span} 3 h${span*2} l-6 8 H${x-span+6}Z`} fill={bg} stroke={s} strokeWidth={fine}/>
        <path d={`M${x-span+8} 6.5 h${span*2-16}`} stroke={p} strokeWidth="4.5" strokeDasharray="3 3"/>
        <g transform={`translate(${x} ${h-7})`}>
          <rect x="-10" y="-5" width="20" height="10" rx="2" fill={bg} stroke={p} strokeWidth={fine}/>
          <rect x="-7" y="-2.5" width="14" height="5" fill={face}/>
          {spark(0,0,2.2)}
        </g>
        {head > 0 && <>
          <path d={track} fill="none" stroke={p} strokeOpacity=".6" strokeWidth={fine}/>
          <path d={`M13 ${head-3} H${x*.66} M${w-13} ${head-3} H${w-x*.66}`} stroke={s} strokeWidth={fine}/>
          <circle cx={x} cy={head} r="1.6" fill={p}/>
          {flow(track, 3.8)}
        </>}
        {corners(<circle cx="11" cy="8" r="2.2" fill={bg} stroke={p} strokeWidth={fine}/>)}
      </g>;
    }
    case 'mecha-turbo': {
      const wing = Math.min(x*.63, 104);
      const a = k * .92;
      const cut = `M4 3 H${w-a-3} L${w-3} ${a+3} V${h-4} H${a+3} L3 ${h-a-3}Z`;
      const skid = `M4 ${h-a-4} l${a} ${a} H${w-6}`;
      const rail = `M8 ${head} H${w*.52} l5 -4 H${w-8}`;
      return <g>
        <defs>
          <pattern id={id+'-mech-grid'} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="skewX(-30)">
            <path d="M0 0h4v4H0Z M4 4h4v4H4Z" fill={p}/>
          </pattern>
          <linearGradient id={id+'-mech-speed'}>
            <stop stopColor={p}/><stop offset=".64" stopColor={s}/><stop offset="1" stopColor={s} stopOpacity=".1"/>
          </linearGradient>
        </defs>
        {shell(cut)}
        <path d={`M2 2 H${x + 10} l-7 7 H14 L2 23Z`} fill={local('speed')}/>
        <path d={`M${x+16} 2 H${w-a-4} l-5 8 H${x+11}Z`} fill={local('grid')}/>
        <path d={`M${w-a-2} 2 l${a} ${a} v${Math.min(y,62)} l-7 -9 V${a+5}Z`} fill={s}/>
        <path d={`M${w-a-2} 2 l${a} ${a} V${y}`} fill="none" stroke={p} strokeWidth={sw}/>
        <path d={`M${w-9} ${a+4} l7 7 m-7 -1 7 7 m-7 -1 7 7`} fill="none" stroke={bg} strokeWidth="2.3"/>
        {head > 0 && <>
          <path d={`M6 11 H${x} l${-head*.72} ${head-12} H6Z`} fill={local('speed')} opacity=".14"/>
          <path d={rail} stroke={s} strokeWidth={fine} fill="none"/>
          <path d={`M7 ${head-3} H${x-12} l-3 4 H7Z`} fill={local('speed')}/>
          <path d={`M${x-9} ${head+1} l4 -5 m1 5 l4 -5 m1 5 l4 -5`} stroke={p} strokeWidth="2.5"/>
          {flow(rail, 2.6)}
        </>}
        <path d={skid} stroke={s} strokeWidth={sw+1} fill="none"/>
        {flow(skid, 2.8)}
        <path d={`M3 ${h-a-6} l${a+3} ${a+3} h${wing} l-7 -8 H${a+7}Z`} fill={local('speed')}/>
        <path d={`M${w-wing-4} ${h-3} h${wing} v-9 H${w-wing+7}Z`} fill={s}/>
        <path d={`M${w-36} ${h-3} l6 -9 m2 9 6 -9 m2 9 6 -9 m2 9 6 -9`} stroke={p} strokeWidth="4"/>
        {spark(w-5, a+4, 2.5)}
      </g>;
    }
    case 'mecha-armor': {
      const a = k * .77;
      const b = Math.min(x*.58, k+44);
      const wing = Math.min(y*.74, k+34);
      const rail = `M8 ${head-4} H${x*.63} l6 4 H${w-x*.63-6} l6 -4 H${w-8}`;
      const base = Math.min(x*.37, 79);
      return <g>
        {shell(`M${a+3} 3 H${w-a-3} L${w-3} ${a+3} V${h-a-3} L${w-a-3} ${h-3} H${a+3} L3 ${h-a-3} V${a+3}Z`)}
        {head > 0 && <>
          <path d={`M9 ${head-12} H${w-9} v8 H${w-x*.63} l-6 4 H${x*.63+6} l-6 -4 H9Z`} fill={shine} opacity=".16"/>
          <path d={rail} fill="none" stroke={edge} strokeWidth={sw}/>
          {flow(rail, 4)}
          {pair(<path d={`M10 ${head-4} H${x*.63} l6 4 H${x*.39} l-4 -2 H10Z`} fill={s}/>)}
        </>}
        {corners(<>
          <path d={`M1 ${wing} V${a+1} L${a+1} 1 H${b} l-8 8 H${a+5} L9 ${a+5} V${wing-10}Z`} fill={face}/>
          <path d={`M1 ${a+1} L${a+1} 1 H${b} L${a+4} 5 L5 ${a+4}Z`} fill={p} opacity=".84"/>
          <path d={`M5 ${a+4} V${wing-8} l4 -4 V${a+5}Z`} fill={bg} opacity=".69"/>
          <path d={`M11 ${a+8} v-2 L${a+6} 11 H${b-9}`} fill="none" stroke={p} strokeWidth={fine}/>
          <path d={`M${b-20} 8 l5 -6 m0 6 5 -6 m0 6 5 -6`} stroke={bg} opacity=".72" strokeWidth="2.3"/>
        </>)}
        {pair(<>
          <path d={`M3 ${wing} V${h-wing}`} stroke={s} strokeWidth={sw}/>
          <path d={`M6 ${y-10} v20`} stroke={p} strokeWidth="3.4" strokeDasharray="3 2"/>
          <path d={`M${x-base} ${h-3} l8 -8 H${x} v8Z`} fill={s} opacity=".56"/>
          <path d={`M${x-base} ${h-3} l8 -8 H${x}`} fill="none" stroke={p} strokeWidth={fine}/>
          <g transform={`translate(${x} ${h-7})`}>
            {Array.from({length:Math.max(1,Math.floor((base-17)/6))},(_,i)=>
              <path key={i} d={`M${-12-i*6} -3 l3 3 -3 3`} fill="none" stroke={p} strokeWidth="1.7"/>)}
          </g>
        </>)}
        <path d={`M${b} 4 H${w-b}`} stroke={shine} strokeWidth={sw+1}/>
        <path d={`M${x-9} ${h-12} h18 l-9 11Z`} fill={bg} stroke={p} strokeWidth={fine}/>
        <path d={`M${x-4} ${h-10} h8 l-4 5Z`} fill={face}/>
        {spark(x, h-9, 2.6)}
      </g>;
    }
    default: return null;
  }
}
