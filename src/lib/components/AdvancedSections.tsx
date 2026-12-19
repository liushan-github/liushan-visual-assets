import { useId, type CSSProperties, type ReactNode } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import type { DecorationConfig } from '../types';
import { dur, getGlowFilter, hexToRgba } from '../utils/color';
import { SHOWCASE_SECTIONS, drawShowcaseSection, isShowcaseSection } from './ShowcaseSections';
import { NEON_SECTIONS, drawNeonSection, isNeonSection } from './NeonSections';
import { drawSceneSection, SCENE_SECTIONS } from './SceneSections';

export const ADVANCED_SECTIONS = [
  ...SHOWCASE_SECTIONS,
  ...NEON_SECTIONS,
  ...SCENE_SECTIONS,
  {
    variant: 'section-prism', name: '锋棱折带', tags: ['棱镜', '折翼', '玻璃'],
    description: '多层折面叠出晶蓝尖角，细光沿折带下缘划过，适合分区概览。',
    config: { text: '城市运行态势', subtext: 'CITY OVERVIEW', primaryColor: '#56F1FF', secondaryColor: '#3466FF', count: 11 },
  },
  {
    variant: 'section-turbine', name: '涡轮仪表', tags: ['刻度', '风机', '工业'],
    description: '环形刻度包围转动的叶轮，低位折线连接右侧指示条。',
    config: { text: '动力机组监测', subtext: 'POWER UNITS', primaryColor: '#FFD180', secondaryColor: '#F7752B', count: 18 },
  },
  {
    variant: 'section-wave', name: '声纹脉谱', tags: ['声波', '波形', '信号'],
    description: '左侧声纹随节拍起落，右侧三道波形交叠，适合实时信号分析。',
    config: { text: '实时信号分析', subtext: 'LIVE SIGNAL', primaryColor: '#52F9CD', secondaryColor: '#2780FF', count: 19 },
  },
  {
    variant: 'section-nova', name: '星核双翼', tags: ['居中', '星芒', '双翼'],
    description: '标题居中，两翼的细光向内汇聚，在双层星芒处形成亮点。',
    config: { text: '全域感知', subtext: 'GLOBAL INSIGHTS', primaryColor: '#AFE5FF', secondaryColor: '#8F60FC', count: 9 },
  },
  {
    variant: 'section-reactor', name: '悬浮晶体', tags: ['立方体', '立体', '晶格'],
    description: '发光晶体悬在两层等距投影台面上，右侧晶格由实转虚。',
    config: { text: '算力资源分布', subtext: 'COMPUTING RESOURCES', primaryColor: '#6EDCFF', secondaryColor: '#9168FF', count: 12 },
  },
  {
    variant: 'section-chevron', name: '竞速箭阵', tags: ['速度', '交通', '箭头'],
    description: '穿插的箭头与右侧加速线沿同一方向运动，适合交通流量与吞吐量。',
    config: { text: '交通流量排行', subtext: 'TRAFFIC RANKING', primaryColor: '#FC9E74', secondaryColor: '#E93365', count: 8 },
  },
  {
    variant: 'section-orbit', name: '环行星网', tags: ['星球', '经纬线', '航天'],
    description: '倾斜的卫星轨道前后穿过经纬网球，光点落在外侧弧线。',
    config: { text: '卫星链路状态', subtext: 'SATELLITE LINKS', primaryColor: '#7EC7FF', secondaryColor: '#425CFF', count: 14 },
  },
  {
    variant: 'section-cascade', name: '聚流光纤', tags: ['右对齐', '光纤', '数据流'],
    description: '多束曲线从左侧交汇成单一光束，右对齐文案适合大屏右翼。',
    config: { text: '数据接入统计', subtext: 'DATA INGESTION', primaryColor: '#64FFC2', secondaryColor: '#22A0CE', count: 10 },
  },
  {
    variant: 'section-pipeline', name: '储能导管', tags: ['能量管', '电池', '分段'],
    description: '分段能量槽连接两侧端子，左边的闪电符号标识能源类指标。',
    config: { text: '储能调度', subtext: 'ENERGY DISPATCH', primaryColor: '#C3FF7E', secondaryColor: '#1CD8AB', count: 22 },
  },
  {
    variant: 'section-sonar', name: '深海声呐', tags: ['雷达', '声呐', '扫描'],
    description: '扇形扫光掠过同心波纹和定位点，远端弧线呼应回声。',
    config: { text: '海域目标追踪', subtext: 'MARINE TRACKING', primaryColor: '#46EDEF', secondaryColor: '#168AB9', count: 10 },
  },
  {
    variant: 'section-matrix', name: '像素光栅', tags: ['点阵', '像素', '方格'],
    description: '左侧发光方块组成悬浮菱形，右侧像素矩阵形成明暗相间的波峰。',
    config: { text: '网络负载', subtext: 'NETWORK LOAD', primaryColor: '#CD9EFF', secondaryColor: '#6F65FF', count: 16 },
  },
  {
    variant: 'section-circuit', name: '芯片总线', tags: ['电路', '引脚', '主板'],
    description: '四路电路从芯片引脚连至接点，沿细铜线传递的高光适合设备状态栏。',
    config: { text: '边缘设备在线率', subtext: 'EDGE DEVICES', primaryColor: '#6BD2FF', secondaryColor: '#2088E0', count: 12 },
  },
  {
    variant: 'section-horizon', name: '日晕峰线', tags: ['居中', '山峦', '日出'],
    description: '半轮日晕点亮两侧山脊与水面，标题留在中央暗部。',
    config: { text: '环境质量', subtext: 'ENVIRONMENT', primaryColor: '#FFCE85', secondaryColor: '#DA5F84', count: 12 },
  },
  {
    variant: 'section-slices', name: '切片阵列', tags: ['分片', '仪表', '条带'],
    description: '叠起的透明切片与斜向分仓组成一条光带，适合工序和产能数据。',
    config: { text: '生产线效率', subtext: 'LINE EFFICIENCY', primaryColor: '#A9D7FF', secondaryColor: '#467CFF', count: 13 },
  },
  {
    variant: 'section-compass', name: '航向标尺', tags: ['居中', '导航', '标尺'],
    description: '成对航向针从标尺中穿出，中央游标与双行标题共用中轴。',
    config: { text: '航线调度', subtext: 'NAVIGATION', primaryColor: '#61FFE1', secondaryColor: '#398AD8', count: 21 },
  },
  {
    variant: 'section-ribbon', name: '悬折旗帜', tags: ['右对齐', '旗帜', '飘带'],
    description: '右端金属扣压住反折的渐变旗面，左端以双层燕尾收束。',
    config: { text: '重点项目进展', subtext: 'KEY PROJECTS', primaryColor: '#FFA9C9', secondaryColor: '#B04CE1', count: 10 },
  },
] as const;

type SectionVariant = (typeof ADVANCED_SECTIONS)[number]['variant'];
type Props = {
  variant: SectionVariant;
  config: DecorationConfig;
  children?: ReactNode;
  className?: string;
};

type Layout = {
  left: number;
  right: number;
  align?: 'left' | 'center' | 'right';
  mid?: number;
  art: ReactNode;
};

const repeat = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

// All measurements are local to a 56-unit strip. The end pieces stay circular or
// square while the intermediate glass, rails and text space stretch independently.
function drawSection(variant: SectionVariant, w: number, cfg: DecorationConfig, id: string): Layout {
  const { primaryColor: p, secondaryColor: s, animated, reverse, animationSpeed, glowIntensity, strokeWidth: pen } = cfg;
  const n = Math.max(6, Math.min(24, Math.round(cfg.count)));
  const strength = Math.min(1, Math.max(0, glowIntensity / 100));
  const hair = pen * .52;
  const mid = w / 2;
  const glass = `url(#${id}-glass)`;
  const face = `url(#${id}-facet)`;
  const wire = `url(#${id}-wire)`;
  const light = `url(#${id}-light)`;
  const spark = `url(#${id}-spark)`;
  const glow = getGlowFilter(p, glowIntensity * .82);
  const pulse = (index = 0, period = 2.5): CSSProperties | undefined => animated ? {
    animation: `dv-pulse-soft ${dur(period, animationSpeed)} ease-in-out infinite`,
    animationDelay: `-${dur(.2 + (reverse ? index % n : n - index % n) * .09, animationSpeed)}`,
  } : undefined;
  const spin = (x: number, y: number, seconds: number): CSSProperties | undefined => animated ? {
    transformOrigin: `${x}px ${y}px`,
    animation: `${reverse ? 'dv-spin-ccw' : 'dv-spin-cw'} ${dur(seconds, animationSpeed)} linear infinite`,
  } : undefined;
  const travel = (path: string, seconds = 4, length = 65) => animated && (
    <path d={path} pathLength="1000" fill="none" stroke={p} strokeLinecap="round" strokeWidth={pen}
      strokeDasharray={`${length} ${1000 - length}`} style={{
        animation: `${reverse ? 'dv-dash-flow-reverse' : 'dv-dash-flow'} ${dur(seconds, animationSpeed)} linear infinite`,
        filter: glow,
      }} />
  );
  const flare = (x: number, y: number, rx: number, ry: number) => (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx={rx} ry={ry} fill={spark} opacity={strength} />
      <ellipse rx={rx * .76} ry={Math.min(1.4, ry * .2)} fill={spark} opacity={.28 + .72 * strength} />
      <circle r={1.15} fill="white" opacity=".9" />
    </g>
  );
  const pair = (children: ReactNode) => <>{children}<g transform={`translate(${w} 0) scale(-1 1)`}>{children}</g></>;
  const endX = Math.min(110, w * .25);

  switch (variant) {
    case 'section-prism': {
      const cut = w * .69;
      const d = `M6 49 H${cut} l12 -8 H${w - 4}`;
      return { left: 52, right: 20, mid: 27, art: <>
        <path d={`M21 6 H${cut + 16} l15 8 H${w} L${w - 22} 41 H${cut + 12} l-12 8 H7 Z`} fill={glass}/>
        <path d={`M14 44 H${cut - 9} l13 -7 H${w - 18} l-4 4 H${cut + 12} l-12 8 H6 Z`} fill={face} opacity=".32"/>
        <path d={`M23 6 H${cut + 16} l15 8 H${w}`} stroke={wire} strokeWidth={hair} fill="none"/>
        <path d={d} stroke={wire} strokeWidth={pen} fill="none" />
        <path fill={s} d="M6 49 2 17 17 3 32 4 19 24Z" opacity=".66"/>
        <path fill={face} d="M2 14 23 15 6 49Z"/>
        <path fill={face} d="M2 14 17 3 46 3 23 15Z"/>
        <path fill={s} opacity=".77" d="M23 15 46 3 21 44 6 49Z"/>
        <path fill={p} d="M23 15 45 4 30 16 6 49Z"/>
        <path fill={p} opacity=".55" d="M30 43 44 16 49 16 39 36Z"/>
        <path d="M2 14 23 15 6 49" stroke="#F1FEFF" strokeWidth={hair} fill="none"/>
        {repeat(n, i => <path key={i} d={`M${w - 9 - (i * endX / n)} 45 l-5 6`}
          stroke={p} strokeWidth={hair} opacity={.84 - .64 * i / n}/>)}
        {travel(d)}
        {flare(23, 15, 23, 7)}
      </> };
    }
    case 'section-turbine': {
      const d = `M10 44 A24 24 0 0 0 44 45 H${w - 25} l9 -8 H${w - 3}`;
      const bars = Math.min(n, Math.floor(endX / 4));
      return { left: 59, right: 20, mid: 25, art: <>
        <path d={`M27 10 H${w} V37 H${w - 16} l-9 8 H25 Z`} fill={glass}/>
        <path d={d} stroke={wire} strokeWidth={pen} fill="none" />
        <path d={`M60 50 H${w * .39} l4 -5`} stroke={p} strokeWidth={hair} fill="none" opacity=".42"/>
        <circle cx="27" cy="27" r="24" fill="#071221" stroke={s} strokeOpacity=".5" strokeWidth={hair}/>
        {repeat(n * 2, i => <path key={i} transform={`rotate(${i * 180 / n} 27 27)`}
          d={i % 4 ? 'M27 5v2.5' : 'M27 4v5'} stroke={p} strokeWidth={hair} opacity={i % 4 ? .55 : 1}/>)}
        <circle cx="27" cy="27" r="17" fill={light} fillOpacity=".36" stroke={p} strokeWidth={pen} strokeDasharray="35 5 12 4 8 45" transform="rotate(-153 27 27)"/>
        <g style={spin(27, 27, 12)}>
          {repeat(7, i => <path key={i} transform={`rotate(${i * 360 / 7} 27 27)`} d="M28 22 Q23 17 26 13 Q33 13 36 18 Q29 17 30 23Z" fill={face}/>)}
        </g>
        <circle cx="27" cy="27" r="3.5" fill={p} style={{filter: glow}}/>
        <circle cx="27" cy="27" r="1.6" fill="#fff"/>
        {repeat(bars, i => <path key={i} d={`M${w - 26 - i * 4} 49h2v3h-2Z`} fill={p}
          opacity={1 - i * .7 / bars} style={pulse(i)}/>)}
        {travel(d, 5)}
      </> };
    }
    case 'section-wave': {
      const start = w - endX - 3;
      const beat = `M1 48 H${start - 12} l6 -6 h8 l6 6 H${w}`;
      const wave = 'M0 26 C8 26 13 5 22 18 S33 46 44 20 S58 8 65 26 S74 42 82 24 S93 25 100 26';
      return { left: 44, right: endX + 10, mid: 25, art: <>
        <path d={`M0 8H${w}V48H0Z`} fill={glass} opacity=".62"/>
        <path d={beat} stroke={wire} strokeWidth={hair} fill="none" />
        <g transform={`translate(${start} 0) scale(${endX / 100} 1)`}>
          {repeat(n, i => <path key={i} d={`M${i * (100 / n)} 9v32`} stroke={s} strokeWidth={hair} opacity=".3" strokeDasharray="1 4"/>)}
          <path d="M0 26 H100" fill="none" stroke={p} strokeWidth=".7" opacity=".42"/>
          <path d={wave + ' V26 H0Z'} fill={face} opacity=".28"/>
          <path d={wave} transform="translate(0 46) scale(1 -.77)" fill="none" stroke={s} strokeWidth={pen}/>
          <path d={wave} fill="none" stroke={p} strokeWidth={pen} style={{filter: glow}}/>
          {travel(wave, 3.5, 40)}
        </g>
        {[6,13,24,15,31,19,7].map((height, i) => (
          <rect key={i} x={6+i*4.5} y={26-height/2} height={height} width="2.6" rx="1.3" fill={i===4 ? 'white' : p}
            style={animated ? { transformOrigin: 'center', transformBox: 'fill-box',
              animation: `dv-eq-bar ${dur(1.1, animationSpeed)} ease-in-out infinite`,
              animationDelay: `-${dur(.12*(reverse ? 7-i : i+1), animationSpeed)}` } : undefined}/>
        ))}
        {flare(start + endX * .65, 26, 15, 8)}
      </> };
    }
    case 'section-nova': {
      const x = Math.min(w * .19, Math.max(32, mid - 100));
      return { left: x + 11, right: x + 11, align: 'center', mid: 25, art: <>
        <ellipse cx={mid} cy="28" rx={mid} ry="28" fill={light} opacity=".68"/>
        {pair(<>
          <path d={`M0 11 L${x-5} 20 L${x} 27 H${x-12}Z`} fill={face}/>
          <path d={`M0 18 L${x-13} 29 H${x} L${x-11} 35 Z`} fill={s} fillOpacity=".5"/>
          <path d={`M0 37 L${x} 30 L${x-7} 36Z`} fill={wire}/>
          <path d={`M1 41 L${x-12} 38 L${x+2} 46 H${mid-5}`} stroke={wire} strokeWidth={hair} fill="none"/>
          <path d={`M${x+7} 7 H${mid-19} L${mid-8} 3 H${mid}`} stroke={s} strokeWidth={hair} strokeOpacity=".55" fill="none"/>
          <g transform={`translate(${x} 28)`}>
            <path d="M0-13 Q1-3 4-2 L12 0 4 2 Q1 3 0 13 Q-1 3-4 2 L-12 0-4-2 Q-1-3 0-13Z" fill={p} style={{filter: glow}}/>
            <path d="M0-6 2 0 0 6-2 0Z" fill="white"/>
            {flare(0,0,25,10)}
          </g>
          {repeat(n, i => <circle key={i} cx={x+7 + (mid-x-17) * i / n} cy={49} r=".65" fill={p} style={pulse(i,3)}/>)}
        </>)}
        <path d={`M${mid} 42 l8 5-8 6-8-6Z`} fill={face} stroke={p} strokeWidth={hair}/>
        {flare(mid,47,48,8)}
      </> };
    }
    case 'section-reactor': {
      const edge = `M29 49 H${w*.54} l8 -5 H${w-4}`;
      const r = Math.min(w < 228 ? 3 : 7, Math.ceil(n/3));
      return { left: 61, right: 8 + 8*r, mid: 26, art: <>
        <path d={`M28 8 H${w-30} L${w} 44 H${w*.54+8} l-8 5 H28Z`} fill={glass} fillOpacity=".74" />
        <path d={edge} stroke={wire} fill="none" strokeWidth={pen}/>
        {travel(edge, 4.5)}
        <ellipse cx="27" cy="26" rx="27" ry="26" fill={light}/>
        <g fill={s} stroke={p} strokeWidth={hair}>
          <path d="M4 40 27 29 50 40 27 52Z" strokeOpacity=".52" fillOpacity=".21"/>
          <path d="M4 36 27 25 50 36 27 48Z" strokeOpacity=".9" fillOpacity=".47"/>
          <path d="M10 36 27 28 44 36 27 44Z" fill={spark} fillOpacity=".52"/>
        </g>
        <path d="M14 22V35 M27 27V42 M40 22V35" stroke={p} strokeDasharray="1 2" fill="none" opacity=".64"/>
        <g stroke={p} strokeWidth={hair} strokeLinejoin="round">
          <path fill={face} d="M12 11 27 4 42 11 27 19Z"/>
          <path fill={s} fillOpacity=".64" d="M12 11 27 19 27 36 12 28Z"/>
          <path fill={p} fillOpacity=".26" d="M42 11 27 19 27 36 42 28Z"/>
          <path d="M12 28 27 21 42 28 M27 4V21" strokeOpacity=".56" fill="none"/>
          <path d="M19 19 27 15 35 19 27 24 Z M27 31 19 27V19L27 24 35 19V27Z" fill={p} fillOpacity=".67" style={pulse()}/>
        </g>
        <path d="M12 11 27 19 42 11M27 19V36" stroke="#fff" strokeWidth={hair} fill="none"/>
        {flare(27, 19, 17, 9)}
        {repeat(r, i => <g key={i} transform={`translate(${w-8-i*8} 29)`} fill={p} opacity={1-.76*i/r}>
          <path d="M0-5 5-2 0 1-5-2Z"/>
          <path d="M-5 0 0 3 5 0 V4L0 7-5 4Z" opacity=".5" />
          {i%2===0 && <path d="M0-14 5-11 0-8-5-11Z" style={pulse(i)}/>}
        </g>)}
      </> };
    }
    case 'section-chevron': {
      const tail = Math.min(84, w * .24);
      const d = `M6 45 H${w-tail-14} l10 -6 H${w-4}`;
      return { left: 56, right: tail + 6, mid: 26, art: <>
        <path d={`M4 8 H${w - tail + 27} l-22 32 H${w-tail-4} l-10 5 H4 L20 26Z`} fill={glass}/>
        <path d={`M4 4 H${w*.34} l7 3 H14Z`} fill={wire}/>
        <path d={d} stroke={wire} fill="none" strokeWidth={pen} />
        <path d={`M1 52 L20 49 H${w*.36} l-12 3Z`} fill={s} opacity=".65" />
        {[0,1,2].map(i => <g key={i} transform={`translate(${i*13} 0)`} opacity={.52+i*.24}>
          <path d="M0 7H10L25 26H15Z" fill={face}/>
          <path d="M0 45H10L25 26H15Z" fill={i===2 ? p : s}/>
          <path d="M10 7 25 26 10 45" stroke={i===2 ? 'white' : p} strokeWidth={hair} fill="none"/>
        </g>)}
        {repeat(n, i => {
          const y = 10 + (26*i/(n-1));
          return <path key={i} d={`M${w-tail+28-y*.69} ${y} H${w-4-(i*17%25)}`} stroke={i%3===0 ? p : s}
            strokeWidth={i%3===0 ? hair*1.6 : hair*.6} style={pulse(i,1.9)}/>;
        })}
        {travel(d, 2.8, 94)}
        {flare(50,26,21,7)}
      </> };
    }
    case 'section-orbit': {
      const orbit = 'M4 39 C-2 26 51 1 55 12 C60 24 8 51 4 39Z';
      const line = `M47 41 Q${w*.37} 59 ${w-4} 39`;
      return { left: 63, right: 15, mid: 24, art: <>
        <path d={`M27 4 Q${mid} 16 ${w} 4 V39 Q${mid} 56 27 42Z`} fill={glass} fillOpacity=".7"/>
        <path d={line} stroke={wire} strokeWidth={hair} fill="none"/>
        <path d={`M77 49 Q${mid} 59 ${w - 26} 46`} stroke={s} strokeWidth={hair} fill="none" strokeOpacity=".55"/>
        {repeat(n, i => <circle key={i} cx={62+(w-69)*i/n} cy={41+i*11%10} fill={p} r={i%4===0 ? 1.2 : .65} style={pulse(i,3)}/>)}
        <path d={orbit} stroke={s} strokeWidth={pen} fill="none"/>
        <g transform="rotate(23 29 26)">
          <circle cx="29" cy="26" r="18" fill="#061733"/>
          <circle cx="29" cy="26" r="18" fill={light} stroke={p} strokeWidth={pen}/>
          <ellipse cx="29" cy="26" rx="9.7" ry="18" fill="none" stroke={p} opacity=".75" strokeWidth={hair}/>
          <path d="M29 8 V44 M11 26H47 M14 16 Q29 23 44 16 M14 36 Q29 29 44 36"
            fill="none" stroke={p} strokeWidth={hair} opacity=".75"/>
          <path d="M11 26 A18 18 0 0 1 29 8 Q19 13 11 26" fill="white"/>
        </g>
        <path d="M55 12C60 24 8 51 4 39" stroke={p} strokeWidth={pen} fill="none" style={{filter:glow}}/>
        {travel(line, 7)}
        <circle cx="48" cy="24" r="2.7" fill={p}/>
        {flare(48,24,11,11)}
      </> };
    }
    case 'section-cascade': {
      const tip = Math.min(w*.33,160);
      return { left:tip+7, right:38, align:'right', art:<>
        <g transform={`translate(${w} 0) scale(-1 1)`}><path d={`M4 6 H${w-12}V50H4Z`} fill={glass}/></g>
        {repeat(n, i => {
          const t=i/(n-1);
          const path=`M0 ${2+52*t} C${tip*.35} ${3+49*t} ${tip*.39} ${43-31*t} ${tip} 28`;
          return <path key={i} d={path} fill="none" stroke={i%4===0 ? p : s} opacity={.22+.58*Math.sin(Math.PI*t)}
            strokeWidth={i%4===0 ? hair*1.4 : hair}/>;
        })}
        {travel(`M0 5 C${tip*.35} 5 ${tip*.39} 43 ${tip} 28`, 3, 121)}
        {travel(`M0 54 C${tip*.35} 54 ${tip*.39} 12 ${tip} 28`, 4, 94)}
        {flare(tip,28,23,9)}
        <path d={`M${tip} 11 H${w-37} l9 -5 H${w-3} M${tip} 45 H${w-37} l9 5 H${w-3}`} fill="none" stroke={wire} strokeWidth={hair}/>
        <g transform={`translate(${w} 0)`}>
          <path d="M-2 6H-19L-29 28-19 50H-2L-11 28Z" fill={face}/>
          <path d="M-19 6L-11 28-19 50-29 28Z" fill={s}/>
          <path d="M-21 19 -14 28-21 37-25 28Z" fill={p} style={{filter:glow}}/>
          <path d="M-2 13 -8 28-2 43" stroke={p} strokeWidth={pen} fill="none"/>
        </g>
      </> };
    }
    case 'section-pipeline': {
      const len = w - 72;
      const step = len / n;
      return { left:55, right:19, mid:22, art:<>
        <path d={`M20 7 H${w-9} V40 H20Z`} fill={glass} opacity=".73"/>
        <rect x="21" y="41" width={w-26} height="11" rx="5.5" fill={s} fillOpacity=".14" stroke={p} strokeWidth={hair} strokeOpacity=".66"/>
        <path d={`M38 47 H${w-10}`} stroke={wire} strokeWidth={hair} fill="none"/>
        {repeat(n, i => <rect key={i} x={50+i*step} y="44" width={step*.75} rx=".9" height="5" fill={p} style={pulse(i, 2.6)}/>)}
        <path d={`M${w-19} 41 v11 M${w-16} 41 v11 M${w-12} 41 v11`} stroke={p} strokeWidth={pen} fill="none"/>
        <path d="M4 15 24 3 44 15V38L24 51 4 38Z" fill="#061A24" stroke={s} strokeWidth={pen}/>
        <path d="M8 17 24 7 40 17V36L24 46 8 36Z" fill={light} stroke={p} strokeWidth={hair}/>
        <path d="M26 12 14 29H23L20 40 34 23H25L29 12Z" fill={p} style={{filter:glow}}/>
        <path d="M4 27V15L16 8 M44 27V38L32 46" fill="none" stroke={p} strokeWidth={pen*1.5}/>
        {flare(46,46,22,8)}
      </> };
    }
    case 'section-sonar': {
      const ticks = Math.min(n, Math.floor(endX/4));
      return { left:58, right:14, mid:26, art:<>
        <path d={`M26 8 H${w} V45 H26Z`} fill={glass} opacity=".66"/>
        <path d={`M25 49H${w-9}L${w-2} 42`} fill="none" stroke={wire} strokeWidth={hair}/>
        <g stroke={p} fill="none" strokeWidth={hair}>
          <circle cx="27" cy="28" r="23" fill="#051C29" strokeOpacity=".48"/>
          <circle cx="27" cy="28" r="19" fill={light} strokeOpacity=".54" />
          <circle cx="27" cy="28" r="12" strokeOpacity=".5"/>
          <circle cx="27" cy="28" r="6" strokeDasharray="2 2" strokeOpacity=".75"/>
          <path d="M27 2V54 M1 28 H53" strokeOpacity=".5"/>
        </g>
        <g style={spin(27,28,5)}>
          {repeat(14, i => <path key={i} d="M27 28V7A21 21 0 0 1 29 7.1Z" transform={`rotate(${i*5-62} 27 28)`} fill={p} opacity={.04+i*.035}/>)}
          <path d="M27 28L30 6" stroke={p} strokeWidth={pen} style={{filter:glow}}/>
          <circle cx="27" cy="28" r="22.5" stroke={p} strokeWidth={pen} strokeDasharray="12 35" fill="none"/>
        </g>
        {[[15,32],[34,16],[37,36]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r="1.85" fill="#fff" style={pulse(i*4)}/>)}
        {repeat(ticks, i => <path key={i} d={`M${w-18-i*4} 49 v${i%4===0 ? -6 : -3}`} stroke={p} strokeWidth={hair} opacity={1-i*.74/ticks}/>)}
        {flare(w-8,48,19,7)}
      </> };
    }
    case 'section-matrix': {
      const columns = Math.min(n,Math.floor(endX/4));
      const gap = endX/columns;
      return { left:55, right:endX+10, art:<>
        <path d={`M19 8 H${w} V48 H19Z`} fill={glass}/>
        <path d={`M32 5H${mid} M32 51H${mid}`} stroke={wire} strokeWidth={hair} fill="none"/>
        <g transform="translate(26 28) rotate(-45)">
          {repeat(4, i => <g key={i}>
            {repeat(4,j => <rect key={j} x={i*8-15.5} y={j*8-15.5} width="7" height="7" rx="1.1"
              fill={i===2 && j===1 ? '#fff' : i+j<3 ? s : p}
              opacity={.35+(i+j)*.1} style={pulse(i+j,2)}/>)}
          </g>)}
          <path d="M-20 -9V-20H-9 M9 20H20V9" stroke={p} strokeWidth={pen} fill="none"/>
        </g>
        {repeat(columns, i => <g key={i} transform={`translate(${w-endX+i*gap} 0)`}>
          {repeat(6,j => <rect key={j} width={gap*.66} height="3.7" x="0" y={40-j*5.5}
            fill={j < 2.5+2.1*Math.cos(i*.74) ? p : s} opacity={j < 2.5+2.1*Math.cos(i*.74) ? .96 : .22}
            style={j < 2.5+2.1*Math.cos(i*.74) ? pulse(i,3) : undefined}/>)}
        </g>)}
      </> };
    }
    case 'section-circuit': {
      const d = `M26 11 l9 -7 H${w*.48} l5 5 H${w-19} l12 12`;
      const end = `M26 45 l9 7 H${w*.48} l5 -5 H${w-19} l12 -12`;
      const pins = Math.min(n,Math.floor(endX/5));
      return { left:58,right:29,art:<>
        <path d={d+` V35 l-12 12 H${w*.48+5} l-5 5 H35 l-9 -7 Z`} fill={glass} fillOpacity=".61"/>
        <path d={d+' '+end} fill="none" stroke={wire} strokeWidth={hair}/>
        <g transform="translate(26 28)">
          {[0,90,180,270].map(a => <g key={a} transform={`rotate(${a})`} stroke={p} strokeWidth={hair}>
            <path d="M-9 -13v-6 M-3 -13v-6 M3 -13v-6 M9 -13v-6" opacity=".82"/>
            <path d="M-9 -19v-2 M-3 -19v-2 M3 -19v-2 M9 -19v-2" strokeWidth={pen*1.6}/>
          </g>)}
          <rect x="-14" y="-14" width="28" height="28" rx="3" fill="#071C32" stroke={p} strokeWidth={pen}/>
          <path d="M-9-9H9V4L4 9H-9Z" fill={face}/>
          <path d="M-5-5H5V5H-5Z" fill="#071B31" fillOpacity=".55"/>
          <rect x="-2" y="-2" width="4" height="4" fill="white" style={{filter:glow}}/>
        </g>
        <path d={`M${w-31} 19h6l6 6h11 M${w-31} 37h6l6 -6h11`} stroke={s} strokeWidth={hair} fill="none"/>
        {[21,35].map(y => <circle key={y} cx={w-7} cy={y} r="2.1" stroke={p} strokeWidth={hair} fill={s}/>)}
        {repeat(pins,i => <path key={i} d={`M${w-22-i*5} 47v4`} stroke={p} strokeOpacity=".62" strokeWidth={pen}/>)}
        {travel(d)}{travel(end,5)}
      </> };
    }
    case 'section-horizon': {
      const depth = Math.min(w*.21,132);
      const line = `M0 41 H${depth} l8 5 H${w-depth-8} l8 -5 H${w}`;
      return { left:depth+4, right:depth+4, align:'center',mid:25, art:<>
        <ellipse cx={mid} cy="32" rx={mid} ry="22" fill={light} opacity=".55"/>
        {pair(<>
          <g transform={`scale(${depth/100} 1)`}>
            <path d="M0 41V18L17 27 29 20 66 38 77 34 100 41Z" fill={s} opacity=".34"/>
            <path d="M0 41V29L16 33 39 29 61 39 73 37 100 41Z" fill={face} opacity=".78"/>
            <path d="M0 25L16 33 39 29 61 39 73 37 100 41" stroke={p} strokeWidth={hair} fill="none"/>
            <path d="M0 43L27 48 53 43 68 45 86 43" fill={s} opacity=".43"/>
          </g>
          {repeat(n,i => <circle key={i} cx={depth*(i+.5)/n} cy={10+i*17%21}
            fill={p} r={i%7 ? .57 : 1.15} style={pulse(i,4)}/>)}
        </>)}
        <g transform={`translate(${depth*.51} 23)`}>
          <path d="M-14 10A17 17 0 0 1 14 10" stroke={s} strokeWidth={hair} strokeOpacity=".7" fill="none"/>
          <circle r="9" fill={face}/>
          <path d="M-11 4H11M-9 7H9" stroke="#132642" strokeWidth=".9"/>
          {flare(0,0,28,17)}
        </g>
        <path d={line} stroke={wire} strokeWidth={pen} fill="none"/>
        {travel(line,8)}
        {flare(mid,46,54,8)}
      </> };
    }
    case 'section-slices': {
      const span = Math.min(w*.22,115);
      const qty = Math.min(n, Math.floor(span/5));
      return { left:53, right:span+14, art:<>
        <path d={`M8 11 H${w-4} L${w-19} 46 H1Z`} fill={glass}/>
        <path d={`M42 6 H${w-span-5} l9 5 M13 46 H${w-span-25} l12 5 H${w-8}`} fill="none" stroke={wire} strokeWidth={hair}/>
        <path d="M1 41 13 13 H25L13 41Z" fill={p} opacity=".27"/>
        <path d="M7 45 24 7 H35L19 45Z" fill={s}/>
        <path d="M15 51 35 4 H48L28 51Z" fill={face} stroke={p} strokeWidth={hair}/>
        <path d="M35 5 15 51" stroke="white" strokeWidth={pen}/>
        {repeat(qty, i => <g key={i} transform={`translate(${w-span-4+i*span/qty} 0) skewX(-21)`}>
          <rect x="0" y="15" width={span/qty*.67} height="27" fill={i%3 ? s : p} fillOpacity=".45"/>
          <rect x="0" y={23 + 7*Math.cos(i*.65)} width={span/qty*.67} height={19-7*Math.cos(i*.65)}
            fill={p} style={pulse(i, 2.8)}/>
        </g>)}
        {flare(29,20,21,7)}
      </> };
    }
    case 'section-compass': {
      const side = Math.min(w*.2,120);
      const qty = Math.min(n,Math.floor(side/3.5));
      return { left:side+6, right:side+6, align:'center', art:<>
        {pair(<>
          <path d={`M0 13 H${side-17} l13 -6 H${mid-7} M0 43 H${side-17} l13 6 H${mid-7}`} fill="none" stroke={wire} strokeWidth={hair}/>
          <path d={`M0 16H${side-10} L${side} 28 L${side-10} 40 H0Z`} fill={glass}/>
          {repeat(qty, i => <path key={i} d={`M${i*(side-15)/qty+1} 13v${i%5 ? 4 : 8} M${i*(side-15)/qty+1} 43v${i%5 ? -4 : -8}`}
            stroke={p} strokeWidth={hair} opacity={i%5 ? .4 : .86}/>)}
          <path d={`M0 28H${side-15}`} fill="none" stroke={wire} strokeWidth={pen}/>
          <g transform={`translate(${side} 28)`}>
            <path d="M-21-10L0 0-21 10-16 0Z" fill={face}/>
            <path d="M-16 0H0L-21 10Z" fill={s}/>
            <path d="M-18-6L-5 0H-14Z" fill="#fff"/>
          </g>
          {travel(`M0 28 H${side-15}`,3,145)}
        </>)}
        <path d={`M${mid-7} 4h14l-7 6Z M${mid-7} 52h14l-7-6Z`} fill={p} style={{filter: glow}}/>
      </> };
    }
    case 'section-ribbon': {
      const len = Math.min(w*.25,104);
      const hem = `M${len} 9 H${w-8} L${w-15} 46 H${len-7}`;
      return { left:len+6, right:44, mid:27, align:'right', art:<>
        <path d={`M2 17 H${len+33} L${len+16} 51 H2L19 34Z`} fill={face} opacity=".64"/>
        <path d={`M${len-7} 46L${len+16} 51  ${len+25} 32Z`} fill={s} />
        <path d={hem+'Z'} fill="#0A1732"/>
        <g transform={`translate(${w} 0) scale(-1 1)`}>
          <path d={`M8 9 H${w-len} L${w-len+7} 46 H15Z`} fill={glass}/>
        </g>
        <path d={hem} fill="none" stroke={wire} strokeWidth={pen}/>
        {travel(hem,7)}
        <g transform={`translate(${w} 0)`}>
          <path d="M-6 5H-23L-34 49H-16Z" fill={face} stroke={p} strokeWidth={hair}/>
          <path d="M-6 5L-1 11-9 46-16 49Z" fill={s}/>
          <path d="M-6 5L-16 49" stroke="#fff" strokeWidth={hair}/>
          <path d="M-22 13H-15L-21 39H-28Z" fill="#071B2E" opacity=".7"/>
        </g>
        {repeat(n,i => <path key={i} d={`M${len+20+i*(w-len-59)/n} 49v2`} stroke={p} opacity={.18+i*.65/n} strokeWidth={hair}/>)}
        {flare(w-14,40,19,8)}
      </> };
    }
    default: {
      const brushes = { w, id, p, s, n, pen, hair, glass, face, wire, light, glow, travel, flare, pair, pulse, spin, repeat };
      if (isShowcaseSection(variant)) return drawShowcaseSection(variant, brushes);
      return isNeonSection(variant) ? drawNeonSection(variant, brushes) : drawSceneSection(variant, brushes);
    }
  }
}

export function AdvancedSection({ variant, config, children, className = '' }: Props) {
  const id = 'dv-section-' + variant + '-' + useId().replace(/[^A-Za-z0-9_-]/g, '');
  const { ref, width } = useElementSize<HTMLDivElement>();
  const { primaryColor: p, secondaryColor: s, scale, text, subtext, glowIntensity } = config;
  const ratio = Math.min(Math.max(.55, Math.min(1.6, scale)), width > 0 ? width / 194 : 1);
  const w = width > 0 ? width / ratio : 420;
  const { art, left, right, mid = 28, align = 'left' } = drawSection(variant, w, config, id);
  const title = children ?? text;
  const room = w - left - right;
  // Reserve space for both the CJK glyphs and Latin tracking before truncating.
  const titleEm = typeof title === 'string' ? Array.from(title).reduce((sum,ch) =>
    sum + (/[^\x00-\x7f]/.test(ch) ? 1.1 : .78), 0) : 0;
  const subEm = Array.from(subtext ?? '').reduce((sum,ch) =>
    sum + (/[^\x00-\x7f]/.test(ch) ? 1.15 : .76), 0);
  const mainSize = Math.max(11, Math.min(17, (room-1) / Math.max(7.5, titleEm)));
  const smallSize = Math.max(7, Math.min(9, (room-1) / Math.max(14, subEm)));
  const showTitle = title !== '' && title !== false;
  const textShadow = glowIntensity > 0 ? `0 0 ${glowIntensity / 7}px ${hexToRgba(p, .3)}` : undefined;
  return (
    <div ref={ref} data-section-style={variant} className={`relative isolate w-full min-w-0 shrink-0 ${className}`}
      style={{height:56*ratio}}>
      {width > 0 && <svg viewBox={`0 0 ${w} 56`} className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id+'-glass'}>
            <stop stopColor={s} stopOpacity=".62"/>
            <stop offset=".43" stopColor={s} stopOpacity=".25"/>
            <stop offset=".82" stopColor={s} stopOpacity=".105"/>
            <stop offset="1" stopColor={p} stopOpacity="0"/>
          </linearGradient>
          <linearGradient id={id+'-facet'} x1="0" y1="0" x2=".35" y2="1">
            <stop stopColor="#fff"/>
            <stop offset=".18" stopColor={p}/>
            <stop offset=".68" stopColor={s}/>
            <stop offset="1" stopColor={p} stopOpacity=".55"/>
          </linearGradient>
          <linearGradient id={id+'-wire'} gradientUnits="userSpaceOnUse" x2={w} y2="0">
            <stop stopColor={p}/>
            <stop offset=".52" stopColor={s} stopOpacity=".76"/>
            <stop offset="1" stopColor={p} stopOpacity=".45"/>
          </linearGradient>
          <radialGradient id={id+'-light'}>
            <stop stopColor={p} stopOpacity=".5"/>
            <stop offset=".6" stopColor={s} stopOpacity=".34"/>
            <stop offset="1" stopColor={s} stopOpacity="0"/>
          </radialGradient>
          <radialGradient id={id+'-spark'}>
            <stop stopColor="white"/>
            <stop offset=".22" stopColor={p} stopOpacity=".84"/>
            <stop offset="1" stopColor={p} stopOpacity="0"/>
          </radialGradient>
        </defs>
        {art}
      </svg>}
      {(showTitle || subtext) && <div className="absolute min-w-0" style={{
        left:left*ratio, right:right*ratio, top:mid*ratio, transform:'translateY(-50%)', textAlign:align,
      }}>
        {showTitle && <div className="truncate font-display font-bold tracking-[.09em] text-slate-50"
          title={typeof title === 'string' ? title : undefined}
          style={{ fontSize:mainSize*ratio, lineHeight:1.18, textShadow }}>{title}</div>}
        {subtext && <div className="truncate font-mono uppercase tracking-[.14em]" title={subtext} style={{
          fontSize:smallSize*ratio, lineHeight:1.16, color:`color-mix(in srgb, ${p} 70%, white)`, marginTop:showTitle ? 2*ratio : 0,
        }}>{subtext}</div>}
      </div>}
    </div>
  );
}
